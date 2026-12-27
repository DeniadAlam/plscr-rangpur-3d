// People. A body is modelled from soft volumes that flow into one another (ribs, shoulders, sleeves, cheeks, nose, fingers);
// then the volumes are covered with a skin of small faces, finely for someone near and coarsely for someone far away.
// A person stands at the origin, looks along +y and is about 1.7 m tall.
import * as T from 'three';
import { picture } from './surfaces.js';

const PI = Math.PI, range = n => Array.from({ length: n }, (_, i) => i), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
const ball = (x, y, z, cx, cy, cz, a, b, c) => { x = (x - cx) / a; y = (y - cy) / b; z = (z - cz) / c; const k = Math.sqrt(x * x + y * y + z * z), q = Math.sqrt(x * x / (a * a) + y * y / (b * b) + z * z / (c * c)); return q < 1e-5 ? -Math.min(a, b, c) : k * (k - 1) / q; };
const bone = (x, y, z, A, ra, B, rb) => { const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2], t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz)), dx = px - ux * t, dy = py - uy * t, dz = pz - uz * t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - ra - (rb - ra) * t; };
const slab = (x, y, z, cx, cy, cz, a, b, c, r) => { x = Math.abs(x - cx) - a + r; y = Math.abs(y - cy) - b + r; z = Math.abs(z - cz) - c + r; const u = Math.max(x, 0), v = Math.max(y, 0), w = Math.max(z, 0); return Math.sqrt(u * u + v * v + w * w) + Math.min(Math.max(x, y, z), 0) - r; };
// ovals stacked along z: [height, half width, half depth, forward]; the curve between them is smooth
function loft(R, end = .02) {
  const z0 = R[0][0], z1 = R[R.length - 1][0], n = Math.ceil((z1 - z0) / .004), Q = new Float32Array((n + 2) * 3), slope = (i, k) => i <= 0 || i >= R.length - 1 ? ((R[Math.min(i + 1, R.length - 1)][k] || 0) - (R[Math.max(i - 1, 0)][k] || 0)) / (R[Math.min(i + 1, R.length - 1)][0] - R[Math.max(i - 1, 0)][0]) : ((R[i + 1][k] || 0) - (R[i - 1][k] || 0)) / (R[i + 1][0] - R[i - 1][0]);
  for (let j = 0, i = 1; j < n + 2; j++) { const z = Math.min(z1, z0 + j * .004); while (i < R.length - 1 && R[i][0] < z) i++; const h = R[i][0] - R[i - 1][0], t = (z - R[i - 1][0]) / h, u = t * t, v = u * t; for (const k of [1, 2, 3]) Q[j * 3 + k - 1] = (2 * v - 3 * u + 1) * (R[i - 1][k] || 0) + (v - 2 * u + t) * h * slope(i - 1, k) + (3 * u - 2 * v) * (R[i][k] || 0) + (v - u) * h * slope(i, k); }
  return (x, y, z) => { const s = (z < z0 ? 0 : z > z1 ? z1 - z0 : z - z0) / .004, j = s | 0, t = s - j, o = j * 3, a = Q[o] + (Q[o + 3] - Q[o]) * t, b = Q[o + 1] + (Q[o + 4] - Q[o + 1]) * t; y -= Q[o + 2] + (Q[o + 5] - Q[o + 2]) * t; const X = x / a, Y = y / b, k = Math.sqrt(X * X + Y * Y), q = Math.sqrt(X * X / (a * a) + Y * Y / (b * b)); return smax(q < 1e-4 ? -Math.min(a, b) : k * (k - 1) / q, Math.max(z0 - z, z - z1), end); };
}
const RGB = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const CLOTH = 0, SKIN = 1, HAIR = 2, SHOE = 3, KNIT = 4;

// ---- covering a volume -----------------------------------------------------------------
// four samples on the corners of a small tetrahedron give the direction in which the distance grows
const slopeOf = (f, x, y, z, e) => { const p = f(x + e, y - e, z - e), q = f(x - e, y - e, z + e), r = f(x - e, y + e, z - e), s = f(x + e, y + e, z + e), a = p - q - r + s, b = r - p - q + s, c = q - p - r + s, l = Math.sqrt(a * a + b * b + c * c) || 1; return [a / l, b / l, c / l, l / (4 * e), (p + q + r + s) / 4]; };
class Skin {
  constructor(parts) { this.parts = parts; this.p = []; this.n = []; this.c = []; this.t = []; this.f = []; this.i = []; }
  all(x, y, z) { let d = 9; for (const q of this.parts) { const [a, b] = q.box; if (x < a[0] - .13 || x > b[0] + .13 || y < a[1] - .13 || y > b[1] + .13 || z < a[2] - .13 || z > b[2] + .13) continue; const e = q.f(x, y, z); if (e < d) d = e; } return d; }
  // folds, armpits and the space between the legs get less light
  shade(x, y, z, n) { let s = 0; for (const [h, w] of [[.03, .5], [.1, .6]]) s += w * clamp((h - this.all(x + n[0] * h, y + n[1] * h, z + n[2] * h)) / h); return (1 - .8 * Math.min(1, s)) * (.8 + .2 * n[2]) + .1; }
  put(q, x, y, z, n) { const l = this.shade(x, y, z, n), s = q.face && y > .02 ? .5 + .5 * l : l, c = typeof q.color === 'function' ? q.color(x, y, z, n) : q.color, r = q.rig ? q.rig(x, y, z) : [0, 0]; this.p.push(x, y, z); this.n.push(n[0], n[1], n[2]); this.c.push(c[0] * s, c[1] * s, c[2] * s); this.t.push(q.kind, r[0], r[1]); this.f.push(q.face ? x / .176 + .5 : 0, q.face ? (z - 1.468) / .2 : 0, q.face ? ease(-.012, .03, y) : 0); return this.p.length / 3 - 1; }
  cover(q, h) {
    const { f } = q, lo = q.box[0].map(v => v - h * 1.3), hi = q.box[1].map(v => v + h * 1.3), N = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h) + 1), [nx, ny, nz] = N, g = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const d = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h), o = at(i, j, k); g[o] = d; for (let m = Math.min(nx - 1 - i, Math.floor(Math.abs(d) / h * .6) - 1); m > 0; m--) g[at(++i, j, k)] = d; }
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8), gone = [], first = this.p.length / 3;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0; for (let c = 0; c < 8; c++) { v[c] = g[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m++; } if (!m || m === 8) continue;
      let x = 0, y = 0, z = 0, s = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; s++; }
      x = lo[0] + (i + x / s) * h; y = lo[1] + (j + y / s) * h; z = lo[2] + (k + z / s) * h;
      for (let r = 0; r < 2; r++) { const n = slopeOf(f, x, y, z, h * .1), l = clamp(n[4] / Math.max(.4, n[3]), -h * .6, h * .6); x -= n[0] * l; y -= n[1] * l; z -= n[2] * l; }
      let hid = false; for (const o of this.parts) if (o !== q && !o.thin) { const [a, b] = o.box; if (x > a[0] && x < b[0] && y > a[1] && y < b[1] && z > a[2] && z < b[2] && o.f(x, y, z) < (rough ? -.004 : -.009)) { hid = true; break; } }
      id[at(i, j, k)] = this.put(q, x, y, z, slopeOf(f, x, y, z, Math.max(q.fine || .0022, h * (q.face ? .3 : .16)))); gone.push(hid);
    }
    const quad = (a, b, c, d, flip) => { const w = [a, b, c, d]; if (w.some(e => e < 0) || w.every(e => gone[e - first])) return; if (flip) this.i.push(a, c, b, a, d, c); else this.i.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = g[at(i, j, k)] < 0;
      if (a !== g[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a);
      if (a !== g[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !a);
      if (a !== g[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a);
    }
  }
  // a strip of cloth lying on a volume: pts(u, v) gives the sideways place and the height, side 1 is the front, -1 the back
  drape(q) {
    const { on, at, nu, nv, side = 1, off = .003 } = q, ids = [];
    for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const [x, z, up = 0] = at(u / nu, v / nv); let y = side * .34; for (let r = 0; r < 60; r++) { const d = on(x, y, z); if (d < .0006) break; y -= side * Math.max(d * .75, .001); if (y * side < -.05) break; } const n = slopeOf(on, x, y, z, .006), o = off + up; ids.push(this.put(q, x + n[0] * o, y + n[1] * o, z + n[2] * o, n)); }
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = ids[v * (nu + 1) + u], b = a + 1, c = a + nu + 1, d = c + 1, P = k => new T.Vector3(...this.p.slice(k * 3, k * 3 + 3)), A = P(a), w = P(b).sub(A).cross(P(c).sub(A)), flip = w.x * this.n[a * 3] + w.y * this.n[a * 3 + 1] + w.z * this.n[a * 3 + 2] < 0; if (flip) this.i.push(a, c, b, b, c, d); else this.i.push(a, b, c, b, d, c); }
  }
  done() { const g = new T.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); F('position', this.p, 3); F('normal', this.n, 3); F('color', this.c, 3); F('tag', this.t, 3); F('fuv', this.f, 3); g.setIndex(this.i); return g; }
}

