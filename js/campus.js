// The buildings of the campus, wall by wall. Sizes come from the approved campus model.
import { box, cbox, beam, path, cyl, pane, slab, wall, opening, windowUnit, grid, roof, prism, relief, arc, rounded, letters, face, rnd, reseed } from './geo.js';

const BLUE = '#1f4f9c', RED = '#ee3b45', BRICK = '#ffffff', SOFTBRICK = '#ffd9c4', STEEL = '#8d9196';
const range = n => Array.from({ length: n }, (_, i) => i);

// ---- ভাষা ভবন -------------------------------------------------------------------
export function bhasha() {
  const body = '#ece7db', wing = '#e6e0d3', S = 3.2, W = { d: .4, frame: '#e9e6dd', mull: 1, trans: .22 };
  // main block
  roof('plaster', -20, 55, 38, 51, 19.6, .32, .6, body);
  wall('plaster', 's', 38, -20, 55, 16, 19.6, body, range(22).map(i => ({ u: -18.3 + 3.29 * i, z: 17.75, w: 2.75, h: 2.1, d: 1.8, fill: ['plaster', '#b9b1a1'] })));
  for (const i of range(22)) windowUnit('s', 38, -18.3 + 3.29 * i, 17.95, 2.3, 1.25, 1.74, { lit: .55, frame: '#cfc9bb' });
  wall('plaster', 's', 38, -1, 8, 0, 16, body, range(5).map(i => ({ u: 3.5, z: 1.45 + S * i, w: 8.2, h: 2.3, d: 3.5, fill: ['plaster', '#d8d0bf'] })));
  for (const x of [1.2, 5.8]) cbox('plaster', x, 37.9, 0, .45, .45, 16, body, 'tb');
  const side = o => grid(44.5, 8.6, 2, 5, 6, S, { w: 1.3, h: 1.5, d: .35, frame: '#e9e6dd', ...o });
  wall('plaster', 'w', -20, 38, 51, 0, 19.6, body, side()); wall('plaster', 'e', 55, 38, 51, 0, 19.6, body, side());
  wall('plaster', 'n', 51, -20, 55, 0, 19.6, body, grid(17.5, 8.6, 18, 5, 4.1, S, { w: 2.6, h: 1.6, d: .35, frame: '#e9e6dd', mull: 2 }));
  box('plaster', -19.9, 54.9, 37.9, 38.02, 16.68, 17.42, '#f1eee7');
  for (const [x, y, w, d] of [[2.5, 46.5, 6.4, 5], [-15, 46.5, 4, 4], [47.5, 45.5, 6.5, 7]]) { cbox('plaster', x, y, 18.9, w, d, 3.6, '#f1eee7', 't'); cbox('roof', x, y, 22.5, w + .5, d + .5, .16, '#a7a399'); }
  slab('paint', 's', 44, 2.5, 20.3, 1.1, 2.1, .08, '#d98a2b');
  for (const x of [10, 12.3, 28]) tank(x, 46.5, 18.9);
  // wings
  prism('plaster', [[-20, 32], [-1, 32], [-1, 38], [-20, 38]], 15.99, 16, wing, { sides: false, top: '#b0533a', topMat: 'roof' });
  prism('plaster', [[8, 35], [55, 35], [55, 38], [8, 38]], 15.99, 16, wing, { sides: false, top: '#b0533a', topMat: 'roof' });
  const L = { w: 3.35, h: 1.9, ...W }, R = { w: 2.75, h: 1.9, ...W };
  wall('plaster', 's', 32, -20, -1, 0, 16, wing, [-11.475, -7.825].flatMap(u => range(5).map(i => ({ u, z: 2.1 + S * i, ...L }))));
  const cols = [15.45, 26.4, 37.1, 47.7].flatMap(c => [c - 1.525, c + 1.525]);
  wall('plaster', 's', 35, 8, 55, 0, 16, wing, cols.flatMap((u, k) => range(5).map(i => ({ u, z: 2.1 + S * i, ...R, ...(k < 2 && !i ? { fill: 'open', d: .55 } : {}) }))));
  pane('plaster', 'w', -20, 32, 38, 0, 16, wing); pane('plaster', 'e', -1, 32, 38, 0, 16, wing); pane('plaster', 'e', 55, 35, 38, 0, 16, wing);
  wall('plaster', 'w', 8, 35, 38, 0, 16, wing, [{ u: 36.55, z: 1.35, w: 1.3, h: 2.3, d: .95, fill: 'open' }]);
  // red brick
  const pier = (side, p, u, w) => slab('brick', side, p, u, 7.9, w, 15.2, .16, BRICK);
  pier('s', 32, -15.6, 4.2); pier('s', 32, -3.5, 4.6);
  for (const [u, w] of [[10.3, 4], [20.9, 4.6], [31.8, 4.4], [42.4, 4.4], [52.95, 4.1]]) pier('s', 35, u, w);
  pier('e', -1, 35, 5.2); pier('e', 55, 36.5, 2.9); slab('brick', 'w', 8, 36.5, 9, 2.4, 13, .15, BRICK); slab('brick', 'w', 8, 35.6, 1.35, .5, 2.3, .15, BRICK);
  for (const i of [1, 2, 3, 4]) for (const [a, b] of [[-.95, .96], [1.44, 5.56], [6.04, 7.95]]) box('brick', a, b, 37.83, 37.98, S * i + .145, S * i + 1.095, BRICK);
  const course = (p, u, z, n) => range(n).forEach(i => slab('brick', 's', p, u + (i - (n - 1) / 2) * .42, z, .22, .5, .13, SOFTBRICK));
  course(31.84, -15.6, 7.9, 9); course(31.84, -3.5, 6.7, 10);
  for (const [u, z, n] of [[10.3, 8.9, 9], [20.9, 8.9, 10], [31.8, 6.7, 10], [42.4, 8.9, 10], [52.7, 6.7, 8]]) course(34.84, u, z, n);
  for (const i of range(5)) { slab('brick', 's', 32, -9.65, .68 + S * i, 7, .72, .1, SOFTBRICK); for (const u of [15.45, 26.4, 37.1, 47.7]) slab('brick', 's', 35, u, .68 + S * i, 5.8, .72, .1, SOFTBRICK); }
  for (const u of [-13.35, -5.95]) slab('paint', 's', 32, u, 14.8, .28, 2.3, .22, RED);
  for (const u of [12.45, 18.4, 23.4, 29.4, 34.15, 40.05, 44.75, 50.7]) slab('paint', 's', 35, u, 14.8, .28, 2.3, .22, RED);
  // the end over the road: panels of brick, coolers, and a red steel stair
  slab('brick', 'e', 55, 44.5, 9.8, 2.6, 19.4, .12, BRICK); for (const u of [38.9, 50.2]) slab('brick', 'e', 55, u, 9.8, 1.2, 19.4, .12, '#ffe2d2'); for (const i of range(5)) box('plaster', 54.96, 55.2, 38, 51, S * (i + 1) - .1, S * (i + 1) + .04, '#d9d4c8');
  for (const [u, z] of [[43.2, 5], [43.2, 8.2], [46, 11.4], [49.3, 14.6]]) cooler('e', 55.12, u, z);
  for (const i of range(5)) { const a = i % 2 ? 49.6 : 44.6, b = i % 2 ? 44.6 : 49.6, z = S * i, P = (y, zz, x) => [x, y, zz]; for (const x of [55.5, 56.35]) { rod('metal', P(a, z + .1, x), P(b, z + S, x), .09, '#b3262b'); rod('metal', P(a, z + 1.05, x), P(b, z + S + .95, x), .045, '#c9352f'); for (const k of range(6)) rod('metal', P(a + (b - a) * k / 5, z + .1 + S * k / 5, x), P(a + (b - a) * k / 5, z + 1.05 + S * k / 5, x), .03, '#c9352f'); } for (const k of range(14)) cbox('metal', 55.92, a + (b - a) * (k + .5) / 14, z + S * (k + .5) / 14, .84, .26, .03, '#8f2a26'); cbox('metal', 55.7, b + (b > a ? .5 : -.5), z + S - .04, 1.35, 1, .06, '#8f2a26'); }
  for (const y of [43.95, 50.2]) for (const x of [55.4, 56.4]) cbox('metal', x, y, 0, .1, .1, 17, '#b3262b');
  // the name
  slab('paint', 's', 34.84, 20.9, 6.6, 4, .95, .17, BLUE); letters('letter', 's', 34.67, 'bhasha', 2.7, 20.9, 6.6, .09, RED);
  // grilles on the two top storeys
  const bars = (p, u, z, w, h, n, posts, c) => {
    for (const i of range(n)) slab('metal', 's', p, u, z - h / 2 + h * (i + .5) / n, w, .03, .03, c);
    for (const [x, t] of posts) slab('metal', 's', p + .035, u + x, z, t, h, .03, c);
  };
  for (const i of range(22)) bars(38.08, -18.3 + 3.29 * i, 18.11, 2.74, 1.34, 11, [[-1.345, .05], [1.345, .05], [-.5, .025], [-.4, .025], [.4, .025], [.5, .025]], '#343a40');
  for (const u of [-11.475, -7.825]) bars(32.1, u, 14.9, 3.34, 1.87, 12, [[-1.64, .06], [1.64, .06], [-.6, .03], [-.48, .03], [.48, .03], [.6, .03]], '#aab2b8');
  for (const u of cols) bars(35.1, u, 14.9, 2.74, 1.87, 12, [[-1.34, .06], [1.34, .06], [-.52, .03], [-.4, .03], [.4, .03], [.52, .03]], '#aab2b8');
  for (const u of cols.slice(0, 2)) for (const z of [1.5, 2.1, 2.7]) slab('metal', 's', 35.1, u, z, 2.74, .035, .03, '#aab2b8');
  classroom();
}
// the outdoor half of an air conditioner
function cooler(side, p, u, z) { slab('paint', side, p, u, z, .86, .6, .34, '#e6e6e1', .06); slab('paint', side, p, u - .12, z, .46, .46, .35, '#4a4f52', .34); for (const i of range(5)) slab('paint', side, p, u - .12, z - .18 + i * .09, .46, .018, .362, '#c9cccb', .35); slab('metal', side, p, u, z - .34, .9, .04, .36, '#6c7073'); }
function tank(x, y, z) { cyl('paint', x, y, z, z + 1.75, .85, '#26282b', 22); cyl('paint', x, y, z + 1.75, z + 2.05, .85, '#26282b', 22, .4); cyl('paint', x, y, z + 2.05, z + 2.14, .22, '#1b1d1f', 14); for (const k of [.5, 1, 1.5]) cyl('paint', x, y, z + k, z + k + .05, .88, '#303337', 22); }

