import { inflateSync, Inflate } from 'fflate';

const encoder = new TextEncoder();
const table = new Uint32Array(256).map((_, i) => {
  let c = i; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0;
});
export function crcUpdate(crc: number, bytes: Uint8Array) {
  for (const b of bytes) crc = table[(crc ^ b) & 255] ^ (crc >>> 8); return crc >>> 0;
}
export const crc32 = (b: Uint8Array) => (crcUpdate(0xffffffff, b) ^ 0xffffffff) >>> 0;
export function safePath(name: string) {
  name = name.replaceAll('\\', '/');
  if (!name || /[\x00-\x1f:]/.test(name) || name.startsWith('/') || name.split('/').some(p => !p || p === '.' || p === '..')) throw Error('안전하지 않은 경로: ' + name);
  return name;
}
export async function bytes(blob: Blob, start = 0, end = blob.size) { return new Uint8Array(await blob.slice(start, end).arrayBuffer()); }
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const u32 = (b: Uint8Array, i = 0) => view(b).getUint32(i, true);
export interface ZipEntry { name: string; flags: number; method: number; crc: number; size: number; packed: number; offset: number; time: number }

// ZIP의 중앙 디렉터리만 읽고 본문은 필요한 항목별로 읽는다.
export class ZipReader {
  entries: ZipEntry[] = [];
  private constructor(public blob: Blob) {}
  static async open(blob: Blob) {
    const r = new ZipReader(blob), tail = await bytes(blob, Math.max(0, blob.size - 65557));
    let at = tail.length - 22;
    while (at >= 0 && (u32(tail, at) !== 0x06054b50 || at + 22 + view(tail).getUint16(at + 20, true) !== tail.length)) at--;
    if (at < 0) throw Error('ZIP 끝 정보를 찾지 못했습니다.');
    const v = view(tail), count = v.getUint16(at + 10, true), length = v.getUint32(at + 12, true), offset = v.getUint32(at + 16, true);
    if (v.getUint16(at + 4, true) || v.getUint16(at + 6, true) || count === 65535 || offset + length > blob.size || length > 32 * 1024 * 1024) throw Error('분할/ZIP64 또는 잘못된 ZIP은 지원하지 않습니다.');
    const cd = await bytes(blob, offset, offset + length), cv = view(cd); let p = 0;
    const names = new Set<string>();
    for (let n = 0; n < count; n++) {
      if (p + 46 > cd.length || u32(cd, p) !== 0x02014b50) throw Error('ZIP 디렉터리 오류');
      const flags = cv.getUint16(p+8,true), method = cv.getUint16(p+10,true), nl = cv.getUint16(p+28,true), el = cv.getUint16(p+30,true), cl = cv.getUint16(p+32,true);
      const raw = cd.subarray(p+46,p+46+nl);
      let name: string;
      try { name = new TextDecoder('utf-8', {fatal:true}).decode(raw); }
      catch { name = new TextDecoder('shift_jis', {fatal:true}).decode(raw); }
      // Info-ZIP Unicode Path가 있으면 CRC가 맞을 때만 적용한다.
      for (let e = p+46+nl; e+4 <= p+46+nl+el;) {
        const id = cv.getUint16(e,true), size = cv.getUint16(e+2,true); e += 4;
        if (e+size > p+46+nl+el) throw Error('ZIP 확장 정보 오류');
        if (id === 0x7075 && size >= 5 && cd[e] === 1 && u32(cd,e+1) === crc32(raw)) name = new TextDecoder('utf-8',{fatal:true}).decode(cd.subarray(e+5,e+size));
        e += size;
      }
      p += 46+nl+el+cl;
      if (name.endsWith('/') || name.endsWith('\\')) continue;
      name = safePath(name); const fold = name.toLowerCase();
      if (names.has(fold)) throw Error('ZIP 중복 경로: ' + name); names.add(fold);
      const s = p-(46+nl+el+cl);
      const entry = {name,flags,method,crc:cv.getUint32(s+16,true),packed:cv.getUint32(s+20,true),size:cv.getUint32(s+24,true),offset:cv.getUint32(s+42,true),time:cv.getUint16(s+12,true)};
      if (entry.size > 700*1024*1024 || entry.offset + entry.packed > blob.size) throw Error('ZIP 항목 크기 오류');
      r.entries.push(entry);
    }
    return r;
  }
  async read(entry: ZipEntry, password = '') {
    const h = await bytes(this.blob, entry.offset, entry.offset+30);
    if (h.length !== 30 || u32(h) !== 0x04034b50) throw Error('ZIP 로컬 헤더 오류');
    const start = entry.offset+30+view(h).getUint16(26,true)+view(h).getUint16(28,true);
    if (start+entry.packed > this.blob.size) throw Error('잘린 ZIP 본문');
    let body = await bytes(this.blob,start,start+entry.packed);
    if (entry.flags & 1) {
      if (!password) throw Error('한국어화 패치 비밀번호를 입력하세요.');
      body = decryptZipCrypto(body, password, entry.flags & 8 ? entry.time >>> 8 : entry.crc >>> 24).slice();
    }
    if (entry.method === 8) body = inflateSync(body, {out:new Uint8Array(entry.size)});
    else if (entry.method !== 0) throw Error('지원하지 않는 ZIP 압축 방식: ' + entry.method);
    if (body.length !== entry.size || crc32(body) !== entry.crc) throw Error('ZIP CRC 오류: 비밀번호 또는 파일을 확인하세요.');
    return body;
  }
  async storedBlob(entry:ZipEntry){
    if(entry.method!==0||(entry.flags&1)||entry.packed!==entry.size)throw Error('자동 글꼴 적용에는 무압축 웹용 묶음이 필요합니다.');
    const h=await bytes(this.blob,entry.offset,entry.offset+30);
    if(h.length!==30||u32(h)!==0x04034b50||view(h).getUint16(8,true)!==0||(view(h).getUint16(6,true)&1))throw Error('ZIP 로컬 헤더 오류');
    const start=entry.offset+30+view(h).getUint16(26,true)+view(h).getUint16(28,true);
    if(start+entry.size>this.blob.size)throw Error('잘린 ZIP 본문');
    return this.blob.slice(start,start+entry.size);
  }
  async readTo(entry:ZipEntry,write:(b:Uint8Array)=>Promise<void>,password=''){
    const h=await bytes(this.blob,entry.offset,entry.offset+30);if(h.length!==30||u32(h)!==0x04034b50)throw Error('ZIP 로컬 헤더 오류');
    let pos=entry.offset+30+view(h).getUint16(26,true)+view(h).getUint16(28,true),remaining=entry.packed;
    if(pos+remaining>this.blob.size)throw Error('잘린 ZIP 본문');
    let cipher:ZipCipher|undefined;
    if(entry.flags&1){if(!password)throw Error('한국어화 패치 비밀번호를 입력하세요.');if(remaining<12)throw Error('잘린 암호 ZIP');cipher=new ZipCipher(password);const header=cipher.decode(await bytes(this.blob,pos,pos+12));if(header[11]!==((entry.flags&8?entry.time>>>8:entry.crc>>>24)&255))throw Error('패치 비밀번호가 맞지 않습니다.');pos+=12;remaining-=12;}
    let crc=0xffffffff,size=0;const queue:Uint8Array[]=[];
    const output=(b:Uint8Array)=>{size+=b.length;if(size>entry.size)throw Error('ZIP 압축 해제 크기 오류');crc=crcUpdate(crc,b);queue.push(b);};
    if(entry.method!==0&&entry.method!==8)throw Error('지원하지 않는 ZIP 압축 방식');
    const inflater=entry.method===8?new Inflate(output):undefined;
    while(remaining){const n=Math.min(1048576,remaining);let b=await bytes(this.blob,pos,pos+n);pos+=n;remaining-=n;if(cipher)b=cipher.decode(b);if(inflater)inflater.push(b,remaining===0);else output(b);for(const chunk of queue)await write(chunk);queue.length=0;}
    if(size!==entry.size||((crc^0xffffffff)>>>0)!==entry.crc)throw Error('ZIP CRC 오류: 비밀번호 또는 파일을 확인하세요.');
  }
}
export class ZipCipher {
  private k0=0x12345678;private k1=0x23456789;private k2=0x34567890;
  constructor(password:string){for(const b of encoder.encode(password))this.update(b);}
  private update(b:number){this.k0=(table[(this.k0^b)&255]^(this.k0>>>8))>>>0;this.k1=(Math.imul((this.k1+(this.k0&255))>>>0,134775813)+1)>>>0;this.k2=(table[(this.k2^(this.k1>>>24))&255]^(this.k2>>>8))>>>0;}
  decode(data:Uint8Array<ArrayBuffer>){for(let i=0;i<data.length;i++){const t=(this.k2|2)&65535,c=data[i]^((Math.imul(t,t^1)>>>8)&255);data[i]=c;this.update(c);}return data;}
}
export function decryptZipCrypto(data: Uint8Array, password: string, check: number) {
  if (data.length < 12) throw Error('잘린 암호 ZIP');
  data=new ZipCipher(password).decode(data as Uint8Array<ArrayBuffer>);
  if (data[11] !== (check&255)) throw Error('패치 비밀번호가 맞지 않습니다.');
  return data.subarray(12);
}

