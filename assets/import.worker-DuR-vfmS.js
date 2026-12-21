(function(){var e=Uint8Array,t=Uint16Array,n=Int32Array,r=new e([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),i=new e([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),a=new e([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),o=function(e,r){for(var i=new t(31),a=0;a<31;++a)i[a]=r+=1<<e[a-1];for(var o=new n(i[30]),a=1;a<30;++a)for(var s=i[a];s<i[a+1];++s)o[s]=s-i[a]<<5|a;return{b:i,r:o}},s=o(r,2),c=s.b,l=s.r;c[28]=258,l[258]=28;for(var u=o(i,0),d=u.b,f=u.r,p=new t(32768),m=0;m<32768;++m){var h=(m&43690)>>1|(m&21845)<<1;h=(h&52428)>>2|(h&13107)<<2,h=(h&61680)>>4|(h&3855)<<4,p[m]=((h&65280)>>8|(h&255)<<8)>>1}for(var g=(function(e,n,r){for(var i=e.length,a=0,o=new t(n);a<i;++a)e[a]&&++o[e[a]-1];var s=new t(n);for(a=1;a<n;++a)s[a]=s[a-1]+o[a-1]<<1;var c;if(r){c=new t(1<<n);var l=15-n;for(a=0;a<i;++a)if(e[a])for(var u=a<<4|e[a],d=n-e[a],f=s[e[a]-1]++<<d,m=f|(1<<d)-1;f<=m;++f)c[p[f]>>l]=u}else for(c=new t(i),a=0;a<i;++a)e[a]&&(c[a]=p[s[e[a]-1]++]>>15-e[a]);return c}),_=new e(288),m=0;m<144;++m)_[m]=8;for(var m=144;m<256;++m)_[m]=9;for(var m=256;m<280;++m)_[m]=7;for(var m=280;m<288;++m)_[m]=8;for(var v=new e(32),m=0;m<32;++m)v[m]=5;var y=/*#__PURE__*/ g(_,9,0),b=/*#__PURE__*/ g(_,9,1),x=/*#__PURE__*/ g(v,5,0),ee=/*#__PURE__*/ g(v,5,1),S=function(e){for(var t=e[0],n=1;n<e.length;++n)e[n]>t&&(t=e[n]);return t},C=function(e,t,n){var r=t/8|0;return(e[r]|e[r+1]<<8)>>(t&7)&n},te=function(e,t){var n=t/8|0;return(e[n]|e[n+1]<<8|e[n+2]<<16)>>(t&7)},ne=function(e){return(e+7)/8|0},w=function(t,n,r){return(n==null||n<0)&&(n=0),(r==null||r>t.length)&&(r=t.length),new e(t.subarray(n,r))},re=[`unexpected EOF`,`invalid block type`,`invalid length/literal`,`invalid distance`,`stream finished`,`no stream handler`,,`no callback`,`invalid UTF-8 data`,`invalid extra field`,`date not in range 1980-2099`,`filename too long`,`stream finishing`,`invalid zip data`,`comment too long`],T=function(e,t,n){var r=Error(t||re[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,T),!n)throw r;return r},E=function(t,n,o,s){var l=t.length,u=s?s.length:0,f=l*8,p=!o,m=n.i,h=p||m!=2,_=n.f||0,v=n.p||0,y=n.b||0,x=n.l,re=n.d,E=n.m,D=n.n;if(!l||_&&!x)return p?new e(0):o.subarray(0,n.b||0);p&&(o=new e(l*3));var O=function(t){var n=o.length;if(t>n){var r=new e(Math.max(n*2,t));r.set(o),o=r}};do{if(!x){_=C(t,v,1);var k=C(t,v+1,3);if(v+=3,!k){var A=ne(v)+4,j=t[A-4]|t[A-3]<<8,M=A+j;if(M>l){m&&T(0);break}h&&O(y+j),o.set(t.subarray(A,Math.min(M,A+o.length-y)),y),n.b=y+=j,n.p=v=M*8,n.f=_;continue}if(k==1)x=b,re=ee,E=9,D=5;else if(k==2){var ie=C(t,v,31)+257,N=C(t,v+10,15)+4,P=ie+C(t,v+5,31)+1;v+=14;for(var F=new e(P),I=new e(19),L=0;L<N;++L)I[a[L]]=C(t,v+L*3,7);v+=N*3;for(var R=S(I),ae=(1<<R)-1,z=g(I,R,1),L=0;L<P;){var B=z[C(t,v,ae)];v+=B&15;var A=B>>4;if(A<16)F[L++]=A;else{var V=0,H=0;for(A==16?(H=3+C(t,v,3),v+=2,V=F[L-1]):A==17?(H=3+C(t,v,7),v+=3):A==18&&(H=11+C(t,v,127),v+=7);H--;)F[L++]=V}}var U=F.subarray(0,ie),W=F.subarray(ie);E=S(U),D=S(W),x=g(U,E,1),re=g(W,D,1)}else T(1);if(v>f){m&&T(0);break}}h&&O(y+131072);for(var oe=(1<<E)-1,se=(1<<D)-1,G=v;;G=v){var V=x[te(t,v)&oe],K=V>>4;if(v+=V&15,v>f){m&&T(0);break}if(V||T(2),K<256)o[y++]=K;else if(K==256){G=v,x=null;break}else{var q=K-254;if(K>264){var L=K-257,J=r[L];q=C(t,v,(1<<J)-1)+c[L],v+=J}var Y=re[te(t,v)&se],X=Y>>4;Y||T(3),v+=Y&15;var W=d[X];if(X>3){var J=i[X];W+=te(t,v)&(1<<J)-1,v+=J}if(v>f){m&&T(0);break}h&&O(y+131072);var Z=y+q;if(y<W){var Q=u-W,$=Math.min(W,Z);for(Q+y<0&&T(3);y<$;++y)o[y]=s[Q+y]}for(;y<Z;++y)o[y]=o[y-W]}}n.l=x,n.p=G,n.b=y,n.f=_,x&&(_=1,n.m=E,n.d=re,n.n=D)}while(!_&&(h||y<o.length));return y!=o.length&&p?w(o,0,y):o.subarray(0,y)},D=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8},O=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8,e[r+2]|=n>>16},k=function(n,r){for(var i=[],a=0;a<n.length;++a)n[a]&&i.push({s:a,f:n[a]});var o=i.length,s=i.slice();if(o<=1){var c=o&&i[0].s,l=new e(c+1);return l[c]=1,{t:l,l:1}}i.sort(function(e,t){return e.f-t.f}),i.push({s:-1,f:25001});var u=i[0],d=i[1],f=0,p=1,m=2;for(i[0]={s:-1,f:u.f+d.f,l:u,r:d};p!=o-1;)u=i[i[f].f<i[m].f?f++:m++],d=i[f!=p&&i[f].f<i[m].f?f++:m++],i[p++]={s:-1,f:u.f+d.f,l:u,r:d};for(var h=s[0].s,a=1;a<o;++a)s[a].s>h&&(h=s[a].s);var g=new t(h+1),_=A(i[p-1],g,0);if(_>r){var a=0,v=0,y=_-r,b=1<<y;for(s.sort(function(e,t){return g[t.s]-g[e.s]||e.f-t.f});a<o;++a){var x=s[a].s;if(g[x]>r)v+=b-(1<<_-g[x]),g[x]=r;else break}for(v>>=y;v>0;){var ee=s[a].s;g[ee]<r?v-=1<<r-g[ee]++-1:++a}for(;a>=0&&v;--a){var S=s[a].s;g[S]==r&&(--g[S],++v)}_=r}return{t:new e(g),l:_}},A=function(e,t,n){return e.s==-1?Math.max(A(e.l,t,n+1),A(e.r,t,n+1)):t[e.s]=n},j=function(e){for(var n=e.length;n&&!e[--n];);for(var r=new t(++n),i=0,a=e[0],o=1,s=function(e){r[i++]=e},c=1;c<=n;++c)if(e[c]==a&&c!=n)++o;else{if(!a&&o>2){for(;o>138;o-=138)s(32754);o>2&&(s(o>10?o-11<<5|28690:o-3<<5|12305),o=0)}else if(o>3){for(s(a),--o;o>6;o-=6)s(8304);o>2&&(s(o-3<<5|8208),o=0)}for(;o--;)s(a);o=1,a=e[c]}return{c:r.subarray(0,i),n}},M=function(e,t){for(var n=0,r=0;r<t.length;++r)n+=e[r]*t[r];return n},ie=function(e,t,n){var r=n.length,i=ne(t+2);e[i]=r,e[i+1]=r>>8,e[i+2]=e[i]^255,e[i+3]=e[i+1]^255;for(var a=0;a<r;++a)e[i+a+4]=n[a];return(i+4+r)*8},N=function(e,n,o,s,c,l,u,d,f,p,m){D(n,m++,o),++c[256];for(var h=k(c,15),b=h.t,ee=h.l,S=k(l,15),C=S.t,te=S.l,ne=j(b),w=ne.c,re=ne.n,T=j(C),E=T.c,A=T.n,N=new t(19),P=0;P<w.length;++P)++N[w[P]&31];for(var P=0;P<E.length;++P)++N[E[P]&31];for(var F=k(N,7),I=F.t,L=F.l,R=19;R>4&&!I[a[R-1]];--R);var ae=p+5<<3,z=M(c,_)+M(l,v)+u,B=M(c,b)+M(l,C)+u+14+3*R+M(N,I)+2*N[16]+3*N[17]+7*N[18];if(f>=0&&ae<=z&&ae<=B)return ie(n,m,e.subarray(f,f+p));var V,H,U,W;if(D(n,m,1+(B<z)),m+=2,B<z){V=g(b,ee,0),H=b,U=g(C,te,0),W=C;var oe=g(I,L,0);D(n,m,re-257),D(n,m+5,A-1),D(n,m+10,R-4),m+=14;for(var P=0;P<R;++P)D(n,m+3*P,I[a[P]]);m+=3*R;for(var se=[w,E],G=0;G<2;++G)for(var K=se[G],P=0;P<K.length;++P){var q=K[P]&31;D(n,m,oe[q]),m+=I[q],q>15&&(D(n,m,K[P]>>5&127),m+=K[P]>>12)}}else V=y,H=_,U=x,W=v;for(var P=0;P<d;++P){var J=s[P];if(J>255){var q=J>>18&31;O(n,m,V[q+257]),m+=H[q+257],q>7&&(D(n,m,J>>23&31),m+=r[q]);var Y=J&31;O(n,m,U[Y]),m+=W[Y],Y>3&&(O(n,m,J>>5&8191),m+=i[Y])}else O(n,m,V[J]),m+=H[J]}return O(n,m,V[256]),m+H[256]},P=/*#__PURE__*/ new n([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),F=/*#__PURE__*/ new e(0),I=function(a,o,s,c,u,d){var p=d.z==null?a.length:d.z,m=new e(c+p+5*(1+Math.ceil(p/7e3))+u),h=m.subarray(c,m.length-u),g=d.l,_=(d.r||0)&7,v=d.w||0;if(o){_&&(h[0]=d.r>>3);for(var y=P[o-1],b=y>>13,x=y&8191,ee=(1<<s)-1,S=d.p||new t(32768),C=d.h||new t(ee+1),te=Math.ceil(s/3),re=2*te,T=function(e){return(a[e]^a[e+1]<<te^a[e+2]<<re)&ee},E=new n(25e3),D=new t(288),O=new t(32),k=0,A=0,j=d.i||0,M=0,F=v;j+2<p;++j){var I=T(j),L=j&32767,R=C[I];if(S[L]=R,C[I]=L,v<=j){var ae=p-j;if((k>7e3||M>24576)&&(ae>423||!g)){_=N(a,h,0,E,D,O,A,M,F,j-F,_),M=k=A=0,F=j;for(var z=0;z<286;++z)D[z]=0;for(var z=0;z<30;++z)O[z]=0}var B=2,V=0,H=x,U=L-R&32767;if(ae>2&&I==T(j-U))for(var W=Math.min(b,ae)-1,oe=Math.min(32767,j),se=Math.min(258,ae);U<=oe&&--H&&L!=R;){if(a[j+B]==a[j+B-U]){for(var G=0;G<se&&a[j+G]==a[j+G-U];++G);if(G>B){if(B=G,V=U,G>W)break;for(var K=Math.min(U,G-2),q=0,z=0;z<K;++z){var J=j-U+z&32767,Y=J-S[J]&32767;Y>q&&(q=Y,R=J)}}}L=R,R=S[L],U+=L-R&32767}if(V){E[M++]=268435456|l[B]<<18|f[V];var X=l[B]&31,Z=f[V]&31;A+=r[X]+i[Z],++D[257+X],++O[Z],v=j+B,++k}else E[M++]=a[j],++D[a[j]]}}for(j=Math.max(j,v);j<p;++j)E[M++]=a[j],++D[a[j]];_=N(a,h,g,E,D,O,A,M,F,j-F,_),g||(d.r=_&7|h[_/8|0]<<3,_-=7,d.h=C,d.p=S,d.i=j)}else{for(var Q=Math.max(p,v+g),j=v;j<Q;j+=65535){var $=j+65535;$>=p&&(h[_/8|0]=g,$=p),_=ie(h,_+1,a.subarray(j,$))}d.i=p}return w(m,0,c+ne(_)+u)},L=function(){var e=1,t=0;return{p:function(n){for(var r=e,i=t,a=n.length|0,o=0;o!=a;){for(var s=Math.min(o+2655,a);o<s;++o)i+=r+=n[o];r=(r&65535)+15*(r>>16),i=(i&65535)+15*(i>>16)}e=r,t=i},d:function(){return e%=65521,t%=65521,(e&255)<<24|(e&65280)<<8|(t&255)<<8|t>>8}}},R=function(t,n,r,i,a){if(!a&&(a={l:1},n.dictionary)){var o=n.dictionary.subarray(-32768),s=new e(o.length+t.length);s.set(o),s.set(t,o.length),t=s,a.w=o.length}return I(t,n.level==null?6:n.level,n.mem==null?a.l?Math.ceil(Math.max(8,Math.min(13,Math.log(t.length)))*1.5):20:12+n.mem,r,i,a)},ae=function(e,t,n){for(;n;++t)e[t]=n,n>>>=8},z=function(e,t){var n=t.level,r=n==0?0:n<6?1:n==9?3:2;if(e[0]=120,e[1]=r<<6|(t.dictionary&&32),e[1]|=31-(e[0]<<8|e[1])%31,t.dictionary){var i=L();i.p(t.dictionary),ae(e,2,i.d())}},B=/* @__PURE__ */ function(){function t(t,n){typeof t==`function`&&(n=t,t={}),this.ondata=n;var r=t&&t.dictionary&&t.dictionary.subarray(-32768);this.s={i:0,b:r?r.length:0},this.o=new e(32768),this.p=new e(0),r&&this.o.set(r)}return t.prototype.e=function(t){if(this.ondata||T(5),this.d&&T(4),!this.p.length)this.p=t;else if(t.length){var n=new e(this.p.length+t.length);n.set(this.p),n.set(t,this.p.length),this.p=n}},t.prototype.c=function(t){this.s.i=+(this.d=t||!1);var n=this.s.b,r=E(this.p,this.s,this.o);if(this.ondata(w(r,n,this.s.b),this.d),this.o=new e(r.buffer,r.byteOffset),this.s.b>262144){var i=this.o.subarray(this.s.b-32768,this.s.b);this.o.length>0xfffff&&(this.o=new e(524288)),this.o.set(i),this.s.b=32768}this.p=w(this.p,this.s.p/8|0),this.s.p&=7},t.prototype.push=function(e,t){this.e(e),this.c(t)},t}();function V(e,t){return E(e,{i:2},t&&t.out,t&&t.dictionary)}function H(e,t){t||={};var n=L();n.p(e);var r=R(e,t,t.dictionary?6:2,4);return z(r,t),ae(r,r.length-4,n.d()),r}var U=typeof TextEncoder<`u`&&/*#__PURE__*/ new TextEncoder,W=typeof TextDecoder<`u`&&/*#__PURE__*/ new TextDecoder;try{W.decode(F,{stream:!0})}catch{}var oe=function(e){for(var t=``,n=0;;){var r=e[n++],i=(r>127)+(r>223)+(r>239);if(n+i>e.length)return{s:t,r:w(e,n-1)};i?i==3?(r=((r&15)<<18|(e[n++]&63)<<12|(e[n++]&63)<<6|e[n++]&63)-65536,t+=String.fromCharCode(55296|r>>10,56320|r&1023)):i&1?t+=String.fromCharCode((r&31)<<6|e[n++]&63):t+=String.fromCharCode((r&15)<<12|(e[n++]&63)<<6|e[n++]&63):t+=String.fromCharCode(r)}};function se(t,n){if(n){for(var r=new e(t.length),i=0;i<t.length;++i)r[i]=t.charCodeAt(i);return r}if(U)return U.encode(t);for(var a=t.length,o=new e(t.length+(t.length>>1)),s=0,c=function(e){o[s++]=e},i=0;i<a;++i){if(s+5>o.length){var l=new e(s+8+(a-i<<1));l.set(o),o=l}var u=t.charCodeAt(i);u<128||n?c(u):u<2048?(c(192|u>>6),c(128|u&63)):u>55295&&u<57344?(u=65536+((u&1023)<<10)|t.charCodeAt(++i)&1023,c(240|u>>18),c(128|u>>12&63),c(128|u>>6&63),c(128|u&63)):(c(224|u>>12),c(128|u>>6&63),c(128|u&63))}return w(o,0,s)}function G(e,t){if(t){for(var n=``,r=0;r<e.length;r+=16384)n+=String.fromCharCode.apply(null,e.subarray(r,r+16384));return n}if(W)return W.decode(e);var i=oe(e),a=i.s,n=i.r;return n.length&&T(8),a}let K=new TextEncoder,q=(/* @__PURE__ */ new Uint32Array(256)).map((e,t)=>{let n=t;for(let e=0;e<8;e++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0});function J(e,t){for(let n of t)e=q[(e^n)&255]^e>>>8;return e>>>0}let Y=e=>(J(0xffffffff,e)^0xffffffff)>>>0;function X(e){if(e=e.replaceAll(`\\`,`/`),!e||/[\x00-\x1f:]/.test(e)||e.startsWith(`/`)||e.split(`/`).some(e=>!e||e===`.`||e===`..`))throw Error(`안전하지 않은 경로: `+e);return e}async function Z(e,t=0,n=e.size){return new Uint8Array(await e.slice(t,n).arrayBuffer())}let Q=e=>new DataView(e.buffer,e.byteOffset,e.byteLength),$=(e,t=0)=>Q(e).getUint32(t,!0);var ce=class e{blob;entries=[];constructor(e){this.blob=e}static async open(t){let n=new e(t),r=await Z(t,Math.max(0,t.size-65557)),i=r.length-22;for(;i>=0&&($(r,i)!==0x6054b50||i+22+Q(r).getUint16(i+20,!0)!==r.length);)i--;if(i<0)throw Error(`ZIP 끝 정보를 찾지 못했습니다.`);let a=Q(r),o=a.getUint16(i+10,!0),s=a.getUint32(i+12,!0),c=a.getUint32(i+16,!0);if(a.getUint16(i+4,!0)||a.getUint16(i+6,!0)||o===65535||c+s>t.size||s>33554432)throw Error(`분할/ZIP64 또는 잘못된 ZIP은 지원하지 않습니다.`);let l=await Z(t,c,c+s),u=Q(l),d=0,f=/* @__PURE__ */ new Set;for(let e=0;e<o;e++){if(d+46>l.length||$(l,d)!==33639248)throw Error(`ZIP 디렉터리 오류`);let e=u.getUint16(d+8,!0),r=u.getUint16(d+10,!0),i=u.getUint16(d+28,!0),a=u.getUint16(d+30,!0),o=u.getUint16(d+32,!0),s=l.subarray(d+46,d+46+i),c;try{c=new TextDecoder(`utf-8`,{fatal:!0}).decode(s)}catch{c=new TextDecoder(`shift_jis`,{fatal:!0}).decode(s)}for(let e=d+46+i;e+4<=d+46+i+a;){let t=u.getUint16(e,!0),n=u.getUint16(e+2,!0);if(e+=4,e+n>d+46+i+a)throw Error(`ZIP 확장 정보 오류`);t===28789&&n>=5&&l[e]===1&&$(l,e+1)===Y(s)&&(c=new TextDecoder(`utf-8`,{fatal:!0}).decode(l.subarray(e+5,e+n))),e+=n}if(d+=46+i+a+o,c.endsWith(`/`)||c.endsWith(`\\`))continue;c=X(c);let p=c.toLowerCase();if(f.has(p))throw Error(`ZIP 중복 경로: `+c);f.add(p);let m=d-(46+i+a+o),h={name:c,flags:e,method:r,crc:u.getUint32(m+16,!0),packed:u.getUint32(m+20,!0),size:u.getUint32(m+24,!0),offset:u.getUint32(m+42,!0),time:u.getUint16(m+12,!0)};if(h.size>734003200||h.offset+h.packed>t.size)throw Error(`ZIP 항목 크기 오류`);n.entries.push(h)}return n}async read(e,t=``){let n=await Z(this.blob,e.offset,e.offset+30);if(n.length!==30||$(n)!==67324752)throw Error(`ZIP 로컬 헤더 오류`);let r=e.offset+30+Q(n).getUint16(26,!0)+Q(n).getUint16(28,!0);if(r+e.packed>this.blob.size)throw Error(`잘린 ZIP 본문`);let i=await Z(this.blob,r,r+e.packed);if(e.flags&1){if(!t)throw Error(`한국어화 패치 비밀번호를 입력하세요.`);i=ue(i,t,e.flags&8?e.time>>>8:e.crc>>>24).slice()}if(e.method===8)i=V(i,{out:new Uint8Array(e.size)});else if(e.method!==0)throw Error(`지원하지 않는 ZIP 압축 방식: `+e.method);if(i.length!==e.size||Y(i)!==e.crc)throw Error(`ZIP CRC 오류: 비밀번호 또는 파일을 확인하세요.`);return i}async storedBlob(e){if(e.method!==0||e.flags&1||e.packed!==e.size)throw Error(`자동 글꼴 적용에는 무압축 웹용 묶음이 필요합니다.`);let t=await Z(this.blob,e.offset,e.offset+30);if(t.length!==30||$(t)!==67324752||Q(t).getUint16(8,!0)!==0||Q(t).getUint16(6,!0)&1)throw Error(`ZIP 로컬 헤더 오류`);let n=e.offset+30+Q(t).getUint16(26,!0)+Q(t).getUint16(28,!0);if(n+e.size>this.blob.size)throw Error(`잘린 ZIP 본문`);return this.blob.slice(n,n+e.size)}async readTo(e,t,n=``){let r=await Z(this.blob,e.offset,e.offset+30);if(r.length!==30||$(r)!==67324752)throw Error(`ZIP 로컬 헤더 오류`);let i=e.offset+30+Q(r).getUint16(26,!0)+Q(r).getUint16(28,!0),a=e.packed;if(i+a>this.blob.size)throw Error(`잘린 ZIP 본문`);let o;if(e.flags&1){if(!n)throw Error(`한국어화 패치 비밀번호를 입력하세요.`);if(a<12)throw Error(`잘린 암호 ZIP`);if(o=new le(n),o.decode(await Z(this.blob,i,i+12))[11]!==((e.flags&8?e.time>>>8:e.crc>>>24)&255))throw Error(`패치 비밀번호가 맞지 않습니다.`);i+=12,a-=12}let s=0xffffffff,c=0,l=[],u=t=>{if(c+=t.length,c>e.size)throw Error(`ZIP 압축 해제 크기 오류`);s=J(s,t),l.push(t)};if(e.method!==0&&e.method!==8)throw Error(`지원하지 않는 ZIP 압축 방식`);let d=e.method===8?new B(u):void 0;for(;a;){let e=Math.min(1048576,a),n=await Z(this.blob,i,i+e);i+=e,a-=e,o&&(n=o.decode(n)),d?d.push(n,a===0):u(n);for(let e of l)await t(e);l.length=0}if(c!==e.size||(s^0xffffffff)>>>0!==e.crc)throw Error(`ZIP CRC 오류: 비밀번호 또는 파일을 확인하세요.`)}},le=class{k0=305419896;k1=591751049;k2=878082192;constructor(e){for(let t of K.encode(e))this.update(t)}update(e){this.k0=(q[(this.k0^e)&255]^this.k0>>>8)>>>0,this.k1=Math.imul(this.k1+(this.k0&255)>>>0,0x8088405)+1>>>0,this.k2=(q[(this.k2^this.k1>>>24)&255]^this.k2>>>8)>>>0}decode(e){for(let t=0;t<e.length;t++){let n=(this.k2|2)&65535,r=e[t]^Math.imul(n,n^1)>>>8&255;e[t]=r,this.update(r)}return e}};function ue(e,t,n){if(e.length<12)throw Error(`잘린 암호 ZIP`);if(e=new le(t).decode(e),e[11]!==(n&255))throw Error(`패치 비밀번호가 맞지 않습니다.`);return e.subarray(12)}var de=class{write;offset=0;central=[];names=/* @__PURE__ */ new Set;constructor(e){this.write=e}async emit(e){await this.write(e),this.offset+=e.length}async add(e,t,n){if(e=X(e),this.names.has(e.toLowerCase()))throw Error(`출력 중복 경로`);this.names.add(e.toLowerCase());let r=0xffffffff;for(let e=0;e<t.size;e+=1048576)r=J(r,await Z(t,e,e+1048576));if(r=(r^0xffffffff)>>>0,n!==void 0&&r!==n)throw Error(`ZIP CRC 오류: `+e);let i=K.encode(e),a=this.offset,o=new Uint8Array(30+i.length),s=Q(o);s.setUint32(0,67324752,!0),s.setUint16(4,20,!0),s.setUint16(6,2048,!0),s.setUint16(12,23585,!0),s.setUint32(14,r,!0),s.setUint32(18,t.size,!0),s.setUint32(22,t.size,!0),s.setUint16(26,i.length,!0),o.set(i,30),await this.emit(o);for(let e=0;e<t.size;e+=1048576)await this.emit(await Z(t,e,e+1048576));let c=new Uint8Array(46+i.length),l=Q(c);l.setUint32(0,33639248,!0),l.setUint16(4,20,!0),l.setUint16(6,20,!0),l.setUint16(8,2048,!0),l.setUint16(14,23585,!0),l.setUint32(16,r,!0),l.setUint32(20,t.size,!0),l.setUint32(24,t.size,!0),l.setUint16(28,i.length,!0),l.setUint32(42,a,!0),c.set(i,46),this.central.push(c)}async close(){let e=this.offset;for(let e of this.central)await this.emit(e);let t=/* @__PURE__ */ new Uint8Array(22),n=Q(t);n.setUint32(0,0x6054b50,!0),n.setUint16(8,this.central.length,!0),n.setUint16(10,this.central.length,!0),n.setUint32(12,this.offset-e,!0),n.setUint32(16,e,!0),await this.emit(t)}};async function fe(e,t){if(new TextDecoder(`latin1`).decode(await Z(e,0,8))!==`RGSSAD\0`)throw Error(`RGSSAD v1 헤더 오류`);let n=0xdeadcafe,r=8,i=()=>{n=Math.imul(n,7)+3>>>0},a=async()=>{if(r+4>e.size)throw Error(`잘린 RGSSAD`);let t=$(await Z(e,r,r+4));return r+=4,t};for(;r<e.size;){let o=(await a()^n)>>>0;if(i(),o>65535||r+o>e.size)throw Error(`RGSSAD 경로 길이 오류`);let s=await Z(e,r,r+o);r+=o;for(let e=0;e<s.length;e++)s[e]^=n&255,i();let c;try{c=new TextDecoder(`utf-8`,{fatal:!0}).decode(s)}catch{c=new TextDecoder(`shift_jis`).decode(s)}c=X(c);let l=(await a()^n)>>>0;if(i(),r+l>e.size)throw Error(`잘린 RGSSAD 본문`);if(c===t){let t=await Z(e,r,r+l),i=n;for(let e=0;e<l;e+=4){for(let n=0;n<4&&e+n<l;n++)t[e+n]^=i>>>8*n&255;i=Math.imul(i,7)+3>>>0}return t}r+=l}throw Error(`RGSSAD에 필요한 파일 없음: `+t)}function pe(e){let t=0,n=[],r=[],i=n=>{if(n<0||t+n>e.length)throw Error(`잘린 Marshal`);let r=e.slice(t,t+n);return t+=n,r},a=()=>{let e=i(1)[0],t=e>127?e-256:e;if(!t)return 0;if(t>4)return t-5;if(t<-4)return t+5;let n=0,r=i(Math.abs(t));for(let e=0;e<r.length;e++)n+=r[e]*2**(8*e);return t>0?n:n-2**(8*r.length)},o=()=>{let e=String.fromCharCode(i(1)[0]);if(e===`i`)return a();if(e===`0`)return null;if(e===`T`)return!0;if(e===`F`)return!1;if(e===`@`){let e=a();if(e<0||e>=n.length)throw Error(`Marshal 참조 오류`);return n[e]}if(e===`;`){let e=a();if(e<0||e>=r.length)throw Error(`Marshal 심볼 오류`);return r[e]}if(e===`:`){let e=i(a());return r.push(e),e}if(e===`I`){let e=o(),t=a();for(let e=0;e<t;e++)o(),o();return e}if(e===`"`){let e=i(a());return n.push(e),e}if(e===`[`){let e=[];n.push(e);let t=a();if(t<0||t>1e6)throw Error(`Marshal 배열 크기 오류`);for(let n=0;n<t;n++)e.push(o());return e}throw Error(`지원하지 않는 Marshal 태그: `+e)};if(i(2).join(`,`)!==`4,8`)throw Error(`Marshal 4.8 필요`);let s=o();if(t!==e.length)throw Error(`Marshal 뒤에 불필요한 데이터`);return s}function me(e){let t=[4,8],n=e=>{if(!e)t.push(0);else if(e>0&&e<123)t.push(e+5);else if(e<0&&e>-124)t.push(e-5&255);else{for(let n=1;n<=4;n++)if(e>=0&&e<2**(8*n)||e<0&&e>=-(2**(8*n))){t.push(e>=0?n:256-n);for(let r=0;r<n;r++)t.push(e>>>8*r&255);return}throw Error(`Marshal 정수 범위 오류`)}},r=e=>{if(typeof e==`number`)t.push(105),n(e);else if(e instanceof Uint8Array){t.push(34),n(e.length);for(let n of e)t.push(n)}else if(Array.isArray(e)){t.push(91),n(e.length);for(let t of e)r(t)}else throw Error(`지원하지 않는 Marshal 출력`)};return r(e),new Uint8Array(t)}var he=`﻿# encoding: UTF-8\r
# 웹에서는 INI와 경로를 UTF-8로 통일하므로 ANSI 왕복 변환을 하지 않는다.\r
module EasyConv\r
  def s2u(text)\r
    text.to_s.delete("\\0")\r
  end\r
  def u2s(text)\r
    text.to_s.delete("\\0")\r
  end\r
  module_function :s2u, :u2s\r
end\r
`,ge=`﻿# encoding: UTF-8\r
# 게임 본체 INI는 읽기 전용, 변경 설정은 코어의 저장 파일시스템에 둔다.\r
class Ini_File\r
  def initialize(filename)\r
    normalized = filename.to_s.tr("\\\\", "/")\r
    raise ArgumentError, "Unsupported INI path" unless normalized.downcase == "game.ini"\r
    @base = "Game.ini"\r
    @overlay = "WebSettings.ini"\r
  end\r
\r
  def read_ini(path)\r
    table = {}\r
    section = ""\r
    return table unless FileTest.exist?(path)\r
    File.open(path, "rb") do |file|\r
      file.each_line do |line|\r
        line = line.sub(/\\A\\xEF\\xBB\\xBF/n, "").strip\r
        next if line.empty? || line[0, 1] == ";" || line[0, 1] == "#"\r
        if line =~ /\\A\\[([^\\]]+)\\]\\z/\r
          section = $1.strip.downcase\r
        elsif line.include?("=")\r
          key, value = line.split("=", 2)\r
          table[section] ||= {}\r
          table[section][key.strip.downcase] = value.strip\r
        end\r
      end\r
    end\r
    table\r
  end\r
\r
  def get_profile(section, key)\r
    section, key = section.to_s.downcase, key.to_s.downcase\r
    base, overlay = read_ini(@base), read_ini(@overlay)\r
    value = (overlay[section] || {})[key]\r
    value = (base[section] || {})[key] if value.nil?\r
    value.nil? || value.empty? ? nil : value\r
  end\r
\r
  def write_profile(section, key, value)\r
    section, key = section.to_s.downcase, key.to_s.downcase\r
    value = value.to_s\r
    raise ArgumentError, "Invalid INI field" if [section, key, value].any? { |v| v =~ /[\\r\\n\\x00]/ } || section =~ /[\\[\\]]/ || key.include?("=")\r
    table = read_ini(@overlay)\r
    table[section] ||= {}\r
    table[section][key] = value\r
    File.open(@overlay, "wb") do |file|\r
      table.keys.sort.each do |name|\r
        file.write("[#{name}]\\n")\r
        table[name].keys.sort.each { |k| file.write("#{k}=#{table[name][k]}\\n") }\r
      end\r
    end\r
    puts "[web-patch] INI saved: #{section}/#{key}"\r
    1\r
  end\r
end\r
puts "[web-patch] INI replacement loaded"\r
`,_e=`﻿# encoding: UTF-8\r
# DLL 없이 RGSS2 공개 API만 사용한다. 특수 합성과 반경은 근사 처리한다.\r
module Hn_Rg_Bitmap\r
  def self.blur(bitmap, radius = 1)\r
    [radius.to_i, 0].max.times { bitmap.blur }\r
    0\r
  end\r
\r
  def self.change_tone(bitmap, red = 0, green = 0, blue = 0, simplify = 1)\r
    # 게임의 문자 스프라이트 재착색 용도. 알파를 보존하고 지정 RGB로 칠한다.\r
    bitmap.height.times do |y|\r
      bitmap.width.times do |x|\r
        color = bitmap.get_pixel(x, y)\r
        next if color.alpha == 0\r
        bitmap.set_pixel(x, y, Color.new(red, green, blue, color.alpha))\r
      end\r
    end\r
    0\r
  end\r
\r
  def self.blend_blt(dest, x, y, src, rect, blend_type = 0, opacity = 255)\r
    puts "[web-patch] special blend approximated: #{blend_type}" if blend_type != 0\r
    dest.blt(x, y, src, rect, opacity)\r
    0\r
  end\r
\r
  def self.get_pixel_data(bitmap)\r
    data = ""\r
    bitmap.height.times do |y|\r
      bitmap.width.times do |x|\r
        c = bitmap.get_pixel(x, y)\r
        data << [c.blue.to_i, c.green.to_i, c.red.to_i, c.alpha.to_i].pack("C4")\r
      end\r
    end\r
    data\r
  end\r
\r
  def self.set_pixel_data(bitmap, data)\r
    raise ArgumentError, "Invalid pixel data" unless data.size == bitmap.width * bitmap.height * 4\r
    bitmap.height.times do |y|\r
      bitmap.width.times do |x|\r
        b, g, r, a = data[(y * bitmap.width + x) * 4, 4].unpack("C4")\r
        bitmap.set_pixel(x, y, Color.new(r, g, b, a))\r
      end\r
    end\r
    0\r
  end\r
end\r
\r
class Bitmap\r
  def blur2(radius = 1)\r
    Hn_Rg_Bitmap.blur(self, radius)\r
  end\r
  def change_tone(red, green, blue, simplify = 1)\r
    Hn_Rg_Bitmap.change_tone(self, red, green, blue, simplify)\r
  end\r
  def blend_blt(x, y, src, rect, blend_type = 0, opacity = 255)\r
    Hn_Rg_Bitmap.blend_blt(self, x, y, src, rect, blend_type, opacity)\r
  end\r
  def _dump(limit)\r
    return "" if disposed?\r
    [width, height].pack("V2") + Zlib::Deflate.deflate(Hn_Rg_Bitmap.get_pixel_data(self))\r
  end\r
  def self._load(data)\r
    if data.empty?\r
      bitmap = new(1, 1)\r
      bitmap.dispose\r
      return bitmap\r
    end\r
    w, h = data.unpack("V2")\r
    bitmap = new(w, h)\r
    Hn_Rg_Bitmap.set_pixel_data(bitmap, Zlib::Inflate.inflate(data[8, data.size-8]))\r
    bitmap\r
  end\r
end\r
puts "[web-patch] Bitmap replacement loaded"\r
`,ve=`﻿# encoding: UTF-8\r
# 디버그 창만 비활성화한다. 게임의 p/print와 오류 출력은 덮어쓰지 않는다.\r
module HnDebugWindow\r
  def self.opened?; false; end\r
  def self.getHWND; 0; end\r
  def self.show; 0; end\r
  def self.hide; 0; end\r
  def self.destroy; 0; end\r
  def self.clear; 0; end\r
  def self.dwprint(*args); nil; end\r
  def self.dwprint2(*args); nil; end\r
end\r
\r
def dp(*args); nil; end\r
def dp2(*args); nil; end\r
def dprint(*args); nil; end\r
def dprint2(*args); nil; end\r
`,ye=`﻿# encoding: UTF-8\r
# libretro의 실제 FreeType family에 기본 글꼴과 별칭을 직접 연결한다.\r
Font.default_name = "Noto Sans KR"\r
raise "Noto Sans KR font missing" unless Font.exist?("Noto Sans KR")\r
\r
# 존재 검사와 실제 글꼴 로드는 다른 경로다. 게임에서 쓰는 크기/굵기와\r
# 명시적 Arial 및 이전 별칭도 실제 draw_text로 검사해 지연 실패를 드러낸다.\r
probe = nil\r
begin\r
  probe = Bitmap.new(256, 64)\r
  ["Noto Sans KR", "Arial", "Galmuri11", "Galmuri11 Regular", "Ume Gothic"].each do |name|\r
    probe.font.name = name\r
    [17, 17.5, 18, 20, 22, 24, 32].each do |size|\r
      probe.font.size = size\r
      [false, true].each do |bold|\r
        [false, true].each do |italic|\r
          probe.font.bold = bold\r
          probe.font.italic = italic\r
          probe.clear\r
          probe.draw_text(probe.rect, "00:00 한글 あア 戻≒")\r
        end\r
      end\r
    end\r
    puts "[web-patch] Font raster probe passed: #{name}"\r
  end\r
ensure\r
  probe.dispose if probe && !probe.disposed?\r
end\r
puts "[web-patch] Font ready: #{Font.exist?('Noto Sans KR')}, size=#{Font.default_size}"\r
`,be=`# encoding: UTF-8\r
# Ruby 1.8 호환 모드가 건너뛰는 코어의 Marshal UTF-8 보정을 복원한다.\r
# preload는 구문 변환 없이 실행되어 이 코드 자체는 현대 Ruby로 동작한다.\r
module WebTextEncoding\r
  def self.normalize(value)\r
    if value.is_a?(String) && value.encoding == Encoding::ASCII_8BIT\r
      candidate = value.dup.force_encoding(Encoding::UTF_8)\r
      # zlib/픽셀/기타 바이너리는 바이트를 손실시키거나 임의 디코딩하지 않는다.\r
      if candidate.valid_encoding?\r
        return candidate if value.frozen?\r
        value.force_encoding(Encoding::UTF_8)\r
      end\r
    end\r
    value\r
  end\r
end\r
\r
class << Marshal\r
  unless method_defined?(:web_original_load)\r
    # 아이폰 앱 엔진의 Marshal.load는 두 번째 인자(콜백)를 버리거나 거절한다.\r
    # 그때는 엔진이 남겨 둔 루비 원래 함수(_mkxp_load_alias)를 쓴다.\r
    called = false\r
    begin\r
      ::Marshal.load(::Marshal.dump('a'), proc { |value| called = true; value })\r
    rescue ArgumentError\r
      nil\r
    end\r
    alias_method :web_original_load, called ? :load : :_mkxp_load_alias\r
    def load(source, callback = nil)\r
      web_original_load(source, proc do |value|\r
        value = WebTextEncoding.normalize(value)\r
        callback ? callback.call(value) : value\r
      end)\r
    end\r
    alias_method :restore, :load\r
  end\r
end\r
\r
# 기존 동작을 보존하며 문자열/공유 참조/바이너리/사용자 콜백을 시작 시 검사한다.\r
text = "한글 タイトルに戻る"\r
binary = "\\xFF\\xFE\\x00".b\r
shared = text.b\r
fixture = [shared, shared, binary]\r
fixture << fixture\r
restored = Marshal.load(Marshal.dump(fixture))\r
raise "Marshal UTF-8 normalization failed" unless restored[0].encoding == Encoding::UTF_8 && restored[0].include?("タイトル")\r
raise "Marshal references changed" unless restored[0].equal?(restored[1]) && restored[3].equal?(restored)\r
raise "Marshal binary changed" unless restored[2].encoding == Encoding::ASCII_8BIT && restored[2].bytes == binary.bytes\r
seen_utf8 = false\r
Marshal.restore(Marshal.dump(text.b), proc { |value| seen_utf8 = value.encoding == Encoding::UTF_8 if value.is_a?(String); value })\r
raise "Marshal callback failed" unless seen_utf8\r
puts "[web-patch] Marshal UTF-8 normalization ready (references/binary/callback passed)"\r
\r
# 코어는 먼저 소스를 풀고 preload 뒤에 slot 3을 eval한다.\r
# 원래 ASCII-8BIT 소스를 eval하면 일본어/한글 리터럴도 바이너리가 된다.\r
# 소스 바이트와 줄 번호는 바꾸지 않고 평가 인코딩만 명시한다.\r
source_count = 0\r
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS\r
  $RGSS_SCRIPTS.each do |entry|\r
    next unless entry.is_a?(Array) && entry[3].is_a?(String)\r
    source = entry[3].dup.force_encoding(Encoding::UTF_8)\r
    raise "Invalid UTF-8 game script" unless source.valid_encoding?\r
    entry[3] = source\r
    source_count += 1\r
  end\r
end\r
puts "[web-patch] UTF-8 eval sources ready: #{source_count}"\r
`,xe=`﻿# encoding: UTF-8\r
# 이 게임이 쓰는 Ruby 1.8 Precision의 정수/실수 변환을 Numeric에 복원한다.\r
class Numeric\r
  unless method_defined?(:prec_i)\r
    def prec_i\r
      to_i\r
    end\r
  end\r
  unless method_defined?(:prec_f)\r
    def prec_f\r
      to_f\r
    end\r
  end\r
end\r
raise "prec_i conversion failed" unless 7.9.prec_i == 7 && (-7.9).prec_i == -7 && 5.prec_i == 5\r
raise "prec_f conversion failed" unless 5.prec_f == 5.0 && 5.prec_f.is_a?(Float)\r
puts "[web-patch] Numeric prec_i/prec_f ready"\r
`,Se=`# encoding: UTF-8
# 타이틀 복귀는 웹 화면이 페이지를 새로 열어 처리한다. 그때는 오프닝 맵을 건너뛴다.
# 웹 화면은 게임 시작 전에 준비 표식 옆에 건너뛰기 표식을 쓴다. 실행 중 신호는 쓰지 않는다.
module WebTitleReturn
  READY = '/Save/.web-title-ready'
  SKIP = '/Save/.web-title-skip'
  def self.take_skip
    return false unless File.exist?(SKIP)
    skip = File.open(SKIP,'rb') { |f| f.read(1) } == "\\x01"
    # 이 코어의 /Save 절대 경로 삭제는 EIO를 내므로 소비 표식을 덮어쓴다.
    File.open(SKIP,'wb') { |f| f.write("\\x00") } if skip
    skip
  rescue StandardError
    false
  end
  File.open(READY,'wb') { |f| f.write('1') } rescue nil
  SKIP_OPENING = take_skip
end
opening=$RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?('$rx_top_event_before_title = true') }
raise 'Opening script not found for title return' unless opening
opening[3]+="\\n$rx_top_event_before_title=false if WebTitleReturn::SKIP_OPENING\\n"
puts "[web-patch] Title return ready: reload / skip opening=#{WebTitleReturn::SKIP_OPENING}"
`,Ce=`# encoding: UTF-8
# 6만 5천 줄짜리 anime_pattern(약 350MB)과 1만 4천 줄짜리 z1field(약 44MB)를 루비가 통째로 번역하는 순간 WASM 메모리가 튄다.
# 아이폰은 이 크기에서 게임을 강제로 다시 연다. case 분기를 조각 메서드로 나눠 하나씩 번역한다.
# 원래 줄 번호를 지키고, 조각 번역이 하나라도 실패하면 원래 메서드를 그대로 번역한다.
module WebMethodSplit
  FALL = Object.new.freeze
  MISS = Object.new.freeze
  PENDING = {}
  NAMES = {}
  CHUNK_LINES = 2500
  IDENT = '[a-z_][A-Za-z0-9_]*'
  IDENT_RE = /#{IDENT}/
  COMMENT = /#(?!\\{)[^\\n]*/
  ASSIGN = /(?<![\\w@$.:?!])(#{IDENT})[ \\t]*(?:\\|\\||&&|\\*\\*|<<|>>|[-+*\\/%|&^])?=(?![=~>])/
  MULTI = /(?<![\\w@$.:])((?:\\*?#{IDENT}[ \\t]*,[ \\t]*)+\\*?#{IDENT})[ \\t]*,?[ \\t]*=(?![=~>])/
  FOR = /\\bfor[ \\t]+(#{IDENT}(?:[ \\t]*,[ \\t]*#{IDENT})*)[ \\t]+in\\b/
  WORD = /(?<![\\w@$.:])#{IDENT}/

  EQ_LINE = /^[^\\n=]*=[^\\n]*/
  # 메서드 지역 변수가 되는 이름(대입·다중 대입·for 변수)을 모은다. = 가 있는 줄만 C 정규식으로 골라 훑는다.
  # words가 참이면 등장 낱말도 돌려준다(짧은 case 뒷부분에만 쓴다).
  def self.scan_code(text, words = false)
    code = text.gsub(COMMENT, '')
    eq = code.scan(EQ_LINE).join("\\n")
    names = eq.scan(ASSIGN).flatten
    eq.scan(MULTI).each { |m| names.concat(m[0].scan(IDENT_RE)) } if eq.include?(',')
    code.scan(FOR).each { |m| names.concat(m[0].scan(IDENT_RE)) } if code.include?('for')
    [names.uniq, words ? code.scan(WORD).uniq : nil]
  end

  # 성공하면 [새 원문, 작업], 구조가 예상과 다르면 [nil, 이유]를 돌려준다. 받은 원문은 바꾸지 않는다.
  def self.split_source(text, name, file, chunk_lines = CHUNK_LINES)
    # 일본어가 섞인 UTF-8에서 글자 위치 계산은 매번 처음부터 세므로 느리다. 바이트 문자열로 자르고 끝에 UTF-8로 되돌린다.
    src = text.b
    head = /^([ \\t]*)def[ \\t]+#{Regexp.escape(name)}(?:[ \\t]*\\([ \\t]*([^()#\\r\\n]*?)[ \\t]*\\)|[ \\t]+([^()#\\r\\n]*?))?[ \\t]*\\r?$/
    m = head.match(src) or return [nil, 'def not found']
    indent = m[1]
    params = (m[2] || m[3] || '').strip
    return [nil, 'params'] unless params =~ /\\A(?:#{IDENT}(?:[ \\t]*,[ \\t]*#{IDENT})*)?\\z/
    param_list = params.split(',').map(&:strip)
    body_from = m.end(0) + 1
    e_m = /^#{indent}end[ \\t]*\\r?$/.match(src, body_from) or return [nil, 'end not found']
    region = src[body_from...e_m.begin(0)]
    return [nil, 'nested definition'] if region =~ /^ {0,#{indent.size}}(?:def|class|module|end)\\b/
    body_indent = indent + '  '
    c_m = /^[ \\t]*case\\b[^\\n]*/.match(region) or return [nil, 'case not found']
    case_line = c_m[0]
    return [nil, 'case shape'] unless case_line =~ /\\A#{body_indent}case[ \\t]+(#{IDENT})[ \\t]*\\r?\\z/ && param_list.include?($1)
    # case 앞에서 만든 지역 변수는 조각 메서드에 인자로 넘긴다(같은 객체·같은 값).
    carry = (scan_code(region[0...c_m.begin(0)])[0] - param_list).sort
    args = (param_list + carry).join(', ')
    case_from = c_m.end(0) + 1
    ce_m = /^#{body_indent}end[ \\t]*\\r?$/.match(region, case_from) or return [nil, 'case end not found']
    case_body = region[case_from...ce_m.begin(0)]
    after = region[ce_m.end(0)..-1]
    starts = []
    case_body.scan(/^#{body_indent}when\\b/) { starts << $~.begin(0) }
    return [nil, 'few branches'] if starts.size < 2
    return [nil, 'code before first when'] unless case_body[0...starts[0]].gsub(COMMENT, '').strip.empty?
    # 분기 시작 줄 번호를 누적해 약 chunk_lines줄마다 자른다. 첫 조각은 case 다음 줄부터 시작한다.
    cuts = [0]
    cut_lines = [0]
    line = 0
    anchor = nil
    previous = 0
    starts.each do |pos|
      line += case_body[previous...pos].count("\\n")
      previous = pos
      if anchor.nil?
        anchor = line
      elsif line - anchor >= chunk_lines
        cuts << pos
        cut_lines << line
        anchor = line
      end
    end
    return [nil, 'single chunk'] if cuts.size < 2
    base = src[0, body_from + case_from].count("\\n") + 1
    texts = cuts.each_with_index.map { |s, k| case_body[s...(cuts[k + 1] || case_body.size)] }
    scans = texts.map { |text| scan_code(text) }
    out = (scans.map(&:first).flatten.uniq & scan_code(after, true)[1]).sort
    case_expr = case_line.strip
    before = []
    chunks = texts.each_with_index.map do |text, k|
      # 원래 메서드에서 앞 분기에 대입된 이름은 뒤 분기 어디서든 지역 변수(분기 시작 때 nil)다. 그대로 미리 선언한다.
      pre = ((before | out) - param_list - carry).sort
      before |= scans[k][0]
      # a = b = … = nil로 이으면 이름마다 번역이 한 겹씩 깊어져 스택이 좁은 아이폰에서 엔진이 죽는다. 따로 대입한다.
      code = "def __wp_split_#{name}_#{k}(#{args})\\n" +
        pre.map { |v| v + ' = nil' }.join('; ') + "\\n" + case_expr + "\\n" + text +
        "else\\nreturn WebMethodSplit::MISS\\nend\\n[WebMethodSplit::FALL#{out.map { |v| ', ' + v }.join}]\\nend\\n"
      [code.force_encoding(Encoding::UTF_8), file, base + cut_lines[k] - 3]
    end
    call = args.empty? ? "WebMethodSplit.dispatch(self, :#{name})" : "WebMethodSplit.dispatch(self, :#{name}, #{args})"
    dispatch = ["#{body_indent}__wp_r = #{call}",
      "#{body_indent}return __wp_r unless WebMethodSplit::MISS.equal?(__wp_r) || (Array === __wp_r && WebMethodSplit::FALL.equal?(__wp_r[0]))"]
    # 어느 분기도 안 맞으면 원래처럼 변수를 건드리지 않는다(대입문이 있으므로 지역 변수로는 잡힌다).
    dispatch << "#{body_indent}#{out.join(', ')}, = __wp_r[1..-1] unless WebMethodSplit::MISS.equal?(__wp_r)" unless out.empty?
    # case 줄부터 case 끝 줄까지를 같은 줄 수의 분배 코드로 바꿔 뒤쪽 줄 번호를 그대로 둔다.
    case_start = body_from + c_m.begin(0)
    case_stop = body_from + ce_m.end(0)
    newlines = src[case_start...case_stop].count("\\n")
    return [nil, 'short case'] if newlines < dispatch.size - 1
    # 원래 메서드 끝 end 바로 뒤(줄 끝 \\r 앞)에 조각 정의 호출을 붙인다.
    end_insert = e_m.begin(0) + indent.size + 3
    source = src[0...case_start] + dispatch.join("\\n") + "\\n" * (newlines - dispatch.size + 1) +
      src[case_stop...end_insert] + ";WebMethodSplit.define(self, :#{name})" + src[end_insert..-1]
    job = {chunks: chunks, original: src[m.begin(0)...e_m.end(0)].force_encoding(Encoding::UTF_8), file: file,
      line: src[0, m.begin(0)].count("\\n") + 1, out: out, carry: carry,
      names: chunks.size.times.map { |k| :"__wp_split_#{name}_#{k}" }}
    [source.force_encoding(Encoding::UTF_8), job]
  end

  def self.install(entry, index, name)
    file = format('%03d:%s', index, entry[1].to_s)
    started = Time.now.to_f
    source, job = split_source(entry[3], name, file)
    elapsed = ((Time.now.to_f - started) * 1000).round
    unless source
      puts "[web-patch] Method split skipped: #{name} (#{job})"
      return false
    end
    job[:entry] = entry
    job[:whole] = entry[3]
    entry[3] = source
    PENDING[name.to_sym] = job
    NAMES[name.to_sym] = job[:names]
    puts "[web-patch] Method split prepared: #{name} chunks=#{job[:chunks].size} out=#{job[:out].join(',')} carry=#{job[:carry].join(',')} #{elapsed}ms"
    true
  end

  # 클래스 본문에서 원래 메서드 끝 줄 바로 뒤에 호출된다. 조각마다 따로 번역해 메모리 최고치를 낮춘다.
  def self.define(klass, name)
    job = PENDING.delete(name) or return
    started = Time.now.to_f
    begin
      job[:chunks].each { |code, file, line| klass.module_eval(code, file, line) }
      elapsed = ((Time.now.to_f - started) * 1000).round
      puts "[web-patch] Method split ready: #{name} chunks=#{job[:chunks].size} #{elapsed}ms"
    rescue ScriptError, StandardError => e
      puts "[web-patch] Method split fallback: #{name} #{e.class}: #{e.message.to_s[0, 160]}"
      NAMES.delete(name)
      # 앱에서 타이틀로 돌아가면 이 칸을 다시 읽는다. 그때도 원래 메서드가 되도록 본문을 되돌린다.
      job[:entry][3] = job[:whole]
      klass.module_eval(job[:original], job[:file], job[:line])
    end
  end

  def self.dispatch(obj, name, *args)
    NAMES[name].each do |sym|
      result = obj.__send__(sym, *args)
      return result unless MISS.equal?(result)
    end
    MISS
  end
end

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  # 메서드 이름 → 정의 줄. 최고 메모리를 실제로 낮추는 것만 고른다(battle_start는 영향 없음 확인).
  {'anime_pattern' => /^  def anime_pattern n\\r?$/, 'z1field' => /^  def z1field event_no\\r?$/}.each do |name, pattern|
    index = $RGSS_SCRIPTS.index { |entry| entry.is_a?(Array) && entry[3].is_a?(String) && entry[3].match?(pattern) }
    if index
      WebMethodSplit.install($RGSS_SCRIPTS[index], index, name)
    else
      puts "[web-patch] Method split skipped: #{name} (script not found)"
    end
  end
end
`,we=`# encoding: UTF-8\r
# 일반 실행은 2초마다 한 줄만 출력한다. 연산별 래퍼는 로컬 비교 묶음에서만 켠다.\r
module WebPerformance\r
  PROFILE = false\r
  @counts = {}\r
  def self.now\r
    Time.now.to_f * 1000.0\r
  end\r
  def self.frame\r
    time = now\r
    scene = $scene ? $scene.class.to_s : 'nil'\r
    scene_key = $scene ? $scene.object_id : nil\r
    if !@last || time - @last > 4000.0 || time < @last || scene_key != @scene_key\r
      puts '[WP_RESET]' if @last\r
      @start = time\r
      @frames = 0\r
      @polls = 0\r
      @counts = {} if PROFILE\r
    else\r
      @frames += 1\r
    end\r
    @last = time\r
    @scene = scene\r
    @scene_key = scene_key\r
    elapsed = time - @start\r
    if elapsed >= 2000.0\r
      puts "[WP_POLL]\\t#{@polls}\\t#{@frames}"\r
      @polls = 0\r
      puts ["[WP_FRAME]", @frames, elapsed, scene].join("\\t")\r
      if PROFILE\r
        @counts.keys.sort.each do |key|\r
          puts (["[WP_OP]", scene, key] + @counts[key]).join("\\t")\r
        end\r
        @counts = {}\r
      end\r
      @start = time\r
      @frames = 0\r
    end\r
  end\r
  KEYS = [Input::DOWN, Input::LEFT, Input::RIGHT, Input::UP, Input::A, Input::B, Input::C,\r
          Input::X, Input::Y, Input::Z, Input::L, Input::R]\r
  @polls = 0\r
  @held = 0\r
  # 버튼이 게임까지 닿았는지 웹 화면이 알 수 있게 새로 눌린 순간만 알린다.\r
  def self.input\r
    @polls += 1\r
    held = 0\r
    KEYS.each_with_index { |key, i| held |= 1 << i if Input.press?(key) }\r
    puts '[WP_KEY]' if held & ~@held != 0\r
    @held = held\r
  end\r
  def self.wrap(owner, name)\r
    return unless owner.method_defined?(name) || owner.private_method_defined?(name)\r
    visibility = owner.private_method_defined?(name) ? :private : :public\r
    original = ('web_perf_' + name.to_s).to_sym\r
    owner.send(:alias_method, original, name)\r
    owner.send(:define_method, name) do |*args, &block|\r
      started = WebPerformance.now\r
      begin\r
        send(original, *args, &block)\r
      ensure\r
        WebPerformance.record(name.to_s, WebPerformance.now - started)\r
      end\r
    end\r
    owner.send(visibility, name)\r
  end\r
  def self.record(name, elapsed)\r
    row = (@counts[name] ||= [0, 0.0, 0.0])\r
    row[0] += 1\r
    row[1] += elapsed\r
    row[2] = elapsed if elapsed > row[2]\r
  end\r
end\r
class << Graphics\r
  alias_method :web_perf_update, :update\r
  def update\r
    result = web_perf_update\r
    WebPerformance.frame\r
    result\r
  end\r
end\r
class << Input\r
  alias_method :web_perf_update, :update\r
  def update\r
    result = web_perf_update\r
    WebPerformance.input\r
    result\r
  end\r
end\r
if WebPerformance::PROFILE\r
  [:initialize, :draw_text, :blt, :stretch_blt, :fill_rect, :clear, :clear_rect,\r
   :gradient_fill_rect, :blur, :radial_blur, :hue_change].each do |name|\r
    WebPerformance.wrap(Bitmap, name)\r
  end\r
end\r
`,Te=`# encoding: UTF-8\r
# 네 초기화 테이블만 보관한다. 저장 파일·맵·일반 데이터는 원래 load_data를 쓴다.\r
# _chaskill의 문자열은 화면 출력의 gsub!로 바뀔 수 있어 매번 별도 객체로 돌려준다.\r
module WebDataCache\r
  PATHS = ['Data/_chaskill.rvdata', 'Data/_scombo.rvdata',\r
           'Data/_tecspark.rvdata', 'Data/_card_compo.rvdata'].freeze\r
\r
  # 원본 테이블의 배열/문자열 공유 참조도 복사 안에서는 유지한다.\r
  # 예상 밖 사용자 객체가 있으면 캐시하지 않아 Marshal 훅 등의 의미를 바꾸지 않는다.\r
  def self.table?(value, seen = {})\r
    return true if value.nil? || value.equal?(true) || value.equal?(false) || value.instance_of?(Integer) || value.instance_of?(Float)\r
    return false unless (value.instance_of?(Array) || value.instance_of?(String)) && value.instance_variables.empty?\r
    return true if seen[value.object_id]\r
    seen[value.object_id] = true\r
    value.instance_of?(String) || value.all? { |entry| table?(entry, seen) }\r
  end\r
\r
  def self.copy(value, seen = {})\r
    return value unless value.instance_of?(Array) || value.instance_of?(String)\r
    return seen[value.object_id] if seen.has_key?(value.object_id)\r
    result = value.instance_of?(String) ? value.dup : []\r
    seen[value.object_id] = result\r
    value.each { |entry| result << copy(entry, seen) } if value.instance_of?(Array)\r
    result\r
  end\r
\r
  class Store\r
    def initialize\r
      @entries = {}\r
    end\r
\r
    def fetch(path)\r
      return yield unless path.instance_of?(String) && PATHS.include?(path)\r
      unless @entries.has_key?(path)\r
        value = yield\r
        return value unless WebDataCache.table?(value)\r
        @entries[path.dup.freeze] = value\r
      end\r
      value = @entries[path]\r
      path == PATHS[0] ? WebDataCache.copy(value) : value\r
    end\r
  end\r
\r
  STORE = Store.new\r
end\r
\r
module Kernel\r
  unless private_method_defined?(:web_data_cache_original_load_data)\r
    alias_method :web_data_cache_original_load_data, :load_data\r
    def load_data(*args, &block)\r
      return web_data_cache_original_load_data(*args, &block) unless args.length == 1 && !block\r
      WebDataCache::STORE.fetch(args[0]) { web_data_cache_original_load_data(*args) }\r
    end\r
    private :load_data, :web_data_cache_original_load_data\r
  end\r
end\r
`,Ee=`# encoding: UTF-8
# 기본 아이템 장면에 남아 있는 VX 기본 해상도만 보정한다.
# 선택·소지품·세이브 처리는 원래 메서드를 그대로 사용한다.
module WebScreenLayout
  def self.install
    return if @installed || !Object.const_defined?(:Scene_Item)
    @installed = true
    ::Scene_Item.class_eval do
      alias_method :web_screen_layout_start, :start
      def start
        web_screen_layout_start
        @viewport.rect = Rect.new(0, 0, 640, 480)
        @help_window.height = 112
        @help_window.create_contents
        @item_window.width = 640
        @item_window.y = 112
        @item_window.height = 368
        @item_window.instance_variable_set(:@spacing, 0)
        @item_window.create_contents
        @item_window.refresh
        @item_window.update_help
      end
    end
    puts '[web-patch] Screen layout ready: item=640x480 help=112'
  end
end
module Graphics
  class << self
    alias_method :web_screen_layout_update, :update
    def update
      WebScreenLayout.install
      web_screen_layout_update
    end
  end
end
`,De=`# encoding: UTF-8
# 사용자 번들의 문자표를 읽는다. 게임 스크립트나 추출된 문자표를 배포하지 않는다.
# Cache의 같은 좌표를 교체하므로 output_mozi 외의 직접 blt도 함께 적용된다.
module WebImageText
  MAPS = {}
  SHEETS = {'suuzi_eigo'=>'数字英語', 'tokusyumozi'=>'文字_特殊',
            'enemy'=>'文字_enemy', 'skill'=>'文字_skill', 'item'=>'文字_item', 'etc'=>'文字_etc'}
  # 글리프가 아닌 메뉴 문구 아틀라스. 실제 그림과 호출 Rect를 대조한 영역만 교체한다.
  MENU_REGIONS = [
    [0,0,64,32,'이동'],[64,0,64,32,'싸우다'],[0,32,64,32,'메뉴'],[64,32,64,32,'메뉴'],
    [0,64,64,32,'맵'],[64,64,64,32,'도망'],
    [0,96,128,32,'능력치'],[128,96,128,32,'줄거리'],[256,96,128,32,'전투 기록'],
    [0,128,128,32,'카드'],[128,128,128,32,'S 콤보'],[256,128,128,32,'카드 합성'],
    [0,160,128,32,'세이브'],[128,160,128,32,'작전'],[256,160,128,32,'옵션'],
    [128,192,128,32,'오토'],[128,224,128,32,'매뉴얼'],
    [0,192,112,24,'전투력'],[0,216,112,24,'방어력'],[0,240,112,24,'스피드'],
    [0,264,112,24,'경험치'],[0,288,112,24,'레벨업까지'],[0,312,112,24,'필살기'],
    [0,336,112,20,'소모 KI'],[0,356,112,20,'횟수'],[0,376,112,20,'격파수'],
    [0,396,112,20,'고유 스킬'],[0,416,112,20,'추가 스킬']
  ]

  def self.read_map(source, ending = false)
    maps = {}
    seen = {}
    source.scan(/when "([^"\\n]*)"([^\\n]*)\\n(.*?)(?=\\n\\s*(?:when |else\\b))/m) do |character, note, body|
      next if character.empty? || seen[character]
      seen[character] = true
      x = body[/mozi_x = (\\d+)/, 1]
      y = body[/mozi_y = (\\d+|listnoy)/, 1]
      next unless x && y
      sheet = ending ? '文字_Z1_スタッフロール' : '文字_Z3'
      SHEETS.each { |flag, name| sheet = name if body.include?(flag + ' = true') } unless ending
      # 탁점은 별도 이미지이며 같은 칸의 한글을 일본어로 덮어쓰면 안 된다.
      next if body.include?('dakuten = true') || body.include?('handakuten = true')
      label = note[/#\\s*([가-힣])/, 1] || character
      label = ' ' if ending && character == '_'
      maps[sheet] ||= {}
      maps[sheet][[x.to_i, y == 'listnoy' ? 3 : y.to_i]] ||= label
    end
    maps
  end

  def self.install(source)
    ordinary = source[/  def output_mozi .*?(?=  def output_ed_mozi)/m]
    ending = source[/  def output_ed_mozi .*?(?=  def output_technique_detail)/m]
    raise 'Image text source layout changed' unless ordinary && ending
    [read_map(ordinary), read_map(ending, true)].each do |maps|
      maps.each { |name, cells| MAPS[name] = (MAPS[name] || {}).merge(cells) }
    end
    # 직접 숫자 blt가 쓰는 흰색/녹색/보라색 행도 같은 숫자다.
    (0..9).each do |digit|
      # 두 번째 행은 HP/KI/LV/NO 등의 영문자이며 숫자 행이 아니다.
      [0,2,3,4,5,6,7].each { |row| MAPS['数字英語'][[digit, row]] = digit.to_s }
    end
    MAPS['数字英語'][[21,0]] = 'LV'
    # 원본 그림과 직접 헤더 Rect를 대조했다. 문자열용 B/P/O와 다른 중복 칸이다.
    {5=>'V',6=>'B',7=>'P',9=>'O'}.each { |column, letter| MAPS['数字英語'][[column,1]] = letter }
    raise 'Image text Korean mapping failed' unless MAPS['文字_Z3'][[35,0]] == '컨' && MAPS['文字_Z3'][[36,0]] == '트'
    puts "[web-patch] Image text mapping ready: #{MAPS.map { |name, cells| name + '=' + cells.size.to_s }.join(',')}"
  end

  # 한글 패치는 「을(를)」 같은 두 칸 조사를 안 쓰는 한글 두 글자로 적는다.
  # 앞말의 받침을 보고 조사 하나를 골라 띄어쓰기 없이 붙인다.
  PARTICLES = {'읈릀'=>['을','를'], '읁늕'=>['은','는'], '잋갗'=>['이','가']}
  # 0~9를 한국어로 읽었을 때 받침이 있는지 (영 일 이 삼 사 오 육 칠 팔 구)
  DIGIT_FINAL = [true,true,false,true,false,false,true,true,true,false]
  NORMALIZE = {'０'=>'0','１'=>'1','２'=>'2','３'=>'3','４'=>'4','５'=>'5','６'=>'6','７'=>'7','８'=>'8','９'=>'9'}

  def self.final_consonant?(word)
    word = word.to_s.gsub(/[０-９]/) { |c| NORMALIZE[c] }.sub(/[\\s　！!？?。、．.,）)」』]+\\z/, '')
    last = word[-1]
    return nil unless last
    code = last.ord
    return (code - 0xAC00) % 28 != 0 if code.between?(0xAC00, 0xD7A3)
    if last =~ /\\d/
      digits = word[/\\d+\\z/]
      # 끝자리가 0이면 십·백·천·만으로 읽으므로 받침이 있다. 0 하나는 영.
      return true if digits.end_with?('0')
      return DIGIT_FINAL[last.to_i]
    end
    nil
  end

  def self.resolve_particles(text)
    return text unless text.is_a?(String)
    text = text.dup.force_encoding('UTF-8') if text.encoding == Encoding::ASCII_8BIT
    return text unless text.valid_encoding? && PARTICLES.keys.any? { |key| text.include?(key) }
    text.gsub(/[ 　]*(#{PARTICLES.keys.join('|')})/) do
      pair = PARTICLES[$1]
      before = $\`
      final = final_consonant?(before)
      final.nil? ? pair[1] : (final ? pair[0] : pair[1])
    end
  end

  def self.redraw(original, name)
    cells = MAPS[name]
    cells = {} if name == 'メニュー文字関係'
    return original unless cells && !original.instance_variable_get(:@web_image_text_ready)
    # 파일 Bitmap에는 Hires 표면이 없으므로 크기 생성자로 Hires 표면을 만든다.
    # 원본의 미매핑 장식 칸도 보존한다. 픽셀 판독은 수정 전 원본에서만 한다.
    bitmap = Bitmap.new(original.width, original.height)
    bitmap.blt(0,0,original,Rect.new(0,0,original.width,original.height))
    original_font = bitmap.font
    begin
      bitmap.font = Font.new('Noto Sans KR', 22)
      bitmap.font.bold = false
      bitmap.font.italic = false
      bitmap.font.shadow = false
      bitmap.font.outline = false if bitmap.font.respond_to?(:outline=)
      cells.each do |position, label|
        x, y = position.map { |v| v * 16 }
        next if x + 16 > bitmap.width || y + 16 > bitmap.height
        colors = {}
        (0...16).each do |dy|
          (0...16).each do |dx|
            pixel = original.get_pixel(x + dx, y + dy)
            next if pixel.alpha < 128
            key = [pixel.red.to_i, pixel.green.to_i, pixel.blue.to_i, pixel.alpha.to_i]
            colors[key] = (colors[key] || 0) + 1
          end
        end
        next if colors.empty?
        palette = colors.sort_by { |color, count| -count }.map { |pair| pair[0] }
        fill = palette[0]
        # 숫자 효과 행은 배경색/외곽선을 보존해서 다시 그린다.
        background = nil
        if name == '数字英語' && position[0] < 10 && position[1].between?(2,7)
          row = position[1]
          fill = row <= 3 ? [255,255,255,255] : row <= 5 ? [112,224,144,255] : [144,64,240,255]
          background = [144,64,240,255] if row == 3
        end
        bitmap.clear_rect(x,y,16,16)
        bitmap.fill_rect(x,y,16,16,Color.new(*background)) if background
        # 16px 칸에 Noto의 행간을 포함하는 24px 사각형을 중앙 배치한다.
        if palette.size > 1 && !background
          outline = palette.find { |color| color != fill }
          bitmap.font.color = Color.new(*outline)
          [[-1,0],[1,0],[0,-1],[0,1]].each { |dx,dy| bitmap.draw_text(x+dx,y-4+dy,16,24,label,1) }
        end
        bitmap.font.color = Color.new(*fill)
        bitmap.draw_text(x,y-4,16,24,label,1)
      end
      if name == '数字英語'
        # 전투·숙련도·HP가 직접 잘라 쓰는 8px 폭 숫자는 16px 격자와 별도 영역이다.
        bitmap.font.color = Color.new(5,5,5,255)
        (0..9).each do |digit|
          [[160,8,12],[168,16,20]].each do |y,height,size|
            bitmap.clear_rect(digit*8,y,8,height)
            bitmap.font.size = size
            bitmap.draw_text(digit*8,y,8,height,digit.to_s,1)
          end
        end
      end
      if name == 'メニュー文字関係'
        bitmap.font.color = Color.new(0,0,0,255)
        MENU_REGIONS.each do |x,y,width,height,label|
          bitmap.clear_rect(x,y,width,height)
          bitmap.font.size = 32 # 모든 메뉴 문구를 본문과 같은 크기로 둔다.
          bitmap.draw_text(x,y,width,height,label)
        end
      end
      bitmap.instance_variable_set(:@web_image_text_ready, true)
      puts "[web-patch] Image text rendered: #{name} cells=#{cells.size} size=#{bitmap.width}x#{bitmap.height}"
    ensure
      bitmap.font = original_font
    end
    bitmap
  end

  module PictureCache
    def picture(filename)
      original = super
      replacement = WebImageText.redraw(original, filename)
      if replacement != original
        @cache['Graphics/Pictures/' + filename] = replacement
        original.dispose
      end
      replacement
    end
  end
end

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  share = $RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?('def output_ed_mozi') }
  cache = $RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].match?(/^module Cache\\s*$/) }
  raise 'Image text game scripts missing' unless share && cache
  WebImageText.install(share[3])
  particle_hook = /^  def output_mozi mozi\\r?\\n    mozi = convert_special_characters mozi\\r?\\n/
  raise 'Particle hook source changed' unless share[3].scan(particle_hook).size == 1
  share[3] = share[3].sub(particle_hook) { |found| found + "    mozi = WebImageText.resolve_particles(mozi)\\n" }
  cache[3] += "\\nclass << Cache\\n  prepend WebImageText::PictureCache\\nend\\n"
end
`,Oe=`﻿# encoding: UTF-8\r
# 끔에서는 게임이 개별 글꼴이나 기본값에 true를 써도 그림자를 허용하지 않는다.\r
# 켬에서는 게임이 지정한 값을 그대로 사용하며 시작 기본값만 true로 둔다.\r
module WebTextShadow\r
  ENABLED = false\r
end\r
\r
class Font\r
  unless method_defined?(:web_original_shadow=)\r
    alias_method :web_original_shadow=, :shadow=\r
  end\r
  def shadow=(value)\r
    self.web_original_shadow = WebTextShadow::ENABLED ? value : false\r
  end\r
\r
  class << self\r
    unless method_defined?(:web_original_default_shadow=)\r
      alias_method :web_original_default_shadow=, :default_shadow=\r
    end\r
    def default_shadow=(value)\r
      self.web_original_default_shadow = WebTextShadow::ENABLED ? value : false\r
    end\r
  end\r
end\r
\r
Font.default_shadow = WebTextShadow::ENABLED\r
# 실제 코어 getter로 기본값·개별 true 요청·false 요청을 검사한다.\r
shadow_probe = Font.new\r
shadow_probe.shadow = true\r
shadow_forced_true = shadow_probe.shadow\r
Font.default_shadow = true\r
raise "Text shadow instance policy failed" unless shadow_forced_true == WebTextShadow::ENABLED\r
raise "Text shadow default policy failed" unless Font.default_shadow == WebTextShadow::ENABLED\r
shadow_probe.shadow = false\r
Font.default_shadow = false\r
raise "Text shadow false request failed" unless shadow_probe.shadow == false && Font.default_shadow == false\r
Font.default_shadow = WebTextShadow::ENABLED\r
puts "[web-patch] Text shadow ready: enabled=#{WebTextShadow::ENABLED} default=#{Font.default_shadow} forced_true=#{shadow_forced_true}"\r
shadow_probe = nil\r
`,ke=`# encoding: UTF-8
# 대사 원문과 따옴표는 보존하고 명시된 화자와 여는 따옴표 사이만 띄운다.
# 문장 중간의 이름이나 일반 서술문에서 화자 경계를 추측하지 않는다.
module WebMessageSpacing
  def self.separate(text)
    text.gsub(/(^|\\x00)([\\p{L}\\p{N}()（）・· -]{1,24})「/) do
      boundary, speaker = $1, $2
      gap = speaker =~ /[[:space:]　]\\z/ ? '' : ' '
      boundary + speaker + gap + '「'
    end
  end
end

# 메시지의 변수·이름 치환이 끝난 뒤, 한 글자씩 그리기 전에 한 번 적용한다.
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  entry = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Message <') }
  raise 'Message window script missing' unless entry
  entry[3] += <<'RUBY'

class Window_Message
  alias_method :web_message_spacing_convert, :convert_special_characters
  def convert_special_characters
    web_message_spacing_convert
    @text = WebMessageSpacing.separate(@text)
  end
end
RUBY
end
puts '[web-patch] Message spacing ready'
`,Ae=`# encoding: UTF-8
# 사용자 원본 시트의 한자 칸만 목적지에 직접 그린다. 비트맵 소유권은 바꾸지 않는다.
module WebKanjiText
  SHEET = 'カード関係'
  # 6은 주황 아이콘, 25는 ZⅡ 그림이므로 글자로 대체하지 않는다.
  LABELS = ['火','亀','神','界','魔','惑',nil,'悟','超','造','北','術',
            '怒','無','闘','龍','気','助','防','仙','力','封','命','攻','食']

  def self.label(source, rect)
    return nil if source.disposed? || !source.instance_variable_get(:@web_kanji_sheet)
    return nil unless rect.y == 64 && rect.width == 32 && rect.height == 32
    return nil unless rect.x >= 0 && rect.x % 32 == 0
    LABELS[rect.x / 32]
  end

  module PictureCache
    def picture(filename)
      bitmap = super
      bitmap.instance_variable_set(:@web_kanji_sheet, true) if filename == WebKanjiText::SHEET
      bitmap
    end
  end

  module Blit
    def blt(x, y, source, rect, opacity = 255)
      label = WebKanjiText.label(source, rect)
      return super unless label
      # 현재 WASM draw_text는 글자 알파를 무시한다. 반투명 연출은 원래 blt로 보존한다.
      return super if opacity < 255
      # font=는 기존 native Font 객체 안에 값을 복사하므로 독립 복제본을 보관한다.
      previous = font.dup
      begin
        self.font = Font.new('Noto Sans KR', 36)
        font.bold = false
        font.italic = false
        font.shadow = false
        font.outline = false if font.respond_to?(:outline=)
        font.color = Color.new(0,0,0,255)
        # 원본 32px 칸의 가운데에 글리프를 놓고 Noto 행간을 보정한다.
        draw_text(x,y-4,32,40,label,1)
      ensure
        self.font = previous
      end
      self
    end
  end
end

Bitmap.prepend(WebKanjiText::Blit)
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  cache = $RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].match?(/^module Cache\\s*$/) }
  raise 'Kanji text Cache script missing' unless cache
  cache[3] += "\\nclass << Cache\\n  prepend WebKanjiText::PictureCache\\nend\\n"
end
`,je=`# encoding: UTF-8
# 칸의 오른쪽 끝은 유지하고 연속 숫자를 한 문자열로 조판한다.
module WebTextRefinements
  def self.digit(source, rect)
    return nil unless source.instance_variable_get(:@web_numeric_sheet)
    return nil unless (rect.width == 16 && rect.height == 16 && rect.y == 0 && rect.x < 160 && rect.x % 16 == 0) ||
      (rect.width == 8 && [160,168].include?(rect.y) && rect.x < 80 && rect.x % 8 == 0)
    return nil if rect.x < 0
    (rect.x / rect.width).to_s
  end
  module PictureCache
    def picture(filename)
      bitmap = super
      bitmap.instance_variable_set(:@web_numeric_sheet, true) if filename == '数字英語'
      bitmap.instance_variable_set(:@web_text_sheet, filename) if WebImageText::MAPS.key?(filename)
      bitmap
    end
  end
  module Blit
    def clear
      @web_digit_run = nil
      @web_text_tiles = nil
      @web_text_unmapped = false
      super
    end
    def clear_rect(*args)
      @web_digit_run = nil unless @web_drawing_digits
      @web_text_unmapped = true if @web_text_tiles && !@web_drawing_digits
      super
    end
    def draw_text(*args)
      @web_digit_run = nil unless @web_drawing_digits
      @web_text_unmapped = true if @web_text_tiles && !@web_drawing_digits && !@web_recoloring
      super
    end
    def fill_rect(*args)
      @web_digit_run = nil
      @web_text_unmapped = true if @web_text_tiles
      super
    end
    def blt(x,y,source,rect,opacity=255)
      # 문자 조합 비트맵만 원래 글리프 좌표를 기억한다. 그림의 색 변환에는 관여하지 않는다.
      sheet = source.instance_variable_get(:@web_text_sheet)
      if equal?($tec_mozi) && sheet && rect.width == 16 && rect.height == 16 && opacity == 255
        label = WebImageText::MAPS[sheet][[rect.x/16,rect.y/16]]
        # 원래 output_mozi의 공백은 시트 바깥 (0,48)을 복사한다. 빈 칸을 유지한다.
        label = ' ' if !label && (rect.x >= source.width || rect.y >= source.height)
        (@web_text_tiles ||= []) << [x,y,label] if label
        @web_text_unmapped = true unless label
      elsif equal?($tec_mozi) && !@web_drawing_digits
        @web_text_unmapped = true
      end
      digit = WebTextRefinements.digit(source,rect) unless source.disposed?
      if digit && opacity == 255
        width = rect.width
        run = @web_digit_run
        # 다섯 자리 이상은 끝 두 자리만 8px 칸을 쓴다. 한 숫자로 묶어 같은 크기로 쓴다.
        if run && run[:source] == source && run[:y] == y && rect.height == run[:height] &&
           (x == run[:left]-width || x == run[:right])
          if x < run[:left]
            run[:text] = digit + run[:text]; run[:left] = x
          else
            run[:text] += digit; run[:right] += width
          end
        else
          run = {source:source,y:y,height:rect.height,left:x,right:x+width,text:digit}
        end
        wide = run[:right]-run[:left] >= run[:text].size*11
        previous = font.dup
        begin
          @web_drawing_digits = true
          clear_rect(run[:left],y,run[:right]-run[:left],rect.height)
          self.font = Font.new('Noto Sans KR',wide ? 32 : rect.y == 160 ? 12 : 20)
          font.bold = false; font.italic = false; font.shadow = false
          font.outline = false if font.respond_to?(:outline=)
          font.color = Color.new(5,5,5,255)
          # 각 칸에 가운데 정렬한 글자를 놓는 대신 전체 폭의 오른쪽에 붙인다.
          draw_text(run[:left],y+(wide ? -8 : 0),run[:right]-run[:left],wide ? 32 : rect.height,run[:text],2)
        ensure
          self.font = previous; @web_drawing_digits = false
        end
        @web_digit_run = run
        return self
      end
      @web_digit_run = nil
      label = WebKanjiText.label(source,rect)
      return super unless label && opacity == 255
      previous = font.dup
      begin
        self.font = Font.new('Noto Sans KR',36)
        font.bold = true; font.italic = false; font.shadow = false
        font.outline = false if font.respond_to?(:outline=)
        font.color = Color.new(0,0,0,255)
        draw_text(x,y-4,32,40,label,1)
      ensure
        self.font = previous
      end
      self
    end
    def change_tone(red,green,blue,simplify=1)
      # get_pixel/set_pixel 재착색이 Hires 글자를 저해상도로 되돌리던 경로를 피한다.
      return super unless equal?($tec_mozi) && @web_text_tiles && !@web_text_unmapped
      tiles = @web_text_tiles.dup
      previous = font.dup
      begin
        @web_recoloring=true
        clear
        self.font = Font.new('Noto Sans KR',22)
        font.bold=false; font.italic=false; font.shadow=false
        font.outline=false if font.respond_to?(:outline=)
        font.color=Color.new(red,green,blue,255)
        tiles.each { |x,y,label| draw_text(x,y-4,16,24,label,1) }
      ensure
        self.font=previous
        @web_text_tiles=tiles
        @web_recoloring=false
      end
      0
    end
  end
end
Bitmap.prepend(WebTextRefinements::Blit)
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  cache = $RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].match?(/^module Cache\\s*$/) }
  raise 'Text refinement Cache script missing' unless cache
  cache[3] += "\\nclass << Cache\\n  prepend WebTextRefinements::PictureCache\\nend\\n"
end
`,Me=`# encoding: UTF-8
# 한 장의 독립 PNG만 보관한다. native hires= 소유권 변경이나 프레임별 생성은 하지 않는다.
module WebCardArt
  # 생성 그림 정책 변경을 기존 번들의 패치 본문 대조에도 반영한다.
  REVISION = 24
  @image = nil
  def self.image
    @image = Bitmap.new('Hires/Graphics/Pictures/カード関係') if !@image || @image.disposed?
    @image
  end
  def self.sheet?(source)
    source && !source.disposed? && source.instance_variable_get(:@web_kanji_sheet)
  end
  module Blit
    def blt(x,y,source,rect,opacity=255)
      return super unless WebCardArt.sheet?(source)
      stretch_blt(Rect.new(x,y,rect.width,rect.height),WebCardArt.image,
        Rect.new(rect.x*2,rect.y*2,rect.width*2,rect.height*2),opacity)
    end
    def stretch_blt(dest,source,rect,opacity=255)
      return super unless WebCardArt.sheet?(source)
      super(dest,WebCardArt.image,Rect.new(rect.x*2,rect.y*2,rect.width*2,rect.height*2),opacity)
    end
  end
  # 스카우터의 직접 Sprite 경로도 독립 표면을 소유한다. 캐시 시트는 Sprite에 넘기지 않는다.
  module DirectSprite
    def bitmap=(source)
      @web_card_source = WebCardArt.sheet?(source) ? source : nil
      if @web_card_source
        @web_card_copy.dispose if @web_card_copy && !@web_card_copy.disposed?
        @web_card_copy = Bitmap.new(64,96)
        super(@web_card_copy)
      else
        super
      end
    end
    def src_rect=(rect)
      return super unless @web_card_source
      @web_card_copy.clear
      @web_card_copy.stretch_blt(Rect.new(0,0,rect.width,rect.height),WebCardArt.image,
        Rect.new(rect.x*2,rect.y*2,rect.width*2,rect.height*2))
      super(Rect.new(0,0,rect.width,rect.height))
    end
    def dispose
      super
      @web_card_copy.dispose if @web_card_copy && !@web_card_copy.disposed?
    end
  end
end
Bitmap.prepend(WebCardArt::Blit)
Sprite.prepend(WebCardArt::DirectSprite)
`,Ne=`# encoding: UTF-8\r
# 상태의 괄호와 한자를 독립 배지 행으로 바꾼다. 다른 화면의 카드 경로는 유지한다.\r
module WebStatusBadge\r
  WIDTH=60\r
  HEIGHT=32\r
  SOURCE_WIDTH=128\r
  SOURCE_HEIGHT=68\r
  def self.slot(class_id)\r
    return nil unless class_id.is_a?(Integer) && class_id.between?(1,25) && class_id!=7\r
    class_id<=6 ? class_id-1 : class_id-2\r
  end\r
  # 앱용 합본은 배지만 따로 둔 그림을, 웹판은 카드 시트 맨 아래 줄을 쓴다.\r
  # 앱 엔진은 Hires 카드 시트를 직접 겹치므로 그 시트는 원본의 정확히 두 배여야 한다.\r
  def self.image\r
    return WebCardArt.image unless $web_boot_count\r
    @image = Bitmap.new('Hires/Graphics/Pictures/web_status_badge') if !@image || @image.disposed?\r
    @image\r
  end\r
  def self.draw(target,class_id,x,y,width=WIDTH,height=HEIGHT)\r
    index=slot(class_id)\r
    return false unless index\r
    image=self.image\r
    target.stretch_blt(Rect.new(x+2,y,width,height),image,\r
      Rect.new(index*SOURCE_WIDTH,image.height-SOURCE_HEIGHT,SOURCE_WIDTH,SOURCE_HEIGHT))\r
    true\r
  end\r
end\r
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS\r
  status=$RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?('class Scene_Db_Status <') }\r
  raise 'Status badge script missing' unless status\r
  pattern=/    rect = set_card_frame 4[^\\n]*\\n    @status_window.contents.blt\\(Status_lbx-16 ,Status_lby\\+64,picture,rect\\)\\r?\\n    rect = Rect.new\\([^\\n]+\\n    @status_window.contents.blt\\(Status_lbx,Status_lby\\+64,picture,rect\\)\\r?\\n/\r
  raise 'Status badge layout changed' unless status[3].scan(pattern).size==1\r
  status[3].sub!(pattern) do |original|\r
    "    unless WebStatusBadge.draw(@status_window.contents,$game_actors[$partyc[@@cursorstate]].class_id,Status_lbx-16,Status_lby+64)\\n"+original+"    end\\n"\r
  end\r
  # 기술 연출 화면: 아군·적 얼굴 아래 괄호+한자(set_card_frame 4)를 같은 배지로 바꾼다.\r
  anime=$RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?('class Scene_Db_Battle_Anime <') }\r
  raise 'Battle anime badge script missing' unless anime\r
  ally=/      rect = set_card_frame 4[^\\n]*\\n      @status_window.contents.blt\\(@@chastex\\+tyousei_x ,64\\+tyousei_y,picture,rect\\)\\r?\\n      rect = Rect.new\\(32\\*\\(\\$game_actors\\[\\$partyc\\[putchano\\]\\].class_id-1\\)[^\\n]*\\n      @status_window.contents.blt\\(@@chastex\\+16\\+tyousei_x ,64\\+tyousei_y,picture,rect\\)\\r?\\n/\r
  enemy=/      rect = set_card_frame 4[^\\n]*\\n      @status_window.contents.blt\\(@@enestex\\+184\\+tyousei_x ,64\\+tyousei_y,picture,rect\\)\\r?\\n      rect = Rect.new\\(32\\*\\(\\$data_enemies\\[@enedatenum\\].hit-1\\)[^\\n]*\\n      @status_window.contents.blt\\(@@enestex\\+200\\+tyousei_x ,64\\+tyousei_y,picture,rect\\)\\r?\\n/\r
  raise 'Battle anime badge layout changed' unless anime[3].scan(ally).size==1 && anime[3].scan(enemy).size==1\r
  anime[3].sub!(ally) { |original| "      unless WebStatusBadge.draw(@status_window.contents,$game_actors[$partyc[putchano]].class_id,@@chastex+tyousei_x,64+tyousei_y)\\n"+original+"      end\\n" }\r
  anime[3].sub!(enemy) { |original| "      unless WebStatusBadge.draw(@status_window.contents,$data_enemies[@enedatenum].hit,@@enestex+184+tyousei_x,64+tyousei_y)\\n"+original+"      end\\n" }\r
end\r
puts '[web-patch] Status school badges ready: 24 schools, 60x32'\r
`,Pe=`# encoding: UTF-8\r
# Hires 글자의 마지막 반 픽셀도 메뉴 복사 경계에 포함한다.\r
# 저해상도 get_pixel로 경계를 읽으면 축소 과정에서 옅은 가장자리가 사라진다.\r
module WebTextBounds\r
  def self.menu_regions(bitmap)\r
    surface=bitmap.respond_to?(:hires) && bitmap.hires ? bitmap.hires : bitmap\r
    scale=surface.width.to_f/bitmap.width\r
    WebImageText::MENU_REGIONS.map do |x,y,w,h,label|\r
      top=h;bottom=-1\r
      (h*scale).to_i.times do |dy|\r
        (w*scale).to_i.times do |dx|\r
          next unless surface.get_pixel((x*scale).to_i+dx,(y*scale).to_i+dy).alpha>0\r
          logical=(dy/scale).floor\r
          top=[top,logical].min;bottom=[bottom,logical].max\r
        end\r
      end\r
      [x,y,w,h,top,bottom]\r
    end\r
  end\r
end\r
puts '[web-patch] Hires menu copy bounds ready'\r
\r
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS\r
  # 세 행의 잉크 높이는 87px인데 기존 창 contents는 86px였다.\r
  # 글자 크기와 줄 간격을 보존하고 창 아래 여유 안에서 1px 늘린다.\r
  [['class Field_Main <',['Mainyend','Msgyend']],\r
   ['class Scene_Db_Battle <',['Mainyend']]].each do |signature,names|\r
    script=$RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?(signature) }\r
    raise 'Menu copy window script missing' unless script\r
    names.each do |name|\r
      pattern=Regexp.new('^(\\\\s*'+name+' = )118(?=\\\\D|$)')\r
      raise 'Menu copy window layout changed' unless script[3].scan(pattern).size==1\r
      script[3].sub!(pattern) { $1+'119' }\r
    end\r
  end\r
end\r
`,Fe=`# encoding: UTF-8
# 글꼴 크기와 원래 셀 기준 좌표는 유지한다. 투명 여백을 가진 별도 문자표에
# 셀 밖 잉크까지 보관하고 복사할 때 여백을 함께 합성한다.
module WebTextBounds
  FIGHT_LABEL_SIZE = 32
  FIGHT_LABEL_Y = -2
  PAD = 4
  def self.with_scope(value)
    previous = @scope
    @scope = value
    yield
  ensure
    @scope = previous
  end
  def self.with_menu(&block)
    with_scope(:menu, &block)
  end
  def self.with_glyph(&block)
    with_scope(:glyph, &block)
  end
  def self.scope
    @scope
  end

  def self.expanded(bitmap)
    return bitmap.instance_variable_get(:@web_text_expanded) if bitmap.instance_variable_get(:@web_text_expanded)
    padded=Bitmap.new(bitmap.width+PAD*2,bitmap.height+PAD*2)
    padded.blt(PAD,PAD,bitmap,Rect.new(0,0,bitmap.width,bitmap.height))
    padded.instance_variable_set(:@web_text_surface,true)
    bitmap.instance_variable_set(:@web_text_expanded,padded)
    padded
  end

  def self.make_atlas(original,bitmap,name)
    cells=WebImageText::MAPS[name]
    return unless cells
    columns=(original.width+15)/16
    atlas=Bitmap.new(columns*24,((original.height+15)/16)*24)
    atlas.instance_variable_set(:@web_text_surface,true)
    atlas.font=Font.new('Noto Sans KR',22)
    atlas.font.bold=false;atlas.font.italic=false;atlas.font.shadow=false
    atlas.font.outline=false if atlas.font.respond_to?(:outline=)
    regions={}
    cells.each do |position,label|
      x,y=position.map { |v| v*16 }
      next if x+16>original.width || y+16>original.height
      colors={}
      16.times do |dy|
        16.times do |dx|
          pixel=original.get_pixel(x+dx,y+dy)
          next if pixel.alpha<128
          color=[pixel.red.to_i,pixel.green.to_i,pixel.blue.to_i,pixel.alpha.to_i]
          colors[color]=(colors[color] || 0)+1
        end
      end
      next if colors.empty?
      palette=colors.sort_by { |color,count| -count }.map { |pair| pair[0] }
      fill=palette[0];background=nil
      if name=='数字英語' && position[0]<10 && position[1].between?(2,7)
        row=position[1]
        fill=row<=3 ? [255,255,255,255] : row<=5 ? [112,224,144,255] : [144,64,240,255]
        background=[144,64,240,255] if row==3
      end
      ax,ay=position.map { |v| v*24 }
      colored=name=='数字英語' && position[0]<10 && position[1].between?(2,7)
      atlas.font.size=colored ? (background ? 28 : 32) : 22
      atlas.fill_rect(ax+PAD,ay+PAD,16,16,Color.new(*background)) if background
      if palette.size>1 && !background
        atlas.font.color=Color.new(*palette.find { |color| color!=fill })
        [[-1,0],[1,0],[0,-1],[0,1]].each do |dx,dy|
          colored ? atlas.draw_text(ax+PAD-4+dx,ay+PAD-8+dy,24,32,label,1) : atlas.draw_text(ax+PAD+dx,ay+PAD-4+dy,16,24,label,1)
        end
      end
      atlas.font.color=Color.new(*fill)
      # 피해량처럼 색이 있는 숫자도 본문과 같은 크기로 쓴다. 바탕 상자가 있는 번호는 상자 안에 맞춘다.
      if colored
        atlas.draw_text(ax+PAD-4,ay+PAD-8,24,32,label,1)
        regions[[x,y]]=Rect.new(ax,ay,24,24)
        next
      end
      atlas.draw_text(ax+PAD,ay+PAD-4,16,24,label,1)
      regions[[x,y]]=Rect.new(ax,ay,24,24)
    end
    bitmap.instance_variable_set(:@web_glyph_atlas,atlas)
    bitmap.instance_variable_set(:@web_glyph_regions,regions)
  end

  def self.menu_regions(bitmap)
    WebImageText::MENU_REGIONS.map do |x,y,w,h,label|
      top=h;bottom=-1
      h.times do |dy|
        w.times do |dx|
          next unless bitmap.get_pixel(x+dx,y+dy).alpha>0
          top=[top,dy].min;bottom=[bottom,dy].max
        end
      end
      [x,y,w,h,top,bottom]
    end
  end

  def self.blit_menu(target,x,y,source,rect,opacity)
    regions=source.instance_variable_get(:@web_menu_regions)
    return false unless regions
    pieces=[]
    regions.each do |sx,sy,w,h,top,bottom|
      left=[rect.x,sx].max;right=[rect.x+rect.width,sx+w].min
      up=[rect.y,sy].max;down=[rect.y+rect.height,sy+h].min
      next unless right>left && down>up
      pieces << [left,up,right-left,down-up,sy+top,sy+bottom]
    end
    return false unless pieces.inject(0) { |sum,p| sum+p[2]*p[3] }==rect.width*rect.height
    # 게임이 칸보다 짧게 잘라 가도(예: 필살기 24px 칸을 20px만 복사) 그 칸 글자의 잉크 전체를 포함한다.
    pieces.map! do |left,up,w,h,ink_top,ink_bottom|
      next [left,up,w,h,ink_top,ink_bottom] if ink_bottom<ink_top
      top=[up,ink_top].min;bottom=[up+h-1,ink_bottom].max
      [left,top,w,bottom-top+1,ink_top,ink_bottom]
    end
    # 행마다 따로 옮기면 줄 간격이 달라진다. 모든 행을 같은 양만큼 옮겨 간격을 보존한다.
    lows=[];highs=[]
    pieces.each do |left,up,w,h,ink_top,ink_bottom|
      dy=y+up-rect.y
      highs << dy+[ink_top-up,0].max
      lows << dy+[ink_bottom-up,h-1].min
    end
    shift=0
    shift=-(lows.max-target.height+1) if lows.max>=target.height
    shift=-highs.min if highs.min+shift<0
    pieces.each do |left,up,w,h,ink_top,ink_bottom|
      yield x+left-rect.x,y+up-rect.y+shift,source,Rect.new(left,up,w,h),opacity
    end
    true
  end

  module ImageRedraw
    def redraw(original, name)
      result=WebTextBounds.with_scope(name == 'メニュー文字関係' ? :menu : :glyph) { super }
      if result!=original
        if name=='メニュー文字関係'
          result.instance_variable_set(:@web_menu_regions,WebTextBounds.menu_regions(result))
        else
          WebTextBounds.with_glyph { WebTextBounds.make_atlas(original,result,name) }
        end
      end
      result
    end
  end

  # 문자 조합의 라벨/숫자 판정이 끝난 뒤 원래 blt의 픽셀 복사만 확장한다.
  module ExpandedBlit
    def blt(x,y,source,rect,opacity=255)
      atlas=source.instance_variable_get(:@web_glyph_atlas)
      regions=source.instance_variable_get(:@web_glyph_regions)
      region=regions[[rect.x,rect.y]] if regions && rect.width==16 && rect.height==16
      if region
        overlay=WebTextBounds.expanded(self) if equal?($tec_mozi)
        overlay ||= instance_variable_get(:@web_text_expanded)
        overlay.blt(x,y,atlas,region,opacity) if overlay
        return super(x-PAD,y-PAD,atlas,region,opacity)
      end
      padded=source.instance_variable_get(:@web_text_expanded)
      if padded
        extended=Rect.new(rect.x,rect.y,rect.width+PAD*2,rect.height+PAD*2)
        overlay=instance_variable_get(:@web_text_expanded)
        overlay.blt(x,y,padded,extended,opacity) if overlay
        return super(x-PAD,y-PAD,padded,extended,opacity)
      end
      handled=WebTextBounds.blit_menu(self,x,y,source,rect,opacity) do |dx,dy,image,area,alpha|
        super(dx,dy,image,area,alpha)
      end
      return self if handled
      overlay=instance_variable_get(:@web_text_expanded)
      overlay.blt(x+PAD,y+PAD,source,rect,opacity) if overlay
      super
    end
  end

  module Drawing
    def blt(x,y,source,rect,opacity=255)
      # 합성 문자열의 오른쪽 끝을 contents 안에 맞춘다. 카드 수량과 상점의
      # 무한 수량처럼 원래 계산 좌표가 내용 폭보다 조금 큰 경우를 함께 처리한다.
      if source.equal?($tec_mozi) && x>=0 && rect.width<=width && x+rect.width>width
        x=width-rect.width
      end
      super(x,y,source,rect,opacity)
    end
    def draw_text(*args)
      overlay=instance_variable_get(:@web_text_expanded)
      overlay=WebTextBounds.expanded(self) if !overlay && equal?($tec_mozi) && @web_recoloring
      if overlay
        shifted=args.dup
        if shifted[0].is_a?(Rect)
          r=shifted[0];shifted[0]=Rect.new(r.x+PAD,r.y+PAD,r.width,r.height)
        else
          shifted[0]+=PAD;shifted[1]+=PAD
        end
        overlay.font=font.dup
        overlay.draw_text(*shifted)
      end
      super(*args)
    end

    def clear
      overlay=instance_variable_get(:@web_text_expanded)
      overlay.dispose if overlay && !overlay.disposed?
      @web_text_expanded=nil
      super
    end

    def clear_rect(*args)
      overlay=instance_variable_get(:@web_text_expanded)
      if overlay
        if args[0].is_a?(Rect)
          r=args[0];overlay.clear_rect(r.x+PAD,r.y+PAD,r.width,r.height)
        else
          x,y,w,h=*args;overlay.clear_rect(x+PAD,y+PAD,w,h)
        end
      end
      super
    end

    def fill_rect(*args)
      overlay=instance_variable_get(:@web_text_expanded)
      if overlay
        if args[0].is_a?(Rect)
          r=args[0];overlay.fill_rect(r.x+PAD,r.y+PAD,r.width,r.height,args[1])
        else
          x,y,w,h,color=*args;overlay.fill_rect(x+PAD,y+PAD,w,h,color)
        end
      end
      super
    end

    def set_pixel(x,y,color)
      overlay=instance_variable_get(:@web_text_expanded)
      overlay.set_pixel(x+PAD,y+PAD,color) if overlay
      super
    end

    def dispose
      [@web_text_expanded,@web_glyph_atlas].each { |bitmap| bitmap.dispose if bitmap && !bitmap.disposed? }
      @web_text_expanded=nil;@web_glyph_atlas=nil
      super
    end

    def change_tone(*args)
      # 재착색도 원래 22px 글자와 투명 여백을 사용한다.
      if equal?($tec_mozi) && @web_text_tiles && !@web_text_unmapped
        WebTextBounds.with_glyph { super }
      else
        super
      end
    end
  end
end
class << WebImageText
  prepend WebTextBounds::ImageRedraw
end
Bitmap.prepend(WebTextBounds::Drawing)
WebKanjiText::Blit.prepend(WebTextBounds::ExpandedBlit)

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  battle = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle <') }
  raise 'Text bounds battle script missing' unless battle
  old = '@btl_menu_fight.src_rect = Rect.new(66, 9, 64, 16)'
  raise 'Text bounds fight sprite layout changed' unless battle[3].scan(old).size == 1
  # 작은 '싸우다' 표시는 메뉴용 큰 글자를 자르거나 줄이지 않고, 테두리 빈칸(배경 띠)을 96x26으로 넓히고 그 가운데에 28 크기 글자로 따로 그린다. 띠 중심(x+66, y+29)은 원래와 같다.
  label = "@btl_menu_fight.bitmap = Bitmap.new(96, 30)\\n" \\
          "    @btl_menu_fight.bitmap.font = Font.new('Noto Sans KR', WebTextBounds::FIGHT_LABEL_SIZE)\\n" \\
          "    @btl_menu_fight.bitmap.font.shadow = false\\n" \\
          "    @btl_menu_fight.bitmap.font.color = Color.new(0,0,0,255)\\n" \\
          "    @btl_menu_fight.bitmap.draw_text(0, WebTextBounds::FIGHT_LABEL_Y, 96, 34, '싸우다', 1)"
  battle[3].sub!(old, label)
  oldy = '@btl_menu_fight.y = Mainystr+22'
  raise 'Text bounds fight sprite y changed' unless battle[3].scan(oldy).size == 1
  battle[3].sub!(oldy, '@btl_menu_fight.y = Mainystr+14')
  oldx = '@btl_menu_fight.x = Mainxstr+34'
  raise 'Text bounds fight sprite x changed' unless battle[3].scan(oldx).size == 1
  battle[3].sub!(oldx, '@btl_menu_fight.x = Mainxstr+18')
  {'@btl_menu_fight_back.bitmap = Cache.picture("メニューたたかう_背景")' => '@btl_menu_fight_back.bitmap = Bitmap.new(96, 26)',
   '@btl_menu_fight_back.bitmap.fill_rect(0,0,64,18,@btl_menu_fight_back_color)' => '@btl_menu_fight_back.bitmap.fill_rect(0,0,96,26,@btl_menu_fight_back_color)',
   '@btl_menu_fight_back.x = Mainxstr+34' => '@btl_menu_fight_back.x = Mainxstr+18',
   '@btl_menu_fight_back.y = Mainystr+20' => '@btl_menu_fight_back.y = Mainystr+16'}.each do |from,to|
    raise "Text bounds fight back changed: #{from}" unless battle[3].scan(from).size == 1
    battle[3].sub!(from, to)
  end
  # 같은 z에서는 y가 작은 쪽이 먼저 그려져 배경 띠(y+16)에 가려질 수 있다. 글자를 한 층 위에 둔다.
  oldz = '@btl_menu_fight.z = 253'
  raise 'Text bounds fight sprite z changed' unless battle[3].scan(oldz).size == 1
  battle[3].sub!(oldz, '@btl_menu_fight.z = 254')
  # 같은 메뉴 행을 필드는 -5, 전투는 -3에 붙였다. 필드도 안전한 공통 기준을 쓴다.
  field=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Field_Main') }
  old='@mainwin.contents.blt(16 ,-5,picture,rect)'
  raise 'Text bounds field layout changed' unless field && field[3].include?(old)
  field[3].sub!(old,'@mainwin.contents.blt(16 ,-3,picture,rect)')
  status=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Status <') }
  old='rect = Rect.new(0, 192, 112, 128)'
  placement='@status_window.contents.blt(Status_lbx-16,Status_lby+96,picture,rect)'
  raise 'Text bounds status layout changed' unless status && status[3].include?(old) && status[3].include?(placement)
  # 다섯 개 24px 라벨만 복사한다. 다음 필살기 행의 윗부분은 복사 대상이 아니다.
  status[3].sub!(old,'rect = Rect.new(0, 192, 112, 120)')
  status[3].sub!(placement,'@status_window.contents.blt(Status_lbx-16,Status_lby+96,picture,rect)')
  command=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Command <') }
  old='if $game_switches[73] == true #横に並べる'
  raise 'Text bounds command layout changed' unless command && command[3].include?(old)
  # 상점의 3열 창은 높이가 한 줄이므로 스위치와 무관하게 가로 배치해야 한다.
  command[3].sub!(old,'if @column_max > 1 || $game_switches[73] == true # 가로 명령 배치')
end
puts '[web-patch] Text bounds ready: glyph=22 menu=32 overflow=4 fight=full-row/2'
`,Ie=`﻿# encoding: UTF-8
# 연출 상태칸은 창 배경이 투명하므로 숫자 재조판 때 칸의 바탕색을 보존한다.
module WebBattleNumberBackground
  module Status
    def output_status
      bitmap=@status_window.contents
      previous=bitmap.instance_variable_get(:@web_battle_number_background)
      bitmap.instance_variable_set(:@web_battle_number_background,set_skn_color(1))
      super
    ensure
      bitmap.instance_variable_set(:@web_battle_number_background,previous) if bitmap
    end
  end
  module Erase
    def clear_rect(*args)
      background=instance_variable_get(:@web_battle_number_background)
      # 일반 지우기와 다른 화면은 그대로 두고 숫자 조판 내부의 지우기만 바꾼다.
      return super unless background && @web_drawing_digits
      fill_rect(*args,background)
    end
  end
end
Bitmap.prepend(WebBattleNumberBackground::Erase)
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  script=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle_Anime <') }
  raise 'Battle number background script missing' unless script
  script[3]+="\\nScene_Db_Battle_Anime.prepend(WebBattleNumberBackground::Status)\\n"
end
puts '[web-patch] Battle number background ready'\r
`,Le=`# encoding: UTF-8
# 게임 안의 모든 문장을 같은 크기(32)로 그린다.
# 게임은 한 글자를 16px 칸에 하나씩 찍거나 draw_text를 직접 부른다. 두 경로를 모두 모아 두었다가
# 화면을 갱신하기 직전에 한 줄씩 그린다. 그래야 같은 줄의 옆 글자를 알고 겹치지 않게 폭을 맞출 수 있다.
module WebUniformText
  SIZE = 32
  CELL = 16
  # 이 비율까지는 가로만 좁힌다. 더 좁은 자리는 글자 크기도 함께 줄인다.
  SQUEEZE = 0.7
  GAP = 3
  # left/right: 원래 칸의 양 끝, middle: 글자 줄의 가운데 y, align: 0 왼쪽 1 가운데 2 오른쪽
  Piece = Struct.new(:left, :right, :middle, :text, :align, :color, :natural)

  # '名前' 그림에 도트로 그려진 동료 이름. 한 줄이 16px이고 순서는 동료 번호 - 3이다.
  NAMES = ['손오공','피콜로','손오반','크리링','야무치','천진반','차오즈','치치','야지로베','베지터',nil,'손오공','청년','버독','트랭크스',
           '손오반','베지터','트랭크스','18호','17호','16호','무천도사','미래 오반','미래 오반','토마','세리파','토테포','펌브킨',nil,'버독']

  # '이름 ：값' 한 줄. 문장 속 쌍점은 건드리지 않는다.
  LABEL = /\\A([^ 　：※「][^：※「]{0,13}?)[ 　]*：[ 　]*([^：]*)\\z/

  @pending = []
  @widths = {}
  class << self
    attr_reader :pending

    def font(color, size = SIZE)
      result = Font.new('Noto Sans KR', size)
      result.bold = false; result.italic = false; result.shadow = false
      result.outline = false if result.respond_to?(:outline=)
      result.color = color
      result
    end

    def natural(text, size = SIZE)
      @widths.clear if @widths.size > 4000
      @widths[[text, size]] ||= begin
        @ruler = Bitmap.new(8, 8) if !@ruler || @ruler.disposed?
        @ruler.font = font(Color.new(0,0,0,255), size)
        @ruler.text_size(text).width
      end
    end

    # 한 칸 띄어쓰기는 보통 띄어쓰기로, 칸 맞춤용 연속 공백은 원래 폭과 비슷하게 둔다.
    def tidy(text)
      text.gsub(/　+/) { |run| run.size == 1 ? ' ' : '   ' * run.size }
    end

    # 대사 창은 선택지 커서 자리로 연속 공백을 쓰므로 한 칸짜리만 바꾼다.
    def tidy_message(text)
      text.gsub(/(?<!　)　(?!　)/, ' ')
    end

    # draw_text 문장에서 연속 공백이나 ' ：'로 맞춘 열을 [시작 위치, 문장]으로 나눈다.
    # 열 위치는 원래 글꼴 크기(20)로 잰 자리를 조금 넓혀 쓴다. 그래야 줄마다 쌍점이 같은 자리에 온다.
    def columns(text)
      result = []
      rest = 0
      text.scan(/[^ 　]+(?:[ 　](?![ 　：])[^ 　]+)*/) do
        found = $~
        gap = found.begin(0) > rest || result.empty?
        rest = found.end(0)
        prefix = found.pre_match
        result << [prefix.empty? ? 0 : (natural(prefix, 20) * 1.2).round, tidy(found[0])] if gap
      end
      result
    end

    # 같은 창에 놓인 '이름 ：값' 줄의 쌍점을 가장 긴 이름에 맞춰 한 열로 세우고, 따로 그린 값도 그 뒤에 붙인다.
    def align_columns(queue)
      marks = queue.select { |p| p.text.start_with?('：') && p.text.instance_variable_get(:@web_label_left) }
      marks.group_by { |p| p.text.instance_variable_get(:@web_label_left) }.each do |left,rows|
        column = rows.map(&:left).max
        rows.each do |mark|
          mark.right += column - mark.left
          mark.left = column
          next unless mark.text == '：'
          value = queue.select { |p| p.align == 0 && (p.middle - mark.middle).abs < 14 && p.left > left + 16 && !p.equal?(mark) }.min_by(&:left)
          next unless value
          shift = column + mark.natural - value.left
          value.left += shift
          value.right += shift
        end
      end
      # 수량 글자가 넓으면 쌍점을 왼쪽으로 옮겨 자리를 만든다.
      queue.each do |piece|
        next unless piece.align == 2
        mark = queue.select { |p| p.text == ':' && (p.middle - piece.middle).abs < 14 && p.left < piece.right && p.left > piece.right - 72 }.max_by(&:left)
        next unless mark
        room = piece.right - piece.natural - mark.natural - 2
        mark.left = room if mark.left > room
      end
    end

    # 칸마다 놓인 글자를 [시작 칸, 끝 칸, 문장, 정렬]로 묶는다.
    def runs(cells)
      result = []
      index = 0
      while index < cells.size
        if blank?(cells[index])
          index += 1
          next
        end
        start = index
        index += 1 while index < cells.size && !(blank?(cells[index]) && (index + 1 >= cells.size || blank?(cells[index + 1])))
        text = cells[start...index].map { |c| blank?(c) ? ' ' : c }.join.gsub('無限', '무한')
        if text =~ /\\A[：:]( *(?:[0-9]+|무한))\\z/
          # 목록의 ': 수량'은 쌍점을 제자리에 두고 수량을 칸 오른쪽에 맞춘다.
          result << [start, start + 1, ':', 0]
          result << [start + 1, index, $1.strip, 2] unless $1.strip.empty?
        elsif text =~ /\\A[：:]\\z/
          result << [start, index, ':', 0]
        else
          result << [start, index, text, text =~ /\\A[0-9０-９]+\\z/ ? 2 : 0]
        end
      end
      result
    end

    def blank?(cell)
      cell.nil? || cell == ' ' || cell == '　'
    end

    # 문자표에서 해석한 한글 이름을 우선한다. 일본어 별칭 글자도 같은 한글로 나온다.
    def cells(source)
      value = source.instance_variable_get(:@web_message_text)
      list = WebImageText.resolve_particles(value).split(//u)
      tiles = source.instance_variable_get(:@web_text_tiles)
      if tiles
        marked = {}
        tiles.each { |x,y,label| marked[x / CELL] = true if y < 0 }
        tiles.each do |x,y,label|
          index = x / CELL
          list[index] = label if y == 8 && index < list.size && !marked[index] && !blank?(label)
        end
      end
      list
    end

    def pieces(source, x, y)
      color = source.instance_variable_get(:@web_uniform_color) || Color.new(0,0,0,255)
      runs(cells(source)).map do |from,to,text,align|
        Piece.new(x + from * CELL, x + to * CELL, y + 16, text, align, color, natural(text))
      end
    end

    # 오른쪽 맞춤 글자가 실제로 시작하는 곳
    def edge(piece)
      case piece.align
      when 2 then piece.right - piece.natural
      when 1 then [piece.left, (piece.left + piece.right - piece.natural) / 2].max
      else piece.left
      end
    end

    # [그릴 x, 폭]
    def place(piece, others, limit)
      if piece.align == 2 && piece.right > limit
        piece = piece.dup
        piece.right = limit
      end
      row = others.select { |o| o != piece && (o.middle - piece.middle).abs < 14 }
      if piece.align == 2
        low = row.select { |o| o.align == 0 && o.left < piece.right && o.natural <= CELL }.map { |o| o.left + o.natural + 1 }.max || 0
        width = [piece.natural, piece.right - [low, 0].max].min
        [piece.right - width, width]
      elsif piece.align == 1
        width = [piece.natural, piece.right - piece.left].min
        [(piece.left + piece.right - width) / 2, width]
      else
        stop = row.map { |o| edge(o) }.select { |e| e > piece.left + CELL / 2 }.min
        high = [stop ? stop - GAP : limit, limit].min
        [piece.left, [piece.natural, high - piece.left].min]
      end
    end

    def draw(bitmap, piece, x, width)
      return if width < 2
      size = SIZE
      ratio = width.to_f / piece.natural
      size = [(SIZE * ratio / SQUEEZE).floor, 12].max if ratio < SQUEEZE
      bitmap.font = font(piece.color, size)
      # 32 크기 글자는 32px 상자의 6~26줄에 놓인다. 창 위아래 끝에서 획이 잘리지 않게 안으로 민다.
      y = [[piece.middle - 16, bitmap.height - 28].min, -7].max
      bitmap.draw_text(x, y, width, 32, piece.text)
    end

    def flush(bitmap)
      queue = bitmap.instance_variable_get(:@web_uniform_queue)
      return unless queue
      bitmap.instance_variable_set(:@web_uniform_queue, nil)
      @pending.delete_if { |b| b.equal?(bitmap) }
      return if bitmap.disposed?
      queue.each { |p| p.right = [p.right, bitmap.width].min if p.align == 2 }
      align_columns(queue)
      drawn = (bitmap.instance_variable_get(:@web_uniform_drawn) || []).reject do |old|
        queue.any? { |new| (new.middle - old.middle).abs < 14 && old.left < new.right && old.right > new.left }
      end
      all = drawn + queue
      # 전투 필살기 목록은 오른쪽에 소모 KI 숫자 칸을 남긴다.
      skill = bitmap.instance_variable_get(:@web_selection_kind) == :skill
      previous = bitmap.font.dup
      begin
        bitmap.instance_variable_set(:@web_uniform_busy, true)
        queue.each do |piece|
          x, width = place(piece, all, skill && piece.left < 160 ? 198 : bitmap.width)
          draw(bitmap, piece, x, width)
        end
      ensure
        bitmap.instance_variable_set(:@web_uniform_busy, false)
        bitmap.font = previous
      end
      bitmap.instance_variable_set(:@web_uniform_drawn, all)
    end

    def flush_all
      flush(@pending.last) until @pending.empty?
    end

    def add(bitmap, list)
      return if list.empty?
      queue = bitmap.instance_variable_get(:@web_uniform_queue)
      unless queue
        queue = []
        bitmap.instance_variable_set(:@web_uniform_queue, queue)
        @pending << bitmap
      end
      list.each do |piece|
        # 지우지 않고 같은 자리에 다시 쓰는 화면은 마지막 문장만 그린다.
        queue.delete_if { |old| old.middle == piece.middle && old.left == piece.left && old.text == piece.text }
        queue << piece
      end
    end

    def forget(bitmap)
      if bitmap.instance_variable_get(:@web_uniform_queue)
        bitmap.instance_variable_set(:@web_uniform_queue, nil)
        @pending.delete_if { |b| b.equal?(bitmap) }
      end
      bitmap.instance_variable_set(:@web_uniform_drawn, nil) if bitmap.instance_variable_get(:@web_uniform_drawn)
    end

    # 그림이나 배경이 대기 중인 글자 위에 놓이면 먼저 그려 원래 순서를 지킨다.
    # 지우기는 그 칸에 속한 글자만 버린다. 커진 글자의 끝이 옆줄에 걸친 것은 남기고 다시 그린다.
    def erase(bitmap, x, y, width, height)
      gone = lambda { |p| p.left < x + width && [p.right, p.left + p.natural].max > x && p.middle >= y && p.middle < y + height && p.left >= x - 1 }
      queue = bitmap.instance_variable_get(:@web_uniform_queue)
      queue.delete_if(&gone) if queue
      drawn = bitmap.instance_variable_get(:@web_uniform_drawn)
      return unless drawn
      drawn.delete_if(&gone)
      cut = drawn.select { |p| p.left < x + width && p.left + p.natural > x && p.middle + 10 > y && p.middle - 10 < y + height && !(p.middle >= y && p.middle < y + height) }
      return if cut.empty?
      drawn.delete_if { |p| cut.include?(p) }
      add(bitmap, cut)
    end

    def before_paint(bitmap, x, y, width, height)
      hit = lambda { |p| p.left < x + width && [p.right, p.left + p.natural].max > x && p.middle - 16 < y + height && p.middle + 16 > y }
      queue = bitmap.instance_variable_get(:@web_uniform_queue)
      flush(bitmap) if queue && queue.any?(&hit)
    end

    # 메뉴 제목 그림에서 잘라 온 칸을 글자로 바꾼다. 칸째 복사하면 커진 획의 끝이 잘린다.
    def menu(source, x, y, rect)
      return nil unless source.instance_variable_get(:@web_menu_regions)
      area = 0
      list = []
      WebImageText::MENU_REGIONS.each do |sx,sy,w,h,label|
        across = [rect.x + rect.width, sx + w].min - [rect.x, sx].max
        down = [rect.y + rect.height, sy + h].min - [rect.y, sy].max
        next unless across > 0 && down > 0
        area += across * down
        # 절반도 안 걸친 칸은 옆 칸의 자투리다.
        next if down * 2 < h || across * 2 < w
        left = x + sx - rect.x
        list << Piece.new(left, left + w, y + [sy - rect.y, 0].max + down / 2, label, 0, Color.new(0,0,0,255), natural(label))
      end
      area == rect.width * rect.height && !list.empty? ? list : nil
    end

    def name(source, rect)
      return nil unless source.instance_variable_get(:@web_name_sheet)
      return nil unless rect.x == 0 && rect.height == 16 && rect.y % 16 == 0 && rect.y >= 0
      NAMES[rect.y / 16]
    end

    # 숫자·영문 그림표의 검은 글자(HP, KI, LV, /)를 바로 찍는 칸
    def label(source, rect)
      sheet = source.instance_variable_get(:@web_text_sheet)
      return nil unless sheet == '数字英語' && rect.height == 16 && rect.y == 16 && rect.x % 16 == 0 && rect.width % 16 == 0
      map = WebImageText::MAPS[sheet]
      letters = (0...rect.width / 16).map { |i| map[[rect.x / 16 + i, 1]] }
      letters.all? ? letters.join.strip : nil
    end
  end

  module Paint
    def blt(x, y, source, rect, opacity = 255)
      return super if @web_uniform_busy
      WebUniformText.flush(source) if source.instance_variable_get(:@web_uniform_queue)
      unless equal?($tec_mozi)
        kind = @web_selection_kind
        if source.equal?($tec_mozi) && source.instance_variable_get(:@web_message_text) && rect.x == 0 && rect.y == 0 &&
           opacity == 255 && !@web_battle_message && kind != :help
          WebUniformText.add(self, WebUniformText.pieces(source, x, y))
          return self
        end
        list = opacity == 255 ? WebUniformText.menu(source, x, y, rect) : nil
        if list
          WebUniformText.add(self, list)
          return self
        end
        name = opacity == 255 ? WebUniformText.name(source, rect) : nil
        if name
          WebUniformText.add(self, [WebUniformText::Piece.new(x, x + name.size * 16, y + 8, name, 0, Color.new(0,0,0,255), WebUniformText.natural(name))])
          return self
        end
        label = opacity == 255 ? WebUniformText.label(source, rect) : nil
        if label && !label.empty?
          WebUniformText.add(self, [WebUniformText::Piece.new(x, x + rect.width, y + 8, label, 1, Color.new(0,0,0,255), WebUniformText.natural(label))])
          return self
        end
      end
      WebUniformText.before_paint(self, x, y, rect.width, rect.height) if @web_uniform_queue
      super
    end

    def draw_text(*args)
      return super if @web_uniform_busy || @web_drawing_digits || equal?($tec_mozi) || font.size != WebUniformText::SIZE
      if args[0].is_a?(Rect)
        box, text, align = args
        x, y, width, height = box.x, box.y, box.width, box.height
      else
        x, y, width, height, text, align = args
      end
      text = text.to_s
      if (align || 0) == 0 && (row = WebUniformText::LABEL.match(text))
        color = font.color.dup
        name = WebUniformText.tidy(row[1])
        long = WebUniformText.natural(name)
        value = '：' + WebUniformText.tidy(row[2]).strip
        value.instance_variable_set(:@web_label_left, x)
        middle = y + height / 2
        WebUniformText.add(self, [
          WebUniformText::Piece.new(x, x + long, middle, name, 0, color, long),
          WebUniformText::Piece.new(x + long + 6, x + long + 7, middle, value, 0, color, WebUniformText.natural(value))])
        return self
      end
      if (align || 0) == 0 && text =~ /\\S[ 　]{2,}/ && text !~ /\\A[ 　]/
        color = font.color.dup
        list = WebUniformText.columns(text).map do |left,part|
          WebUniformText::Piece.new(x + left, x + left + 1, y + height / 2, part, 0, color, WebUniformText.natural(part))
        end
        WebUniformText.add(self, list)
        return self
      end
      text = WebUniformText.tidy(text)
      return self if text.strip.empty?
      lead = text[/\\A */].size
      color = font.color.dup
      if (align || 0) == 0 && lead > 0
        x += lead * 5
        width -= lead * 5
      end
      text = text.strip
      WebUniformText.add(self, [WebUniformText::Piece.new(x, x + width, y + height / 2, text, align || 0, color, WebUniformText.natural(text))])
      self
    end

    # 대사처럼 한 글자씩 나타나는 문장은 모으지 않고 바로 그린다.
    def web_draw_now(*args)
      @web_uniform_busy = true
      draw_text(*args)
    ensure
      @web_uniform_busy = false
    end

    def change_tone(red, green, blue, simplify = 1)
      WebUniformText.flush(self)
      @web_uniform_color = Color.new(red, green, blue, 255) if equal?($tec_mozi)
      super
    end

    def clear
      WebUniformText.forget(self) unless @web_uniform_busy
      super
    end

    def dispose
      WebUniformText.forget(self)
      super
    end

    def clear_rect(*args)
      web_uniform_area(args) unless @web_uniform_busy
      super
    end

    def fill_rect(*args)
      web_uniform_area(args) unless @web_uniform_busy
      super
    end

    def stretch_blt(*args)
      WebUniformText.flush(self)
      source = args.find { |a| a.is_a?(Bitmap) }
      WebUniformText.flush(source) if source
      super
    end

    def get_pixel(*args)
      WebUniformText.flush(self) if @web_uniform_queue
      super
    end

    def web_uniform_area(args)
      return if @web_drawing_digits || !(@web_uniform_queue || @web_uniform_drawn)
      if args[0].is_a?(Rect)
        box = args[0]
        WebUniformText.erase(self, box.x, box.y, box.width, box.height)
      else
        WebUniformText.erase(self, args[0], args[1], args[2], args[3])
      end
    end
  end

  module Screen
    [:update, :freeze, :transition, :wait, :fadein, :fadeout, :snap_to_bitmap].each do |name|
      next unless Graphics.respond_to?(name)
      define_method(name) do |*args|
        WebUniformText.flush_all
        super(*args)
      end
    end
  end

  # 문장 그림을 스프라이트에 바로 붙이는 장면도 같은 크기로 다시 그린다.
  module Picture
    def bitmap=(value)
      if value && value.equal?($tec_mozi) && !value.disposed? && value.instance_variable_get(:@web_message_text)
        list = WebUniformText.pieces(value, 0, 0)
        value.clear
        value.instance_variable_set(:@web_uniform_busy, true)
        list.each do |piece|
          x, width = WebUniformText.place(piece, list, value.width)
          WebUniformText.draw(value, piece, x, width)
        end
        value.instance_variable_set(:@web_uniform_busy, false)
        value.instance_variable_set(:@web_message_text, nil)
      end
      super
    end
  end
end
module WebUniformText
  module PictureCache
    def picture(filename)
      bitmap = super
      bitmap.instance_variable_set(:@web_name_sheet, true) if filename == '名前'
      bitmap
    end
  end
end
Bitmap.prepend(WebUniformText::Paint)
Sprite.prepend(WebUniformText::Picture)
class << Graphics
  prepend WebUniformText::Screen
end
Font.default_size = WebUniformText::SIZE

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  # 창마다 따로 정한 17~18 크기를 없앤다.
  $RGSS_SCRIPTS.each do |entry|
    next unless entry[3].is_a?(String) && entry[3].include?('.contents.font.size = 1')
    entry[3] = entry[3].gsub(/(\\.contents\\.font\\.size = )1[78](?:\\.5)?(?=\\s)/) { $1 + WebUniformText::SIZE.to_s }
  end
  cache = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].match?(/^module Cache\\s*$/) }
  battle = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle <') }
  anime = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle_Anime <') }
  raise 'Uniform text game scripts missing' unless cache && battle && anime
  cache[3] += "\\nclass << Cache\\n  prepend WebUniformText::PictureCache\\nend\\n"
  # 전투 상태창의 숫자 줄은 16px 간격이라 커진 숫자가 붙는다. 상태 화면과 같은 18px로 벌리고 창을 14px 늘린다.
  raise 'Uniform text battle rows changed' unless battle[3].scan(/Chastelv\\+(?:16|32|48|64)/).size == 16 && battle[3].scan(/Chasteyend = 196/).size == 1
  battle[3] = battle[3].gsub(/Chastelv\\+(16|32|48|64)/) { 'Chastelv+' + ($1.to_i / 16 * 18).to_s }.sub('Chasteyend = 196', 'Chasteyend = 210')
  # 커진 이름의 받침이 얼굴 그림에 덮이지 않게 얼굴과 그 아래 줄을 3px 내린다.
  face = /(\\*Chastex\\) (?:\\+ 48 - \\(y-1\\)\\*16 )?,)18(,picturec,rect|\\+48,picture,rect)/
  raise 'Uniform text battle face changed' unless battle[3].scan(face).size == 2 && battle[3].scan('Chastelv = 84').size == 1
  battle[3] = battle[3].gsub(face) { $1 + '21' + $2 }.sub('Chastelv = 84', 'Chastelv = 87')
  raise 'Uniform text turn row changed' unless battle[3].scan('contents.blt(0 ,-8 + 16,picture,rect)').size == 1
  battle[3] = battle[3].sub('contents.blt(0 ,-8 + 16,picture,rect)', 'contents.blt(-4 ,-8 + 18,picture,rect)')
  # 타이틀 메뉴처럼 줄 수에 꼭 맞춘 창은 마지막 줄이 위로 밀리므로 4px 늘린다.
  command = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Command <') }
  raise 'Uniform text command window changed' unless command && command[3].scan('row_max * WLH + 32, spacing').size == 1
  command[3] = command[3].sub('row_max * WLH + 32, spacing', 'row_max * WLH + 36, spacing')
  # 상태 화면 마지막 줄(레벨업까지)의 획 아래가 잘리지 않게 위 창을 4px 늘리고 아래 창을 그만큼 줄인다.
  detail = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Status <') }
  raise 'Uniform text status window changed' unless detail && detail[3].scan(/Status_win_sizey = 244/).size == 1 && detail[3].scan(/Technique_win_sizey = 236/).size == 1
  detail[3] = detail[3].sub('Status_win_sizey = 244', 'Status_win_sizey = 248').sub('Status_backwin_sizey = 244', 'Status_backwin_sizey = 248').sub('Technique_win_sizey = 236', 'Technique_win_sizey = 232').sub(/(Technique_backwin_sizey = )236/) { $1 + '232' }
  # 기술 연출 화면의 HP·KI 네 줄도 같은 간격으로 벌리고 바탕을 그만큼 늘린다.
  status = anime[3][/^  def output_status\\r?\\n.*?(?=^  def output_runskill)/m]
  raise 'Uniform text anime status missing' unless status
  wide = status.gsub(/,(48|64|80)\\+tyousei_y,pictureb,/) { ",#{{'48'=>50,'64'=>68,'80'=>86}[$1]}+tyousei_y,pictureb," }
  wide = wide.gsub(/(@@chastex\\+68\\+tyousei_x|@@enestex\\+70\\+tyousei_x),64\\+tyousei_y,picture,/) { $1 + ',68+tyousei_y,picture,' }
  wide = wide.gsub(/(tyousei_x *,0\\+(?:10|tyousei_y),118,)98,color/) { $1 + '106,color' }
  raise 'Uniform text anime rows changed' if wide == status || wide.scan('106,color').size != 2
  anime[3] = anime[3].sub(status) { wide }
  message = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Message <') }
  raise 'Uniform text message script missing' unless message
  old = /contents\\.draw_text\\(@contents_x, @contents_y, 40, WLH, c\\)\\r?\\n\\s*c_width = contents\\.text_size\\(c\\)\\.width/
  raise 'Uniform text message layout changed' unless message[3].scan(old).size == 1
  message[3] = message[3].sub(old) { 'c_width = web_uniform_char(c)' }
  message[3] += <<'RUBY'

class Window_Message
  alias_method :web_uniform_convert, :convert_special_characters
  def convert_special_characters
    web_uniform_convert
    @text = WebUniformText.tidy_message(@text)
  end
  # 넘치는 줄은 줄 전체를 같은 비율로 좁힌다.
  def web_uniform_char(c)
    if @web_line_mark != [@contents_y, @line_count] || @contents_x <= ($game_message.face_name.empty? ? 0 : 112)
      @web_line_mark = [@contents_y, @line_count]
      rest = (c + @text[/\\A[^\\x00]*/].to_s).gsub(/\\x01\\[[0-9]+\\]/, '').gsub(/[\\x01-\\x08]/, '')
      total = rest.split(//u).inject(0) { |sum, letter| sum + WebUniformText.natural(letter) }
      room = contents.width - @contents_x
      @web_line_ratio = total > room ? room.to_f / total : 1.0
    end
    width = WebUniformText.natural(c) * @web_line_ratio
    contents.web_draw_now(@contents_x.to_i, @contents_y, [width.ceil, 1].max, WLH, c) unless c == ' ' || c == '　'
    width
  end
end
RUBY
end
puts "[web-patch] Uniform text ready: size=#{WebUniformText::SIZE}"
`,Re=`# encoding: UTF-8
# '데미지 표시'(변수 29)의 기본값을 '위'(1)로 둔다. 원래 기본값은 '아래'(0)다.
# 예전 세이브의 '아래'는 처음 불러올 때 한 번만 '위'로 옮긴다. 표식이 세이브에 함께 남으므로
# 그 뒤에 직접 고른 '아래'는 그대로 유지된다.
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  variables = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].match?(/^class Game_Variables\\s*$/) }
  limit = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('alias read_save_data_KGC_LimitBreak read_save_data') }
  auto = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('Save_Auto.rvdata') && s[3].match?(/module Auto_Save/) && s[3].match?(/def self\\.load\\(\\)/) }
  raise 'Option default scripts missing' unless variables && limit && auto
  variables[3] += <<'RUBY'

class Game_Variables
  WEB_DAMAGE_PLACE = 29
  alias_method :web_option_initialize, :initialize
  def initialize
    web_option_initialize
    web_damage_default
  end
  def web_damage_default
    return if @web_damage_default
    @web_damage_default = true
    self[WEB_DAMAGE_PLACE] = 1 if self[WEB_DAMAGE_PLACE] == 0
  end
end
RUBY
  limit[3] += <<'RUBY'

class Scene_File
  alias_method :web_option_read_save_data, :read_save_data
  def read_save_data(file)
    result = web_option_read_save_data(file)
    $game_variables.web_damage_default
    result
  end
end
RUBY
  auto[3] += <<'RUBY'

class << DDS::Auto_Save
  alias_method :web_option_load, :load
  def load(*args)
    result = web_option_load(*args)
    $game_variables.web_damage_default if $game_variables
    result
  end
end
RUBY
end
puts '[web-patch] Option defaults ready: damage=top'
`,ze=`# encoding: UTF-8
# 타이틀에 '자동 저장'을 넣는다. 원본은 일반 전투가 끝날 때마다 Save_Auto.rvdata를 쓰지만 불러오는 메뉴를 꺼 두었다.
# 불러오기는 '컨티뉴'와 같은 Scene_File#do_load를 쓴다. 원본 Auto_Save.load는 줄거리·위치 복구를 건너뛴다.
module WebAutoSave
  FILE = 'Save_Auto.rvdata'
  LABEL = '자동 저장'
  Slot = Struct.new(:filename)

  # 저장 도중 앱이 꺼지면 잘린 파일이 남는다. 원본은 읽기 오류를 삼키므로 미리 끝까지 읽어 본다.
  def self.ready?(count)
    return false unless File.exist?(FILE) && File.size(FILE) > 0
    read = 0
    File.open(FILE, 'rb') do |file|
      until file.eof?
        Marshal.load(file)
        read += 1
      end
    end
    read == count
  rescue StandardError
    false
  end
end

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  title = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Title < Scene_Base') && s[3].include?('def command_continue') }
  auto = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('module Auto_Save') && s[3].include?('def self.save()') }
  raise 'Autosave menu scripts missing' unless title && auto
  body = auto[3][/def self\\.save\\(\\).*?(?=def self\\.load\\(\\))/m]
  WebAutoSave::COUNT = body.lines.count { |line| line =~ /\\A\\s*Marshal\\.dump\\(/ }
  menu = /(when )2(    # オプション\\s+command_option\\s+when )3(    # シャットダウン)/
  list = '[s1, s2, s4, s3]'
  raise 'Autosave menu layout changed' unless WebAutoSave::COUNT > 40 && title[3].scan(menu).size == 1 &&
    title[3].scan(list).size == 1 && title[3].scan('@command_window.y = 350 - 16').size == 1
  text = title[3].sub(menu) { "when 2    # 자동 저장\\n        command_autosave\\n      " + $1 + '3' + $2 + '4' + $3 }
  text = text.sub(list, '[s1, s2, WebAutoSave::LABEL, s4, s3]')
  # 한 줄 늘어난 만큼 창을 위로 올린다.
  text = text.sub('@command_window.y = 350 - 16', "@command_window.y = 350 - 16 - 24\\n    @autosave_enabled = WebAutoSave.ready?(WebAutoSave::COUNT)\\n    draw_autosave_disabled unless @autosave_enabled")
  title[3] = text + <<'RUBY'

class Scene_Title
  # 파일이 없거나 끝까지 읽히지 않으면 흐리게 표시하고 고를 수 없게 한다.
  def draw_autosave_disabled
    contents = @command_window.contents
    contents.clear_rect(0, 2 * 24, contents.width, 24)
    color = contents.font.color.dup
    contents.font.color = Color.new(150, 125, 95, 255)
    contents.draw_text(18, 2 * 24 + 4, contents.width - 18, 24, WebAutoSave::LABEL)
    contents.font.color = color
  end

  def command_autosave
    unless @autosave_enabled
      Sound.play_buzzer
      return
    end
    Sound.play_load
    loader = Scene_File.new(false, true, false)
    loader.instance_variable_set(:@savefile_windows, [WebAutoSave::Slot.new(WebAutoSave::FILE)])
    loader.instance_variable_set(:@index, 0)
    loader.instance_variable_set(:@new_game_plus_flag, false)
    loader.do_load
    finish_autosave_battle
  end

  # 자동 저장은 전투 장면이 닫히기 전에 쓰인다. 원본이 그 뒤에 하는 정리를 마저 한다.
  # 스위치 10이 켜진 채면 필드에서 적이 거의 나오지 않는다.
  def finish_autosave_battle
    [3, 10, 11, 142, 144].each { |id| $game_switches[id] = false }
    $game_switches[143] = true
    $game_variables[21] = 0
    $game_variables[42] = $partyc[0]
    $game_variables[239] = 0
  end
end
RUBY
  puts "[web-patch] Autosave menu ready: objects=#{WebAutoSave::COUNT}"
end
`,Be=`# encoding: UTF-8
# 전투 메시지와 줄거리만 문자열 단위로 조판한다. 다른 문자표 복사는 보존한다.
module WebMessageLayout
  SIZE = 32
  LINE = 32
  def self.text(value)
    WebImageText.resolve_particles(value).tr('　', ' ')
  end
  def self.draw(bitmap,x,y,value)
    value=text(value)
    previous=bitmap.font.dup
    begin
      bitmap.font=Font.new('Noto Sans KR',SIZE)
      bitmap.font.bold=false;bitmap.font.italic=false;bitmap.font.shadow=false
      bitmap.font.outline=false if bitmap.font.respond_to?(:outline=)
      bitmap.font.color=Color.new(0,0,0,255)
      x=[x,0].max;y=[y,0].max
      available=bitmap.width-x-2
      return if available<=0
      # 글자 크기를 통일하려고 넘치는 줄은 draw_text의 가로 압축을 쓴다. 70%보다 좁을 때만 크기를 줄인다.
      natural=bitmap.text_size(value).width
      if natural>available
        ratio=available.to_f/natural
        bitmap.font.size=[(SIZE*ratio/0.7).floor,12].max if ratio<0.7
      end
      bitmap.draw_text(x,y,available,LINE,value)
    ensure
      bitmap.font=previous
    end
  end
  module Copy
    def blt(x,y,source,rect,opacity=255)
      value=source.instance_variable_get(:@web_message_text)
      if @web_battle_message && value && rect.x==0 && rect.y==0 && opacity==255
        WebMessageLayout.draw(self,x,y+2,value)
        return self
      end
      super
    end
  end
end
Bitmap.prepend(WebMessageLayout::Copy)

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  share=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('def output_ed_mozi') }
  battle=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle <') }
  message=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Message <') }
  story=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Story_So_Far') }
  raise 'Message layout scripts missing' unless share && battle && message && story
  story[3]+=<<'RUBY'

class Scene_Story_So_Far
  alias_method :web_message_layout_title, :create_window
  def create_window
    web_message_layout_title
    # 제목도 본문과 같은 크기로 키워 창 가운데에 다시 쓴다.
    c=@titale_window.contents
    c.clear
    c.font.size=WebMessageLayout::SIZE
    c.font.color.set(0,0,0)
    c.draw_text(0,0,c.width,c.height,'줄거리',1)
  end
end
RUBY
  share[3]+=<<'RUBY'

module Share
  alias_method :web_message_layout_output, :output_mozi
  def output_mozi(value)
    result=web_message_layout_output(value)
    # 원래 메서드가 value를 제자리 치환했다. 두 번 치환하면 이스케이프가 변한다.
    $tec_mozi.instance_variable_set(:@web_message_text,value.dup)
    result
  end
end
RUBY
  battle[3]+=<<'RUBY'

class Scene_Db_Battle
  alias_method :web_message_layout_create, :create_msg_window
  def create_msg_window
    web_message_layout_create
    # 3행의 32px 조판과 아래 테두리를 480px 화면 안에 확보한다.
    @msg_window.height=130
    @msg_window.create_contents
    @msg_window.contents.instance_variable_set(:@web_battle_message,true)
  end
end
RUBY
  message[3]+=<<'RUBY'

class Window_Message
  alias_method :web_message_layout_update, :update_message
  alias_method :web_message_layout_pause, :input_pause
  def web_story_rows
    [[contents.height/32,1].max,3].min
  end
  def update_message
    return web_message_layout_update unless $scene.is_a?(Scene_Story_So_Far)
    # 줄거리 원문은 제어 코드 없는 서술문이다. 원래 개행과 페이지 대기는 유지한다.
    line,separator,rest=@text.partition("\\x00")
    @text=rest
    WebMessageLayout.draw(contents,0,@line_count*32,line)
    @line_count+=1
    if @text.empty?
      finish_message
    elsif @line_count>=web_story_rows
      self.pause=true
    end
  end
  def input_pause
    if $scene.is_a?(Scene_Story_So_Far) && @text && !@text.empty? && @line_count>=web_story_rows &&
       (Input.trigger?(Input::B) || Input.trigger?(Input::C) ||
        ($game_variables[357]==1 && (Input.press?(Input::B) || Input.press?(Input::C))) ||
        (Input.press?(Input::R) && (Input.press?(Input::B) || Input.press?(Input::C))))
      new_page
    end
    web_message_layout_pause
  end
end
RUBY
end
puts '[web-patch] Message layout ready: battle/story only'
`,Ve=`# encoding: UTF-8
# 전투 필살기·아이템 선택과 작전 본문에만 문자열 조판을 적용한다.
module WebBattleSelectionLayout
  SIZE = 32
  def self.draw(bitmap,x,y,width,value,color)
    previous=bitmap.font.dup
    begin
      bitmap.font=Font.new('Noto Sans KR',SIZE)
      bitmap.font.bold=false;bitmap.font.italic=false;bitmap.font.shadow=false
      bitmap.font.outline=false if bitmap.font.respond_to?(:outline=)
      bitmap.font.color=color || Color.new(0,0,0,255)
      value=WebMessageLayout.text(value)
      width=[width,bitmap.width-x-2].min
      return if width<=0
      natural=bitmap.text_size(value).width
      if natural>width
        ratio=width.to_f/natural
        bitmap.font.size=[(SIZE*ratio/0.7).floor,12].max if ratio<0.7
      end
      bitmap.draw_text(x,[[y,0].max,bitmap.height-32].min,width,32,value)
    ensure
      bitmap.font=previous
    end
  end
  module Copy
    def change_tone(red,green,blue,simplify=1)
      @web_selection_color=Color.new(red,green,blue,255) if equal?($tec_mozi)
      super
    end
    def blt(x,y,source,rect,opacity=255)
      kind=@web_selection_kind
      value=source.instance_variable_get(:@web_message_text)
      # 카드 수량은 공백으로 열을 맞춘 별도 문자열이다. 기존 정렬을 보존한다.
      count=kind==:item && value && value.match?(/\\A[ 　]/)
      if kind && value && !count && rect.x==0 && rect.y==0 && opacity==255
        # 게임의 가나/전각 문자 별칭도 문자표에서 해석한 한글로 조판한다.
        tiles=source.instance_variable_get(:@web_text_tiles)
        if tiles && !source.instance_variable_get(:@web_text_unmapped)
          value=tiles.sort_by { |tx,ty,label| [ty,tx] }.map { |tx,ty,label| label }.join
        end
        width=case kind
        when :skill then 198-x
        when :help then 296-x
        when :item then 142
        when :item_help then self.width-x-2
        else rect.width
        end
        y+=kind==:help ? 4 : kind==:item_help ? 0 : -4
        WebBattleSelectionLayout.draw(self,x,y,width,value,source.instance_variable_get(:@web_selection_color))
        return self
      end
      super
    end
  end
end
Bitmap.prepend(WebBattleSelectionLayout::Copy)
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  battle=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle <') }
  tactics=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Tactics_Menu <') }
  cards=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Card <') }
  raise 'Battle selection scripts missing' unless battle && tactics && cards
  battle[3]+=<<'RUBY'

class Scene_Db_Battle
  alias_method :web_selection_create, :create_tec_window
  def create_tec_window
    web_selection_create
    @technique_window.contents.instance_variable_set(:@web_selection_kind,:skill)
    @tec_help_window.contents.instance_variable_set(:@web_selection_kind,:help)
  end
end
RUBY
  tactics[3]+=<<'RUBY'

class Scene_Db_Tactics_Menu
  alias_method :web_selection_status, :output_status
  def output_status
    @status_window.contents.instance_variable_set(:@web_selection_kind,:tactics)
    web_selection_status
  end
end
RUBY
  cards[3]+=<<'RUBY'

class Scene_Db_Card
  alias_method :web_selection_card_windows, :create_window
  def create_window
    web_selection_card_windows
    if @call_state==1
      @possession_card_window.contents.instance_variable_set(:@web_selection_kind,:item)
      @explanation_window.contents.instance_variable_set(:@web_selection_kind,:item_help)
    end
  end
end
RUBY
end
puts '[web-patch] Battle selection layout ready: size=32'
`;let He=`Fonts/NotoSansKR-Regular.ttf`,Ue=`Fonts/OFL-NotoSansKR.txt`,We=[`UmePlus Gothic`,`Ume Gothic`,`Arial`,`ＭＳ ゴシック`,`MS Gothic`,`VL Gothic`,`Verdana`,`PixelMplus12`,`美咲ゴシック`,`Galmuri11 Regular`,`Galmuri11`,`Noto Sans KR Regular`];function Ge(e){return e===`basic`?`basic`:`high`}function Ke(e){return e===!0}function qe(e){return Oe.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`).replace(`ENABLED = false`,`ENABLED = `+String(e))}function Je(e){return{"Web/text_shadow.rb":qe(e),"Web/data_cache.rb":Te.replace(/\r\n/g,`
`),"Web/performance.rb":we.replace(/\r\n/g,`
`),"Web/screen_layout.rb":Ee.replace(/\r\n/g,`
`),"Web/image_text.rb":De.replace(/\r\n/g,`
`),"Web/message_spacing.rb":ke.replace(/\r\n/g,`
`),"Web/kanji_text.rb":Ae.replace(/\r\n/g,`
`),"Web/text_refinements.rb":je.replace(/\r\n/g,`
`),"Web/card_art.rb":Me.replace(/\r\n/g,`
`),"Web/text_bounds.rb":Fe.replace(/\r\n/g,`
`),"Web/text_copy_bounds.rb":Pe.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`),"Web/battle_number_background.rb":Ie.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`),"Web/status_badge.rb":Ne.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`),"Web/message_layout.rb":Be.replace(/\r\n/g,`
`),"Web/battle_selection_layout.rb":Ve.replace(/\r\n/g,`
`),"Web/uniform_text.rb":Le.replace(/\r\n/g,`
`),"Web/option_defaults.rb":Re.replace(/\r\n/g,`
`),"Web/autosave_menu.rb":ze.replace(/\r\n/g,`
`),"Web/title_return.rb":Se.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`),"Web/method_split.rb":Ce.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`)}}function Ye(e,t,n=!1){let r=Array.isArray(e.fontSub)?e.fontSub.filter(e=>typeof e==`string`).map(e=>e.split(`>`)[0]):[],i=t===`high`?2:1,a=Array.isArray(e.preloadScript)?e.preloadScript.filter(e=>typeof e==`string`):typeof e.preloadScript==`string`?[e.preloadScript]:[];return{...e,enableHires:t===`high`,framebufferScalingFactor:i,textureScalingFactor:i,atlasScalingFactor:i,fontSub:[.../* @__PURE__ */ new Set([...r,...We])].filter(e=>e&&e!==`Noto Sans KR`).map(e=>e+`>Noto Sans KR`),preloadScript:[...a.filter(e=>!Object.hasOwn(Je(n),e)),...Object.keys(Je(n))],webDisplayProfile:`noto-h2-v3`,webTextQuality:t,webTextShadow:n}}async function Xe(e){let t=async t=>{let n=await fetch(e+t);if(!n.ok)throw Error(`글꼴 파일 읽기 실패: `+t);return n.blob()},[n,r,i,a]=await Promise.all([t(`fonts/NotoSansKR-Regular.ttf`),t(`licenses/OFL-NotoSansKR.txt`),t(`fonts/NotoSerifJP-Bold-cards.otf`),t(`licenses/OFL-NotoSerifJP.txt`)]);return{font:n,license:r,kanji:i,kanjiLicense:a}}let Ze=`Hires/Graphics/Pictures/カード関係.png`,Qe=[[1,1],[15,1],[15,4.2],[6.6,11.8],[13.3,11.8],[13.6,10.2],[15,9.2],[15,15],[1,15],[1,11.8],[9.4,4.2],[2.7,4.2],[2.4,5.8],[1,6.8]];function $e(){return[{color:`#000000`,points:Qe.map(([e,t])=>[e,t])}]}let et=[...`火亀神界魔惑悟超造北術怒無闘龍気助防仙力封命攻食`];function tt(e){return e===6?null:et[e<6?e:e-1]??null}let nt={x:2,y:64,w:60,h:32,sheetW:128,sheetH:68};function rt(e){return!Number.isInteger(e)||e<1||e>25||e===7?null:e<=6?e-1:e-2}function it(e){let t=/* @__PURE__ */ new Map,n=e=>(e&255)+(e>>8&255)+(e>>16&255);for(let r of e)r>>>24==255&&n(r)>450&&t.set(r,(t.get(r)??0)+1);let r=[...t].sort((e,t)=>t[1]-e[1])[0]?.[0]??0;for(let t=0;t<e.length;t++)e[t]>>>24==255&&n(e[t])<300&&(e[t]=r);return e}let at=[[0,96],[448,96],[512,96],[640,96],[768,96],[512,272],[640,272],[768,272]];function ot(e,t){let n=e.slice();for(let[r,i]of[[4,4],[32,64]])for(let a=i;a<i+28;a++){let i=[];for(let n=r;n<r+28;n++)e[(96+a)*t+n]===0xff000000&&i.push(n);if(!(i.length<2))for(let[r,o]of at)for(let s=i[0];s<=i.at(-1);s++)n[(o+a)*t+r+s]=e[(o+a)*t+r+63-s]}return n}function st(e){if(!Number.isInteger(e)||e<0||e>7)throw Error(`카드 값 범위 오류`);return e===7?`Z`:String(e+1)}function ct(e,t){let n=0,r=t?0:32,i=32,a=32;return e===3&&t&&(r=272),e===4&&t&&(r=304),e===5&&(r=t?336:368),e===6&&(n=254,r=t?400:420,i=24,a=20),e>=7&&(n=e===7?446:670,r=t?400:424,i=28,a=24),Array.from({length:8},(e,t)=>({x:n+i*t,y:r,w:i,h:a,value:st(t)}))}function lt(e,t,n){let r=new Uint32Array(t*n*4),i=(r,i)=>e[Math.max(0,Math.min(n-1,i))*t+Math.max(0,Math.min(t-1,r))];for(let e=0;e<n;e++)for(let n=0;n<t;n++){let a=i(n,e-1),o=i(n-1,e),s=i(n,e),c=i(n+1,e),l=i(n,e+1),u=e*2*t*2+n*2;r[u]=o===a&&o!==l&&a!==c?o:s,r[u+1]=a===c&&a!==o&&c!==l?c:s,r[u+t*2]=o===l&&o!==a&&l!==c?o:s,r[u+t*2+1]=l===c&&o!==l&&a!==c?c:s}return r}let ut=1.8,dt=`#a91913`;function ft(e){let t=16.4,n={x:25,y:34,r:17},r={x:62.2-t/2,y:34,w:t,h:22,zh:18};return e?{ball:n,side:r}:{ball:{...n,x:64-n.x,y:30},side:{...r,x:64-r.x,y:30}}}let pt=[[[0,0]],[[0,-9],[0,9]],[[0,-10],[-10,7],[10,7]],[[-9,-9],[9,-9],[-9,9],[9,9]],[[0,-13],[-13,0],[0,0],[13,0],[0,13]],[[0,-14],[-13,-4],[13,-4],[0,0],[-8,11],[8,11]],[[0,-14],[-12,-7],[12,-7],[0,0],[-12,7],[12,7],[0,14]]];async function mt(e,t,n){let r=new FontFace(`WebCard`,await t.arrayBuffer());await r.load();let i=globalThis.fonts??globalThis.document?.fonts;i?.add(r);let a=await createImageBitmap(e),o=a.height*2,s=new OffscreenCanvas(a.width*2,o),c=s.getContext(`2d`);c.imageSmoothingEnabled=!1,c.drawImage(a,0,0,s.width,o);let l=new OffscreenCanvas(a.width,a.height),u=l.getContext(`2d`);u.drawImage(a,0,0);let d=u.getImageData(0,0,a.width,a.height),f=ot(new Uint32Array(d.data.buffer),a.width);u.putImageData(new ImageData(new Uint8ClampedArray(f.buffer),a.width,a.height),0,0),c.clearRect(0,0,s.width,s.height),c.drawImage(l,0,0,s.width,o);let p=null;n&&(p=new FontFace(`WebKanjiSerif`,await n.arrayBuffer()),await p.load(),i?.add(p));let m=new OffscreenCanvas(32,32).getContext(`2d`);for(let e=0;e<25;e++){let t=tt(e);if(!t)continue;m.clearRect(0,0,32,32),m.drawImage(a,e*32,64,32,32,0,0,32,32);let n=m.getImageData(0,0,32,32),r=lt(new Uint32Array(n.data.buffer),32,32);if(p&&it(r),c.putImageData(new ImageData(new Uint8ClampedArray(r.buffer),64,64),e*64,128),p){c.save(),c.font=`48px WebKanjiSerif`,c.textAlign=`center`,c.textBaseline=`alphabetic`,c.fillStyle=`#000000`;let n=c.measureText(t),r=n.actualBoundingBoxLeft+n.actualBoundingBoxRight,i=n.actualBoundingBoxAscent+n.actualBoundingBoxDescent,o=Math.min(50/r,50/i);c.translate(e*64+32,160),c.scale(o,o),c.fillText(t,(n.actualBoundingBoxLeft-n.actualBoundingBoxRight)/2,(n.actualBoundingBoxAscent-n.actualBoundingBoxDescent)/2),c.restore(),a.height>=272&&(c.clearRect(e*64,480,64,64),c.save(),c.font=`48px WebKanjiSerif`,c.textAlign=`center`,c.textBaseline=`alphabetic`,c.fillStyle=`#ff7830`,c.translate(e*64+32,512),c.scale(o,o),c.fillText(t,(n.actualBoundingBoxLeft-n.actualBoundingBoxRight)/2,(n.actualBoundingBoxAscent-n.actualBoundingBoxDescent)/2),c.restore())}}let h=(e,t,n,r)=>{c.beginPath(),c.arc(e,t,n,0,Math.PI*2),c.fillStyle=r,c.fill()},g=(e,t,n,r)=>{let i=c.createLinearGradient(0,e,0,e+t);return i.addColorStop(0,n),i.addColorStop(1,r),i},_={light:`#fff5cd`,dark:`#e0ae25`,line:`#172033`},v=(e,t,n,r,i,a,o,s=!1)=>{c.save(),c.font=`bold 40px WebCard`,c.textAlign=`center`,c.textBaseline=`alphabetic`;let l=c.measureText(e),u=l.actualBoundingBoxLeft+l.actualBoundingBoxRight,d=l.actualBoundingBoxAscent+l.actualBoundingBoxDescent,f=Math.min(r/u,i/d);c.translate(t,n),c.scale(f,f);let p=(l.actualBoundingBoxLeft-l.actualBoundingBoxRight)/2,m=(l.actualBoundingBoxAscent-l.actualBoundingBoxDescent)/2;if(s){let t=c.getTransform();c.lineWidth=2*ut/Math.max(Math.hypot(t.a,t.b),Math.hypot(t.c,t.d)),c.lineJoin=`round`,c.strokeStyle=_.line,c.strokeText(e,p,m)}c.fillStyle=g(-d/2,d,a,o),c.fillText(e,p,m),c.restore()},y=(e,t,n,r=n,i=!1)=>{c.beginPath();for(let{points:i}of $e())i.forEach(([i,a],o)=>o?c.lineTo(e+(i/16-.5)*n,t+(a/16-.5)*r):c.moveTo(e+(i/16-.5)*n,t+(a/16-.5)*r));if(c.closePath(),i){let e=c.getTransform();c.lineWidth=2*ut/Math.max(Math.hypot(e.a,e.b),Math.hypot(e.c,e.d)),c.lineJoin=`round`,c.strokeStyle=_.line,c.stroke()}c.fillStyle=i?g(t-r/2,r,_.light,_.dark):dt,c.fill()},b=/* @__PURE__ */ new Set;for(let e=1;e<=8;e++)for(let t of[!0,!1])for(let[n,r]of ct(e,t).entries()){let e=`${r.x},${r.y}`;if(b.has(e))continue;b.add(e),c.save(),c.translate(r.x*2,r.y*2),c.scale(r.w*2/64,r.h*2/64),c.beginPath(),c.rect(0,0,64,64),c.clip(),c.clearRect(0,0,64,64);let{ball:i,side:a}=ft(t);if(c.save(),c.translate(i.x,i.y),c.scale(i.r/23,i.r/23),h(0,1,23,`#10243b`),h(0,0,22,t?`#e0ae25`:`#805126`),h(0,0,21,g(-21,42,`#fff17e`,`#ff791e`)),c.strokeStyle=t?`#b74516`:`#794119`,c.lineWidth=1.5,c.beginPath(),c.arc(0,0,19,0,Math.PI*2),c.stroke(),t){if(c.strokeStyle=`#fff5cd`,c.lineWidth=1.8,c.beginPath(),c.arc(0,0,17,Math.PI*1.12,Math.PI*1.48),c.stroke(),n===7)y(0,0,26);else for(let[e,t]of pt[n]){let r=(n===0?14:n<3?8:n===3?7.5:6)*.74;c.beginPath();for(let n=0;n<10;n++){let i=(n*36-90)*Math.PI/180,a=r*(n%2?.48:1),o=0+e*.74+Math.cos(i)*a,s=0+t*.74+Math.sin(i)*a;n?c.lineTo(o,s):c.moveTo(o,s)}c.closePath(),c.fillStyle=dt,c.fill()}}else c.strokeStyle=`#fff5cd`,c.lineWidth=1.8,c.beginPath(),c.arc(0,0,17,Math.PI*1.12,Math.PI*1.48),c.stroke(),n===7?y(0,0,26):v(`一二三四五六七`[n],0,0,26,25,dt,dt);c.restore(),n===7?y(a.x,a.y,a.w*16/14,a.zh*16/14,!0):v(r.value,a.x,a.y,a.w,a.h,_.light,_.dark,!0),c.restore()}let x=new OffscreenCanvas(s.width,o+nt.sheetH),ee=c.getImageData(0,0,s.width,o);c=x.getContext(`2d`),c.putImageData(ee,0,0);for(let e=1;e<=25;e++){let t=rt(e);if(t===null)continue;let n=et[t];c.save(),c.translate(t*nt.sheetW,o);let r=(e,t,n,r,i)=>{c.beginPath(),c.moveTo(e+i,t),c.arcTo(e+n,t,e+n,t+r,i),c.arcTo(e+n,t+r,e,t+r,i),c.arcTo(e,t+r,e,t,i),c.arcTo(e,t,e+n,t,i),c.closePath()};r(3,9,122,46,10),c.fillStyle=`#3a2620`,c.fill();let i=c.createLinearGradient(0,10,0,53);i.addColorStop(0,`#ffa286`),i.addColorStop(1,`#f0745a`),r(4.5,10.5,119,43,9),c.fillStyle=i,c.fill(),r(9,15,110,34,5),c.fillStyle=`#ffc6aa`,c.fill(),r(11,17,106,30,4),c.fillStyle=`#fde6c8`,c.fill(),r(34,3,60,57,2.5),c.fillStyle=`#3a2620`,c.fill(),r(35.5,4.5,57,54,1.5),c.fillStyle=`#fde3bd`,c.fill(),c.font=p?`48px WebKanjiSerif`:`48px serif`,c.textAlign=`center`,c.textBaseline=`alphabetic`;let a=c.measureText(n),s=a.actualBoundingBoxLeft+a.actualBoundingBoxRight,l=a.actualBoundingBoxAscent+a.actualBoundingBoxDescent,u=Math.min(51/s,50/l);c.translate(64,31.5),c.scale(u,u),c.fillStyle=`#1a0e08`,c.fillText(n,(a.actualBoundingBoxLeft-a.actualBoundingBoxRight)/2,(a.actualBoundingBoxAscent-a.actualBoundingBoxDescent)/2),c.restore()}return a.close(),i?.delete(r),p&&i?.delete(p),x.convertToBlob({type:`image/png`})}async function ht(e,t,n){let r=await fe(e,`Graphics/Pictures/カード関係.png`);return mt(new Blob([r]),t,n)}async function gt(e,t,n){let r=e.entries.find(e=>e.name===`Game.rgss2a`);if(!r)throw Error(`카드 원본 archive 없음`);return ht(await e.storedBlob(r),t,n)}let _t=e=>se(e.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`));function vt(e){let t=pe(e);if(!Array.isArray(t)||t.length!==174||G(t[172][1])!==`Main`)throw Error(`한국어판 Ver1.072 스크립트 구성이 아닙니다.`);let n=[[146,`EasyConv`,he],[147,`Ini_File`,ge],[150,`Hn_Rg_Bitmap`,_e],[169,`HnDebugWindow`,ve]];for(let[e,r,i]of n){if(G(t[e][1])!==r)throw Error(`예상하지 못한 스크립트: `+e);t[e]=[t[e][0],se(`Web_`+r),H(_t(i))]}return t.splice(172,0,[5722113,se(`Web_Font`),H(_t(ye))]),me(t)}function yt(e){let t=new TextDecoder(`euc-kr`).decode(e),n=!1,r=!1;if(t=t.split(/\r?\n/).map(e=>{let t=e.split(`=`)[0].trim().toLowerCase();return t===`scripts`?(n=!0,`Scripts=Data/ScriptsWeb.rvdata`):t===`title`?(r=!0,`Title=DBZRPG-KO-Web-v1`):e}).join(`
`),!n||!r)throw Error(`Game.ini에 Scripts/Title이 없습니다.`);return se(t+`
`)}let bt=Ye({preloadScript:[`Web/encoding.rb`,`Web/legacy_numeric.rb`],rgssVersion:2,syntaxTransform:2,defScreenW:640,defScreenH:480,windowTitle:`DBZRPG-KO-Web-v1`,fontKerning:!1},`high`);function xt(e){if(e.has(`mkxp.json`))return;let t=[...e];if(t.some(e=>/^[^/]+\/mkxp\.json$/.test(e)))throw Error(`앱(XP Pocket)용 ZIP입니다. 웹판에는 DBZ-RPG-WEB.zip을 골라 주세요.`);if(t.some(e=>/^DragonBallZ_RPG_Ver1\.072\//.test(e)))throw Error(`원본 ZIP입니다. DBZ-RPG-WEB.zip을 고르거나 아래 「원본과 패치 ZIP 두 개로 넣기」를 쓰세요.`)}async function St(e){let t=await ce.open(e),n=new Set(t.entries.map(e=>e.name));xt(n);for(let e of[`Game.ini`,`Game.rgss2a`,`mkxp.json`,`Data/ScriptsWeb.rvdata`])if(!n.has(e))throw Error(`웹용 묶음에 파일이 없습니다: `+e);for(let e of t.entries)if(/\.(exe|dll)$/i.test(e.name))throw Error(`실행 파일이 포함된 묶음은 가져올 수 없습니다.`);return t}async function Ct(e,t,n,r,i,a,o,s=`high`,c=!1){let l=await ce.open(e),u=await ce.open(t),d=e=>{let t=u.entries.filter(t=>t.name===e||t.name.endsWith(`/`+e));if(t.length!==1)throw Error(`패치 ZIP에서 파일을 하나만 찾을 수 있어야 합니다: `+e);return t[0]};i(`한국어 패치 확인 중`);let f=await u.read(d(`Game.ini`),n),p=o?await o(u,d(`Game.rgss2a`),n):new Blob([await u.read(d(`Game.rgss2a`),n)]);n=``;let m=vt(await fe(p,`Data/Scripts.rvdata`)),h=new de(r),g=0,_=l.entries.map(e=>({e,name:e.name.replace(/^DragonBallZ_RPG_Ver1\.072\//,``)})).filter(({name:e})=>/^(Audio|Graphics|Fonts|Data)\//.test(e)&&!/\.(exe|dll|ini|rb)$/i.test(e)&&e.toLowerCase()!==`data/scriptsweb.rvdata`);for(let{e,name:t}of _){X(t),i(`리소스 변환 ${++g}/${_.length} · ${t}`);let n=await l.read(e);await h.add(t,new Blob([n]))}let v={[Ze]:await ht(p,a.font,a.kanji),"Game.rgss2a":p,"Game.ini":new Blob([yt(f)]),"Data/ScriptsWeb.rvdata":new Blob([m]),[He]:a.font,[Ue]:a.license,...Object.fromEntries(Object.entries(Je(c)).map(([e,t])=>[e,new Blob([t])])),"Web/encoding.rb":new Blob([_t(be)]),"Web/legacy_numeric.rb":new Blob([_t(xe)]),"mkxp.json":new Blob([JSON.stringify(Ye(bt,s,c),null,2)])};for(let[e,t]of Object.entries(v))await h.add(e,t);await h.close(),i(`묶음 생성 완료`)}function wt(){return new Promise((e,t)=>{let n=indexedDB.open(`dbzrpg-web-v1`,1);n.onupgradeneeded=()=>n.result.createObjectStore(`files`),n.onsuccess=()=>e(n.result),n.onerror=()=>t(n.error)})}async function Tt(e){let t=await wt();try{return await new Promise((n,r)=>{let i=t.transaction(`files`).objectStore(`files`).get(e);i.onsuccess=()=>n(i.result),i.onerror=()=>r(i.error)})}finally{t.close()}}async function Et(e,t){let n=await wt();try{await new Promise((r,i)=>{let a=n.transaction(`files`,`readwrite`);a.objectStore(`files`).put(t,e),a.oncomplete=()=>r(),a.onerror=()=>i(a.error),a.onabort=()=>i(a.error)})}finally{n.close()}}async function Dt(e){let t=await wt();try{await new Promise((n,r)=>{let i=t.transaction(`files`,`readwrite`);i.objectStore(`files`).delete(e),i.oncomplete=()=>n(),i.onerror=()=>r(i.error)})}finally{t.close()}}async function Ot(){try{return await navigator.storage.getDirectory()}catch{return null}}async function kt(){return Tt(`active`)}async function At(){let e=await kt(),t=await Ot(),n=/^game-[0-9a-f-]{36}\.mkxpz$/i;if(t)for await(let[r,i]of t.entries())i.kind===`file`&&(n.test(r)&&r!==e?.name||/^import-[0-9a-f-]{36}\.tmp$/i.test(r))&&await t.removeEntry(r);let r=await wt();try{await new Promise((t,n)=>{let i=r.transaction(`files`,`readwrite`),a=i.objectStore(`files`),o=a.openKeyCursor();o.onsuccess=()=>{let t=o.result;if(!t)return;let n=t.key;if(typeof n==`string`){let t=/^(game-[0-9a-f-]{36}\.mkxpz):(?:\d+|count)$/i.exec(n);t&&t[1]!==e?.name&&a.delete(n)}t.continue()},i.oncomplete=()=>t(),i.onerror=()=>n(i.error),i.onabort=()=>n(i.error)})}finally{r.close()}}async function jt(e){let t=await Ot(),n=`game-`+crypto.randomUUID()+`.mkxpz`,r=0,i=0,a=!1,o=t?await(await t.getFileHandle(n,{create:!0})).createWritable():null,s={name:n,size:0,backend:t?`opfs`:`idb`,label:e};return{async write(e){if(a)throw Error(`저장이 끝났습니다.`);o?await o.write(e):await Et(n+`:`+i++,new Blob([e])),r+=e.length},async commit(){o&&await o.close(),a=!0,s.size=r,t||await Et(n+`:count`,i);let e=await kt();return await Et(`active`,s),e&&await Mt(e).catch(()=>{}),s},async abort(){if(!a&&o&&await o.abort().catch(()=>{}),a=!0,t)await t.removeEntry(n).catch(()=>{});else{for(let e=0;e<i;e++)await Dt(n+`:`+e);await Dt(n+`:count`)}}}}async function Mt(e){let t=await Ot();if(e.backend===`opfs`)t&&await t.removeEntry(e.name);else{let t=await Tt(e.name+`:count`)??0;for(let n=0;n<t;n++)await Dt(e.name+`:`+n);await Dt(e.name+`:count`)}}async function Nt(e){if(e.backend===`opfs`){let t=await Ot();if(!t)throw Error(`게임 저장소에 접근할 수 없습니다.`);return(await t.getFileHandle(e.name)).getFile()}let t=await Tt(e.name+`:count`)??0,n=[];for(let r=0;r<t;r++){let t=await Tt(e.name+`:`+r);if(!t)throw Error(`저장된 게임 조각이 없습니다.`);n.push(t)}return new Blob(n)}async function Pt(e,t,n,r,i=!1){r(`글자 설정 확인 중…`);let a=await Nt(e),o=await St(a),s=o.entries.find(e=>e.name===`mkxp.json`);if(s.size>1048576)throw Error(`게임 설정 파일이 너무 큽니다.`);let c=JSON.parse(new TextDecoder().decode(await o.read(s)));if(!c||typeof c!=`object`||Array.isArray(c))throw Error(`게임 설정 형식 오류`);let l=Ye(c,t,i),u=Je(i),d=new Set(o.entries.map(e=>e.name));if(c.webDisplayProfile===`noto-h2-v3`&&c.webTextQuality===t&&[`enableHires`,`framebufferScalingFactor`,`textureScalingFactor`,`atlasScalingFactor`,`fontSub`,`preloadScript`,`webTextShadow`].every(e=>JSON.stringify(c[e])===JSON.stringify(l[e]))&&d.has(`Hires/Graphics/Pictures/カード関係.png`)&&d.has(`Fonts/NotoSansKR-Regular.ttf`)&&d.has(`Fonts/OFL-NotoSansKR.txt`)&&Object.keys(u).every(e=>d.has(e))){let t=!0;for(let[e,n]of Object.entries(u)){let r=o.entries.find(t=>t.name===e);(r.size>=65536||new TextDecoder().decode(await o.read(r))!==n)&&(t=!1)}if(t)return e}let f;try{f=await navigator.storage.estimate()}catch{throw Error(`저장 공간을 확인할 수 없어 글자 설정 이전을 미뤘습니다.`)}let p=a.size+16777216;if(!Number.isFinite(f.quota)||!Number.isFinite(f.usage)||f.quota-f.usage<p)throw Error(`저장 공간이 부족하거나 확인되지 않아 글자 설정 이전을 미뤘습니다.`);let m=await n(),h=await jt(e.label);try{await Ft(o,l,m,h.write,r);let e=await h.commit();return r(`글자 설정 적용 100% · 세이브 유지`),e}catch(e){throw await h.abort(),e}}async function Ft(e,t,n,r,i){let a=new de(r);i(`카드 고해상도 시트 생성 중…`);let o=await gt(e,n.font,n.kanji),s=/* @__PURE__ */ new Set([`hires/graphics/pictures/カード関係.png`,`mkxp.json`,`fonts/notosanskr-regular.ttf`,`fonts/ofl-notosanskr.txt`,...Object.keys(Je(!1)).map(e=>e.toLowerCase()),`fonts/galmuri11.ttf`,`fonts/ofl-galmuri.txt`]),c=0,l=e.entries.reduce((e,t)=>e+t.size,0);for(let t of e.entries)i(`글자 설정 적용 ${Math.floor(c/Math.max(l,1)*100)}% · ${t.name}`),s.has(t.name.toLowerCase())||await a.add(t.name,await e.storedBlob(t),t.crc),c+=t.size;await a.add(He,n.font),await a.add(Ue,n.license),await a.add(Ze,o);for(let[e,n]of Object.entries(Je(t.webTextShadow===!0)))await a.add(e,new Blob([n]));await a.add(`mkxp.json`,new Blob([JSON.stringify(t,null,2)])),await a.close()}self.onmessage=async({data:e})=>{let t=async()=>{let t,n={},r=`import-`+crypto.randomUUID()+`.tmp`,i=await Ot(),a=e=>self.postMessage({progress:e});try{await At();let o=Ge(e.quality),s=Ke(e.shadow),c=()=>Xe(e.base);if(e.migrate){let e=await kt(),t=e?await Pt(e,o,c,a,s):null;n={done:t??!0,changed:!!t&&t.name!==e?.name}}else{let l=await c();if(t=await jt(e.bundle?.name??e.original?.name??`사용자 게임`),e.bundle){a(`웹용 묶음 확인 중`);let n=await St(e.bundle),r=n.entries.find(e=>e.name===`mkxp.json`);if(r.size>1048576)throw Error(`게임 설정 파일이 너무 큽니다.`);let i=JSON.parse(new TextDecoder().decode(await n.read(r)));if(!i||typeof i!=`object`||Array.isArray(i))throw Error(`게임 설정 형식 오류`);await Ft(n,Ye(i,o,s),l,t.write,a)}else await Ct(e.original,e.patch,e.password,t.write,a,l,i?async(e,t,n)=>{let a=await i.getFileHandle(r,{create:!0}),o=await a.createWritable();try{return await e.readTo(t,async e=>{await o.write(e)},n),await o.close(),a.getFile()}catch(e){throw await o.abort().catch(()=>{}),e}}:void 0,o,s);n={done:await t.commit(),changed:!0}}}catch(e){await t?.abort(),n={error:e instanceof Error?e.message:String(e)}}finally{e.password=``,await i?.removeEntry(r).catch(()=>{})}return n};try{self.postMessage(navigator.locks?await navigator.locks.request(`dbzrpg-game-write`,t):await t())}catch(e){self.postMessage({error:e instanceof Error?e.message:String(e)})}}})();