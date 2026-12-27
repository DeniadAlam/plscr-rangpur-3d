// Rain, fireflies, birds and kites, the sounds of the day and the night, the framed picture, and the map.
import * as T from 'three';

const $ = id => document.getElementById(id), PI = Math.PI, R = Math.random, range = n => Array.from({ length: n }, (_, i) => i), far = 1e5;
const cloud = (g, r = far) => { g.boundingSphere = new T.Sphere(new T.Vector3(), r); return g; };

export function weather(scene, surf, sky, phone) {
  const n = phone ? 2400 : 7000, B = 26, H = 15, p = new Float32Array(n * 6), e = new Float32Array(n * 4), U = { t: sky.U.t, much: { value: 0 }, tone: { value: new T.Color(.7, .76, .82) } };
  for (let i = 0; i < n; i++) { const a = [R() * B, R() * B, R() * H], v = .8 + R() * .5; p.set([...a, ...a], i * 6); e.set([0, v, 1, v], i * 4); }
  const g = cloud(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('drop', new T.BufferAttribute(e, 2));
  const drops = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 drop; uniform float t, much; varying float a; void main(){ vec3 b = vec3(${B}., ${B}., ${H}.), q = position; q.z -= t * 12. * drop.y; q.x += t * 1.4; q = mod(q - cameraPosition + b * .5, b) - b * .5; float d = length(q); a = much * smoothstep(${B / 2}., 3., d) * smoothstep(.5, 1.6, d) * (1. - drop.x * .6); q += cameraPosition + vec3(-.04, 0., .36) * drop.x; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
    fragmentShader: 'uniform vec3 tone; varying float a; void main(){ gl_FragColor = vec4(tone, a * .5); }' })); drops.visible = false; scene.add(drops);
  // splashes on the ground close by
  const m = phone ? 260 : 700, sp = new Float32Array(m * 3); for (let i = 0; i < m; i++) sp.set([R() * 18, R() * 18, R()], i * 3); const sg = cloud(new T.BufferGeometry()); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
  const splash = new T.Points(sg, new T.ShaderMaterial({ uniforms: { ...U, big: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: 'uniform float t, much, big; varying float k; float h(float n){ return fract(sin(n) * 43758.5453); } void main(){ float c = t * 2.6 + position.z * 7., i = floor(c); k = fract(c); vec2 q = position.xy + vec2(h(i + position.x), h(i * 1.7 + position.y)) * 18.; q = mod(q - cameraPosition.xy + 9., 18.) - 9.; vec4 v = viewMatrix * vec4(cameraPosition.xy + q, .17, 1.); gl_Position = projectionMatrix * v; gl_PointSize = big * (20. + 90. * k) / max(1., -v.z); k = (1. - k) * much * smoothstep(9., 3., length(q)); }',
    fragmentShader: 'uniform vec3 tone; varying float k; void main(){ vec2 q = (gl_PointCoord - .5) * vec2(2., 4.); float r = length(q); if (r > 1.) discard; gl_FragColor = vec4(tone, k * .5 * smoothstep(.45, .85, r)); }' })); splash.visible = false; scene.add(splash);
  const soak = ['concrete', 'asphalt', 'pave', 'gtile', 'tile', 'roof', 'plaza', 'brickkerb', 'soil', 'granite', 'eid', 'court', 'marble'].map(k => [surf[k], surf[k].roughness, k === 'soil' || k === 'eid' ? .6 : k === 'roof' ? .3 : .16]);
  let wet = -1;
  return { drops, tick(ratio, day, eyeZ, still) {
    const r = sky.weather.rain; if (Math.abs(r - wet) > .004) { wet = r; for (const [mat, dry, low] of soak) { mat.roughness = dry + (low - dry) * r; mat.color.setScalar(1 - .42 * r); mat.envMapIntensity = 1 + .35 * r; } }
    U.much.value = r; drops.visible = r > .02 && !still; splash.visible = r > .02 && eyeZ < 9 && !still; splash.material.uniforms.big.value = ratio * 1.1; U.tone.value.setRGB(.7, .76, .82).multiplyScalar(.16 + .84 * day);
  } };
}

