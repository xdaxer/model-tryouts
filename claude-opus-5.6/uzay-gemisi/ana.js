// Ana döngü: kameralar, harita çizgileri, göstergeler, kumandalar
{
const { V, Q, EARTH, MOON, SUN, SHIP, WARPS, plan, predict, elements, moonPos, moonVel, bodyPos, nodeDv, propagate, applyNode, dominant } = SIM;
const $ = i => document.getElementById(i), T = THREE, view = $('view'), KEY = 'venta-1-ucus';
const nf = d => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }), N0 = nf(0), N1 = nf(1), N2 = nf(2);
const km = x => !isFinite(x) ? 'kaçış' : Math.abs(x) < 10 ? N0.format(x * 1000) + ' m' : N0.format(x) + ' km';
const ms = x => Math.abs(x) < .05 ? '0,0' : Math.abs(x) < 100 ? N1.format(x) : N0.format(x);
const sure = s => { s = Math.max(0, Math.round(s)); const g = s / 86400 | 0, h = s / 3600 % 24 | 0, m = s / 60 % 60 | 0; return g ? `${g} gün ${h} sa` : h ? `${h} sa ${m} dk` : m ? `${m} dk ${s % 60} sn` : `${s} sn`; };

let sim = new SIM.Sim('leo'), cam = 'dis', paused = false, focus = null, msgT = 0, lastLog = 0, busy = false;
const C = { dis: { y: 2.3, p: .30, d: 34 }, harita: { y: 1.2, p: 1.0, d: 30000 } };
const keys = {}, pad = [0, 0, 0];

// ---- çizici
let R; try { R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.querySelector('#yuk span').textContent = 'Tarayıcı 3B çizimi (WebGL) açamadı. Donanım hızlandırmayı açıp yeniden dene.'; throw e; }
R.autoClear = false; R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const pc = new T.PerspectiveCamera(48, 1, .2, 600), sky = GOK(R); let ship, scale = +new URLSearchParams(location.search).get('olcek') || Math.min(devicePixelRatio || 1, 1.5), H = 1, Wd = 1;
const size = () => { Wd = view.clientWidth; H = view.clientHeight; R.setPixelRatio(scale); R.setSize(Wd, H, false); pc.aspect = Wd / Math.max(1, H); };
const ro = new ResizeObserver(size); ro.observe(view);

// ---- harita çizgileri: ekran kalınlığı sabit şeritler, gezegen arkasında soluklaşır
const ls = new T.Scene(), LU = { res: { value: new T.Vector2() }, eO: { value: new T.Vector3() }, mO: { value: new T.Vector3() } };
class Line {
  constructor(col, w, dash = 0, al = 1) {
    this.g = new T.BufferGeometry(); this.u = Object.assign({ off: { value: new T.Vector3() }, col: { value: new T.Color(col) }, w: { value: w }, dash: { value: dash }, al: { value: al } }, LU);
    this.m = new T.Mesh(this.g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'attribute vec3 a,b;attribute float s,l;uniform vec3 off;uniform vec2 res;uniform float w;varying vec3 P;varying float L;void main(){vec3 p=position+off;P=p;L=l;mat4 M=projectionMatrix*mat4(mat3(viewMatrix));vec4 c=M*vec4(p,1.),x=M*vec4(a+off,1.),y=M*vec4(b+off,1.);vec2 d=(y.xy/max(y.w,1e-3)-x.xy/max(x.w,1e-3))*res;if(y.w<0.||x.w<0.)d=vec2(1.,0.);d=length(d)<1e-5?vec2(1.,0.):normalize(d);c.xy+=vec2(-d.y,d.x)*s*w/res*c.w;gl_Position=c;}',
      fragmentShader: `precision highp float;uniform vec3 col,eO,mO;uniform float dash,al;varying vec3 P;varying float L;
bool ort(vec3 o,float R,vec3 d,float t){float b=dot(o,d);vec3 q=o-b*d;float h=R*R-dot(q,q);return h>0.&&b>0.&&b-sqrt(h)<t*.9995;}
void main(){if(dash>0.&&fract(L*dash)>.55)discard;float t=length(P);vec3 d=P/t;float k=ort(eO,6371.,d,t)||ort(mO,1737.4,d,t)?.13:1.;gl_FragColor=vec4(col,al*k);}` })); this.m.frustumCulled = false; this.m.visible = false; ls.add(this.m);
  }
  set(P) {
    const n = P.length; if (n < 2) { this.m.visible = false; return; }
    const A = k => new Float32Array(n * 2 * k), p = A(3), a = A(3), b = A(3), s = A(1), l = A(1), ix = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const o = (i * 2 + j) * 3; p.set(P[i], o); a.set(P[Math.max(0, i - 1)], o); b.set(P[Math.min(n - 1, i + 1)], o); s[i * 2 + j] = j ? 1 : -1; l[i * 2 + j] = i / n; if (i < n - 1 && !j) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    this.g.dispose(); for (const [k, q, z] of [['position', p, 3], ['a', a, 3], ['b', b, 3], ['s', s, 1], ['l', l, 1]]) this.g.setAttribute(k, new T.BufferAttribute(q, z)); this.g.setIndex(ix); this.m.visible = true;
  }
}
const Lpath = new Line('#f4f2ec', 2.2), Lplan = new Line('#ff6a48', 2.4, 60), Lmoon = new Line('#8b8f92', 1.4, 0, .8);
Lmoon.set(Array.from({ length: 361 }, (_, i) => { const a = i * Math.PI / 180; return [MOON.a * Math.cos(a), 0, MOON.a * Math.sin(a)]; }));

