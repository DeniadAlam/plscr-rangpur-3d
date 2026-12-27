// The town around the campus: houses, roads and ponds where the map has them (© OpenStreetMap contributors).
// The map gives only their outlines; heights, colours and windows are invented.
import * as T from 'three';
import { face, prism, ribbon, box, cbox, cyl, pane, board, windowUnit, place, bend, rnd, reseed, rgb, take, soften, ROAD_END } from './geo.js';
import { collegeRoad } from './west.js';
import { COLLEGE, Line, STADIUM_ROAD, roadside2 } from './roads.js';
import { PARK, SOUTH, WATER } from './beel.js';
import { SITE } from './girls.js';

const PI = Math.PI, range = n => Array.from({ length: n }, (_, i) => i), WALLS = ['#d9cdb8', '#c9d0cf', '#cfae98', '#e0dacd', '#cfcabd', '#c6b59c', '#dfddd6', '#bccac0', '#d8c79a', '#c5a08c', '#b9c4cf', '#e3d6c4'], TIN = ['#8d7468', '#9aa3a6', '#7f8f96', '#a08a7c', '#6f8fa6', '#a4553f'];
export const lamp = { value: 0 }, STADIUM = [-11, 277]; const BEEL_ID = 180017961;
const E0 = -1000, CELL = 2.5, M0 = 800; // a coarse chart of what stands where
export class Chart {
  constructor() { this.g = new Uint8Array(M0 * M0); }
  poly(P, grow = 0) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const c = v => Math.max(0, Math.min(M0 - 1, Math.floor((v - E0) / CELL))); for (let j = c(y0 - grow); j <= c(y1 + grow); j++) for (let i = c(x0 - grow); i <= c(x1 + grow); i++) { const x = E0 + (i + .5) * CELL, y = E0 + (j + .5) * CELL; let inn = false, d = 1e9; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [p, q] = P[a], [r, s] = P[b]; if ((q > y) !== (s > y) && x < (r - p) * (y - q) / (s - q) + p) inn = !inn; if (grow) { const u = r - p, v = s - q, t = Math.min(1, Math.max(0, ((x - p) * u + (y - q) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - p - u * t, y - q - v * t)); } } if (inn || d < grow) this.g[j * M0 + i] = 1; } }
  line(P, w) { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = 0; k <= n; k++) this.spot(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, w); } }
  spot(x, y, r) { const c = v => Math.max(0, Math.min(M0 - 1, Math.floor((v - E0) / CELL))); for (let j = c(y - r); j <= c(y + r); j++) for (let i = c(x - r); i <= c(x + r); i++) this.g[j * M0 + i] = 1; }
  busy(x, y) { const i = Math.floor((x - E0) / CELL), j = Math.floor((y - E0) / CELL); return i < 0 || j < 0 || i >= M0 || j >= M0 ? false : this.g[j * M0 + i] === 1; }
}
const pts = (a, k, s = 1) => { const o = []; for (; k < a.length; k += 2) o.push([a[k] * s, a[k + 1] * s]); return o; }, steps = (b, s) => { const o = [[b[1] * s, b[2] * s]]; for (let k = 3; k < b.length; k += 2) { const p = o[o.length - 1]; o.push([p[0] + b[k] * s, p[1] + b[k + 1] * s]); } return o; };
const turned = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