// ---- the parts of a body ---------------------------------------------------------------
const TONE = '#c08e69', mirror = p => [p[0], p[1], p[2]];
const MAN = { sh: [.168, -.008, 1.342], r: [.05, .0425, .034], neck: .0505, torso: [[.795, .164, .121, -.007], [.83, .1695, .1245, -.007], [.9, .1665, .118, -.005], [1.02, .15, .102, 0], [1.14, .156, .107, .003], [1.27, .168, .113, .003], [1.345, .164, .102, -.004], [1.385, .142, .088, -.008], [1.42, .1, .072, -.012], [1.45, .066, .062, -.012]] };
const GIRL = { sh: [.146, -.008, 1.326], r: [.045, .0385, .032], neck: .044, torso: [[.8, .158, .12, -.004], [.9, .15, .112, -.004], [1.01, .128, .094, 0], [1.1, .137, .1, .004], [1.2, .147, .116, .012], [1.285, .148, .103, .002], [1.34, .141, .087, -.006], [1.38, .112, .075, -.011], [1.408, .078, .063, -.013], [1.432, .056, .054, -.012]] };
const ARMS = { still: [[.21, -.022, 1.105], [.219, .018, .862]], easy: [[.224, -.05, 1.112], [.232, .034, .878]], held: [[.226, -.03, 1.1], [.07, .165, 1.02]], lap: [[.214, .03, 1.1], [.112, .21, .99]], bars: [[.245, .17, 1.15], [.262, .4, 1.06]], ready: [[.222, .03, 1.1], [.09, .27, 1.09]], phone: [[.2, .02, 1.1], [.12, .2, 1.24]], hip: [[.205, -.06, 1.12], [.06, -.135, .99]] };
const armOf = (B, pose) => { const S = (Array.isArray(pose) ? pose : [pose, pose]).map(k => { const [e, w] = ARMS[k]; return [B.sh, [e[0] - (.17 - B.sh[0]) * .8, e[1], e[2]], [w[0] - (w[0] > .15 ? (.17 - B.sh[0]) * .8 : 0), w[1], w[2]]]; }); return x => S[x > 0 ? 1 : 0]; };
const sleeve = (B, A, o = {}) => { const [r0, r1, r2] = B.r, g = o.grow || 0, cut = o.short; return (x, y, z) => { const [s, e, w] = A(x), X = Math.abs(x); if (cut) { const m = s.map((v, i) => v + (e[i] - v) * cut); return Math.max(bone(X, y, z, s, r0 + g, m, r1 + .012 + g), (x === x ? (z < m[2] ? m[2] - z : -1) : 0)); } return smin(bone(X, y, z, s, r0 + g, e, r1 + g), bone(X, y, z, e, r1 + g, w, r2 + g + (o.cuff || 0)), .02); }; };
const armRig = (torso, arm, B) => (x, y, z) => arm(x, y, z) < torso(x, y, z) + .004 ? [0, Math.sign(x) * ease(B.sh[2] + .03, B.sh[2] - .13, z)] : [0, 0];
const creases = (x, y, z, k) => { const X = Math.abs(x), m = .5 + .5 * Math.sin(x * 27 + y * 31 + z * 9); return k * (.0021 * bump(z, 1.1, .05) * m * Math.sin(z * 105 + x * 34 + y * 60) + .0024 * bump(z, 1.29, .05) * bump(X, .15, .05) * Math.sin(z * 80 - X * 120) + .0026 * bump(z, .92, .06) * m * Math.sin(z * 84 + x * 22 * Math.sin(y * 20 + 1)) + .0016 * Math.sin(x * 31 + z * 15 + Math.sin(z * 21) * 1.4)); };
// a garment for the upper body, with its sleeves
function top(B, A, color, o = {}) {
  const T0 = loft(o.torso || B.torso, .012), S = o.none ? null : sleeve(B, A, o), f = (x, y, z) => { let d = T0(x, y, z); if (S) { const a = S(x, y, z); d = smin(d, a, .008 + .06 * ease(1.2, 1.33, z)); } d += creases(x, y, z, o.fold ?? 1) - (o.puff || 0); if (o.vee) { const w = Math.max(Math.abs(x) - (z - o.vee) * .5, .02 - y); d = Math.max(d, -w); } if (o.skirt) d += o.skirt(x, y, z); return d; };
  const legs = o.skirt || o.long ? (x, z) => clamp(x / .1, -1, 1) * ease(.92, .5, z) * .7 : null, R = S ? armRig(T0, S, B) : () => [0, 0]; return { f, base: T0, box: [[-.3, -.24, (o.torso || B.torso)[0][0] - .03], [.3, .27, 1.48]], size: 'b', color, kind: o.kind ?? CLOTH, rig: (x, y, z) => { const r = R(x, y, z); return legs && !r[1] ? [legs(x, z), 0] : r; } };
}
function hands(A, B, skin, level) {
  const f = (x, y, z) => { const [, e, w] = A(x), X = Math.abs(x); let l = Math.hypot(w[0] - e[0], w[1] - e[1], w[2] - e[2]), dx = (w[0] - e[0]) / l, dy = (w[1] - e[1]) / l, dz = (w[2] - e[2]) / l; // the hand goes on where the forearm points
    const px = X - w[0], py = y - w[1], pz = z - w[2], along = px * dx + py * dy + pz * dz; let sx = -dz, sz = dx; const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl; const a = px * sx + pz * sz, ux = dy * sz, uy = dz * sx - dx * sz, uz = -dy * sx, b = px * ux + py * uy + pz * uz; // along, through the palm, across it
    const c = b * -Math.sign(uy || 1) * -1; let d = bone(X, y, z, [w[0] - dx * .05, w[1] - dy * .05, w[2] - dz * .05], B.r[2] * .8, [w[0] + dx * .02, w[1] + dy * .02, w[2] + dz * .02], B.r[2] * .7);
    if (level) return smin(d, ball(a, c, along, -.004, .004, .085, level > 1 ? .026 : .019, level > 1 ? .042 : .038, level > 1 ? .09 : .08), .03);
    d = smin(d, slab(a, c, along, 0, 0, .05, .0125, .037, .042, .012), .025); for (const [i, L] of [.066, .08, .075, .058].entries()) { const u = .0275 - i * .0183; d = smin(d, smin(bone(a, c, along, [0, u, .085], .0092, [-.006, u * 1.04, .085 + L * .5], .0085), bone(a, c, along, [-.006, u * 1.04, .085 + L * .5], .0085, [-.021, u * 1.02, .085 + L * .92], .0072), .006), .007); }
    return smin(d, smin(bone(a, c, along, [-.004, .028, .02], .0125, [-.012, .05, .058], .0098), bone(a, c, along, [-.012, .05, .058], .0098, [-.018, .05, .088], .008), .006), .014); };
  const P = [A(-1)[2], A(1)[2]], lo = [0, 1, 2].map(k => Math.min(P[0][k], P[1][k]) - .2), hi = [0, 1, 2].map(k => Math.max(P[0][k], P[1][k]) + .2), X = Math.max(P[0][0], P[1][0]) + .11; return { f, box: [[-X, lo[1] + .06, lo[2]], [X, hi[1] - .05, hi[2] - .1]], size: 'f', color: skin, kind: SKIN, rig: x => [0, Math.sign(x)] };
}
const forearms = (A, B, skin) => { const f = (x, y, z) => { const [s, e, w] = A(x), X = Math.abs(x), m = s.map((v, i) => v + (e[i] - v) * .4); return smin(bone(X, y, z, m, B.r[1] * .98, e, B.r[1] * .9), bone(X, y, z, e, B.r[1] * .92, w, B.r[2] * .8), .02); }; return { f, box: [[-.3, -.14, .82], [.3, .24, 1.34]], size: 'm', color: skin, kind: SKIN, rig: (x, y, z) => [0, Math.sign(x) * ease(1.4, 1.22, z)] }; };
function legs(color, o = {}) {
  const w = o.wide || 0, g = o.slim || 1, L = loft([[.045, .056 + w, .066 + w], [.1, .054 + w, .062 + w, -.004], [.28, .061 + w, .068 + w, -.012], [.46, .062 + w, .066 + w, .002], [.62, .073 + w, .08 + w, .003], [.76, .078 + w * .6, .092 + w * .6, -.004], [.86, .07, .09, -.006]], .01), H = loft([[.76, .11 * g, .085, -.012], [.84, .148 * g, .106 * g, -.012], [.92, .147 * g, .1 * g, -.006], [1.03, .136 * g * g, .09 * g, 0]], .03);
  const f = (x, y, z) => { const c = .092 - (.012 + (1 - g) * .1) * ease(.3, .85, z); return smin(L(Math.abs(x) - c, y, z), H(x, y, z), .03) + .0032 * bump(z, .1, .05) * Math.sin(z * 140 + x * 30 + y * 70) + .0022 * bump(z, .47, .08) * Math.sin(z * 80 + y * 75 + x * 9) + .0022 * bump(z, .82, .07) * Math.sin(z * 60 - Math.abs(x) * 80); };
  return { f, box: [[-.21, -.17, .02], [.21, .16, 1.06]], size: 'b', color, kind: CLOTH, rig: (x, y, z) => [clamp(x / .035, -1, 1) * ease(.96, .8, z), 0] };
}
let rough = 0; // the level that is being made
function shoes(color, sole, o = {}) {
  const at = (x, y) => { const X = Math.abs(x) - .092, s = Math.sin(.12), c = Math.cos(.12); return [X * c - y * s, X * s + y * c]; }, rig = x => [Math.sign(x), 0];
  const f = (x, y, z) => { const [a, b] = at(x, y); let d = smin(ball(a, b, z, 0, -.022, .05, .0375, .062, .056), ball(a, b, z, .003, .078, .034, .0425, .075, .037), .05); if (o.bare) d = smin(d, bone(a, b, z, [0, -.04, .05], .036, [0, -.035, .16], .036), .03); return Math.max(d, (rough ? .001 : .006) - z); }, S = (x, y, z) => { const [a, b] = at(x, y); return Math.max(smin(ball(a, b, z, 0, -.024, .012, .043, .066, .03), ball(a, b, z, .003, .076, .012, .047, .081, .03), .04), Math.abs(z - .012) - .012); };
  const box = [[-.19, -.13, -.01], [.19, .21, o.bare ? .18 : .12]]; return [{ f, box, size: 's', color, kind: o.bare ? SKIN : SHOE, rig }, ...(rough ? [] : [{ f: S, box: [box[0], [.19, .21, .035]], size: 's', color: sole, kind: SHOE, rig }])];
}
const headRig = () => [0, 0];
function head(o, skin) {
  const w = o.woman ? .955 : 1, J = o.woman ? .92 : 1, lip = RGB(o.woman ? '#a55a50' : '#8d5646'), warm = c => (x, y, z, n) => { const k = .1 * bump(Math.abs(x), .04, .018) * bump(z, 1.545, .02) * (y > .04 ? 1 : 0), e = Math.abs(x) > .066 && y < .03 ? .1 : 0; void n; void lip; return [c[0] * (1 + k * .6 + e * .5), c[1] * (1 - k * .5 - e * .4), c[2] * (1 - k * .6 - e * .4)]; };
  const f = (x, y, z) => { const X = Math.abs(x) / w; let d = ball(X, y, z, 0, -.012, 1.603, .0735, .0935, .092); d = smin(d, ball(X, y, z, 0, .021, 1.55, .057 * J, .067, .074), .03); d = smin(d, ball(X, y, z, .034 * J, .012, 1.518, .024, .034, .024), .03); d = smin(d, ball(X, y, z, 0, .067, 1.488, .021 * J, .018, .0165), .032); // skull, cheeks, jaw, chin
    d = smin(d, ball(X, y, z, .041, .059, 1.556, .02, .017, .017), .022); d = smin(d, bone(X, y, z, [0, .079, 1.601], .0105, [.04, .063, 1.603], .0105), .018); d = smax(d, -ball(X, y, z, .0315, .098, 1.579, .0185, .0175, .0125), .014); d = smin(d, ball(X, y, z, .0315, .0665, 1.578, .0135, .0125, .0115), .005); // cheekbones, brow, eyes
    d = smin(d, bone(X, y, z, [0, .082, 1.59], .0072, [0, .1035, 1.5495], .0108), .011); d = smin(d, ball(X, y, z, .0125, .0925, 1.5455, .0078, .0095, .0072), .006); d = smin(d, ball(X, y, z, 0, .0855, 1.5215, .0225, .0095, .0062), .006); d = smin(d, ball(X, y, z, 0, .083, 1.511, .0185, .0098, .0066), .005); // nose, lips
    if (!o.covered) { d = smin(d, ball(X, y - (z - 1.565) * -.18, z, .0765, -.012, 1.566, .0085, .0185, .0305), .007); d = smax(d, -ball(X, y, z, .0865, -.006, 1.57, .006, .0095, .017), .005); }
    return smin(d, bone(x, y, z, [0, -.018, 1.39], o.neck + .004, [0, -.012, 1.53], o.neck - .003), .024); };
  return { f, box: [[-.1, -.125, 1.375], [.1, .13, 1.715]], size: 'h', color: warm(skin), kind: SKIN, rig: headRig, face: true, fine: .0026 };
}
// hair: a cap that ends at the forehead, in front of the ears and at the nape
function hair(style, color) {
  const line = { short: [1.652, 1.588, 1.6, 1.525], side: [1.655, 1.575, 1.598, 1.515], crop: [1.66, 1.6, 1.61, 1.545], grey: [1.672, 1.585, 1.6, 1.53], long: [1.668, 1.6, 1.57, 1.49] }[style], [a, b, c, d] = line, full = { short: .0095, side: .0125, crop: .0045, grey: .006, long: .0115 }[style];
  const low = (y, X) => y > .04 ? b + (a - b) * ease(.035, .06, y) + (style === 'short' ? .004 * Math.sin(X * 240) : 0) : y > .012 ? b : y > -.03 ? b + (c - b) * ease(.012, .004, y) : c + (d - c) * ease(-.03, -.075, y);
  const f = (x, y, z) => { const X = Math.abs(x); let q = ball(x, y, z, 0, -.0135, 1.605, .0745 + full * .8, .0945 + full, .0925 + full); if (style === 'side') q = smin(q, ball(x, y, z, -.012, .018, 1.684, .06, .054, .022), .035); if (style === 'short') q = smin(q, ball(x, y, z, .006, .026, 1.688, .055, .055, .02), .03); if (style === 'long') { q = smin(q, ball(x, y, z, 0, -.068, 1.545, .062, .034, .05), .03); q += .0035 * bump(x, 0, .0045) * ease(1.63, 1.66, z); } q += .0011 * Math.sin(x * 330 + Math.sin(y * 60) * 2 + z * 40) + .0009 * Math.sin(y * 260 + x * 130); return smax(q - (rough ? .004 : 0), low(y, X) - z, .005); };
  return { f, box: [[-.108, -.135, 1.47], [.108, .125, 1.745]], size: 'r', color, kind: HAIR, rig: headRig };
}
const plaits = color => { const P = range(9).map(i => [.071 + .024 * ease(0, 4, i), -.075 - .055 * ease(0, 5, i) + .012 * ease(5, 8, i), 1.535 - i * .046]), f = (x, y, z) => { const X = Math.abs(x); let d = 9; for (let i = 0; i < 8; i++) d = Math.min(d, smin(bone(X, y, z, P[i], .0195 - i * .0008, P[i + 1], .0187 - i * .0008), 9, .001)); return d + .004 * Math.sin(z * 190 + (X - .09) * 90) + .0015 * Math.sin(z * 380); }; return { f, box: [[-.135, -.175, 1.14], [.135, -.03, 1.57]], size: 'r', color, kind: HAIR, rig: headRig }; };
const ribbons = color => ({ f: (x, y, z) => { const X = Math.abs(x) - .096; return smin(bone(X, y, z, [0, -.122, 1.172], .021, [.001, -.122, 1.16], .021), smin(ball(X, y, z, .028, -.128, 1.178, .023, .009, .015), ball(X, y, z, -.027, -.128, 1.176, .022, .009, .015), .008), .008); }, box: [[-.165, -.16, 1.12], [.165, -.085, 1.22]], size: 'f', color, kind: CLOTH, rig: headRig });
const bun = color => ({ f: (x, y, z) => ball(x, y, z, 0, -.118, 1.6, .042, .036, .042) + .0015 * Math.sin(x * 240 + z * 200), box: [[-.06, -.17, 1.54], [.06, -.07, 1.66]], size: 'r', color, kind: HAIR, rig: headRig });
function scarf(color, B) {
  const D = loft([[1.2, .162, .128, .004], [1.27, .168, .122, 0], [1.34, .156, .106, -.006], [1.4, .116, .093, -.008], [1.45, .087, .088, -.004], [1.5, .082, .094, .002]], .02), k = B.sh[0] / .17;
  const f = (x, y, z) => { let d = smin(ball(x, y, z, 0, -.02, 1.598, .091, .11, .109), D(x / k, y, z), .04); d += .0038 * Math.sin(Math.atan2(y, x) * 9 + z * 48) * ease(1.5, 1.4, z) + .0022 * Math.sin(z * 120 + x * 40) * bump(z, 1.44, .05); return smax(d, -ball(x, y, z, 0, .115, 1.575, .0585, .085, .0865), .008); };
  return { f, box: [[-.19, -.16, 1.17], [.19, .15, 1.73]], size: 'r', color, kind: CLOTH, rig: headRig };
}
const cap = color => ({ f: (x, y, z) => Math.max(ball(x, y, z, 0, -.016, 1.632, .0905, .111, .094), 1.648 - .1 * y - z) + .0006 * Math.sin(Math.atan2(y, x) * 40), box: [[-.11, -.15, 1.62], [.11, .11, 1.745]], size: 'r', color, kind: CLOTH, rig: headRig });
const beard = color => ({ f: (x, y, z) => { const X = Math.abs(x), d = smin(ball(X, y, z, 0, .022, 1.545, .0625, .072, .08), ball(X, y, z, 0, .062, 1.468, .036, .028, .036), .04) + .0018 * Math.sin(x * 300 + z * 90); return Math.max(smax(d, z - (1.533 + .55 * Math.max(0, X - .035)), .006), -ball(X, y, z, 0, .1, 1.517, .024, .03, .011), .02 - y); }, box: [[-.08, .0, 1.41], [.08, .12, 1.6]], size: 'f', color, kind: HAIR, rig: headRig });
const collar = (B, color) => { const k = B.neck / .0505; return { f: (x, y, z) => Math.max(ball(x, y, z, 0, -.012, 1.44, .0655 * k, .0675 * k, .06), Math.abs(z - 1.445 + .24 * (y + .02)) - .0135), box: [[-.09, -.1, 1.38], [.09, .1, 1.49]], size: 'f', color, kind: CLOTH, rig: headRig, thin: true }; };
// the two folded points of a shirt collar
const points = (on, color, off) => [1, -1].map(q => ({ on, at: (u, v) => { const L = (a, b, t) => a + (b - a) * t; return [q * L(L(.006, .05, u), L(.037, .074, u), v), L(L(1.415, 1.447, u), L(1.368, 1.415, u), v), .004 * v]; }, nu: 3, nv: 3, side: 1, off, color, kind: CLOTH, rig: headRig }));
const bag = (color, dark) => [{ f: (x, y, z) => slab(x, y, z, 0, -.185, 1.16, .135, .07, .19, .05) + .003 * Math.sin(z * 60 + x * 20), box: [[-.16, -.28, .94], [.16, -.09, 1.38]], size: 'b', color, kind: CLOTH, rig: headRig }, { f: (x, y, z) => slab(x, y, z, 0, -.25, 1.08, .1, .035, .09, .03), box: [[-.13, -.31, .96], [.13, -.19, 1.2]], size: 'b', color: dark, kind: CLOTH, rig: headRig }];

