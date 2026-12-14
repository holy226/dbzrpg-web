export type MarshalValue = number | Uint8Array | MarshalValue[] | null | boolean;
export function marshalLoad(data: Uint8Array): MarshalValue {
  let pos=0; const objects: MarshalValue[] = [], symbols: Uint8Array[]=[];
  const take=(n:number) => { if(n<0 || pos+n>data.length) throw Error('잘린 Marshal'); const b=data.slice(pos,pos+n); pos+=n; return b; };
  const integer=():number => { const b=take(1)[0], c=b>127?b-256:b; if(!c)return 0;if(c>4)return c-5;if(c< -4)return c+5; let v=0; const r=take(Math.abs(c)); for(let i=0;i<r.length;i++)v+=r[i]*2**(8*i);return c>0?v:v-2**(8*r.length); };
  const read=():MarshalValue => {
    const t=String.fromCharCode(take(1)[0]);
    if(t==='i')return integer(); if(t==='0')return null;if(t==='T')return true;if(t==='F')return false;
    if(t==='@'){const n=integer();if(n<0 || n>=objects.length)throw Error('Marshal 참조 오류');return objects[n];}
    if(t===';'){const n=integer();if(n<0 || n>=symbols.length)throw Error('Marshal 심볼 오류');return symbols[n];}
    if(t===':'){const b=take(integer());symbols.push(b);return b;}
    if(t==='I'){const v=read();const n=integer();for(let i=0;i<n;i++){read();read();}return v;}
    if(t==='"'){const b=take(integer());objects.push(b);return b;}
    if(t==='['){const a:MarshalValue[]=[];objects.push(a);const n=integer();if(n<0 || n>1000000)throw Error('Marshal 배열 크기 오류');for(let i=0;i<n;i++)a.push(read());return a;}
    throw Error('지원하지 않는 Marshal 태그: '+t);
  };
  if(take(2).join(',')!=='4,8')throw Error('Marshal 4.8 필요'); const v=read();if(pos!==data.length)throw Error('Marshal 뒤에 불필요한 데이터');return v;
}
export function marshalDump(value: MarshalValue) {
  const out:number[]=[4,8]; const integer=(n:number) => { if(!n){out.push(0);return;}if(n>0 && n<123){out.push(n+5);return;}if(n<0 && n> -124){out.push((n-5)&255);return;}for(let w=1;w<=4;w++)if((n>=0 && n<2**(8*w))||(n<0 && n>= -(2**(8*w)))){out.push(n>=0?w:256-w);for(let i=0;i<w;i++)out.push((n>>>(8*i))&255);return;}throw Error('Marshal 정수 범위 오류'); };
  const encode=(v:MarshalValue) => { if(typeof v==='number'){out.push(105);integer(v);}else if(v instanceof Uint8Array){out.push(34);integer(v.length);for(const b of v)out.push(b);}else if(Array.isArray(v)){out.push(91);integer(v.length);for(const x of v)encode(x);}else throw Error('지원하지 않는 Marshal 출력'); };
  encode(value);return new Uint8Array(out);
}
