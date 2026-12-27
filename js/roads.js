// The roads north and west of the campus with everything that stands along them: College Road from the banyan tree
// to the Eidgah corner, the stadium's own road and gate, walls, railings, shops and the buildings behind.
// Lines and outlines follow the map (© OpenStreetMap contributors); heights, colours and small things follow
// street photographs or, where nobody has photographed them, are made up.
import { box, cbox, beam, path, cyl, lathe, pane, slab, wall, prism, face, quad, board, windowUnit, roof, place, ribbon, soften, arc, relief, bend, rnd, reseed } from './geo.js';
import { rod } from './campus.js';
import { fence, blocks } from './fences.js';
import { collegeRoad } from './west.js';

const range = n => Array.from({ length: n }, (_, i) => i), PI = Math.PI;
// measured along a line: s metres from its start, off metres to the left
export class Line {
  constructor(P, r = 9) { this.P = r ? soften(P, r) : P; this.S = [0]; for (let i = 1; i < this.P.length; i++) this.S.push(this.S[i - 1] + Math.hypot(this.P[i][0] - this.P[i - 1][0], this.P[i][1] - this.P[i - 1][1])); this.len = this.S[this.S.length - 1]; }
  at(s, off = 0) { let i = 1; while (i < this.P.length - 1 && this.S[i] < s) i++; const [a, b] = [this.P[i - 1], this.P[i]], l = this.S[i] - this.S[i - 1] || 1, t = (s - this.S[i - 1]) / l, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * t - dy * off, a[1] + (b[1] - a[1]) * t + dx * off, Math.atan2(dy, dx)]; }
  part(s0, s1, off = 0, step = 3) { const n = Math.max(1, Math.round((s1 - s0) / step)); return range(n + 1).map(i => this.at(s0 + (s1 - s0) * i / n, off).slice(0, 2)); }
  near(x, y) { let d = 1e9, s = 0; for (let i = 1; i < this.P.length; i++) { const [a, b] = [this.P[i - 1], this.P[i]], u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))), e = Math.hypot(x - a[0] - u * t, y - a[1] - v * t); if (e < d) { d = e; s = this.S[i - 1] + t * (this.S[i] - this.S[i - 1]); } } return [d, s]; }
}
export const COLLEGE = new Line([[64.8, 116.4], [56, 119.4], [40, 124.5], [18, 131], [-8, 134.6], [-34, 137], [-62, 138], [-89, 137], [-106, 134], [-120, 125.5], [-131, 111.5], [-143, 96], [-155, 84.5], [-166, 81.8], [-190, 79.3], [-225, 76]], 10);
export const STADIUM_ROAD = new Line([[-83, 137.4], [-83, 148], [-82, 160], [-83, 171], [-85, 192], [-87.5, 203], [-93.5, 223], [-99, 251], [-104, 268], [-108, 287], [-105, 312], [-96, 340]], 8);
const X = x => COLLEGE.near(x, x > -100 ? 134 - Math.max(0, x) * .25 : 90)[1]; // how far along College Road a place at this x is