// the classroom on the ground floor, seen through its open windows
function classroom() {
  const x0 = 8.95, x1 = 19.17, y0 = 35.56, y1 = 43.2, f = .22, h = 3.24, c = '#f6eedb', b = '#8fbcd4';
  face('tile', [[x0, y0, f], [x1, y0, f], [x1, y1, f], [x0, y1, f]], '#cfc6b6', [0, 0, 1]);
  face('inside', [[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], '#f4efe2', [0, 0, -1]);
  const two = (side, p, a, e, holes = []) => { wall('inside', side, p, a, e, 1.17, h, c, holes); };
  pane('inside', 'e', x0, y0 + 1.7, y1, f, 1.17, b); two('e', x0, y0 + 1.7, y1); pane('inside', 'e', x0, y0, y0 + 1.7, 2.5, h, c); pane('inside', 'e', x0, y0, y0 + .34, f, 2.5, b);
  pane('inside', 'w', x1, y0, y1, f, 1.17, b); two('w', x1, y0, y1); pane('inside', 's', y1, x0, x1, f, 1.17, b); two('s', y1, x0, x1);
  pane('inside', 'n', y0, x0, x1, f, 1.12, b); wall('inside', 'n', y0, x0, x1, 1.12, h, c, [13.925, 16.975].map(u => ({ u, z: 2.1, w: 2.75, h: 1.9, d: 0, fill: 'open' })));
  slab('wood', 'e', x0, 40.35, 1.95, 4.5, 1.5, .05, '#8a5a33'); slab('paint', 'e', x0 + .05, 40.35, 1.95, 4.3, 1.3, .015, '#1f4437');
  letters('letter', 'e', x0 + .065, 'school', 2.7, 40.35, 2.42, .004, '#f3f4ee'); letters('letter', 'e', x0 + .065, 'memory', 3.7, 40.35, 1.98, .004, '#f3f4ee'); letters('letter', 'e', x0 + .065, 'lesson', 1.7, 39.35, 1.54, .004, '#f3f4ee');
  box('tile', x0, x0 + 1.9, 37.85, y1 - .05, f, .39, '#bfb5a3');
  for (const u of [12.4, 14.4, 16.4]) slab('paint', 's', y1, u, 2.1, 1.2, .85, .02, '#fbfaf4');
  slab('paint', 's', y1 - .02, 12.4, 2.1, .95, .58, .01, '#0b6b4c'); relief('paint', 's', y1 - .03, arc(12.36, 2.1, .18, .18, 0, 345, 20), .01, '#d8232f');
  letters('letter', 's', y1 - .02, 'vowels', .95, 14.4, 2.1, .008, BLUE); letters('letter', 's', y1 - .02, 'number', .95, 16.4, 2.1, .008, BLUE);
  for (const x of [12.1, 13.1, 14.1, 15.1, 16.1, 17.1, 18.1]) for (const y of [36.85, 39.35, 41.85]) {
    cbox('wood', x, y, .92, .38, 1.9, .045, '#b07a45'); cbox('wood', x, y, .66, .26, 1.76, .025, '#9a6a3b'); cbox('wood', x + .53, y, .62, .28, 1.9, .045, '#b07a45');
    for (const sx of [-.14, .14]) for (const sy of [-.85, .85]) { cbox('wood', x + sx, y + sy, f, .05, .05, .7, '#5b3d22', 'tb'); cbox('wood', x + .53 + sx * .7, y + sy, f, .05, .05, .4, '#5b3d22', 'tb'); }
  }
  cbox('wood', 10.25, 41.9, 1.12, .7, 1.4, .05, '#b07a45'); for (const sx of [-.28, .28]) for (const sy of [-.63, .63]) cbox('wood', 10.25 + sx, 41.9 + sy, .39, .07, .07, .74, '#5b3d22', 'tb');
  for (const x of [11.7, 14.6, 17.4]) for (const y of [38, 41]) { cbox('tube', x, y, 3.16, .1, 1.2, .06, '#ffffff'); }
  for (const x of [13.1, 16]) { cyl('paint', x, 39.5, 2.75, 3.24, .02, '#f0f0ee', 6); cyl('paint', x, 39.5, 2.68, 2.78, .12, '#f0f0ee', 12); for (const k of range(3)) { const a = k * 2.094 + x; beam('paint', [x + .1 * Math.cos(a), 39.5 + .1 * Math.sin(a)], [x + .65 * Math.cos(a), 39.5 + .65 * Math.sin(a)], .13, 2.71, 2.72, '#e6e7e4'); } }
}

// ---- স্বাধীনতা ভবন ----------------------------------------------------------------
export function swadhinata() {
  const c = '#f3f0e8', S = 3.6, X = 39.5, tall = 21.5, F = '#e4e1d8';
  roof('plaster', X, 55, -17, 30, tall, .3, .7, c, '#8f8b82');
  const long = grid(10.05, 10.7, 8, 5, 4.9, S, { w: 4.4, h: 1.55, d: .7, fill: ['plaster', '#59605f'], inner: '#c9c5bc' });
  const doors = [27.2, 5, .33, -4.33, -9].map(u => ({ u, z: 1.35, w: 3.6, h: 2.3, d: .9, fill: ['paint', '#3b4245'], inner: '#c9c5bc' }));
  wall('plaster', 'w', X, -17, 30, 0, tall, c, [...long, ...doors]);
  for (const h of long) windowUnit('w', X, h.u, h.z, 4.3, 1.45, .66, { lit: .45, mull: 3, frame: '#d8d5cb' });
  for (const h of doors) { windowUnit('w', X, h.u, h.z, 3.4, 2.2, .86, { lit: .6, mull: 2, frame: '#6b7274' }); }
  for (const i of range(5)) for (const z of [3.2, 3.75]) box('plaster', X - .1, X + .02, -9.3, 29.4, z + S * i - .04, z + S * i + .04, '#dedad0');
  for (const i of range(6)) slab('plaster', 'w', X, 6.5, S * (i + 1) - .15, 46.8, .28, .3, '#f7f4ec');
  for (const i of range(6)) slab('brick', 'w', X, -14.6, S * i + 1.75, 3.6, 2.5, .12, BRICK);
  slab('paint', 'w', X - .1, -13.9, 8.95, 5.6, 1.5, .28, BLUE); letters('letter', 'w', X - .38, 'swadhinata', 4.9, -13.9, 8.95, .08, RED);
  wall('plaster', 's', -17, X, 55, 0, tall, c, [...range(5).map(i => ({ u: 41.6, z: 5.4 + S * i, w: 1, h: 1.6, d: .35, frame: F })), ...grid(49.2, 12.8, 4, 5, 2.1, S, { w: .55, h: .6, d: .35, frame: F, mull: 0, t: .04 })]);
  for (const [u, z] of [[43.4, 5.1], [43.4, 12.3], [43.4, 15.9], [52.9, 8.4]]) cooler('s', -17, u, z); for (const [u, z] of [[-11.1, 5.6], [2.1, 9.2], [15.3, 5.6], [15.3, 16.4]]) cooler('e', 55.1, u, z);
  const road = grid(6.5, 11, 10, 5, 4.4, S, { w: 2.6, h: 1.7, d: .3, frame: '#d9dcdc', mull: 2, trans: .24, lit: .4 }); wall('plaster', 'e', 55, -17, 30, 0, tall, c, road);
  // road side: every window stands in a white frame that comes forward, with thin brick strips between
  for (const h of road) { for (const s of [-1, 1]) slab('plaster', 'e', 55, h.u + s * 1.42, h.z, .2, 2.12, .42, '#fbfaf6'); slab('plaster', 'e', 55, h.u, h.z + .98, 3.3, .2, .5, '#fbfaf6'); slab('plaster', 'e', 55, h.u, h.z - .98, 3.3, .18, .46, '#fbfaf6'); }
  for (const i of range(9)) slab('brick', 'e', 55, -11.1 + 4.4 * i, 11, .72, 19.4, .1, '#d9b7a8'); slab('gtile', 'e', 55, -16.15, 10.75, 1.7, 21.5, .14, '#d9b48c');
  for (const i of range(5)) box('plaster', 54.96, 55.16, -15.3, 30, S * (i + 1) - .16, S * (i + 1) - .02, '#e2ded3');
  for (const y of [-11.1, 2.1, 15.3, 28.5]) { cyl('paint', 55.24, y, .1, 21, .065, '#c9c7bf', 8, .065, false); for (const i of range(6)) cbox('paint', 55.2, y, 1.4 + 3.6 * i, .12, .22, .07, '#a9a79f'); }
  wall('plaster', 'n', 30, X, 55, 0, tall, c, grid(47, 11, 3, 5, 4, S, { w: 1.6, h: 1.5, d: .35, frame: F }));
  for (const [s, p, u, w] of [['w', X, 6.5, 47.3], ['e', 55, 6.5, 47.3], ['s', -17, 47.25, 15.8], ['n', 30, 47.25, 15.8]]) if (s !== 'w') slab('plaster', s, p, u, .28, w, .55, .15, '#5c86b8');
  for (const [a, b] of [[-17, -10.8], [-7.2, -6.13], [-2.53, -1.47], [2.13, 3.2], [6.8, 9], [24, 25.4], [29, 30]]) slab('plaster', 'w', X, (a + b) / 2, .28, b - a, .55, .12, '#5c86b8');
  cbox('plaster', 47.5, 20, 20.7, 6, 6, 3.3, '#f2efe8', 't'); cbox('roof', 47.5, 20, 24, 6.6, 6.6, .16, '#a7a399');
  for (const [x, y] of [[44, 27], [46.2, 27], [48.4, 27], [44, 5]]) tank(x, y, 20.7);
  // the porch block
  const e = '#f2efe8', G = { d: .3, frame: '#e8e5dc', mull: 1, lit: .7 };
  wall('plaster', 'w', 31, 9, 24, 0, 7.4, e, [...[22, 18.4, 14.8, 11.2].map(u => ({ u, z: 5.6, w: 2.7, h: 2.1, ...G })), ...[22, 11.2].map(u => ({ u, z: 1.9, w: 2.7, h: 2.3, ...G })), { u: 16.6, z: 1.65, w: 5.6, h: 2.9, d: 2, fill: ['paint', '#26282b'], inner: '#d9d4c8' }]);
  windowUnit('w', 31, 16.6, 1.6, 4, 2.5, 1.95, { lit: 1, mull: 3, frame: '#8a6a45' });
  wall('plaster', 's', 9, 31, X, 0, 7.4, e, [33.4, 37].flatMap(u => [2.05, 5.55].map(z => ({ u, z, w: 2.4, h: 2.1, ...G }))));
  pane('plaster', 'n', 24, 31, X, 0, 7.4, e);
  box('plaster', 30.5, 39.6, 8.5, 24.5, 7.4, 7.85, '#d3cfc6', 't'); face('roof', [[30.5, 8.5, 7.85], [39.6, 8.5, 7.85], [39.6, 24.5, 7.85], [30.5, 24.5, 7.85]], '#c9c5bc', [0, 0, 1]);
  for (const i of range(3)) slab('brick', 'w', 31, 20.2 - 3.6 * i, 3.9, .6, 6.6, .1, BRICK);
  cbox('plaster', 29.8, 16.6, 3.1, 2.6, 7.4, .3, e); for (const y of [13.2, 20]) cbox('plaster', 28.8, y, .18, .35, .35, 3, e, 'tb');
  cbox('tile', 29.4, 16.6, 0, 3.4, 8.4, .18, '#a9a297'); cbox('tile', 29.8, 16.6, .18, 2.6, 7.8, .18, '#b4ada2');
}

// ---- বিজয় ৭১ ---------------------------------------------------------------------
export function bijoy() {
  const c = '#f7f8f5', S = 3.5, sky = '#5fb2dc', back = ['plaster', '#79848a'], F = '#eef0ee', h = 11, f = 10.5;
  const plan = [[-53, -19], [-33, -19], [-33, 3], [-21, 3], [-21, 20], [-53, 20]], inn = [[-52.7, -18.7], [-33.3, -18.7], [-33.3, 3.3], [-21.3, 3.3], [-21.3, 19.7], [-52.7, 19.7]];
  prism('plaster', plan, h - .01, h, c, { sides: false, holes: [inn] }); prism('roof', inn, f - .01, f, '#7d776d', { sides: false });
  inn.forEach((a, i) => { const b = inn[(i + 1) % 6]; face('plaster', [[...a, f], [...b, f], [...b, h], [...a, h]], c, [-(b[1] - a[1]), b[0] - a[0], 0]); });
  const ys = [-15.8, -10.6, -5.4, -.2], xs = [-30.15, -24.65];
  wall('plaster', 'e', -33, -19, 3, 0, h, c, ys.flatMap(u => [{ u, z: 1.6, w: 4.4, h: 2.7, d: 2, fill: back }, { u, z: 4.9, w: 4.6, h: 1.75, d: 2, fill: back }, { u, z: 8.875, w: 4.6, h: 2.7, d: 2, fill: back }]));
  for (const u of ys) for (const z of [5, 8.5]) windowUnit('e', -33, u, z, 4.2, 1.3, 1.95, { lit: .5, mull: 3, frame: F });
  wall('plaster', 's', 3, -33, -21, 0, h, c, xs.flatMap(u => [{ u, z: 1.6, w: 4.7, h: 2.7, d: 2, fill: back }, { u, z: 5.5, w: 4.9, h: 1.75, d: 2, fill: back }, { u, z: 9.1, w: 4.9, h: 1.75, d: 2, fill: back }]));
  wall('plaster', 'e', -21, 3, 20, 0, h, c, [8, 15].map(u => ({ u, z: 8.9, w: 1.3, h: 1.2, d: .3, frame: F })));
  wall('plaster', 'w', -53, -19, 20, 0, h, c, grid(.5, 5.4, 8, 3, 4.6, S, { w: 2.2, h: 1.5, d: .35, frame: F }));
  wall('plaster', 'n', 20, -53, -21, 0, h, c, grid(-37, 5.4, 6, 3, 5, S, { w: 2, h: 1.5, d: .35, frame: F }));
  wall('plaster', 's', -19, -53, -33, 0, h, c, [-50, -46.5, -43, -39.5, -36].map(u => ({ u, z: 9.1, w: 1.5, h: 1, d: .3, frame: F })));
  for (const [z, t, o] of [[3.35, .2, .5], [6.85, .2, .5], [10.25, .22, .5]]) {
    const out = [[-53 - o, -19 - o], [-33 + o, -19 - o], [-33 + o, 3 - o], [-21 + o, 3 - o], [-21 + o, 20 + o], [-53 - o, 20 + o]];
    prism('paint', out, z, z + t, sky, { holes: [plan], under: true });
  }
  slab('paint', 'e', -21, 11.5, 5.2, 5, 1.7, .08, '#e9f1f7'); slab('paint', 'e', -20.92, 11.5, 5.8, 5, .45, .03, BLUE); slab('plaster', 'e', -21, 11.5, .5, 17, 1, .07, '#5b6f9e');
  slab('paint', 'e', -33, -5.4, 7.1, 3, .8, .68, BLUE); letters('letter', 'e', -32.32, 'bijoy', 1.7, -5.4, 7.1, .09, RED);
  wall('plaster', 's', 9.3, -30.5, -21.5, f, 14.4, c, [-28, -24].map(u => ({ u, z: 12.7, w: 1.4, h: 1.2, d: .2, frame: '#3a4145' })));
  pane('plaster', 'n', 18.3, -30.5, -21.5, f, 14.4, c); pane('plaster', 'w', -30.5, 9.3, 18.3, f, 14.4, c); pane('plaster', 'e', -21.5, 9.3, 18.3, f, 14.4, c);
  box('paint', -31.3, -20.7, 8.6, 19, 14.4, 14.7, sky, 't'); face('roof', [[-31.3, 8.6, 14.7], [-20.7, 8.6, 14.7], [-20.7, 19, 14.7], [-31.3, 19, 14.7]], '#6f6a62', [0, 0, 1]);
}

// ---- শৈলী ভবন --------------------------------------------------------------------
export function shoili() {
  const c = '#f5f3ed', red = '#cc2420', cream = '#f3ead2';
  wall('plaster', 's', -42, -57, -30, 0, 8.4, c, range(6).map(i => ({ u: -54 + 4 * i, z: 6.4, w: 2, h: 1.1, d: .3, frame: '#d9d6cd' })));
  pane('plaster', 'n', -22, -57, -30, 0, 8.4, c); pane('plaster', 'w', -57, -42, -22, 0, 8.4, c);
  for (const [s, p, u, w] of [['s', -42, -43.6, 27.3], ['n', -22, -43.6, 27.3], ['w', -57, -32, 20.3]]) slab('plaster', s, p, u, .3, w, .6, .15, '#4e6d94');
  // roof of corrugated sheets, two slopes
  const y0 = -42.9, y1 = -21.1, x0 = -57.6, x1 = -30.3, e = 8.67, r = 10.07;
  face('sheet', [[x0, y0, e], [x1, y0, e], [x1, -32, r], [x0, -32, r]], '#6fb0d6', [0, 0, 1]); face('sheet', [[x0, y1, e], [x1, y1, e], [x1, -32, r], [x0, -32, r]], '#6fb0d6', [0, 0, 1]);
  relief('plaster', 'w', x0 + .6, [[-42, 8.4], [-22, 8.4], [-22, 8.6], [-32, r - .08], [-42, 8.6]], .02, c);
  box('sheet', x0, x1, y0, y0 + .04, e - .2, e, '#5c9ac0'); box('sheet', x0, x1, y1 - .04, y1, e - .2, e, '#5c9ac0'); beam('sheet', [x0, -32], [x1, -32], .5, r - .02, r + .05, '#84bfe0');
  // front
  box('plaster', -30.3, -29.8, -42.8, -21.2, 0, 10.4, c, 't'); box('paint', -30.32, -29.56, -42.82, -21.18, 9.9, 10.42, '#2a2e33');
  for (const y of [-42.55, -21.45]) cbox('paint', -29.8, y, 0, .5, .52, 10, '#2a2e33', 'b');
  const legs = [[-39.6, 0], [-38.1, 0], ...arch(-27.6, 3.7, -32, 4.7, 18).reverse(), [-25.9, 0], [-24.4, 0], [-25.3, 6.4], [-32, 7.6], [-38.7, 6.4]];
  relief('paint', 'e', -29.8, legs, 2.35, red);
  slab('paint', 'e', -27.45, -32, 6.5, 11.6, .1, .07, cream); slab('paint', 'e', -27.45, -32, 5, 11.6, .1, .07, cream); for (const y of [-37.75, -26.25]) slab('paint', 'e', -27.45, y, 5.75, .1, 1.6, .07, cream);
  letters('letter', 'e', -27.45, 'shoili', 3, -32, 6, .13, cream); letters('letter', 'e', -27.45, 'school', 6.2, -32, 5.32, .09, cream);
  relief('tile', 'e', -29.8, [[-37.6, .7], [-26.4, .7], [-27.6, 3.9], [-36.4, 3.9]], .07, '#978a77');
  slab('wood', 'e', -29.73, -32, 1.95, 2.5, 2.5, .09, '#6b432a'); slab('paint', 'e', -29.64, -32, 1.95, .03, 2.4, .01, '#2d1a0f'); for (const u of [-32.18, -31.82]) slab('metal', 'e', -29.64, u, 1.9, .04, .4, .05, '#d9b36a');
  for (const [i, x] of [-25, -25.6, -26.2, -26.8].entries()) box('tile', -29.8, x, -38, -26, i * .172, (i + 1) * .172, i % 2 ? '#c9c3b8' : '#8b8680');
}
function arch(y0, z0, ym, zm, n) { // arc through three points: (y0,z0) … (ym,zm) … mirrored
  const half = y0 - ym, rise = zm - z0, R = (half * half + rise * rise) / (2 * rise), a = Math.asin(half / R);
  return Array.from({ length: n + 1 }, (_, i) => { const t = a - 2 * a * i / n; return [ym + R * Math.sin(t), zm - R + R * Math.cos(t)]; });
}

// ---- প্রধান ফটক -------------------------------------------------------------------
export function gate() {
  const c = '#efe8d8', k = '#2a2c31', tile = (x, y, w, d, h) => { cbox('gtile', x, y, 0, w, d, h, c); cbox('paint', x, y, 0, w + .06, d + .06, .35, k); };
  tile(54.5, -29.3, 2.6, 2.2, 7.4); tile(54.5, -18.3, 2.6, 1.2, 7.4);
  for (const z of [1.3, 2.7, 4.1, 5.5]) { cbox('paint', 54.5, -29.3, z, 2.64, 2.24, .07, k); cbox('paint', 54.5, -18.3, z, 2.64, 1.24, .07, k); }
  cbox('gtile', 54.5, -24.05, 6.2, 2.6, 12.7, 1.2, c); cbox('paint', 54.5, -24.05, 6.3, 2.9, 13, 1.15, '#2342a6');
  letters('letter', 'e', 55.95, 'school', 9.2, -23.3, 6.87, .1, '#f1f4f8'); letters('letter', 'w', 53.05, 'school', 9.2, -24.8, 6.87, .1, '#f1f4f8');
  relief('paint', 'e', 55.95, arc(-28.9, 6.87, .43, .43, 0, 348, 28), .07, '#e4e8ee'); relief('paint', 'e', 56.02, [[-29.16, 6.66], [-28.9, 6.58], [-28.64, 6.66], [-28.64, 6.98], [-28.9, 6.9], [-29.16, 6.98]], .04, '#1d8a4c');
  for (const [y, r] of [[-23.6, .45], [-26.4, .28], [-20.8, .28]]) { cyl('tube', 54.5, y, 6.13, 6.2, r, '#fff8e2', 20); face('tube', arc(54.5, y, r, r, 0, 345, 20).map(p => [p[0], p[1], 6.13]).slice(0, 4), '#fff8e2', [0, 0, -1]); }
  tile(54.7, -27, .8, .8, 3.4); tile(56.45, -32.45, 4.3, 4, 4.3); for (const z of [1.6, 3]) cbox('paint', 56.45, -32.45, z, 4.34, 4.04, .07, k);
  slab('paint', 'n', -30.45, 57.1, 1.2, 1.05, 2.2, .04, k); slab('paint', 'e', 58.6, -32.4, 2.33, 1.7, 1.15, .03, '#d7d2c4'); slab('glass', 'e', 58.63, -32.4, 2.33, 1.5, .95, .01, '#ffffff');
  for (const i of range(6)) box('metal', 55.9, 58.2, -30.38 + i * .35, -30.32 + i * .35, 4, 4.07, '#c3c8cd'); for (const i of range(5)) box('metal', 55.92 + i * .55, 55.98 + i * .55, -30.4, -28.55, 4, 4.07, '#c3c8cd');
  box('concrete', 56.5, 60.5, -35.2, -17, .0, .07, '#cfc8bb');
  for (const y of [-19, -17.95]) { slab('paint', 'e', 56.9, y, .95, .95, 1.05, .05, '#f4b51c'); for (const s of [-.4, .4]) cbox('metal', 56.88, y + s, 0, .04, .04, .5, '#555a5e', 'tb'); }
  letters('letter', 'e', 56.95, 'parking', .78, -19, .9, .015, '#c81f27');
  // two leaves with the round emblem in the middle
  const X = 54.9, mid = -22.755, Z = 1.95, m = '#d3d8dd', lo = -26.56, hi = -18.95;
  for (const i of range(16)) box('steel', X - .022, X + .022, lo, hi, .18 + i * .1833, .225 + i * .1833, m);
  for (const [y, w] of [[lo + .05, .09], [hi - .05, .09], [mid - .035, .06], [mid + .035, .06]]) cbox('steel', X, y, .1, .07, w, 3, m);
  for (const r of [1.7, 1.4, 1.1, .8]) ring('steel', X - .035, mid, Z, r - .06, r, .07, m);
  for (const a of range(8)) { const t = a * Math.PI / 4, q = (r, s) => [X + s, mid + r * Math.cos(t), Z + r * Math.sin(t)]; rod('steel', q(.5, 0), q(1.7, 0), .05, m); }
  for (const s of ['e', 'w']) { const p = s === 'e' ? X + .02 : X - .02, d = s === 'e' ? 1 : -1; relief('paint', s, p, arc(mid, Z, .5, .5, 0, 352, 40), .05, '#2342a6'); relief('paint', s, p + d * .05, arc(mid, Z, .37, .37, 0, 350, 32), .015, '#f4f3ee'); relief('paint', s, p + d * .065, [[mid - .26, 1.75], [mid, 1.66], [mid + .26, 1.75], [mid + .26, 2.05], [mid, 1.96], [mid - .26, 2.05]], .015, '#1d8a4c'); }
}
// a flat ring that looks along x
function ring(m, x, y, z, r0, r1, t, color, n = 48) { const o = arc(y, z, r1, r1, 0, 360 - 360 / n, n - 1), i = arc(y, z, r0, r0, 0, 360 - 360 / n, n - 1); relief(m, 'e', x, o, t, color, { holes: [i], back: true }); }
// a thin square bar between two points in space
export function rod(m, a, b, t, color) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u = d.map(v => v / l), h = Math.abs(u[2]) > .9 ? [1, 0, 0] : [0, 0, 1];
  let p = [u[1] * h[2] - u[2] * h[1], u[2] * h[0] - u[0] * h[2], u[0] * h[1] - u[1] * h[0]]; const pl = Math.hypot(...p); p = p.map(v => v / pl * t / 2);
  const q = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]], c = (o, i, j) => [o[0] + i * p[0] + j * q[0], o[1] + i * p[1] + j * q[1], o[2] + i * p[2] + j * q[2]];
  for (const [i, j, k, n] of [[1, -1, 1, 1], [-1, 1, -1, -1], [1, 1, -1, 1], [-1, -1, 1, -1]]) face(m, [c(a, i, j), c(b, i, j), c(b, k, n), c(a, k, n)], color, [(i + k) * p[0] + (j + n) * q[0], (i + k) * p[1] + (j + n) * q[1], (i + k) * p[2] + (j + n) * q[2]]);
}
const curve = (m, pts, t, color) => { for (let i = 1; i < pts.length; i++) rod(m, pts[i - 1], pts[i], t, color); };