// ---- whole people ----------------------------------------------------------------------
const STEP = [{ b: .0155, h: .0066, f: .0074, r: .0092, s: .0115, m: .0125 }, { b: .041, h: .0195, f: .021, r: .025, s: .031, m: .032 }, { b: .058, h: .035, f: .04, r: .041, s: .05, m: .05 }];
// o: { boy, girl, staff, … } a list of parts; level 0 is the finest
export function body(o, level) { const g = parts(o, level); let r; do r = g.next(); while (!r.done); return r.value; }
// the same in small steps, so that the page keeps moving while a fine body is made
export async function slowly(o, level, rest) { const g = parts(o, level); for (;;) { const r = g.next(); if (r.done) return r.value; await rest(); } }
function* parts(o, level) {
  const c = k => RGB(o[k]), B = o.woman ? GIRL : MAN, A = armOf(B, o.pose || 'still'), skin = RGB(o.skin || TONE), black = RGB(o.hairColor || '#110e0c'), P = [], D = [], strip = (on, x0, x1, z0, z1, color, up = .003, side = 1, kind = CLOTH, rig) => D.push({ on, at: (u, v) => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v, .0015 * Math.sin(u * PI)], nu: Math.max(2, Math.ceil(Math.abs(x1 - x0) / .03)), nv: Math.max(1, Math.ceil(Math.abs(z1 - z0) / .03)), side, off: up, color, kind, rig: rig || headRig });
  rough = level; const H = { woman: o.woman, covered: o.scarf, neck: B.neck };
  if (o.wear === 'sweater') { // the school's blue sweater over a white shirt
    const s = top(B, A, c('top'), { vee: 1.318, kind: KNIT, puff: .002, cuff: .003 }), rib = RGB(o.rib); const base = c('top'); s.color = (x, y, z) => z < .84 ? rib : base; P.push(s, { ...top(B, A, RGB('#eceae6'), { none: true, fold: .3 }), size: 'm' }); P[1].box = [[-.12, -.1, 1.22], [.12, .16, 1.47]]; const T1 = P[1].f; P[1].f = (x, y, z) => T1(x, y, z) + .005; P.push(collar(B, RGB('#f2f1ee')), legs(c('low')), ...shoes(c('shoe'), RGB('#d9d8d4'))); D.push(...points(s.base, RGB('#f2f1ee'), .0115));
    for (const q of [1, -1]) D.push({ on: s.base, at: (u, v) => { const z = 1.306 + .125 * v; return [q * ((z - 1.318) * .5 + (u - .5) * .02 + .003), z]; }, nu: 2, nv: 8, side: 1, off: .0085, color: rib, kind: KNIT, rig: headRig });
    strip(s.f, .052, .098, 1.235, 1.285, RGB('#e9e6da'), .003); strip(s.f, .062, .088, 1.246, 1.274, RGB('#b23a3a'), .0045);
  } else if (o.wear === 'uniform') { // white kameez with a belt and a crossed orna, white salwar
    const W = [[.44, .196, .16, .002], [.6, .182, .147, .002], [.76, .166, .13, -.002], [.88, .152, .114, -.004], [1.005, .127, .093, 0], ...B.torso.slice(3)], s = top(B, A, c('top'), { torso: W, fold: .9, long: true, skirt: (x, y, z) => { const k = ease(1, .5, z); return k ? -.0085 * k * Math.sin(Math.atan2(y, x) * 11 + Math.sin(z * 5) * .8) : 0; } }), soft = RGB(o.fold); P.push(s, legs(c('low'), { wide: .006, slim: .87 }), ...shoes(c('shoe'), RGB('#d9d8d4')));
    P.push({ f: (x, y, z) => Math.max(s.base(x, y, z) - .0125 + creases(x, y, z, .9), Math.abs(z - 1.003) - .021), box: [[-.16, -.13, .97], [.16, .13, 1.04]], size: 'm', color: soft, kind: CLOTH, rig: headRig, thin: true });
    for (const side of [1, -1]) for (const q of [1, -1]) for (const [w, col, up] of [[.026, c('top'), .006], [.0035, soft, .0085]]) if (level < (w > .01 ? 3 : 1)) D.push({ on: s.f, at: (u, v) => [q * (.092 - .152 * v) + (u - .5) * 2 * w * (1 - .3 * v), 1.392 - .378 * v, (q > 0 ? .004 : 0) + .002 * Math.sin(u * PI)], nu: w > .01 ? 4 : 1, nv: 12, side, off: up, color: col, kind: CLOTH, rig: headRig });
  } else if (o.wear === 'suit') { const s = top(B, A, c('top'), { vee: 1.17, puff: .006, fold: .7 }), dark = c('top').map(v => v * 1.5 + .002); P.push(s, { ...top(B, A, RGB('#e8e6e0'), { none: true, fold: .2 }), size: 'm' }, collar(B, RGB('#efeee9')), legs(c('low')), ...shoes(c('shoe'), RGB('#0c0c0c'))); P[1].box = [[-.14, -.1, 1.12], [.14, .17, 1.47]]; const T1 = P[1].f; P[1].f = (x, y, z) => T1(x, y, z) + .006; D.push({ on: P[1].f, at: (u, v) => [(u - .5) * (.036 + .02 * v), 1.4 - .25 * v, .002], nu: 2, nv: 7, side: 1, off: .006, color: RGB(o.tie || '#7a2430'), kind: CLOTH, rig: headRig }); for (const q of [1, -1]) D.push({ on: s.base, at: (u, v) => { const z = 1.392 - .232 * v, x = (z - 1.17) * .5; return [q * (x + .002 + u * (.044 * Math.sin(PI * (.15 + .75 * v)))), z, .0005]; }, nu: 3, nv: 9, side: 1, off: .0125, color: dark, kind: CLOTH, rig: headRig });
  } else if (o.wear === 'shirt' || o.wear === 'lungi') { const s = top(B, A, c('top'), { short: o.sleeves === 'long' ? 0 : .8, grow: o.sleeves === 'long' ? 0 : .003 }), dark = c('top').map(v => v * .8); P.push(s, collar(B, c('top'))); D.push(...points(s.base, c('top').map(v => v * 1.06), .008)); if (o.sleeves !== 'long') P.push(forearms(A, B, skin)); strip(s.f, -.013, .013, .84, 1.375, dark, .002); if (o.wear === 'lungi') { const L = loft([[.09, .15, .135, .01], [.12, .158, .142, .01], [.45, .166, .138, .008], [.75, .17, .13, 0], [.95, .152, .104, 0]], .012), a = c('low'), b = RGB(o.check); P.push({ f: (x, y, z) => L(x, y, z) - .009 * ease(.9, .3, z) * Math.sin(Math.atan2(y, x) * 7 + z * 3) , box: [[-.21, -.19, .05], [.21, .19, .98]], size: 'b', color: (x, y, z) => (Math.sin(z * 62) > .55 || Math.sin(Math.atan2(y, x) * 16) > .6 ? b : a), kind: CLOTH, rig: (x, y, z) => [clamp(x / .1, -1, 1) * ease(.9, .3, z) * .7, 0] }, ...shoes(skin, RGB('#2a201a'), { bare: true })); } else P.push(legs(c('low')), ...shoes(c('shoe'), RGB('#1a1714')));
  } else if (o.wear === 'panjabi') { const W = [[.5, .19, .15, .004], [.7, .176, .134, 0], [.88, .166, .118, -.004], [1.02, .152, .104, 0], ...B.torso.slice(4)], s = top(B, A, c('top'), { torso: W, long: true, cuff: .008, skirt: (x, y, z) => { const k = ease(.95, .5, z); return k ? -.006 * k * Math.sin(Math.atan2(y, x) * 8 + 1) : 0; } }); P.push(s, legs(c('low'), { wide: .004 }), ...shoes(c('shoe'), RGB('#1a1714')), { ...collar(B, c('top')), f: (x, y, z) => { const X = Math.abs(x); return smin(bone(X, y, z, [0, -.076, 1.453], .011, [.055, -.02, 1.452], .011), bone(X, y, z, [.055, -.02, 1.452], .011, [.012, .05, 1.43], .011), .008); } }); strip(s.f, -.014, .014, 1.12, 1.4, c('top').map(v => v * .82), .002);
  } else if (o.wear === 'kameez') { const W = [[.5, .19, .152, .002], [.66, .18, .14, .002], [.82, .162, .126, -.002], [.92, .148, .11, -.004], ...B.torso.slice(2)], pat = c('top'), dot = RGB(o.dot || o.top), s = top(B, A, pat, { torso: W, long: true, short: o.sleeves === 'half' ? .85 : 0, skirt: (x, y, z) => { const k = ease(.95, .55, z); return k ? -.007 * k * Math.sin(Math.atan2(y, x) * 9 + 2) : 0; } }); s.color = (x, y, z) => z < .56 ? dot : pat; P.push(s, legs(c('low'), { wide: .008, slim: .87 }), ...shoes(c('shoe'), RGB('#3a2a20'))); if (o.sleeves === 'half') P.push(forearms(A, B, skin));
    // the orna: a loose curve across the chest with both ends down the back
    if (o.orna) { const v = c('orna'); P.push({ f: (x, y, z) => { const X = Math.abs(x), a = [0, .118, 1.235], b = [.085, .085, 1.33], d = [.118, -.02, 1.398], e = [.1, -.115, 1.3], g = [.105, -.142, .86], t = Math.min(bone(X, y, z, a, .03, b, .026), bone(X, y, z, b, .026, d, .024), bone(X, y, z, d, .024, e, .024), bone(X, y, z, e, .024, g, .034)); return Math.max(t, s.base(x, y, z) - .017 - .003 * Math.sin((X + z) * 150)); }, box: [[-.18, -.2, .82], [.18, .17, 1.46]], size: 'm', color: v, kind: CLOTH, rig: headRig, thin: true }); }
  } else if (o.wear === 'borka') { const W = [[.06, .21, .19, 0], [.3, .196, .17, 0], [.6, .18, .148, 0], [.85, .164, .126, -.002], [1.01, .142, .106, 0], ...B.torso.slice(3)], s = top(B, A, c('top'), { torso: W, long: true, cuff: .012, puff: .004, skirt: (x, y, z) => { const k = ease(1, .3, z); return k ? -.01 * k * Math.sin(Math.atan2(y, x) * 9 + 1) : 0; } }); P.push(s, ...shoes(c('shoe'), RGB('#1a1714'))); }
  P.push(head(H, skin), hands(A, B, skin, level)); if (o.scarf) P.push(scarf(c('scarf'), B)); else { P.push(hair(o.hair || 'short', black)); if (o.plaits) P.push(plaits(black), ribbons(RGB(o.plaits))); if (o.bun) P.push(bun(black)); } if (o.cap) P.push(cap(c('cap'))); if (o.beard) P.push(beard(RGB(o.beard))); if (o.bag) P.push(...bag(c('bag'), c('bag').map(v => v * .7)));
  if (o.racket) P.push({ f: (x, y, z) => { const q = z - 1.09 - (y - .3) * .75, w = y - .56, a = Math.hypot((x + .06) / .8 , w / 1.12, q) , r = level ? .012 : .007, u = Math.hypot((x + .06), w * .82); void a; return Math.min(bone(x, y, z, [-.08, .27, 1.07], .015, [-.065, .43, 1.19], .009), Math.hypot(u - .105, q) - r, level ? 9 : Math.max(u - .105, Math.abs(q) - .0016)); }, box: [[-.2, .24, 1.02], [.1, .72, 1.44]], size: 'f', color: RGB(o.racket), kind: SHOE, rig: () => [0, 0] });
  if (o.bat) P.push({ f: (x, y, z) => { const t = clamp((.98 - z) / .8), cy = .24 + .1 * t; return Math.min(bone(x, y, z, [-.03, .21, 1.06], .016, [-.03, .25, .86], .016), slab(x, y, z, -.03, cy + .02, .56, .052, .024, .29, .014)); }, box: [[-.12, .12, .24], [.08, .42, 1.1]], size: 'f', color: RGB(o.bat), kind: SHOE, rig: () => [0, 0] });
  if (o.sit) for (let i = P.length - 1; i >= 0; i--) if (P[i].box[0][2] < .1) P.splice(i, 1); // the legs of someone who sits are made apart
  const S = new Skin(P), st = STEP[level]; for (const q of P) { if (level && q.thin && (level > 1 || q.size === 'm' && !o.orna)) continue; S.cover(q, st[q.size]); if (!level) yield; } if (level < 2) for (const d of D) { if (level) { d.nu = Math.max(1, d.nu >> 1); d.nv = Math.max(1, d.nv >> 1); } S.drape(d); }
  if (o.sit) { const h = o.sit, ride = o.pose === 'bars', lean = ride ? .32 : .05, low = c('low'), bare = o.wear === 'lungi', p = S.p; for (let i = 0; i < p.length; i += 3) { p[i + 1] += Math.max(0, p[i + 2] - .86) * lean; p[i + 2] += h + .06 - .86; }
    const K = ride ? [[.1, .34, h + .0], [.1, .27, h - .2]] : [[.1, .43, h + .035], [.115, .42, h + .035]], E = ride ? [[.11, .2, h - .42], [.11, .12, h - .62]] : [[.105, .45, .085], [.13, .4, .085]], n = x => x > 0 ? 1 : 0;
    const thigh = (x, y, z) => { const X = Math.abs(x), k = K[n(x)], e = E[n(x)]; return smin(smin(ball(X, y, z, .03, -.015, h + .03, .135, .125, .105), bone(X, y, z, [.085, .02, h + .04], .083, k, .061), .04), bare ? bone(X, y, z, k, .06, k.map((v, i) => v + (e[i] - v) * .3), .062) : bone(X, y, z, k, .058, e, .046), .03) + .002 * Math.sin(z * 60 + y * 50 + x * 20); }, foot = (x, y, z) => { const X = Math.abs(x), e = E[n(x)]; return smin(ball(X, y, z, e[0], e[1] + .02, e[2] - .03, .038, .06, .05), ball(X, y, z, e[0] + .01, e[1] + .11, e[2] - .05, .042, .075, .032), .05); }, shin = (x, y, z) => bone(Math.abs(x), y, z, K[n(x)], .052, E[n(x)], .036);
    const Q = [{ f: thigh, box: [[-.25, -.2, -.02], [.25, .56, h + .2]], size: 'b', color: low, kind: CLOTH }, { f: foot, box: [[-.2, 0, -.02], [.2, .66, h]], size: 's', color: o.barefoot ? skin : c('shoe'), kind: o.barefoot ? SKIN : SHOE }]; if (bare) Q.push({ f: shin, box: [[-.2, 0, .02], [.2, .56, h + .05]], size: 'm', color: skin, kind: SKIN }); const S2 = new Skin(Q); for (const q of Q) { S2.cover(q, st[q.size]); if (!level) yield; } const at = S.p.length / 3; for (const k of ['p', 'n', 'c', 't', 'f']) for (const v of S2[k]) S[k].push(v); for (const v of S2.i) S.i.push(v + at); }
  if (o.kid) { const p = S.p, k = o.kid; for (let i = 0; i < p.length; i += 3) if (S.t[i + 1] === 0 && S.t[i + 2] === 0 && p[i + 2] > 1.43) { const w = ease(1.43, 1.5, p[i + 2]) * (k - 1) + 1; p[i] *= w; p[i + 1] = (p[i + 1] + .012) * w - .012; p[i + 2] = 1.46 + (p[i + 2] - 1.46) * w; } }
  const g = S.done(); g.userData.face = o.look || 0; { const n = g.attributes.position.count, a = new Float32Array(n).fill(o.look || 0); g.setAttribute('who', new T.BufferAttribute(a, 1)); } return g;
}

