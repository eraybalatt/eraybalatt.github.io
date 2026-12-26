/* Taş: basamak kesim bir sitrin. Düzlemlerin kesişimi olarak tanımlı, ışını ekran kartında izlenir: arkasındaki yazıyı ve sahneyi kırar, içinde filmi gösterir, zemine kendi ışığını düşürür. Kütüphane yok. */
window.Tas = (() => {
  const N = 57, rad = Math.PI / 180, r2 = Math.SQRT1_2;
  /* a yarım en, b yarım boy, c köşe payı; tabla (düz üst yüz) film karesidir */
  function kesim(a, b, c, sade) {
    const P = [], sin = Math.sin, cos = Math.cos, tan = Math.tan, yon = [[1, 0, a], [-1, 0, a], [0, 1, b], [0, -1, b], [r2, r2, (a + b - c) * r2], [-r2, r2, (a + b - c) * r2], [r2, -r2, (a + b - c) * r2], [-r2, -r2, (a + b - c) * r2]];
    const ust = sade ? [[47, .13], [30, .08]] : [[54, .1], [40, .085], [27, .055]], alt = sade ? [[58, .42], [44, 2]] : [[64, .3], [52, .34], [41, 2]], kus = .035;
    let ic = 0, z = kus; for (const [t, h] of ust) { for (const [x, y, g] of yon) P.push([sin(t * rad) * x, sin(t * rad) * y, cos(t * rad), sin(t * rad) * (g - ic) + cos(t * rad) * z]); ic += h / tan(t * rad); z += h; }
    P.unshift([0, 0, 1, z]); const tabla = [a - ic, b - ic, z];
    for (const [x, y, g] of yon) P.push([x, y, 0, g]);
    ic = 0; z = -kus; for (const [t, h] of alt) { for (const [x, y, g] of yon) P.push([sin(t * rad) * x, sin(t * rad) * y, -cos(t * rad), sin(t * rad) * (g - ic) - cos(t * rad) * z]); ic += h / tan(t * rad); z -= h; }
    return { P, tabla, a, b, kose: (a + b - c) * r2 - (a - tabla[0]) };
  }
  const ORTAK = `#version 300 es
precision highp float;precision highp int;
uniform vec4 uP[${N}];uniform int uN;uniform mat3 uR;uniform vec2 uRes,uYer;uniform float uS,uD,uF,uDuvar,uIor,uKoy;uniform vec3 uIsik;
`;
  /* İki kaynak: ic taşın içinde görünen, dis taşın dışındaki. U: dokudaki yeri (sol, alt, en, boy), K: ekrandaki yeri (orta, yarım boy). uAlan: resmin alt sınırı ve yumuşaklığı (telefonda altı yazıya kalır) */
  const SAHNE = `
uniform sampler2D uIc,uDis,uKel;uniform vec4 uIcK,uDisK,uKelK,uIcU,uDisU;uniform vec3 uZ1,uZ2,uYaziR;uniform float uDisW,uYazi,uIcW,uIcS,uHale;uniform vec2 uAlan;
vec3 lin(vec3 c){return c*c*(c*.305306+.682171)+c*.012523;}
vec3 srgb(vec3 c){c=max(c,0.);return max(1.055*pow(c,vec3(.416667))-.055,0.);}
vec3 al(sampler2D t,vec2 u,vec4 U){u=clamp(1.-abs(1.-mod(u,2.)),.0025,.9975);return lin(textureLod(t,U.xy+u*U.zw,0.).rgb);}
float alan(vec2 q){return smoothstep(uAlan.x,uAlan.x+uAlan.y,q.y);}
vec3 zemin(vec2 q){
  vec3 c=mix(uZ2,uZ1,smoothstep(0.,2.2,length(q*vec2(.6,.85)-vec2(-.25,.3))));
  if(uDisW>0.)c=mix(c,al(uDis,(q-uDisK.xy)/uDisK.zw*.5+.5,uDisU),uDisW*alan(q));
  if(uYazi>0.){vec2 u=(q-uKelK.xy)/uKelK.zw*.5+.5;if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.))))c=mix(c,uYaziR,textureLod(uKel,u,0.).a*uYazi);}
  if(uHale>0.){vec2 r=(q-uYer)/uS;c+=uHale*vec3(1.,.50,.10)*exp(-dot(r,r)*4.5);}
  return c;}
vec3 filmde(vec2 q){vec3 z=zemin(q);if(uIcW<=0.)return z;vec2 u=(q-uIcK.xy)/uIcK.zw*.5+.5;float w=uIcW*alan(q);if(uIcS>0.){vec2 e=step(vec2(0.),u)*step(u,vec2(1.));w*=e.x*e.y;}return mix(z,al(uIc,u,uIcU),w);}
vec3 duvar(vec3 p,vec3 d){float t=(-uDuvar-p.z)/d.z;return zemin(uYer+uS*(p.xy+d.xy*t)*uF/(uD+uDuvar));}
`;
  const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const FS_ZEMIN = ORTAK + SAHNE + `uniform float uGolge,uGuc,uEk,uBul;uniform sampler2D uKos;out vec4 cikti;
void main(){vec2 q=(2.*gl_FragCoord.xy-uRes)/uRes.y;vec3 c=zemin(q);
  if(uGolge>0.){vec3 P=vec3((q-uYer)/uS*(uD+uDuvar)/uF,-uDuvar),o=P*uR,d=-uIsik*uR;float a=-1e9,b=1e9;
    for(int i=0;i<uN;i++){float n=dot(uP[i].xyz,d),h=uP[i].w+.05-dot(uP[i].xyz,o);if(n<0.)a=max(a,h/n);else b=min(b,h/n);}
    c*=1.-uGolge*smoothstep(0.,1.3,b-a);
    if(uGuc>0.){vec2 u=gl_FragCoord.xy/uRes,e=.65*exp2(uBul)/vec2(textureSize(uKos,0));vec3 k=vec3(0.);for(int i=0;i<9;i++)k+=textureLod(uKos,u+e*vec2(float(i%3)-1.,float(i/3)-1.),uBul).rgb;k*=uGuc*4./9.;float l=max(k.r,max(k.g,k.b));l=max(0.,l-.05)*smoothstep(2.6,1.3,length(P.xy-uDuvar*uIsik.xy/-uIsik.z));
      if(l>0.)c=mix(mix(c,mix(vec3(.93,.52,.045),vec3(1.,.90,.50),smoothstep(.15,1.7,l)),(1.-exp(-l*1.9))*.9),c+mix(vec3(.85,.36,.03),vec3(1.,.72,.24),smoothstep(.2,1.6,l))*(1.-exp(-l*1.1)),min(uEk,1.));if(l>0.&&uEk>1.5){float g=1.-exp(-l*1.5);c=zemin(q)*(1.-uGolge*.35*smoothstep(0.,1.3,b-a));c=c*(1.+vec3(1.5,.86,-.3)*g)+vec3(.09,.045,0.)*g;}}}
  cikti=vec4(srgb(c),1.);}`;
  /* zemindeki ışık: taşın önüne ince bir ağ gerilir, her köşesi taşın içinden zemine izlenir; ağın sıkıştığı yer parlar */
  const VS_ISIK = ORTAK + `in vec2 p;out vec2 vA;out vec3 vR;uniform vec2 uAg;uniform float uIorI;
void main(){vec3 L=uIsik,U=normalize(cross(L,vec3(0.,1.,0.))),V=cross(U,L);vec3 o=(U*p.x*uAg.x+V*p.y*uAg.y)-L*4.;vec3 ro=o*uR,rd=L*uR;vA=p*uAg;vR=vec3(0.);
  float a=-1e9,b=1e9;int id=0;for(int i=0;i<uN;i++){float n=dot(uP[i].xyz,rd),h=uP[i].w-dot(uP[i].xyz,ro);if(n<0.){float t=h/n;if(t>a){a=t;id=i;}}else b=min(b,h/n);}
  vec3 x,v;if(a<b){x=ro+rd*a;float K=uIorI;v=refract(rd,uP[id].xyz,1./K);float w=1.,y=0.;bool bit=false;
    for(int j=0;j<4;j++){float t=1e9;int k=0;for(int i=0;i<uN;i++){float n=dot(uP[i].xyz,v);if(n>1e-5){float m=(uP[i].w-dot(uP[i].xyz,x))/n;if(m<t){t=m;k=i;}}}
      x+=v*t;y+=t;vec3 r=refract(v,-uP[k].xyz,K);if(dot(r,r)>0.){v=r;bit=true;break;}v=reflect(v,uP[k].xyz);w*=.96;}
    if(bit)vR=w*exp(-vec3(.03,.42,2.6)*uKoy*y);}
  else{x=ro;v=rd;}
  vec3 X=uR*x,D=uR*v;if(D.z>-.08){gl_Position=vec4(9.,9.,9.,1.);return;}
  vec2 q=uYer+uS*(X.xy+D.xy*(-uDuvar-X.z)/D.z)*uF/(uD+uDuvar);gl_Position=vec4(q*vec2(uRes.y/uRes.x,1.),0.,1.);}`;
  const FS_ISIK = `#version 300 es
precision highp float;in vec2 vA;in vec3 vR;out vec4 cikti;uniform float uOlc;
void main(){vec2 a=dFdx(vA),b=dFdy(vA);float k=abs(a.x*b.y-a.y*b.x)*uOlc;cikti=vec4(vR*min(k,6.)*.25,1.);}`;
  const FS_TAS = ORTAK + SAHNE + `uniform float uLup,uKir,uParla,uBerrak,uKaz,uYan,uSic;out vec4 cikti;
float kutu(vec2 p,vec2 c,vec2 h,float s){vec2 d=abs(p-c)-h;return smoothstep(s,-s,max(d.x,d.y));}
vec3 kirik(vec2 q,vec2 k){float b=min(.09,.009/max(length(k),1e-4));return vec3(filmde(q+k).r,filmde(q+k*(1.+b)).g,filmde(q+k*(1.+2.*b)).b);}   /* renk ayrışması ince kalır: taş ekranı kaplarken kenarlar karıncalanmasın */
vec3 oda(vec3 p,vec3 d){if(d.z<-.1)return duvar(p,d);
  vec2 s=d.xy/(1.+abs(d.z));float k=kutu(s,vec2(-.16,.42),vec2(.36,.13),.05)*4.2+kutu(s,vec2(-.66,-.05),vec2(.06,.34),.04)*3.+kutu(s,vec2(.58,-.12),vec2(.035,.3),.03)*3.4+kutu(s,vec2(.2,-.62),vec2(.3,.04),.03)*2.;
  return vec3(1.,.985,.95)*(k*uParla+.045+.10*smoothstep(-.6,.7,s.y));}
void main(){        /* .013: tek sayılı yükseklikte orta satır tam sıfıra düşüp yüzeye paralel kalmasın (ortada kara çizgi yapıyordu) */
  vec2 q=(2.*gl_FragCoord.xy-uRes+.013)/uRes.y,m=(q-uYer)/uS;vec3 o=vec3(0.,0.,uD),d=normalize(vec3(m,-uF)),ro=o*uR,rd=d*uR;
  float t0=-1e9,t1=1e9;int id=0;for(int i=0;i<uN;i++){float n=dot(uP[i].xyz,rd),h=uP[i].w-dot(uP[i].xyz,ro);if(n<0.){float t=h/n;if(t>t0){t0=t;id=i;}}else t1=min(t1,h/n);}
  if(t0>=t1)discard;
  float px=2.*uD/(uRes.y*uF*uS),ort=smoothstep(0.,px*3.,t1-t0);vec3 p=ro+rd*t0,n=uP[id].xyz,nw=uR*n;bool tab=id==0;
  float ke=1e9;int kj=0;for(int j=0;j<uN;j++){if(j==id)continue;float c=dot(uP[j].xyz,n);float e=(uP[j].w-dot(uP[j].xyz,p))/sqrt(max(1e-4,1.-c*c));if(e<ke){ke=e;kj=j;}}
  float pah=1.-smoothstep(0.,.010+px*1.2,ke);vec3 nb=normalize(n+uP[kj].xyz*pah*.6),nbw=uR*nb;
  float co=clamp(-dot(rd,n),0.,1.),Fr=.055+.945*pow(1.-co,5.);vec3 rw=reflect(d,nbw);
  vec3 yan=rw.z>-.1?oda(vec3(0.),rw):vec3(.5)*uZ1;
  vec3 em=vec3(.035,.30+uSic,1.75)*uKoy,ic=vec3(0.);float w=1.,yol=0.;vec3 x=p,v=refract(rd,n,1./uIor),ilk=vec3(0.);
  int B=(tab&&uKir<=0.&&uLup>=1.)?0:6;
  for(int b=0;b<B;b++){float t=1e9;int k=0;for(int i=0;i<uN;i++){float a=dot(uP[i].xyz,v);if(a>1e-5){float e=(uP[i].w-dot(uP[i].xyz,x))/a;if(e<t){t=e;k=i;}}}
    t=max(t,0.);x+=v*t;yol+=t;vec3 g=uP[k].xyz;if(b==0)ilk=uR*g;float c=dot(v,g),F=1.;vec3 r=refract(v,-g,uIor);
    if(dot(r,r)>0.){float c2=dot(r,g),a=(uIor*c-c2)/(uIor*c+c2),e=(c-uIor*c2)/(c+uIor*c2);F=clamp(.5*(a*a+e*e),0.,1.);ic+=w*(1.-F)*oda(uR*x,uR*r)*exp(-em*yol);}
    w*=F;if(w<.02)break;v=reflect(v,g);}
  if(B>0&&w>.02)ic+=w*oda(uR*x,uR*v)*exp(-em*yol)*.7;
  vec3 c;
  if(tab){vec2 k=nw.xy*.10*uS+ilk.xy*uKir*uS;vec3 f=kirik(q,k*(1.-uBerrak))*uKaz;f*=mix(vec3(1.22,1.13,.94),vec3(1.),uBerrak);c=mix(ic,f+ic*.08*(1.-uBerrak),uLup);}
  else{vec2 yn=normalize(nw.xy+1e-4);float eg=length(nw.xy);vec2 k=-yn*(.16+.34*eg)*uS*.55;vec3 f=kirik(q,k)*uKaz*exp(-em*.28)*1.5;c=mix(ic,f*.6+ic*.72,uLup*uYan);}
  c=c*(1.-Fr)+yan*Fr*(tab?mix(1.,.35,uBerrak):1.25);
  c+=vec3(1.,.90,.62)*pah*(.07+.8*pow(max(0.,dot(nbw,normalize(vec3(-.45,.7,.6)))),5.))*uParla*(1.-uBerrak*.6);
  if(!tab||uBerrak<1.)c=mix(c,c*(1.+c*.1)/(1.+c*.34)*1.08,tab?1.-uBerrak:1.);
  cikti=vec4(srgb(c),ort);}`;
  function kur(tuval, o = {}) {
    const gl = tuval.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.sakla }); if (!gl) return null;
    const S = (t, k) => { const x = gl.createShader(t); gl.shaderSource(x, k); gl.compileShader(x); return x; };
    const prog = (v, f) => { const p = gl.createProgram(), a = S(gl.VERTEX_SHADER, v), b = S(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error((gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + gl.getProgramInfoLog(p)); const U = {}; return { p, u: k => k in U ? U[k] : (U[k] = gl.getUniformLocation(p, k)) }; };
    const Z = prog(VS, FS_ZEMIN), I = prog(VS_ISIK, FS_ISIK), T = prog(VS, FS_TAS), kes = kesim(...(o.kesim || [1.45, 1, .4]), o.sade), f = new Float32Array(N * 4); kes.P.forEach((p, i) => f.set(p, i * 4));
    const tam = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tam); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const gx = o.sade ? 130 : 254, gy = o.sade ? 130 : 254, V = [], E = []; for (let j = 0; j <= gy; j++) for (let i = 0; i <= gx; i++) V.push(i / gx * 2 - 1, j / gy * 2 - 1);
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const a = j * (gx + 1) + i; E.push(a, a + 1, a + gx + 1, a + 1, a + gx + 2, a + gx + 1); }
    const ag = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ag); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); const ix = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ix); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(E), gl.STATIC_DRAW); gl.enableVertexAttribArray(0);
    const yeni = () => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, c] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, c); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return t; }, D = { bos: yeni(), yazi: yeni(), isik: yeni() };
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const kw = o.sade ? 384 : 960, kh = o.sade ? 384 : 600; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, D.isik); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, kw, kh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, D.isik, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const doku = (ad, k) => { D[ad] = D[ad] || yeni(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, D[ad]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k); };
    for (const P of [Z, T]) { gl.useProgram(P.p); gl.uniform1i(P.u('uIc'), 0); gl.uniform1i(P.u('uDis'), 1); gl.uniform1i(P.u('uKel'), 2); } gl.useProgram(Z.p); gl.uniform1i(Z.u('uKos'), 3);
    for (const P of [Z, I, T]) { gl.useProgram(P.p); gl.uniform4fv(P.u('uP'), f); gl.uniform1i(P.u('uN'), kes.P.length); }
    const n = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
    /* d: yer, s, R, duvar, koy, ic{t,u,k,s}, dis{t,u,k,k2}, disW, disW2, icW, kaz, alan, yazi, yaziR, kelK, z1, z2, lup, kir, berrak, parla, golge, guc, ek (ışık: 0 düz zeminde boyar, 1 karanlıkta toplanır, 2 fotoğrafı aydınlatır), bul (ışığın yumuşaklığı), hale (taşın arkasındaki ışık), yan (yan yüzlerde filmin payı), sic (taşın sıcaklığı), dolu */
    function ciz(d) {
      const w = tuval.width, h = tuval.height, L = n(d.isik || [.38, -.62, -1]);
      gl.viewport(0, 0, w, h);
      const ortak = P => { gl.useProgram(P.p); gl.uniformMatrix3fv(P.u('uR'), false, d.R); gl.uniform2f(P.u('uRes'), w, h); gl.uniform2f(P.u('uYer'), ...d.yer); gl.uniform1f(P.u('uS'), d.s); gl.uniform1f(P.u('uD'), d.D || 6); gl.uniform1f(P.u('uF'), d.F || 2.6); gl.uniform1f(P.u('uDuvar'), d.duvar); gl.uniform1f(P.u('uIor'), d.ior || 1.56); gl.uniform1f(P.u('uKoy'), d.koy); gl.uniform3f(P.u('uIsik'), ...L); };
      [d.ic.t, d.dis.t, 'yazi', 'isik'].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, D[t] || D.bos); });
      const sahne = P => { const T_ = P === T; for (const [k, v] of [['uIcK', d.ic.k], ['uDisK', T_ && d.dis.k2 || d.dis.k], ['uIcU', d.ic.u], ['uDisU', d.dis.u], ['uKelK', d.kelK]]) gl.uniform4f(P.u(k), ...v); for (const [k, v] of [['uZ1', d.z1], ['uZ2', d.z2], ['uYaziR', d.yaziR]]) gl.uniform3f(P.u(k), ...v); gl.uniform2f(P.u('uAlan'), ...(d.alan || [-9, 1])); gl.uniform1f(P.u('uDisW'), D[d.dis.t] ? (T_ && d.disW2 != null ? d.disW2 : d.disW) : 0); gl.uniform1f(P.u('uIcW'), D[d.ic.t] ? d.icW : 0); gl.uniform1f(P.u('uIcS'), d.ic.s || 0); gl.uniform1f(P.u('uYazi'), d.yazi); gl.uniform1f(P.u('uHale'), d.hale || 0); };
      gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, tam); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const pay = (d.F || 2.6) / (d.D || 6) * d.s, rk = Math.hypot(kes.a, kes.b) * pay * 1.12, ty = d.s > 0;
      if (!d.dolu) {
        const isik = ty && d.guc > 0;
        if (isik) { ortak(I); gl.uniform2f(I.u('uAg'), kes.a * 1.25, kes.a * 1.25); gl.uniform1f(I.u('uIorI'), d.iorI || 1.2); gl.uniform1f(I.u('uOlc'), Math.pow(kh * .5 * d.s * (d.F || 2.6) / ((d.D || 6) + d.duvar), 2) * (kw / kh) / (w / h)); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, kw, kh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindBuffer(gl.ARRAY_BUFFER, ag); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawElements(gl.TRIANGLES, E.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.bindBuffer(gl.ARRAY_BUFFER, tam); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.activeTexture(gl.TEXTURE3); gl.generateMipmap(gl.TEXTURE_2D); }
        ortak(Z); sahne(Z); gl.uniform1f(Z.u('uGolge'), ty ? d.golge : 0); gl.uniform1f(Z.u('uGuc'), isik ? d.guc : 0); gl.uniform1f(Z.u('uEk'), d.ek || 0); gl.uniform1f(Z.u('uBul'), d.bul || 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!ty) return;
      ortak(T); sahne(T); for (const [k, v] of [['uLup', d.lup], ['uKir', d.kir], ['uParla', d.parla], ['uBerrak', d.berrak], ['uKaz', d.kaz || 1], ['uYan', d.yan == null ? 1 : d.yan], ['uSic', d.sic || 0]]) gl.uniform1f(T.u(k), v);
      const x0 = Math.max(0, Math.floor((d.yer[0] - rk) * h / 2 + w / 2)), x1 = Math.min(w, Math.ceil((d.yer[0] + rk) * h / 2 + w / 2)), y0 = Math.max(0, Math.floor((d.yer[1] - rk + 1) * h / 2)), y1 = Math.min(h, Math.ceil((d.yer[1] + rk + 1) * h / 2)); if (x1 <= x0 || y1 <= y0) return;
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    }
    return { gl, doku, ciz, kes };
  }
  /* x, y, z eksenlerinde dönüş (derece) -> mat3, sütun sırası */
  function don(rx, ry, rz) {
    const s = v => Math.sin(v * rad), c = v => Math.cos(v * rad), X = [1, 0, 0, 0, c(rx), s(rx), 0, -s(rx), c(rx)], Y = [c(ry), 0, -s(ry), 0, 1, 0, s(ry), 0, c(ry)], Z = [c(rz), s(rz), 0, -s(rz), c(rz), 0, 0, 0, 1];
    const M = (A, B) => { const r = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) r[j * 3 + i] = A[i] * B[j * 3] + A[3 + i] * B[j * 3 + 1] + A[6 + i] * B[j * 3 + 2]; return r; }; return M(Z, M(X, Y));
  }
  const renk = h => [1, 3, 5].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  return { kur, don, renk };
})();
