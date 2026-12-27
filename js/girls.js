// South of the big field, across the main road: Rangpur Government Girls' High School.
// The outline follows the map (© OpenStreetMap contributors); the looks follow photographs that people have shared.
import { box, cbox, beam, path, cyl, lathe, pane, slab, wall, relief, arc, prism, face, board, windowUnit, place, ribbon, soften, rnd, reseed } from './geo.js';
import { rod } from './campus.js';
import { panels } from './roads.js';
import { gallery } from './west.js';
import { blocks } from './fences.js';

const range = n => Array.from({ length: n }, (_, i) => i), PI = Math.PI, WHITE = '#f1f0ea', BLUE = '#3f7fae', SKY = '#58b4c4', RED = '#b3423a', MAROON = '#6e2a26';
export const SITE = [[-64, -311], [46, -311.6], [45, -421.4], [-24, -421.8], [-42.5, -421], [-60, -408], [-66.8, -394], [-67, -350]];
const GATE = [-18, -311], DRIVE = soften([[-18, -306.6], [-18.4, -318], [-21.6, -336], [-25, -357], [-25.6, -376], [-25.8, -394], [-24, -402.4]], 7), GARDEN = [[-18.6, -341], [-12.5, -343.5], [-9.5, -352], [-8.6, -366.4], [-22.6, -367.2], [-22, -355]];
export const LOTUS = range(36).map(i => { const a = i / 36 * 2 * PI, k = 1 + .1 * Math.sin(2 * a + 1); return [-15.4 + 4.3 * k * Math.cos(a), -356 + 6.4 * k * Math.sin(a)]; });
const near = (L, x, y) => { let d = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, e] = L[i], u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - a - u * t, y - b - v * t)); } return d; };