// ---- tahmin
let pred = null, predN = null, preT = 0, orb = null, frameB = EARTH, marks = {};
const frameBody = () => cam === 'harita' ? (focus || sim.dom) === MOON ? MOON : EARTH : sim.dom;
function ends(P, b) { // yoldaki en alçak ve en yüksek nokta
  let lo = null, hi = null; const d = q => V.len(V.sub(q.r, bodyPos(b, q.t))); let a = d(P[0]), c = P[1] && d(P[1]);
  for (let i = 1; i < P.length - 1; i++) { if (dominant(P[i].r, P[i].t) !== b) { a = c; c = d(P[i + 1]); continue; } const n = d(P[i + 1]); if (c < a && c <= n && !lo) lo = { q: P[i], h: c - b.R }; if (c > a && c >= n && !hi) hi = { q: P[i], h: c - b.R }; a = c; c = n; } return { lo, hi };
}
function refresh() {
  frameB = frameBody(); const f = sim.frame(); orb = elements(f.rr, f.vv, sim.dom.mu); marks = {};
  if (sim.landed) { pred = predN = null; Lpath.m.visible = Lplan.m.visible = false; return; }
  const rel = P => P.map(q => V.sub(q.r, bodyPos(frameB, q.t)));
  const cut = p => p.inMoon && p.b0 === EARTH && p.near ? p.pts.filter(q => q.t < p.near.t || V.len(V.sub(q.r, moonPos(q.t))) < MOON.soi) : p.pts;
  const show = P => frameB === MOON ? P.filter(q => V.len(V.sub(q.r, moonPos(q.t))) < MOON.soi * 1.3) : P;
  pred = predict(sim.state); Lpath.set(rel(show(cut(pred))));
  const src = sim.node && !sim.rem ? predN = predict(applyNode(sim.state, sim.node)) : (predN = null, pred);
  if (predN) { Lplan.set(rel(show(cut(predN)))); marks.node = predN.pts[0]; } else Lplan.m.visible = false;
  const e = ends(src.pts, frameB); if (!(src.inMoon && frameB === EARTH) && (orb.e > .0015 || predN || frameB !== sim.dom)) { marks.lo = e.lo; marks.hi = e.hi; }
  if (src.hit) marks.hit = { q: src.pts[src.pts.length - 1], b: src.hit.b }; if (src.near && frameB === EARTH && src.inMoon && sim.dom === EARTH) marks.moon = src.near.t;
}

// ---- etiketler
const lab = {}, mk = (k, cls) => { const d = document.createElement('div'); d.className = cls || ''; d.innerHTML = '<i></i><span></span>'; $('lab').append(d); return lab[k] = { d, s: d.lastChild }; };
mk('gemi', 'gemi'); mk('dunya', 'cis'); mk('ay', 'cis'); mk('lo'); mk('hi'); mk('node', 'plan'); mk('hit', 'plan'); mk('moon'); mk('ileri');
const v3 = new T.Vector3();
function put(k, rel, txt) {
  const L = lab[k]; if (!rel) { L.d.style.display = 'none'; return; }
  v3.set(...rel).applyQuaternion(pc.quaternion.clone().invert()); if (v3.z >= 0) { L.d.style.display = 'none'; return; }
  const f = 1 / Math.tan(pc.fov * Math.PI / 360), x = (v3.x / -v3.z * f / pc.aspect * .5 + .5) * Wd, y = (.5 - v3.y / -v3.z * f * .5) * H;
  if (x < -40 || y < -20 || x > Wd + 20 || y > H + 20) { L.d.style.display = 'none'; return; }
  L.d.style.display = ''; L.d.style.transform = `translate(${x | 0}px,${y | 0}px)`; if (L.t !== txt) L.s.textContent = L.t = txt;
}

