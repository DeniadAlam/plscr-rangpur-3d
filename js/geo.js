// Geometry helpers. World units are metres, z is up, +y is north and +x is east.
// Every helper adds faces to a named bucket; each bucket becomes one mesh with one material.
import * as T from 'three';

const cache = new Map();
export function rgb(hex) {
  if (!cache.has(hex)) { const c = new T.Color(hex); cache.set(hex, [c.r, c.g, c.b]); }
  return cache.get(hex);
}

// everything drawn inside place(...) is turned and moved as one piece
let frame = null;
export function place(x, y, turn, draw) { const keep = frame; frame = [Math.cos(turn), Math.sin(turn), x, y]; draw(); frame = keep; }

class Bucket {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  vert(x, y, z, nx, ny, nz, u, v, c) {
    if (frame) { const [a, b, ox, oy] = frame, px = x, qx = nx; x = ox + px * a - y * b; y = oy + px * b + y * a; nx = qx * a - ny * b; ny = qx * b + ny * a; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c[0], c[1], c[2]);
    return this.p.length / 3 - 1;
  }
}

const buckets = {};
const bucket = m => buckets[m] || (buckets[m] = new Bucket());

// texture coordinates in metres, taken from the face's direction
function uv(x, y, z, nx, ny, nz) {
  if (Math.abs(nz) > .6) return [x, y];
  return Math.abs(nx) > Math.abs(ny) ? [y, z] : [x, z];
}

// a flat face through 3 or 4 points; "to" is a direction the face must look in
export function face(m, pts, color, to) {
  const b = bucket(m), c = rgb(color);
  const [a, q, r] = pts;
  let nx = (q[1] - a[1]) * (r[2] - a[2]) - (q[2] - a[2]) * (r[1] - a[1]);
  let ny = (q[2] - a[2]) * (r[0] - a[0]) - (q[0] - a[0]) * (r[2] - a[2]);
  let nz = (q[0] - a[0]) * (r[1] - a[1]) - (q[1] - a[1]) * (r[0] - a[0]);
  const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  if (to && nx * to[0] + ny * to[1] + nz * to[2] < 0) { pts = pts.slice().reverse(); nx = -nx; ny = -ny; nz = -nz; }
  const k = pts.map(p => { const t = uv(p[0], p[1], p[2], nx, ny, nz); return b.vert(p[0], p[1], p[2], nx, ny, nz, t[0], t[1], c); });
  for (let i = 2; i < k.length; i++) b.i.push(k[0], k[i - 1], k[i]);
}

export function box(m, x0, x1, y0, y1, z0, z1, color, skip = '') {
  if (!skip.includes('t')) face(m, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], color, [0, 0, 1]);
  if (!skip.includes('b') && z0 > .02) face(m, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], color, [0, 0, -1]);
  if (!skip.includes('s')) face(m, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], color, [0, -1, 0]);
  if (!skip.includes('n')) face(m, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], color, [0, 1, 0]);
  if (!skip.includes('w')) face(m, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], color, [-1, 0, 0]);
  if (!skip.includes('e')) face(m, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], color, [1, 0, 0]);
}
export const cbox = (m, x, y, z0, w, d, h, color, skip) => box(m, x - w / 2, x + w / 2, y - d / 2, y + d / 2, z0, z0 + h, color, skip);