// ---- the gate on the main road; in its own frame the road lies towards -y
function gate(P) {
  place(...GATE, PI, () => {
    const flute = (x, y, r, z0, z1) => { cbox('plaster', x, y, z0, r * 1.7, r * 1.7, z1 - z0, WHITE); for (const s of [-1, 1]) for (const k of [-.62, -.22, .22, .62]) { cbox('paint', x + s * r * .9, y + k * r, z0, .09, r * .24, z1 - z0, BLUE); cbox('paint', x + k * r, y + s * r * .9, z0, r * .24, .09, z1 - z0, BLUE); } };
    for (const s of [-1, 1]) {
      flute(s * 2.95, 0, .3, .35, 4.36); flute(s * 4.6, 0, .3, .35, 4.36); for (const x of [2.95, 4.6]) cbox('concrete', s * x, 0, 0, .74, .74, .35, '#c9c6bb');
      // the wall between two pillars, with a barred window and painted flowers
      const m = s * 3.78; box('plaster', m - .6, m + .6, -.13, .13, 0, 4.36, WHITE); for (const [side, p] of [['s', -.13], ['n', .13]]) { board(side, p, m, 2.98, 1.02, 2.1, P['girls-flowers'], { out: .012 }); const o = [[m - .36, 1.02], [m + .36, 1.02], ...arc(m, 1.5, .36, .34, 0, 180, 12)]; relief('paint', side, p, o, .012, '#4d4a42'); for (const k of range(6)) slab('metal', side, p, m - .3 + k * .12, 1.4, .022, .76, .035, '#b9b3a0', -.012); relief('plaster', side, p, [[m - .44, .96], [m + .44, .96], ...arc(m, 1.5, .44, .42, 0, 180, 12)], .05, '#dfe4e6', { holes: [o] }); }
      box('plaster', Math.min(s * 2.4, s * 5.15), Math.max(s * 2.4, s * 5.15), -.62, .62, 4.36, 4.5, '#6b93ae'); box('plaster', Math.min(s * 2.5, s * 5.05), Math.max(s * 2.5, s * 5.05), -.52, .52, 4.5, 4.56, '#dcd8cc');
      flute(s * 4.6, 0, .27, 4.5, 5.34); cbox('plaster', s * 4.6, 0, 5.02, 1.16, 1.16, .12, '#6b93ae'); cyl('plaster', s * 2.95, 0, 4.5, 5.16, .29, WHITE, 20);
      flute(s * 2.95, 0, .26, 5.5, 6.42); cbox('plaster', s * 2.95, 0, 6.02, 1.2, 1.2, .13, '#6b93ae');
    }
    box('plaster', -4.05, 4.05, -.72, .72, 5.16, 5.24, '#e7dcc4'); box('plaster', -4.05, 4.05, -.78, .78, 5.24, 5.5, BLUE); box('plaster', -4.15, 4.15, -.84, .84, 5.5, 5.55, '#30678f');
    // the open gable
    const g = [[-3.3, 5.55], [-2.5, 5.55], [0, 6.62], [2.5, 5.55], [3.3, 5.55], [0, 7.02]]; relief('plaster', 's', .8, g, 1.6, '#e7dcc4', { back: true }); for (const s of [-1, 1]) { const t = [[s * 3.5, 5.5], [0, 7.0], [0, 7.14], [s * 3.5, 5.64]]; relief('plaster', 's', .9, s > 0 ? t : t.slice().reverse(), 1.8, BLUE, { back: true }); }
    for (const u of [-1.7, 1.7]) box('tube', u - .6, u + .6, -.5, -.44, 5.09, 5.15, '#f7f5ea'); // two tube lights under the beam
    // the name
    box('plaster', -3.15, 3.15, -.16, .16, 3.66, 4.42, WHITE); board('s', -.16, 0, 4.04, 5.18, .72, P['girls-name'], { out: .02 });
    // two leaves of iron, the right one standing open
    const leaf = (h, e, top) => { const at = t => [h[0] + (e[0] - h[0]) * t, h[1] + (e[1] - h[1]) * t], c = '#a39c86', z = t => 2.05 + .55 * Math.sqrt(1 - (1 - t) ** 2); for (const t of range(15)) rod('metal', [...at(t / 14), .12], [...at(t / 14), z(t / 14)], t % 7 ? .024 : .055, c); for (const q of [.14, .82, 1.5, 2.02]) rod('metal', [...at(0), q], [...at(1), q], .05, c); for (const t of range(10)) rod('metal', [...at(t / 10), z(t / 10)], [...at((t + 1) / 10), z((t + 1) / 10)], .055, c); for (const [i, t] of [[0, .02], [1, .36], [2, .7]]) for (const j of [0, 1]) face('metal', [[...at(t), .18 + j * .68], [...at(t + .28), .18 + j * .68], [...at(t + .28), .76 + j * .68], [...at(t), .76 + j * .68]], (i + j) % 2 ? '#4f8f86' : '#9a9280'); void top; };
    leaf([-2.6, .1], [-.05, .1]); leaf([2.6, .1], [2.25, 2.62]); box('concrete', -5.2, 5.2, -1.2, 1, -.02, .03, '#bdb6a8');
  });
  const [x, y] = GATE; blocks.push([[x + 2.6, y - .1], [x + .05, y - .1]], [[x - 2.6, y - .1], [x - 2.25, y - 2.62]]);
  // the wall along the road in white and blue, plain concrete round the rest
  const band = ['#7fb0cf', '#f3f1ea', '#4f88b0', '#f3f1ea', '#b9443c', '#f3f1ea'], front = { h: 2, step: 2.8, col: '#e9e8e2', post: '#6b93ae', cap: '#6b93ae', bands: band, mat: 'plaster' }, plain = { h: 1.9, step: 3, col: '#cbc6b8', post: '#bdb8aa', cap: '#b0ab9d' };
  panels([[-64, -311], [x - 5, y]], front); panels([[x + 5, y], [46, -311.6]], { ...front, seed: 3 }); panels([[46, -311.6], [45, -421.4], [-24, -421.8], [-42.5, -421], [-60, -408], [-66.8, -394], [-67, -350], [-64, -311]], plain);
  prism('concrete', [[-25, -307.8], [-11, -307.8], [-13, -310.4], [-15.2, -312.4], [-20.8, -312.4], [-23, -310.4]], -.05, .015, '#c3baa8', { sides: false }); ribbon('concrete', DRIVE, 3.3, .025, '#c6bfb0');
}