export function creatures(scene, sky, phone) {
  // fireflies over the grass after dark
  const spots = [[-24, 38, -57, -39, 90], [98, 165, -92, -34, 200], [165, 215, -92, -50, 60], [130, 236, 0, 34, 150], [96, 126, -8, 14, 60], [74, 82, -16, 20, 40], [-26, 30, -36, -30, 40]], n = spots.reduce((a, s) => a + s[4], 0), fp = new Float32Array(n * 3), fk = new Float32Array(n * 2); let i = 0;
  for (const [x0, x1, y0, y1, k] of spots) for (let j = 0; j < k; j++, i++) { fp.set([x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), .4 + R() * R() * 3], i * 3); fk.set([R() * 6.28, .7 + R() * .8], i * 2); }
  const fg = cloud(new T.BufferGeometry()); fg.setAttribute('position', new T.BufferAttribute(fp, 3)); fg.setAttribute('kind', new T.BufferAttribute(fk, 2)); const FU = { t: sky.U.t, on: { value: 0 }, big: { value: 1 } };
  const flies = new T.Points(fg, new T.ShaderMaterial({ uniforms: FU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'attribute vec2 kind; uniform float t, on, big; varying float k; void main(){ vec3 q = position + vec3(sin(t * .5 * kind.y + kind.x), cos(t * .4 * kind.y + kind.x * 2.), .35 * sin(t * .8 + kind.x * 3.)) * 1.3; k = on * pow(max(0., sin(t * 1.5 * kind.y + kind.x * 5.)), 2.); vec4 v = viewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * v; gl_PointSize = big * clamp(190. / -v.z, 3.4, 30.); k *= smoothstep(150., 40., -v.z); }',
    fragmentShader: 'varying float k; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; gl_FragColor = vec4(vec3(1.7, 2.3, .5) * k * (exp(-r * r * 18.) * 3. + pow(1. - r, 3.) * .7), 1.); }' })); flies.visible = false; scene.add(flies);
  // birds: flocks that circle over the roofs, and white egrets in a line above the lake
  const v = [], w = [], tri = (...q) => { for (const [x, y, z] of q) { v.push(x, y, z); w.push(Math.abs(y)); } };
  tri([.34, 0, 0], [-.06, .05, .03], [-.06, -.05, .03]); tri([.34, 0, 0], [-.06, -.05, -.04], [-.06, .05, -.04]); tri([-.04, .05, 0], [-.04, -.05, 0], [-.42, .09, 0]); tri([-.04, -.05, 0], [-.42, -.09, 0], [-.42, .09, 0]);
  for (const s of [-1, 1]) { tri([.14, s * .03, .02], [.1, s * .42, .02], [-.12, s * .04, .02]); tri([-.12, s * .04, .02], [.1, s * .42, .02], [-.1, s * .4, .02]); tri([.1, s * .42, .02], [-.06, s * .86, .02], [-.1, s * .4, .02]); }
  const bg = new T.BufferGeometry(), nb = phone ? 26 : 44, kind = new Float32Array(nb * 3); bg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); bg.setAttribute('wing', new T.Float32BufferAttribute(w, 1)); const BU = { t: sky.U.t, light: { value: new T.Color() } };
  const birds = new T.InstancedMesh(bg, new T.ShaderMaterial({ uniforms: BU, side: T.DoubleSide, vertexShader: 'attribute float wing; attribute vec3 kind; uniform float t; varying float w; void main(){ vec3 q = position; float a = t * kind.y + kind.x, glide = smoothstep(-.2, .5, sin(t * .43 + kind.x * 2.)), f = sin(a) * mix(.25, 1., glide); q.z += wing * f * .75 - wing * wing * .1; q.y *= 1. - .22 * abs(f); w = kind.z; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(q, 1.); }',
    fragmentShader: 'uniform vec3 light; varying float w; void main(){ gl_FragColor = vec4(mix(vec3(.035), vec3(.86, .87, .84), w) * light, 1.); }' }), nb); birds.frustumCulled = false; scene.add(birds);
  const flocks = [[10, 20, 46, 60, 34], [-70, -90, 70, 52, 26], [110, -20, 52, 46, 30]], list = range(nb).map(j => { if (j < 7) return { egret: j }; const f = flocks[j % 3]; return { f, r: f[2] * (.8 + R() * .4), a: R() * .9 + (j % 3) * 2, z: f[4] + R() * 9, s: .85 + R() * .3 }; }); list.forEach((b, j) => kind.set([R() * 6, b.egret !== undefined ? 5 : 9 + R() * 4, b.egret !== undefined ? 1 : 0], j * 3)); bg.setAttribute('kind', new T.InstancedBufferAttribute(kind, 3));
  // paper kites in the afternoon, flown from the far side of the park
  const kites = new T.Group(), KM = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: .04 }), line = new T.LineBasicMaterial({ color: '#e9e6dc', transparent: true, opacity: .45 }), fleet = [[100, 63, 48, '#e23b32', '#f7c62f'], [120, 74, 60, '#2f6fd0', '#ffffff'], [84, 66, 38, '#2f9e5a', '#f7e04a'], [152, 72, 66, '#d6337a', '#f28c28'], [78, 156, 54, '#f28c28', '#2f3f8f']].map(([x, y, z, a, b], q) => {
    const pos = [], col = [], c = [a, b].map(h => new T.Color(h)), t3 = (k, ...pts) => { for (const o of pts) { pos.push(...o); col.push(c[k].r, c[k].g, c[k].b); } }; t3(0, [0, 0, .9], [-.8, 0, .1], [0, 0, .1]); t3(1, [0, 0, .9], [0, 0, .1], [.8, 0, .1]); t3(1, [-.8, 0, .1], [0, 0, -.75], [0, 0, .1]); t3(0, [.8, 0, .1], [0, 0, .1], [0, 0, -.75]); t3(0, [-.22, 0, -1.05], [.22, 0, -1.05], [0, 0, -.7]); for (let k = 0; k < 9; k++) t3(k % 2, [-.05, 0, -1.05 - k * .32], [.05, 0, -1.05 - k * .32], [.03 * (k % 2 ? 1 : -1), 0, -1.4 - k * .32]);
    const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g2.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g2.computeVertexNormals(); const m = new T.Mesh(g2, KM); m.scale.setScalar(1.5); const lg = cloud(new T.BufferGeometry()); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(25 * 3), 3)); const s = new T.Line(lg, line); kites.add(m, s); return { m, s, x, y, z, q };
  }); kites.visible = false; scene.add(kites);
  const M = new T.Matrix4(), Q = new T.Quaternion(), X = new T.Vector3(), S = new T.Vector3(), E = new T.Euler();
  return { flies, birds, kites, tick(t, hour, ratio) {
    const day = sky.cur.day, r = sky.weather.rain, k = sky.weather.mist; FU.on.value = Math.max(0, sky.cur.stars - .4) / .6 * (1 - r); FU.big.value = ratio; flies.visible = FU.on.value > .01;
    birds.visible = day > .25 && r < .5; if (birds.visible) { BU.light.value.copy(sky.cur.light).multiplyScalar(.3 + .75 * day); list.forEach((b, j) => { if (b.egret !== undefined) { const u = (t * 6.2 + 40) % 620, e = b.egret, side = e % 2 ? 1 : -1, row = Math.ceil(e / 2); X.set(330 - u + row * 2.3 + .4 * Math.sin(t * .5 + e), 10 + u * .16 + side * row * 1.9, 26 + Math.sin(t * .4 + e) * .7); E.set(0, 0, PI - .16); S.setScalar(1.25); } else { const a = b.a + t * .075 * b.s, w2 = 1 + .22 * Math.sin(t * .13 + b.a * 3); X.set(b.f[0] + b.r * w2 * Math.cos(a), b.f[1] + b.f[3] / b.f[2] * b.r * w2 * Math.sin(a), b.z + 3 * Math.sin(t * .22 + b.a * 5)); E.set(-.28, 0, a + PI / 2, 'ZXY'); S.setScalar(.8); } birds.setMatrixAt(j, M.compose(X, Q.setFromEuler(E), S)); }); birds.instanceMatrix.needsUpdate = true; }
    kites.visible = hour === 'afternoon' && r < .3 && k < .6; if (kites.visible) for (const f of fleet) { const a = t * .5 + f.q * 1.7, x = f.x - 26 + 5 * Math.sin(a * .7) + 2 * Math.sin(a * 2.3), y = f.y + 20 + 4 * Math.cos(a * .9), z = f.z + 4 * Math.sin(a * .8 + 1); f.m.position.set(x, y, z); f.m.rotation.set(-.5 + .1 * Math.sin(a * 3), .35 * Math.sin(a * 1.9), .7 + .25 * Math.sin(a)); const p2 = f.s.geometry.attributes.position; for (let j = 0; j < 25; j++) { const u = j / 24; p2.setXYZ(j, f.x + (x - f.x) * u, f.y + (y - f.y) * u, 1.4 + (z - 1.4) * u - 7 * Math.sin(PI * u) * (1 - u * .5)); } p2.needsUpdate = true; }
  } };
}