// ---- kamera; dönüş: kameranın Dünya merkezli konumu (km)
const m4 = new T.Matrix4(), b3 = (x, y, z) => { m4.makeBasis(new T.Vector3(...x), new T.Vector3(...y), new T.Vector3(...z)); pc.quaternion.setFromRotationMatrix(m4); };
function aim(dir, up) { const z = V.mul(dir, -1); let x = V.cross(up, z); if (V.len(x) < 1e-6) x = [1, 0, 0]; x = V.norm(x); b3(x, V.cross(z, x), z); }
const north = up => V.norm(V.mad([0, 1, 0], up, -up[1]));
function camera() {
  let w;
  if (cam === 'harita') {
    const c = C.harita, b = focus || sim.dom, ce = bodyPos(b, sim.t), o = [Math.cos(c.p) * Math.cos(c.y), Math.sin(c.p), Math.cos(c.p) * Math.sin(c.y)];
    aim(V.mul(o, -1), [0, 1, 0]); w = V.mad(ce, o, c.d); pc.position.set(0, 0, 0); pc.fov = 45;
  } else if (cam === 'burun') { const f = sim.fwd; aim(f, Q.rot(sim.q, [0, 0, 1])); pc.position.set(f[0] * 8.2, f[1] * 8.2, f[2] * 8.2); w = V.mad(sim.r, f, .0082); pc.fov = 62; }
  else {
    const c = C.dis, up = sim.frame().up, n = north(up), e = V.cross(n, up); let p = c.p; const h = sim.dom === MOON ? sim.alt() * 1000 : 1e9;
    if (h < 400) p = Math.max(p, Math.asin(Math.max(-1, Math.min(1, (3 - h) / c.d))));
    const o = V.add(V.mul(up, Math.sin(p)), V.add(V.mul(n, Math.cos(p) * Math.cos(c.y)), V.mul(e, Math.cos(p) * Math.sin(c.y))));
    aim(V.mul(o, -1), up); pc.position.set(o[0] * c.d, o[1] * c.d, o[2] * c.d); w = V.mad(sim.r, o, c.d / 1000); pc.fov = 48;
  }
  pc.near = cam === 'harita' ? 1 : .2; pc.far = cam === 'harita' ? 5e6 : 900; pc.updateProjectionMatrix(); pc.updateMatrixWorld(true); return w;
}
function sunlit() { let k = 1; for (const b of [EARTH, MOON]) { const o = V.sub(bodyPos(b, sim.t), sim.r), d = V.dot(o, SUN); if (d > 0) { const m = V.len(V.mad(o, SUN, -d)); k *= Math.max(0, Math.min(1, (m - b.R) / (b.R * .006) + .5)); } } return k; }

