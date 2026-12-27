// Trees that grow: a trunk that forks into limbs, boughs and twigs, with a spray of leaves on every twig.
// Near trees are real geometry. Far ones are pictures of the same tree, taken from 64 sides when the page starts.
import * as T from 'three';
import { rnd, reseed, rgb } from './geo.js';
import { frond, keepLeaves, picture } from './surfaces.js';

const PI = Math.PI, range = n => Array.from({ length: n }, (_, i) => i), V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 0, 1), lerp = (a, b, t) => a + (b - a) * t;
export const WIND = { t: { value: 0 }, gust: { value: 1 } };

// ---- leaf pictures: a spray that grows from the middle of the lower edge -------------------------
function blade(x, u, v, a, l, w, hue, sat, light, R, vein = true) { // one leaf, lit from the upper left, darker on its lower half
  x.save(); x.translate(u, v); x.rotate(a); const half = (s, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .22, s * w * .95, l * .62, s * w * .85, l, s * l * .02); x.quadraticCurveTo(l * .5, 0, 0, 0); x.fill(); };
  const lit = Math.cos(a + .9) > 0 ? 1 : -1, h = hue + (R() - .5) * 12, g = x.createLinearGradient(0, 0, l, 0); g.addColorStop(0, `hsl(${h} ${sat}% ${light * .72}%)`); g.addColorStop(.5, `hsl(${h} ${sat}% ${light}%)`); g.addColorStop(1, `hsl(${h - 6} ${sat}% ${light * 1.12}%)`);
  half(-lit, g); const d = x.createLinearGradient(0, 0, l, 0); d.addColorStop(0, `hsl(${h + 4} ${sat}% ${light * .5}%)`); d.addColorStop(1, `hsl(${h + 2} ${sat}% ${light * .78}%)`); half(lit, d);
  if (vein) { x.strokeStyle = `hsla(${h - 18} ${sat * .7}% ${light * 1.7}% / .6)`; x.lineWidth = Math.max(1, w * .09); x.beginPath(); x.moveTo(0, 0); x.lineTo(l * .94, 0); x.stroke(); if (w > 9) { x.lineWidth = .8; x.strokeStyle = `hsla(${h - 10} ${sat * .7}% ${light * 1.5}% / .35)`; for (let i = 1; i < 7; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(l * i * .125, 0); x.lineTo(l * (i * .125 + .1), s * w * .5 * Math.sin(i / 7 * PI)); x.stroke(); } } } x.restore();
}
const SPRAY = {
  mango: (x, w, R) => { const t = []; for (let i = 0; i < 46; i++) { const k = Math.pow(i / 46, .85), s = i % 2 ? 1 : -1, y = w * (.97 - .7 * k), a = -PI / 2 + s * (1.5 - .95 * k) + (R() - .5) * .75; t.push([w / 2 + (R() - .5) * w * .16 + s * w * .05 * k, y, a, w * (.27 + R() * .13), w * (.034 + R() * .014), R()]); } x.strokeStyle = '#5d4b30'; x.lineCap = 'round'; for (const [dx, y1] of [[0, .2], [-.16, .42], [.17, .38]]) { x.lineWidth = w * .012; x.beginPath(); x.moveTo(w / 2, w); x.quadraticCurveTo(w / 2, w * .75, w * (.5 + dx), w * y1); x.stroke(); } t.forEach(([u, v, a, l, b, r], i) => blade(x, u, v, a, l, b, r > .93 ? 58 : 92, r > .93 ? 50 : 44, 21 + i / 46 * 15 + R() * 5, R)); },
  oval: (x, w, R) => { x.strokeStyle = '#5b4a33'; x.lineWidth = w * .01; const stems = range(8).map(i => { const a = -PI / 2 + (i - 3.5) * .33 + (R() - .5) * .14, l = w * (.6 + R() * .3 - Math.abs(i - 3.5) * .035), e = [w / 2 + Math.cos(a) * l, w * .98 + Math.sin(a) * l]; x.beginPath(); x.moveTo(w / 2, w * .99); x.lineTo(...e); x.stroke(); return [a, l]; }); stems.forEach(([a, l], j) => { for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const d = l * (.2 + .8 * k / 9); blade(x, w / 2 + Math.cos(a) * d, w * .98 + Math.sin(a) * d, a + s * (.95 - .06 * k) + (R() - .5) * .3, w * (.115 + R() * .04), w * .03, 96, 40, 21 + j % 3 * 4 + R() * 9, R, false); } }); },
  fine: (x, w, R, red) => { const stem = [];for (let i = 0; i < 11; i++) { const a = -PI / 2 + (i - 5) * .26 + (R() - .5) * .16, l = w * (.62 + R() * .3 - Math.abs(i - 5) * .03); stem.push([a, l]); } for (const [j, [a, l]] of stem.entries()) { for (let k = 0; k < 15; k++) for (const s of [-1, 1]) { const d = l * (.14 + .86 * k / 15), u = w / 2 + Math.cos(a) * d, v = w * .98 + Math.sin(a) * d, b = a + s * (1.05 - .02 * k), q = w * (.075 + .03 * Math.sin(k / 15 * PI)), g = 22 + j % 3 * 4 + R() * 9, h = 90 + R() * 10, C = Math.cos(b), S = Math.sin(b); x.strokeStyle = `hsl(${h - 14} 34% ${g * .8}%)`; x.lineWidth = w * .0025; x.beginPath(); x.moveTo(u, v); x.lineTo(u + C * q, v + S * q); x.stroke(); for (let m = 1; m < 14; m++) { const e = q * m / 13, L = w * (.0165 - .006 * Math.abs(m / 13 - .45)); for (const f of [-1, 1]) { x.fillStyle = `hsl(${h} 42% ${g * (f * s > 0 ? 1.12 : .86)}%)`; x.beginPath(); x.ellipse(u + C * e + Math.cos(b + f * 1.05) * L * .5, v + S * e + Math.sin(b + f * 1.05) * L * .5, L * .56, L * .2, b + f * 1.05, 0, 6.3); x.fill(); } } } } x.setLineDash([]);
    if (red) for (let i = 0; i < 62; i++) { const a = -PI / 2 + (R() - .5) * 2.3, d = w * (.3 + R() * .6), u = w / 2 + Math.cos(a) * d, v = w * .98 + Math.sin(a) * d; for (let p = 0; p < 5; p++) { x.save(); x.translate(u, v); x.rotate(p * 1.257 + R()); x.fillStyle = `hsl(${4 + R() * 14} ${78 + R() * 14}% ${38 + R() * 16}%)`; x.beginPath(); x.ellipse(w * .021, 0, w * .022, w * .012, 0, 0, 6.3); x.fill(); x.restore(); } } },
  scale: (x, w, R) => { for (let i = 0; i < 230; i++) { const k = i / 230, a = -PI / 2 + (R() - .5) * (1.7 - .7 * k), d = w * (.92 * Math.sqrt(1 - k * .92)), u = w / 2 + Math.cos(a) * d * .82 * (1 - .1 * R()), v = w * .99 + Math.sin(a) * d; x.strokeStyle = `hsl(${98 + R() * 14} ${34 + R() * 8}% ${15 + k * 15 + R() * 8}%)`; x.lineWidth = w * .013; x.lineCap = 'round'; const l = w * (.06 + R() * .05); x.beginPath(); x.moveTo(u, v); x.lineTo(u + Math.cos(a) * l, v + Math.sin(a) * l); for (const s of [-1, 1]) { x.moveTo(u, v); x.lineTo(u + Math.cos(a + s * .6) * l * .72, v + Math.sin(a + s * .6) * l * .72); } x.stroke(); } },
};
const spray = (kind, red) => keepLeaves(picture(kind === 'fine' ? 1024 : 512, kind === 'fine' ? 1024 : 512, (x, w) => { let s = 77 + kind.length * 31; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; x.clearRect(0, 0, w, w); SPRAY[kind](x, w, R, red); }));