// ---- the fuchka seller outside, with red chairs
function fuchka(P) {
  const x = -7.6, y = -309.1; box('wood', x - 1.1, x + 1.1, y - .5, y + .5, .5, 1.04, '#b98a3a'); box('wood', x - 1.2, x + 1.2, y - .58, y + .58, 1.04, 1.1, '#efe6cf'); for (const s of [-1, 1]) for (const q of [-1, 1]) rod('metal', [x + s * 1.1, y + q * .5, 1.1], [x + s * 1.1, y + q * .5, 2.15], .035, '#cfcabb');
  for (const [a, b] of [[[-1.14, .54], [1.14, .54]], [[1.14, -.54], [1.14, .54]], [[-1.14, .54], [-1.14, -.54]]]) face('cloth2', [[x + a[0], y + a[1], .22], [x + b[0], y + b[1], .22], [x + b[0], y + b[1], 1.04], [x + a[0], y + a[1], 1.04]], '#f2cf2e'); board('n', y + .55, x, .66, 1.7, .42, P.fuchka, { out: .012 });
  face('cloth2', [[x - 1.5, y - .9, 2.1], [x + 1.5, y - .9, 2.1], [x + 1.5, y, 2.42], [x - 1.5, y, 2.42]], '#d9e2e4', [0, 0, 1]); face('cloth2', [[x - 1.5, y + .9, 2.1], [x + 1.5, y + .9, 2.1], [x + 1.5, y, 2.42], [x - 1.5, y, 2.42]], '#c9d5d8', [0, 0, 1]);
  reseed(31); for (const s of [-.5, .3]) for (const k of range(34)) { const a = rnd() * 6.3, r = rnd() * .22, z = 1.12 + rnd() * .3; lathe('paint', [[z, .015, .015, x + s + r * Math.cos(a), y + r * Math.sin(a)], [z + .035, .036, .036, x + s + r * Math.cos(a), y + r * Math.sin(a)], [z + .075, .01, .01, x + s + r * Math.cos(a), y + r * Math.sin(a)]], '#dba24e', 6); } for (const k of range(4)) cyl('gloss', x + .74 + (k % 2) * .16, y - .2 + (k >> 1) * .24, 1.1, 1.32, .06, ['#6b3a1e', '#d9c08a', '#8a3b22', '#6f8f4a'][k], 10);
  const chair = (u, v, a, c = '#c4252b') => place(u, v, a, () => { box('gloss', -.21, .21, -.21, .21, .41, .45, c); for (const s of [-1, 1]) for (const q of [-1, 1]) rod('gloss', [s * .18, q * .18, 0], [s * .19, q * .19, .43], .035, c); for (const s of [-1, 1]) { rod('gloss', [s * .2, -.19, .43], [s * .21, -.27, .86], .035, c); rod('gloss', [s * .2, -.22, .64], [s * .2, .16, .64], .035, c); } box('gloss', -.2, .2, -.28, -.25, .56, .88, c); });
  for (const [u, v, a] of [[-3.8, -309.2, .4], [-2.6, -309.5, -.5], [-3.2, -308.4, 2.9], [-1.4, -308.8, 1.8], [-.6, -309.7, .1], [.3, -308.7, 2.4], [-10.4, -309.4, -.3]]) chair(u, v, a); for (const [u, v, a] of [[-24.6, -309.3, .2], [-25.6, -308.9, -.8]]) chair(u, v, a, '#1f8a86');
}