// a box turned about z, from a to b (plan points), of a width and between two heights
export function beam(m, a, b, width, z0, z1, color, z0b = z0, z1b = z1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ox = -dy / l * width / 2, oy = dx / l * width / 2;
  const P = (p, s, z) => [p[0] + s * ox, p[1] + s * oy, z];
  face(m, [P(a, -1, z1), P(b, -1, z1b), P(b, 1, z1b), P(a, 1, z1)], color, [0, 0, 1]);
  face(m, [P(a, -1, z0), P(b, -1, z0b), P(b, 1, z0b), P(a, 1, z0)], color, [0, 0, -1]);
  face(m, [P(a, 1, z0), P(b, 1, z0b), P(b, 1, z1b), P(a, 1, z1)], color, [ox, oy, 0]);
  face(m, [P(a, -1, z0), P(b, -1, z0b), P(b, -1, z1b), P(a, -1, z1)], color, [-ox, -oy, 0]);
  face(m, [P(a, -1, z0), P(a, 1, z0), P(a, 1, z1), P(a, -1, z1)], color, [-dx, -dy, 0]);
  face(m, [P(b, -1, z0b), P(b, 1, z0b), P(b, 1, z1b), P(b, -1, z1b)], color, [dx, dy, 0]);
}
// a line whose corners are rounded with at most r metres; it never leaves the map's own outline by more than that
export function soften(P, r, closed = false, n = 5) {
  P = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > .01); const o = [], N = P.length; for (let i = 0; i < N; i++) { const p = P[i]; if (!closed && (!i || i === N - 1)) { o.push(p); continue; } const a = P[(i + N - 1) % N], b = P[(i + 1) % N], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), d = Math.min(r, la * .48, lb * .48), u = [p[0] + (a[0] - p[0]) / la * d, p[1] + (a[1] - p[1]) / la * d], v = [p[0] + (b[0] - p[0]) / lb * d, p[1] + (b[1] - p[1]) / lb * d];
    for (let k = 0; k <= n; k++) { const t = k / n; o.push([0, 1].map(j => u[j] * (1 - t) ** 2 + 2 * p[j] * t * (1 - t) + v[j] * t * t)); } } return o;
}
// the main road runs straight north, takes the turn at the banyan tree and goes on to the Chikli beel, as on the map
const ROAD = soften([[63.5, 104], [63.6, 111], [66.6, 120], [77.5, 146.5], [97, 182], [143.5, 262.5], [178, 314], [195, 341], [206, 357], [219, 389], [225, 415], [228, 437], [233, 485], [236.5, 517], [238, 540], [239.5, 583], [237.5, 645], [231, 680]], 9), MILES = ROAD.map((p, i) => i ? Math.hypot(p[0] - ROAD[i - 1][0], p[1] - ROAD[i - 1][1]) : 0); for (let i = 1; i < MILES.length; i++) MILES[i] += MILES[i - 1];
export const ROAD_END = 104 + MILES[MILES.length - 1];
export function bend(x, y) { // a place beside the straight road, put beside the real one: x, y, turn
  if (y <= 104) return [x, y, 0]; let i = 1; const s = y - 104; while (i < ROAD.length - 1 && MILES[i] < s) i++;
  const [a, b] = [ROAD[i - 1], ROAD[i]], l = MILES[i] - MILES[i - 1], t = s - MILES[i - 1], dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, o = x - 63.5; return [a[0] + dx * t + dy * o, a[1] + dy * t - dx * o, Math.atan2(-dx, dy)];
}
// a flat strip along a line, with joined corners
export function ribbon(m, pts, width, z, color) {
  const n = pts.length, side = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1; let k = 1; if (i && i < n - 1) { const e = [p[0] - a[0], p[1] - a[1]], q = Math.hypot(...e) || 1; k = Math.min(1.6, 1 / Math.max(.5, (e[0] * d[0] + e[1] * d[1]) / q / l)); } return [-d[1] / l * width / 2 * k, d[0] / l * width / 2 * k]; });
  for (let i = 1; i < n; i++) { const [a, b] = [pts[i - 1], pts[i]], [s, t] = [side[i - 1], side[i]]; face(m, [[a[0] - s[0], a[1] - s[1], z], [b[0] - t[0], b[1] - t[1], z], [b[0] + t[0], b[1] + t[1], z], [a[0] + s[0], a[1] + s[1], z]], color, [0, 0, 1]); }
}
export const path = (m, pts, width, z0, z1, color) => { for (let i = 1; i < pts.length; i++) beam(m, pts[i - 1], pts[i], width, z0, z1, color); };

export function cyl(m, x, y, z0, z1, r, color, seg = 14, r1 = r, cap = true) {
  const b = bucket(m), c = rgb(color), ring = [];
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * 2 * Math.PI, cs = Math.cos(a), sn = Math.sin(a), t = i / seg * 2 * Math.PI * r;
    ring.push([b.vert(x + r * cs, y + r * sn, z0, cs, sn, 0, t, z0, c), b.vert(x + r1 * cs, y + r1 * sn, z1, cs, sn, 0, t, z1, c)]);
  }
  for (let i = 0; i < seg; i++) b.i.push(ring[i][0], ring[i + 1][0], ring[i + 1][1], ring[i][0], ring[i + 1][1], ring[i][1]);
  if (cap) {
    const o = b.vert(x, y, z1, 0, 0, 1, x, y, c), k = [];
    for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * Math.PI; k.push(b.vert(x + r1 * Math.cos(a), y + r1 * Math.sin(a), z1, 0, 0, 1, x + r1 * Math.cos(a), y + r1 * Math.sin(a), c)); }
    for (let i = 0; i < seg; i++) b.i.push(o, k[i], k[i + 1]);
  }
}