// a wall of concrete panels between posts, with a coping; bands: painted fields on both faces
export function panels(P, o = {}) {
  const { h = 2, t = .1, step = 2.5, col = '#d8d3c6', post = '#c9c4b6', cap = '#c4bfb1', mat = 'concrete' } = o; let k = o.seed || 0;
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) continue; const n = Math.max(1, Math.round(l / step)), at = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; beam(mat, a, b, t, 0, h, col); if (cap) beam('concrete', a, b, t + .14, h, h + .09, cap);
    place(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), () => { for (const j of range(n)) { cbox('concrete', l * j / n, 0, 0, t + .16, t + .2, h + .16, post, 'b'); k++; if (o.bands) { const c = o.bands[k % o.bands.length]; if (c) for (const s of [-1, 1]) { const y = s * (t / 2 + .012), u0 = l * (j + .09) / n, u1 = l * (j + .91) / n; face('paint', [[u0, y, .28], [u1, y, .28], [u1, y, h - .28], [u0, y, h - .28]], c, [0, s, 0]); if (k % 3 === 0) for (const r of range(3)) { const z = h * .38 + r * .26, w = (u1 - u0) * [.7, .52, .62][r]; face('paint', [[u0 + (u1 - u0 - w) / 2, y + s * .004, z], [u0 + (u1 - u0 + w) / 2, y + s * .004, z], [u0 + (u1 - u0 + w) / 2, y + s * .004, z + .11], [u0 + (u1 - u0 - w) / 2, y + s * .004, z + .11]], '#f3f1ea', [0, s, 0]); } } } } });
    void at;
  }
  const e = P[P.length - 1]; cbox('concrete', e[0], e[1], 0, t + .2, t + .2, h + .16, post, 'b');
}
// a low wall with posts that carries an iron fence of the given kind
export function lowWall(P, id, o = {}) {
  const { h = .8, t = .2, col = '#b9b5a9', cap = '#a9a498', step = 2.8, tall = h + .95, post = '#cbc7bb' } = o; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]]; beam('concrete', a, b, t, 0, h, col); beam(o.capMat || 'concrete', a, b, t + .08, h, h + .09, cap); }
  const L = new Line(P, 0), n = Math.max(1, Math.round(L.len / step)); if (o.posts !== false) for (const i of range(n + 1)) { const [x, y, w] = L.at(L.len * i / n); place(x, y, w, () => { cbox('concrete', 0, 0, 0, .28, .3, tall, post, 'b'); cbox('concrete', 0, 0, tall, .38, .4, .08, cap); }); } fence(id, L.part(0, L.len, 0, step));
}
export const kerb = (L, s0, s1, off, c = '#c2bdb0') => { const P = L.part(s0, s1, off, 4); for (let i = 1; i < P.length; i++) beam('concrete', P[i - 1], P[i], .16, 0, .15, i % 2 ? c : '#b4afa2'); };
const strip = (m, L, s0, s1, off, w, z, c) => ribbon(m, L.part(s0, s1, off, 4), w, z, c);
// two sheet leaves on square piers
export function gate(L, s, off, w, o = {}) { const [x, y, a] = L.at(s, off); place(x, y, a, () => { const h = o.h || 2, c = o.col || '#8d979e', p = o.pier || '#cfcabd'; for (const k of [-1, 1]) { cbox('concrete', k * (w / 2 + .2), 0, 0, .42, .42, h + .35, p, 'b'); cbox('concrete', k * (w / 2 + .2), 0, h + .35, .56, .56, .1, '#b5b0a3'); const u0 = k < 0 ? -w / 2 : .03, u1 = k < 0 ? -.03 : w / 2; box('metal', u0, u1, -.025, .025, .12, h, c); for (const z of [.14, h * .52, h - .04]) box('metal', u0, u1, -.055, .055, z, z + .07, '#77818a'); for (const u of [u0, (u0 + u1) / 2, u1]) box('metal', u - .03, u + .03, -.055, .055, .12, h + .02, '#77818a'); } }); const q = L.at(s - w / 2, off), r = L.at(s + w / 2, off); blocks.push([q, r]); }
// a tin shop: front looks along +y of its own frame
export function shop(x, y, a, w, i, P) {
  place(x, y, a, () => {
    const D = 3.4, tin = ['#8a7b70', '#9aa3a6', '#7f8f96', '#a4553f', '#6f8fa6'][i % 5], wallC = ['#7fa7b8', '#c9b48c', '#9fb39a', '#c7a08e', '#b9bcc0'][(i * 3) % 5], open = i % 3 !== 1; box('tin', -w / 2, w / 2, -D, open ? -.5 : -.06, 0, 2.6, wallC, open ? 'bnt' : 'bt');
    face('tin', [[-w / 2 - .15, -D - .2, 2.62], [w / 2 + .15, -D - .2, 2.62], [w / 2 + .15, 1, 2.92 - .5 + .28], [-w / 2 - .15, 1, 2.7]], tin, [0, 0, 1]); for (const s of [-1, 1]) { rod('wood', [s * (w / 2 - .06), .9, 0], [s * (w / 2 - .06), .9, 2.66], .07, '#8a6a48'); box('wood', s * (w / 2) - (s > 0 ? .08 : 0), s * (w / 2) + (s > 0 ? 0 : .08), -.5, 0, 0, 2.6, wallC); }
    if (open) { quad('sign', [[w / 2, -.5, .7], [-w / 2, -.5, .7], [-w / 2, -.5, 2.3], [w / 2, -.5, 2.3]], P.shelf[i % 3]); box('wood', -w / 2 + .1, w / 2 - .1, -.45, -.05, 0, .82, ['#8a5a34', '#4f7f63', '#3f6fa0'][i % 3]); for (const k of range(5)) cbox('paint', -w / 2 + .5 + k * (w - 1) / 4, -.24, .82, .22, .2, .08 + ((i * 7 + k * 3) % 5) * .04, ['#c0392b', '#e8d9b0', '#2f7a4a', '#d9a441', '#3b6ea8'][(k + i) % 5]); }
    else quad('sign', [[w / 2 - .1, -.05, .05], [-w / 2 + .1, -.05, .05], [-w / 2 + .1, -.05, 2.3], [w / 2 - .1, -.05, 2.3]], P.shutter); board('n', 0, 0, 2.62, w - .3, .56, P['sh' + (1 + i * 5 % 8)], { out: .08, from: -.04 });
  });
}
// a plain house block in its own frame: windows by the row, floor bands, a roof with a parapet
export function block(cx, cy, turn, W, D, floors, o = {}) {
  const F = o.F || 3.4, H = floors * F + (o.base || .4), c = o.col || '#e6e1d4', t = o.trim || '#b9674a', st = o.step || 3.4; place(cx, cy, turn, () => {
    box('plaster', -W, W, -D, D, 0, H, c, 'tb'); if (o.foot) for (const [s, p, a] of [['s', -D, W], ['n', D, W], ['w', -W, D], ['e', W, D]]) slab('brick', s, p, 0, o.foot / 2, 2 * a, o.foot, .05, o.footCol || '#d9a48f');
    for (const [s, p, a] of [['s', -D, W], ['n', D, W], ['w', -W, D], ['e', W, D]]) { const n = Math.max(1, Math.round(2 * a / st)), b = 2 * a / n; for (const i of range(n)) for (const f of range(floors)) { if (o.door === s && !f && i === n >> 1) { pane('wood', s, p, -a + i * b + b * .22, -a + (i + 1) * b - b * .22, .1, 2.6, '#5a4a3c', -.03); continue; } if (o.skip?.(s, i, f)) continue; windowUnit(s, p, -a + (i + .5) * b, (o.base || .4) + f * F + 1.75, o.w || 1.7, o.h || 1.45, -.03, { mull: 2, frame: o.frame || '#e4e4de' }); slab('concrete', s, p, -a + (i + .5) * b, (o.base || .4) + f * F + 2.62, (o.w || 1.7) + .4, .07, .4, '#cfcabc'); }
      if (o.bands !== false) for (const f of range(floors)) slab('plaster', s, p, 0, (o.base || .4) + (f + 1) * F - .14, 2 * a + .1, .26, .06, t); if (o.fins) for (const i of range(n + 1)) slab(o.finMat || 'plaster', s, p, -a + i * b, H / 2, o.fins, H, .22, o.finCol || t); }
    roof('plaster', -W - .1, W + .1, -D - .1, D + .1, H + .9, .2, .9, o.top || c); if (o.stairs !== false) { cbox('plaster', W * .4, 0, H, 4.2, 4.6, 2.8, c); cbox('concrete', W * .4, 0, H + 2.8, 4.8, 5.2, .16, t); for (const k of [0, 1.8]) { cyl('paint', -W * .4 + k, 0, H, H + 1.5, .68, '#26282b', 14); cyl('paint', -W * .4 + k, 0, H + 1.5, H + 1.72, .68, '#26282b', 14, .28); } } o.more?.(H);
  });
}