// ---- the oldest house: blue walls, red gables, a tin roof and a veranda, looking towards -y
function old(L, D, gables, o = {}) {
  const x0 = -L / 2, x1 = L / 2, H = 3.3, V = 2.1, tin = o.tin || '#cf9a86', wallC = o.col || SKY, ridge = D / 2 + V / 2 - .2, top = H + (D + V) * .27; box('plaster', x0, x1, 0, D, .4, H, wallC, 'ts'); box('concrete', x0 - .3, x1 + .3, -V, D + .2, 0, .4, '#a79f90'); wall('plaster', 's', 0, x0, x1, .4, H, wallC, o.holes || range(Math.round(L / 3)).map(i => { const u = x0 + (i + .5) * L / Math.round(L / 3); return i % 3 === 1 ? { u, z: 1.55, w: 1.2, h: 2.3, d: .14, fill: ['wood', MAROON] } : { u, z: 1.9, w: .95, h: 1.3, d: .14, fill: ['wood', MAROON] }; }));
  for (const i of range(Math.round(L / 4) + 1)) { const u = x0 + .2 + (L - .4) * i / Math.round(L / 4); cbox('plaster', u, -V + .25, .4, .5, .5, .85, wallC); cbox('paint', u, -V + .25, 1.25, .58, .58, .06, RED); for (const s of [-.1, .1]) cbox('plaster', u + s, -V + .25, 1.31, .11, .16, H - 1.42, '#e2ecec'); }
  for (const [y, z, yy, zz, n] of [[-V - .35, H - .35, ridge - V / 2, top, -1], [D + .5, H - .1, ridge - V / 2, top, 1]]) { face('sheet', [[x0 - .5, y, z], [x1 + .5, y, z], [x1 + .5, yy, zz], [x0 - .5, yy, zz]], tin, [0, n, 1]); } beam('sheet', [x0 - .5, ridge - V / 2], [x1 + .5, ridge - V / 2], .4, top - .04, top + .06, '#b67f6c'); beam('paint', [x0 - .5, -V - .36], [x1 + .5, -V - .36], .06, H - .5, H - .33, RED);
  for (const x of [x0, x1]) face('plaster', [[x, 0, H], [x, D, H], [x, ridge - V / 2, top - .08]], wallC, [x, 0, 0]);
  for (const u of gables) { const w = 2.1, y = -V - .55, zt = H + 1.55, zb = H - .5; for (const s of [-1, 1]) { const t = [[u + s * w, zb], [u, zt], [u, zt + .24], [u + s * (w + .2), zb]]; relief('paint', 's', y, s > 0 ? t : t.slice().reverse(), .08, RED); face('sheet', [[u, y, zt + .2], [u + s * (w + .2), y, zb + .02], [u + s * (w + .2), -V + .2, zb + .06], [u, ridge - V / 2, zt + .2]], tin, [s, 0, 1]); } relief('plaster', 's', y + .5, [[u - w + .3, zb + .3], [u + w - .3, zb + .3], [u, zt - .1]], .04, '#dfe9e8'); for (const s of [-.35, .35]) slab('paint', 's', y + .46, u + s, H + .42, .26, .26, .012, '#2d3a3c'); }
  for (const [i, h] of [.13, .26].entries()) box('concrete', -1.6, 1.6, -V - .7 + i * .32, -V, i * .13, h, '#b4ad9e');
}

