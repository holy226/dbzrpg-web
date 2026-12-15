import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {patchCanvasSize} from './canvas-size.mjs';

const source=readFileSync(new URL('../public/runner/mkxp-z_libretro.js',import.meta.url),'utf8');
function observerHarness(options={}){
 const patched=patchCanvasSize(source);
 const start=patched.indexOf('function _PlatformEmscriptenWatchCanvasSizeAndDpr(');
 const end=patched.indexOf('function _PlatformEmscriptenWatchFullscreen(',start);
 const resizeStart=patched.indexOf('function PlatformEmscriptenOnWindowResize(');
 const resizeEnd=patched.indexOf('function PlatformEmscriptenOnVisibilityChange(',resizeStart);
 const canvas={style:{width:'100%',height:'100%'}},Module={canvas,...options},RPE={},heap=new Float64Array(4),calls=[],events={};
 const window={devicePixelRatio:3,addEventListener:(name,callback)=>{events[name]=callback;}};
 class ResizeObserver{
  constructor(callback){this.callback=callback;}
  observe(){} unobserve(){}
 }
 const watch=Function('Module','RPE','ENVIRONMENT_IS_PTHREAD','ResizeObserver','window','GROWABLE_HEAP_F64','_platform_emscripten_update_canvas_dimensions_cb',
  patched.slice(resizeStart,resizeEnd)+patched.slice(start,end)+';return _PlatformEmscriptenWatchCanvasSizeAndDpr;')
  (Module,RPE,false,ResizeObserver,window,()=>heap,(...args)=>calls.push(args));
 watch(8);
 return {canvas,RPE,heap,calls,events,resize:(width,height,physical=true)=>RPE.observer.callback([{target:canvas,contentRect:{width,height},...(physical?{devicePixelContentBoxSize:[{inlineSize:width*3,blockSize:height*3}]}:{})}])};
}

it.each([[1280,960],[640,480]])('내부 %i×%i 크기는 DPR3와 가로·세로 회전에도 유지한다',(width,height)=>{
 const h=observerHarness({webCanvasWidth:width,webCanvasHeight:height});
 h.resize(390,292.5);h.events.resize();h.resize(520,390,false);
 expect(h.calls).toEqual([[width,height,8],[width,height,8]]);
 expect([h.RPE.canvasWidth,h.RPE.canvasHeight,h.heap[1]]).toEqual([width,height,3]);
 expect(h.canvas.style).toEqual({width:'100%',height:'100%'});
});

it('고정 내부 크기가 없으면 원래 CSS·DPR 계산을 보존한다',()=>{
 const h=observerHarness();h.resize(390,292.5);h.resize(520,390,false);
 expect(h.calls).toEqual([[1170,877.5,8],[1560,1170,8]]);
});

it.each([{webCanvasWidth:1280},{webCanvasWidth:0,webCanvasHeight:960},{webCanvasWidth:1280,webCanvasHeight:NaN}])('불완전하거나 잘못된 내부 크기는 기존 크기 계산을 따른다',options=>{
 const h=observerHarness(options);h.resize(390,292.5,false);
 expect(h.calls).toEqual([[1170,878,8]]);
});

it('생성 JS의 삽입 위치 변경 및 중복 패치를 빌드에서 거부한다',()=>{
 expect(()=>patchCanvasSize('변경된 실행기')).toThrow('삽입 위치');
 expect(()=>patchCanvasSize(patchCanvasSize(source))).toThrow('삽입 위치');
});
