// Long iron fences. Near the visitor every bar is a real bar; further off the same bars are a picture on a
// clear sheet, so that thousands of thin bars stay calm in the distance.
import * as T from 'three';
import { take, rgb } from './geo.js';
import { rod } from './campus.js';

const range = n => Array.from({ length: n }, (_, i) => i), KINDS = new Map(), CLOSE = 58;
export const blocks = []; // where nobody walks through: [from, to]
// a bay is len metres long; bars: [[u, v, z], [u, v, z], thickness, colour], u along, v outwards (to the left of the line)
// skin: the bends of the sheet, [v, z] from the bottom up
export function kind(id, len, bars, skin) { KINDS.set(id, { len, bars, skin, at: [] }); }
export function fence(id, line, o = {}) {
  const K = KINDS.get(id); for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; const n = Math.max(1, Math.round(l / K.len)), w = Math.atan2(b[1] - a[1], b[0] - a[0]); if (!o.open) blocks.push([a, b]);
    for (const k of range(n)) K.at.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, o.z || 0, w, l / n / K.len]);
  }
}
function sheet({ len, bars, skin }) { // the bars drawn once; empty places keep the bars' colour, so that no dark rim shows
  const z0 = skin[0][1], z1 = skin[skin.length - 1][1], W = 256, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), U = u => u / len * W, Z = z => H - (z - z0) / (z1 - z0) * H; x.lineCap = 'butt';
  const mean = [0, 0, 0]; let sum = 0; for (const [a, b, t, col] of bars) { const flat = Math.abs(a[2] - b[2]) < Math.abs(a[0] - b[0]) * .5, l = Math.hypot(b[0] - a[0], b[2] - a[2]) * t, q = rgb(col); mean.forEach((_, i) => { mean[i] += q[i] * l; }); sum += l; x.strokeStyle = col; x.lineWidth = Math.max(1, t * (flat ? H / (z1 - z0) : W / len)); for (const s of [-W, 0, W]) { x.beginPath(); x.moveTo(U(a[0]) + s, Z(a[2])); x.lineTo(U(b[0]) + s, Z(b[2])); x.stroke(); } }
  const e = mean.map(v => { v /= sum; return 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055); }), d = x.getImageData(0, 0, W, H).data, o = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, q = ((H - 1 - j) * W + i) * 4, a = d[k + 3]; for (const n of [0, 1, 2]) o[q + n] = a > 20 ? d[k + n] : e[n]; o[q + 3] = a; }
  const t = new T.DataTexture(o, W, H, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  const g = new T.BufferGeometry(), p = [], n = [], uv = [], ix = []; for (let i = 1; i < skin.length; i++) { const [[v0, h0], [v1, h1]] = [skin[i - 1], skin[i]], k = p.length / 3, l = Math.hypot(v1 - v0, h1 - h0), N = [0, (h1 - h0) / l, -(v1 - v0) / l]; for (const [u, v, h] of [[0, v0, h0], [len, v0, h0], [len, v1, h1], [0, v1, h1]]) { p.push(u, v, h); n.push(...N); uv.push(u / len, (h - z0) / (z1 - z0)); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return [g, new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .6 })];
}
// puts every fence up; the result is called with the eye and says whether anything near it has changed
export function raiseFences(scene, surf) {
  const M = new T.Matrix4(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), P = new T.Vector3(), S = new T.Vector3(1, 1, 1), sets = [], far = [];
  for (const K of KINDS.values()) {
    if (!K.at.length) continue; for (const [a, b, t, col] of K.bars) rod('bay', a, b, t, col); const n = K.at.length, [sg, sm] = sheet(K), near = new T.InstancedMesh(take('bay'), surf.railing, Math.min(n, 220)), wide = new T.InstancedMesh(sg, sm, n);
    near.castShadow = near.receiveShadow = true; wide.receiveShadow = true; wide.renderOrder = 2; near.count = wide.count = 0; near.frustumCulled = wide.frustumCulled = false; scene.add(near, wide); far.push(wide); sets.push({ K, near, wide, had: new Set() });
  }
  let last = null; const tick = eye => {
    if (last && Math.hypot(eye.x - last[0], eye.y - last[1], eye.z - last[2]) < 2.5) return false; last = [eye.x, eye.y, eye.z]; let any = false;
    for (const s of sets) { let i = 0, j = 0; const now = new Set(); s.K.at.forEach((q, n) => { const d = Math.hypot(q[0] - eye.x, q[1] - eye.y, eye.z), close = d < CLOSE && i < s.near.instanceMatrix.count; M.compose(P.set(q[0], q[1], q[2]), Q.setFromAxisAngle(Z, q[3]), S.set(q[4], 1, 1)); if (close) { s.near.setMatrixAt(i++, M); now.add(n); } else s.wide.setMatrixAt(j++, M); });
      if (now.size !== s.had.size || [...now].some(n => !s.had.has(n))) { any = true; s.had = now; s.near.count = i; s.wide.count = j; s.near.visible = i > 0; s.wide.visible = j > 0; s.near.instanceMatrix.needsUpdate = s.wide.instanceMatrix.needsUpdate = true; } else if (!s.near.count && !s.wide.count) { s.wide.count = j; s.near.visible = false; s.wide.instanceMatrix.needsUpdate = true; } }
    return any;
  };
  return { tick, far };
}