// ---- রাস্তার দেয়াল ও দ্বিতীয় গেট -----------------------------------------------------------
export function roadside() {
  const X = 57.2, g = '#c4beb0', st = '#dfe4e8', A = 23.1, B = 29.2, C = 35.8, D = 37.95;
  const run = (a, b, n) => {
    const s = (b - a) / n;
    for (const i of range(n + 1)) cbox('concrete', X, a + s * i, 0, .34, .34, 1.58, g, 'b');
    for (const i of range(n)) { box('brick', X - .115, X + .115, a + s * i + .17, a + s * (i + 1) - .17, 0, 1.45, SOFTBRICK, 'sn'); box('concrete', X - .145, X + .145, a + s * i + .17, a + s * (i + 1) - .17, 1.45, 1.55, g, 'sn'); }
    for (const z of [1.64, 2]) box('metal', X - .018, X + .018, a, b, z - .018, z + .018, STEEL);
    const k = Math.round((b - a) / .18); for (const i of range(k)) cbox('metal', X, a + .05 + (b - a - .1) * i / (k - 1), 1.55, .024, .024, .6, STEEL, 'b');
  };
  run(-16.7, 22.73, 12); run(38.32, 51.7, 4);
  for (const y of [A, B, C, D]) { cbox('concrete', X, y, 0, .4, .4, 2.35, g); cbox('concrete', X, y, 2.35, .5, .5, .1, '#d2ccc0'); }
  box('concrete', 56.5, 59.2, 22.9, 38.2, 0, .05, '#cbc5b8');
  // two sheet leaves whose top runs in waves
  const top = u => 2.12 + .14 * (1 - Math.cos(2 * Math.PI * u));
  for (const [y0, y1] of [[B + .24, (B + C) / 2 - .02], [(B + C) / 2 + .02, C - .24]]) {
    const w = y1 - y0, c = (y0 + y1) / 2, x = X + .03, P = (y, z) => [x, y, z];
    relief('steel', 'e', X - .02, [[y0, .1], [y1, .1], ...range(21).map(i => [y0 + w * (1 - i / 20), top(1 - i / 20)])], .03, '#9aa3ab', { back: true });
    curve('steel', range(21).map(i => P(y0 + w * i / 20, top(i / 20) - .03)), .055, st);
    for (const y of [y0 + .03, y1 - .03]) rod('steel', P(y, .1), P(y, 2.12), .055, st); rod('steel', P(y0, .13), P(y1, .13), .06, st);
    const h = w / 2 - .04;
    for (const s of [-1, 1]) {
      for (const [a, b, zt] of [[.3, .56, 2.2], [.42, .84, 2.16], [.62, 1.18, 2.06], [.8, h, 1.86], [.98, h, 1.52]]) curve('steel', range(8).map(i => P(c + s * (a + (b - a) * Math.pow(i / 7, 2.2)), .14 + (zt - .14) * i / 7)), .032, st);
      for (const [k, z] of [1.32, 1.52, 1.72, 1.92].entries()) curve('steel', [P(c + s * (.5 + .09 * k), z), P(c + s * (.9 + .05 * k), z - .08), P(c + s * h, z - .3)], .024, st);
    }
    curve('steel', range(13).map(i => P(c - h + 2 * h * i / 12, 1 + .56 * Math.sin(Math.PI * i / 12))), .032, st);
    ring('steel', X + .01, c, 1.3, .185, .23, .06, st, 28);
    for (const i of range(15)) { const u = (i + .5) / 15; rod('steel', P(y0 + w * u, top(u) - .03), P(y0 + w * u, top(u) + .16), .022, st); }
  }
  const s0 = A + .24, s1 = B - .24, L = s1 - s0, wv = u => { const t = Math.min(1, Math.max(0, (u - .04) / .92)); return t * t * (3 - 2 * t); };
  box('steel', X - .02, X - .008, s0, s1, .5, 1.72, '#8f989f');
  for (const i of range(34)) rod('steel', [X, s0 + L * i / 33, .12], [X, s0 + L * i / 33, 2.06], .026, '#c9ced2');
  for (const z of [.14, 2.06]) rod('steel', [X, s0, z], [X, s1, z], .08, '#c9ced2'); for (const y of [s0 + .03, s1 - .03]) rod('steel', [X, y, .1], [X, y, 2.1], .06, '#c9ced2');
  for (const [a, b] of [[.9, 1.69], [.54, 1.36]]) curve('steel', range(25).map(i => [X + .035, s0 + L * i / 24, a + (b - a) * wv(i / 24)]), .055, st);
  const d0 = C + .24, d1 = D - .24;
  for (const i of range(9)) rod('steel', [X, d0 + (d1 - d0) * i / 8, .12], [X, d0 + (d1 - d0) * i / 8, 2], .03, st); for (const z of [.12, 1.1, 2]) rod('steel', [X, d0, z], [X, d1, z], .05, st);
}

