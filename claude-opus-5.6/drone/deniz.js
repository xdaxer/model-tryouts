// Gökyüzü, su (düzlemsel yansıma), ışık ve günün saati.
const R3 = (a, b, c) => [a, b, c];
B.SAAT = {
  sabah: { ad: 'Sabah', az: 112, el: 16, gun: R3(1, .82, .6), gg: 2.9, tepe: R3(.14, .32, .62), ufuk: R3(.66, .72, .74), par: R3(.7, .42, .2), hem: 1.15, gece: 0, sis: 1 / 8500, poz: .92, bulut: .5 },
  gunduz: { ad: 'Gündüz', az: 205, el: 47, gun: R3(1, .95, .86), gg: 3.3, tepe: R3(.07, .23, .6), ufuk: R3(.5, .66, .8), par: R3(.3, .26, .2), hem: 1.45, gece: 0, sis: 1 / 11000, poz: .86, bulut: .55 },
  gunbatimi: { ad: 'Gün batımı', az: 243, el: 7.5, gun: R3(1, .5, .19), gg: 4, tepe: R3(.085, .16, .4), ufuk: R3(.6, .33, .2), par: R3(1.15, .42, .08), hem: 1.5, gece: .12, sis: 1 / 7500, poz: 1, bulut: .75 },
  gece: { ad: 'Gece', az: 150, el: 38, gun: R3(.45, .58, 1), gg: .5, tepe: R3(.004, .009, .026), ufuk: R3(.035, .04, .075), par: R3(.02, .025, .04), hem: .34, gece: 1, sis: 1 / 10000, poz: 1.25, bulut: .4 }
};
B.saatKur = sahne => {
  const g = B.gunes = new THREE.DirectionalLight(0xffffff, 3), h = B.hemi = new THREE.HemisphereLight(0xffffff, 0x6a5f50, 1); g.castShadow = true; g.shadow.mapSize.set(2048, 2048); const c = g.shadow.camera; c.left = c.bottom = -230; c.right = c.top = 230; c.near = 10; c.far = 2400; g.shadow.bias = -.0006; g.shadow.normalBias = .5; sahne.add(g, g.target, h); B.durum = null;
};
B.saatUygula = (ad, t = 1) => { // t: 0-1 geçiş
  const hd = B.SAAT[ad], o = B.durum || (B.durum = JSON.parse(JSON.stringify(hd))), G = B.G; const k = (a, b) => a + (b - a) * t; for (const q in hd) if (Array.isArray(hd[q])) o[q] = o[q].map((v, i) => k(v, hd[q][i])); else if (typeof hd[q] === 'number') o[q] = k(o[q], hd[q]);
  const a = o.az * Math.PI / 180, e = o.el * Math.PI / 180; G.uSun.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); G.uTepe.value.setRGB(...o.tepe); G.uUfuk.value.setRGB(...o.ufuk); G.uPar.value.setRGB(...o.par); G.uGece.value = o.gece; G.uSis.value = o.sis; B.gunes.color.setRGB(...o.gun); B.gunes.intensity = o.gg; B.hemi.intensity = o.hem * 1.5; B.hemi.color.setRGB(...o.tepe.map((v, i) => .45 * v + .55 * o.ufuk[i] + .12 * (1 - o.gece))); B.hemi.groundColor.setRGB(...o.ufuk.map((v, i) => v * [.5, .42, .34][i])); if (B.R) B.R.toneMappingExposure = o.poz; if (B.gokM) B.gokM.uniforms.uBulut.value = o.bulut;
};
B.gokyuzu = () => {
  const m = B.gokM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...B.G, gur: { value: B.gurultu() }, uBulut: { value: .6 } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 d;uniform sampler2D gur;uniform float uBulut;${B.GOK}
float h1(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5453);}
void main(){vec3 v=normalize(d);vec3 c=gok(v);float s=max(dot(v,uSun),0.);float gd=1.-uGece*.95;
 if(v.y>0.){vec2 q=v.xz/(v.y+.09);float n=texture2D(gur,q*.028+uT*.00035).r*.62+texture2D(gur,q*.085+uT*.0008).r*.27+texture2D(gur,q*.31).r*.11;float a=smoothstep(.5,.78,n+uBulut*.1)*smoothstep(0.,.13,v.y);float n2=texture2D(gur,q*.028+uT*.00035+uSun.xz*.02).r;float ay=clamp(.55+(n-n2)*2.2,0.,1.);
  vec3 b=mix(uUfuk*.62+uTepe*.35,uUfuk*.9+uPar*(.35+pow(s,4.)*1.1)+vec3(.12)*gd,ay);if(uGece>.5)c+=vec3(1.)*step(.9988,h1(floor(v*520.)))*h1(floor(v*520.)+3.)*(uGece-.5)*2.6*smoothstep(0.,.3,v.y);c=mix(c,b,a*.82);}
 float dk=smoothstep(.99965,.99985,s);c+=mix(vec3(9.,6.2,3.6)*(uPar+.35),vec3(1.4,1.45,1.5),step(.5,uGece))*dk;c+=uPar*pow(s,900.)*2.2;
 if(v.y<0.)c=sisRengi(v);
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const k = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); k.frustumCulled = false; k.renderOrder = -1; return k;
};
B.su = () => {
  const n = 256, d = new Uint8Array(n * n * 4), W = []; for (let i = 0; i < 46; i++) { const a = B.rnd() * 6.283, f = 2 + Math.floor(Math.pow(B.rnd(), 1.4) * 26); W.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), B.rnd() * 6.28, 1 / (1.5 + f)]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let u = 0, v = 0, h = 0; for (const [kx, ky, p, a] of W) { const t = (kx * x + ky * y) / n * 6.28318 + p, c = Math.cos(t) * a; u += kx * c; v += ky * c; h += Math.sin(t) * a; } const i = 4 * (y * n + x); d[i] = 128 + Math.max(-127, Math.min(127, u * 24)); d[i + 1] = 128 + Math.max(-127, Math.min(127, v * 24)); d[i + 2] = 128 + Math.max(-127, Math.min(127, h * 60)); d[i + 3] = 255; }
  const N = new THREE.DataTexture(d, n, n); N.wrapS = N.wrapT = THREE.RepeatWrapping; N.magFilter = THREE.LinearFilter; N.minFilter = THREE.LinearMipmapLinearFilter; N.generateMipmaps = true; N.anisotropy = 8; N.needsUpdate = true;
  const rt = B.yansiRT = new THREE.WebGLRenderTarget(768, 432, { type: THREE.HalfFloatType, samples: 0 }), m = B.suM = new THREE.ShaderMaterial({ uniforms: { ...B.G, tN: { value: N }, tK: { value: B.KD.doku }, gur: { value: B.gurultu() }, tY: { value: rt.texture }, uM: { value: new THREE.Matrix4() }, uY: { value: 1 }, uDr: { value: new THREE.Vector4() } }, vertexShader: 'varying vec3 w;varying vec4 r;uniform mat4 uM;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;r=uM*p;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;varying vec4 r;uniform sampler2D tN,tK,tY,gur;uniform float uY;uniform vec4 uDr;${B.GOK}
void main(){vec2 k=(w.xz-vec2(${B.KD.x0}.,${B.KD.z0}.))/${B.KD.boy}.;float ky=k.x>0.&&k.y>0.&&k.x<1.&&k.y<1.?(texture2D(tK,k).r*255.-128.)/1.6:-80.;if(ky>9.)discard;
 vec3 v=w-cameraPosition;float m=length(v);v/=m;vec2 p=w.xz;float t=uT;
 vec3 a=texture2D(tN,p/9.+vec2(t*.05,t*.034)).xyz,b=texture2D(tN,p/31.-vec2(t*.021,-t*.03)).xyz,c=texture2D(tN,p/117.+vec2(-t*.009,t*.012)).xyz,e=texture2D(tN,p/470.+vec2(t*.003)).xyz;
 vec2 g=(a.xy-.502)*.62*exp(-m/260.)+(b.xy-.502)*.5*exp(-m/1100.)+(c.xy-.502)*.34+(e.xy-.502)*.2;float ruz=texture2D(gur,p*.0007+t*.0006).r;g*=.38+.75*ruz;
 float dm=length(p-uDr.xy),dw=uDr.z*exp(-dm*dm/30.);g+=normalize(p-uDr.xy+.001)*sin(dm*3.6-t*17.)*dw*.5;
 vec3 n=normalize(vec3(-g.x,1.,-g.y));float co=clamp(dot(n,-v),.02,1.);float f=.02+.98*pow(1.-co,5.);f=mix(f,.02+.98*pow(1.-max(-v.y,.02),5.)*.62,smoothstep(300.,3000.,m));
 vec3 rf=reflect(v,n);rf.y=abs(rf.y);vec3 yk=gok(normalize(rf));
 vec2 dl=((b.xy-.502)*.34*exp(-m/500.)+(c.xy-.502)*.3+(a.xy-.502)*.16*exp(-m/60.))*(.4+.6*ruz);vec2 u=clamp(r.xy/r.w-dl*vec2(.07,.2)*mix(1.,.3,smoothstep(20.,900.,m)),.002,.998);vec4 y=texture2D(tY,u);vec3 yn=mix(yk,y.rgb,uY);
 float sg=smoothstep(-60.,-2.,ky);float isk=max(uSun.y,.12)*2.+.25;vec3 der=mix(vec3(.004,.05,.075),vec3(.018,.125,.135),sg*.8+ruz*.25);der*=mix(isk*(uUfuk*.6+uTepe*.4+.18)*1.55,vec3(.10,.12,.17),uGece*step(.5,uGece));der+=der*uPar*.5*max(b.z-.4,0.);
 vec3 o=mix(der,yn,f);
 vec3 hv=normalize(uSun-v);float sp=pow(max(dot(n,hv),0.),mix(520.,150.,smoothstep(50.,2500.,m)));o+=(uPar*1.5+vec3(.4)*(1.-uGece)+vec3(.12,.14,.2)*uGece)*sp*mix(5.,2.4,smoothstep(50.,2500.,m));
 float ko=texture2D(gur,p*.07+t*.012).r*.6+texture2D(gur,p*.23-t*.02).r*.4;float kp=smoothstep(-6.5,-.5,ky+ko*5.-2.+sin(t*.9+p.x*.05)*1.1)*smoothstep(.38,.72,ko)*.75;kp+=smoothstep(.79,.9,ruz*.5+ko*.62)*.3*exp(-m/900.);
 float s0=max(dw*smoothstep(.45,.8,ko),0.)*.5;o=mix(o,(uUfuk*.8+uPar*.35+.12)*mix(1.,.35,uGece),clamp(kp+s0,0.,1.));
 o=mix(o,sisRengi(v),sisOrani(m));gl_FragColor=vec4(o,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const g = new THREE.PlaneGeometry(60000, 60000, 40, 40); g.rotateX(-Math.PI / 2); const M = B.suMesh = new THREE.Mesh(g, m); M.frustumCulled = false; B.yKam = new THREE.PerspectiveCamera(); return M;
};
const _v = () => new THREE.Vector3(), _a = _v(), _b = _v(), _u = _v();
B.yansit = (R, sahne, kam) => { const y = B.yKam, e = kam.matrixWorld.elements; _a.set(e[12], -e[13], e[14]); kam.getWorldDirection(_b); _u.set(0, 1, 0).applyQuaternion(kam.quaternion); _u.y *= -1; _u.negate(); y.position.copy(_a); y.up.copy(_u).negate(); _b.y *= -1; y.lookAt(_a.x + _b.x, _a.y + _b.y, _a.z + _b.z); y.projectionMatrix.copy(kam.projectionMatrix); y.projectionMatrixInverse.copy(kam.projectionMatrixInverse); y.updateMatrixWorld(); y.matrixWorldInverse.copy(y.matrixWorld).invert(); B.suM.uniforms.uM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(y.projectionMatrix).multiply(y.matrixWorldInverse); const gz = B.yansimaz.filter(o => o.visible); gz.forEach(o => o.visible = false); const s = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(B.yansiRT); R.clear(); R.render(sahne, y); R.setRenderTarget(null); R.shadowMap.autoUpdate = s; gz.forEach(o => o.visible = true); };