function facade() { // walls with rows of windows, sunshades, floor lines and rain marks, drawn by the graphics card
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .93, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.lampT = lamp; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cell; varying vec4 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = cell;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vC; uniform float lampT; float ht(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float nt(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ht(i), ht(i + vec2(1, 0)), f.x), mix(ht(i + vec2(0, 1)), ht(i + vec2(1, 1)), f.x), f.y); }
float winT = 0., litT = 0.; float band(float v, float a, float b, float w){ return smoothstep(a - w, a + w, v) - smoothstep(b - w, b + w, v); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 c = vC.xy, f = fract(c), id = floor(c) + vC.z * 17.; vec2 w = max(fwidth(c), vec2(.002)) * .75; float top = vC.w, fade = 1. - smoothstep(.35, 1.1, max(w.x, w.y) * 2.); float r = ht(id), has = step(.1, r) * step(c.y, top) * step(0., c.y);
  float wide = .17 + .09 * ht(vec2(vC.z, 3.)), win = band(f.x, wide, 1. - wide, w.x) * band(f.y, .33, .8, w.y) * has, frame = win * (1. - band(f.x, wide + .035, 1. - wide - .035, w.x) * band(f.y, .36, .77, w.y) + band(f.x, .485, .515, w.x)); float door = step(c.y, 1.) * step(r, .3) * band(f.x, .3, .7, w.x) * band(f.y, .0, .74, w.y);
  float shade1 = band(f.x, wide - .05, 1.05 - wide, w.x) * band(f.y, .8, .85, w.y) * has, under = band(f.x, wide - .02, 1.04 - wide, w.x) * band(f.y, .66, .8, w.y) * has, slabL = band(f.y, -.01, .05, w.y) * step(c.y, top + .02);
  float rain = nt(vec2(c.x * 9., c.y * .55 + vC.z)) * nt(c * 1.3 + vC.z), low = 1. - smoothstep(0., .5, c.y); diffuseColor.rgb *= 1. - .3 * smoothstep(.34, .7, rain) - .16 * low; diffuseColor.rgb *= 1. + (nt(c * .9 + 9.) - .5) * .12;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .8, slabL * .6); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.1, shade1);
  vec3 g1 = mix(vec3(.035, .05, .055), vec3(.1, .13, .14), ht(id + 5.)); vec3 g = mix(g1, vec3(.42, .41, .38), clamp(frame, 0., 1.) * .8); diffuseColor.rgb = mix(diffuseColor.rgb, g, max(win, 0.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .085, .06), door * (1. - win)); diffuseColor.rgb *= 1. - .3 * under;
  diffuseColor.rgb = mix(vColor.rgb * .72, diffuseColor.rgb, max(fade, .0)); winT = win * (1. - clamp(frame, 0., 1.)) * fade; litT = step(ht(id + 21.), .42) * mix(win, .2, 1. - fade); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .12, winT);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .68, .34) * litT * lampT * .9;');
  }; return m;
}
export function town(scene, surf, data, P) {
  reseed(2026); const chart = new Chart(), wallsM = facade(), tiles = new Map(), roads = data.r.map(r => ({ id: r[0], w: r[1], p: pts(r, 2) })), ponds = data.w.map(w => ({ id: w[0], p: pts(w, 1) })).filter(w => w.id !== 682414768);
  const tile = (x, y) => { const k = `${Math.floor(x / 320)},${Math.floor(y / 320)}`; if (!tiles.has(k)) tiles.set(k, { p: [], n: [], c: [], q: [], i: [] }); return tiles.get(k); };
  const quadW = (t, a, b, z0, z1, n, c, u0, u1, v0, v1, seed, top) => { const k = t.p.length / 3; t.p.push(a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1, a[0], a[1], z1); for (const q of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) { t.n.push(...n); t.c.push(...c); t.q.push(...q, seed, top); } t.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // ---- houses
  const tanks = [], rooms = [];
  for (const b of data.b) {
    let P0 = steps(b, .1); const a = turned(P0); if (a < 0) P0.reverse(); const A = Math.abs(a), [cx, cy] = P0.reduce((s, p) => [s[0] + p[0] / P0.length, s[1] + p[1] / P0.length], [0, 0]); if (Math.hypot(cx - STADIUM[0], (cy - STADIUM[1]) * .8) < 78 || Math.hypot(cx + 412, cy - 26) < 17 || (cx > -24 && cx < 26 && cy < -404 && cy > -418)) continue; // the last one: a hall of the girls' school, drawn in girls.js
    chart.poly(P0, 1.2);
    const r = rnd(), n = b[0] || (A < 55 ? 1 : A < 130 ? (r < .5 ? 1 : r < .85 ? 2 : 3) : A < 320 ? 1 + Math.floor(r * r * 5.4) : 1 + Math.floor(r * r * 6.6)), col = WALLS[Math.floor(rnd() * WALLS.length)], c = rgb(col), seed = Math.floor(rnd() * 97), shed = n === 1 && P0.length === 4 && A < 420 && rnd() < .74, t = tile(cx, cy);
    const F = shed ? 2.7 : 3.15, H = n * F + (shed ? 0 : .95);
    P0.forEach((p, i) => { const q = P0[(i + 1) % P0.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .2) return; const m = Math.max(1, Math.round(l / 3.3)), o = l < 1.7 ? .02 : 0; quadW(t, p, q, 0, H, [(q[1] - p[1]) / l, -(q[0] - p[0]) / l, 0], c, 0, o || m, 0, H / F, seed, o ? 0 : n); });
    if (shed) { // a gable of tin along the longer side
      let Q = P0; if (Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) < Math.hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1])) Q = [Q[1], Q[2], Q[3], Q[0]]; const mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], wd = Math.hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]), rise = Math.min(2.2, wd * .24), g = p => [cx + (p[0] - cx) * 1.07, cy + (p[1] - cy) * 1.07], [q0, q1, q2, q3] = Q.map(g), e0 = mid(q0, q3), e1 = mid(q1, q2), tc = TIN[Math.floor(rnd() * TIN.length)];
      face('tin', [[...q0, H - .12], [...q1, H - .12], [...e1, H + rise], [...e0, H + rise]], tc, [0, 0, 1]); face('tin', [[...q3, H - .12], [...q2, H - .12], [...e1, H + rise], [...e0, H + rise]], tc, [0, 0, 1]); for (const [p, q, e] of [[Q[1], Q[2], mid(Q[1], Q[2])], [Q[3], Q[0], mid(Q[3], Q[0])]]) face('plaster', [[...p, H], [...q, H], [...e, H + rise * .97]], col, [p[0] + q[0] - 2 * cx, p[1] + q[1] - 2 * cy, 0]);
    } else { prism('roof', P0, H - .96, H - .95, ['#a7a094', '#b4aea2', '#9a958c', '#b09c8c'][seed % 4], { sides: false }); if (n > 1 && A > 70) { const k = rnd() * .3 - .15, x = cx + (P0[0][0] - cx) * .3, y = cy + (P0[0][1] - cy) * .3; rooms.push([x, y, H - .95, k, c]); tanks.push([cx + (P0[1][0] - cx) * .45, cy + (P0[1][1] - cy) * .45, H - .95]); if (n > 3) tanks.push([cx + (P0[1][0] - cx) * .3, cy + (P0[1][1] - cy) * .3, H - .95]); } }
  }
  for (const t of tiles.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(t.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(t.c, 3)); g.setAttribute('cell', new T.Float32BufferAttribute(t.q, 4)); g.setIndex(t.i); const m = new T.Mesh(g, wallsM); m.castShadow = m.receiveShadow = true; m.name = 'town'; scene.add(m); }
  const M = new T.Matrix4(), many = (g, mat, list) => { const m = new T.InstancedMesh(g, mat, list.length); list.forEach(([x, y, z, r = 0], i) => m.setMatrixAt(i, M.makeRotationZ(r).setPosition(x, y, z))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m; };
  cyl('t', 0, 0, 0, 1.25, .62, '#222527', 12); cyl('t', 0, 0, 1.25, 1.5, .62, '#222527', 12, .25); many(take('t'), surf.vehicle, tanks); box('t', -1.7, 1.7, -2, 2, 0, 2.5, '#d5cfc2'); box('t', -1.9, 1.9, -2.2, 2.2, 2.5, 2.64, '#b3ada1'); const rm = many(take('t'), surf.plaster, rooms); rooms.forEach((r, i) => rm.setColorAt(i, new T.Color(...r[4])));
  // ---- roads, with dusty shoulders; ponds with muddy banks
  for (const r of roads) { if (r.id === 1122561149) continue; if (r.p.every(([x, y]) => x > 52 && x < 400 && y > -215 && y < 90)) continue; const big = r.w > 6; r.p = soften(r.p, 7); chart.line(r.p, r.w / 2 + 1.4); ribbon('soil', r.p, r.w + (big ? 3 : 1.7), -.056 + (big ? .004 : 0), '#d6cfc2'); ribbon(r.w > 4 ? 'asphalt' : 'concrete', r.p, r.w, big ? -.014 : r.w > 4 ? -.022 : -.028, r.w > 4 ? '#ffffff' : '#b9b2a4'); }
  for (const w of ponds) { if (w.id === BEEL_ID) continue; w.p = soften(w.p, 14, true, 4); const c = w.p.reduce((s, p) => [s[0] + p[0] / w.p.length, s[1] + p[1] / w.p.length], [0, 0]), big = w.p.map(([x, y]) => { const l = Math.hypot(x - c[0], y - c[1]) || 1; return [x + (x - c[0]) / l * 1.6, y + (y - c[1]) / l * 1.6]; }); prism('soil', big, -.075, -.05, '#8f8a68', { sides: false }); prism('water', w.p, -.05, -.036, '#ffffff', { sides: false }); chart.poly(w.p, 4); }
  for (const [L, w] of [[COLLEGE, 9], [STADIUM_ROAD, 6]]) chart.line(L.P, w);
  { const lanes = roads.map(r => ({ w: r.w / 2, L: new Line(r.p, 0) })), cross = (x, y, g) => lanes.some(({ w, L }) => L.near(x, y)[0] < w + g) || (x < 70 && COLLEGE.near(x, y)[0] < 3.2 + g); for (const [x, y] of roadside2(P, (x, y) => chart.busy(x, y), cross)) chart.spot(x, y, 2.6); }
  const main = range(125).map(i => bend(63.5, 104 + (ROAD_END - 104) * i / 124).slice(0, 2)), city = main.filter((_, i) => i < 38);
  ribbon('concrete', main, 13.8, -.035, '#cfc4b2'); ribbon('asphalt', city, 9, .0, '#ffffff'); ribbon('asphalt', main.slice(37), 7.2, .0, '#ffffff'); chart.line(main, 7); chart.line([[63.5, -900], [63.5, 104]], 8);
  neighbours(P);
  // ---- places that stay open: the beel with its banks and the park
  chart.poly(WATER, 9); { const [a, b] = PARK; for (let i = 1; i < a.length; i++) chart.poly([a[i - 1], a[i], b[i], b[i - 1]], 2); chart.line(SOUTH.P, 5); } chart.poly(SITE, 3);
  for (const [q, g] of [[[[-222, -142], [-66, -142], [-66, 32], [-222, 32]], 2], [[[-64, -235], [57, -235], [57, 62], [-64, 62]], 2], [[[66, -216], [404, -216], [404, 92], [66, 92]], 0], [range(40).map(i => [STADIUM[0] + 74 * Math.cos(i / 40 * 2 * PI), STADIUM[1] + 98 * Math.sin(i / 40 * 2 * PI)]), 1], [[[-374, 64], [-368, -36], [-236, -30], [-228, 72]], 2], [[[-352, -30], [-236, -30], [-236, -104], [-352, -104]], 1], [[[-222, 70], [-160, 74], [-150, 60], [-150, 36], [-226, 34]], 0], [[[-262, 80], [-150, 88], [-104, 138], [-78, 140], [-80, 214], [-150, 268], [-262, 268]], 0], [[[-370, 62], [-306, 66], [-306, 88], [-370, 86]], 2], [[[-425, 8], [-398, 8], [-398, 46], [-425, 46]], 1], [[[-74, 74], [56, 74], [56, 128], [-74, 130]], 1], [[[-84, 141], [50, 134], [52, 180], [-60, 184], [-84, 176]], 1], [[[44, 122], [66, 122], [70, 146], [44, 146]], 0], [[[-112, 262], [-82, 262], [-78, 310], [-112, 310]], 0]]) chart.poly(q, g);
  return { chart, collegeRoad };
}
// the badminton hall; the other neighbours stand in roads.js
function neighbours(P) {
  place(-86.4, 115.4, .02, () => { const a = 10, b = 9.4; box('plaster', -a, a, -b, b, 0, 7.4, '#e8e8e2', 't'); box('paint', -a - .03, a + .03, -b - .03, b + .03, 5.6, 6.5, '#3f86bd', 'tb'); for (const s of ['s', 'n']) for (const u of [-7.4, -2.5, 2.5, 7.4]) windowUnit(s, s === 's' ? -b : b, u, 4.4, 2.6, 1, -.02, { mull: 2 }); pane('wood', 'e', a + .02, -2, 2, 0, 3, '#5a7f9a'); board('n', b, 0, 4.5, 8.4, 1.08, P.badminton, { out: .08, frame: '#f2f1ec' }); pane('wood', 'n', b + .02, -1.6, 1.6, 0, 2.8, '#5a7f9a'); face('sheet', [[-a - .6, -b - .6, 7.2], [a + .6, -b - .6, 7.2], [a + .6, 0, 10], [-a - .6, 0, 10]], '#5d9fcb', [0, 0, 1]); face('sheet', [[-a - .6, b + .6, 7.2], [a + .6, b + .6, 7.2], [a + .6, 0, 10], [-a - .6, 0, 10]], '#5d9fcb', [0, 0, 1]); for (const x of [-a, a]) face('plaster', [[x, -b, 7.3], [x, b, 7.3], [x, 0, 9.9]], '#e8e8e2', [x, 0, 0]); });
  void cbox;
}