// ---- শহীদ মিনার -------------------------------------------------------------------
export function minar() {
  const w = '#fdfcf8', red = '#e3182c';
  box('granite', -25.6, -25.3, 20.5, 32.3, .59, 3.1, '#ffffff'); cbox('marble', -25.45, 26.4, 3.1, .46, 11.9, .13, w);
  cbox('granite', -23.45, 25.8, .59, 3.7, 9.6, .14, '#ffffff'); cbox('granite', -23.75, 25.8, .73, 3.1, 8.6, .17, '#ffffff');
  relief('sunred', 'e', -25.2, [...arc(25.8, 3, 1.45, 1.45, -63, 243, 64), [25.15, 1], [26.45, 1]], .2, red);
  // the middle pillar: two outer legs, a slim one, and the head that leans over them
  const prof = [[-24.95, .9], [-24.45, .9], [-24.45, 4.9], [-23.3, 6.85], [-23.65, 7.05], [-24.95, 5.1]];
  strip(prof, 24.55, 25.03, w); strip(prof, 25.6, 26, w); strip(prof, 26.57, 27.05, w);
  strip([[-23.62, 6.31], [-23.3, 6.85], [-23.65, 7.05], [-23.97, 6.55]], 25.0, 26.6, w);
  for (const y0 of [25.035, 26.005]) {
    for (const k of [.1, .22, .34, .46]) for (const seg of [[[-24.7, y0 + k, .9], [-24.7, y0 + k, 5]], [[-24.7, y0 + k, 5], [-23.82, y0 + k, 6.5]]]) rod('metal', seg[0], seg[1], .032, '#15161a');
    for (const z of [2.3, 3.3, 4.3, 5.02]) rod('metal', [-24.7, y0, z], [-24.7, y0 + .56, z], .032, '#15161a');
  }
  for (const s of [-1, 1]) {
    const y = v => 25.8 + s * v, o = [[y(1.95), .9], [y(1.85), 4.37], [y(3.05), 4.5], [y(3.3), .9]], i = [[y(2.32), .9], [y(2.26), 4.02], [y(2.83), 4.1], [y(2.95), .9]];
    relief('marble', 'e', -24.5, [o[0], i[0], i[1], i[2], i[3], o[3], o[2], o[1]], .45, w, { back: true });
    for (const k of [2.42, 2.54, 2.66, 2.78]) rod('metal', [-24.28, y(k), .9], [-24.28, y(k), 4.03], .032, '#15161a'); for (const z of [1.9, 2.9, 3.7]) rod('metal', [-24.28, y(2.3), z], [-24.28, y(2.88), z], .032, '#15161a');
    for (const v of [2.1, 3.15]) cbox('granite', -24.27, y(v), .9, .75, .46, .08, '#ffffff');
  }
  letters('letter', 'e', -25.3, 'nazrul', 1.15, 31.1, 1.84, .012, '#e9e6dc');
  reseed(41); for (const r of range(7)) { let u = 29.55; while (u < 31.7) { const k = .14 + rnd() * .22; slab('letter', 'e', -25.3, u + k / 2, 2.78 - r * .115, k, .045, .008, '#e9e6dc'); u += k + .07; } }
  for (const [y, z] of [[20.8, 2.62], [21.65, 2.7], [21.2, 2.32], [20.8, 1.75], [21.7, 1.85]]) relief('letter', 'e', -25.3, [[0, -.09], [.06, .05], [.19, .1], [.05, .12], [0, .06], [-.05, .12], [-.19, .1], [-.06, .05]].map(p => [y + p[0], z + p[1]]), .02, '#e9e6dc');
  // terrace and steps
  box('pave', -25.6, -20.2, 20.5, 32.3, 0, .59, '#dc9576'); for (const [i, x] of [-16.6, -17.5, -18.4, -19.3].entries()) { const z = [.22, .31, .4, .5][i], z0 = [0, .22, .31, .4][i]; box('pave', -20.2, x, 20.5, 30.4, z0, z, '#dc9576'); box('paint', x - .26, x + .01, 20.5, 30.4, z, z + .02, '#7a2a22'); }
}
// an x–z profile stretched along y
function strip(prof, y0, y1, color) {
  relief('marble', 's', y1, prof, y1 - y0, color, { back: true });
}

