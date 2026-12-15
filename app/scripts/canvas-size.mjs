// CSS 배치와 DPR 갱신은 유지하고 게임이 선택한 내부 렌더 크기를 전달한다.
export function patchCanvasSize(source){
 const original='if(!entry)return;if(entry.devicePixelContentBoxSize){';
 if(source.split(original).length!==2)throw Error('캔버스 크기 삽입 위치가 변경되었습니다. 실행기를 검토하세요.');
 return source.replace(original,'if(!entry)return;if(Number.isSafeInteger(Module.webCanvasWidth)&&Module.webCanvasWidth>0&&Number.isSafeInteger(Module.webCanvasHeight)&&Module.webCanvasHeight>0){width=Module.webCanvasWidth;height=Module.webCanvasHeight}else if(entry.devicePixelContentBoxSize){');
}