export function roads(P) {
  reseed(6121); const C = COLLEGE, S = STADIUM_ROAD;
  // ---- College Road and the stadium's road
  ribbon('soil', C.part(0, C.len, 0, 4), 10.6, -.05, '#d6cbb8'); ribbon('asphalt', C.part(0, C.len, 0, 4), 6.5, -.012, '#ffffff'); for (const o of [-3, 3]) ribbon('paint', C.part(16, C.len - 7, o, 5), .09, -.002, '#d9d7ce');
  ribbon('soil', S.part(2, S.len, 0, 4), 7.6, -.046, '#d6cbb8'); ribbon('concrete', S.part(2, S.len, 0, 4), 5, -.006, '#c6c0b2'); ribbon('concrete', [[-83, 134], [-83, 143]], 9, -.008, '#c6c0b2');
  const j0 = X(-83) - 5.2, j1 = X(-83) + 5.2, g0 = X(3), g1 = X(-7); // the mouths of the stadium's road and of the indoor hall's drive
  // the kerbs and the footpath on the south side
  for (const [a, b] of [[13, j0], [j1, C.len - 9]]) if (b > a) kerb(C, a, b, -3.45); kerb(C, 30, C.len - 10, 3.45); strip('pave', C, 30, C.len - 10, 4.35, 1.65, .135, '#c9b9ac'); kerb(C, 30, C.len - 10, 5.2, '#a9a498');
  for (const x of [25, -70]) strip('concrete', C, X(x) - 2.4, X(x) + 2.4, 4.6, 2.6, .15, '#bdb7a9');
  // the corners where College Road meets the main road
  prism('asphalt', [[58.4, 108.6], [59.6, 122], [51, 124.4], [49, 118.2], [53, 116.6], [56, 113.6]], -.03, -.013, '#ffffff', { sides: false }); prism('asphalt', [[60, 117], [66, 129.6], [61.6, 124.4], [56, 122.4], [50, 124.4]], -.03, -.0135, '#ffffff', { sides: false }); prism('concrete', [[56.7, 104], [56.8, 113], [52.6, 116.8], [47.4, 118.7], [46, 114.4], [52.4, 109]], -.05, -.024, '#c6bca9', { sides: false });
  // ---- south side: shops at the corner, then the low wall with its dark red railing, the badminton hall, the pond
  for (const i of range(4)) { const [x, y, a] = C.at(15.6 + i * 3.35, 6.1); shop(x, y, a + PI, 3.2, i + 2, P); }
  const so = 5.75, gate1 = X(25), gate2 = X(-70); lowWall(C.part(30.5, gate1 - 2.3, so), 'redrail'); lowWall(C.part(gate1 + 2.3, gate2 - 2.3, so), 'redrail'); gate(C, gate1, so, 4); gate(C, gate2, so, 4);
  { const a = X(-74.5), b = X(-101); for (const k of range(3)) { const [x, y] = C.at(a + (b - a) * (.3 + k * .2), 6.2); cyl('paint', x, y, 0, .62, .62, '#b3392c', 20, .72); cyl('soil', x, y, .6, .64, .64, '#6b5136', 16); } panels(C.part(b + 1, b + 7, so), { h: 1.6, col: '#dfe5e6' }); }
  lowWall(C.part(X(-103) + 1.5, C.len - 13, so + .2), 'rust', { h: .42, posts: false, col: '#aaa598', cap: '#9c978a' });
  // ---- north side: the painted wall before the indoor hall, its gate, grey pickets, the stadium's gate
  panels(C.part(X(43), g0 - .3, -5.6), { h: 2.05, bands: ['#3f6fae', null, '#3f8f63', '#b8463a', null, '#d9b44a', '#3f6fae', null, '#3f8f63'] }); fence('barbed', C.part(X(43), g0 - .3, -5.6), { z: 2.14, open: true });
  { const [x, y, a] = C.at((g0 + g1) / 2, -6.6); place(x, y, a + PI, () => { // the drive to the indoor hall: a white portal, stone wings and grey leaves
    for (const s of [-1, 1]) { cbox('plaster', s * 3.9, 0, 0, .7, .7, 4.5, '#f1efe8', 'b'); const w = arc(s * 6.6, -.1, 2.4, 1.1, s > 0 ? 180 : 0, s > 0 ? 270 : -90, 6); for (let i = 1; i < w.length; i++) beam('rock', w[i - 1], w[i], .3, 0, 1.25, '#b9a88e'); for (const k of range(2)) { const u = s * (3.4 - k * .02); void u; } rod('steel', [s * 3.4, .1, .1], [s * 3.4, .1, 2.2], .07, '#8d979e'); for (const z of [.15, 1.1, 2.15]) rod('steel', [s * 3.4, .1, z], [s * 3.1, 2.9, z], .05, '#8d979e'); for (const i of range(10)) { const t = (i + 1) / 10; rod('steel', [s * (3.4 - .3 * t), .1 + 2.8 * t, .15], [s * (3.4 - .3 * t), .1 + 2.8 * t, 2.15], .028, '#9aa4ab'); } }
    box('plaster', -4.7, 4.7, -.9, .9, 4.5, 4.85, '#f1efe8'); box('plaster', -4.5, 4.5, -.7, .7, 4.85, 5.05, '#c96f4d'); }); ribbon('concrete', [[-2, 137], [-2, 158], [2, 162]], 6.4, -.004, '#c6c0b2'); }
  lowWall(C.part(g1 + .4, j0 - 1.5, -5.6), 'steelpick', { h: .82, cap: '#a5533f', capMat: 'brick', tall: 2 });
  // the stadium's gate: brick pillars, open grey leaves and the banner on its white columns
  { const [x, y] = S.at(4.6); place(x, y, 0, () => {
    for (const s of [-1, 1]) { cbox('brick', s * 3.55, 0, 0, 1.05, 1.05, 3.5, '#d08f7c', 'b'); cbox('concrete', s * 3.55, 0, 3.5, 1.35, 1.35, .16, '#cdc7b9'); cbox('concrete', s * 3.55, 0, 3.66, .95, .95, .18, '#cdc7b9'); cyl('gloss', s * 3.55, 0, 3.84, 4.2, .2, '#f4f0e2', 14, .16); for (const z of [.18, 1.2, 2.4]) rod('metal', [s * 3, .3, z], [s * 2.9, 3.3, z], .06, '#7d8890'); box('metal', s * 2.95 - .02, s * 2.95 + .02, .3, 3.3, .2, 2.42, '#939ea6'); for (const i of range(4)) rod('metal', [s * (3 - .033 * i), .3 + i, .18], [s * (3 - .033 * i), .3 + i, 2.42], .055, '#7d8890');
      cyl('plaster', s * 4.5, 4.4, 0, 5.9, .22, '#f3f2ec', 16); cyl('concrete', s * 4.5, 4.4, 0, .4, .36, '#bcb6a8', 16); cyl('plaster', s * 4.5, 4.4, 5.9, 6.05, .32, '#f3f2ec', 16); }
    box('metal', -4.5, 4.5, 4.34, 4.46, 5.72, 5.84, '#e9e8e2'); board('s', 4.34, 0, 5.02, 8.3, 1.02, P['stadium-gate'], { out: .05, frame: '#e9e8e2', from: -.08 }); board('n', 4.46, 0, 5.02, 8.3, 1.02, P['stadium-gate'], { out: .05, frame: '#e9e8e2', from: -.08 }); }); }
  panels([[-79, 142], [-76.8, 141.9], C.at(j0 - 1.5, -5.6).slice(0, 2)], { h: 1.9, col: '#c9a08c', mat: 'brick', step: 2.4 }); panels([[-87.2, 142], [-94, 141.4], [-103.4, 140.4]], { h: 1.9, col: '#d8cdb6', step: 2.6 });
  // both sides of the stadium's road
  kerb(S, 9, S.len, 2.6); kerb(S, 9, S.len, -2.6); panels(S.part(56, 118, 5.2), { h: 1.5, col: '#cfc8b8', step: 2.7 }); lowWall(S.part(12, 34, -5), 'steelpick', { h: .5, posts: false, cap: '#a5533f', capMat: 'brick' });
  // ---- the shops along the main road's west side, up to the corner, and the wall on the east side
  for (const i of range(10)) shop(56.2, 75.4 + i * 3.42, -PI / 2, 3.25, i, P); panels([[57.2, 51.7], [57.2, 73.4]], { h: 1.9, col: '#c98f7c', mat: 'brick', step: 3 }); panels([[56.6, 72.6], [-66, 72]], { h: 2.1, col: '#dcd6c6', step: 3 });
  panels(range(5).map(i => bend(72.1, 98 + i * 3).slice(0, 2)), { h: 2.15, col: '#bdb8ac', bands: [null, '#dfe7ea', null, '#e9dfc2'] });
  // ---- the banyan at the fork, in its round blue wall, with the small shrine behind it
  { const [bx, by] = FORK, blue = '#8fc1dd'; prism('soil', arc(bx, by, 2.95, 2.95, 0, 345, 23), 0, .7, '#8a7458', { sides: false }); prism('plaster', arc(bx, by, 3.3, 3.3, 0, 350, 35), 0, .82, blue, { holes: [arc(bx, by, 2.95, 2.95, 0, 350, 35)] }); prism('plaster', arc(bx, by, 3.42, 3.42, 0, 350, 35), .82, .92, '#eef3f4', { holes: [arc(bx, by, 2.86, 2.86, 0, 350, 35)] });
    for (const i of range(13)) { const a = i / 13 * 6.283 + rnd() * .3, r = 1.1 + rnd() * 1.3, c = i % 3 ? '#8d7c68' : '#7fb0cc'; let q = [bx + .45 * Math.cos(a), by + .45 * Math.sin(a), 1.7 + rnd()]; for (const k of [.35, .7, 1]) { const p = [bx + (.45 + (r - .45) * k) * Math.cos(a + k * .3), by + (.45 + (r - .45) * k) * Math.sin(a + k * .3), Math.max(.72, 1.7 * (1 - k) ** 1.6 + .7)]; rod('bark', q, p, .3 * (1.15 - k * .7), c); q = p; } } cyl('cloth2', bx, by, 1.5, 2.25, .78, '#c8402f', 18, .74, false);
    place(bx - 8.5, by + 6.5, -.42, () => { const w = '#e9d9b0', r = '#c2452f'; cbox('plaster', 0, 0, 0, 4.4, 3.8, .45, '#c9b79a'); box('plaster', -1.6, 1.6, -1.2, 1.5, .45, 3.1, w); relief('plaster', 's', -1.2, [[-1.7, .45], [1.7, .45], [1.7, 3.15], [-1.7, 3.15]], .12, r, { holes: [[[-.75, .46], [.75, .46], ...arc(0, 1.9, .75, .7, 0, 180, 10)]] }); box('plaster', -1.9, 1.9, -1.55, 1.75, 3.1, 3.3, r); lathe('plaster', [[3.3, 1.5, 1.35, 0, .1], [4, 1.35, 1.2, 0, .1], [4.8, .95, .85, 0, .1], [5.5, .45, .4, 0, .1], [5.8, .2, .2, 0, .1]], '#e2a24a', 16); lathe('gold', [[5.75, .24, .24, 0, .1], [6, .3, .3, 0, .1], [6.25, .1, .1, 0, .1], [6.6, .03, .03, 0, .1]], '#e8c15a', 12); board('s', -1.33, 0, 2.86, 2.7, .3, P.shrine, { out: .03 }); });
    for (const [a, b] of [[[bx - 13, by + 4], [bx - 11.6, by + 11.6]], [[bx - 11.6, by + 11.6], [bx + 3.6, by + 12.6]]]) beam('tin', a, b, .06, 0, 2.2, '#8f9ba0'); prism('concrete', [[bx + 7, by - 6.4], [bx + 8.6, by + 4], [bx + 3, by + 11], [bx - 11, by + 10], [bx - 12, by + 2]], -.05, .02, '#c3bba9', { sides: false }); }
  // ---- buildings -------------------------------------------------------------------------------
  // the indoor stadium: grey walls, orange fins of many heights, thin slits of glass, a low gable
  { const [x0, x1, y0, y1] = [3, 45, 143.4, 176], H = 12.4, c = '#b9bbb8', o = '#d0683f', dark = '#3f4648'; box('plaster', x0, x1, y0, y1, 0, H, c, 'tb'); for (const [s, p, a, b] of [['s', y0, x0, x1], ['n', y1, x0, x1], ['e', x1, y0, y1], ['w', x0, y0, y1]]) { const n = Math.round((b - a) / 3), d = (b - a) / n; for (const i of range(n + 1)) { const h = [H - .6, H - 2.8, H - 1.6, H - 4.2, H - 1][i * 3 % 5]; slab('plaster', s, p, a + i * d, h / 2, .42, h, .5, i % 2 ? o : '#d98a5f'); } for (const i of range(n)) for (const k of [.3, .7]) if ((i * 2 + (k > .5)) % 3) slab('glass', s, p, a + (i + k) * d, 7.2 + (i % 3) * .5, .34, 4.6, .03, '#ffffff'); slab('plaster', s, p, (a + b) / 2, .6, b - a, 1.2, .08, '#8d9190'); slab('plaster', s, p, (a + b) / 2, H - .25, b - a + .4, .5, .6, dark); }
    const m = (y0 + y1) / 2, R = 2.6; for (const [a, b] of [[y0 - .8, m], [y1 + .8, m]]) face('sheet', [[x0 - .9, a, H - .05], [x1 + .9, a, H - .05], [x1 + .9, b, H + R], [x0 - .9, b, H + R]], '#aab1b5', [0, 0, 1]); for (const x of [x0, x1]) face('plaster', [[x, y0, H], [x, y1, H], [x, m, H + R - .1]], c, [x - 20, 0, 0]);
    board('s', y0, 24, 10.6, 17, 1.5, P.indoor, { out: .62, frame: '#f2f1ec' }); box('plaster', x0 - 4.4, x0, 154, 166, 3.7, 4.1, '#f1efe8'); for (const y of [154.5, 160, 165.5]) cyl('plaster', x0 - 4, y, 0, 3.7, .24, '#f1efe8', 14); pane('glass', 'w', x0, 156, 164, .1, 3.2, '#ffffff', -.56); for (const i of range(5)) slab('metal', 'w', x0, 156 + i * 2, 1.65, .08, 3.2, .6, '#dfe3e4'); }
  // the white building of the stadium's side, orange below, with a wide roof; the long low shed before it
  block(-21.5, 175.4, -.11, 16.4, 5.6, 4, { col: '#eeece5', trim: '#8f9698', foot: 1.3, footCol: '#e0885f', fins: .5, finCol: '#9aa1a3', step: 3.3, F: 3.3, more: H => { box('concrete', -17.6, 17.6, -6.9, 6.9, H + .9, H + 1.12, '#f1efe8'); cbox('plaster', -7, 0, H + 1.12, 8, 7, 2.8, '#eeece5'); cbox('concrete', -7, 0, H + 3.92, 9.4, 8.4, .18, '#d0683f'); }, stairs: false });
  place(-34.6, 147, -.06, () => { box('plaster', -10.2, 10.2, .4, 3, 0, 3.4, '#e4ddcb', 'tb'); for (const i of range(7)) cyl('metal', -9.6 + i * 3.2, -3, 0, 3.05, .06, '#8b9196', 10); face('sheet', [[-10.8, -3.6, 3], [10.8, -3.6, 3], [10.8, 3.4, 3.9], [-10.8, 3.4, 3.9]], '#9fb0b8', [0, 0, 1]); for (const i of range(5)) windowUnit('s', .4, -8 + i * 4, 1.8, 1.6, 1.3, -.03, { mull: 2 }); });
  // south of the road: the white building with orange fins and its tall terracotta tower
  { const o = { col: '#efede6', trim: '#d8d3c6', fins: .46, finMat: 'brick', finCol: '#d99a82', F: 3.45, step: 3.6 }; block(14, 110.4, 0, 22, 6.4, 4, { ...o, door: 'n' }); block(-1.6, 94.6, 0, 6.4, 8.6, 4, { ...o, stairs: false }); block(31.2, 92.2, -.03, 7, 11.2, 3, { ...o, stairs: false }); box('brick', 5.2, 9.6, 100.6, 104.2, 0, 19.5, '#d08a72'); for (const [a, b] of [[5.2, 9.6]]) for (const z of [15.4, 17.4]) box('concrete', a - .12, b + .12, 100.48, 104.32, z, z + .2, '#efede6'); cbox('concrete', 7.4, 102.4, 19.5, 5.2, 4.4, .22, '#efede6'); }
  block(-18.6, 99, .1, 6.4, 16.6, 3, { col: '#e8dfc8', trim: '#a65f55', foot: 1, door: 'n' }); block(-56.6, 101, 0, 6.6, 7, 6, { col: '#e5dcc6', trim: '#cdbf9f', F: 3.2, door: 'n' });
  block(-64.6, 121, -.1, 5.4, 8.8, 2, { col: '#e6d9bd', trim: '#7d2f2a', foot: 1.6, footCol: '#8c4a3f', door: 'n', step: 3 });
  // the football club's long room under red tin, and a small house in the bend
  place(-103.4, 183.4, -.05, () => { const W = 17.4; box('plaster', -W, W, -2.6, 3, 0, 3.3, '#e7dcc4', 'tb'); for (const i of range(9)) { const u = -W + 1.9 + i * 3.9; if (i % 3 === 1) pane('wood', 's', -2.6, u - .6, u + .6, .1, 2.3, '#4f6f5a', -.03); else windowUnit('s', -2.6, u, 1.7, 1.4, 1.2, -.03, { mull: 1 }); } for (const i of range(10)) cbox('plaster', -W + .2 + i * 3.82, -4.2, 0, .24, .24, 2.9, '#f1ece0'); face('tin', [[-W - .5, -4.7, 2.86], [W + .5, -4.7, 2.86], [W + .5, .2, 4.9], [-W - .5, .2, 4.9]], '#b04a38', [0, 0, 1]); face('tin', [[-W - .5, 3.6, 3.2], [W + .5, 3.6, 3.2], [W + .5, .2, 4.9], [-W - .5, .2, 4.9]], '#a4442f', [0, 0, 1]); for (const s of [-1, 1]) face('plaster', [[s * W, -2.6, 3.3], [s * W, 3, 3.3], [s * W, .2, 4.8]], '#e7dcc4', [s, 0, 0]); });
  block(-106.4, 161.4, -.24, 5.6, 4.4, 1, { col: '#d9d2c2', trim: '#a9a294', stairs: false, door: 's' });
  // the stadium's pavilion beside the road
  place(-91.4, 286, -.16, () => { const W = 6.4, D = 19, F = 3.6, c = '#e9e3d3'; box('plaster', -W, W, -D, D, 0, F * 2, c, 'tb'); for (const f of [0, 1]) { for (const i of range(10)) windowUnit('w', -W, -17 + i * 3.8, 1.8 + f * F, 1.9, 1.4, -.03, { mull: 2 }); slab('plaster', 'w', -W, 0, F * (f + 1) - .15, 2 * D, .3, .3, '#4a78b8'); } for (const i of range(6)) box('concrete', -W + 2 + i * 1.75, W + 1.4, -D, D, F * 2 - i * .62, F * 2 - i * .62 + .02, '#d5d0c3'); for (const i of range(6)) { box('concrete', -W + i * 2, -W + i * 2 + 2, -D, D, F, F * 2 + 2.2 - i * .45, '#d5d0c3', 'b'); } for (const i of range(7)) { const y = -D + 1 + i * 6; rod('metal', [-W + .3, y, F * 2 + 2], [-W + .3, y, F * 2 + 6.2], .14, '#dfe3e4'); rod('metal', [-W + .3, y, F * 2 + 6.1], [W + 1, y, F * 2 + 5.2], .12, '#dfe3e4'); } face('tin', [[-W - 1, -D - .6, F * 2 + 6.4], [-W - 1, D + .6, F * 2 + 6.4], [W + 1.6, D + .6, F * 2 + 5.3], [W + 1.6, -D - .6, F * 2 + 5.3]], '#7fa9c4', [0, 0, 1]); pane('wood', 'w', -W, -1.4, 1.4, .1, 2.6, '#5a4a3c', -.05); });
  // ---- poles and cables along College Road
  const poles = [15, 46, 80, 110, 139, 169, 199, 229, 260, 291].map(s => C.at(s, -4.4)), Hp = 8.2; for (const [x, y, a] of poles) { cyl('concrete', x, y, 0, Hp + .5, .17, '#b5b0a5', 10, .11); place(x, y, a, () => { box('metal', -.05, .05, -.9, .9, Hp - .1, Hp, '#6b6f72'); for (const s of [-.8, 0, .8]) cyl('paint', 0, s, Hp, Hp + .2, .055, '#7a3e2c', 8, .04); }); }
  for (let i = 1; i < poles.length; i++) { const [a, b] = [poles[i - 1], poles[i]], w = (a[2] + b[2]) / 2; for (const [o, z, sag] of [[-.8, Hp + .2, .6], [0, Hp + .2, .66], [.8, Hp + .2, .58], [.12, 6.4, 1], [.1, 6.2, 1.15]]) { const q = t => [a[0] + (b[0] - a[0]) * t - Math.sin(w) * o, a[1] + (b[1] - a[1]) * t + Math.cos(w) * o, z - sag * 4 * t * (1 - t)]; for (const k of range(7)) rod('wire', q(k / 7), q((k + 1) / 7), .018, '#2c2e31'); } }
}
export const FORK = [56.6, 130.6];
// along the main road where no house stands: tin shops with their fronts to the road; kerb and drain on both sides
export function roadside2(P, busy, crossing) {
  let n = 3; const put = []; for (const s of [-1, 1]) for (let y = s < 0 ? 141 : 112; y < 292; y += 3.45) { const x = 63.5 + s * 8, F = bend(x, y), a = F[2] + (s < 0 ? -PI / 2 : PI / 2); let free = true; for (const o of [.6, 2, 3.6]) for (const u of [-1.6, 0, 1.6]) { const [bx, by] = bend(63.5 + s * (8 + o), y + u); if (busy(bx, by) || crossing(bx, by, 3)) free = false; } if (!free || n % 7 === 0) { n++; continue; } shop(F[0], F[1], a, 3.3, n++, P); put.push(bend(63.5 + s * 9.7, y)); }
  for (const s of [-1, 1]) for (let y = 104; y < 720; y += 5) { const o = 63.5 + s * 7, a = bend(o, y), b = bend(o, y + 5), m = bend(o, y + 2.5); if (crossing(m[0], m[1], 4.4) || (s < 0 && y > 103 && y < 124)) continue; beam('concrete', a, b, .2, -.03, .13, '#bab5a8'); if (y < 290) { const c = bend(63.5 + s * 7.5, y), d = bend(63.5 + s * 7.5, y + 4.9); beam('concrete', c, d, .62, -.03, .08, y % 10 ? '#b9b4a7' : '#c6c1b4'); } }
  return put;
}
// where trees stand along these roads: kind → x, y, size
export function roadTrees() {
  reseed(977); const o = { rain: [[...FORK, 1.18]], mango: [], slim: [], palm: [], debdaru: [] }, C = COLLEGE, S = STADIUM_ROAD;
  for (const x of [38, 30, 21, 12]) { const [a, b] = C.at(X(x), -8.4); o.mango.push([a, b, .8 + rnd() * .2]); } for (const x of [-14, -24, -46, -58, -68]) { const [a, b] = C.at(X(x), -9 - rnd() * 2); o[rnd() < .5 ? 'mango' : 'slim'].push([a, b, .85 + rnd() * .3]); }
  for (const x of [36, 14, 2, -12, -31, -44]) { const [a, b] = C.at(X(x), 7.6); o.slim.push([a, b, .7 + rnd() * .25]); } for (const s of [178, 186, 197, 209, 222, 236]) { const [a, b] = C.at(s, 8.2); o.mango.push([a, b, .8 + rnd() * .3]); } for (const s of [250, 262, 275, 288]) { const [a, b] = C.at(s, 8); o[rnd() < .5 ? 'slim' : 'mango'].push([a, b, .9 + rnd() * .2]); }
  for (let s = 40; s < S.len; s += 13) { const [a, b] = S.at(s, 7.4 + rnd()); o[rnd() < .6 ? 'mango' : 'slim'].push([a, b, .8 + rnd() * .3]); } for (const [x, y] of [[-70, 156], [-66, 166], [-74, 168], [-58, 150], [-61, 162], [-48, 158], [50, 150], [51, 163], [52, 176], [48, 186], [38, 183], [20, 181], [-80, 210]]) o[rnd() < .6 ? 'mango' : 'slim'].push([x, y, .8 + rnd() * .35]);
  for (const y of [116, 131, 214, 236]) { const [a, b] = bend(75.4, y); if (y > 200) o.mango.push([a, b, .9]); } for (const y of [60, 66]) o.slim.push([53, y, .8]); o.palm.push([44, 137, 1], [47.5, 139, .9]); return o;
}
