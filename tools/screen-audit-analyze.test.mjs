// 실제 화면과 구별되는 합성 입력으로 경계·압축·겹침 판정을 검증한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeText} from './screen-audit-analyze.mjs';
const row=(overrides={})=>({scene:'test',bitmap:1,bw:100,bh:50,x:0,y:0,w:80,h:24,tw:60,th:20,size:20,align:0,text:'시험',...overrides});
test('창 오른쪽에서 실제 표시될 글자 범위가 잘리면 경고',()=>assert.equal(analyzeText([row({x:80,w:50,tw:40})]).bounds.length,1));
test('빈 여백만 창을 넘어가면 경고하지 않음',()=>assert.equal(analyzeText([row({w:200})]).bounds.length,0));
test('원래 폭이 지정 폭을 초과하면 압축 후보',()=>assert.equal(analyzeText([row({tw:90})]).compressed.length,1));
test('같은 비트맵의 다른 행을 겹침으로 잘못 판정하지 않음',()=>assert.equal(analyzeText([row(),row({y:24})]).overlaps.length,0));
test('같은 내용 재그리기는 중복 제거',()=>assert.equal(analyzeText([row(),row()]).rows.length,1));
test('서로 다른 글자가 실제 같은 영역을 차지하면 겹침 후보',()=>assert.equal(analyzeText([row(),row({x:25,text:'다른 글자'})]).overlaps.length,1));
