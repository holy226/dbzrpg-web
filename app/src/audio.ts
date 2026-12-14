// 실행기는 AudioContext를 EmAudio 클로저에 숨긴다. 생성 경계에서 실제 객체를 보관한다.
const contexts=new Set<AudioContext>();
let installed=false,activated=false;
export function trackAudio(){
  if(installed)return;installed=true;
  const host=window as typeof window&{webkitAudioContext?:typeof AudioContext};
  const Native=host.AudioContext??host.webkitAudioContext;if(!Native)return;
  const Tracked=new Proxy(Native,{construct(target,args){const ctx=Reflect.construct(target,args)as AudioContext;contexts.add(ctx);ctx.addEventListener('statechange',()=>{if(ctx.state==='closed')contexts.delete(ctx);});if(activated)void ctx.resume().catch(()=>{});return ctx;}});
  host.AudioContext=Tracked;if(host.webkitAudioContext)host.webkitAudioContext=Tracked;
}
export async function wakeAudio(){trackAudio();activated=true;await Promise.all([...contexts].filter(c=>c.state==='suspended').map(c=>c.resume()));}