// a rounded body from stacked oval rings: [z, half-width x, half-width y, centre x, centre y]
export function lathe(m, rings, color, seg = 8) {
  if (rings[0][0] > rings[rings.length - 1][0]) rings = rings.slice().reverse(); // always from the bottom up, so that the outside faces out
  const b = bucket(m), c = rgb(color), rows = rings.map(([z, rx, ry, cx = 0, cy = 0], k) => {
    const p = rings[Math.max(0, k - 1)], q = rings[Math.min(rings.length - 1, k + 1)], slope = (p[1] - q[1]) / ((q[0] - p[0]) || 1e-3);
    return Array.from({ length: seg + 1 }, (_, i) => { const a = i / seg * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a), l = Math.hypot(1, slope); return b.vert(cx + rx * x, cy + ry * y, z, x / l, y / l, slope / l, i / seg, z, c); });
  });
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < seg; i++) b.i.push(rows[k - 1][i], rows[k - 1][i + 1], rows[k][i + 1], rows[k - 1][i], rows[k][i + 1], rows[k][i]);
}

// ---- walls -----------------------------------------------------------------
// side: which way the wall looks (s, n, w, e). p: the wall's plane. u runs along x for s and n, along y for w and e.
const OUT = { s: [0, -1, 0], n: [0, 1, 0], w: [-1, 0, 0], e: [1, 0, 0] };
const at = (side, p, u, z, d = 0) => side === 's' ? [u, p + d, z] : side === 'n' ? [u, p - d, z] : side === 'w' ? [p + d, u, z] : [p - d, u, z];
export function pane(m, side, p, u0, u1, z0, z1, color, d = 0) {
  face(m, [at(side, p, u0, z0, d), at(side, p, u1, z0, d), at(side, p, u1, z1, d), at(side, p, u0, z1, d)], color, OUT[side]);
}
// a slab that stands out from the wall by "out" (or sits inside it for a negative start)
export function slab(m, side, p, u, z, w, h, out, color, from = 0) {
  const a = at(side, p, u - w / 2, z - h / 2, -from), b = at(side, p, u + w / 2, z + h / 2, -out);
  const back = { s: 'n', n: 's', w: 'e', e: 'w' }[side];
  box(m, Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), z - h / 2, z + h / 2, color, from === 0 ? back : '');
}

let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const reseed = n => { seed = n; };

const uniq = a => [...new Set(a.map(v => Math.round(v * 1e4) / 1e4))].sort((x, y) => x - y);
// a wall with openings. Each opening: {u, z, w, h, d: depth, fill: 'window' | 'open' | [bucket, colour], sill, frame, mull, bars}
export function wall(m, side, p, u0, u1, z0, z1, color, holes = [], inner = color) {
  const U = uniq([u0, u1, ...holes.flatMap(h => [h.u - h.w / 2, h.u + h.w / 2])]).filter(v => v >= u0 - 1e-3 && v <= u1 + 1e-3);
  const Z = uniq([z0, z1, ...holes.flatMap(h => [h.z - h.h / 2, h.z + h.h / 2])]).filter(v => v >= z0 - 1e-3 && v <= z1 + 1e-3);
  for (let i = 1; i < U.length; i++) for (let j = 1; j < Z.length; j++) {
    const u = (U[i] + U[i - 1]) / 2, z = (Z[j] + Z[j - 1]) / 2;
    if (!holes.some(h => Math.abs(u - h.u) < h.w / 2 && Math.abs(z - h.z) < h.h / 2)) pane(m, side, p, U[i - 1], U[i], Z[j - 1], Z[j], color);
  }
  for (const h of holes) opening(m, side, p, h, h.inner || inner);
}
export function opening(m, side, p, h, inner) {
  const a = h.u - h.w / 2, b = h.u + h.w / 2, lo = h.z - h.h / 2, hi = h.z + h.h / 2, d = h.d ?? .3;
  const P = (u, z, k) => at(side, p, u, z, k), al = side === 's' || side === 'n' ? [1, 0, 0] : [0, 1, 0], neg = al.map(v => -v);
  face(m, [P(a, lo, 0), P(a, lo, d), P(a, hi, d), P(a, hi, 0)], inner, al);
  face(m, [P(b, lo, 0), P(b, lo, d), P(b, hi, d), P(b, hi, 0)], inner, neg);
  face(m, [P(a, lo, 0), P(b, lo, 0), P(b, lo, d), P(a, lo, d)], inner, [0, 0, 1]);
  face(m, [P(a, hi, 0), P(b, hi, 0), P(b, hi, d), P(a, hi, d)], inner, [0, 0, -1]);
  if (h.fill === 'open') return;
  if (Array.isArray(h.fill)) { pane(h.fill[0], side, p, a, b, lo, hi, h.fill[1], d); return; }
  windowUnit(side, p, h.u, h.z, h.w, h.h, d - .02, h);
}
// glass in a frame; some panes belong to "lit" and glow after dark
export function windowUnit(side, p, u, z, w, h, d, o = {}) {
  const t = o.t ?? .06, f = o.frame || '#dcdad3', n = o.mull ?? 1, g = ['#ffffff', '#e8f0f2', '#d2dde0', '#f4f7f4'][Math.floor(rnd() * 4)];
  pane(rnd() < (o.lit ?? .5) ? 'lit' : 'glass', side, p, u - w / 2, u + w / 2, z - h / 2, z + h / 2, g, d);
  const s = (uu, zz, ww, hh) => slab('paint', side, p, uu, zz, ww, hh, -(d - .05), f, -d);
  s(u - w / 2 + t / 2, z, t, h); s(u + w / 2 - t / 2, z, t, h); s(u, z - h / 2 + t / 2, w, t); s(u, z + h / 2 - t / 2, w, t);
  for (let i = 1; i <= n; i++) s(u - w / 2 + w * i / (n + 1), z, t * .8, h);
  if (o.trans) s(u, z + h * o.trans, w, t * .8);
}
// rows and columns of openings
export const grid = (cu, cz, nu, nz, su, sz, o) => {
  const r = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nz; j++) r.push({ u: cu + (i - (nu - 1) / 2) * su, z: cz + (j - (nz - 1) / 2) * sz, ...o });
  return r;
};