function draw(dt) {
  const w = camera(), lit = sunlit(), moon = sim.dom === MOON, up = sim.frame().up, day = Math.max(0, V.dot(up, SUN)), h = sim.alt();
  R.clear(); sky.draw(w, pc, sim.t, H * scale, V.sub(sim.r, w), moon && h < .3 && lit < .3 ? 1 : 0);
  if (cam !== 'burun' || true) {
    LU.res.value.set(Wd, H); LU.eO.value.set(...V.mul(w, -1)); LU.mO.value.set(...V.sub(moonPos(sim.t), w));
    const o = V.sub(bodyPos(frameB, sim.t), w); Lpath.u.off.value.set(...o); Lplan.u.off.value.set(...o); Lmoon.u.off.value.set(...V.mul(w, -1));
    const map = cam === 'harita'; Lmoon.m.visible = map && frameB === EARTH; Lpath.u.al.value = map ? 1 : .4;
    if (map || sim.node) { const pv = Lpath.m.visible; if (!map) Lpath.m.visible = false; const n = pc.near, f = pc.far; pc.near = 1; pc.far = 5e6; pc.updateProjectionMatrix(); R.render(ls, pc); pc.near = n; pc.far = f; pc.updateProjectionMatrix(); Lpath.m.visible = pv; }
  }
  if (cam === 'dis') { R.clearDepth(); ship.draw(pc, sim, lit, V.len(sim.w), dt, h < 20000 ? day * (moon ? .25 : 1) * EARTH.R / (EARTH.R + h) : 0); }
  // etiketler
  const map = cam === 'harita', at = q => q && V.sub(V.add(V.sub(q.r, bodyPos(frameB, q.t)), bodyPos(frameB, sim.t)), w), rs = V.sub(sim.r, w);
  put('gemi', map && rs, 'Venta 1'); put('dunya', map && C.harita.d > 90000 && V.mul(w, -1), 'Dünya'); const mr = V.sub(moonPos(sim.t), w); put('ay', (map && C.harita.d > 25000 || cam === 'burun') && mr, 'Ay');
  put('lo', map && marks.lo && at(marks.lo.q), marks.lo && 'En alçak ' + km(marks.lo.h)); put('hi', map && marks.hi && at(marks.hi.q), marks.hi && 'En yüksek ' + km(marks.hi.h));
  put('node', map && marks.node && at(marks.node), 'Manevra'); put('hit', map && marks.hit && at(marks.hit.q), marks.hit && (marks.hit.b === MOON ? 'Ay’a çarpma' : 'Atmosfere giriş')); put('moon', map && marks.moon && V.sub(moonPos(marks.moon), w), 'Ay, geçiş anında');
  put('ileri', cam === 'burun' && !sim.landed && V.norm(moon && h < 60 ? sim.surfVel() : sim.frame().vv), 'Gidiş yönü');
}

// ---- yapay ufuk
const nc = document.querySelector('#nb canvas'), nx = nc.getContext('2d'), ND = 150, img = nx.createImageData(ND, ND), nt = document.createElement('canvas'); nt.width = nt.height = ND;
const sph = []; for (let j = 0; j < ND; j++) for (let i = 0; i < ND; i++) { const x = (i + .5) / ND * 2 - 1, y = 1 - (j + .5) / ND * 2, r = x * x + y * y; sph.push(r < 1 ? [x, y, Math.sqrt(1 - r)] : null); }
function ball() {
  const up = sim.frame().up, n = north(up), e = V.cross(n, up), X = Q.rot(sim.q, [1, 0, 0]), Y = Q.rot(sim.q, [0, 0, 1]), Z = sim.fwd;
  const g = v => [V.dot(X, v), V.dot(Y, v), V.dot(Z, v)], U = g(up), N = g(n), E = g(e), D = img.data;
  for (let k = 0; k < sph.length; k++) {
    const p = sph[k], o = k * 4; if (!p) { D[o + 3] = 0; continue; }
    const s = p[0] * U[0] + p[1] * U[1] + p[2] * U[2], a = Math.asin(Math.max(-1, Math.min(1, s))) * 57.296, b = Math.atan2(p[0] * E[0] + p[1] * E[1] + p[2] * E[2], p[0] * N[0] + p[1] * N[1] + p[2] * N[2]) * 57.296, c = Math.cos(a / 57.296), sh = .55 + .45 * p[2];
    let r = 58, q = 128, l = 178; if (a < 0) { r = 92; q = 78; l = 66; }
    const da = Math.abs(a - Math.round(a / 15) * 15), db = Math.abs(b - Math.round(b / 30) * 30) * c;
    if (Math.abs(a) < 1.1) r = q = l = 250; else if (Math.abs(a) < 80 && (da < .5 || db < .5)) { r += 70; q += 70; l += 70; }
    D[o] = r * sh; D[o + 1] = q * sh; D[o + 2] = l * sh; D[o + 3] = 255;
  }
  nt.getContext('2d').putImageData(img, 0, 0); nx.clearRect(0, 0, 300, 300); nx.drawImage(nt, 0, 0, 300, 300);
  const mark = (d, col, f) => { const v = g(d); if (v[2] < .05) return; nx.save(); nx.translate(150 + v[0] * 150, 150 - v[1] * 150); nx.strokeStyle = nx.fillStyle = col; nx.lineWidth = 5; nx.beginPath(); f(nx); nx.stroke(); nx.restore(); };
  if (!sim.landed) {
    const v = V.norm(sim.dom === MOON && sim.alt() < 60 ? sim.surfVel() : sim.frame().vv);
    mark(v, '#ffe14d', c => { c.arc(0, 0, 13, 0, 7); c.moveTo(-26, 0); c.lineTo(-13, 0); c.moveTo(13, 0); c.lineTo(26, 0); c.moveTo(0, -13); c.lineTo(0, -25); });
    mark(V.mul(v, -1), '#ffe14d', c => { c.arc(0, 0, 13, 0, 7); c.moveTo(-9, -9); c.lineTo(9, 9); c.moveTo(9, -9); c.lineTo(-9, 9); });
    if (nodeDir) mark(nodeDir, '#ff6a48', c => { c.moveTo(0, -17); c.lineTo(15, 11); c.lineTo(-15, 11); c.closePath(); });
  }
  nx.strokeStyle = '#111'; nx.lineWidth = 11; const w = () => { nx.beginPath(); nx.moveTo(98, 150); nx.lineTo(128, 150); nx.lineTo(150, 166); nx.lineTo(172, 150); nx.lineTo(202, 150); nx.stroke(); }; w(); nx.strokeStyle = '#ff5a30'; nx.lineWidth = 5; w();
}
let nodeDir = null;

