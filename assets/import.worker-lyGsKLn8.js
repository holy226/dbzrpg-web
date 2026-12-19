(function(){var e=Uint8Array,t=Uint16Array,n=Int32Array,r=new e([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),i=new e([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),a=new e([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),o=function(e,r){for(var i=new t(31),a=0;a<31;++a)i[a]=r+=1<<e[a-1];for(var o=new n(i[30]),a=1;a<30;++a)for(var s=i[a];s<i[a+1];++s)o[s]=s-i[a]<<5|a;return{b:i,r:o}},s=o(r,2),c=s.b,l=s.r;c[28]=258,l[258]=28;for(var u=o(i,0),d=u.b,f=u.r,p=new t(32768),m=0;m<32768;++m){var h=(m&43690)>>1|(m&21845)<<1;h=(h&52428)>>2|(h&13107)<<2,h=(h&61680)>>4|(h&3855)<<4,p[m]=((h&65280)>>8|(h&255)<<8)>>1}for(var g=(function(e,n,r){for(var i=e.length,a=0,o=new t(n);a<i;++a)e[a]&&++o[e[a]-1];var s=new t(n);for(a=1;a<n;++a)s[a]=s[a-1]+o[a-1]<<1;var c;if(r){c=new t(1<<n);var l=15-n;for(a=0;a<i;++a)if(e[a])for(var u=a<<4|e[a],d=n-e[a],f=s[e[a]-1]++<<d,m=f|(1<<d)-1;f<=m;++f)c[p[f]>>l]=u}else for(c=new t(i),a=0;a<i;++a)e[a]&&(c[a]=p[s[e[a]-1]++]>>15-e[a]);return c}),_=new e(288),m=0;m<144;++m)_[m]=8;for(var m=144;m<256;++m)_[m]=9;for(var m=256;m<280;++m)_[m]=7;for(var m=280;m<288;++m)_[m]=8;for(var v=new e(32),m=0;m<32;++m)v[m]=5;var y=/*#__PURE__*/ g(_,9,0),b=/*#__PURE__*/ g(_,9,1),x=/*#__PURE__*/ g(v,5,0),ee=/*#__PURE__*/ g(v,5,1),S=function(e){for(var t=e[0],n=1;n<e.length;++n)e[n]>t&&(t=e[n]);return t},C=function(e,t,n){var r=t/8|0;return(e[r]|e[r+1]<<8)>>(t&7)&n},te=function(e,t){var n=t/8|0;return(e[n]|e[n+1]<<8|e[n+2]<<16)>>(t&7)},ne=function(e){return(e+7)/8|0},re=function(t,n,r){return(n==null||n<0)&&(n=0),(r==null||r>t.length)&&(r=t.length),new e(t.subarray(n,r))},ie=[`unexpected EOF`,`invalid block type`,`invalid length/literal`,`invalid distance`,`stream finished`,`no stream handler`,,`no callback`,`invalid UTF-8 data`,`invalid extra field`,`date not in range 1980-2099`,`filename too long`,`stream finishing`,`invalid zip data`,`comment too long`],w=function(e,t,n){var r=Error(t||ie[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,w),!n)throw r;return r},T=function(t,n,o,s){var l=t.length,u=s?s.length:0,f=l*8,p=!o,m=n.i,h=p||m!=2,_=n.f||0,v=n.p||0,y=n.b||0,x=n.l,ie=n.d,T=n.m,E=n.n;if(!l||_&&!x)return p?new e(0):o.subarray(0,n.b||0);p&&(o=new e(l*3));var D=function(t){var n=o.length;if(t>n){var r=new e(Math.max(n*2,t));r.set(o),o=r}};do{if(!x){_=C(t,v,1);var O=C(t,v+1,3);if(v+=3,!O){var k=ne(v)+4,A=t[k-4]|t[k-3]<<8,j=k+A;if(j>l){m&&w(0);break}h&&D(y+A),o.set(t.subarray(k,Math.min(j,k+o.length-y)),y),n.b=y+=A,n.p=v=j*8,n.f=_;continue}if(O==1)x=b,ie=ee,T=9,E=5;else if(O==2){var ae=C(t,v,31)+257,M=C(t,v+10,15)+4,N=ae+C(t,v+5,31)+1;v+=14;for(var P=new e(N),F=new e(19),I=0;I<M;++I)F[a[I]]=C(t,v+I*3,7);v+=M*3;for(var L=S(F),R=(1<<L)-1,z=g(F,L,1),I=0;I<N;){var B=z[C(t,v,R)];v+=B&15;var k=B>>4;if(k<16)P[I++]=k;else{var V=0,H=0;for(k==16?(H=3+C(t,v,3),v+=2,V=P[I-1]):k==17?(H=3+C(t,v,7),v+=3):k==18&&(H=11+C(t,v,127),v+=7);H--;)P[I++]=V}}var U=P.subarray(0,ae),W=P.subarray(ae);T=S(U),E=S(W),x=g(U,T,1),ie=g(W,E,1)}else w(1);if(v>f){m&&w(0);break}}h&&D(y+131072);for(var oe=(1<<T)-1,se=(1<<E)-1,G=v;;G=v){var V=x[te(t,v)&oe],K=V>>4;if(v+=V&15,v>f){m&&w(0);break}if(V||w(2),K<256)o[y++]=K;else if(K==256){G=v,x=null;break}else{var q=K-254;if(K>264){var I=K-257,J=r[I];q=C(t,v,(1<<J)-1)+c[I],v+=J}var Y=ie[te(t,v)&se],X=Y>>4;Y||w(3),v+=Y&15;var W=d[X];if(X>3){var J=i[X];W+=te(t,v)&(1<<J)-1,v+=J}if(v>f){m&&w(0);break}h&&D(y+131072);var Z=y+q;if(y<W){var Q=u-W,$=Math.min(W,Z);for(Q+y<0&&w(3);y<$;++y)o[y]=s[Q+y]}for(;y<Z;++y)o[y]=o[y-W]}}n.l=x,n.p=G,n.b=y,n.f=_,x&&(_=1,n.m=T,n.d=ie,n.n=E)}while(!_&&(h||y<o.length));return y!=o.length&&p?re(o,0,y):o.subarray(0,y)},E=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8},D=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8,e[r+2]|=n>>16},O=function(n,r){for(var i=[],a=0;a<n.length;++a)n[a]&&i.push({s:a,f:n[a]});var o=i.length,s=i.slice();if(o<=1){var c=o&&i[0].s,l=new e(c+1);return l[c]=1,{t:l,l:1}}i.sort(function(e,t){return e.f-t.f}),i.push({s:-1,f:25001});var u=i[0],d=i[1],f=0,p=1,m=2;for(i[0]={s:-1,f:u.f+d.f,l:u,r:d};p!=o-1;)u=i[i[f].f<i[m].f?f++:m++],d=i[f!=p&&i[f].f<i[m].f?f++:m++],i[p++]={s:-1,f:u.f+d.f,l:u,r:d};for(var h=s[0].s,a=1;a<o;++a)s[a].s>h&&(h=s[a].s);var g=new t(h+1),_=k(i[p-1],g,0);if(_>r){var a=0,v=0,y=_-r,b=1<<y;for(s.sort(function(e,t){return g[t.s]-g[e.s]||e.f-t.f});a<o;++a){var x=s[a].s;if(g[x]>r)v+=b-(1<<_-g[x]),g[x]=r;else break}for(v>>=y;v>0;){var ee=s[a].s;g[ee]<r?v-=1<<r-g[ee]++-1:++a}for(;a>=0&&v;--a){var S=s[a].s;g[S]==r&&(--g[S],++v)}_=r}return{t:new e(g),l:_}},k=function(e,t,n){return e.s==-1?Math.max(k(e.l,t,n+1),k(e.r,t,n+1)):t[e.s]=n},A=function(e){for(var n=e.length;n&&!e[--n];);for(var r=new t(++n),i=0,a=e[0],o=1,s=function(e){r[i++]=e},c=1;c<=n;++c)if(e[c]==a&&c!=n)++o;else{if(!a&&o>2){for(;o>138;o-=138)s(32754);o>2&&(s(o>10?o-11<<5|28690:o-3<<5|12305),o=0)}else if(o>3){for(s(a),--o;o>6;o-=6)s(8304);o>2&&(s(o-3<<5|8208),o=0)}for(;o--;)s(a);o=1,a=e[c]}return{c:r.subarray(0,i),n}},j=function(e,t){for(var n=0,r=0;r<t.length;++r)n+=e[r]*t[r];return n},ae=function(e,t,n){var r=n.length,i=ne(t+2);e[i]=r,e[i+1]=r>>8,e[i+2]=e[i]^255,e[i+3]=e[i+1]^255;for(var a=0;a<r;++a)e[i+a+4]=n[a];return(i+4+r)*8},M=function(e,n,o,s,c,l,u,d,f,p,m){E(n,m++,o),++c[256];for(var h=O(c,15),b=h.t,ee=h.l,S=O(l,15),C=S.t,te=S.l,ne=A(b),re=ne.c,ie=ne.n,w=A(C),T=w.c,k=w.n,M=new t(19),N=0;N<re.length;++N)++M[re[N]&31];for(var N=0;N<T.length;++N)++M[T[N]&31];for(var P=O(M,7),F=P.t,I=P.l,L=19;L>4&&!F[a[L-1]];--L);var R=p+5<<3,z=j(c,_)+j(l,v)+u,B=j(c,b)+j(l,C)+u+14+3*L+j(M,F)+2*M[16]+3*M[17]+7*M[18];if(f>=0&&R<=z&&R<=B)return ae(n,m,e.subarray(f,f+p));var V,H,U,W;if(E(n,m,1+(B<z)),m+=2,B<z){V=g(b,ee,0),H=b,U=g(C,te,0),W=C;var oe=g(F,I,0);E(n,m,ie-257),E(n,m+5,k-1),E(n,m+10,L-4),m+=14;for(var N=0;N<L;++N)E(n,m+3*N,F[a[N]]);m+=3*L;for(var se=[re,T],G=0;G<2;++G)for(var K=se[G],N=0;N<K.length;++N){var q=K[N]&31;E(n,m,oe[q]),m+=F[q],q>15&&(E(n,m,K[N]>>5&127),m+=K[N]>>12)}}else V=y,H=_,U=x,W=v;for(var N=0;N<d;++N){var J=s[N];if(J>255){var q=J>>18&31;D(n,m,V[q+257]),m+=H[q+257],q>7&&(E(n,m,J>>23&31),m+=r[q]);var Y=J&31;D(n,m,U[Y]),m+=W[Y],Y>3&&(D(n,m,J>>5&8191),m+=i[Y])}else D(n,m,V[J]),m+=H[J]}return D(n,m,V[256]),m+H[256]},N=/*#__PURE__*/ new n([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),P=/*#__PURE__*/ new e(0),F=function(a,o,s,c,u,d){var p=d.z==null?a.length:d.z,m=new e(c+p+5*(1+Math.ceil(p/7e3))+u),h=m.subarray(c,m.length-u),g=d.l,_=(d.r||0)&7,v=d.w||0;if(o){_&&(h[0]=d.r>>3);for(var y=N[o-1],b=y>>13,x=y&8191,ee=(1<<s)-1,S=d.p||new t(32768),C=d.h||new t(ee+1),te=Math.ceil(s/3),ie=2*te,w=function(e){return(a[e]^a[e+1]<<te^a[e+2]<<ie)&ee},T=new n(25e3),E=new t(288),D=new t(32),O=0,k=0,A=d.i||0,j=0,P=v;A+2<p;++A){var F=w(A),I=A&32767,L=C[F];if(S[I]=L,C[F]=I,v<=A){var R=p-A;if((O>7e3||j>24576)&&(R>423||!g)){_=M(a,h,0,T,E,D,k,j,P,A-P,_),j=O=k=0,P=A;for(var z=0;z<286;++z)E[z]=0;for(var z=0;z<30;++z)D[z]=0}var B=2,V=0,H=x,U=I-L&32767;if(R>2&&F==w(A-U))for(var W=Math.min(b,R)-1,oe=Math.min(32767,A),se=Math.min(258,R);U<=oe&&--H&&I!=L;){if(a[A+B]==a[A+B-U]){for(var G=0;G<se&&a[A+G]==a[A+G-U];++G);if(G>B){if(B=G,V=U,G>W)break;for(var K=Math.min(U,G-2),q=0,z=0;z<K;++z){var J=A-U+z&32767,Y=J-S[J]&32767;Y>q&&(q=Y,L=J)}}}I=L,L=S[I],U+=I-L&32767}if(V){T[j++]=268435456|l[B]<<18|f[V];var X=l[B]&31,Z=f[V]&31;k+=r[X]+i[Z],++E[257+X],++D[Z],v=A+B,++O}else T[j++]=a[A],++E[a[A]]}}for(A=Math.max(A,v);A<p;++A)T[j++]=a[A],++E[a[A]];_=M(a,h,g,T,E,D,k,j,P,A-P,_),g||(d.r=_&7|h[_/8|0]<<3,_-=7,d.h=C,d.p=S,d.i=A)}else{for(var Q=Math.max(p,v+g),A=v;A<Q;A+=65535){var $=A+65535;$>=p&&(h[_/8|0]=g,$=p),_=ae(h,_+1,a.subarray(A,$))}d.i=p}return re(m,0,c+ne(_)+u)},I=function(){var e=1,t=0;return{p:function(n){for(var r=e,i=t,a=n.length|0,o=0;o!=a;){for(var s=Math.min(o+2655,a);o<s;++o)i+=r+=n[o];r=(r&65535)+15*(r>>16),i=(i&65535)+15*(i>>16)}e=r,t=i},d:function(){return e%=65521,t%=65521,(e&255)<<24|(e&65280)<<8|(t&255)<<8|t>>8}}},L=function(t,n,r,i,a){if(!a&&(a={l:1},n.dictionary)){var o=n.dictionary.subarray(-32768),s=new e(o.length+t.length);s.set(o),s.set(t,o.length),t=s,a.w=o.length}return F(t,n.level==null?6:n.level,n.mem==null?a.l?Math.ceil(Math.max(8,Math.min(13,Math.log(t.length)))*1.5):20:12+n.mem,r,i,a)},R=function(e,t,n){for(;n;++t)e[t]=n,n>>>=8},z=function(e,t){var n=t.level,r=n==0?0:n<6?1:n==9?3:2;if(e[0]=120,e[1]=r<<6|(t.dictionary&&32),e[1]|=31-(e[0]<<8|e[1])%31,t.dictionary){var i=I();i.p(t.dictionary),R(e,2,i.d())}},B=/* @__PURE__ */ function(){function t(t,n){typeof t==`function`&&(n=t,t={}),this.ondata=n;var r=t&&t.dictionary&&t.dictionary.subarray(-32768);this.s={i:0,b:r?r.length:0},this.o=new e(32768),this.p=new e(0),r&&this.o.set(r)}return t.prototype.e=function(t){if(this.ondata||w(5),this.d&&w(4),!this.p.length)this.p=t;else if(t.length){var n=new e(this.p.length+t.length);n.set(this.p),n.set(t,this.p.length),this.p=n}},t.prototype.c=function(t){this.s.i=+(this.d=t||!1);var n=this.s.b,r=T(this.p,this.s,this.o);if(this.ondata(re(r,n,this.s.b),this.d),this.o=new e(r.buffer,r.byteOffset),this.s.b>262144){var i=this.o.subarray(this.s.b-32768,this.s.b);this.o.length>0xfffff&&(this.o=new e(524288)),this.o.set(i),this.s.b=32768}this.p=re(this.p,this.s.p/8|0),this.s.p&=7},t.prototype.push=function(e,t){this.e(e),this.c(t)},t}();function V(e,t){return T(e,{i:2},t&&t.out,t&&t.dictionary)}function H(e,t){t||={};var n=I();n.p(e);var r=L(e,t,t.dictionary?6:2,4);return z(r,t),R(r,r.length-4,n.d()),r}var U=typeof TextEncoder<`u`&&/*#__PURE__*/ new TextEncoder,W=typeof TextDecoder<`u`&&/*#__PURE__*/ new TextDecoder;try{W.decode(P,{stream:!0})}catch{}var oe=function(e){for(var t=``,n=0;;){var r=e[n++],i=(r>127)+(r>223)+(r>239);if(n+i>e.length)return{s:t,r:re(e,n-1)};i?i==3?(r=((r&15)<<18|(e[n++]&63)<<12|(e[n++]&63)<<6|e[n++]&63)-65536,t+=String.fromCharCode(55296|r>>10,56320|r&1023)):i&1?t+=String.fromCharCode((r&31)<<6|e[n++]&63):t+=String.fromCharCode((r&15)<<12|(e[n++]&63)<<6|e[n++]&63):t+=String.fromCharCode(r)}};function se(t,n){if(n){for(var r=new e(t.length),i=0;i<t.length;++i)r[i]=t.charCodeAt(i);return r}if(U)return U.encode(t);for(var a=t.length,o=new e(t.length+(t.length>>1)),s=0,c=function(e){o[s++]=e},i=0;i<a;++i){if(s+5>o.length){var l=new e(s+8+(a-i<<1));l.set(o),o=l}var u=t.charCodeAt(i);u<128||n?c(u):u<2048?(c(192|u>>6),c(128|u&63)):u>55295&&u<57344?(u=65536+((u&1023)<<10)|t.charCodeAt(++i)&1023,c(240|u>>18),c(128|u>>12&63),c(128|u>>6&63),c(128|u&63)):(c(224|u>>12),c(128|u>>6&63),c(128|u&63))}return re(o,0,s)}function G(e,t){if(t){for(var n=``,r=0;r<e.length;r+=16384)n+=String.fromCharCode.apply(null,e.subarray(r,r+16384));return n}if(W)return W.decode(e);var i=oe(e),a=i.s,n=i.r;return n.length&&w(8),a}let K=new TextEncoder,q=(/* @__PURE__ */ new Uint32Array(256)).map((e,t)=>{let n=t;for(let e=0;e<8;e++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0});function J(e,t){for(let n of t)e=q[(e^n)&255]^e>>>8;return e>>>0}let Y=e=>(J(0xffffffff,e)^0xffffffff)>>>0;function X(e){if(e=e.replaceAll(`\\`,`/`),!e||/[\x00-\x1f:]/.test(e)||e.startsWith(`/`)||e.split(`/`).some(e=>!e||e===`.`||e===`..`))throw Error(`안전하지 않은 경로: `+e);return e}async function Z(e,t=0,n=e.size){return new Uint8Array(await e.slice(t,n).arrayBuffer())}let Q=e=>new DataView(e.buffer,e.byteOffset,e.byteLength),$=(e,t=0)=>Q(e).getUint32(t,!0);var ce=class e{blob;entries=[];constructor(e){this.blob=e}static async open(t){let n=new e(t),r=await Z(t,Math.max(0,t.size-65557)),i=r.length-22;for(;i>=0&&($(r,i)!==0x6054b50||i+22+Q(r).getUint16(i+20,!0)!==r.length);)i--;if(i<0)throw Error(`ZIP 끝 정보를 찾지 못했습니다.`);let a=Q(r),o=a.getUint16(i+10,!0),s=a.getUint32(i+12,!0),c=a.getUint32(i+16,!0);if(a.getUint16(i+4,!0)||a.getUint16(i+6,!0)||o===65535||c+s>t.size||s>33554432)throw Error(`분할/ZIP64 또는 잘못된 ZIP은 지원하지 않습니다.`);let l=await Z(t,c,c+s),u=Q(l),d=0,f=/* @__PURE__ */ new Set;for(let e=0;e<o;e++){if(d+46>l.length||$(l,d)!==33639248)throw Error(`ZIP 디렉터리 오류`);let e=u.getUint16(d+8,!0),r=u.getUint16(d+10,!0),i=u.getUint16(d+28,!0),a=u.getUint16(d+30,!0),o=u.getUint16(d+32,!0),s=l.subarray(d+46,d+46+i),c;try{c=new TextDecoder(`utf-8`,{fatal:!0}).decode(s)}catch{c=new TextDecoder(`shift_jis`,{fatal:!0}).decode(s)}for(let e=d+46+i;e+4<=d+46+i+a;){let t=u.getUint16(e,!0),n=u.getUint16(e+2,!0);if(e+=4,e+n>d+46+i+a)throw Error(`ZIP 확장 정보 오류`);t===28789&&n>=5&&l[e]===1&&$(l,e+1)===Y(s)&&(c=new TextDecoder(`utf-8`,{fatal:!0}).decode(l.subarray(e+5,e+n))),e+=n}if(d+=46+i+a+o,c.endsWith(`/`)||c.endsWith(`\\`))continue;c=X(c);let p=c.toLowerCase();if(f.has(p))throw Error(`ZIP 중복 경로: `+c);f.add(p);let m=d-(46+i+a+o),h={name:c,flags:e,method:r,crc:u.getUint32(m+16,!0),packed:u.getUint32(m+20,!0),size:u.getUint32(m+24,!0),offset:u.getUint32(m+42,!0),time:u.getUint16(m+12,!0)};if(h.size>734003200||h.offset+h.packed>t.size)throw Error(`ZIP 항목 크기 오류`);n.entries.push(h)}return n}async read(e,t=``){let n=await Z(this.blob,e.offset,e.offset+30);if(n.length!==30||$(n)!==67324752)throw Error(`ZIP 로컬 헤더 오류`);let r=e.offset+30+Q(n).getUint16(26,!0)+Q(n).getUint16(28,!0);if(r+e.packed>this.blob.size)throw Error(`잘린 ZIP 본문`);let i=await Z(this.blob,r,r+e.packed);if(e.flags&1){if(!t)throw Error(`한국어화 패치 비밀번호를 입력하세요.`);i=ue(i,t,e.flags&8?e.time>>>8:e.crc>>>24).slice()}if(e.method===8)i=V(i,{out:new Uint8Array(e.size)});else if(e.method!==0)throw Error(`지원하지 않는 ZIP 압축 방식: `+e.method);if(i.length!==e.size||Y(i)!==e.crc)throw Error(`ZIP CRC 오류: 비밀번호 또는 파일을 확인하세요.`);return i}async storedBlob(e){if(e.method!==0||e.flags&1||e.packed!==e.size)throw Error(`자동 글꼴 적용에는 무압축 웹용 묶음이 필요합니다.`);let t=await Z(this.blob,e.offset,e.offset+30);if(t.length!==30||$(t)!==67324752||Q(t).getUint16(8,!0)!==0||Q(t).getUint16(6,!0)&1)throw Error(`ZIP 로컬 헤더 오류`);let n=e.offset+30+Q(t).getUint16(26,!0)+Q(t).getUint16(28,!0);if(n+e.size>this.blob.size)throw Error(`잘린 ZIP 본문`);return this.blob.slice(n,n+e.size)}async readTo(e,t,n=``){let r=await Z(this.blob,e.offset,e.offset+30);if(r.length!==30||$(r)!==67324752)throw Error(`ZIP 로컬 헤더 오류`);let i=e.offset+30+Q(r).getUint16(26,!0)+Q(r).getUint16(28,!0),a=e.packed;if(i+a>this.blob.size)throw Error(`잘린 ZIP 본문`);let o;if(e.flags&1){if(!n)throw Error(`한국어화 패치 비밀번호를 입력하세요.`);if(a<12)throw Error(`잘린 암호 ZIP`);if(o=new le(n),o.decode(await Z(this.blob,i,i+12))[11]!==((e.flags&8?e.time>>>8:e.crc>>>24)&255))throw Error(`패치 비밀번호가 맞지 않습니다.`);i+=12,a-=12}let s=0xffffffff,c=0,l=[],u=t=>{if(c+=t.length,c>e.size)throw Error(`ZIP 압축 해제 크기 오류`);s=J(s,t),l.push(t)};if(e.method!==0&&e.method!==8)throw Error(`지원하지 않는 ZIP 압축 방식`);let d=e.method===8?new B(u):void 0;for(;a;){let e=Math.min(1048576,a),n=await Z(this.blob,i,i+e);i+=e,a-=e,o&&(n=o.decode(n)),d?d.push(n,a===0):u(n);for(let e of l)await t(e);l.length=0}if(c!==e.size||(s^0xffffffff)>>>0!==e.crc)throw Error(`ZIP CRC 오류: 비밀번호 또는 파일을 확인하세요.`)}},le=class{k0=305419896;k1=591751049;k2=878082192;constructor(e){for(let t of K.encode(e))this.update(t)}update(e){this.k0=(q[(this.k0^e)&255]^this.k0>>>8)>>>0,this.k1=Math.imul(this.k1+(this.k0&255)>>>0,0x8088405)+1>>>0,this.k2=(q[(this.k2^this.k1>>>24)&255]^this.k2>>>8)>>>0}decode(e){for(let t=0;t<e.length;t++){let n=(this.k2|2)&65535,r=e[t]^Math.imul(n,n^1)>>>8&255;e[t]=r,this.update(r)}return e}};function ue(e,t,n){if(e.length<12)throw Error(`잘린 암호 ZIP`);if(e=new le(t).decode(e),e[11]!==(n&255))throw Error(`패치 비밀번호가 맞지 않습니다.`);return e.subarray(12)}var de=class{write;offset=0;central=[];names=/* @__PURE__ */ new Set;constructor(e){this.write=e}async emit(e){await this.write(e),this.offset+=e.length}async add(e,t,n){if(e=X(e),this.names.has(e.toLowerCase()))throw Error(`출력 중복 경로`);this.names.add(e.toLowerCase());let r=0xffffffff;for(let e=0;e<t.size;e+=1048576)r=J(r,await Z(t,e,e+1048576));if(r=(r^0xffffffff)>>>0,n!==void 0&&r!==n)throw Error(`ZIP CRC 오류: `+e);let i=K.encode(e),a=this.offset,o=new Uint8Array(30+i.length),s=Q(o);s.setUint32(0,67324752,!0),s.setUint16(4,20,!0),s.setUint16(6,2048,!0),s.setUint16(12,23585,!0),s.setUint32(14,r,!0),s.setUint32(18,t.size,!0),s.setUint32(22,t.size,!0),s.setUint16(26,i.length,!0),o.set(i,30),await this.emit(o);for(let e=0;e<t.size;e+=1048576)await this.emit(await Z(t,e,e+1048576));let c=new Uint8Array(46+i.length),l=Q(c);l.setUint32(0,33639248,!0),l.setUint16(4,20,!0),l.setUint16(6,20,!0),l.setUint16(8,2048,!0),l.setUint16(14,23585,!0),l.setUint32(16,r,!0),l.setUint32(20,t.size,!0),l.setUint32(24,t.size,!0),l.setUint16(28,i.length,!0),l.setUint32(42,a,!0),c.set(i,46),this.central.push(c)}async close(){let e=this.offset;for(let e of this.central)await this.emit(e);let t=/* @__PURE__ */ new Uint8Array(22),n=Q(t);n.setUint32(0,0x6054b50,!0),n.setUint16(8,this.central.length,!0),n.setUint16(10,this.central.length,!0),n.setUint32(12,this.offset-e,!0),n.setUint32(16,e,!0),await this.emit(t)}};async function fe(e,t){if(new TextDecoder(`latin1`).decode(await Z(e,0,8))!==`RGSSAD\0`)throw Error(`RGSSAD v1 헤더 오류`);let n=0xdeadcafe,r=8,i=()=>{n=Math.imul(n,7)+3>>>0},a=async()=>{if(r+4>e.size)throw Error(`잘린 RGSSAD`);let t=$(await Z(e,r,r+4));return r+=4,t};for(;r<e.size;){let o=(await a()^n)>>>0;if(i(),o>65535||r+o>e.size)throw Error(`RGSSAD 경로 길이 오류`);let s=await Z(e,r,r+o);r+=o;for(let e=0;e<s.length;e++)s[e]^=n&255,i();let c;try{c=new TextDecoder(`utf-8`,{fatal:!0}).decode(s)}catch{c=new TextDecoder(`shift_jis`).decode(s)}c=X(c);let l=(await a()^n)>>>0;if(i(),r+l>e.size)throw Error(`잘린 RGSSAD 본문`);if(c===t){let t=await Z(e,r,r+l),i=n;for(let e=0;e<l;e+=4){for(let n=0;n<4&&e+n<l;n++)t[e+n]^=i>>>8*n&255;i=Math.imul(i,7)+3>>>0}return t}r+=l}throw Error(`RGSSAD에 필요한 파일 없음: `+t)}function pe(e){let t=0,n=[],r=[],i=n=>{if(n<0||t+n>e.length)throw Error(`잘린 Marshal`);let r=e.slice(t,t+n);return t+=n,r},a=()=>{let e=i(1)[0],t=e>127?e-256:e;if(!t)return 0;if(t>4)return t-5;if(t<-4)return t+5;let n=0,r=i(Math.abs(t));for(let e=0;e<r.length;e++)n+=r[e]*2**(8*e);return t>0?n:n-2**(8*r.length)},o=()=>{let e=String.fromCharCode(i(1)[0]);if(e===`i`)return a();if(e===`0`)return null;if(e===`T`)return!0;if(e===`F`)return!1;if(e===`@`){let e=a();if(e<0||e>=n.length)throw Error(`Marshal 참조 오류`);return n[e]}if(e===`;`){let e=a();if(e<0||e>=r.length)throw Error(`Marshal 심볼 오류`);return r[e]}if(e===`:`){let e=i(a());return r.push(e),e}if(e===`I`){let e=o(),t=a();for(let e=0;e<t;e++)o(),o();return e}if(e===`"`){let e=i(a());return n.push(e),e}if(e===`[`){let e=[];n.push(e);let t=a();if(t<0||t>1e6)throw Error(`Marshal 배열 크기 오류`);for(let n=0;n<t;n++)e.push(o());return e}throw Error(`지원하지 않는 Marshal 태그: `+e)};if(i(2).join(`,`)!==`4,8`)throw Error(`Marshal 4.8 필요`);let s=o();if(t!==e.length)throw Error(`Marshal 뒤에 불필요한 데이터`);return s}function me(e){let t=[4,8],n=e=>{if(!e)t.push(0);else if(e>0&&e<123)t.push(e+5);else if(e<0&&e>-124)t.push(e-5&255);else{for(let n=1;n<=4;n++)if(e>=0&&e<2**(8*n)||e<0&&e>=-(2**(8*n))){t.push(e>=0?n:256-n);for(let r=0;r<n;r++)t.push(e>>>8*r&255);return}throw Error(`Marshal 정수 범위 오류`)}},r=e=>{if(typeof e==`number`)t.push(105),n(e);else if(e instanceof Uint8Array){t.push(34),n(e.length);for(let n of e)t.push(n)}else if(Array.isArray(e)){t.push(91),n(e.length);for(let t of e)r(t)}else throw Error(`지원하지 않는 Marshal 출력`)};return r(e),new Uint8Array(t)}var he=`﻿# encoding: UTF-8\r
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
    alias_method :web_original_load, :load\r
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
      code = "def __wp_split_#{name}_#{k}(#{args})\\n" +
        (pre.empty? ? '' : pre.join(' = ') + ' = nil') + "\\n" + case_expr + "\\n" + text +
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
      @counts = {} if PROFILE\r
    else\r
      @frames += 1\r
    end\r
    @last = time\r
    @scene = scene\r
    @scene_key = scene_key\r
    elapsed = time - @start\r
    if elapsed >= 2000.0\r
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
          bitmap.font.size = height >= 32 ? 36 : height >= 24 ? 32 : 28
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
        if run && run[:source] == source && run[:y] == y && run[:width] == width && run[:row] == rect.y &&
           (x == run[:left]-width || x == run[:right])
          if x < run[:left]
            run[:text] = digit + run[:text]; run[:left] = x
          else
            run[:text] += digit; run[:right] += width
          end
        else
          run = {source:source,y:y,width:width,row:rect.y,left:x,right:x+width,text:digit}
        end
        previous = font.dup
        begin
          @web_drawing_digits = true
          clear_rect(run[:left],y,run[:right]-run[:left],rect.height)
          self.font = Font.new('Noto Sans KR',width == 16 ? 22 : rect.y == 160 ? 12 : 20)
          font.bold = false; font.italic = false; font.shadow = false
          font.outline = false if font.respond_to?(:outline=)
          font.color = Color.new(5,5,5,255)
          # 각 칸에 가운데 정렬한 글자를 놓는 대신 전체 폭의 오른쪽에 붙인다.
          draw_text(run[:left],y+(width == 16 ? -4 : 0),run[:right]-run[:left],width == 16 ? 24 : rect.height,run[:text],2)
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
  REVISION = 18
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
  def self.draw(target,class_id,x,y,width=WIDTH,height=HEIGHT)\r
    index=slot(class_id)\r
    return false unless index\r
    image=WebCardArt.image\r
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
`,Fe=`# encoding: UTF-8\r
# 글꼴 크기와 원래 셀 기준 좌표는 유지한다. 투명 여백을 가진 별도 문자표에\r
# 셀 밖 잉크까지 보관하고 복사할 때 여백을 함께 합성한다.\r
module WebTextBounds\r
  FIGHT_LABEL_SIZE = 28\r
  FIGHT_LABEL_Y = -2\r
  PAD = 4\r
  def self.with_scope(value)\r
    previous = @scope\r
    @scope = value\r
    yield\r
  ensure\r
    @scope = previous\r
  end\r
  def self.with_menu(&block)\r
    with_scope(:menu, &block)\r
  end\r
  def self.with_glyph(&block)\r
    with_scope(:glyph, &block)\r
  end\r
  def self.scope\r
    @scope\r
  end\r
\r
  def self.expanded(bitmap)\r
    return bitmap.instance_variable_get(:@web_text_expanded) if bitmap.instance_variable_get(:@web_text_expanded)\r
    padded=Bitmap.new(bitmap.width+PAD*2,bitmap.height+PAD*2)\r
    padded.blt(PAD,PAD,bitmap,Rect.new(0,0,bitmap.width,bitmap.height))\r
    padded.instance_variable_set(:@web_text_surface,true)\r
    bitmap.instance_variable_set(:@web_text_expanded,padded)\r
    padded\r
  end\r
\r
  def self.make_atlas(original,bitmap,name)\r
    cells=WebImageText::MAPS[name]\r
    return unless cells\r
    columns=(original.width+15)/16\r
    atlas=Bitmap.new(columns*24,((original.height+15)/16)*24)\r
    atlas.instance_variable_set(:@web_text_surface,true)\r
    atlas.font=Font.new('Noto Sans KR',22)\r
    atlas.font.bold=false;atlas.font.italic=false;atlas.font.shadow=false\r
    atlas.font.outline=false if atlas.font.respond_to?(:outline=)\r
    regions={}\r
    cells.each do |position,label|\r
      x,y=position.map { |v| v*16 }\r
      next if x+16>original.width || y+16>original.height\r
      colors={}\r
      16.times do |dy|\r
        16.times do |dx|\r
          pixel=original.get_pixel(x+dx,y+dy)\r
          next if pixel.alpha<128\r
          color=[pixel.red.to_i,pixel.green.to_i,pixel.blue.to_i,pixel.alpha.to_i]\r
          colors[color]=(colors[color] || 0)+1\r
        end\r
      end\r
      next if colors.empty?\r
      palette=colors.sort_by { |color,count| -count }.map { |pair| pair[0] }\r
      fill=palette[0];background=nil\r
      if name=='数字英語' && position[0]<10 && position[1].between?(2,7)\r
        row=position[1]\r
        fill=row<=3 ? [255,255,255,255] : row<=5 ? [112,224,144,255] : [144,64,240,255]\r
        background=[144,64,240,255] if row==3\r
      end\r
      ax,ay=position.map { |v| v*24 }\r
      atlas.fill_rect(ax+PAD,ay+PAD,16,16,Color.new(*background)) if background\r
      if palette.size>1 && !background\r
        atlas.font.color=Color.new(*palette.find { |color| color!=fill })\r
        [[-1,0],[1,0],[0,-1],[0,1]].each do |dx,dy|\r
          atlas.draw_text(ax+PAD+dx,ay+PAD-4+dy,16,24,label,1)\r
        end\r
      end\r
      atlas.font.color=Color.new(*fill)\r
      atlas.draw_text(ax+PAD,ay+PAD-4,16,24,label,1)\r
      regions[[x,y]]=Rect.new(ax,ay,24,24)\r
    end\r
    bitmap.instance_variable_set(:@web_glyph_atlas,atlas)\r
    bitmap.instance_variable_set(:@web_glyph_regions,regions)\r
  end\r
\r
  def self.menu_regions(bitmap)\r
    WebImageText::MENU_REGIONS.map do |x,y,w,h,label|\r
      top=h;bottom=-1\r
      h.times do |dy|\r
        w.times do |dx|\r
          next unless bitmap.get_pixel(x+dx,y+dy).alpha>0\r
          top=[top,dy].min;bottom=[bottom,dy].max\r
        end\r
      end\r
      [x,y,w,h,top,bottom]\r
    end\r
  end\r
\r
  def self.blit_menu(target,x,y,source,rect,opacity)\r
    regions=source.instance_variable_get(:@web_menu_regions)\r
    return false unless regions\r
    pieces=[]\r
    regions.each do |sx,sy,w,h,top,bottom|\r
      left=[rect.x,sx].max;right=[rect.x+rect.width,sx+w].min\r
      up=[rect.y,sy].max;down=[rect.y+rect.height,sy+h].min\r
      next unless right>left && down>up\r
      pieces << [left,up,right-left,down-up,sy+top,sy+bottom]\r
    end\r
    return false unless pieces.inject(0) { |sum,p| sum+p[2]*p[3] }==rect.width*rect.height\r
    # 게임이 칸보다 짧게 잘라 가도(예: 필살기 24px 칸을 20px만 복사) 그 칸 글자의 잉크 전체를 포함한다.\r
    pieces.map! do |left,up,w,h,ink_top,ink_bottom|\r
      next [left,up,w,h,ink_top,ink_bottom] if ink_bottom<ink_top\r
      top=[up,ink_top].min;bottom=[up+h-1,ink_bottom].max\r
      [left,top,w,bottom-top+1,ink_top,ink_bottom]\r
    end\r
    # 행마다 따로 옮기면 줄 간격이 달라진다. 모든 행을 같은 양만큼 옮겨 간격을 보존한다.\r
    lows=[];highs=[]\r
    pieces.each do |left,up,w,h,ink_top,ink_bottom|\r
      dy=y+up-rect.y\r
      highs << dy+[ink_top-up,0].max\r
      lows << dy+[ink_bottom-up,h-1].min\r
    end\r
    shift=0\r
    shift=-(lows.max-target.height+1) if lows.max>=target.height\r
    shift=-highs.min if highs.min+shift<0\r
    pieces.each do |left,up,w,h,ink_top,ink_bottom|\r
      yield x+left-rect.x,y+up-rect.y+shift,source,Rect.new(left,up,w,h),opacity\r
    end\r
    true\r
  end\r
\r
  module ImageRedraw\r
    def redraw(original, name)\r
      result=WebTextBounds.with_scope(name == 'メニュー文字関係' ? :menu : :glyph) { super }\r
      if result!=original\r
        if name=='メニュー文字関係'\r
          result.instance_variable_set(:@web_menu_regions,WebTextBounds.menu_regions(result))\r
        else\r
          WebTextBounds.with_glyph { WebTextBounds.make_atlas(original,result,name) }\r
        end\r
      end\r
      result\r
    end\r
  end\r
\r
  # 문자 조합의 라벨/숫자 판정이 끝난 뒤 원래 blt의 픽셀 복사만 확장한다.\r
  module ExpandedBlit\r
    def blt(x,y,source,rect,opacity=255)\r
      atlas=source.instance_variable_get(:@web_glyph_atlas)\r
      regions=source.instance_variable_get(:@web_glyph_regions)\r
      region=regions[[rect.x,rect.y]] if regions && rect.width==16 && rect.height==16\r
      if region\r
        overlay=WebTextBounds.expanded(self) if equal?($tec_mozi)\r
        overlay ||= instance_variable_get(:@web_text_expanded)\r
        overlay.blt(x,y,atlas,region,opacity) if overlay\r
        return super(x-PAD,y-PAD,atlas,region,opacity)\r
      end\r
      padded=source.instance_variable_get(:@web_text_expanded)\r
      if padded\r
        extended=Rect.new(rect.x,rect.y,rect.width+PAD*2,rect.height+PAD*2)\r
        overlay=instance_variable_get(:@web_text_expanded)\r
        overlay.blt(x,y,padded,extended,opacity) if overlay\r
        return super(x-PAD,y-PAD,padded,extended,opacity)\r
      end\r
      handled=WebTextBounds.blit_menu(self,x,y,source,rect,opacity) do |dx,dy,image,area,alpha|\r
        super(dx,dy,image,area,alpha)\r
      end\r
      return self if handled\r
      overlay=instance_variable_get(:@web_text_expanded)\r
      overlay.blt(x+PAD,y+PAD,source,rect,opacity) if overlay\r
      super\r
    end\r
  end\r
\r
  module Drawing\r
    def blt(x,y,source,rect,opacity=255)\r
      # 합성 문자열의 오른쪽 끝을 contents 안에 맞춘다. 카드 수량과 상점의\r
      # 무한 수량처럼 원래 계산 좌표가 내용 폭보다 조금 큰 경우를 함께 처리한다.\r
      if source.equal?($tec_mozi) && x>=0 && rect.width<=width && x+rect.width>width\r
        x=width-rect.width\r
      end\r
      super(x,y,source,rect,opacity)\r
    end\r
    def draw_text(*args)\r
      overlay=instance_variable_get(:@web_text_expanded)\r
      overlay=WebTextBounds.expanded(self) if !overlay && equal?($tec_mozi) && @web_recoloring\r
      if overlay\r
        shifted=args.dup\r
        if shifted[0].is_a?(Rect)\r
          r=shifted[0];shifted[0]=Rect.new(r.x+PAD,r.y+PAD,r.width,r.height)\r
        else\r
          shifted[0]+=PAD;shifted[1]+=PAD\r
        end\r
        overlay.font=font.dup\r
        overlay.draw_text(*shifted)\r
      end\r
      super(*args)\r
    end\r
\r
    def clear\r
      overlay=instance_variable_get(:@web_text_expanded)\r
      overlay.dispose if overlay && !overlay.disposed?\r
      @web_text_expanded=nil\r
      super\r
    end\r
\r
    def clear_rect(*args)\r
      overlay=instance_variable_get(:@web_text_expanded)\r
      if overlay\r
        if args[0].is_a?(Rect)\r
          r=args[0];overlay.clear_rect(r.x+PAD,r.y+PAD,r.width,r.height)\r
        else\r
          x,y,w,h=*args;overlay.clear_rect(x+PAD,y+PAD,w,h)\r
        end\r
      end\r
      super\r
    end\r
\r
    def fill_rect(*args)\r
      overlay=instance_variable_get(:@web_text_expanded)\r
      if overlay\r
        if args[0].is_a?(Rect)\r
          r=args[0];overlay.fill_rect(r.x+PAD,r.y+PAD,r.width,r.height,args[1])\r
        else\r
          x,y,w,h,color=*args;overlay.fill_rect(x+PAD,y+PAD,w,h,color)\r
        end\r
      end\r
      super\r
    end\r
\r
    def set_pixel(x,y,color)\r
      overlay=instance_variable_get(:@web_text_expanded)\r
      overlay.set_pixel(x+PAD,y+PAD,color) if overlay\r
      super\r
    end\r
\r
    def dispose\r
      [@web_text_expanded,@web_glyph_atlas].each { |bitmap| bitmap.dispose if bitmap && !bitmap.disposed? }\r
      @web_text_expanded=nil;@web_glyph_atlas=nil\r
      super\r
    end\r
\r
    def change_tone(*args)\r
      # 재착색도 원래 22px 글자와 투명 여백을 사용한다.\r
      if equal?($tec_mozi) && @web_text_tiles && !@web_text_unmapped\r
        WebTextBounds.with_glyph { super }\r
      else\r
        super\r
      end\r
    end\r
  end\r
end\r
class << WebImageText\r
  prepend WebTextBounds::ImageRedraw\r
end\r
Bitmap.prepend(WebTextBounds::Drawing)\r
WebKanjiText::Blit.prepend(WebTextBounds::ExpandedBlit)\r
\r
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS\r
  battle = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle <') }\r
  raise 'Text bounds battle script missing' unless battle\r
  old = '@btl_menu_fight.src_rect = Rect.new(66, 9, 64, 16)'\r
  raise 'Text bounds fight sprite layout changed' unless battle[3].scan(old).size == 1\r
  # 작은 '싸우다' 표시는 메뉴용 큰 글자를 자르거나 줄이지 않고, 테두리 빈칸(배경 띠)을 96x26으로 넓히고 그 가운데에 28 크기 글자로 따로 그린다. 띠 중심(x+66, y+29)은 원래와 같다.\r
  label = "@btl_menu_fight.bitmap = Bitmap.new(96, 30)\\n" \\\r
          "    @btl_menu_fight.bitmap.font = Font.new('Noto Sans KR', WebTextBounds::FIGHT_LABEL_SIZE)\\n" \\\r
          "    @btl_menu_fight.bitmap.font.shadow = false\\n" \\\r
          "    @btl_menu_fight.bitmap.font.color = Color.new(0,0,0,255)\\n" \\\r
          "    @btl_menu_fight.bitmap.draw_text(0, WebTextBounds::FIGHT_LABEL_Y, 96, 34, '싸우다', 1)"\r
  battle[3].sub!(old, label)\r
  oldy = '@btl_menu_fight.y = Mainystr+22'\r
  raise 'Text bounds fight sprite y changed' unless battle[3].scan(oldy).size == 1\r
  battle[3].sub!(oldy, '@btl_menu_fight.y = Mainystr+14')\r
  oldx = '@btl_menu_fight.x = Mainxstr+34'\r
  raise 'Text bounds fight sprite x changed' unless battle[3].scan(oldx).size == 1\r
  battle[3].sub!(oldx, '@btl_menu_fight.x = Mainxstr+18')\r
  {'@btl_menu_fight_back.bitmap = Cache.picture("メニューたたかう_背景")' => '@btl_menu_fight_back.bitmap = Bitmap.new(96, 26)',\r
   '@btl_menu_fight_back.bitmap.fill_rect(0,0,64,18,@btl_menu_fight_back_color)' => '@btl_menu_fight_back.bitmap.fill_rect(0,0,96,26,@btl_menu_fight_back_color)',\r
   '@btl_menu_fight_back.x = Mainxstr+34' => '@btl_menu_fight_back.x = Mainxstr+18',\r
   '@btl_menu_fight_back.y = Mainystr+20' => '@btl_menu_fight_back.y = Mainystr+16'}.each do |from,to|\r
    raise "Text bounds fight back changed: #{from}" unless battle[3].scan(from).size == 1\r
    battle[3].sub!(from, to)\r
  end\r
  # 같은 z에서는 y가 작은 쪽이 먼저 그려져 배경 띠(y+16)에 가려질 수 있다. 글자를 한 층 위에 둔다.\r
  oldz = '@btl_menu_fight.z = 253'\r
  raise 'Text bounds fight sprite z changed' unless battle[3].scan(oldz).size == 1\r
  battle[3].sub!(oldz, '@btl_menu_fight.z = 254')\r
  # 같은 메뉴 행을 필드는 -5, 전투는 -3에 붙였다. 필드도 안전한 공통 기준을 쓴다.\r
  field=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Field_Main') }\r
  old='@mainwin.contents.blt(16 ,-5,picture,rect)'\r
  raise 'Text bounds field layout changed' unless field && field[3].include?(old)\r
  field[3].sub!(old,'@mainwin.contents.blt(16 ,-3,picture,rect)')\r
  status=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Status <') }\r
  old='rect = Rect.new(0, 192, 112, 128)'\r
  placement='@status_window.contents.blt(Status_lbx-16,Status_lby+96,picture,rect)'\r
  raise 'Text bounds status layout changed' unless status && status[3].include?(old) && status[3].include?(placement)\r
  # 다섯 개 24px 라벨만 복사한다. 다음 필살기 행의 윗부분은 복사 대상이 아니다.\r
  status[3].sub!(old,'rect = Rect.new(0, 192, 112, 120)')\r
  status[3].sub!(placement,'@status_window.contents.blt(Status_lbx-16,Status_lby+92,picture,rect)')\r
  command=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Command <') }\r
  old='if $game_switches[73] == true #横に並べる'\r
  raise 'Text bounds command layout changed' unless command && command[3].include?(old)\r
  # 상점의 3열 창은 높이가 한 줄이므로 스위치와 무관하게 가로 배치해야 한다.\r
  command[3].sub!(old,'if @column_max > 1 || $game_switches[73] == true # 가로 명령 배치')\r
end\r
puts '[web-patch] Text bounds ready: glyph=22 menu=36 overflow=4 fight=full-row/2'\r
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
      # RGSS draw_text는 가로만 압축한다. 높이도 비례하도록 넘치는 줄만 크기를 줄인다.
      natural=bitmap.text_size(value).width
      if natural>available
        bitmap.font.size=[(SIZE*available.to_f/natural).floor,1].max
        bitmap.font.size-=1 while bitmap.font.size>1 && bitmap.text_size(value).width>available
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
    c.font.size=WebMessageLayout::SIZE+4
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
`,Re=`# encoding: UTF-8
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
        bitmap.font.size=[(SIZE*width.to_f/natural).floor,1].max
        bitmap.font.size-=1 while bitmap.font.size>1 && bitmap.text_size(value).width>width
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
`;let ze=`Fonts/NotoSansKR-Regular.ttf`,Be=`Fonts/OFL-NotoSansKR.txt`,Ve=[`UmePlus Gothic`,`Ume Gothic`,`Arial`,`ＭＳ ゴシック`,`MS Gothic`,`VL Gothic`,`Verdana`,`PixelMplus12`,`美咲ゴシック`,`Galmuri11 Regular`,`Galmuri11`,`Noto Sans KR Regular`];function He(e){return e===`basic`?`basic`:`high`}function Ue(e){return e===!0}function We(e){return Oe.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`).replace(`ENABLED = false`,`ENABLED = `+String(e))}function Ge(e){return{"Web/text_shadow.rb":We(e),"Web/data_cache.rb":Te.replace(/\r\n/g,`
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
`),"Web/message_layout.rb":Le.replace(/\r\n/g,`
`),"Web/battle_selection_layout.rb":Re.replace(/\r\n/g,`
`),"Web/title_return.rb":Se.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`),"Web/method_split.rb":Ce.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`)}}function Ke(e,t,n=!1){let r=Array.isArray(e.fontSub)?e.fontSub.filter(e=>typeof e==`string`).map(e=>e.split(`>`)[0]):[],i=t===`high`?2:1,a=Array.isArray(e.preloadScript)?e.preloadScript.filter(e=>typeof e==`string`):typeof e.preloadScript==`string`?[e.preloadScript]:[];return{...e,enableHires:t===`high`,framebufferScalingFactor:i,textureScalingFactor:i,atlasScalingFactor:i,fontSub:[.../* @__PURE__ */ new Set([...r,...Ve])].filter(e=>e&&e!==`Noto Sans KR`).map(e=>e+`>Noto Sans KR`),preloadScript:[...a.filter(e=>!Object.hasOwn(Ge(n),e)),...Object.keys(Ge(n))],webDisplayProfile:`noto-h2-v3`,webTextQuality:t,webTextShadow:n}}async function qe(e){let t=async t=>{let n=await fetch(e+t);if(!n.ok)throw Error(`글꼴 파일 읽기 실패: `+t);return n.blob()},[n,r,i,a]=await Promise.all([t(`fonts/NotoSansKR-Regular.ttf`),t(`licenses/OFL-NotoSansKR.txt`),t(`fonts/NotoSerifJP-Bold-cards.otf`),t(`licenses/OFL-NotoSerifJP.txt`)]);return{font:n,license:r,kanji:i,kanjiLicense:a}}let Je=`Hires/Graphics/Pictures/カード関係.png`,Ye=[[1,1],[15,1],[15,4.2],[6.6,11.8],[13.3,11.8],[13.6,10.2],[15,9.2],[15,15],[1,15],[1,11.8],[9.4,4.2],[2.7,4.2],[2.4,5.8],[1,6.8]];function Xe(){return[{color:`#000000`,points:Ye.map(([e,t])=>[e,t])}]}let Ze=[...`火亀神界魔惑悟超造北術怒無闘龍気助防仙力封命攻食`];function Qe(e){return e===6?null:Ze[e<6?e:e-1]??null}let $e={x:2,y:64,w:60,h:32,sheetW:128,sheetH:68};function et(e){return!Number.isInteger(e)||e<1||e>25||e===7?null:e<=6?e-1:e-2}function tt(e){let t=/* @__PURE__ */ new Map,n=e=>(e&255)+(e>>8&255)+(e>>16&255);for(let r of e)r>>>24==255&&n(r)>450&&t.set(r,(t.get(r)??0)+1);let r=[...t].sort((e,t)=>t[1]-e[1])[0]?.[0]??0;for(let t=0;t<e.length;t++)e[t]>>>24==255&&n(e[t])<300&&(e[t]=r);return e}let nt=[[0,96],[448,96],[512,96],[640,96],[768,96],[512,272],[640,272],[768,272]];function rt(e,t){let n=e.slice();for(let[r,i]of[[4,4],[32,64]])for(let a=i;a<i+28;a++){let i=[];for(let n=r;n<r+28;n++)e[(96+a)*t+n]===0xff000000&&i.push(n);if(!(i.length<2))for(let[r,o]of nt)for(let s=i[0];s<=i.at(-1);s++)n[(o+a)*t+r+s]=e[(o+a)*t+r+63-s]}return n}function it(e){if(!Number.isInteger(e)||e<0||e>7)throw Error(`카드 값 범위 오류`);return e===7?`Z`:String(e+1)}function at(e,t){let n=0,r=t?0:32,i=32,a=32;return e===3&&t&&(r=272),e===4&&t&&(r=304),e===5&&(r=t?336:368),e===6&&(n=254,r=t?400:420,i=24,a=20),e>=7&&(n=e===7?446:670,r=t?400:424,i=28,a=24),Array.from({length:8},(e,t)=>({x:n+i*t,y:r,w:i,h:a,value:it(t)}))}function ot(e,t,n){let r=new Uint32Array(t*n*4),i=(r,i)=>e[Math.max(0,Math.min(n-1,i))*t+Math.max(0,Math.min(t-1,r))];for(let e=0;e<n;e++)for(let n=0;n<t;n++){let a=i(n,e-1),o=i(n-1,e),s=i(n,e),c=i(n+1,e),l=i(n,e+1),u=e*2*t*2+n*2;r[u]=o===a&&o!==l&&a!==c?o:s,r[u+1]=a===c&&a!==o&&c!==l?c:s,r[u+t*2]=o===l&&o!==a&&l!==c?o:s,r[u+t*2+1]=l===c&&o!==l&&a!==c?c:s}return r}let st=[[[0,0]],[[0,-9],[0,9]],[[0,-10],[-10,7],[10,7]],[[-9,-9],[9,-9],[-9,9],[9,9]],[[0,-13],[-13,0],[0,0],[13,0],[0,13]],[[0,-14],[-13,-4],[13,-4],[0,0],[-8,11],[8,11]],[[0,-14],[-12,-7],[12,-7],[0,0],[-12,7],[12,7],[0,14]]];async function ct(e,t,n){let r=new FontFace(`WebCard`,await t.arrayBuffer());await r.load();let i=globalThis.fonts??globalThis.document?.fonts;i?.add(r);let a=await createImageBitmap(e),o=a.height*2,s=new OffscreenCanvas(a.width*2,o),c=s.getContext(`2d`);c.imageSmoothingEnabled=!1,c.drawImage(a,0,0,s.width,o);let l=new OffscreenCanvas(a.width,a.height),u=l.getContext(`2d`);u.drawImage(a,0,0);let d=u.getImageData(0,0,a.width,a.height),f=rt(new Uint32Array(d.data.buffer),a.width);u.putImageData(new ImageData(new Uint8ClampedArray(f.buffer),a.width,a.height),0,0),c.clearRect(0,0,s.width,s.height),c.drawImage(l,0,0,s.width,o);let p=null;n&&(p=new FontFace(`WebKanjiSerif`,await n.arrayBuffer()),await p.load(),i?.add(p));let m=new OffscreenCanvas(32,32).getContext(`2d`);for(let e=0;e<25;e++){let t=Qe(e);if(!t)continue;m.clearRect(0,0,32,32),m.drawImage(a,e*32,64,32,32,0,0,32,32);let n=m.getImageData(0,0,32,32),r=ot(new Uint32Array(n.data.buffer),32,32);if(p&&tt(r),c.putImageData(new ImageData(new Uint8ClampedArray(r.buffer),64,64),e*64,128),p){c.save(),c.font=`48px WebKanjiSerif`,c.textAlign=`center`,c.textBaseline=`alphabetic`,c.fillStyle=`#000000`;let n=c.measureText(t),r=n.actualBoundingBoxLeft+n.actualBoundingBoxRight,i=n.actualBoundingBoxAscent+n.actualBoundingBoxDescent,o=Math.min(50/r,50/i);c.translate(e*64+32,160),c.scale(o,o),c.fillText(t,(n.actualBoundingBoxLeft-n.actualBoundingBoxRight)/2,(n.actualBoundingBoxAscent-n.actualBoundingBoxDescent)/2),c.restore(),a.height>=272&&(c.clearRect(e*64,480,64,64),c.save(),c.font=`48px WebKanjiSerif`,c.textAlign=`center`,c.textBaseline=`alphabetic`,c.fillStyle=`#ff7830`,c.translate(e*64+32,512),c.scale(o,o),c.fillText(t,(n.actualBoundingBoxLeft-n.actualBoundingBoxRight)/2,(n.actualBoundingBoxAscent-n.actualBoundingBoxDescent)/2),c.restore())}}let h=(e,t,n,r)=>{c.beginPath(),c.arc(e,t,n,0,Math.PI*2),c.fillStyle=r,c.fill()},g=(e,t,n,r)=>{let i=c.createLinearGradient(0,e,0,e+t);return i.addColorStop(0,n),i.addColorStop(1,r),i},_=(e,t,n,r,i,a,o,s=!1)=>{c.save(),c.font=`bold 40px WebCard`,c.textAlign=`center`,c.textBaseline=`alphabetic`;let l=c.measureText(e),u=l.actualBoundingBoxLeft+l.actualBoundingBoxRight,d=l.actualBoundingBoxAscent+l.actualBoundingBoxDescent,f=Math.min(r/u,i/d);c.translate(t,n),c.scale(f,f);let p=(l.actualBoundingBoxLeft-l.actualBoundingBoxRight)/2,m=(l.actualBoundingBoxAscent-l.actualBoundingBoxDescent)/2;if(s){let t=c.getTransform();c.lineWidth=3.6/Math.max(Math.hypot(t.a,t.b),Math.hypot(t.c,t.d)),c.lineJoin=`round`,c.strokeStyle=`#172033`,c.strokeText(e,p,m)}c.fillStyle=g(-d/2,d,a,o),c.fillText(e,p,m),c.restore()},v=(e,t,n)=>{let r=n/16,i=e-n/2,a=t-n/2;c.beginPath();for(let{points:e}of Xe())e.forEach(([e,t],n)=>n?c.lineTo(i+e*r,a+t*r):c.moveTo(i+e*r,a+t*r));c.fillStyle=`#000000`,c.fill()},y=/* @__PURE__ */ new Set;for(let e=1;e<=8;e++)for(let t of[!0,!1])for(let[n,r]of at(e,t).entries()){let e=`${r.x},${r.y}`;if(y.has(e))continue;y.add(e),c.save(),c.translate(r.x*2,r.y*2),c.scale(r.w*2/64,r.h*2/64),c.beginPath(),c.rect(0,0,64,64),c.clip(),c.clearRect(0,0,64,64);let i=t?23:41;if(h(i,32,23,`#10243b`),h(i,31,22,t?`#e0ae25`:`#805126`),h(i,31,21,g(10,42,`#fff17e`,`#ff791e`)),c.strokeStyle=t?`#b74516`:`#794119`,c.lineWidth=1.5,c.beginPath(),c.arc(i,31,19,0,Math.PI*2),c.stroke(),t){if(c.strokeStyle=`#fff5cd`,c.lineWidth=1.8,c.beginPath(),c.arc(i,31,17,Math.PI*1.12,Math.PI*1.48),c.stroke(),n===7)v(i,31,26);else for(let[e,t]of st[n]){let r=(n===0?14:n<3?8:n===3?7.5:6)*.74;c.beginPath();for(let n=0;n<10;n++){let a=(n*36-90)*Math.PI/180,o=r*(n%2?.48:1),s=i+e*.74+Math.cos(a)*o,l=31+t*.74+Math.sin(a)*o;n?c.lineTo(s,l):c.moveTo(s,l)}c.closePath(),c.fillStyle=`#a91913`,c.fill()}}else c.strokeStyle=`#fff5cd`,c.lineWidth=1.8,c.beginPath(),c.arc(i,31,17,Math.PI*1.12,Math.PI*1.48),c.stroke(),n===7?v(i,31,26):_(`一二三四五六七`[n],i,31,26,25,`#000000`,`#000000`);n===7?v(t?55:9,34,13):_(r.value,t?55:9,34,13,21,`#fff5cd`,`#e0ae25`,!0),c.restore()}let b=new OffscreenCanvas(s.width,o+$e.sheetH),x=c.getImageData(0,0,s.width,o);c=b.getContext(`2d`),c.putImageData(x,0,0);for(let e=1;e<=25;e++){let t=et(e);if(t===null)continue;let n=Ze[t];c.save(),c.translate(t*$e.sheetW,o);let r=(e,t,n,r,i)=>{c.beginPath(),c.moveTo(e+i,t),c.arcTo(e+n,t,e+n,t+r,i),c.arcTo(e+n,t+r,e,t+r,i),c.arcTo(e,t+r,e,t,i),c.arcTo(e,t,e+n,t,i),c.closePath()};r(3,9,122,46,10),c.fillStyle=`#3a2620`,c.fill();let i=c.createLinearGradient(0,10,0,53);i.addColorStop(0,`#ffa286`),i.addColorStop(1,`#f0745a`),r(4.5,10.5,119,43,9),c.fillStyle=i,c.fill(),r(9,15,110,34,5),c.fillStyle=`#ffc6aa`,c.fill(),r(11,17,106,30,4),c.fillStyle=`#fde6c8`,c.fill(),r(34,3,60,57,2.5),c.fillStyle=`#3a2620`,c.fill(),r(35.5,4.5,57,54,1.5),c.fillStyle=`#fde3bd`,c.fill(),c.font=p?`48px WebKanjiSerif`:`48px serif`,c.textAlign=`center`,c.textBaseline=`alphabetic`;let a=c.measureText(n),s=a.actualBoundingBoxLeft+a.actualBoundingBoxRight,l=a.actualBoundingBoxAscent+a.actualBoundingBoxDescent,u=Math.min(51/s,50/l);c.translate(64,31.5),c.scale(u,u),c.fillStyle=`#1a0e08`,c.fillText(n,(a.actualBoundingBoxLeft-a.actualBoundingBoxRight)/2,(a.actualBoundingBoxAscent-a.actualBoundingBoxDescent)/2),c.restore()}return a.close(),i?.delete(r),p&&i?.delete(p),b.convertToBlob({type:`image/png`})}async function lt(e,t,n){let r=await fe(e,`Graphics/Pictures/カード関係.png`);return ct(new Blob([r]),t,n)}async function ut(e,t,n){let r=e.entries.find(e=>e.name===`Game.rgss2a`);if(!r)throw Error(`카드 원본 archive 없음`);return lt(await e.storedBlob(r),t,n)}let dt=e=>se(e.replace(/^\uFEFF/,``).replace(/\r\n/g,`
`));function ft(e){let t=pe(e);if(!Array.isArray(t)||t.length!==174||G(t[172][1])!==`Main`)throw Error(`한국어판 Ver1.072 스크립트 구성이 아닙니다.`);let n=[[146,`EasyConv`,he],[147,`Ini_File`,ge],[150,`Hn_Rg_Bitmap`,_e],[169,`HnDebugWindow`,ve]];for(let[e,r,i]of n){if(G(t[e][1])!==r)throw Error(`예상하지 못한 스크립트: `+e);t[e]=[t[e][0],se(`Web_`+r),H(dt(i))]}return t.splice(172,0,[5722113,se(`Web_Font`),H(dt(ye))]),me(t)}function pt(e){let t=new TextDecoder(`euc-kr`).decode(e),n=!1,r=!1;if(t=t.split(/\r?\n/).map(e=>{let t=e.split(`=`)[0].trim().toLowerCase();return t===`scripts`?(n=!0,`Scripts=Data/ScriptsWeb.rvdata`):t===`title`?(r=!0,`Title=DBZRPG-KO-Web-v1`):e}).join(`
`),!n||!r)throw Error(`Game.ini에 Scripts/Title이 없습니다.`);return se(t+`
`)}let mt=Ke({preloadScript:[`Web/encoding.rb`,`Web/legacy_numeric.rb`],rgssVersion:2,syntaxTransform:2,defScreenW:640,defScreenH:480,windowTitle:`DBZRPG-KO-Web-v1`,fontKerning:!1},`high`);async function ht(e){let t=await ce.open(e),n=new Set(t.entries.map(e=>e.name));for(let e of[`Game.ini`,`Game.rgss2a`,`mkxp.json`,`Data/ScriptsWeb.rvdata`])if(!n.has(e))throw Error(`웹용 묶음에 파일이 없습니다: `+e);for(let e of t.entries)if(/\.(exe|dll)$/i.test(e.name))throw Error(`실행 파일이 포함된 묶음은 가져올 수 없습니다.`);return t}async function gt(e,t,n,r,i,a,o,s=`high`,c=!1){let l=await ce.open(e),u=await ce.open(t),d=e=>{let t=u.entries.filter(t=>t.name===e||t.name.endsWith(`/`+e));if(t.length!==1)throw Error(`패치 ZIP에서 파일을 하나만 찾을 수 있어야 합니다: `+e);return t[0]};i(`한국어 패치 확인 중`);let f=await u.read(d(`Game.ini`),n),p=o?await o(u,d(`Game.rgss2a`),n):new Blob([await u.read(d(`Game.rgss2a`),n)]);n=``;let m=ft(await fe(p,`Data/Scripts.rvdata`)),h=new de(r),g=0,_=l.entries.map(e=>({e,name:e.name.replace(/^DragonBallZ_RPG_Ver1\.072\//,``)})).filter(({name:e})=>/^(Audio|Graphics|Fonts|Data)\//.test(e)&&!/\.(exe|dll|ini|rb)$/i.test(e)&&e.toLowerCase()!==`data/scriptsweb.rvdata`);for(let{e,name:t}of _){X(t),i(`리소스 변환 ${++g}/${_.length} · ${t}`);let n=await l.read(e);await h.add(t,new Blob([n]))}let v={[Je]:await lt(p,a.font,a.kanji),"Game.rgss2a":p,"Game.ini":new Blob([pt(f)]),"Data/ScriptsWeb.rvdata":new Blob([m]),[ze]:a.font,[Be]:a.license,...Object.fromEntries(Object.entries(Ge(c)).map(([e,t])=>[e,new Blob([t])])),"Web/encoding.rb":new Blob([dt(be)]),"Web/legacy_numeric.rb":new Blob([dt(xe)]),"mkxp.json":new Blob([JSON.stringify(Ke(mt,s,c),null,2)])};for(let[e,t]of Object.entries(v))await h.add(e,t);await h.close(),i(`묶음 생성 완료`)}function _t(){return new Promise((e,t)=>{let n=indexedDB.open(`dbzrpg-web-v1`,1);n.onupgradeneeded=()=>n.result.createObjectStore(`files`),n.onsuccess=()=>e(n.result),n.onerror=()=>t(n.error)})}async function vt(e){let t=await _t();try{return await new Promise((n,r)=>{let i=t.transaction(`files`).objectStore(`files`).get(e);i.onsuccess=()=>n(i.result),i.onerror=()=>r(i.error)})}finally{t.close()}}async function yt(e,t){let n=await _t();try{await new Promise((r,i)=>{let a=n.transaction(`files`,`readwrite`);a.objectStore(`files`).put(t,e),a.oncomplete=()=>r(),a.onerror=()=>i(a.error),a.onabort=()=>i(a.error)})}finally{n.close()}}async function bt(e){let t=await _t();try{await new Promise((n,r)=>{let i=t.transaction(`files`,`readwrite`);i.objectStore(`files`).delete(e),i.oncomplete=()=>n(),i.onerror=()=>r(i.error)})}finally{t.close()}}async function xt(){try{return await navigator.storage.getDirectory()}catch{return null}}async function St(){return vt(`active`)}async function Ct(){let e=await St(),t=await xt(),n=/^game-[0-9a-f-]{36}\.mkxpz$/i;if(t)for await(let[r,i]of t.entries())i.kind===`file`&&(n.test(r)&&r!==e?.name||/^import-[0-9a-f-]{36}\.tmp$/i.test(r))&&await t.removeEntry(r);let r=await _t();try{await new Promise((t,n)=>{let i=r.transaction(`files`,`readwrite`),a=i.objectStore(`files`),o=a.openKeyCursor();o.onsuccess=()=>{let t=o.result;if(!t)return;let n=t.key;if(typeof n==`string`){let t=/^(game-[0-9a-f-]{36}\.mkxpz):(?:\d+|count)$/i.exec(n);t&&t[1]!==e?.name&&a.delete(n)}t.continue()},i.oncomplete=()=>t(),i.onerror=()=>n(i.error),i.onabort=()=>n(i.error)})}finally{r.close()}}async function wt(e){let t=await xt(),n=`game-`+crypto.randomUUID()+`.mkxpz`,r=0,i=0,a=!1,o=t?await(await t.getFileHandle(n,{create:!0})).createWritable():null,s={name:n,size:0,backend:t?`opfs`:`idb`,label:e};return{async write(e){if(a)throw Error(`저장이 끝났습니다.`);o?await o.write(e):await yt(n+`:`+i++,new Blob([e])),r+=e.length},async commit(){o&&await o.close(),a=!0,s.size=r,t||await yt(n+`:count`,i);let e=await St();return await yt(`active`,s),e&&await Tt(e).catch(()=>{}),s},async abort(){if(!a&&o&&await o.abort().catch(()=>{}),a=!0,t)await t.removeEntry(n).catch(()=>{});else{for(let e=0;e<i;e++)await bt(n+`:`+e);await bt(n+`:count`)}}}}async function Tt(e){let t=await xt();if(e.backend===`opfs`)t&&await t.removeEntry(e.name);else{let t=await vt(e.name+`:count`)??0;for(let n=0;n<t;n++)await bt(e.name+`:`+n);await bt(e.name+`:count`)}}async function Et(e){if(e.backend===`opfs`){let t=await xt();if(!t)throw Error(`게임 저장소에 접근할 수 없습니다.`);return(await t.getFileHandle(e.name)).getFile()}let t=await vt(e.name+`:count`)??0,n=[];for(let r=0;r<t;r++){let t=await vt(e.name+`:`+r);if(!t)throw Error(`저장된 게임 조각이 없습니다.`);n.push(t)}return new Blob(n)}async function Dt(e,t,n,r,i=!1){r(`글자 설정 확인 중…`);let a=await Et(e),o=await ht(a),s=o.entries.find(e=>e.name===`mkxp.json`);if(s.size>1048576)throw Error(`게임 설정 파일이 너무 큽니다.`);let c=JSON.parse(new TextDecoder().decode(await o.read(s)));if(!c||typeof c!=`object`||Array.isArray(c))throw Error(`게임 설정 형식 오류`);let l=Ke(c,t,i),u=Ge(i),d=new Set(o.entries.map(e=>e.name));if(c.webDisplayProfile===`noto-h2-v3`&&c.webTextQuality===t&&[`enableHires`,`framebufferScalingFactor`,`textureScalingFactor`,`atlasScalingFactor`,`fontSub`,`preloadScript`,`webTextShadow`].every(e=>JSON.stringify(c[e])===JSON.stringify(l[e]))&&d.has(`Hires/Graphics/Pictures/カード関係.png`)&&d.has(`Fonts/NotoSansKR-Regular.ttf`)&&d.has(`Fonts/OFL-NotoSansKR.txt`)&&Object.keys(u).every(e=>d.has(e))){let t=!0;for(let[e,n]of Object.entries(u)){let r=o.entries.find(t=>t.name===e);(r.size>=65536||new TextDecoder().decode(await o.read(r))!==n)&&(t=!1)}if(t)return e}let f;try{f=await navigator.storage.estimate()}catch{throw Error(`저장 공간을 확인할 수 없어 글자 설정 이전을 미뤘습니다.`)}let p=a.size+16777216;if(!Number.isFinite(f.quota)||!Number.isFinite(f.usage)||f.quota-f.usage<p)throw Error(`저장 공간이 부족하거나 확인되지 않아 글자 설정 이전을 미뤘습니다.`);let m=await n(),h=await wt(e.label);try{await Ot(o,l,m,h.write,r);let e=await h.commit();return r(`글자 설정 적용 100% · 세이브 유지`),e}catch(e){throw await h.abort(),e}}async function Ot(e,t,n,r,i){let a=new de(r);i(`카드 고해상도 시트 생성 중…`);let o=await ut(e,n.font,n.kanji),s=/* @__PURE__ */ new Set([`hires/graphics/pictures/カード関係.png`,`mkxp.json`,`fonts/notosanskr-regular.ttf`,`fonts/ofl-notosanskr.txt`,...Object.keys(Ge(!1)).map(e=>e.toLowerCase()),`fonts/galmuri11.ttf`,`fonts/ofl-galmuri.txt`]),c=0,l=e.entries.reduce((e,t)=>e+t.size,0);for(let t of e.entries)i(`글자 설정 적용 ${Math.floor(c/Math.max(l,1)*100)}% · ${t.name}`),s.has(t.name.toLowerCase())||await a.add(t.name,await e.storedBlob(t),t.crc),c+=t.size;await a.add(ze,n.font),await a.add(Be,n.license),await a.add(Je,o);for(let[e,n]of Object.entries(Ge(t.webTextShadow===!0)))await a.add(e,new Blob([n]));await a.add(`mkxp.json`,new Blob([JSON.stringify(t,null,2)])),await a.close()}self.onmessage=async({data:e})=>{let t=async()=>{let t,n={},r=`import-`+crypto.randomUUID()+`.tmp`,i=await xt(),a=e=>self.postMessage({progress:e});try{await Ct();let o=He(e.quality),s=Ue(e.shadow),c=()=>qe(e.base);if(e.migrate){let e=await St(),t=e?await Dt(e,o,c,a,s):null;n={done:t??!0,changed:!!t&&t.name!==e?.name}}else{let l=await c();if(t=await wt(e.bundle?.name??e.original?.name??`사용자 게임`),e.bundle){a(`웹용 묶음 확인 중`);let n=await ht(e.bundle),r=n.entries.find(e=>e.name===`mkxp.json`);if(r.size>1048576)throw Error(`게임 설정 파일이 너무 큽니다.`);let i=JSON.parse(new TextDecoder().decode(await n.read(r)));if(!i||typeof i!=`object`||Array.isArray(i))throw Error(`게임 설정 형식 오류`);await Ot(n,Ke(i,o,s),l,t.write,a)}else await gt(e.original,e.patch,e.password,t.write,a,l,i?async(e,t,n)=>{let a=await i.getFileHandle(r,{create:!0}),o=await a.createWritable();try{return await e.readTo(t,async e=>{await o.write(e)},n),await o.close(),a.getFile()}catch(e){throw await o.abort().catch(()=>{}),e}}:void 0,o,s);n={done:await t.commit(),changed:!0}}}catch(e){await t?.abort(),n={error:e instanceof Error?e.message:String(e)}}finally{e.password=``,await i?.removeEntry(r).catch(()=>{})}return n};try{self.postMessage(navigator.locks?await navigator.locks.request(`dbzrpg-game-write`,t):await t())}catch(e){self.postMessage({error:e instanceof Error?e.message:String(e)})}}})();