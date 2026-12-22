// node test.js : tüm uçuşu başsız dener
const S = require('./sim.js'), { Sim, plan, V, MOON, EARTH, elements } = S;
const run = (s, stop, max = 4e5) => { let i = 0; while (!stop(s) && !s.dead && i++ < max) s.step(1 / 60); return i / 60; };
const info = s => { const f = s.frame(), e = elements(f.rr, f.vv, s.dom.mu); return `${s.dom.ad} Pe ${(e.rp - s.dom.R).toFixed(1)} Ap ${(e.ra - s.dom.R).toFixed(1)} yakıt ${s.fuel.toFixed(2)} dv ${s.dv.toFixed(2)} t ${(s.t / 3600).toFixed(2)}sa ${s.dead ? JSON.stringify(s.dead) : ''}`; };
const go = (s, ad, n) => { if (n.hata) { console.log('HATA', ad, n.hata); process.exit(1); } console.log(ad, 'dv m/s', (Math.hypot(n.pro, n.rad, n.nor) * 1000).toFixed(1), 'bekleme dk', ((n.t - s.t) / 60).toFixed(1)); s.setNode(n); s.exec(); const w = run(s, s => !s.auto); console.log('   gerçek sn', w.toFixed(0), info(s)); };
const part = process.argv[2] || 'ucus'; let s, T;
if (part === 'ucus') {
s = new Sim('leo'); const e0 = elements(s.r, s.v, EARTH.mu).a; s.warp = 5; run(s, s => s.t > 86400); console.log('1 gün sürüklenme km', elements(s.r, s.v, EARTH.mu).a - e0);
s = new Sim('leo'); T = Date.now(); const n = plan.moonTransfer(s); console.log('hesap ms', Date.now() - T); go(s, 'TLI', n);
console.log('perilune', S.predict(s.state).near);
T = Date.now(); const c = plan.correct(s); console.log('hesap ms', Date.now() - T); go(s, 'düzeltme', c); console.log('perilune alt', S.predict(s.state).near.rp - MOON.R);
go(s, 'LOI', plan.circularize(s));
s.land(); console.log('iniş gerçek sn', run(s, s => s.landed).toFixed(0), s.landed, info(s));
}
if (part === 'llo' || part === 'inis') { s = new Sim(part); s.land(); console.log(part, run(s, s => s.landed, 1e5).toFixed(0), s.landed, info(s)); }
console.log(s.log, s.done);