// ---- panel
const HL = [['serbest', 'Serbest'], ['ileri', 'İleri'], ['geri', 'Geri'], ['normal', 'Kuzey'], ['ters', 'Güney'], ['disa', 'Yukarı'], ['ice', 'Aşağı'], ['ay', 'Ay’a bak'], ['manevra', 'Manevra']];
$('hold').innerHTML = HL.map(h => `<button data-h="${h[0]}">${h[1]}</button>`).join('');
const MR = [['pro', 'İleri', .01], ['rad', 'Dışa', .01], ['nor', 'Kuzey', .01], ['t', 'Zaman', 60]];
$('man').innerHTML = MR.map(m => `<div><span>${m[1]}</span><button data-m="${m[0]}" data-s="-1" aria-label="${m[1]} azalt">−</button><output id="m-${m[0]}"></output><button data-m="${m[0]}" data-s="1" aria-label="${m[1]} artır">+</button></div>`).join('');
const GO = [['yol', 'Ay yoluna çık'], ['soi', 'Ay’ın çekim alanına gir'], ['yor', 'Ay yörüngesine otur'], ['inis', 'Ay’a in']];
const txt = (i, t) => { const e = $(i); if (e.textContent !== t) e.textContent = t; };
const say = (m, s = 4) => { $('msg').textContent = m; $('msg').classList.add('on'); msgT = performance.now() + s * 1000; };