// ---- the lotus pond in its little garden, the stone with the motto
function garden(P) {
  prism('grass', GARDEN, -.05, .05, '#dfeac8', { sides: false }); const rim = LOTUS.map(([x, y]) => [-15.4 + (x + 15.4) * 1.09, -356 + (y + 356) * 1.06]); prism('concrete', rim, 0, .38, '#dcd9cf', { holes: [LOTUS] }); prism('water', LOTUS, .1, .22, '#ffffff', { sides: false });
  reseed(77); const flower = (x, y) => { for (const k of range(9)) { const a = k / 9 * 2 * PI + x, r = k % 2 ? .1 : .16, c = Math.cos(a), s = Math.sin(a); for (const e of [-.05]) face('cloth2', [[x + .02 * c, y + .02 * s, .3], [x + r * .7 * c - e * s, y + r * .7 * s + e * c, .36], [x + r * c, y + r * s, .47], [x + r * .7 * c + e * s, y + r * .7 * s - e * c, .36]], k % 3 ? '#e27aa6' : '#f3b3cc'); } cyl('paint', x, y, .28, .35, .03, '#e9c84a', 8); };
  for (let i = 0, n = 0; i < 400 && n < 46; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .86, x = -15.4 + 4 * r * Math.cos(a), y = -356 + 6.1 * r * Math.sin(a), q = .22 + rnd() * .22, t = rnd() * 6.3; if (r < .3) continue; n++; face('paint', range(14).map(k => { const b = t + .25 + k / 13 * 5.8; return [x + q * Math.cos(b), y + q * Math.sin(b), .232 + n * .0004]; }).concat([[x, y, .232 + n * .0004]]), ['#3f7a3c', '#4f8c43', '#356b38'][n % 3], [0, 0, 1]); if (n % 4 === 0) flower(x + .1, y); }
  // white low wall with brick posts and wire towards the playing field
  const W = [[-17.6, -341.4], [-12.5, -343.5], [-9.5, -352], [-8.6, -366.4], [-21.6, -367.1]]; path('plaster', W, .2, 0, .45, WHITE); for (let i = 1; i < W.length; i++) { const [a, b] = [W[i - 1], W[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4); for (const k of range(n + 1)) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; cbox('brick', x, y, 0, .28, .28, 1.2, '#a8493a'); } face('link', [[...a, .45], [...b, .45], [...b, 1.1], [...a, 1.1]], '#6f8f86'); }
  place(-19, -340.2, PI - .25, () => { box('concrete', -.95, .95, -.55, .55, 0, .16, '#3a3a38'); relief('plaster', 's', .3, [[-.7, .16], [.7, .16], [.86, 1.36], [-.86, 1.36]], .6, WHITE, { back: true }); board('s', -.3, 0, .82, 1.28, .98, P['girls-motto'], { out: .015 }); });
}