// ZIP_STORED 출력은 1MiB씩 기록한다. 중앙 디렉터리만 메모리에 남는다.
export class StoredZipWriter {
  private offset = 0; private central: Uint8Array[] = []; private names = new Set<string>();
  constructor(private write: (b: Uint8Array) => Promise<void>) {}
  private async emit(b: Uint8Array) { await this.write(b); this.offset += b.length; }
  async add(name: string, blob: Blob, expectedCrc?:number) {
    name = safePath(name); if (this.names.has(name.toLowerCase())) throw Error('출력 중복 경로'); this.names.add(name.toLowerCase());
    let crc = 0xffffffff;
    for (let p=0;p<blob.size;p+=1048576) crc=crcUpdate(crc,await bytes(blob,p,p+1048576));
    crc = (crc^0xffffffff)>>>0;
    if(expectedCrc!==undefined&&crc!==expectedCrc)throw Error('ZIP CRC 오류: '+name);
    // 코어가 중첩 RGSSAD를 탐색하므로 로컬 헤더에도 길이와 CRC를 확정한다.
    const raw = encoder.encode(name), start = this.offset, local = new Uint8Array(30+raw.length), v = view(local);
    v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,23585,true);v.setUint32(14,crc,true);v.setUint32(18,blob.size,true);v.setUint32(22,blob.size,true);v.setUint16(26,raw.length,true);local.set(raw,30);await this.emit(local);
    for(let p=0;p<blob.size;p+=1048576)await this.emit(await bytes(blob,p,p+1048576));
    const cd = new Uint8Array(46+raw.length), cv=view(cd);
    cv.setUint32(0,0x02014b50,true); cv.setUint16(4,20,true); cv.setUint16(6,20,true); cv.setUint16(8,0x800,true);cv.setUint16(14,23585,true); cv.setUint32(16,crc,true); cv.setUint32(20,blob.size,true); cv.setUint32(24,blob.size,true); cv.setUint16(28,raw.length,true); cv.setUint32(42,start,true); cd.set(raw,46); this.central.push(cd);
  }
  async close() {
    const start = this.offset; for (const b of this.central) await this.emit(b);
    const end = new Uint8Array(22), v = view(end); v.setUint32(0,0x06054b50,true); v.setUint16(8,this.central.length,true); v.setUint16(10,this.central.length,true); v.setUint32(12,this.offset-start,true); v.setUint32(16,start,true); await this.emit(end);
  }
}