// Everything you hear is made here, note by note; nothing is recorded.
export class Sound {
  constructor() { this.on = false; this.next = { bird: 1, bell: 4, crow: 6 }; }
  async start() {
    if (!this.ctx) {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), n = c.sampleRate * 3; this.out = c.createGain(); this.out.gain.value = 0; const lim = c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination);
      const b = this.noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let a0 = 0, a1 = 0, a2 = 0; for (let i = 0; i < n; i++) { const w = R() * 2 - 1; a0 = .997 * a0 + w * .029; a1 = .985 * a1 + w * .032; a2 = .95 * a2 + w * .048; d[i] = (a0 + a1 + a2 + w * .05) * 1.4; } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); }
      const bed = (type, f, q) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = 3 - 2000 / c.sampleRate; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k).connect(g).connect(this.out); s.start(0, R() * 2); return g; };
      this.wind = bed('lowpass', 420, .3); this.rain = bed('highpass', 900, .2); this.rain2 = bed('bandpass', 420, .5); this.road = bed('lowpass', 170, .6);
      const chirr = (f, per, pulses, pan) => { const len = Math.round(c.sampleRate * per), q = c.createBuffer(1, len, c.sampleRate), x = q.getChannelData(0); for (let i = 0; i < len; i++) { const t = i / c.sampleRate, k = Math.floor(t / .034), u = (t % .034) / .034; x[i] = k < pulses ? Math.sin(2 * PI * f * t) * Math.pow(Math.sin(PI * u), 2) : 0; } const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = q; s.loop = true; g.gain.value = 0; p.pan.value = pan; s.connect(g).connect(p).connect(this.out); s.start(); return g; };
      this.night = [chirr(4350, .62, 5, -.5), chirr(5020, .81, 7, .6), chirr(3880, 1.37, 3, .1)];
      document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else if (this.on) c.resume(); });
    }
    await this.ctx.resume(); this.on = true; this.out.gain.setTargetAtTime(.8, this.ctx.currentTime, .4);
  }
  stop() { this.on = false; this.out?.gain.setTargetAtTime(0, this.ctx.currentTime, .12); }
  note(path, o = {}) { // path: [seconds, pitch] points; o: loud, type, pan, wobble
    const c = this.ctx, t = c.currentTime + (o.after || 0), a = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), end = path[path.length - 1][0]; a.type = o.type || 'sine'; a.frequency.setValueAtTime(path[0][1], t); for (const [s, f] of path.slice(1)) a.frequency.exponentialRampToValueAtTime(f, t + s);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.loud ?? .1, t + Math.min(.02, end * .3)); g.gain.setValueAtTime(o.loud ?? .1, t + end * .6); g.gain.linearRampToValueAtTime(0, t + end); p.pan.value = o.pan || 0; let last = a; if (o.soft) { const k = c.createBiquadFilter(); k.type = 'lowpass'; k.frequency.value = o.soft; a.connect(k); last = k; } last.connect(g).connect(p).connect(this.out); a.start(t); a.stop(t + end + .05);
  }
  strike(f, parts, loud, pan = 0, after = 0) { const c = this.ctx, t = c.currentTime + after, p = c.createStereoPanner(); p.pan.value = pan; p.connect(this.out); for (const [k, l, s] of parts) { const a = c.createOscillator(), g = c.createGain(); a.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * l, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + s); a.connect(g).connect(p); a.start(t); a.stop(t + s + .05); } }
  schoolBell() { if (!this.on) return; for (const i of range(6)) this.strike(690, [[1, 1, 2.2], [2.02, .6, 1.5], [2.74, .45, 1.1], [3.9, .3, .6], [5.3, .22, .4]], .16, 0, i * .44); }
  shutter() { if (this.on) { this.strike(1900, [[1, 1, .03], [2.3, .8, .02]], .12); this.strike(1500, [[1, 1, .04], [2.1, .8, .02]], .12, 0, .09); } }
  bird() {
    const pan = R() * 1.6 - .8, k = R(), l = .03 + R() * .05;
    if (k < .16) { const n = 3 + Math.floor(R() * 3); for (const i of range(n)) { const f = 760 + i * 45; this.note([[.0, f], [.12, f * 1.04], [.34, f * 1.62], [.44, f * 1.55]], { loud: l * 1.5, pan, after: i * .78 }); } } // the koel, higher each time
    else if (k < .6) { let t = 0; const base = 2300 + R() * 900; for (const i of range(4 + Math.floor(R() * 5))) { const f = base * [1, 1.19, 1.34, .9, 1.5][Math.floor(R() * 5)], d = .07 + R() * .13; this.note([[0, f], [d * .5, f * (1 + (R() - .4) * .25)], [d, f * (1 + (R() - .5) * .2)]], { loud: l, pan, after: t }); t += d + .04 + R() * .06; } } // the magpie-robin
    else { for (const i of range(2 + Math.floor(R() * 5))) { const f = 3700 + R() * 1200; this.note([[0, f * .8], [.03, f * 1.15], [.075, f * .78]], { loud: l * .8, pan, after: i * (.13 + R() * .05) }); } } // sparrows
  }
  crow() { const pan = R() * 1.4 - .7, f = 480 + R() * 60; for (const i of range(2 + Math.floor(R() * 2))) this.note([[0, f * .86], [.06, f * 1.08], [.3, f * .8]], { loud: .05, type: 'sawtooth', soft: 1700, pan, after: i * .46 }); }
  ring(loud, pan) { for (const i of range(2)) for (const j of range(4)) this.strike(2480 + j % 2 * 130, [[1, 1, .16], [1.52, .6, .12], [2.6, .35, .07]], loud, pan, i * .52 + j * .055); }
  tick(dt, o) { // o: day, rain, mist, eye, near the road, side
    if (!this.on) return; const t = this.ctx.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, t, .5), low = Math.max(.15, 1 - o.eye.z / 130), d = Math.abs(o.eye.x - 63), near = Math.max(0, 1 - Math.hypot(d, o.eye.z) / 70), dark = 1 - o.day;
    set(this.wind, .1 + Math.min(.35, o.eye.z / 260) + o.rain * .1); set(this.rain, o.rain * .5); set(this.rain2, o.rain * .5); set(this.road, near * .5); this.night.forEach((g, i) => set(g, dark > .5 ? (1 - o.rain) * low * [.05, .035, .028][i] : 0));
    const N = this.next; for (const k in N) N[k] -= dt; const awake = o.day > .3 && o.rain < .4;
    if (N.bird < 0) { N.bird = .7 + R() * 3.2 + o.mist * 2; if (awake) this.bird(); } if (N.crow < 0) { N.crow = 9 + R() * 16; if (awake) this.crow(); } if (N.bell < 0) { N.bell = 6 + R() * 12; if (near > .12) this.ring(.05 * near, Math.sin(o.side) * .8); }
  }
}