// ---- the picture on the faces, and the material -----------------------------------------
// four faces side by side: a boy, a girl, a grown man, a woman
const faces = () => picture(1024, 1024, (x, W) => {
  const S = W / 2, m = S / .176, mv = S / .2; x.clearRect(0, 0, W, W);
  range(4).forEach(k => { x.save(); x.translate((k % 2) * S, k < 2 ? 0 : S); x.beginPath(); x.rect(0, 0, S, S); x.clip(); const woman = k % 2, old = k > 1, X = v => S / 2 + v * m, Y = z => S - (z - 1.468) * mv, soft = (cx, cz, rx, rz, c) => { x.save(); x.translate(X(cx), Y(cz)); x.scale(rx * m, rz * mv); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
    for (const s of [-1, 1]) { const ex = s * .0315, ez = 1.5785, w = .0155, h = woman ? .0066 : .0056;
      soft(ex, ez + .001, .026, .017, 'rgba(52,26,16,.42)'); soft(ex, ez - .013, .02, .007, 'rgba(60,30,20,.2)'); soft(s * .042, 1.547, .024, .017, woman ? 'rgba(190,80,60,.16)' : 'rgba(170,80,55,.1)'); soft(s * .0125, 1.5425, .0062, .0038, 'rgba(38,16,10,.75)'); soft(s * .02, 1.548, .006, .012, 'rgba(60,30,20,.2)');
      const lid = () => { x.beginPath(); x.moveTo(X(ex - s * w), Y(ez - .0015)); x.quadraticCurveTo(X(ex - s * .003), Y(ez + h * 1.55), X(ex + s * w), Y(ez + .0012)); x.quadraticCurveTo(X(ex + s * .002), Y(ez - h * 1.35), X(ex - s * w), Y(ez - .0015)); }; lid(); x.fillStyle = '#e9e2da'; x.fill(); x.save(); lid(); x.clip(); x.fillStyle = '#2b1810'; x.beginPath(); x.ellipse(X(ex), Y(ez + .0004), .0066 * m, .0066 * mv, 0, 0, 7); x.fill(); x.fillStyle = '#0a0605'; x.beginPath(); x.ellipse(X(ex), Y(ez + .0004), .003 * m, .003 * mv, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(X(ex + .0022), Y(ez + .0028), .0011 * m, .0011 * mv, 0, 0, 7); x.fill(); soft(ex, ez + h, .017, .004, 'rgba(20,10,8,.55)'); x.restore();
      x.strokeStyle = '#140b08'; x.lineCap = 'round'; x.lineWidth = (woman ? .0021 : .0015) * m; x.beginPath(); x.moveTo(X(ex - s * w), Y(ez - .001)); x.quadraticCurveTo(X(ex - s * .003), Y(ez + h * 1.65), X(ex + s * (w + (woman ? .0025 : 0))), Y(ez + (woman ? .0026 : .0014))); x.stroke(); x.strokeStyle = 'rgba(50,25,16,.5)'; x.lineWidth = .0009 * m; x.beginPath(); x.moveTo(X(ex - s * w), Y(ez + .004)); x.quadraticCurveTo(X(ex), Y(ez + h * 2.3), X(ex + s * w), Y(ez + .005)); x.stroke();
      const by = woman ? 1.5975 : 1.5965, bw = woman ? .0034 : old ? .006 : .005; for (let i = 0; i < 46; i++) { const t = i / 45, bx = s * (.0135 + .036 * t), bz = by + .0062 * Math.sin(PI * (.15 + .62 * t)) - .002 * t, q = bw * Math.sin(PI * (.2 + .78 * t)) ** .7; x.strokeStyle = `rgba(20,13,9,${.5 + .25 * (i % 3) / 2})`; x.lineWidth = .0011 * m; x.beginPath(); x.moveTo(X(bx), Y(bz - q * .5)); x.lineTo(X(bx + s * .0028), Y(bz + q * .5)); x.stroke(); } }
    const lip = woman ? (old ? '158,58,60' : '172,84,76') : '128,68,54'; x.fillStyle = `rgba(${lip},.72)`; x.beginPath(); x.moveTo(X(-.0235), Y(1.5165)); x.quadraticCurveTo(X(-.012), Y(1.5262), X(-.0045), Y(1.5268)); x.quadraticCurveTo(X(0), Y(1.525), X(.0045), Y(1.5268)); x.quadraticCurveTo(X(.012), Y(1.5262), X(.0235), Y(1.5165)); x.quadraticCurveTo(X(0), Y(1.5015), X(-.0235), Y(1.5165)); x.fill(); x.strokeStyle = 'rgba(50,18,14,.8)'; x.lineWidth = .0013 * m; x.beginPath(); x.moveTo(X(-.0235), Y(1.5168)); x.quadraticCurveTo(X(-.009), Y(1.5178), X(0), Y(1.5162)); x.quadraticCurveTo(X(.009), Y(1.5178), X(.0235), Y(1.5168)); x.stroke(); soft(0, 1.5, .018, .004, 'rgba(50,25,16,.28)'); soft(0, 1.539, .008, .004, 'rgba(50,25,16,.3)');
    if (k === 2) { for (let i = 0; i < 240; i++) { const u = (i % 120) / 119 * 2 - 1, z = 1.5335 - .006 * Math.abs(u) ** 2 - (i > 119 ? .0025 : 0); x.strokeStyle = `rgba(18,13,10,${.55 + .3 * (i % 4) / 3})`; x.lineWidth = .0011 * m; x.beginPath(); x.moveTo(X(u * .025), Y(z)); x.lineTo(X(u * .0275), Y(z - .0055)); x.stroke(); } soft(0, 1.49, .05, .035, 'rgba(30,20,16,.2)'); } if (k === 3) { x.fillStyle = '#a81c2a'; x.beginPath(); x.ellipse(X(0), Y(1.607), .0028 * m, .0028 * mv, 0, 0, 7); x.fill(); } x.restore(); });
});
let FACE = null;
// walk: legs and arms swing by the instanced value "gait" [phase, pace]; o.U.t is the clock
export function hide(o = {}) {
  FACE ||= faces(); FACE.anisotropy = 8; const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...o.more }), U = { faceMap: { value: FACE }, wt: { value: 0 } }; m.userData.U = U; m.defines = o.walk ? { WALK: '' } : {};
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 tag, fuv; attribute float who; varying vec3 vFuv; varying vec2 vKind; varying vec3 vBody; varying vec4 vHash; uniform float wt;
#ifdef WALK
attribute vec2 gait;
#endif
void turnX(inout vec3 p, inout vec3 n, vec2 o, float a){ float c = cos(a), s = sin(a); p.yz = o + mat2(c, s, -s, c) * (p.yz - o); n.yz = mat2(c, s, -s, c) * n.yz; }
void turnZ(inout vec3 p, inout vec3 n, float o, float a){ float c = cos(a), s = sin(a); p.xy = vec2(0., o) + mat2(c, s, -s, c) * (p.xy - vec2(0., o)); n.xy = mat2(c, s, -s, c) * n.xy; }`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal, posed = position; vBody = position; vFuv = vec3(fuv.xy, fuv.z); vKind = vec2(tag.x, who); vHash = vec4(.5);
{
  #ifdef USE_INSTANCING
  #ifdef WALK
  float h = gait.x;
  #else
  float h = dot(floor(instanceMatrix[3].xy * 7.), vec2(1.37, 2.113));
  #endif
  vHash = fract(sin(vec4(h, h + 3.1, h + 7.7, h + 11.3) * 12.9898) * 4375.85453);
  #endif
  float up = smoothstep(1.415, 1.5, position.z) * step(abs(tag.y) + abs(tag.z), .001);
  #ifdef WALK
  float go = min(1., gait.y), ph = wt * gait.y * 4.7 + gait.x, sw = sin(ph), side = sign(tag.y), leg = abs(tag.y);
  if (leg > 0.) { float sl = side * sw, lift = max(0., side * cos(ph)); if (leg > .97) turnX(posed, objectNormal, vec2(0., .48), -go * (.12 + .85 * lift) * smoothstep(.53, .43, position.z)); turnX(posed, objectNormal, vec2(-.005, .9), go * leg * (.42 * sl + .1 * lift)); }
  if (tag.z != 0.) { float sa = -sign(tag.z) * sw; turnX(posed, objectNormal, vec2(-.02, 1.36), go * abs(tag.z) * (.34 * sa + .05)); }
  posed.z += go * (.012 - .02 * abs(sw)); turnZ(posed, objectNormal, 0., .07 * go * sw * smoothstep(.95, 1.35, position.z) * (1. - up));
  float a = (vHash.y - .5) * .7 * (1. - .55 * go), b = (vHash.z - .55) * .22;
  #else
  float a = (vHash.y - .5) * .26, b = (vHash.z - .75) * .2;
  #endif
  if (up > 0.) { turnX(posed, objectNormal, vec2(-.015, 1.45), b * up); turnZ(posed, objectNormal, -.015, a * up); }
}`).replace('#include <begin_vertex>', 'vec3 transformed = posed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vFuv, vBody; varying vec2 vKind; varying vec4 vHash; uniform sampler2D faceMap; float fRough = .9;
float fh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float fn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y), mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + 1.), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float kd = vKind.x, near = 1. - smoothstep(5., 16., length(vViewPosition));
  if (kd < .5 || kd > 3.5) { diffuseColor.rgb *= .93 + .14 * vHash.x; if (near > 0.) { diffuseColor.rgb *= 1. + near * (.16 * (fn(vBody * vec3(38., 38., 9.)) - .5) + .1 * (fn(vBody * 240.) - .5)); if (kd > 3.5) diffuseColor.rgb *= 1. + near * .13 * sin(atan(vBody.x, vBody.y) * 150.) * smoothstep(3., 1., length(vViewPosition)); } fRough = .93; }
  else if (kd < 1.5) { float tone = vHash.w; diffuseColor.rgb *= mix(vec3(.72, .65, .59), vec3(1.2, 1.22, 1.24), tone); fRough = .58;
    if (vFuv.z > .02) { vec2 cell = vec2(mod(vKind.y + .01, 2.) >= 1. ? .5 : 0., vKind.y < 1.5 ? .5 : 0.); vec4 f = texture2D(faceMap, cell + clamp(vFuv.xy, .01, .99) * .5); diffuseColor.rgb = mix(diffuseColor.rgb, f.rgb * (.55 + .45 * min(1., vColor.g * 3.6)), f.a * smoothstep(.1, .6, vFuv.z)); } }
  else if (kd < 2.5) { diffuseColor.rgb *= .75 + .7 * vHash.z + near * .9 * (fn(vBody * vec3(330., 60., 50.)) - .4); fRough = .62; }
  else fRough = .5; }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRough;');
  };
  m.customProgramCacheKey = () => 'folk' + (o.walk ? 1 : 0); return m;
}