// ---- the fences of this place ------------------------------------------------------------------
{ // round the cricket oval: dark red square posts, thin bars, five rails, the top half metre leaning outwards
  const L = 3, post = '#7c241d', bar = '#4b2623', top = 2.36, V = .44, H = 2.84, b = []; b.push([[0, 0, .5], [0, 0, top], .085, post], [[0, 0, top], [0, V, H], .07, post], [[0, V, H], [0, V * 1.16, H + .09], .035, post]);
  for (const i of range(22)) { const u = (i + 1) * L / 23, k = i % 2 ? 0 : .07; b.push([[u, 0, .54], [u, 0, top], .019, bar], [[u, 0, top], [u, V + k * .9, H + k], .019, bar], [[u, V + k * .9, H + k], [u, V + k * .9 + .035, H + k + .06], .01, '#2c1614']); } for (const z of [.64, 1.2, 1.78, 2.32]) b.push([[0, 0, z], [L, 0, z], .034, post]); b.push([[0, V * .62, top + (H - top) * .62], [L, V * .62, top + (H - top) * .62], .03, post]); kind('oval', L, b, [[0, .5], [0, top], [V + .07, H + .14]]); }
const pickets = (id, L, z0, z1, n, col, o = {}) => { const b = [], t = o.t || .034, r = o.rail || col; for (const i of range(n)) { const u = (i + .5) * L / n; b.push([[u, 0, z0], [u, 0, z1 - .1], t, col], [[u, 0, z1 - .1], [u, 0, z1], t * .45, col]); } for (const z of o.rails || [z0 + .16, z1 - .26]) b.push([[0, -.02, z], [L, -.02, z], .04, r]); if (o.post) b.push([[0, 0, z0], [0, 0, z1 + .06], o.post, r]); kind(id, L, b, [[0, z0], [0, z1 + .06]]); };
pickets('garden', 2.6, .36, 1.98, 18, '#a8513c', { t: .04, post: .09, rail: '#94442f' }); // Cricket Garden, towards College Road
pickets('rust', 2.6, .5, 1.62, 17, '#a8755a', { t: .032, post: .07, rail: '#98664d' }); // the pond's side of College Road
pickets('steelpick', 2.8, .92, 1.86, 20, '#939ba2', { t: .026, rail: '#858d94' }); // the stadium's side
pickets('black', 2.4, .1, 1.24, 14, '#2a2d30', { t: .022, post: .06 }); // the beel park
{ const L = 2.8, c = '#7a2a22', b = []; for (const z of [.98, 1.28, 1.6]) b.push([[0, 0, z], [L, 0, z], .042, c]); for (const i of range(12)) b.push([[(i + .5) * L / 12, 0, .8], [(i + .5) * L / 12, 0, 1.6], .022, c]); kind('redrail', L, b, [[0, .8], [0, 1.64]]); }
{ const L = 2.6, b = [[[0, 0, 0], [0, .34, .42], .045, '#8b8d88']]; for (const k of [.35, .68, 1]) { b.push([[0, .34 * k, .42 * k], [L / 2, .34 * k, .42 * k - .03], .014, '#9a9c98'], [[L / 2, .34 * k, .42 * k - .03], [L, .34 * k, .42 * k], .014, '#9a9c98']); for (const i of range(16)) { const u = (i + .5) * L / 16; b.push([[u - .02, .34 * k - .02, .42 * k - .035], [u + .02, .34 * k + .02, .42 * k + .015], .008, '#9a9c98']); } } kind('barbed', L, b, [[0, 0], [.34, .44]]); }