// ---- the white single-storey block with its row of columns, and the platform with a pipe frame in the sandy yard
function yard(P) {
  place(-14.9, -373.4, .01, () => { const c = '#eeece4'; box('concrete', -8, 8, -3.2, 4.4, 0, .4, '#b4ada0'); box('plaster', -7.4, 7.4, -2.9, 2.2, .4, 3.7, c, 'n'); wall('plaster', 'n', 2.2, -7.4, 7.4, .4, 3.7, c, range(6).map(i => i % 2 ? { u: -6.1 + i * 2.44, z: 1.6, w: 1.05, h: 2.35, d: .14, fill: ['wood', '#54382a'] } : { u: -6.1 + i * 2.44, z: 1.9, w: 1.4, h: 1.3, d: .14, frame: '#8b8478', mull: 2 })); for (const i of range(6)) cbox('plaster', -7.1 + i * 2.84, 4, .4, .36, .36, 3.3, WHITE); box('plaster', -8.1, 8.1, -3.4, 4.7, 3.7, 4.05, '#e6e0cf'); face('roof', [[-8, -3.3, 4.07], [8, -3.3, 4.07], [8, 4.6, 4.07], [-8, 4.6, 4.07]], '#a8a294', [0, 0, 1]); for (const u of [-4.6, 0, 4.6]) windowUnit('s', -2.9, u, 2, 1.6, 1.3, -.02, { frame: '#8b8478', mull: 2 }); });
  { const x = -39, y = -357; box('plaster', x - 4, x + 4, y - 2.6, y + 2.6, 0, .75, '#d9a184'); box('concrete', x - 4.05, x + 4.05, y - 2.65, y + 2.65, .75, .8, '#c9b09c'); const Q = [[-3.8, -2.4], [3.8, -2.4], [3.8, 2.4], [-3.8, 2.4]]; for (const i of range(4)) { const a = Q[i], b = Q[(i + 1) % 4]; rod('metal', [x + a[0], y + a[1], .8], [x + a[0], y + a[1], 3.6], .06, '#c9ccc9'); rod('metal', [x + a[0], y + a[1], 3.6], [x + b[0], y + b[1], 3.6], .05, '#c9ccc9'); } rod('metal', [x, y - 2.4, 3.6], [x, y + 2.4, 3.6], .05, '#c9ccc9'); for (const [i, h] of [.25, .5].entries()) box('concrete', x + 4.65 - i * .32, x + 5 - i * .32 - (i ? 0 : 0), y - .8, y + .8, 0, h, '#bfa593'); box('concrete', x + 4, x + 4.4, y - .8, y + .8, 0, .5, '#bfa593'); }
  // the flag before the playing field
  cbox('concrete', -5.4, -369.6, 0, 1.5, 1.5, .3, '#c9c4b6'); cbox('concrete', -5.4, -369.6, .3, .9, .9, .22, WHITE); cyl('metal', -5.4, -369.6, .5, 8, .045, '#d8dadc', 12, .03); face('cloth2', [[-5.36, -369.6, 6.9], [-3.7, -369.5, 6.86], [-3.7, -369.5, 7.86], [-5.36, -369.6, 7.9]], '#0f6b4c'); for (const e of [-.012, .012]) face('cloth2', range(20).map(i => { const a = i / 20 * 2 * PI; return [-4.62 + .33 * Math.cos(a), -369.555 + e, 7.38 + .33 * Math.sin(a)]; }), '#e8313f', [0, e, 0]);
  // a small Shaheed Minar beyond the large building
  place(-33, -401.4, 1.35, () => { for (const [i, w] of [5.4, 4.4, 3.4].entries()) cbox('concrete', 0, 0, i * .16, w, w * .62, .16, i % 2 ? '#c9c4b6' : '#b3423a'); for (const [u, h] of [[-1.3, 2], [-.65, 2.6], [0, 3.3], [.65, 2.6], [1.3, 2]]) { cbox('plaster', u, .5, .48, .3, .3, h, WHITE); cbox('paint', u, .34, .48 + h * .3, .1, .03, h * .62, RED); } cbox('plaster', 0, .5, 3.5, .8, .3, .24, WHITE); });
}

