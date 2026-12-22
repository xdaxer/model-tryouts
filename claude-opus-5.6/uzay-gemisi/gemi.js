// VENTA 1: gemi modeli, motor alevi, iniş gölgesi ve toz. Birim metre, burun +Y.
window.GEMI = function (R) {
  const T = THREE, sc = new T.Scene(), ship = new T.Group(), body = new T.Group(); sc.add(ship); ship.add(body);
  const std = (c, r, m, x) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, x));
  const tex = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const hull = tex(2048, 512, (x, w, h) => {
    x.fillStyle = '#e9e7e1'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { const v = 222 + rnd() * 18 | 0; x.fillStyle = `rgb(${v},${v - 2},${v - 7})`; x.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); x.fillStyle = 'rgba(40,40,40,.4)'; for (let k = 0; k < 8; k++) { x.fillRect(i * 128 + 8 + k * 15, j * 128 + 7, 2, 2); x.fillRect(i * 128 + 8 + k * 15, j * 128 + 119, 2, 2); } }
    x.fillStyle = '#e2401c'; x.fillRect(0, 400, w, 46); x.fillStyle = '#17181a'; x.fillRect(0, 446, w, 8);
    x.font = '700 150px "Barlow Condensed",sans-serif'; x.textBaseline = 'middle'; for (const p of [150, 1174]) x.fillText('VENTA 1', p, 235);
    for (const p of [700, 830, 1724, 1854]) { x.fillStyle = '#3a3b3c'; x.beginPath(); x.arc(p, 200, 46, 0, 7); x.fill(); x.fillStyle = '#0b1016'; x.beginPath(); x.arc(p, 200, 34, 0, 7); x.fill(); x.fillStyle = 'rgba(150,190,220,.35)'; x.beginPath(); x.arc(p - 10, 190, 14, 0, 7); x.fill(); }
  });
  const foil = tex(512, 512, (x, w, h) => { x.fillStyle = '#b98a3e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const a = rnd() * w, b = rnd() * h, l = 90 + rnd() * 130 | 0; x.fillStyle = `rgba(${l + 60},${l + 10},${l * .4 | 0},.35)`; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd() * 60 - 30, b + rnd() * 60 - 30); x.lineTo(a + rnd() * 60 - 30, b + rnd() * 60 - 30); x.fill(); } }, [2, 1]);
  const rad = tex(256, 512, (x, w, h) => { x.fillStyle = '#d6d8d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#8e9393'; for (let i = 0; i < 16; i++) x.fillRect(0, i * 32, w, 3); for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 4, h); });
  const M = { hull: std(0xffffff, .55, .05, { map: hull }), white: std(0xe4e2dc, .55, .05), foil: std(0xffffff, .32, .75, { map: foil, bumpMap: foil, bumpScale: .03 }), dark: std(0x25282b, .6, .4), steel: std(0x9aa0a4, .35, .8), noz: std(0x4b4644, .4, .75, { side: T.DoubleSide, emissive: 0xff3a08, emissiveIntensity: 0 }), red: std(0xe2401c, .5, .05), rad: std(0xffffff, .5, .1, { map: rad, side: T.DoubleSide }), glass: std(0x0a1118, .08, .6) };
  const add = (g, m, x = 0, y = 0, z = 0, p = body) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const cyl = (a, b, h, n = 40, o) => new T.CylinderGeometry(a, b, h, n, 1, !!o);
  const rod = (a, b, r, m) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), o = add(cyl(r, r, d.length(), 10), m); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o; };
  // mürettebat bölümü
  add(cyl(2.1, 2.1, 3.4, 64), M.hull, 0, 3.4);
  add(new T.LatheGeometry([[2.1, 0], [2.06, .25], [1.75, 1.1], [1.25, 1.9], [.95, 2.2], [.95, 2.45], [.0, 2.45]].map(p => new T.Vector2(...p)), 64), M.white, 0, 5.1);
  add(new T.TorusGeometry(.8, .1, 12, 40), M.steel, 0, 7.6).rotation.x = Math.PI / 2; add(cyl(.62, .75, .35), M.dark, 0, 7.7);
  for (const a of [-.42, .42]) { const w = add(new T.BoxGeometry(.72, .75, .12), M.glass, Math.sin(a) * 1.72, 6.05, Math.cos(a) * 1.72); w.rotation.set(-.42, a, 0, 'YXZ'); }
  // gövde halkaları, tanklar, kafes
  add(cyl(2.25, 2.25, .3, 64), M.dark, 0, 1.6); add(cyl(1.0, 1.0, 5.2), M.steel, 0, -.9);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 1.78, z = Math.sin(a) * 1.78; add(new T.SphereGeometry(1.24, 40, 28), M.foil, x, .15, z); add(new T.SphereGeometry(1.24, 40, 28), M.foil, x, -1.65, z); add(cyl(1.24, 1.24, 1.8), M.foil, x, -.75, z); add(new T.TorusGeometry(1.25, .045, 8, 40), M.white, x, -.75, z).rotation.x = Math.PI / 2; }
  add(cyl(2.35, 2.5, .28, 64), M.dark, 0, -3.05); add(cyl(1.5, 1.2, .9), M.white, 0, -3.6); add(cyl(1.52, 1.52, .16), M.red, 0, -3.3);
  // motor
  add(cyl(.5, .42, .8), M.steel, 0, -4.3);
  const noz = add(new T.LatheGeometry([[.36, 0], [.3, -.25], [.46, -.6], [.78, -1.2], [1.05, -1.9], [1.2, -2.6]].map(p => new T.Vector2(...p)), 56), M.noz, 0, -4.6);
  for (let i = 0; i < 4; i++) add(new T.TorusGeometry(.5 + i * .19, .035, 6, 40), M.dark, 0, -5.25 - i * .5).rotation.x = Math.PI / 2;
  // iniş ayakları
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), f = [c * 5, -8.35, s * 5]; rod([c * 2.2, -2.9, s * 2.2], f, .13, M.white); const px = -s * 1.5, pz = c * 1.5; for (const k of [-1, 1]) rod([c * 2 + px * k, -3.1, s * 2 + pz * k], [c * 3.75, -6.0, s * 3.75], .07, M.steel); rod([c * 1.4, -3.9, s * 1.4], [c * 4.1, -6.7, s * 4.1], .06, M.steel); add(cyl(.62, .72, .16), M.foil, f[0], f[1], f[2]); }
  // ısı atıcı paneller, çanak anten, RCS
  for (const k of [-1, 1]) { rod([0, 1.1, k * 1.8], [0, 1.1, k * 3.6], .09, M.steel); const p = add(new T.BoxGeometry(.07, 3.2, 4.6), M.rad, 0, .7, k * 5.8); p.material = M.rad; rod([0, 2.3, k * 3.5], [0, 2.3, k * 8.1], .06, M.red); rod([0, -.9, k * 3.5], [0, -.9, k * 8.1], .06, M.steel); }
  rod([2, 2.1, 0], [3.5, 2.8, 0], .06, M.steel); const dish = add(new T.SphereGeometry(1.1, 36, 14, 0, 7, 0, .95), M.white, 3.7, 1.9, 0); dish.material = std(0xe4e2dc, .5, .05, { side: T.DoubleSide }); dish.rotation.z = Math.PI - .9; dish.position.set(4.3, 2.4, 0); rod([3.5, 2.8, 0], [4.4, 3.5, 0], .035, M.steel);
  const rcs = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a), z = Math.sin(a); add(new T.BoxGeometry(.4, .5, .4), M.dark, x * 2.2, 4.75, z * 2.2).rotation.y = -a; const p = new T.Mesh(new T.ConeGeometry(.28, 1.6, 12, 1, true), new T.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: .3, blending: T.AdditiveBlending, depthWrite: false })); p.position.set(x * 3.3, 4.75, z * 3.3); p.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(x, 0, z)); p.visible = false; body.add(p); rcs.push(p); }
  // alev: vakumda genişleyen, içi parlak koni
  const pl = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 48, 30, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { p: { value: 0 }, t: { value: 0 } },
    vertexShader: 'uniform float p;varying float h;varying vec3 n,v;void main(){h=.5-position.y;float r=mix(1.1,1.1+3.6*p,pow(h,.7));vec3 q=vec3(position.x*r,-7.1-h*(5.+17.*p),position.z*r);n=normalMatrix*vec3(position.x,.18,position.z);vec4 m=modelViewMatrix*vec4(q,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float p,t;varying float h;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.7);float a=f*pow(1.-h,2.4)*(.92+.08*sin(h*46.-t*38.));vec3 c=mix(vec3(1.,.86,.80),vec3(.95,.34,.42),smoothstep(0.,.55,h));gl_FragColor=vec4(c*a*(.35+.65*p)*1.15,1.);}' })); pl.frustumCulled = false; body.add(pl);
  const core = new T.Mesh(new T.CylinderGeometry(1.05, .28, 2.2, 32), new T.MeshBasicMaterial({ color: 0xffe6da, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); core.position.y = -6.1; core.rotation.x = Math.PI; body.add(core);
  const glow = new T.PointLight(0xff9a78, 0, 40, 1.6); glow.position.y = -8.6; body.add(glow);
  // ışıklar ve yansıma ortamı
  const sun = new T.DirectionalLight(0xfff4e6, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 200 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sc.add(sun, sun.target);
  const hemi = new T.HemisphereLight(0x9db8d8, 0x050506, .3); sc.add(hemi);
  const es = new T.Scene(); { const g = new T.SphereGeometry(20, 32, 16), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = Math.max(0, Math.min(1, -p.getX(i) / 14)); c.push(.012 + .15 * k, .012 + .2 * k, .014 + .3 * k); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); es.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }))); const b = new T.Mesh(new T.SphereGeometry(3, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff })); b.material.color.setScalar(9); b.position.set(12, 4.5, 7.8); es.add(b); }
  const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(es, .02).texture;
  // Ay zemini: yalnız gölge ve toz
  const gr = new T.Mesh(new T.PlaneGeometry(160, 160), new T.ShadowMaterial({ opacity: .72 })); gr.receiveShadow = true; gr.visible = false; sc.add(gr);
  const dt = tex(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,240,.6)'); g.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const dust = Array.from({ length: 46 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: dt, transparent: true, depthWrite: false, color: 0xb8b2a6, opacity: 0 })); s.visible = false; s.a = Math.random() * 7; s.l = Math.random(); sc.add(s); return s; });
  const Z = new T.Vector3(0, 0, 1), up = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3();
  return { sc, body, draw(cam, s, lit, w, dtR, night) {
    const V = SIM.V, p = s.thrusting; ship.quaternion.set(...s.q); pl.visible = core.visible = p > 0; pl.material.uniforms.p.value = p; pl.material.uniforms.t.value = performance.now() / 1000; core.material.opacity = .25 + .6 * p; glow.intensity = p * 9;
    M.noz.emissiveIntensity += ((p > 0 ? .25 + .9 * p : 0) - M.noz.emissiveIntensity) * Math.min(1, dtR * (p ? 1.2 : .35));
    rcs.forEach((r, i) => r.visible = w > .04 && !s.landed && (i + (performance.now() / 90 | 0)) % 2 === 0);
    const S = SIM.SUN; sun.position.set(S[0] * 90, S[1] * 90, S[2] * 90); sun.intensity = 3.4 * lit; const u = s.frame().up; hemi.position.set(-u[0], -u[1], -u[2]); hemi.intensity = .10 + .5 * night; M.rad.envMapIntensity = .6; sc.environment && [M.hull, M.white, M.foil, M.steel].forEach(m => m.envMapIntensity = .35 + .65 * lit);
    const h = s.dom === SIM.MOON ? s.alt() * 1000 : 1e9; gr.visible = h < 70 && lit > .1; up.set(...u);
    if (gr.visible) { gr.position.copy(up).multiplyScalar(-h - .04); gr.quaternion.setFromUnitVectors(Z, up); }
    e1.set(0, 1, 0).cross(up).normalize(); e2.crossVectors(up, e1); const k = Math.max(0, 1 - h / 45) * p;
    for (const d of dust) { d.l += dtR * (.7 + .5 * Math.sin(d.a * 9)); if (d.l > 1) { d.l = 0; d.a = Math.random() * 7; d.k = k; } d.visible = d.k > .01 && h < 200; if (d.visible) { const r = 2 + d.l * 34; d.position.copy(up).multiplyScalar(-h + .4 + d.l * 1.6).addScaledVector(e1, Math.cos(d.a) * r).addScaledVector(e2, Math.sin(d.a) * r); d.scale.setScalar(2 + d.l * 9); d.material.opacity = .5 * d.k * (1 - d.l) * Math.min(1, d.l * 6) * (.15 + lit); } }
    R.render(sc, cam);
  } };
};
