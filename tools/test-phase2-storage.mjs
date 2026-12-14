// 실제 Chrome OPFS/IndexedDB에서 저장 성공·중단·교체·백업을 검증한다.
import {chromium}from'playwright-core';
import{writeFileSync,mkdirSync}from'node:fs';
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const ctx=await browser.newContext();const page=await ctx.newPage();await page.goto('http://127.0.0.1:8792/');await page.waitForFunction(()=>document.querySelector('#offline')?.textContent==='오프라인 준비 완료');
const results=await page.evaluate(async()=>{
 const s=await import('/src/storage.ts');const results=[];
 function assert(ok,name){if(!ok)throw Error(name);results.push(name);}
 const a=await s.createGameSink('first');await a.write(new Uint8Array([1,2,3]));const first=await a.commit();assert((await s.gameBlob(first)).size===3,'OPFS 게임 기록');
 const b=await s.createGameSink('aborted');await b.write(new Uint8Array([9]));await b.abort();assert((await s.activeGame()).name===first.name,'중단 뒤 기존 게임 유지');
 const c=await s.createGameSink('replacement');await c.write(new Uint8Array([4,5]));const next=await c.commit();assert((await s.activeGame()).name===next.name,'성공한 게임만 교체');let gone=false;try{await s.gameBlob(first);}catch{gone=true;}assert(gone,'교체 뒤 이전 파일 회수');
 const path='saves/mkxp-z/mkxp-z/mkxp-z/Saves/DBZRPG-KO-Web-v1-/Save01.rvdata';await s.restoreSaves({[path]:new Blob(['save-content'])});assert(await(await s.listSaves())[path].text()==='save-content','실제 코어 경로의 세이브 복원');
 let rejected=false;try{await s.restoreSaves({'../Save01.rvdata':new Blob(['bad'])});}catch{rejected=true;}assert(rejected,'백업 경로 이탈 거부');
 const original=navigator.storage.getDirectory;Object.defineProperty(navigator.storage,'getDirectory',{configurable:true,value:async()=>{throw Error('OPFS unavailable');}});
 const d=await s.createGameSink('fallback');await d.write(new Uint8Array([6]));await d.write(new Uint8Array([7,8]));const fallback=await d.commit();assert(fallback.backend==='idb'&&(await s.gameBlob(fallback)).size===3,'IndexedDB 조각 저장 대체');
 const e=await s.createGameSink('idb-abort');await e.write(new Uint8Array([0]));await e.abort();assert((await s.activeGame()).name===fallback.name,'IndexedDB 중단 원자성');
 await s.restoreSaves({[path]:new Blob(['idb-save'])});assert(await(await s.listSaves())[path].text()==='idb-save','IndexedDB 세이브 보관');
 Object.defineProperty(navigator.storage,'getDirectory',{configurable:true,value:original});return results;
});mkdirSync('local/feedback/phase2',{recursive:true});writeFileSync('local/feedback/phase2/storage-tests.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));await ctx.close();await browser.close();