// ---- the two tall buildings
function halls() {
  // three storeys, pale walls and red bands, a fourth floor over the eastern half
  place(-47.4, -394, -.03, () => {
    const c = '#e4e4ec', r = '#b94a4c', L = 38.4, D = 14; gallery(L, D, 3, { col: c, red: r, inner: '#eceaf0', post: c, beam: r, breast: c, grille: false, door: '#5b6f86', frame: '#5f7486', bay: 3.2 });
    const x0 = 1, x1 = L / 2, y0 = 2.5, h = 10.65, H = h + 3.3; box('plaster', x0, x1, y0, D - .1, h, H, c, 'b'); box('plaster', x0 - .15, x1 + .15, y0 - .3, D, H, H + .3, r); for (const s of ['s', 'n']) for (const i of range(5)) windowUnit(s, s === 's' ? y0 : D - .1, x0 + 1.9 + i * 3.6, h + 1.9, 2, 1.3, -.02, { frame: '#5f7486', mull: 2 }); face('roof', [[x0, y0, H + .31], [x1, y0, H + .31], [x1, D, H + .31], [x0, D, H + .31]], '#a39d90', [0, 0, 1]);
    // the side towards the gate: white columns, red bands, an outer stair
    for (const i of range(13)) cbox('plaster', -L / 2 + i * L / 12, D + .5, 0, .3, .3, 10.65, WHITE); for (const f of [1, 2, 3]) { box('plaster', -L / 2, L / 2, D, D + .72, f * 3.55 - .2, f * 3.55 + .02, WHITE); box('plaster', -L / 2, L / 2, D + .6, D + .72, f * 3.55 - .5, f * 3.55 - .2, r); }
    for (const [x, y] of [[-14, 9], [-11.8, 9]]) { cyl('paint', x, y, 10.6, 12.3, .75, '#26282b', 18); cyl('paint', x, y, 12.3, 12.55, .75, '#26282b', 18, .3); }
  });
  { const x = -34, y = -379.1; for (const i of range(16)) box('concrete', x + i * .3, x + i * .3 + .34, y, y + 1.3, i * .222, i * .222 + .2, '#c4bfb2'); for (const s of [.04, 1.26]) rod('metal', [x, y + s, 1], [x + 4.8, y + s, 4.55], .05, '#9ba3a6'); for (const i of range(9)) for (const s of [.04, 1.26]) rod('metal', [x + .1 + i * .58, y + s, .2 + i * .43], [x + .1 + i * .58, y + s, 1.08 + i * .43], .03, '#9ba3a6'); }
  // two storeys with coral columns and barred verandas, looking north over the playing field
  const S = { col: '#e8e6dc', red: '#dedbd0', post: '#dc8468', beam: '#dc8468', inner: '#d9d7cf', breast: '#8b8d8d', iron: '#4c4f50', frame: '#6b7073', door: '#6a4636' };
  place(-7.8, -405, PI - .055, () => gallery(26.6, 10.2, 2, { ...S, gap: [1, 5], stairs: [4] })); place(15.5, -406.8, PI - .1, () => { gallery(19.6, 9.6, 2, { ...S, gap: [2] }); for (const j of range(4)) { const y = 1.4 + j * 2.1; face('gloss', [[-8.8, y, 7.5], [8.8, y, 7.5], [8.8, y + 1.15, 8.05], [-8.8, y + 1.15, 8.05]], '#2c3a52', [0, -1, 1]); face('metal', [[-8.8, y, 7.48], [8.8, y, 7.48], [8.8, y + 1.15, 8.03], [-8.8, y + 1.15, 8.03]], '#8f969a', [0, 1, -1]); for (const x of range(12)) rod('metal', [-8.8 + x * 1.6, y + 1.15, 7.1], [-8.8 + x * 1.6, y + 1.15, 8.05], .04, '#9ba0a3'); } });
}

export function girls(P) {
  reseed(1876); gate(P); fuchka(P); garden(P); yard(P); halls();
  // the old wings: one along the yard with its gables, one northwards, a short one towards the drive
  place(-43.4, -345.4, 0, () => old(21, 4.6, [-6.4, 6.4])); place(-46.2, -331.6, PI / 2, () => old(19, 4.4, [0], { col: '#8fc0c4' })); place(-35, -333.6, 0, () => old(12.6, 4, [0], { tin: '#b98a78' }));
}

