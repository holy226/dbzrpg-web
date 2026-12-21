// 화면은 엔진 스레드의 OffscreenCanvas가 그린다. 그래픽 끊김 이벤트는 그쪽에서만 나므로 그 자리에서 듣고 출력으로 알린다.
export function patchContextLost(source){
 const original='if(!ctx)return 0;var handle=GL.registerContext(ctx,webGLContextAttributes);return handle}';
 if(source.split(original).length!==2)throw Error('그래픽 끊김 알림 삽입 위치가 변경되었습니다. 실행기를 검토하세요.');
 return source.replace(original,'if(!ctx)return 0;canvas.addEventListener?.("webglcontextlost",()=>err("[web-engine] WebGL context lost"));var handle=GL.registerContext(ctx,webGLContextAttributes);return handle}');
}