// ---- উঠান, লন, মঞ্চ, পতাকা -----------------------------------------------------------------
export function grounds() {
  prism('concrete', [[-33, -36], [56.4, -36], [56.4, 52], [-20, 52], [-29, 34], [-33, 20]], 0, .06, '#c9bfae');
  const lawn = [[-24.4, -34], [29.4, -34], [29.4, 8.2], ...arc(24.4, 8.2, 5, 5, 0, 90, 10), [-16.6, 13.2], [-16.6, 10.9], [-19.8, 10.9], [-19.8, 2], [-24.4, 2]];
  prism('grass', lawn, .06, .14, '#ffffff', {}); 
  // strip between the hedge and the field
  const red = [[-20.25, -56.9], [4.25, -56.9], [4.25, -43.9], [-20.25, -43.9]];
  prism('grass', rounded(6.8, -47.6, 62.4, 18.6, [.5, 7, .5, .5]), .06, .14, '#ffffff', { holes: [red] }); prism('grass', rounded(-34, -50.1, 22, 13.6, .4), .06, .135, '#ffffff');
  prism('brickkerb', rounded(6.8, -47.6, 63, 19.2, [.8, 7.3, .8, .8]), 0, .34, '#d9935a', { holes: [rounded(6.8, -47.6, 62.4, 18.6, [.5, 7, .5, .5])] });
  prism('brickkerb', rounded(-34, -50.1, 22.4, 14.2, .6), 0, .34, '#d9935a', { holes: [rounded(-34, -50.1, 22, 13.6, .4)] }); box('brickkerb', -62.5, 42.5, -62.8, -62.4, 0, .34, '#d9935a');
  prism('pave', red, .05, .18, '#c25a45'); box('pave', -62, 47, -62.3, -57.2, 0, .07, '#c9a48d');
  // the same bricks go on round the corner of the bed: from the path to the yard behind the main gate
  prism('pave', [[38.3, -36], [38.3, -49.9], ...arc(31, -49.9, 7.3, 7.3, 0, -90, 14).slice(1), [47, -57.2], [54.4, -57.2], [54.4, -55], [47.3, -55], [47.3, -36]], 0, .07, '#c9a48d');
  for (const x of [-20.4, 4.4]) path('brickkerb', range(26).map(i => [x + .5 * Math.sin(i * .62 + (x > 0 ? 3 : 0)), -56.6 + 12.6 * i / 25]), .4, .1, .63, '#c96a3c');
  // the white stage
  const flo = [[-14.4, -45.6], ...through([-14.4, -49.4], [-9, -52], [-3.6, -49.4]), [-3.6, -45.6]], rf = [[-15, -45.2], ...through([-15, -49.6], [-9, -52.6], [-3, -49.6]), [-3, -45.2]], w = '#f4f3ef';
  prism('plaster', flo, .18, .78, w); cbox('plaster', -9, -45.9, .5, 10.4, .4, 3.8, w); cbox('plaster', -14, -47.4, .5, .4, 3.4, 3.8, w); cbox('plaster', -4, -47.4, .5, .4, 3.4, 3.8, w);
  for (const [x, y] of [[-13.6, -49.6], [-10.6, -50.7], [-7.4, -50.7], [-4.4, -49.6]]) cyl('plaster', x, y, .5, 4.3, .225, w, 18); prism('plaster', rf, 4.2, 5.1, w, { under: true, top: '#d6d3ca', smooth: true });
  // the plaza before the monument
  prism('plaza', rounded(-7, 23.6, 19, 13.6, [.5, 3, .5, .5]), .02, .18, '#ffffff'); box('soil', -16.2, .2, 15.7, 16.72, .02, .26, '#9c8663'); box('soil', -16.4, 3.2, 30.45, 31.55, .02, .26, '#9c8663');
  const edge = [[-16.4, 15.4], [.4, 15.4], ...arc(.4, 18.6, 3.2, 3.2, -80, -10, 8), [3.6, 18.6], [3.6, 30.4]];
  path('brickkerb', edge, .45, 0, .5, '#c4734f'); path('metal', edge, .07, 1.25, 1.32, STEEL); path('metal', edge, .05, .62, .67, STEEL);
  const post = (x, y) => cyl('metal', x, y, .5, 1.27, .023, STEEL, 6, .023, false);
  for (const i of range(36)) post(-16.3 + 16.7 * i / 35, 15.4); for (const p of arc(.4, 18.6, 3.2, 3.2, -80, -10, 7)) post(...p); for (const i of range(26)) post(3.6, 18.6 + 11.7 * i / 25);
  cbox('tile', -23.4, -3, .06, 4.4, 5, .48, '#f3f2ee'); cbox('tile', 8.6, 17.4, .05, 5, 3.4, .22, '#c9c4b2'); cbox('tile', 8.6, 17.4, .27, 4.2, 2.6, .2, '#d6d1bf');
  for (const x of [7.4, 9.8]) { cyl('metal', x, 17.4, .4, 9.4, .06, '#d8dadc', 14, .04); cyl('metal', x, 17.4, 9.4, 9.56, .09, '#e4c06a', 12, .03); }
}
function blob(x, y, a, b) { return range(40).map(i => { const t = i / 40 * 2 * Math.PI, k = 1 + .13 * Math.sin(3 * t + x) + .08 * Math.sin(5 * t + y); return [x + a * k * Math.cos(t), y + b * k * Math.sin(t)]; }); }
function through(a, m, b, n = 18) { // circle through three plan points, from a to b
  const d = 2 * (a[0] * (m[1] - b[1]) + m[0] * (b[1] - a[1]) + b[0] * (a[1] - m[1])), q = p => p[0] * p[0] + p[1] * p[1];
  const x = (q(a) * (m[1] - b[1]) + q(m) * (b[1] - a[1]) + q(b) * (a[1] - m[1])) / d, y = (q(a) * (b[0] - m[0]) + q(m) * (a[0] - b[0]) + q(b) * (m[0] - a[0])) / d, r = Math.hypot(a[0] - x, a[1] - y);
  const t0 = Math.atan2(a[1] - y, a[0] - x), t1 = Math.atan2(b[1] - y, b[0] - x); let k = t1 - t0; if (k < 0) k += 2 * Math.PI;
  return range(n + 1).map(i => [x + r * Math.cos(t0 + k * i / n), y + r * Math.sin(t0 + k * i / n)]);
}