// ---- trees, shrubs and flowers of the place; green: the lists of the shrubs
export function girlsTrees(green) {
  reseed(1961); const o = { mango: [], slim: [], rain: [], palm: [], debdaru: [] }, all = [], open = (x, y) => near(DRIVE, x, y) > 4.2 && !(x > -60 && x < -25 && y > -351 && y < -319) && !(x > -57 && x < -8 && y > -369 && y < -339) && !(x > -70 && x < -25.6 && y > -397 && y < -374) && !(x > -24.6 && x < 28 && y < -400) && !(x > -26 && x < -4 && y > -381 && y < -366) && Math.hypot(x + 33, y + 401) > 6.5 && Math.hypot((x - 3) / 19, (y + 358) / 27) > 1 && Math.hypot((x - 1) / 17, (y + 386) / 15) > 1 && Math.hypot(x + 18, y + 311) > 7 && !(x > -12 && x < 2 && y > -311);
  const put = (k, x, y, s) => { o[k].push([x, y, s, 0]); all.push([x, y, k === 'rain' ? 7.5 : 4.6]); }, clear = (x, y, d) => !all.some(p => Math.hypot(p[0] - x, p[1] - y) < Math.max(d, p[2]));
  put('rain', -7.4, -316.4, .72); put('rain', -30.4, -317.6, .6); for (const [x, y, s] of [[-26.4, -315.4, 1.05], [-5.2, -340.6, .95], [-5.8, -378.6, 1], [-27.9, -401.6, .85], [27, -399, 1.05]]) put('palm', x, y, s); put('mango', -56.6, -359, .95); put('mango', -30.4, -353, .75);
  for (let i = 0; i < 6000 && all.length < 150; i++) { const x = -64 + rnd() * 108, y = -419.5 + rnd() * 106; if (y < -408 - (x + 60) * .75 && x < -42) continue; if (y < -350 && x < -64.5) continue; const r = rnd(), k = r < .16 ? 'rain' : r < .62 ? 'mango' : r < .92 ? 'slim' : 'palm'; if (!open(x, y) || !clear(x, y, k === 'rain' ? 7.5 : 5)) continue; put(k, x, y, k === 'rain' ? .55 + rnd() * .22 : .85 + rnd() * .35); }
  for (const x of [-60, -51, -42, 8, 17, 27, 36, 44]) o.debdaru.push([x, -313.2, .62 + rnd() * .18]);
  const { flowers, bushes } = green; for (let i = 0; i < 24; i++) flowers.push([-13.6 + (rnd() - .5) * 1.8, -315 - i * .8 + rnd() * .5, .15, 1.2 + rnd() * .8, rnd() * 6]); for (let i = 0; i < 26; i++) bushes.push([-12.6 + (rnd() - .5) * 3, -314 - i * .85, 0, 1.3 + rnd() * .9]); for (let i = 0; i < 20; i++) bushes.push([-23.4 - rnd() * 1.6 - i * .12, -315 - i * .85, 0, 1 + rnd() * .8]);
  for (let i = 0; i < 27; i++) { const t = i / 26, p = t < .52 ? [-19.6 - 2.6 * t / .52, -342 - 13 * t / .52] : [-22.2 - .5 * (t - .52) / .48, -355 - 11.6 * (t - .52) / .48]; bushes.push([p[0], p[1], .05, 1.5 + rnd() * .3]); } for (const [x, y] of [[-12.4, -346.4], [-10.8, -349], [-10.4, -364.6], [-13.4, -365.4], [-17, -365.8], [-20, -365.2], [-18.4, -344.6], [-19.8, -348.4]]) flowers.push([x, y, .15, 1.1 + rnd() * .3, rnd() * 6]); for (let i = 0; i < 60; i++) { const x = -62 + rnd() * 106, y = -418 + rnd() * 104; if (open(x, y) && (y > -400 || x > -40)) bushes.push([x, y, 0, .8 + rnd()]); }
  return o;
}
// where the girls stand and walk
export const girlsLines = [[2.2, DRIVE.filter(p => p[1] < -314), 8], [6, [[14, -338], [16, -360], [10, -384], [-4, -390], [-4, -362], [0, -340]], 9]];
export const girlsSpots = [[4, -352, 1], [5.2, -351.4, 2.2], [4.8, -353, .2], [3.6, -353.2, -1], [-1, -372, 2], [0, -372.6, 1], [-.4, -371, 3], [10, -346, -2.4], [9.2, -347, -.6], [12, -366, .8], [11, -365.2, -2], [12.4, -364.8, 2.6], [-33, -364, 1.4], [-34.2, -363.4, -1.2], [-33.6, -365, .1], [-19.4, -398.6, .6], [-20.4, -398, -1.4], [6, -398.8, 2], [7, -399.2, .8], [-27.6, -349, -1.2], [-28.2, -348, -2.2]];
