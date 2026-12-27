// The Cricket Garden: its gate and iron fence on College Road, and the grille round the oval whose top leans outwards.
import { box, cbox, beam, cyl, prism, face, quad, ribbon, relief, arc, place, rnd, reseed } from './geo.js';
import { rod } from './campus.js';
import { fence, blocks } from './fences.js';
import { COLLEGE, Line, kerb, lowWall } from './roads.js';
import { collegeRoad } from './west.js';

const range = n => Array.from({ length: n }, (_, i) => i), PI = Math.PI, G = [-146, -63], R = 71.3;
export const WEST = new Line([[-224.6, 71], [collegeRoad(-20), -20], [collegeRoad(-272), -272]], 0), GATE_Y = -100; // College Road southwards; left is east
const S = y => WEST.near(collegeRoad(y), y)[1], F = 6.25, ang = 205 * PI / 180;
export function garden(P) {
  reseed(909); const g = S(GATE_Y), low = { h: .3, posts: false, col: '#b2ada0', cap: '#a29d90' };
  // ---- the kerbed footpath and the fence towards the road
  kerb(WEST, 9, S(-141), 3.5); ribbon('pave', WEST.part(9, S(-141), 4.5, 6), 1.85, .135, '#bfae9f'); kerb(WEST, 9, S(-141), 5.5, '#a9a498');
  lowWall(WEST.part(8, g - 5.75, F), 'garden', low); lowWall(WEST.part(g + 5.75, S(-141), F), 'garden', low); { const a = COLLEGE.at(COLLEGE.len - 13, 5.95), b = WEST.at(8, F); lowWall([a.slice(0, 2), [b[0] + 1.4, b[1] + .6], b.slice(0, 2)], 'garden', low); }
  lowWall([WEST.at(S(-141), F).slice(0, 2), [-160, -143], [-75.2, -143]], 'rust', { h: .42, posts: false }); lowWall([[-75.2, -143], [-73, -63], [-71, 57], [-79, 70], [-88, 92]], 'rust', { h: .42, posts: false });
  // creepers over the foot of the fence
  for (const i of range(46)) { const s = 12 + rnd() * (g - 24), [x, y] = WEST.at(s, F - .1), w = .5 + rnd() * 1.1; for (const k of range(38)) { const u = (rnd() + rnd() - 1) * w, z = .3 + rnd() ** 1.6 * 1.25, q = .035 + rnd() * .035, c = ['#4f7f33', '#6d9a3f', '#3f6a2a'][k % 3]; face('cloth2', [[x - .02 - rnd() * .1, y + u - q, z - q], [x - .1, y + u + q, z - q * .6], [x - .06, y + u + q * .8, z + q], [x - .1, y + u - q, z + q * .8]], c, [-1, 0, .3]); } }
  // ---- the gate: tall brick pillars, the green arch, wickets in lower brick frames, two spiked leaves standing open
  { const [x, y, a] = WEST.at(g, F); place(x, y, a, () => { // in this frame the road lies towards -y
    const br = '#e3a08e', iron = '#8e3f2e', cap = '#cfc8b8';
    for (const s of [-1, 1]) {
      cbox('brick', s * 2.75, 0, 0, .78, .78, 3.7, br, 'b'); cbox('concrete', s * 2.75, 0, 3.7, 1, 1, .14, cap); cbox('concrete', s * 2.75, 0, 0, .9, .9, .3, '#b9b3a4'); cbox('concrete', s * 2.75, 0, 3.84, .74, .74, .1, cap); rod('metal', [s * 2.75, 0, 3.9], [s * 2.75, 0, 4.95], .12, '#e8e6dc');
      const u0 = s * 3.14, u1 = s * 5.55; box('brick', Math.min(u1, u1 - s * .5), Math.max(u1, u1 - s * .5), -.3, .3, 0, 2.75, br, 'b'); box('brick', Math.min(u0, u1), Math.max(u0, u1), -.24, .24, 2.35, 2.75, br); box('concrete', Math.min(u0, u1) - .06, Math.max(u0, u1) + .06, -.34, .34, 2.75, 2.87, cap);
      const w0 = u0 + s * .06, w1 = u1 - s * .56; for (const z of [.12, 1.1, 2.25]) rod('metal', [w0, 0, z], [w1, 0, z], .045, iron); for (const i of range(9)) rod('metal', [w0 + (w1 - w0) * i / 8, 0, .1], [w0 + (w1 - w0) * i / 8, 0, 2.28], i % 8 ? .024 : .05, iron); blocks.push([[x + Math.cos(a) * u0, y + Math.sin(a) * u0], [x + Math.cos(a) * u1, y + Math.sin(a) * u1]]);
      const h = [s * 2.32, .1], e = [s * 1.95, 2.35], q = t => [h[0] + (e[0] - h[0]) * t, h[1] + (e[1] - h[1]) * t]; for (const z of [.2, 1.15, 2.3, 2.75]) rod('metal', [...h, z], [...e, z], .055, iron); for (const i of range(13)) { const t = i / 12, top = 2.95 + .35 * Math.sin(t * PI / 2); rod('metal', [...q(t), .12], [...q(t), top], i % 12 ? .03 : .07, iron); rod('metal', [...q(t), top], [...q(t), top + .14], .012, iron); } for (const i of range(12)) rod('metal', [...q(i / 12), i % 2 ? 1.15 : .2], [...q((i + 1) / 12), i % 2 ? .2 : 1.15], .02, iron);
      const D = [s * 3.05, -.05, 4.95]; relief('paint', 's', D[1] - .06, arc(D[0], D[2], .62, .62, 0, 340, 17), .12, '#f3f0df', { back: true }); relief('paint', 's', D[1] - .18, arc(D[0], D[2], .52, .52, 0, 340, 17), .02, '#b3262b'); relief('paint', 'n', D[1] + .07, arc(D[0], D[2], .52, .52, 0, 340, 17), .02, '#b3262b');
    }
    const N = 24, W = 5.3, pic = P['cricket-arch'], u = k => -W / 2 + W * k / N, z = k => 4.42 + .62 * (1 - (2 * k / N - 1) ** 2), H = .86, cut = k => pic.u0 + (pic.u1 - pic.u0) * (.13 + .74 * k / N); for (const k of range(N)) { for (const [d, f] of [[-.09, k], [.09, N - 1 - k]]) { const p = [[u(k), d, z(k)], [u(k + 1), d, z(k + 1)], [u(k + 1), d, z(k + 1) + H], [u(k), d, z(k) + H]]; quad('sign', d < 0 ? p : [p[1], p[0], p[3], p[2]], { u0: cut(f), u1: cut(f + 1), v0: pic.v0, v1: pic.v1 }); } for (const h of [0, H]) beam('metal', [u(k), 0], [u(k + 1), 0], .22, z(k) + h - .03, z(k) + h + .03, '#f3f0df', z(k + 1) + h - .03, z(k + 1) + h + .03); }
  }); }
  // ---- the way in, and the grille round the oval
  const door = [G[0] + R * Math.cos(ang), G[1] + R * Math.sin(ang)], [gx, gy] = WEST.at(g, 2.6); ribbon('concrete', [[gx, gy], [gx + 9, gy + .6], [gx + 17, gy + 3.4], [door[0] - 1.6, door[1] - .8], [door[0] + 1.2, door[1] + .5]], 4.6, .075, '#c2bcae');
  const K = 150, at = i => { const a = ang - (i + .75) * 2 * PI / K; return [G[0] + R * Math.cos(a), G[1] + R * Math.sin(a)]; }, ring = range(K - 1).map(at).concat([at(K - 1 - .5)]); for (let i = 1; i < ring.length; i++) { beam('concrete', ring[i - 1], ring[i], .24, 0, .5, '#aeb0ac'); beam('concrete', ring[i - 1], ring[i], .3, .5, .55, '#9da09c'); } fence('oval', ring);
  for (const [p, s] of [[ring[0], 1], [ring[ring.length - 1], -1]]) { cbox('metal', ...p, 0, .16, .16, 2.75, '#7c241d'); const o = [Math.cos(ang), Math.sin(ang)], t = [-o[1] * s, o[0] * s], q = k => [p[0] + o[0] * 1.95 * k - t[0] * .25 * k, p[1] + o[1] * 1.95 * k - t[1] * .25 * k]; for (const z of [.2, 1.2, 2.2]) rod('metal', [...q(0), z], [...q(1), z], .05, '#7c241d'); for (const i of range(11)) rod('metal', [...q(i / 10), .15], [...q(i / 10), 2.3], i % 10 ? .022 : .05, i % 10 ? '#4b2623' : '#7c241d'); }
  // a gravel track inside the grille
  prism('soil', arc(...G, R + 1.5, R + 1.5, 0, 357, 119), .04, .075, '#cbb894', { sides: false, holes: [arc(...G, R - .9, R - .9, 0, 357, 119)] });
  // ---- practice nets, a hand roller, a scoreboard
  for (const i of range(4)) { const x = -230.4 + i * 3.4; for (const k of range(5)) rod('metal', [x, -137 + k * 4.6, 0], [x, -137 + k * 4.6, 3.1], .055, '#dfe3e4'); rod('metal', [x, -137, 3.1], [x, -118.6, 3.1], .04, '#dfe3e4'); face('net', [[x, -137, 0], [x, -118.6, 0], [x, -118.6, 3.1], [x, -137, 3.1]], '#2f6f4a'); if (i < 3) { face('net', [[x, -137, 0], [x + 3.4, -137, 0], [x + 3.4, -137, 3.1], [x, -137, 3.1]], '#2f6f4a'); rod('metal', [x, -137, 3.1], [x + 3.4, -137, 3.1], .04, '#dfe3e4'); box('soil', x + .5, x + 2.9, -136.4, -119, .05, .1, '#d8c79c'); for (const o of [-.11, 0, .11]) cyl('paint', x + 1.7 + o, -135.4, .1, .8, .018, '#f2e3b8', 6); } }
  place(-150.4, -47, .3, () => { relief('metal', 'e', -.5, arc(0, .46, .42, .42, 0, 345, 23), 1, '#6d7376', { back: true }); for (const s of [-.56, .56]) rod('metal', [s, 0, .46], [s * .5, -1.5, .95], .04, '#a03a2c'); rod('metal', [-.32, -1.5, .95], [.32, -1.5, .95], .045, '#a03a2c'); });
  const sb = [-146 - 60, -63 + 47]; for (const s of [-2.4, 2.4]) rod('metal', [sb[0] + s * .7, sb[1] + s * .7, 0], [sb[0] + s * .7, sb[1] + s * .7, 4.6], .12, '#8b9196'); beam('paint', [sb[0] - 2.1, sb[1] - 2.1], [sb[0] + 2.1, sb[1] + 2.1], .14, 1.8, 4.7, '#1d2a22'); for (const r of range(4)) for (const k of range(5)) { const u = -1.6 + k * .8, q = [sb[0] + u * .72 + .06, sb[1] + u * .72 - .06], z = 2.2 + r * .62; if ((r * 5 + k) % 4) face('paint', [[q[0] - .13, q[1] - .13, z], [q[0] + .13, q[1] + .13, z], [q[0] + .13, q[1] + .13, z + .34], [q[0] - .13, q[1] - .13, z + .34]], '#f3f1ea', [1, -1, 0]); }
}
