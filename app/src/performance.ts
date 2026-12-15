// rAF 주사율 대신 Ruby Graphics.update 완료 간격을 사용한다.
export class FramePerformance {
 sample?:{fps:number;frameMs:number;scene:string};
 private slowMs=0;
 private dismissed=false;
 private paused=false;
 private skip=false;
 get shouldSuggest(){return !this.dismissed&&this.slowMs>=20000;}
 dismiss(){this.dismissed=true;}
 pause(){this.paused=true;this.slowMs=0;}
 resume(){this.paused=false;this.slowMs=0;this.skip=true;}
 accept(text:string){
  if(text.includes('[WP_RESET]')){this.slowMs=0;return false;}
  const match=text.match(/\[WP_FRAME\]\t(\d+)\t([\d.]+)\t(\w+)/);
  if(!match)return false;
  const frames=Number(match[1]),ms=Number(match[2]);
  if(!frames||!Number.isFinite(ms)||ms<1000||ms>4000){this.slowMs=0;return false;}
  if(this.paused)return false;
  if(this.skip){this.skip=false;return false;}
  const fps=frames*1000/ms;
  this.sample={fps,frameMs:ms/frames,scene:match[3]};
  this.slowMs=fps<18&&['Scene_Map','Scene_Db_Battle'].includes(match[3])?this.slowMs+ms:0;
  return true;
 }
}