function next() { // sıradaki adım
  if (busy) return ['Hesaplanıyor…', 'Yörünge aranıyor.', null];
  if (sim.auto) return ['Otomatiği durdur', sim.auto === 'inis' ? 'Otomatik iniş çalışıyor. Bir yön tuşuna basarsan kumandayı alırsın.' : sim.t < (sim.node && sim.node.t0 || 0) ? `Ateşlemeye ${sure(sim.node.t0 - sim.t)}. Zaman kendiliğinden hızlanır.` : 'Ateşleme sürüyor.', () => sim.cancel('Otomatik durdu.')];
  if (sim.landed) return ['Yeni uçuş', `Ay’dasın. Yolculuk ${sure(sim.t)} sürdü.`, () => start('leo')];
  if (sim.node) { const d = Math.hypot(sim.node.pro, sim.node.nor, sim.node.rad); return ['Manevrayı uygula', `${sim.node.ad || 'Manevra'}: ${ms(d * 1000)} m/s, ${sure(sim.node.t - sim.t)} sonra. Kumandayı bilgisayar alır.`, () => { sim.exec(); }]; }
  if (sim.dom === EARTH) {
    if (pred && pred.inMoon) { const rp = pred.near.rp - MOON.R; return Math.abs(rp - 100) > 40 ? ['Rotayı düzelt', rp < 0 ? 'Bu yol Ay’a çarpıyor. Küçük bir ateşleme 100 km’ye çeker.' : `Ay’ın ${km(rp)} yakınından geçiyorsun. Hedef 100 km.`, () => calc('duz')] : ['Ay yörüngesine girişi hesapla', `Ay’ın ${km(rp)} yakınından geçeceksin. Orada fren gerekir.`, () => calc('pe')]; }
    return ['Ay’a geçişi hesapla', 'Doğru anı ve gereken hızı bilgisayar bulur, haritada gösterir.', () => calc('ay')];
  }
  if (orb && orb.e < 1 && (orb.ra < 4000 || orb.rp < MOON.R + 15)) return ['Otomatik in', `Ay’ın ${km(sim.alt())} üstündesin. Elle inmek istersen “Geri” yönünü tut ve gazla fren yap.`, () => sim.land()];
  if (pred && (pred.hit && pred.hit.b === MOON || pred.near && pred.near.rp < MOON.R + 15)) return ['Rotayı düzelt', 'Bu yol Ay’a çarpıyor.', () => calc('duz')];
  return ['Yörüngeye girişi hesapla', 'En alçak noktada fren yapıp daireye otur.', () => calc('pe')];
}
function calc(k) {
  if (k === 'sil') { if (sim.auto === 'manevra') sim.cancel(); sim.setNode(null); return tick(true); }
  if (sim.landed || sim.dead) return; if (sim.auto) sim.cancel();
  if (k === 'yeni') { sim.setNode({ t: sim.t + 600, pro: 0, nor: 0, rad: 0, ad: 'Elle manevra' }); cam = 'harita'; return tick(true); }
  busy = true; sim.warp = 0; hud(); setTimeout(() => {
    const n = k === 'ay' ? plan.moonTransfer(sim.state) : k === 'duz' ? plan.correct(sim.state) : plan.circularize(sim.state, k); busy = false;
    if (n.hata) return say(n.hata, 6); sim.setNode(n); if (k === 'ay') { cam = 'harita'; focus = EARTH; C.harita.d = 1.05e6; C.harita.p = 1.15; } say('Manevra hazır.'); tick(true);
  }, 40);
}
let btnF = null;
function hud() {
  const f = sim.frame(), moon = sim.dom === MOON, h = sim.alt() - (moon ? SIM.LEG : 0), surf = moon && h < 60, sv = surf ? sim.surfVel() : f.vv, vz = V.dot(sv, f.up) * 1000;
  const th = $('thr'); if (document.activeElement !== th || sim.auto) th.value = sim.thr * 100;
  txt('o-gaz', '%' + N0.format(sim.thr * 100)); txt('o-yak', N1.format(sim.fuel) + ' t'); txt('o-dv', N2.format(sim.dv) + ' km/s'); txt('o-iv', N2.format(sim.thrusting * sim.amax / SIM.G0) + ' g'); $('o-yak').style.color = sim.fuel < 3 ? 'var(--red)' : '';
  $('hiz').innerHTML = ms(V.len(sv) * 1000) + ` m/s<small>${surf ? 'yüzeye göre hız' : 'yörünge hızı'}</small>`;
  const o = orb || {}, rows = [['Yükseklik', km(Math.max(0, h))], ['Dikey hız', ms(vz) + ' m/s']];
  if (surf) rows.push(['Yatay hız', ms(V.len(V.mad(sv, f.up, -vz / 1000)) * 1000) + ' m/s']);
  if (!sim.landed) rows.push(['En alçak', o.rp < sim.dom.R ? 'yere çarpar' : km(o.rp - sim.dom.R)], ['En yüksek', km(o.ra - sim.dom.R)]); if (!surf && o.T < 1e7) rows.push(['Tur süresi', sure(o.T)]);
  let info = `${sim.landed ? 'Ay yüzeyinde' : (moon ? 'Ay' : 'Dünya') + ' çekiminde'}${sunlit() < .5 ? ', gölgede' : ''}`; const s = predN || pred; if (s && s.inMoon && !moon) info += `. Ay’a en yakın ${km(s.near.rp - MOON.R)}, ${sure(s.near.t - sim.t)} sonra`; else if (s && s.hit && !surf) info += `. ${s.hit.b === MOON ? 'Ay’a çarpma' : 'Atmosfere giriş'} ${sure(s.hit.t - sim.t)} sonra`;
  const html = `<div class="b">${info}.</div>` + rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join(''); if ($('yor').innerHTML !== html) $('yor').innerHTML = html;
  for (const b of $('hold').children) { b.setAttribute('aria-pressed', sim.hold === b.dataset.h); if (b.dataset.h === 'manevra') b.disabled = !sim.node; }
  for (const b of document.querySelectorAll('[data-c]')) b.setAttribute('aria-pressed', cam === b.dataset.c);
  const n = next(); txt('oner', n[0]); txt('ip', n[1]); btnF = n[2]; $('oner').disabled = !n[2];
  const nd = sim.node; $('man').hidden = !nd || !!sim.auto; for (const b of $('arac').children) b.hidden = !!nd !== (b.dataset.p === 'sil'); $('arac').style.display = sim.auto || sim.landed ? 'none' : ''; if (nd) { for (const k of ['pro', 'rad', 'nor']) txt('m-' + k, ms(nd[k] * 1000) + ' m/s'); txt('m-t', sure(nd.t - sim.t)); }
  txt('w1', paused ? 'Durdu' : N0.format(WARPS[sim.warp]) + '×'); txt('saat', 'Uçuş süresi ' + sure(sim.t));
  const ng = GO.findIndex(g => !sim.done[g[0]]), gh = GO.map((g, i) => `<li class="${sim.done[g[0]] ? 'ok' : i === ng ? 'now' : ''}">${g[1]}</li>`).join(''); const ol = document.querySelector('#gorev ol'); if (ol.innerHTML !== gh) ol.innerHTML = gh;
  const L = sim.log[sim.log.length - 1]; if (L && L !== lastLog) { lastLog = L; say(L.m); } if (msgT && performance.now() > msgT) { $('msg').classList.remove('on'); msgT = 0; }
  if (sim.dead && $('son').hidden) { $('son').hidden = false; $('son').children[0].textContent = sim.dead.b; $('son').children[1].textContent = sim.dead.a; $('son').children[2].focus(); }
}
function tick(f) { refresh(); if (sim.node) { try { nodeDir = V.norm(sim.rem || nodeDv(propagate(sim.state, Math.max(sim.t, sim.node.t)), sim.node)); } catch { nodeDir = null; } } else nodeDir = null; if (f) hud(); }
function start(sc) { sim = new SIM.Sim(sc); lastLog = 0; $('son').hidden = true; focus = null; cam = 'dis'; C.harita.d = sc === 'leo' ? 30000 : 9000; paused = false; tick(true); save(); }