// ---- দোকানঘর, মাঠ, পাশের জায়গা ----------------------------------------------------------------
export function around() {
  // low rooms along the road
  const c = '#eceae4';
  box('plaster', 54.45, 54.75, -68.5, -36, 0, 2.3, c); box('plaster', 45.3, 54.7, -68.15, -67.85, 0, 2.3, c);
  for (const [x, y, w, d, col] of [[50.4, -45, 6.4, 20, '#4f9ccd'], [50.4, -61.5, 6, 9, '#a9a59b']]) { cbox('plaster', x, y, 0, w, d, 3.15, c, 't'); cbox('sheet', x - .2, y, 3.12, w + 1.2, d + .8, .2, col); }
  for (const i of range(7)) slab(i % 3 ? 'paint' : 'glass', 'w', 47.2, -53.4 + 2.8 * i, 1.3, 1.5, 2.2, .05, i % 3 ? '#33505f' : '#ffffff');
  // big field
  const F = [-9.5, -127];
  prism('field', rounded(F[0], F[1], 107, 128, 3), -.02, .12, '#ffffff'); { const x = F[0] + 53.3; for (const i of range(34)) { const y0 = F[1] - 63 + i * 3.588; box('concrete', x - .1, x + .1, y0, y0 + 3.588, 0, 2.05, i % 5 === 3 ? '#cfd6c2' : '#dbe2d0'); cbox('concrete', x, y0, 0, .34, .34, 2.2, '#cfd3c4'); } box('concrete', x - .2, x + .2, F[1] - 63, F[1] + 59, 2.05, 2.15, '#c9cbbd'); }
  for (const y of [-57, 57]) { for (const x of [-3, 3]) cbox('paint', F[0] + x, F[1] + y, 0, .12, .12, 2.52, '#f4f4f1'); cbox('paint', F[0], F[1] + y, 2.4, 6.12, .12, .12, '#f4f4f1'); } // one goal on the school's side, one facing it
  // cricket garden
  const G = [-146, -63], g = (x, y) => [G[0] + x, G[1] + y], disc = r => arc(G[0], G[1], r, r, 0, 357, 119);
  prism('grass', rounded(G[0] + 2, G[1] + 9, 152, 162, 20), 0, .06, '#e6efc6'); prism('round', disc(69.5), .04, .12, '#ffffff'); prism('paint', disc(69.6), .12, .125, '#f0efe9', { sides: false, holes: [disc(69.3)] });
  cbox('soil', ...g(0, 0), .1, 3.4, 22, .05, '#f3dcae'); cbox('soil', ...g(-5, 0), .1, 3, 21, .05, '#e4cb9b'); for (const y of [-10, 10]) for (const x of [-.12, 0, .12]) cbox('paint', ...g(x, y), .15, .05, .05, .72, '#f2e3b8');
  for (const y of [-8.8, 8.8]) cbox('paint', ...g(0, y), .15, 2.6, .05, .004, '#ffffff');
  cbox('paint', ...g(68, 76.5), .05, 6, 27, .12, '#d9492f'); cbox('soil', ...g(60.5, 77), .04, 4, 22, .05, '#cfcb95'); cbox('soil', ...g(54.5, 76), .04, 3.6, 20, .05, '#cfcb95');
  for (const [x, y, t] of [[47, 56.8, -40], [65.5, 34, -62]]) { const a = t * Math.PI / 180, q = k => [G[0] + x + k * Math.cos(a), G[1] + y + k * Math.sin(a)]; beam('concrete', q(-3), q(3), 3, 0, .6, '#b0483a'); beam('sheet', q(-3.5), q(3.5), 3.8, 2.5, 2.66, '#5ba3cf'); for (const s of [-2.8, 2.8]) for (const o of [-1.3, 1.3]) { const p = q(s); cbox('metal', p[0] - o * Math.sin(a), p[1] + o * Math.cos(a), .6, .12, .12, 1.9, '#e2e2dd', 'tb'); } }
  cbox('paint', ...g(73.4, 9), .8, .4, 11, 5.4, '#3c3f42'); for (const y of [-4, 0, 4]) cbox('metal', ...g(73.7, 9 + y), 0, .2, .2, 6, '#6c7073');
}
export function stadium() {
  const x = -11, y = 277, KX = 1.007, KY = 1.12, el = (a, b) => arc(x, y, a / 2 * KX, b / 2 * KY, 0, 356, 89), c = '#d9d5cb', inner = [[121, 147], [126, 152], [131, 157], [137, 163]], hs = [1.4, 2.9, 4.4, 6.4];
  prism('grass', el(121, 147), 0, .2, '#dfe6b4', { sides: false }); cbox('soil', x, y, .2, 20, 24, .02, '#d8d39a');
  inner.forEach((q, i) => { const o = i < 3 ? inner[i + 1] : [142, 168]; prism('concrete', el(...o), 0, hs[i], i === 3 ? '#e9e6de' : c, { holes: [el(...q)] }); });
  const seats = (r0, r1, a0, a1, z, col) => prism('paint', [...arc(x, y, r1[0] / 2 * KX, r1[1] / 2 * KY, a0, a1, 24), ...arc(x, y, r0[0] / 2 * KX, r0[1] / 2 * KY, a0, a1, 24).reverse()], z, z + .4, col, { });
  for (const [a, b, col] of [[168, 204, '#4a78b8'], [122, 160, '#b9584a'], [-18, 32, '#b9584a'], [38, 71, '#b9584a']]) { seats([131.6, 157.6], [136.6, 162.6], a, b, 4.4, col); seats([126.6, 152.6], [130.7, 156.7], a, b, 2.9, col); }
}
export function neighbours() {
  // the radio mast
  const M = [-42, 64], h = 2.1;
  for (const k of range(12)) {
    const z = k * 6, col = k % 2 ? '#efeeea' : '#c8402f', C = [[h, h], [-h, h], [-h, -h], [h, -h]].map(p => [M[0] + p[0], M[1] + p[1]]);
    C.forEach((p, i) => { const q = C[(i + 1) % 4]; rod('metal', [...p, z], [...p, z + 6], .24, col); for (const [a, b] of [[0, 3], [3, 6]]) { rod('metal', [...p, z + a], [...q, z + b], .13, col); rod('metal', [...q, z + a], [...p, z + b], .13, col); } rod('metal', [...p, z + 2.95], [...q, z + 2.95], .15, col); rod('metal', [...p, z + 5.9], [...q, z + 5.9], .15, col); });
  }
  cyl('metal', M[0], M[1], 72, 79, .08, '#c8402f', 8);
}
