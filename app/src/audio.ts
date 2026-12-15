// 실행기는 AudioContext를 EmAudio 클로저에 숨긴다. 생성 경계에서 실제 객체를 보관한다.
const contexts=new Set<AudioContext>();
let installed=false,activated=false,muted=false,pageHidden=false;
let hintTimer:ReturnType<typeof setTimeout>|undefined;
const listeners=new Set<(needed:boolean)=>void>();
function needsRecovery(){return activated&&!muted&&!pageHidden&&!document.hidden&&[...contexts].some(ctx=>['suspended','interrupted'].includes(ctx.state as string));}
function notifyRecovery(){for(const listener of listeners)listener(needsRecovery());}
export function onAudioRecovery(listener:(needed:boolean)=>void){listeners.add(listener);listener(needsRecovery());return ()=>{listeners.delete(listener);};}
function recover(){if(activated&&!pageHidden&&!document.hidden)void wakeAudio();}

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
        ctx.resume=()=>{
          if(muted)return Promise.resolve();
          const pending=resume();
          // 실행기는 반환 Promise를 버린다. 원래 거절은 호출자에게 유지하되 미처리 오류를 막는다.
          void pending.catch(()=>{});
          return pending;
        };
        contexts.add(ctx);
        ctx.addEventListener('statechange',()=>{
          if(ctx.state==='closed')contexts.delete(ctx);
          // 전화·Siri 등은 문서가 계속 보이는 중에도 오디오를 중단할 수 있다.
          if(['suspended','interrupted'].includes(ctx.state as string))recover();
          else notifyRecovery();
        });
        if(muted)void ctx.suspend().catch(()=>{});
        if(activated)recover();
        return ctx;
      }});
      wrapped.set(Native,Tracked);
    }
    host[key]=Tracked;
  }
  document.addEventListener('visibilitychange',recover);
  window.addEventListener('pagehide',()=>{pageHidden=true;notifyRecovery();});
  window.addEventListener('pageshow',()=>{pageHidden=false;recover();});
  window.addEventListener('focus',recover);
  // 패드가 preventDefault/포인터 캡처를 해도 먼저 실행된다. 미완료 resume도 터치 때 재시도한다.
  document.addEventListener('pointerdown',recover,{capture:true,passive:true});
  document.addEventListener('touchstart',recover,{capture:true,passive:true});
  document.addEventListener('keydown',recover,{capture:true});
}
export async function wakeAudio(){
  trackAudio();activated=true;
  // Safari에서는 resume Promise가 끝나지 않을 수 있다. 안내와 다음 입력을 막지 않는다.
  if(hintTimer===undefined)hintTimer=setTimeout(()=>{hintTimer=undefined;notifyRecovery();},800);
  await Promise.all([...contexts].map(resumeContext));
  notifyRecovery();
}
// 사용자 음소거는 앱 복귀와 입력에 의한 자동 복구보다 우선한다.
export async function setAudioMuted(value:boolean){
  muted=value;
  notifyRecovery();
  if(!muted){await wakeAudio();return;}
  await Promise.all([...contexts].map(async ctx=>{if(ctx.state!=='closed')await ctx.suspend();}));
}