// The picture of the whole place from above, drawn once from the model itself
export function plan(renderer, scene, off, n) {
  const X0 = -418, Y0 = -250, S = 680, cam = new T.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 10, 900); cam.position.set(X0 + S / 2, Y0 + S / 2, 600); cam.up.set(0, 1, 0); cam.lookAt(X0 + S / 2, Y0 + S / 2, 0); cam.updateMatrixWorld();
  const a = new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, samples: 4 }), b = new T.WebGLRenderTarget(n, n), was = off.map(o => o.visible), old = renderer.getRenderTarget(), px = new Uint8Array(n * n * 4); off.forEach(o => { o.visible = false; });
  renderer.setRenderTarget(a); renderer.render(scene, cam); off.forEach((o, i) => { o.visible = was[i]; });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { t: { value: a.texture } }, depthTest: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ vec3 c = texture2D(t, v).rgb; c = c / (1. + c * .55) * 1.25; float g = max(0., c.g - max(c.r, c.b)); c += g * vec3(.24, -.05, .15); gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.); }' })), flat = new T.Scene(); flat.add(q); q.frustumCulled = false;
  renderer.setRenderTarget(b); renderer.render(flat, cam); renderer.readRenderTargetPixels(b, 0, 0, n, n, px); renderer.setRenderTarget(old); a.dispose(); b.dispose(); q.geometry.dispose(); q.material.dispose();
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n); for (let y = 0; y < n; y++) im.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); x.putImageData(im, 0, 0);
  return { canvas: c, to: (px1, py1) => [X0 + px1 * S, Y0 + (1 - py1) * S], from: (wx, wy) => [(wx - X0) / S, 1 - (wy - Y0) / S] };
}