// ---- growing -----------------------------------------------------------------------------------
class Mesh3 { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; } get(extra) { const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); g.setIndex(this.i); if (extra) extra(g); return g; } }
function tube(W, pts, radii, seg, tint) { // a bent, tapering tube
  let side = null; const base = W.p.length / 3; let run = 0;
  pts.forEach((p, k) => { const d = (pts[k + 1] || p).clone().sub(pts[k - 1] || p).normalize(); if (!side) side = Math.abs(d.z) > .9 ? V(1, 0, 0) : UP.clone(); side = side.clone().addScaledVector(d, -side.dot(d)).normalize(); const o = d.clone().cross(side); if (k) run += p.distanceTo(pts[k - 1]);
    for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * PI, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(o, Math.sin(a)); W.p.push(p.x + n.x * radii[k], p.y + n.y * radii[k], p.z + n.z * radii[k]); W.n.push(n.x, n.y, n.z); W.u.push(i / seg * Math.max(.5, Math.round(radii[0] * 6.28 / 1.1)) * 1.1, run); const l = tint * Math.min(1, .62 + p.z * .16); W.c.push(l, l * .98, l * .94); } });
  for (let k = 1; k < pts.length; k++) for (let i = 0; i < seg; i++) { const a = base + (k - 1) * (seg + 1) + i, b = a + seg + 1; W.i.push(a, a + 1, b + 1, a, b + 1, b); }
}
export function growTree(o) {
  reseed(o.seed); const W = new Mesh3(), twigs = [], max = o.kids.length;
  const branch = (p, d, len, r, level, phase) => {
    const n = [o.steps || 7, 6, 4, 3][level] || 3, pts = [p.clone()], rad = [r], dir = d.clone(); let at = p.clone();
    for (let i = 1; i <= n; i++) { const w = o.wander[level] ?? .2; dir.x += (rnd() - .5) * w; dir.y += (rnd() - .5) * w; dir.z += (rnd() - .5) * w * .7 + (o.lift[level] ?? 0) / n; dir.normalize(); at = at.clone().addScaledVector(dir, len / n); pts.push(at); rad.push(Math.max(.006, r * (1 - (o.taper ?? .72) * (i / n)))); }
    if (level === 0) { rad[0] = r * 1.75; pts.splice(1, 0, p.clone().lerp(pts[1], .28)); rad.splice(1, 0, r * 1.12); } const end = rad[rad.length - 1]; if (level < 2) { pts.push(at.clone().addScaledVector(dir, end * .55), at.clone().addScaledVector(dir, end * .85)); rad.push(end * .72, .008); }
    if (r > .012 || level < 2) tube(W, pts, rad, [10, 7, 5, 3][level] || 3, .9 + rnd() * .2);
    if (level >= max) { twigs.push({ pts, dir: dir.clone(), len }); return; }
    const m = Math.round(o.kids[level] * (level ? .75 + rnd() * .5 : 1)), from = o.from[level]; if (level < 2) { pts.length -= 2; rad.length -= 2; }
    for (let k = 0; k < m; k++) {
      const lead = level < 2 && k === m - 1 && m < 12, t = m === 1 || lead ? 1 : from + (1 - from) * Math.pow((k + .5 * rnd()) / (m - .5), o.pack?.[level] ?? 1), f = Math.min(pts.length - 1.001, t * (pts.length - 1)), i = Math.floor(f), q = pts[i].clone().lerp(pts[i + 1], f - i), axis = pts[i + 1].clone().sub(pts[i]).normalize(), az = phase + k * 2.39996 + (rnd() - .5) * .5, sp = (Array.isArray(o.spread[level]) ? lerp(...o.spread[level], t) : o.spread[level]) * (lead ? .3 : .85 + rnd() * .3);
      const s = (Math.abs(axis.z) > .95 ? V(1, 0, 0) : UP.clone()).cross(axis).normalize(), u = axis.clone().cross(s), nd = axis.clone().multiplyScalar(Math.cos(sp)).addScaledVector(s, Math.sin(sp) * Math.cos(az)).addScaledVector(u, Math.sin(sp) * Math.sin(az)).normalize(); if (level && nd.z < (o.low ?? -.35)) nd.z = Math.abs(nd.z) * .4;
      branch(q, nd.normalize(), len * (Array.isArray(o.ratio[level]) ? lerp(...o.ratio[level], t) : o.ratio[level]) * (.8 + rnd() * .4), Math.max(.007, lerp(rad[0] / (level ? 1 : 1.75), rad[rad.length - 1], t) * (lead ? .96 : o.thin?.[level] ?? .62)), level + 1, az);
    }
  };
  branch(V(0, 0, -.12), V(o.lean ?? .03, .02, 1).normalize(), o.trunk, o.girth, 0, rnd() * 6);
  // the crown's middle and reach, to shade leaves that sit deep inside
  const box3 = new T.Box3(); for (const t of twigs) box3.expandByPoint(t.pts[t.pts.length - 1]); const mid = box3.getCenter(V(0, 0, 0)), size = box3.getSize(V(0, 0, 0)).multiplyScalar(.5), L = new Mesh3(), tint = rgb(o.tint || '#ffffff').map(v => v * (o.glow || 1)); mid.z = lerp(box3.min.z, box3.max.z, .38);
  for (const t of twigs) { const hue = .9 + rnd() * .22; for (let k = 0; k < o.leaves; k++) {
    const f = (o.leaves === 1 ? .75 : .25 + .75 * k / (o.leaves - 1)) * (t.pts.length - 1), i = Math.min(t.pts.length - 2, Math.floor(f)), p = t.pts[i].clone().lerp(t.pts[i + 1], f - i), out = p.clone().sub(mid).divide(size); const depth = Math.min(1, out.length()); out.normalize();
    const d = t.dir.clone().multiplyScalar(.9).add(V((rnd() - .5) * 1.5, (rnd() - .5) * 1.5, (rnd() - .5) * 1.1 + (o.droop ?? 0))).addScaledVector(out, .55).normalize(), s = V(rnd() - .5, rnd() - .5, rnd() - .5).cross(d).normalize(), h = o.size * (.75 + rnd() * .5), nn = s.clone().cross(d); if (nn.dot(out) + nn.z * .8 < 0) nn.negate();
    const soft = out.clone().multiply(V(1, 1, .9)).add(V(0, 0, .35)).normalize().lerp(nn, .38).normalize(), ao = lerp(.34, 1, Math.pow(Math.min(1, Math.max(0, (depth - .25) / .7)), 1.25)) * lerp(.62, 1.08, Math.min(1, Math.max(0, (p.z - box3.min.z) / (size.z * 2)))), v = L.p.length / 3, base = p.clone().addScaledVector(d, -h * .12);
    for (const [a, b] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { const bend1 = (o.arch ?? .16) * b * b * h; L.p.push(base.x + (s.x * a + d.x * b) * h + nn.x * -bend1 * .2, base.y + (s.y * a + d.y * b) * h, base.z + (s.z * a + d.z * b) * h - bend1); L.n.push(soft.x, soft.y, soft.z); L.u.push(a + .5, b); const q = ao * hue; L.c.push(tint[0] * q * (.95 + .1 * rnd()), tint[1] * q, tint[2] * q * .96); } L.i.push(v, v + 1, v + 2, v, v + 2, v + 3);
  } }
  return { leaf: L.get(), wood: W.get(), twigs: twigs.length };
}
// a coconut palm: ringed trunk with a slight bow, arching fronds folded along the rib, a few nuts
function growPalm() {
  reseed(29); const W = new Mesh3(), L = new Mesh3(), top = V(.32, 0, 6.5), at = t => V(.32 * t * t, 0, 6.5 * t - .1); tube(W, range(19).map(i => at(i / 18)), range(19).map(i => (i ? .15 - .045 * i / 18 : .27) * (i % 2 ? 1.05 : .97)), 10, 1.05);
  for (const i of range(26)) { const a = i * 2.39996, up = 1.25 - i * .088 + (rnd() - .5) * .1, len = 3.1 - Math.abs(i - 9) * .035, dir = V(Math.cos(a), Math.sin(a), 0), sd = V(-dir.y, dir.x, 0), n = 8, v0 = L.p.length / 3, old = i > 21; for (const k of range(n + 1)) { const t = k / n, r = len * (t - .16 * t * t * (1.2 - up)), z = Math.sin(up) * len * t - t * t * (1.15 + .55 * (1.3 - up)), w = .46 * Math.sin(PI * (.12 + .8 * t)), c = top.clone().addScaledVector(dir, r * Math.max(.25, Math.cos(up * .7))).add(V(0, 0, z)), q = (.55 + .5 * t) * (old ? .8 : 1); for (const [s, u] of [[-1, 0], [0, .5], [1, 1]]) { const f = c.clone().addScaledVector(sd, s * w); f.z -= Math.abs(s) * w * (.45 + .4 * t); L.p.push(f.x, f.y, f.z); const nn = V(dir.x * .35 + sd.x * s * .55, dir.y * .35 + sd.y * s * .55, .8).normalize(); L.n.push(nn.x, nn.y, nn.z); L.u.push(u, t); L.c.push(q * (old ? 1.5 : 1), q * (old ? 1.05 : 1), q * .9); } if (k) { const v = v0 + k * 3; for (const j of [0, 1]) L.i.push(v - 3 + j, v - 2 + j, v + 1 + j, v - 3 + j, v + 1 + j, v + j); } } }
  for (const i of range(7)) { const a = i * .9, c = top.clone().add(V(Math.cos(a) * .24, Math.sin(a) * .24, -.18 - i % 2 * .1)); tube(W, [c.clone().add(V(0, 0, .13)), c.clone().add(V(0, 0, .06)), c.clone().add(V(0, 0, -.06)), c.clone().add(V(0, 0, -.13))], [.02, .11, .11, .02], 7, .75); }
  return { leaf: L.get(), wood: W.get(), twigs: 26 };
}
export const KINDS = {
  palm: { palm: true },
  mango: { spray: 'mango', seed: 31, trunk: 3.3, girth: .27, taper: .42, kids: [6, 6, 4], from: [.62, .28, .25], spread: [[1.02, .42], .85, .8], ratio: [[1.18, 1.02], .52, .56], lift: [.1, .3, -.12], wander: [.3, .34, .4], thin: [.6, .55, .5], leaves: 7, size: 1.12, droop: -.35, arch: .22, tint: '#ffffe2', glow: 1.5 },
  slim: { spray: 'oval', seed: 12, trunk: 8.4, girth: .16, taper: .8, steps: 9, kids: [22, 5], from: [.3, .25], pack: [.92], spread: [[1.15, .5], .8], ratio: [[.27, .13], .5], lift: [.02, .3], wander: [.12, .3, .4], thin: [.34, .5], leaves: 7, size: .92, droop: -.18, tint: '#ffffe4', glow: 1.5 },
  rain: { spray: 'fine', seed: 57, trunk: 4.1, girth: .46, taper: .36, kids: [6, 6, 5], from: [.66, .34, .3], spread: [[1.12, .62], .72, .74], ratio: [[1.75, 1.45], .5, .5], lift: [.05, .32, .05], wander: [.3, .32, .4], thin: [.58, .55, .5], leaves: 5, size: 1.5, droop: .12, arch: .1, tint: '#fdffde', glow: 1.55 },
  flame: { spray: 'fine', red: true, seed: 83, trunk: 2.7, girth: .24, taper: .4, kids: [6, 5, 4], from: [.62, .32, .3], spread: [[1.1, .55], .74, .74], ratio: [[1.3, 1.1], .52, .52], lift: [.05, .3, .02], wander: [.3, .34, .4], thin: [.6, .55, .5], leaves: 6, size: 1.12, droop: .1, arch: .1, tint: '#ffffff', glow: 1.25 },
  debdaru: { spray: 'mango', seed: 19, trunk: 11.6, girth: .15, taper: .86, steps: 10, kids: [58], from: [.12], spread: [[1.75, 1.1]], ratio: [[.115, .05]], lift: [0, -.5], low: -2, wander: [.04, .2], thin: [.24], leaves: 6, size: .92, droop: -1.1, arch: .3, tint: '#f4ffdc', glow: 1.35 },
  thuja: { spray: 'scale', seed: 9, trunk: 3.7, girth: .055, taper: .85, kids: [150], from: [.03], pack: [1.05], spread: [[1.2, .22]], ratio: [[.2, .035]], lift: [0, .8], low: -2, wander: [.02, .16], thin: [.3], leaves: 4, size: .5, droop: .7, arch: 0, tint: '#fbffe0', glow: 1.6 },
};

// ---- materials ------------------------------------------------------------------------------------
const GLOW = `#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= 1.5;
#if NUM_DIR_LIGHTS > 0
{ float back = clamp(dot(-normal, directLight.direction) * .5 + .5, 0., 1.), thru = pow(clamp(dot(-geometryViewDir, directLight.direction), 0., 1.), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * vec3(.36, .42, .1) * (.2 * back + .75 * thru);
  vec3 hv = normalize(directLight.direction + geometryViewDir); reflectedLight.directSpecular += directLight.color * .055 * SHEEN * pow(clamp(dot(sparkle, hv), 0., 1.), 22.); }
#endif`;
export function leafy(map, sway = 1, o = {}) {
  const m = new T.MeshLambertMaterial({ map, vertexColors: true, alphaTest: .4, side: T.DoubleSide, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { windT: WIND.t, gust: WIND.gust });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float windT, gust;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
{ vec3 o = instanceMatrix[3].xyz; float g = min(transformed.z * transformed.z * .0016, .5) * gust * ${sway.toFixed(2)}, a = windT * .9 + o.x * .11 + o.y * .07; transformed.x += g * (sin(a) + .35 * sin(a * 2.7 + position.y)); transformed.y += g * .7 * cos(a * .8 + 1.); transformed += .02 * (.35 + uv.y) * gust * ${sway.toFixed(2)} * sin(windT * 4.1 + position.yzx * 3.1 + o.x); }
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
{ float nr = length(vViewPosition); if (nr < 3.4 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > smoothstep(1., 3.4, nr)) discard; }`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; vec3 sparkle = normalize(normal + (diffuseColor.rgb - .16) * vec3(3., -2.2, 1.5));').replace('#include <lights_fragment_end>', GLOW.replace('SHEEN', (o.sheen ?? 1).toFixed(2)));
  }; m.customProgramCacheKey = () => 'leaf' + sway + (o.sheen ?? 1); return m;
}
// ---- pictures of whole trees ------------------------------------------------------------------------
const N = 8, HEMI = `vec3 hemi(vec2 g){ vec2 e = g * 2. - 1.; vec3 d = vec3((e.x + e.y) * .5, (e.x - e.y) * .5, 0.); d.z = 1. - abs(d.x) - abs(d.y); return normalize(d); }`;
const side8 = (i, j) => { const u = i / (N - 1) * 2 - 1, v = j / (N - 1) * 2 - 1, x = (u + v) / 2, y = (u - v) / 2; return V(x, y, 1 - Math.abs(x) - Math.abs(y)).normalize(); };
export class Snapshot {
  constructor(renderer, parts, px = 128) { // parts: [geometry, map or null, flat colour]
    const ball = new T.Box3(); for (const [g] of parts) { g.computeBoundingBox(); ball.union(g.boundingBox); } const s = ball.getSize(V(0, 0, 0)); this.mid = V(0, 0, (ball.min.z + ball.max.z) / 2); this.r = Math.hypot(Math.max(s.x, s.y) * .5, s.z / 2) * 1.01; const { mid, r } = this;
    const scene = new T.Scene(), cam = new T.OrthographicCamera(-r, r, r, -r, .01, r * 4), mats = [0, 1].map(k => parts.map(([, map, tint]) => new T.ShaderMaterial({ side: T.DoubleSide, vertexColors: true, uniforms: { map: { value: map }, tint: { value: new T.Color(tint || '#ffffff') } }, vertexShader: 'varying vec2 q; varying vec3 n, c; void main(){ q = uv; n = normal; c = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D map; uniform vec3 tint; varying vec2 q; varying vec3 n, c; void main(){ vec4 t = ${map ? 'texture2D(map, q)' : 'vec4(1.)'}; if (t.a < .4) discard; gl_FragColor = ${k ? 'vec4(normalize(n) * .5 + .5, 1.)' : 'vec4(sqrt(clamp(t.rgb * c * tint, 0., 1.)), 1.)'}; }` })));
    const bodies = parts.map(([g]) => { const m = new T.Mesh(g); m.frustumCulled = false; scene.add(m); return m; }), keep = { t: renderer.getRenderTarget(), c: renderer.getClearColor(new T.Color()), a: renderer.getClearAlpha(), s: renderer.shadowMap.autoUpdate }; renderer.setClearColor('#000000', 0); renderer.shadowMap.autoUpdate = false;
    this.maps = [0, 1].map(k => { const t = new T.WebGLRenderTarget(N * px, N * px, { samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); t.texture.anisotropy = 4; bodies.forEach((b, i) => { b.material = mats[k][i]; }); t.scissorTest = true;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = side8(i, j), right = Math.abs(d.z) > .999 ? V(1, 0, 0) : UP.clone().cross(d).normalize(), up = d.clone().cross(right); cam.position.copy(mid).addScaledVector(d, r * 2); cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, d)); cam.updateMatrixWorld(); t.viewport.set(i * px, j * px, px, px); t.scissor.set(i * px, j * px, px, px); t.texture.generateMipmaps = (i === 0 && j === 0) || (i === N - 1 && j === N - 1); renderer.setRenderTarget(t); renderer.render(scene, cam); }
      return t.texture; });
    renderer.setRenderTarget(keep.t); renderer.setClearColor(keep.c, keep.a); renderer.shadowMap.autoUpdate = keep.s; mats.flat().forEach(m => m.dispose());
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.quad = g;
    const vert = s => { Object.assign(s.uniforms, { mid: { value: mid }, rad: { value: r }, pic: { value: this.maps[0] }, nor: { value: this.maps[1] } }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform vec3 mid; uniform float rad; varying vec2 vP; varying mat3 vT; ${HEMI}`).replace('#include <begin_vertex>', `vec3 transformed; { mat3 im = mat3(instanceMatrix); vec3 ic = (instanceMatrix * vec4(mid, 1.)).xyz; vec3 toEye = isOrthographic ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : cameraPosition - ic; vec3 dl = normalize(transpose(im) * toEye); dl.z = max(dl.z, 0.); dl /= abs(dl.x) + abs(dl.y) + dl.z;
  vec2 g = (vec2(dl.x + dl.y, dl.x - dl.y) * .5 + .5) * ${(N - 1).toFixed(1)}; vec2 jit = fract(instanceMatrix[3].xy * vec2(.713, .391)) - .5; vec2 fr = clamp(floor(g + .5 + jit * .5), 0., ${(N - 1).toFixed(1)}); vec3 fd = hemi(fr / ${(N - 1).toFixed(1)}), rt = abs(fd.z) > .999 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 0., 1.), fd)), up = cross(fd, rt); transformed = mid + (rt * position.x + up * position.y) * rad; vP = (fr + position.xy * .5 + .5) / ${N.toFixed(1)}; vT = mat3(viewMatrix) * im; }`); };
    const cut = `vec4 px4 = texture2D(pic, vP); { vec2 dx = dFdx(vP * ${(N * px).toFixed(1)}), dy = dFdy(vP * ${(N * px).toFixed(1)}); float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))); px4.a *= 1. + lod * .28; } if (px4.a < .42) discard;`;
    this.mat = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaToCoverage: false });
    this.mat.onBeforeCompile = s => { vert(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D pic, nor; varying vec2 vP; varying mat3 vT;').replace('#include <map_fragment>', `${cut} { vec3 c0 = texture2D(pic, vP).rgb / max(.02, texture2D(pic, vP).a); diffuseColor.rgb *= c0 * c0; }`).replace('#include <normal_fragment_begin>', 'vec4 n4 = texture2D(nor, vP); vec3 normal = normalize(vT * (n4.rgb / max(.02, n4.a) * 2. - 1.)); vec3 nonPerturbedNormal = normal; vec3 sparkle = normal;').replace('#include <lights_fragment_end>', GLOW.replace('SHEEN', '.3').replace('.2 * back + .75 * thru', '.24 * back + .16 * thru')); };
    this.depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); this.depth.onBeforeCompile = s => { vert(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D pic; varying vec2 vP;').replace('#include <map_fragment>', cut); };
    this.mat.customProgramCacheKey = () => 'snap'; this.depth.customProgramCacheKey = () => 'snapdepth';
  }
}
// ---- a stand of trees: near ones whole, far ones as pictures ------------------------------------------
// parts: [geometry, material, tinted]; spots: x, y, size, lean, tint
const tilt = new T.Quaternion(), YY = V(0, 1, 0);
export function stand(scene, parts, snap, spots, dist, most = 150) {
  const M = new T.Matrix4(), Q = new T.Quaternion(), n = spots.length, near = Math.min(most, n), ball = new T.Sphere(V(0, 0, 0), 2400);
  const list = spots.map(s => { const v = .84 + rnd() * .3, t = s[4] || [1, 1, 1], w = rnd(); Q.setFromAxisAngle(UP, rnd() * 6.28); if (s[3]) Q.premultiply(tilt.setFromAxisAngle(YY, s[3])); return { x: s[0], y: s[1], m: M.compose(V(s[0], s[1], s[5] || 0), Q, V(s[2], s[2], s[2] * (.9 + rnd() * .22))).toArray(), c: [v * (.86 + w * .3) * t[0], v * t[1], v * (.82 + (1 - w) * .22) * t[2]], d: 0 }; });
  const make = (g, mat, count, tinted) => { const m = new T.InstancedMesh(g, mat, count); m.setColorAt(0, new T.Color(1, 1, 1)); m.instanceColor.array.fill(1); m.castShadow = m.receiveShadow = true; m.boundingSphere = ball; m.frustumCulled = false; m.userData.tinted = tinted; scene.add(m); return m; };
  const close = parts.map(([g, mat, tinted]) => make(g, mat, near, tinted)), off = make(snap.quad, snap.mat, n, true); off.customDepthMaterial = snap.depth; off.receiveShadow = false; let last = null;
  return eye => {
    if (last && last.distanceToSquared(eye) < 16) return false; last = eye.clone(); const put = (m, i, s) => { m.instanceMatrix.array.set(s.m, i * 16); if (m.userData.tinted) m.instanceColor.array.set(s.c, i * 3); }; let a = 0, b = 0; const cand = [];
    for (const s of list) { s.d = Math.hypot(s.x - eye.x, s.y - eye.y, eye.z * .9); if (s.d < dist) cand.push(s); else put(off, b++, s); } if (cand.length > near) cand.sort((p, q) => p.d - q.d); for (const s of cand) { if (a < near) { for (const m of close) put(m, a, s); a++; } else put(off, b++, s); }
    for (const m of close) { m.count = a; m.visible = a > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } off.count = b; off.visible = b > 0; off.instanceMatrix.needsUpdate = off.instanceColor.needsUpdate = true; return true;
  };
}
// every kind of tree, ready to plant
export function nursery(renderer, surf) {
  const out = { bark: surf.bark }; for (const [id, o] of Object.entries(KINDS)) { const map = o.palm ? frond() : spray(o.spray, o.red), t = o.palm ? growPalm() : growTree(o), mat = leafy(map, id === 'thuja' ? .5 : 1, { sheen: o.spray === 'mango' ? 1.3 : .6 }); out[id] = { parts: [[t.leaf, mat, true], [t.wood, surf.bark, false]], snap: new Snapshot(renderer, [[t.leaf, map], [t.wood, null, '#8d7d68']], id === 'mango' || id === 'rain' ? 160 : 128), leaf: mat, twigs: t.twigs }; }
  return out;
}