// a flat roof behind a parapet
export function roof(m, x0, x1, y0, y1, h, t, deep, color, floor = '#8d8980', walls = true) {
  const f = h - deep;
  box(m, x0, x1, y0, y0 + t, h - .001, h, color, 'bsnwe'); box(m, x0, x1, y1 - t, y1, h - .001, h, color, 'bsnwe');
  box(m, x0, x0 + t, y0 + t, y1 - t, h - .001, h, color, 'bsnwe'); box(m, x1 - t, x1, y0 + t, y1 - t, h - .001, h, color, 'bsnwe');
  if (walls) {
    pane(m, 'n', y0 + t, x0 + t, x1 - t, f, h, color); pane(m, 's', y1 - t, x0 + t, x1 - t, f, h, color);
    pane(m, 'e', x0 + t, y0 + t, y1 - t, f, h, color); pane(m, 'w', x1 - t, y0 + t, y1 - t, f, h, color);
  }
  face('roof', [[x0 + t, y0 + t, f], [x1 - t, y0 + t, f], [x1 - t, y1 - t, f], [x0 + t, y1 - t, f]], floor, [0, 0, 1]);
}

// ---- shapes ------------------------------------------------------------------
const V2 = p => new T.Vector2(p[0], p[1]);
function tris(pts, holes) {
  let c = pts.map(V2); if (T.ShapeUtils.isClockWise(c)) c = c.reverse();
  const hs = holes.map(h => { let k = h.map(V2); return T.ShapeUtils.isClockWise(k) ? k : k.reverse(); });
  return { all: [c, ...hs].flat(), idx: T.ShapeUtils.triangulateShape(c, hs), rings: [c, ...hs] };
}
// plan shape raised from z0 to z1
export function prism(m, pts, z0, z1, color, o = {}) {
  const s = tris(pts, o.holes || []);
  capped(o.topMat || m, s, p => [p.x, p.y, z1], o.top || color, [0, 0, 1]);
  if (o.under) capped(m, s, p => [p.x, p.y, z0], color, [0, 0, -1]);
  if (o.sides !== false) sides(m, s, (p, k) => [p.x, p.y, k ? z1 : z0], (dx, dy) => [dy, -dx, 0], color, o.smooth);
}
// upright shape (u, z) pushed along a wall's direction, from depth 0 at plane p outwards by "out"
export function relief(m, side, p, pts, out, color, o = {}) {
  const s = tris(pts, o.holes || []), P = (q, d) => at(side, p, q.x, q.y, -d);
  capped(m, s, q => P(q, out), color, OUT[side]);
  if (o.back) capped(m, s, q => P(q, 0), color, OUT[side].map(v => -v));
  const flat = side === 's' || side === 'n';
  sides(o.sideMat || m, s, (q, k) => P(q, k ? out : 0), (du, dz) => flat ? [dz, 0, -du] : [0, dz, -du], o.sideColor || color, o.smooth);
}
function capped(m, s, put, color, n) {
  const b = bucket(m), c = rgb(color), k = s.all.map(p => { const q = put(p), t = uv(q[0], q[1], q[2], ...n); return b.vert(q[0], q[1], q[2], n[0], n[1], n[2], t[0], t[1], c); });
  for (const [i, j, l] of s.idx) {
    const A = put(s.all[i]), B = put(s.all[j]), C = put(s.all[l]);
    const cr = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) b.i.push(k[i], k[j], k[l]); else b.i.push(k[i], k[l], k[j]);
  }
}
function sides(m, s, put, normal, color, smooth) {
  for (const r of s.rings) for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], n = normal(b.x - a.x, b.y - a.y);
    face(m, [put(a, 0), put(b, 0), put(b, 1), put(a, 1)], color, n);
  }
}
export const arc = (cx, cy, rx, ry, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
export function rounded(cx, cy, w, h, r) {
  const [a, b, c, d] = Array.isArray(r) ? r : [r, r, r, r], x = w / 2, y = h / 2; // corners from the lower left, counter-clockwise
  return [...arc(cx - x + a, cy - y + a, a, a, 180, 270, 8), ...arc(cx + x - b, cy - y + b, b, b, 270, 360, 8), ...arc(cx + x - c, cy + y - c, c, c, 0, 90, 8), ...arc(cx - x + d, cy + y - d, d, d, 90, 180, 8)];
}

// ---- Bangla lettering, from outlines -----------------------------------------
let SIGNS = {};
export const setSigns = s => { SIGNS = s; };
export function letters(m, side, p, name, width, u, z, out, color) {
  const s = SIGNS[name]; if (!s) return;
  const k = width / s.w, dir = side === 's' || side === 'e' ? 1 : -1;
  for (const g of s.g) {
    const ring = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([u + dir * (r[i] - s.w / 2) * k, z - (r[i + 1] - s.h / 2) * k]); return o; };
    relief(m, side, p, ring(g[0]), out, color, { holes: g.slice(1).map(ring) });
  }
}

