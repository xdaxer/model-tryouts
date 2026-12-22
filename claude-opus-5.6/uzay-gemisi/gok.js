// Gökyüzü: Dünya, Ay, Güneş ve yıldızlar. Hepsi GLSL; hazır görsel yok.
// Yüzeyler açılışta ekran kartında bir kez hesaplanır, sonra her piksel için ışın-küre kesişimi yapılır.
(function () {
const S = window.SIM, T = window.THREE;
const NOISE = `
precision highp float; precision highp int;
#define PI 3.14159265359
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<10;i++){if(i>=o)break;s+=a*vn(p);p=p.yzx*2.03+vec3(17.1,3.7,9.2);a*=.5;}return s;}
vec3 dirOf(vec2 uv){float lo=(uv.x-.5)*2.*PI,la=(uv.y-.5)*PI;return vec3(cos(la)*cos(lo),sin(la),-cos(la)*sin(lo));}
vec2 uvOf(vec3 n){return vec2(.5+atan(-n.z,n.x)/(2.*PI),.5+asin(clamp(n.y,-1.,1.))/PI);}
float blob(vec3 d,float la,float lo,float r){la*=PI/180.;lo*=PI/180.;vec3 c=vec3(cos(la)*cos(lo),sin(la),-cos(la)*sin(lo));return exp(-(2.-2.*dot(d,c))/(r*r));}
// Krater alanı: yüzey eğimini (3B) ve parlaklık farkını döndürür
vec4 crat(vec3 p,float seed,float dens){vec3 g=vec3(0);float al=0.;vec3 b=floor(p-.5);
 for(int i=0;i<8;i++){vec3 c=b+vec3(i&1,(i>>1)&1,(i>>2)&1);vec3 r=h3(c+seed);if(h1(c*1.7+seed+5.)>dens)continue;
  float R=.1+.36*r.x*r.x*r.x+.04;vec3 q=p-(c+.5+(r-.5)*(1.-2.*R));float d=length(q)/R;if(d>1.9)continue;
  float hp=d<1.?1.75*d*smoothstep(0.,.35,d)*(1.-smoothstep(.86,1.,d)):-1.15*exp(-(d-1.)*4.5)*smoothstep(1.,1.08,d);
  g+=normalize(q+1e-6)*hp;al+=(d<1.?-.05:.10*exp(-(d-1.)*3.5))*step(.55,r.y);}
 return vec4(g,al);}
`;
const FULL = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}';

function landCanvas() {
  const c = document.createElement('canvas'); c.width = 4096; c.height = 2048;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 4096, 2048); x.fillStyle = '#fff'; x.beginPath();
  for (const r of window.KIYI) { const n = r.split(' '); let a = 0, b = 0; for (let i = 0; i < n.length; i += 2) { a += +n[i]; b += +n[i + 1]; const X = (a / 10 + 180) / 360 * 4096, Y = (90 - b / 10) / 180 * 2048; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath(); }
  x.fill('evenodd');
  const s = document.createElement('canvas'); s.width = 4096; s.height = 2048; const y = s.getContext('2d');
  // kırmızı: keskin kara, yeşil: yumuşak kıyı mesafesi
  y.filter = 'blur(14px)'; y.drawImage(c, 0, 0); y.filter = 'none';
  const A = x.getImageData(0, 0, 4096, 2048), B = y.getImageData(0, 0, 4096, 2048); for (let i = 0; i < A.data.length; i += 4) A.data[i + 1] = B.data[i]; x.putImageData(A, 0, 0);
  return c;
}

const EARTH_BAKE = `uniform sampler2D land;uniform float mode;varying vec2 vUv;
void main(){vec3 d=dirOf(vUv);float lat=(vUv.y-.5)*180.;
 vec2 w=(vec2(fbm(d*60.,5),fbm(d*60.+40.,5))-.48)*vec2(.0035/max(.15,cos(lat*PI/180.)),.007);
 vec4 L=texture2D(land,vUv+w);float la=smoothstep(.42,.58,L.r),near=L.g;
 float n=fbm(d*7.,8),m=fbm(d*22.+9.,7),fi=fbm(d*120.,5),al=abs(lat);
 float dry=1.25*blob(d,23.,8.,.3)+1.1*blob(d,22.,28.,.22)+1.1*blob(d,24.,47.,.2)+.8*blob(d,31.,62.,.18)+1.1*blob(d,-25.,130.,.27)+.95*blob(d,41.,88.,.24)+.7*blob(d,43.,65.,.2)+.8*blob(d,33.,-110.,.17)+.9*blob(d,-23.,19.,.16)+.8*blob(d,-23.,-69.,.1)+.6*blob(d,-44.,-69.,.12);
 dry=smoothstep(.3,.8,dry+(n-.5)*.9);
 float ridge=1.-abs(2.*fbm(d*16.+3.,7)-1.);
 float mt=1.4*(blob(d,33.,82.,.17)+blob(d,30.,95.,.12)+blob(d,46.,10.,.06)+blob(d,-15.,-72.,.12)+blob(d,-35.,-70.,.12)+blob(d,45.,-114.,.17)+blob(d,58.,-128.,.14)+blob(d,39.,40.,.1)+blob(d,8.,38.,.07));
 float snow=smoothstep(64.,74.,al+(n-.5)*22.)+smoothstep(.74,.95,ridge*.62+mt*.33+(m-.5)*.2);
 snow=max(snow,smoothstep(.45,.7,blob(d,73.,-41.,.24)+blob(d,65.,-45.,.1)*.6));if(lat<-60.)snow=1.;snow=clamp(snow,0.,1.);
 vec3 jungle=vec3(.035,.085,.026),temper=vec3(.075,.115,.040),tundra=vec3(.16,.145,.095),sand=vec3(.50,.35,.19),rock=vec3(.22,.165,.115);
 vec3 c=mix(jungle,temper,smoothstep(8.,30.,al+(m-.5)*20.));c=mix(c,vec3(.20,.17,.075),smoothstep(.46,.62,m)*smoothstep(4.,20.,al)*.75);c=mix(c,tundra,smoothstep(50.,66.,al+(n-.5)*14.));
 c=mix(c,mix(sand,vec3(.40,.22,.11),smoothstep(.4,.65,m)),dry);c=mix(c,rock,smoothstep(.35,.9,mt)*.75);
 c*=.62+.75*fi;c*=.75+.5*ridge;c=mix(c,vec3(.78,.83,.88)*(.8+.3*fi),snow);
 vec3 sea=mix(vec3(.008,.030,.085),vec3(.012,.055,.115),n);sea=mix(sea,vec3(.02,.15,.18),smoothstep(.06,.5,near)*(1.-smoothstep(35.,60.,al))*.75);
 float ice=smoothstep(72.,79.,lat+(m-.5)*14.)+smoothstep(-64.,-72.,lat+(m-.5)*14.);sea=mix(sea,vec3(.7,.77,.83)*(.75+.4*fi),clamp(ice,0.,1.));
 c=mix(sea,c,la);
 if(mode<.5){gl_FragColor=vec4(sqrt(c),la);return;}
 // bulut: enlem kuşakları, burulmuş gürültü, birkaç siklon
 vec3 q=d;for(int i=0;i<7;i++){vec3 e=normalize(h3(vec3(float(i)*7.3+2.,3.,5.))-.5);e.y=(i%2==0?1.:-1.)*(.45+.35*h1(vec3(float(i),9.,1.)));e=normalize(e);float r=acos(clamp(dot(q,e),-1.,1.)),a=5.5*exp(-r*r/.018)*sign(e.y);float s=sin(a),k=cos(a);q=q*k+cross(e,q)*s+e*dot(e,q)*(1.-k);}
 vec3 u=q*vec3(1.,1.5,1.);vec3 wv=vec3(fbm(u*3.,6),fbm(u*3.+7.,6),fbm(u*3.+13.,6))-.5;
 float cl=fbm(u*4.2+wv*3.4,9),cf=fbm(u*17.+wv*7.,8);
 float band=.055*cos(lat*PI/180.*6.)+.05*smoothstep(35.,58.,al)-.09*dry*la;
 float cc=smoothstep(.47,.74,cl+band+(cf-.5)*.42);cc=max(cc*1.05,.55*smoothstep(.57,.72,cf+band*.8)*smoothstep(.40,.52,cl));
 // şehir ışıkları
 float dens=blob(d,49.,8.,.17)+.9*blob(d,40.,-82.,.18)+.9*blob(d,24.,79.,.17)+blob(d,32.,115.,.15)+blob(d,36.,137.,.06)+.6*blob(d,-22.,-46.,.1)+.6*blob(d,39.,33.,.08)+.5*blob(d,6.,5.,.1)+.6*blob(d,30.,31.,.03)+.5*blob(d,-7.,110.,.08)+.4*blob(d,36.,-119.,.07)+.3*blob(d,-34.,149.,.06)+.05;
 float ci=pow(smoothstep(.48,.8,fbm(d*70.,6)+.16*dens),2.)*pow(smoothstep(.35,.85,fbm(d*420.,3)),1.5)*dens*(.5+near*.6);
 gl_FragColor=vec4(clamp(cc,0.,1.),clamp(ci*6.,0.,1.)*la*(1.-snow),ridge*la,1.);}`;

const MOON_BAKE = `varying vec2 vUv;
void main(){vec3 d=dirOf(vUv);vec3 g=vec3(0);float al=0.,f=3.2,a=1.;
 float w=fbm(d*3.,6)-.5;
 // denizler yakın yüzde toplanır
 float mare=1.1*blob(d,35.,-18.,.3)+blob(d,28.,18.,.2)+blob(d,8.,31.,.22)+blob(d,17.,59.,.13)+1.1*blob(d,18.,-52.,.35)+.9*blob(d,-22.,-39.,.17)+.8*blob(d,-21.,-16.,.17)+.8*blob(d,-6.,50.,.2)+.8*blob(d,-15.,35.,.12)+.6*blob(d,-35.,165.,.25);
 mare=smoothstep(.42,.72,mare+w*.9);
 for(int i=0;i<7;i++){float k=float(i);vec4 c=crat(d*f+k*11.3,k*17.+3.,mix(.85,i<4?.25:.5,mare));g+=c.xyz*a;al+=c.w*a;f*=1.95;a*=.93;}
 g+=(vec3(fbm(d*50.,5),fbm(d*50.+9.,5),fbm(d*50.+19.,5))-.48)*1.2*(1.-.6*mare);
 g-=d*dot(d,g);
 float alb=.50+.16*(fbm(d*9.,8)-.5)+.12*(fbm(d*70.,5)-.5)+al*.45;alb=mix(alb,.24+.1*(fbm(d*14.,7)-.5)+al*.3,mare*.9);
 // genç kraterlerin ışınları (Tycho, Kopernik, Kepler)
 for(int i=0;i<4;i++){vec2 p=i==0?vec2(-43.,-11.):i==1?vec2(10.,-20.):i==2?vec2(8.,-38.):vec2(36.,102.);p*=PI/180.;vec3 c=vec3(cos(p.x)*cos(p.y),sin(p.x),-cos(p.x)*sin(p.y));float r=length(d-c),S=i==0?.62:.2;
  vec3 t=normalize(cross(c,vec3(0,1,0))),b=cross(c,t);float an=atan(dot(d,b),dot(d,t));float ra=pow(vn(vec3(cos(an)*7.,sin(an)*7.,float(i)*9.+r*1.5)),3.)*1.9*exp(-r/S*2.6)+exp(-r*r/(S*S*.012));alb+=ra*.26*(.6+.6*vn(d*60.));}
 vec3 e=normalize(vec3(d.z,0.,-d.x)+1e-6),n=cross(d,e);
 gl_FragColor=vec4(clamp(dot(g,e)*.16+.5,0.,1.),clamp(dot(g,n)*.16+.5,0.,1.),clamp(alb,0.,1.),1.);}`;

const SKY = `uniform vec3 cR,cU,cF,sun,eO,mO,ship;uniform float eC,mC,pix,expo,time,lamp;uniform vec2 tanF;uniform mat3 eM,mM;uniform sampler2D eT,eX,mT;varying vec2 vUv;
float star(vec3 d){vec3 a=abs(d);float m=max(a.x,max(a.y,a.z));vec2 u;float f;if(m==a.x){u=d.yz/d.x;f=d.x>0.?1.:2.;}else if(m==a.y){u=d.xz/d.y;f=d.y>0.?3.:4.;}else{u=d.xy/d.z;f=d.z>0.?5.:6.;}
 float s=0.;for(int k=0;k<2;k++){float N=k==0?26.:70.;vec2 p=u*N,i=floor(p);vec3 r=h3(vec3(i,f*13.+float(k)*50.));vec2 q=(p-i-.15-.7*r.xy)/N;float px=max(pix,.0006)*(k==0?.85:.6),b=pow(r.z,k==0?16.:9.)*(k==0?2.6:.55);s+=b*exp(-dot(q,q)/(px*px));}return s;}
vec3 sky(vec3 d){float g=dot(d,normalize(vec3(.35,.86,-.36))),b=exp(-g*g*16.);float n=fbm(d*3.5,6),k=fbm(d*9.+4.,6);
 vec3 c=vec3(.017,.017,.019)*b*smoothstep(.25,.75,n)*(1.-.85*smoothstep(.48,.66,k)*exp(-g*g*70.))*1.6;float s=star(d);return c+vec3(1.,.97,.93)*s;}
// ışın-küre: c değeri JS'te çift duyarlıkla hesaplanır
float hit(vec3 o,float c,float R,vec3 d,out float per){float b=dot(o,d);vec3 q=o-b*d;per=length(q);float h=R*R-per*per;if(h<0.||b<0.)return -1.;return c/(b+sqrt(h));}
vec3 lookup(sampler2D t,vec3 n,float fp,float W){return textureLod(t,uvOf(n),max(0.,log2(fp*W/6.2832))).rgb;}
void main(){vec2 s=(vUv*2.-1.)*tanF;vec3 d=normalize(cF+cR*s.x+cU*s.y);
 float pe,pm,te=hit(eO,eC,${S.EARTH.R}.,d,pe),tm=hit(mO,mC,${S.MOON.R},d,pm);
 vec3 col;float T0=1e12;bool sunVis=true;
 if(te>0.&&(tm<0.||te<tm)){vec3 n=normalize(d*te-eO);vec3 nb=n*eM;float R=${S.EARTH.R}.,fp=te*pix/R,mu=max(.02,dot(n,-d));fp/=sqrt(mu);
  vec2 uv=uvOf(nb);float lod=max(0.,log2(fp*4096./6.2832));vec4 A=textureLod(eT,uv,lod);vec3 X=textureLod(eX,uv,lod).rgb;vec3 base=A.rgb*A.rgb;
  float det=1.-smoothstep(.0006,.003,fp);if(det>0.){float f=fbm(nb*900.,5);base*=1.+det*(f-.5)*.5;X.r=clamp(X.r+det*(fbm(nb*260.+3.,8)-.5)*1.1*smoothstep(.02,.4,X.r),0.,1.);}
  float l=dot(n,sun),day=smoothstep(-.08,.22,l);vec3 sb=sun*eM;
  float sh=textureLod(eX,uvOf(normalize(nb+sb*.0035)),lod+.5).r;
  vec3 sc=mix(vec3(1.,.42,.16),vec3(1.,.97,.92),smoothstep(0.,.3,l));
  vec3 lit=base*sc*max(0.,l)*1.9*(1.-.6*sh);
  vec3 hv=normalize(sun-d);float sp=pow(max(0.,dot(n,hv)),180.)*1.6+pow(max(0.,dot(n,hv)),22.)*.14;lit+=sc*sp*(1.-A.a)*day*(1.-X.r);
  vec3 cc=sc*(max(0.,l)*.66+.02*day)*(.45+.6*X.r);col=mix(lit,cc,X.r*.94);
  col+=vec3(1.,.62,.28)*X.g*1.3*(1.-smoothstep(-.18,.02,l))*(1.-.75*X.r);
  col+=base*vec3(.006,.008,.014);
  float air=1.-exp(-.05/max(mu,.06));col=mix(col,vec3(.13,.30,.72)*day*.8*mix(vec3(1.25,.75,.45),vec3(1),smoothstep(0.,.25,l)),air*.86);
  T0=te;sunVis=false;}
 else if(tm>0.){vec3 n=normalize(d*tm-mO);vec3 nb=n*mM;float R=${S.MOON.R},mu=max(.03,dot(n,-d)),fp=tm*pix/R/sqrt(mu);
  vec3 M=lookup(mT,nb,fp,4096.);vec3 e=normalize(vec3(nb.z,0.,-nb.x)+1e-6),nn=cross(nb,e);vec3 g=(e*(M.x-.5)+nn*(M.y-.5))*6.25;float alb=M.z;
  float f=600.;for(int i=0;i<6;i++){float k=1.-smoothstep(.10,.34,fp*f);if(k<=0.)break;vec4 c=crat(nb*f+float(i)*3.1,float(i)*9.+60.,.62);g+=c.xyz*k*.95;alb+=c.w*k*.28;f*=3.6;}
  float gk=1.-smoothstep(.2,.8,fp*90000.);if(gk>0.){alb*=1.+gk*.35*(fbm(nb*60000.,4)-.48);}
  g-=nb*dot(nb,g);vec3 sb=sun*mM;vec3 bn=normalize(nb-g*.42);float l=max(0.,dot(bn,sb))*smoothstep(-.03,.06,dot(nb,sb));
  float ls=l/(l+max(.1,mu))*1.15+l*.35;col=vec3(1.,.965,.91)*pow(alb,1.5)*ls*.95;
  col+=alb*vec3(.010,.014,.024)*(.5+.5*dot(bn,normalize(-S_E(mO,eO)*mM)));
  if(lamp>0.){vec3 q=d*tm-ship;float r=length(q)*1000.;col+=alb*vec3(1.,.93,.8)*lamp*.9*exp(-r*r/2600.)*max(0.,dot(bn,nb));}
  T0=tm;sunVis=false;}
 else col=sky(d);
 // Dünya'nın hava halkası
 if(T0>1e11||T0==tm&&pe<6500.&&length(eO)<length(mO)){float b=dot(eO,d);if(b>0.&&pe>${S.EARTH.R}.){float h=pe-${S.EARTH.R}.;vec3 p=normalize(d*b-eO);float l=dot(p,sun);float day=smoothstep(-.22,.2,l);
   float w=max(9.,b*pix*1.2);vec3 a=vec3(.20,.47,1.)*exp(-h/(w*2.1))*.75+vec3(.6,.78,1.)*exp(-h/(w*.75))*.2;a=mix(a*vec3(1.6,.6,.25),a,smoothstep(-.02,.28,l));col=col*(1.-.9*exp(-h/w)*step(0.,b))+a*day;}}
 float cs=dot(d,sun);if(sunVis){float a=acos(clamp(cs,-1.,1.));col+=vec3(1.,.96,.9)*(smoothstep(.0056,.0046,a)*30.+.010/(a+.006)*.55+exp(-a*a*900.)*.7);}
 col*=expo;col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));
 col+=(h1(vec3(gl_FragCoord.xy,mod(time,60.)))-.5)/255.;gl_FragColor=vec4(col,1.);}`.replace('S_E(mO,eO)', 'normalize(mO-eO)');

window.GOK = function (R) {
  const cam = new T.Camera(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(); quad.frustumCulled = false; sc.add(quad);
  const mat = (f, u) => new T.ShaderMaterial({ vertexShader: FULL, fragmentShader: NOISE + f, uniforms: u, depthTest: false, depthWrite: false });
  const W = Math.min(+new URLSearchParams(location.search).get('doku') || 4096, R.capabilities.maxTextureSize); // ?doku=1024 zayıf makine için
  const bake = m => { const t = new T.WebGLRenderTarget(W, W / 2, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false, wrapS: T.RepeatWrapping }); quad.material = m; R.setRenderTarget(t); R.render(sc, cam); R.setRenderTarget(null); m.dispose(); return t.texture; };
  let land, U, m; const v3 = () => new T.Vector3();
  const steps = [
    () => { land = new T.CanvasTexture(landCanvas()); land.wrapS = T.RepeatWrapping; land.generateMipmaps = false; land.minFilter = T.LinearFilter; },
    () => { U = { eT: { value: bake(mat(EARTH_BAKE, { land: { value: land }, mode: { value: 0 } })) } }; },
    () => { U.eX = { value: bake(mat(EARTH_BAKE, { land: { value: land }, mode: { value: 1 } })) }; land.dispose(); },
    () => { U.mT = { value: bake(mat(MOON_BAKE, {})) }; },
    () => {
      for (const k of ['cR', 'cU', 'cF', 'sun', 'eO', 'mO', 'ship']) U[k] = { value: v3() }; for (const k of ['eC', 'mC', 'pix', 'expo', 'time', 'lamp']) U[k] = { value: 0 };
      U.tanF = { value: new T.Vector2() }; U.eM = { value: new T.Matrix3() }; U.mM = { value: new T.Matrix3() }; U.expo.value = 1; U.sun.value.set(...S.SUN);
      m = mat(SKY, U); quad.material = m; R.compile(sc, cam);
    }];
  return {
    steps,
    // camW: kameranın Dünya merkezli konumu (km, çift duyarlık)
    draw(camW, c, t, H, shipRel, lamp) {
      const e = c.matrixWorld.elements, V = S.V; quad.material = m;
      U.cR.value.set(e[0], e[1], e[2]); U.cU.value.set(e[4], e[5], e[6]); U.cF.value.set(-e[8], -e[9], -e[10]);
      const tf = Math.tan(c.fov * Math.PI / 360); U.tanF.value.set(tf * c.aspect, tf); U.pix.value = 2 * tf / H;
      const eo = V.mul(camW, -1), mp = S.moonPos(t), mo = V.sub(mp, camW), le = V.len(eo), lm = V.len(mo);
      U.eO.value.set(...eo); U.mO.value.set(...mo); U.eC.value = (le - S.EARTH.R) * (le + S.EARTH.R); U.mC.value = (lm - S.MOON.R) * (lm + S.MOON.R);
      const y = [0, Math.cos(.4974), Math.sin(.4974)], a = t * 7.2921e-5 + 3.9, x = [Math.cos(a), -Math.sin(a) * y[2], Math.sin(a) * y[1]].map((q, i) => i ? -q : q), z = V.cross(x, y);
      U.eM.value.set(x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]);
      const mx = V.norm(V.mul(mp, -1)), mz = V.cross(mx, [0, 1, 0]); U.mM.value.set(mx[0], 0, mz[0], mx[1], 1, mz[1], mx[2], 0, mz[2]);
      U.ship.value.set(...shipRel); U.lamp.value = lamp; U.time.value = performance.now() / 100 % 60; R.render(sc, cam);
    }
  };
};
})();
