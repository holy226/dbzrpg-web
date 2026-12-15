// 실행기는 AudioContext를 EmAudio 클로저에 숨긴다. 생성 경계에서 실제 객체를 보관한다.
const contexts=new Set<AudioContext>();
let installed=false,activated=false,muted=false;

async function resumeContext(ctx:AudioContext){
  if(muted)return;
  // Safari의 interrupted는 일부 TypeScript DOM 선언에 아직 포함되지 않는다.
  const state=ctx.state as string;
  if(state==='suspended'||state==='interrupted'){
    try{await ctx.resume();if(muted&&ctx.state!=='closed')await ctx.suspend();}catch{/* 자동 복구가 거절되면 다음 사용자 입력에서 다시 시도한다. */}
  }
}
export function trackAudio(){
  if(installed)return;
  const host=window as typeof window&{webkitAudioContext?:typeof AudioContext};
  if(!host.AudioContext&&!host.webkitAudioContext)return;
  installed=true;
  const wrapped=new Map<typeof AudioContext,typeof AudioContext>();
  for(const key of ['AudioContext','webkitAudioContext']as const){
    const Native=host[key];if(!Native)continue;
    let Tracked=wrapped.get(Native);
    if(!Tracked){
      Tracked=new Proxy(Native,{construct(target,args,newTarget){
        const ctx=Reflect.construct(target,args,newTarget)as AudioContext;
        // 실행기도 매 프레임 resume()을 직접 호출하므로 사용자 음소거를 여기서 지킨다.
        const resume=ctx.resume.bind(ctx);
        ctx.resume=()=>muted?Promise.resolve():resume();
        contexts.add(ctx);
        ctx.addEventListener('statechange',()=>{if(ctx.state==='closed')contexts.delete(ctx);});
        if(muted)void ctx.suspend().catch(()=>{});
        if(activated)void resumeContext(ctx);
        return ctx;
      }});
      wrapped.set(Native,Tracked);
    }
    host[key]=Tracked;
  }
  const recover=()=>{if(activated&&!document.hidden)void wakeAudio();};
  document.addEventListener('visibilitychange',recover);
  window.addEventListener('pageshow',recover);
  window.addEventListener('focus',recover);
  // 패드가 preventDefault/포인터 캡처를 해도 먼저 실행된다. 미완료 resume도 터치 때 재시도한다.
  document.addEventListener('pointerdown',recover,{capture:true,passive:true});
  document.addEventListener('touchstart',recover,{capture:true,passive:true});
}
export async function wakeAudio(){
  trackAudio();activated=true;
  await Promise.all([...contexts].map(resumeContext));
}
// 사용자 음소거는 앱 복귀와 입력에 의한 자동 복구보다 우선한다.
export async function setAudioMuted(value:boolean){
  muted=value;
  if(!muted){await wakeAudio();return;}
  await Promise.all([...contexts].map(async ctx=>{if(ctx.state!=='closed')await ctx.suspend();}));
}