// ---- finished meshes -----------------------------------------------------------
export function meshes(materials) {
  const out = [];
  for (const [name, b] of Object.entries(buckets)) {
    const g = new T.BufferGeometry(), n = b.p.length / 3;
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3));
    g.setAttribute('normal', new T.BufferAttribute(Int8Array.from(b.n, v => Math.round(v * 127)), 3, true));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(b.u), 2));
    g.setAttribute('color', new T.BufferAttribute(Uint16Array.from(b.c, v => Math.round(v * 65535)), 3, true));
    g.setIndex(n > 65535 ? new T.BufferAttribute(new Uint32Array(b.i), 1) : new T.BufferAttribute(new Uint16Array(b.i), 1));
    const mesh = new T.Mesh(g, materials[name] || materials.paint); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true;
    out.push(mesh); delete buckets[name];
  }
  return out;
}
// the same faces as a loose geometry, for things that are repeated
export function take(name) {
  const b = buckets[name], g = new T.BufferGeometry(); delete buckets[name];
  g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i);
  return g;
}
// a picture on four corners: lower left, lower right, upper right, upper left as the viewer sees them
export function quad(m, pts, pic, color = '#ffffff') {
  const b = bucket(m), c = rgb(color), [a, q, , r] = pts, u = q.map((v, i) => v - a[i]), w = r.map((v, i) => v - a[i]);
  let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
  const { u0, v0, u1, v1 } = pic, T4 = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], k = pts.map((p, i) => b.vert(...p, ...n, ...T4[i], c)); b.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
}
// a board with a picture on a wall that looks s, n, w or e
export function board(side, p, u, z, w, h, pic, o = {}) {
  const out = o.out ?? .05, d = side === 's' || side === 'e' ? 1 : -1, P = (s, t) => at(side, p, u + d * s * w / 2, z + t * h / 2, -out - .004);
  if (out > .01) slab(o.mat || 'paint', side, p, u, z, w + (o.edge ?? .06), h + (o.edge ?? .06), out, o.frame || '#e8e6df', o.from ?? 0); quad(o.bucket || 'sign', [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], pic, o.color);
}