export async function extractRgssFile(blob: Blob, wanted: string) {
  // 작은 경로·길이 읽기를 묶는다. 본문 전체는 메모리에 올리지 않는다.
  let cached=new Uint8Array(0),cachedAt=-1;
  const header=async(start:number,end:number)=>{
    if(start<cachedAt||end>cachedAt+cached.length){cachedAt=start;cached=await bytes(blob,start,Math.min(blob.size,Math.max(end,start+65536)));}
    return cached.subarray(start-cachedAt,end-cachedAt);
  };
  if (new TextDecoder('latin1').decode(await header(0,8)) !== 'RGSSAD\0\x01') throw Error('RGSSAD v1 헤더 오류');
  let key = 0xdeadcafe, pos = 8;
  const next = () => { key = (Math.imul(key,7)+3)>>>0; };
  const word = async () => { if (pos+4>blob.size) throw Error('잘린 RGSSAD'); const n=u32(await header(pos,pos+4)); pos+=4; return n; };
  while (pos < blob.size) {
    const length = (await word() ^ key)>>>0; next(); if (length>65535 || pos+length>blob.size) throw Error('RGSSAD 경로 길이 오류');
    const raw = (await header(pos,pos+length)).slice(); pos+=length; for (let i=0;i<raw.length;i++) { raw[i] ^= key&255; next(); }
    let name: string; try { name = new TextDecoder('utf-8',{fatal:true}).decode(raw); } catch { name=new TextDecoder('shift_jis').decode(raw); }
    name=safePath(name); const size = (await word()^key)>>>0; next(); if (pos+size>blob.size) throw Error('잘린 RGSSAD 본문');
    if (name === wanted) {
      const body=await bytes(blob,pos,pos+size); let bk=key;
      for (let i=0;i<size;i+=4) { for (let j=0;j<4 && i+j<size;j++) body[i+j] ^= (bk>>>(8*j))&255; bk=(Math.imul(bk,7)+3)>>>0; }
      return body;
    }
    pos+=size;
  }
  throw Error('RGSSAD에 필요한 파일 없음: '+wanted);
}