// A print with a white border and the name of the school below it
export function print(source, title, line) {
  const W = Math.min(2000, Math.max(1200, source.width)), h = Math.round(W * source.height / source.width), b = Math.round(Math.min(W, h) * .035), foot = Math.round(Math.max(W * (h > W ? .15 : .062), 92)), c = document.createElement('canvas'); c.width = W + b * 2; c.height = h + b + foot + b; const x = c.getContext('2d');
  x.fillStyle = '#fbf8f1'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(source, b, b, W, h); x.textBaseline = 'middle'; const y = b + h + (foot + b) / 2; let s = Math.round(foot * .4); const one = `600 ${s}px 'Noto Serif Bengali','Hind Siliguri',serif`; x.font = one; let w = x.measureText(title).width; const wide = w < W * .62 || !line; if (w > W) { s = Math.floor(s * W / w); x.font = one.replace(/\d+px/, s + 'px'); }
  x.fillStyle = '#16223d'; x.textAlign = 'left'; x.fillText(title, b, wide ? y : y - s * .62); x.fillStyle = '#5a6478'; x.font = `500 ${Math.round(s * .74)}px 'Hind Siliguri',sans-serif`; if (wide) { x.textAlign = 'right'; x.fillText(line, b + W, y); } else x.fillText(line, b, y + s * .72);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .92));
}
