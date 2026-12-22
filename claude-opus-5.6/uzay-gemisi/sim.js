// Uçuş fiziği. Birimler: km, saniye, ton. Dünya merkezli çerçeve; Ay'ın yörünge düzlemi XZ, kuzey +Y.
(function (root) {
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  mad: (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const Q = {
  mul: (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  norm: q => { const l = Math.hypot(...q); return q.map(x => x / l); },
  axis: (ax, an) => { const s = Math.sin(an / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(an / 2)]; },
  rot: (q, v) => { const u = [q[0], q[1], q[2]], t = V.mul(V.cross(u, v), 2); return V.add(V.mad(v, t, q[3]), V.cross(u, t)); },
  inv: q => [-q[0], -q[1], -q[2], q[3]],
  // a birim vektörünü b'ye taşıyan en kısa dönüş
  between: (a, b) => {
    const d = V.dot(a, b);
    if (d < -0.999999) { const p = Math.abs(a[0]) < .8 ? [1, 0, 0] : [0, 0, 1]; return Q.axis(V.norm(V.cross(a, p)), Math.PI); }
    return Q.norm([...V.cross(a, b), 1 + d]);
  }
};
const EARTH = { id: 'earth', ad: 'Dünya', mu: 398600.4418, R: 6371 };
const MOON = { id: 'moon', ad: 'Ay', mu: 4902.8, R: 1737.4, a: 384400, soi: 66100 };
MOON.n = Math.sqrt((EARTH.mu + MOON.mu) / MOON.a ** 3);
const MOON_PH0 = 2.1;
const SHIP = { dry: 15, fuel: 24, thrust: 300, ve: 8.826 }; // t, t, kN, km/s (Isp 900 s)
const G0 = 9.80665e-3;
const WARPS = [1, 5, 10, 50, 100, 1000, 10000, 100000];
const ATM = 80; // km: ısı kalkansız gemi bunun altında yanar

const moonPos = t => { const f = MOON_PH0 + MOON.n * t; return [MOON.a * Math.cos(f), 0, -MOON.a * Math.sin(f)]; };
const moonVel = t => { const f = MOON_PH0 + MOON.n * t, v = MOON.a * MOON.n; return [-v * Math.sin(f), 0, -v * Math.cos(f)]; };
const bodyPos = (b, t) => b === MOON ? moonPos(t) : [0, 0, 0];
const bodyVel = (b, t) => b === MOON ? moonVel(t) : [0, 0, 0];

function accel(r, t) {
  const re = V.len(r), m = moonPos(t), d = V.sub(r, m), rm = V.len(d);
  const ke = -EARTH.mu / re ** 3, km = -MOON.mu / rm ** 3, ki = -MOON.mu / MOON.a ** 3;
  return [r[0] * ke + d[0] * km + m[0] * ki, r[1] * ke + d[1] * km + m[1] * ki, r[2] * ke + d[2] * km + m[2] * ki];
}
function rk4(r, v, t, h, th) {
  const f = (x, s) => th ? V.add(accel(x, s), th) : accel(x, s);
  const a1 = f(r, t), v2 = V.mad(v, a1, h / 2), a2 = f(V.mad(r, v, h / 2), t + h / 2);
  const v3 = V.mad(v, a2, h / 2), a3 = f(V.mad(r, v2, h / 2), t + h / 2);
  const v4 = V.mad(v, a3, h), a4 = f(V.mad(r, v3, h), t + h);
  return [
    [0, 1, 2].map(i => r[i] + h / 6 * (v[i] + 2 * v2[i] + 2 * v3[i] + v4[i])),
    [0, 1, 2].map(i => v[i] + h / 6 * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i]))];
}
function stepSize(r, t) {
  const re = V.len(r), rm = V.len(V.sub(r, moonPos(t)));
  return Math.max(.5, Math.min(1800, .015 * Math.sqrt(re ** 3 / EARTH.mu), .015 * Math.sqrt(rm ** 3 / MOON.mu)));
}
const dominant = (r, t) => V.len(V.sub(r, moonPos(t))) < MOON.soi ? MOON : EARTH;

function elements(r, v, mu) {
  const R = V.len(r), v2 = V.dot(v, v), en = v2 / 2 - mu / R, h = V.len(V.cross(r, v));
  const e = Math.sqrt(Math.max(0, 1 + 2 * en * h * h / mu ** 2)), a = -mu / (2 * en), p = h * h / mu;
  return { a, e, rp: p / (1 + e), ra: e < 1 ? p / (1 - e) : Infinity, T: e < 1 ? 2 * Math.PI * Math.sqrt(a ** 3 / mu) : Infinity };
}
function propagate(s, t1) {
  let { r, v, t } = s;
  while (t < t1 - 1e-6) { const h = Math.min(stepSize(r, t), t1 - t); [r, v] = rk4(r, v, t, h); t += h; }
  return { r, v, t };
}
// Yolun tamamını sayısal olarak ilerletir: noktalar, çarpma ve Ay'a en yakın geçiş
function predict(s, maxT = 12 * 86400, pts = true) {
  let { r, v, t } = s; const t0 = t, b0 = dominant(r, t), P = pts ? [{ t, r }] : null;
  let rel = V.sub(r, bodyPos(b0, t)), ang = 0, mixed = false, hit = null, near = null, inMoon = b0 === MOON, passed = false;
  for (let i = 0; i < 6000 && t - t0 < maxT; i++) {
    const h = stepSize(r, t); [r, v] = rk4(r, v, t, h); t += h;
    if (P) P.push({ t, r });
    const m = moonPos(t), d = V.sub(r, m), rm = V.len(d), dom = rm < MOON.soi ? MOON : EARTH;
    if (dom !== b0) mixed = true;
    if (dom === MOON) inMoon = true;
    if (!passed) {
      if (!near || rm < near.d) near = { d: rm, t, rp: rm < MOON.soi ? elements(d, V.sub(v, moonVel(t)), MOON.mu).rp : rm };
      else if (inMoon) passed = true;
    }
    if (rm < MOON.R) { hit = { b: MOON, t }; break; }
    if (V.len(r) < EARTH.R + ATM) { hit = { b: EARTH, t }; break; }
    const n = V.sub(r, bodyPos(b0, t));
    ang += Math.acos(Math.max(-1, Math.min(1, V.dot(V.norm(rel), V.norm(n))))); rel = n;
    if (!mixed && ang >= 2 * Math.PI) break;
    if (b0 === EARTH && passed && dom === EARTH && pts === false) break;
  }
  return { pts: P, hit, near: inMoon || near && near.d < 150000 ? near : null, inMoon, b0, end: t };
}
function localFrame(r, v, b, t) { // ileri, normal, dışa
  const rr = V.sub(r, bodyPos(b, t)), vv = V.sub(v, bodyVel(b, t));
  const pro = V.norm(vv), nor = V.norm(V.cross(rr, vv)), rad = V.norm(V.cross(pro, nor));
  return { pro, nor, rad, up: V.norm(rr), rr, vv };
}
const nodeDv = (st, n) => { const f = localFrame(st.r, st.v, dominant(st.r, st.t), st.t); return V.add(V.add(V.mul(f.pro, n.pro), V.mul(f.nor, n.nor)), V.mul(f.rad, n.rad)); };
function applyNode(s, n) { const st = propagate(s, n.t); return { r: st.r, v: V.add(st.v, nodeDv(st, n)), t: st.t }; }

function nelder(f, x0, sc, it) {
  let S = [x0, ...x0.map((_, i) => x0.map((x, j) => j === i ? x + sc[i] : x))].map(x => ({ x, y: f(x) }));
  const n = x0.length;
  for (let k = 0; k < it; k++) {
    S.sort((a, b) => a.y - b.y); if (S[0].y < 1e-3) break;
    const c = x0.map((_, j) => S.slice(0, n).reduce((q, p) => q + p.x[j], 0) / n), w = S[n];
    const at = g => { const x = c.map((q, j) => q + g * (w.x[j] - q)); return { x, y: f(x) }; };
    const R = at(-1);
    if (R.y < S[0].y) { const E = at(-2); S[n] = E.y < R.y ? E : R; }
    else if (R.y < S[n - 1].y) S[n] = R;
    else { const C = at(.5); if (C.y < w.y) S[n] = C; else S = S.map((p, i) => { if (!i) return p; const x = p.x.map((q, j) => (q + S[0].x[j]) / 2); return { x, y: f(x) }; }); }
  }
  return S.sort((a, b) => a.y - b.y)[0];
}
const TARGET = MOON.R + 100;
const miss = q => q.near ? Math.abs(q.near.rp - TARGET) : 4e5;

const plan = {
  moonTransfer(s) {
    if (dominant(s.r, s.t) !== EARTH) return { hata: 'Zaten Ay’ın çekim alanındasın.' };
    const el = elements(s.r, s.v, EARTH.mu);
    if (!(el.e < .2 && el.a < 60000)) return { hata: 'Önce Dünya çevresinde daireye yakın bir yörünge gerekiyor.' };
    const dv0 = Math.sqrt(2 * EARTH.mu * (1 / el.a - 1 / (el.a + MOON.a))) - Math.sqrt(EARTH.mu / el.a);
    const f = ([m, k]) => { const n = { t: s.t + Math.max(60, m * 60), pro: k, nor: 0, rad: 0 }; return miss(predict(applyNode(s, n), 6 * 86400, false)) + Math.max(0, k - dv0) * 20; };
    let best = null; const lead = 6, N = 90;
    for (let i = 0; i < N; i++) for (const k of [0, .015]) { const x = [lead + i / N * el.T / 60, dv0 + k], y = f(x); if (!best || y < best.y) best = { x, y }; }
    best = nelder(f, best.x, [.4, .004], 90);
    if (best.y > 3000) return { hata: 'Bu yörüngeden Ay’a uygun bir pencere bulunamadı.' };
    return { t: s.t + Math.max(60, best.x[0] * 60), pro: best.x[1], nor: 0, rad: 0, ad: 'Ay’a geçiş' };
  },
  correct(s) {
    const q = predict(s, 8 * 86400, false);
    if (dominant(s.r, s.t) === MOON && V.dot(V.sub(s.r, moonPos(s.t)), V.sub(s.v, moonVel(s.t))) > 0) return { hata: 'Ay’dan uzaklaşıyorsun, düzeltme için geç.' };
    if (!q.near) return { hata: 'Önce Ay’a giden bir yola gir.' };
    const t = s.t + 240, f = ([p, d]) => miss(predict(applyNode(s, { t, pro: p, nor: 0, rad: d }), 8 * 86400, false)) + Math.hypot(p, d) * 30;
    const b = nelder(f, [0, 0], [.01, .01], 120);
    if (b.y > 2000) return { hata: 'Küçük bir düzeltme yetmiyor.' };
    return { t, pro: b.x[0], nor: 0, rad: b.x[1], ad: 'Rota düzeltmesi' };
  },
  circularize(s, which) {
    let b = dominant(s.r, s.t), target = null;
    const mk = (r, v, t, bb) => { const f = localFrame(r, v, bb, t), R = V.len(f.rr), hor = V.norm(V.cross(f.nor, f.up)); const d = V.sub(V.mul(hor, Math.sqrt(bb.mu / R)), f.vv); return { t, pro: V.dot(d, f.pro), nor: V.dot(d, f.nor), rad: V.dot(d, f.rad), ad: 'Dairesel yörünge' }; };
    let { r, v, t } = s, last = null;
    if (b === EARTH && predict(s, 8 * 86400, false).inMoon) target = MOON;
    for (let i = 0; i < 12000; i++) {
      const h = Math.min(stepSize(r, t), 20 + (target && dominant(r, t) !== MOON ? 1800 : 0)); [r, v] = rk4(r, v, t, h); t += h;
      const bb = dominant(r, t); if (target && bb !== target) continue;
      const rr = V.sub(r, bodyPos(bb, t)), sg = V.dot(rr, V.sub(v, bodyVel(bb, t)));
      if (V.len(rr) < bb.R + 5) return { hata: 'Bu yol yüzeye çarpıyor. Önce rotayı düzelt.' };
      if (last !== null && bb === last.bb && (last.sg < 0 && sg >= 0 && which !== 'ap' || last.sg > 0 && sg <= 0 && which === 'ap') && t - s.t > 90) return mk(r, v, t, bb);
      last = { sg, bb };
      if (t - s.t > 12 * 86400) break;
    }
    return { hata: which === 'ap' ? 'Bu yolun en yüksek noktası yok.' : 'En alçak nokta bulunamadı.' };
  }
};

const HOLDS = ['serbest', 'ileri', 'geri', 'normal', 'ters', 'disa', 'ice', 'manevra', 'ay'];
class Sim {
  constructor(sc = 'leo') { this.load(sc); }
  load(sc) {
    Object.assign(this, { sc, t: 0, fuel: SHIP.fuel, thr: 0, q: [0, 0, 0, 1], w: [0, 0, 0], hold: 'ileri', warp: 0, node: null, auto: null, landed: null, dead: null, thrusting: 0, log: [], done: {}, dvUsed: 0 });
    const orb = (b, h, f, k = 1) => { const R = b.R + h, v = Math.sqrt(b.mu / R) * k; this.r = V.add(bodyPos(b, 0), [R * Math.cos(f), 0, -R * Math.sin(f)]); this.v = V.add(bodyVel(b, 0), [-v * Math.sin(f), 0, -v * Math.cos(f)]); };
    if (sc === 'leo') orb(EARTH, 400, .35);
    if (sc === 'llo') { orb(MOON, 100, -.9); this.fuel = 11; this.done = { yol: 1, soi: 1, yor: 1 }; }
    if (sc === 'inis') { orb(MOON, 9, .3, .34); this.v = V.mad(this.v, V.norm(V.sub(this.r, moonPos(0))), -.03); this.fuel = 7; this.hold = 'geri'; this.done = { yol: 1, soi: 1, yor: 1 }; }
    this.snap(); { const f = this.fwd, u = this.frame().up, z = Q.rot(this.q, [0, 0, 1]), w = V.mad(u, f, -V.dot(u, f)); if (V.len(w) > .1) this.q = Q.norm(Q.mul(Q.between(z, V.norm(w)), this.q)); }
  }
  get mass() { return SHIP.dry + this.fuel; }
  get amax() { return SHIP.thrust / this.mass / 1000; } // km/s²
  get dv() { return SHIP.ve * Math.log(this.mass / SHIP.dry); }
  get dom() { return dominant(this.r, this.t); }
  get state() { return { r: this.r, v: this.v, t: this.t }; }
  get fwd() { return Q.rot(this.q, [0, 1, 0]); }
  frame() { return localFrame(this.r, this.v, this.dom, this.t); }
  surfVel(b = this.dom) { // yüzeye göre hız
    const rr = V.sub(this.r, bodyPos(b, this.t)), w = b === MOON ? [0, MOON.n, 0] : [0, 0, 0];
    return V.sub(V.sub(this.v, bodyVel(b, this.t)), V.cross(w, rr));
  }
  alt(b = this.dom) { return V.len(V.sub(this.r, bodyPos(b, this.t))) - b.R; }
  say(m) { this.log.push({ t: this.t, m }); if (this.log.length > 30) this.log.shift(); }
  holdDir() {
    const f = this.frame(), near = this.alt() < 60 && this.dom === MOON;
    const pro = near ? V.norm(this.surfVel()) : f.pro;
    switch (this.hold) {
      case 'ileri': return pro; case 'geri': return near && V.len(this.surfVel()) < .003 ? f.up : V.mul(pro, -1);
      case 'normal': return f.nor; case 'ters': return V.mul(f.nor, -1);
      case 'disa': return f.up; case 'ice': return V.mul(f.up, -1);
      case 'ay': return V.norm(V.sub(moonPos(this.t), this.r));
      case 'manevra': return this.node ? V.norm(this.rem || nodeDv(propagate(this.state, Math.max(this.t, this.node.t)), this.node)) : null;
      case 'inis': { const g = this.guide(); return g.dir; }
    }
    return null;
  }
  // Otomatik iniş: önce hızı geri yönde öldür, 200 m/s altında dikey ve yatay ivmeyi ayrı yönet
  guide() {
    const up = this.frame().up, sv = this.surfVel(), v = V.len(sv), vz = V.dot(sv, up), vh = V.mad(sv, up, -vz), lh = V.len(vh);
    const h = Math.max(0, this.alt() - LEG), g = MOON.mu / (MOON.R + h) ** 2, dec = Math.max(.0005, .55 * this.amax - g);
    const ws = Math.sqrt(2 * dec * h), want = .9 * Math.sqrt(2 * dec * Math.max(0, h - .004)) + .0013, sp = v > .2 ? v : -vz;
    const ff = sp > want * .9 ? .85 * dec * Math.min(1, sp / Math.max(ws, .001)) : 0, cmd = ff + (sp - want) / .5;
    if (v > .2) { const dir = V.norm(V.mad(V.mul(sv, -1 / v), up, .06)); return { h, dir, a: Math.max(0, g * Math.max(0, V.dot(this.fwd, up)) + cmd) }; }
    const av = Math.max(lh > .001 ? .6 * g : 0, g + cmd), top = h < .04 ? .3 * Math.max(av, g * .5) : Math.min(1.7 * Math.max(av, g * .5), Math.sqrt(Math.max(1e-8, this.amax ** 2 - av * av)));
    const ah = Math.min(lh / Math.max(1.5, .25 * h / Math.max(.001, -vz)), top);
    const T = V.mad(V.mul(up, Math.max(av, g * .5)), vh, lh > 1e-7 ? -ah / lh : 0);
    return { h, dir: V.norm(T), a: av > 0 ? V.len(T) * Math.min(1, av / (g * .5)) : 0 };
  }
  snap() { const d = this.holdDir(); if (d) this.q = Q.norm(Q.mul(Q.between(this.fwd, d), this.q)); this.w = [0, 0, 0]; }
  maxWarp() {
    if (this.landed) return 7;
    const h = this.alt(); let m = 7;
    if (this.thr > 0) m = 2;
    if (this.dom === MOON) { if (h < 3) m = Math.min(m, 1); else if (h < 40) m = Math.min(m, 2); else if (h < 2000) m = Math.min(m, 5); }
    else if (h < 2000) m = Math.min(m, 5);
    return m;
  }
  setNode(n) { this.node = n; this.rem = null; }
  exec() { if (!this.node) return; this.rem = null; this.auto = 'manevra'; this.hold = 'manevra'; this.thr = 0; this.burnDur = null; }
  land() { this.auto = 'inis'; this.node = null; this.hold = 'inis'; this.warp = 2; }
  cancel(m) { if (this.auto) { this.auto = null; this.thr = 0; this.warp = 0; if (this.hold === 'inis') this.hold = 'geri'; if (m) this.say(m); } }
  pilot(dt) {
    if (this.auto === 'manevra') {
      const n = this.node; if (!n) return this.cancel();
      if (!this.rem) {
        const st = propagate(this.state, Math.max(this.t, n.t)); this.rem = nodeDv(st, n); this.rem0 = this.rem;
        const d = V.len(this.rem), burn = this.mass * (1 - Math.exp(-d / SHIP.ve)) / (SHIP.thrust / SHIP.ve / 1000);
        n.t0 = Math.max(this.t, n.t - burn / 2); n.burn = burn;
        if (d > this.dv) { this.say('Yakıt bu ateşlemeye yetmiyor.'); return this.cancel(); }
      }
      const wait = n.t0 - this.t, off = Math.acos(Math.min(1, V.dot(this.fwd, V.norm(this.rem0))));
      if (wait > .05) {
        this.thr = 0; let w = 0;
        if (off < .05 && wait > 12) while (w < 7 && WARPS[w + 1] * 1.2 < wait - 8) w++;
        this.warp = Math.min(w, this.maxWarp()); return;
      }
      const left = V.dot(this.rem, V.norm(this.rem0));
      if (left <= 3e-6) { this.thr = 0; this.say(n.ad + ' ateşlemesi tamam.'); this.node = null; this.rem = null; this.auto = null; this.warp = 0; this.hold = 'ileri'; return; }
      if (off > (this.thr ? .1 : .004) && left > 2e-4) { this.thr = 0; this.warp = 0; return; }
      this.thr = Math.min(1, Math.max(.002, left / this.amax / .8)); this.warp = left / this.amax > 12 ? 2 : 0;
    } else if (this.auto === 'inis') {
      if (this.dom !== MOON) return this.cancel('Otomatik iniş yalnız Ay’da çalışır.');
      if (this.alt() > 40) { // yüksekteyken gündüz tarafını bekle
        const f = this.frame(), e = elements(f.rr, f.vv, MOON.mu), lit = V.dot(f.up, SUN);
        if (e.rp > MOON.R + 20 && e.ra < 4000 && lit < .3) { if (!this.wait) { this.wait = 1; this.say('Aydınlık bir iniş yeri bekleniyor.'); } this.thr = 0; this.warp = 5; return; }
        if (this.wait) { this.wait = 0; this.say('Yer aydınlandı, iniş başlıyor.'); }
        this.warp = Math.max(this.warp, 2);
      }
      const gd = this.guide(), h = gd.h; this.thr = Math.max(0, Math.min(1, gd.a / this.amax));
      const off = Math.acos(Math.min(1, V.dot(this.fwd, gd.dir))); if (off > .35) this.thr = 0;
      if (this.warp > this.maxWarp()) this.warp = this.maxWarp();
      if (h < 1.2) this.warp = 0;
      if (this.fuel <= 0) this.cancel('Yakıt bitti, otomatik iniş durdu.');
    }
  }
  rotate(dt, inp) {
    if (this.landed) { this.w = [0, 0, 0]; return; }
    const man = inp && (inp[0] || inp[1] || inp[2]);
    if (man) { if (this.auto) this.cancel('Kumanda sende.'); this.hold = 'serbest'; }
    if (WARPS[this.warp] >= 50) { this.snap(); return; }
    let tw = [0, 0, 0], d;
    if (man) tw = Q.rot(this.q, V.mul(inp, .55));
    else if ((d = this.holdDir())) {
      const f = this.fwd, an = Math.acos(Math.max(-1, Math.min(1, V.dot(f, d))));
      let ax = V.cross(f, d); if (V.len(ax) < 1e-7) ax = an > 1 ? Q.rot(this.q, [1, 0, 0]) : [0, 0, 0];
      tw = V.mul(V.norm(ax), an < 1e-6 ? 0 : Math.min(.6, an * 2.2));
    }
    const k = 1 - Math.exp(-dt * (man ? 3 : 8)); this.w = V.mad(this.w, V.sub(tw, this.w), k);
    const l = V.len(this.w); if (l > 1e-9) this.q = Q.norm(Q.mul(Q.axis(V.mul(this.w, 1 / l), l * dt), this.q));
  }
  step(real, inp) {
    if (this.dead) return;
    this.warp = Math.min(this.warp, this.maxWarp());
    let left = real * WARPS[this.warp]; this.thrusting = 0;
    while (left > 1e-9 && !this.dead) {
      const h0 = this.landed ? left : this.auto || this.thr > 0 || inp && inp.some(x => x) || WARPS[this.warp] < 50 ? Math.min(left, .1) : left;
      const w0 = this.warp; if (this.auto) this.pilot(h0);
      if (this.warp < w0) left = Math.min(left, h0 + real * WARPS[this.warp]);
      this.rotate(h0, inp); this.advance(h0); left -= h0;
    }
    this.goals();
  }
  advance(dt) {
    let end = this.t + dt; const b = this.dom;
    if (this.landed) {
      const L = this.landed, a = this.thr * this.amax;
      if (this.fuel > 0 && a > MOON.mu / MOON.R ** 2) { this.landed = null; this.v = V.mad(this.v, this.fwd, .0005); this.r = V.mad(this.r, L.up || this.fwd, .001); this.say('Kalkış.'); }
      else { this.t = end; const an = MOON.n * dt, q = Q.axis([0, 1, 0], an), up = Q.rot(q, V.norm(V.sub(this.r, moonPos(end - dt)))); this.q = Q.norm(Q.mul(q, this.q)); this.r = V.mad(moonPos(end), up, MOON.R + LEG); this.v = V.add(moonVel(end), V.cross([0, MOON.n, 0], V.mul(up, MOON.R + LEG))); return; }
    }
    let n = 0;
    while (this.t < end - 1e-9 && n++ < 5000) {
      const h = Math.min(stepSize(this.r, this.t), end - this.t); let th = null;
      if (this.thr > 0 && this.fuel > 0) {
        const a = this.thr * this.amax; th = V.mul(this.fwd, a); this.thrusting = this.thr;
        this.fuel = Math.max(0, this.fuel - this.thr * SHIP.thrust / SHIP.ve / 1000 * h); this.dvUsed += a * h;
        if (this.rem && this.auto) this.rem = V.mad(this.rem, th, -h);
        if (!this.fuel) { this.thr = 0; this.say('Yakıt bitti.'); }
      }
      [this.r, this.v] = rk4(this.r, this.v, this.t, h, th); this.t += h;
      if (V.len(this.r) < EARTH.R + ATM) { this.die('Gemi atmosferde yandı', 'Isı kalkanı yok; 80 km’nin altına inme.'); return; }
      const d = V.sub(this.r, moonPos(this.t)), rm = V.len(d);
      if (rm < MOON.R + LEG) {
        const up = V.mul(d, 1 / rm), sv = this.surfVel(MOON), vz = -V.dot(sv, up) * 1000, vh = V.len(V.mad(sv, up, vz / 1000)) * 1000, tilt = Math.acos(Math.min(1, V.dot(this.fwd, up))) * 57.3;
        if (vz < 6 && vh < 3.5 && tilt < 20) {
          this.landed = { vz, vh, up }; this.thr = 0; this.auto = null; this.hold = 'serbest'; this.warp = 0; this.node = null; this.thrusting = 0;
          this.q = Q.norm(Q.mul(Q.between(this.fwd, up), this.q)); this.say(`Ay’a indin. Dikey hız ${vz.toFixed(1).replace('.', ',')} m/s.`); this.advance(1e-6);
        } else this.die('Ay yüzeyine çarptın', `Dikey ${Math.round(vz)} m/s, yatay ${Math.round(vh)} m/s, eğim ${Math.round(tilt)}°. Sınır: 6 m/s, 3,5 m/s ve 20°.`);
        return;
      }
    }
    if (this.node && !this.auto && this.t > this.node.t + 60) { this.node = null; this.rem = null; this.say('Manevra zamanı geçti.'); }
  }
  die(b, a) { this.dead = { b, a }; this.thr = 0; this.auto = null; this.warp = 0; this.thrusting = 0; }
  goals() {
    const D = this.done, ok = (k, m) => { if (!D[k]) { D[k] = 1; this.say(m); } };
    if (this.dom === MOON) {
      if (!D.soi) { ok('yol', 'Ay yolundasın.'); ok('soi', 'Ay’ın çekim alanına girdin.'); if (WARPS[this.warp] > 1000) this.warp = 5; }
      const f = this.frame(), e = elements(f.rr, f.vv, MOON.mu);
      if (e.e < 1 && e.rp > MOON.R + 10 && e.ra < 20000) ok('yor', 'Ay yörüngesindesin.');
    }
    if (this.landed) { ok('yor', 'Ay yörüngesindesin.'); ok('inis', 'Görev tamam.'); }
  }
  save() { const o = {}; for (const k of ['sc', 't', 'r', 'v', 'q', 'fuel', 'thr', 'hold', 'node', 'landed', 'dead', 'log', 'done', 'dvUsed']) o[k] = this[k]; return JSON.parse(JSON.stringify(o)); }
  restore(o) { this.load(o.sc || 'leo'); Object.assign(this, o); if (this.hold === 'inis') this.hold = 'geri'; this.auto = null; this.warp = 0; this.thr = 0; }
}
const SUN = V.norm([.8, .3, .52]);
const LEG = .0085; // km: ağırlık merkezinin ayaklardan yüksekliği
root.SIM = { V, Q, EARTH, MOON, SUN, SHIP, WARPS, HOLDS, ATM, LEG, G0, moonPos, moonVel, bodyPos, bodyVel, dominant, elements, propagate, predict, localFrame, nodeDv, applyNode, plan, Sim };
if (typeof module !== 'undefined') module.exports = root.SIM;
})(typeof window !== 'undefined' ? window : globalThis);