// ---- kumandalar
const warp = d => { const w = Math.max(0, Math.min(sim.maxWarp(), sim.warp + d)); if (d > 0 && w === sim.warp && w < 7) say(sim.thr > 0 ? 'Motor çalışırken zaman en çok 10× hızlanır.' : 'Yüzeye bu kadar yakınken daha fazla hızlanmaz.'); if (!sim.auto) sim.warp = w; else say('Zamanı şu an bilgisayar yönetiyor.'); };
const gaz = x => { if (sim.auto) sim.cancel('Kumanda sende.'); sim.thr = Math.max(0, Math.min(1, x)); };
$('oner').onclick = () => { if (btnF) { btnF(); hud(); } };
$('arac').onclick = e => { const k = e.target.dataset.p; if (k) calc(k); };
$('man').onclick = e => { const b = e.target.dataset, n = sim.node; if (!b.m || !n) return; const st = b.m === 't' ? 60 : e.shiftKey ? .1 : .01; n[b.m] += b.s * st; n.t = Math.max(n.t, sim.t + 30); n.ad = 'Elle manevra'; tick(true); };
$('hold').onclick = e => { const h = e.target.dataset.h; if (h) { if (sim.auto) sim.cancel('Kumanda sende.'); sim.hold = h; } };
$('thr').oninput = e => gaz(e.target.value / 100); $('wm').onclick = () => warp(-1); $('wp').onclick = () => warp(1); $('w1').onclick = () => { paused = false; if (!sim.auto) sim.warp = 0; };
$('cams').onclick = e => { if (e.target.dataset.c) { cam = e.target.dataset.c; tick(true); } };
$('sc').onchange = e => { if (e.target.value) start(e.target.value); e.target.value = ''; e.target.blur(); };
$('son').lastElementChild.onclick = () => start(sim.sc); $('help').onclick = () => { $('yar').hidden = !$('yar').hidden; }; $('yar').lastElementChild.onclick = () => { $('yar').hidden = true; };
const held = new Set(); for (const b of $('pad').children) { const v = b.dataset.r.split(',').map(Number); b.onpointerdown = e => { e.stopPropagation(); b.setPointerCapture(e.pointerId); held.add(v); }; b.onpointerup = b.onpointercancel = () => held.delete(v); }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); keys[k] = 1; if (e.repeat) return;
  if (k === 'z') gaz(1); if (k === 'x') gaz(0); if (k === ',') warp(-1); if (k === '.') warp(1); if (k === 'p') paused = !paused; if (k === 'm') { cam = cam === 'harita' ? 'dis' : 'harita'; tick(true); } if (k === 'c') { cam = cam === 'dis' ? 'burun' : 'dis'; tick(true); } if (k === 'escape') $('yar').hidden = true;
});
addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; held.clear(); });
const zoom = k => { if (cam === 'dis') C.dis.d = Math.max(16, Math.min(220, C.dis.d * k)); if (cam === 'harita') C.harita.d = Math.max((focus || sim.dom).R * 1.6, Math.min(1.6e6, C.harita.d * k)); };
const pt = new Map(); let pin = 0; const el = $('c');
el.onpointerdown = e => { el.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; if (document.activeElement) document.activeElement.blur(); };
el.onpointermove = e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size > 1) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) zoom(pin / d); pin = d; return; } const c = C[cam]; if (!c) return; c.y += (cam === 'dis' ? -1 : 1) * dx * .006; c.p = Math.max(cam === 'dis' ? -1.45 : -1.5, Math.min(1.5, c.p + dy * .006)); };
el.onpointerup = el.onpointercancel = e => { pt.delete(e.pointerId); pin = 0; }; view.addEventListener('wheel', e => { if (e.target.closest('#yar')) return; e.preventDefault(); zoom(Math.exp(e.deltaY * .0011)); }, { passive: false });
el.ondblclick = () => { if (cam === 'harita') { focus = (focus || sim.dom) === EARTH ? MOON : EARTH; tick(true); } };

// ---- ses: motor gürültüsü
let au = null; $('ses').onclick = () => { try { if (!au) { const c = new (window.AudioContext || window.webkitAudioContext)(), b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .025 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 240; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(); au = { c, f, g, on: false }; } au.on = !au.on; au.c.resume(); $('ses').setAttribute('aria-pressed', au.on); } catch { say('Bu tarayıcı sesi açmadı.'); } };

// ---- kayıt
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sim.save())); } catch {} };
window.claude?.hot?.snapshot?.(() => sim.save());
let last = 0, acc = 0, nbT = 0, slow = 0, svT = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (dt <= 0) return;
  const k = keys, inp = [(k.s ? 1 : 0) - (k.w ? 1 : 0), (k.e ? 1 : 0) - (k.q ? 1 : 0), (k.a ? 1 : 0) - (k.d ? 1 : 0)]; for (const v of held) v.forEach((x, i) => inp[i] += x);
  if (k.r || k.f) gaz(sim.thr + ((k.r ? 1 : 0) - (k.f ? 1 : 0)) * dt * .7);
  if (!paused && !busy && $('yar').hidden) sim.step(dt, inp); else sim.thrusting = 0;
  if ((acc += dt) > (sim.thrusting ? .25 : .5)) { acc = 0; tick(); } if ((nbT += dt) > .05) { nbT = 0; ball(); hud(); } if ((svT += dt) > 5) { svT = 0; save(); }
  if (au) { au.g.gain.setTargetAtTime(au.on ? sim.thrusting * .55 : 0, au.c.currentTime, .08); au.f.frequency.value = 150 + 300 * sim.thrusting; }
  draw(dt);
  if (raw < .3) { slow = slow * .96 + raw * .04; if (slow > .034 && scale > .55) { scale *= .8; slow = .016; size(); } }
}
async function boot(d) {
  const S = sky.steps, names = ['Kıyılar çiziliyor', 'Dünya hesaplanıyor', 'Bulutlar ve şehirler hesaplanıyor', 'Ay’ın kraterleri hesaplanıyor', 'Işık hazırlanıyor'];
  try { await Promise.race([document.fonts.load('700 40px "Barlow Condensed"'), new Promise(r => setTimeout(r, 1500))]); } catch {}
  for (let i = 0; i < S.length; i++) { document.querySelector('#yuk span').textContent = names[i]; document.querySelector('#yuk i').style.width = 5 + i * 19 + '%'; await new Promise(r => setTimeout(r, 30)); S[i](); }
  ship = GEMI(R); let o = d && d.r ? d : null; if (!o) try { o = JSON.parse(localStorage.getItem(KEY)); } catch {} if (o && o.r && !o.dead) try { sim.restore(o); lastLog = sim.log[sim.log.length - 1]; } catch { sim = new SIM.Sim('leo'); }
  size(); tick(true); $('yuk').hidden = true; last = performance.now(); requestAnimationFrame(loop);
}
window.VENTA = { get sim() { return sim; }, start, calc, C, set cam(c) { cam = c; tick(true); }, set focus(b) { focus = b; tick(true); }, tick };
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot();
}
