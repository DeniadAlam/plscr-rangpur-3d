// Who is where: the assembly on the campus, and the people around it. Nobody from outside ever comes onto the campus.
import * as T from 'three';
import { bend, cbox, rnd, reseed, take } from './geo.js';
import { COLLEGE, STADIUM_ROAD } from './roads.js';
import { parkLines } from './beel.js';
import { body, hide, slowly } from './folk.js';
import { COURTS, collegeRoad } from './west.js';
import { girlsLines, girlsSpots } from './girls.js';

const range = n => Array.from({ length: n }, (_, i) => i), PI = Math.PI, Z = new T.Vector3(0, 0, 1), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), K = new T.Vector3();
const BLUE = { wear: 'sweater', top: '#3767b2', rib: '#234a8e', low: '#1f2638', shoe: '#e9e9e6' }, WHITE = { wear: 'uniform', woman: 1, look: 1, top: '#eeeeeb', fold: '#c9cdd6', low: '#e6e7ea', shoe: '#ececea', hair: 'long', plaits: '#b8323c' };

// fine bodies take a moment to make, so they are made while the page is already in use; a coarser one stands in until then
const later = []; let working = false; const rest = () => new Promise(r => setTimeout(r, 24));
async function finer(ask) { later.push(ask); if (working) return; working = true; await new Promise(r => setTimeout(r, 1200)); while (later.length) { later.sort((a, b) => b.level - a.level || a.rank - b.rank); const { o, level, done } = later.shift(); done(await slowly(o, level, rest)); await rest(); } working = false; }

// from the air a person is only a few pixels: blocks are enough
function block(o) {
  const b = 'body', g = o.woman && o.wear !== 'suit', low = o.wear === 'lungi' ? o.low : o.low || o.top, skin = '#a87a58', top = o.scarf || o.hairColor || '#110e0c';
  for (const s of [-1, 1]) { cbox(b, s * .085, 0, .04, .12, .14, .8, low, 'tb'); cbox(b, s * .085, .04, 0, .1, .24, .08, o.shoe, 'b'); cbox(b, s * .215, 0, .78, .08, .1, .58, o.top, 'b'); }
  cbox(b, 0, 0, g ? .46 : .8, g ? .33 : .33, .21, g ? .92 : .57, o.top, 'b'); cbox(b, 0, .02, 1.36, .12, .13, .28, skin, 'tb'); cbox(b, 0, -.025, 1.47, .155, .17, .235, top, 'b');
  const q = take(b), n = q.attributes.position.count; q.setAttribute('tag', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); q.setAttribute('fuv', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); q.setAttribute('who', new T.Float32BufferAttribute(new Float32Array(n), 1)); return q;
}
const thinner = g => { const c = g.clone(), p = c.attributes.position, n = c.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) - n.getX(i) * .014, p.getY(i) - n.getY(i) * .014, p.getZ(i) - n.getZ(i) * .014); return c; };

export function people(scene, phone) {
  reseed(99); const mat = hide({ more: { alphaHash: true } }), spot = (x, y, z, r = 0, k = 1) => ({ x, y, z, r, k }), G = new T.Group(); scene.add(G);
  const rows = xs => xs.flatMap(x => range(26).map(i => spot(x + .13 * Math.sin(i * 131 * PI / 180) + (rnd() - .5) * .06, -11.6 + 1.2 * (i - 12.5) + .08 * Math.sin(i * 77 * PI / 180), .14, (rnd() - .5) * .2, .9 + rnd() * .15)));
  const sets = [], all = new T.Sphere(new T.Vector3(1, -8, 1), 38);
  const put = (o, list) => {
    const n = list.length, spots = list.map(s => ({ x: s.x, y: s.y, m: M.compose(P.set(s.x, s.y, s.z), Q.setFromAxisAngle(Z, s.r), K.set(s.k * (.96 + rnd() * .1), s.k * (.96 + rnd() * .1), s.k)).toArray() })), mesh = g => { const m = new T.InstancedMesh(g, mat, n); m.boundingSphere = all; m.receiveShadow = true; G.add(m); return m; };
    const low = body(o, 2), forms = [low, low, low, block(o)].map(mesh), S = { spots, forms, have: [2, 2] };
    // shadows come from a plain, slightly slimmer copy of everyone, also of those behind you
    S.cast = [thinner(low), forms[3].geometry].map(g => { const m = mesh(g); m.receiveShadow = false; m.castShadow = true; m.n = 0; m.count = 0; m.onBeforeShadow = () => { m.count = m.n; }; m.onAfterShadow = () => { m.count = 0; }; return m; }); sets.push(S);
    for (const level of phone ? [1] : [1, 0]) finer({ o, level, rank: sets.length, done: g => { forms[level].geometry = g; if (level) { if (S.have[0] === 2) forms[0].geometry = g; } S.have[level] = level; last.set(1e9, 0, 0); } });
  };
  // the nearest ones get faces and folds, the others simpler bodies; those outside the picture are left out
  const last = new T.Vector3(1e9, 0, 0), castAt = last.clone(); let lastAz = 9, lastPit = 9; const sort = (eye, az, pit, wide) => {
    if (last.distanceToSquared(eye) < .5 && Math.abs(az - lastAz) + Math.abs(pit - lastPit) < .07) return false; const moved = castAt.distanceToSquared(eye) > 25; if (moved) castAt.copy(eye); last.copy(eye); lastAz = az; lastPit = pit; const fx = -Math.sin(az), fy = Math.cos(az), cut = Math.cos(Math.min(3.1, wide + .28)), steep = Math.abs(pit) > .7;
    for (const { spots, forms, cast } of sets) {
      const n = [0, 0, 0, 0], c = [0, 0]; for (const s of spots) { const dx = s.x - eye.x, dy = s.y - eye.y, d = Math.hypot(dx, dy, eye.z - 1), far = d < 34 ? 0 : 1; if (moved) { cast[far].instanceMatrix.array.set(s.m, c[far]++ * 16); } if (!steep && d > 2.5 && (dx * fx + dy * fy) < cut * Math.hypot(dx, dy)) continue; const f = d < 4.8 ? 0 : d < 13 ? 1 : d < 48 ? 2 : 3; forms[f].instanceMatrix.array.set(s.m, n[f]++ * 16); }
      forms.forEach((m, f) => { m.count = n[f]; m.visible = n[f] > 0; if (n[f]) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n[f] * 16); m.instanceMatrix.needsUpdate = true; } }); if (moved) cast.forEach((m, f) => { m.n = c[f]; m.instanceMatrix.needsUpdate = true; });
    } return moved;
  };
  const boys = rows(range(21).map(i => -12.6 + 1.8 * i)), girls = rows(range(4).map(i => -20.2 + 5.6 * i / 3)).map(p => ({ ...p, k: p.k * .955 })), pick = (l, f) => l.filter(f), hair = boys.map(() => rnd());
  put({ ...BLUE, hair: 'short' }, pick(boys, (_, i) => hair[i] < .42)); put({ ...BLUE, hair: 'side' }, pick(boys, (_, i) => hair[i] >= .42 && hair[i] < .74)); put({ ...BLUE, hair: 'crop' }, pick(boys, (_, i) => hair[i] >= .74));
  const covered = girls.map(() => rnd() < .55); put({ ...WHITE, scarf: '#f0f0ed' }, pick(girls, (_, i) => covered[i])); put(WHITE, pick(girls, (_, i) => !covered[i]));
  put({ wear: 'suit', top: '#23262e', low: '#1d2027', shoe: '#151518', look: 2, hair: 'grey', pose: 'easy' }, [spot(-23.4, -3, .54), ...[[-17, 7], [-18.4, 6.4], [6, 6.6], [7, 6.9], [16, 6.4], [25.6, -29.4], [25.4, 2], [-23.6, .8], [-23.6, -8.6], [25.2, -24]].map(p => spot(...p, .14, (rnd() - .5) * .3, .98 + rnd() * .05))]);
  // 1: everyone is there, 0: the ground is empty, in between they fade
  const here = k => { mat.opacity = k; G.visible = k > .01; for (const { cast } of sets) for (const m of cast) m.castShadow = k > .5; };
  return { group: G, here, sort };
}

// ---- people outside the campus: in the zoo, along the roads, on the Eidgah field, at the tennis courts and at the college
const KINDS = [
  { wear: 'shirt', top: '#d6dbdf', low: '#39404e', shoe: '#2a1d14', look: 2, hair: 'side', pose: 'easy' },
  { wear: 'shirt', top: '#4b6f8f', low: '#4c473d', shoe: '#2a1d14', look: 0, hair: 'short', pose: ['easy', 'phone'] },
  { wear: 'shirt', top: '#9c4a42', low: '#262a33', shoe: '#d9d6cd', look: 0, hair: 'crop', bag: '#30466b', pose: 'easy' },
  { wear: 'lungi', top: '#d8ceb6', low: '#3c6670', check: '#c3cdc9', shoe: '#5a3b26', look: 2, hair: 'crop', beard: '#8d8a86', pose: 'easy' },
  { wear: 'panjabi', top: '#e9e7de', low: '#e2e0d8', shoe: '#5a3b26', look: 2, hair: 'crop', cap: '#f0efe9', beard: '#2a2522', pose: 'easy' },
  { wear: 'kameez', woman: 1, look: 3, top: '#96465a', dot: '#c9a35a', low: '#dcc6a2', orna: '#cf9ca3', shoe: '#5a3b26', hair: 'long', bun: 1, pose: ['easy', 'held'] },
  { wear: 'kameez', woman: 1, look: 1, top: '#48766f', dot: '#2f5754', low: '#ddd6c4', shoe: '#3a2a20', scarf: '#cdbda6', pose: ['easy', 'held'] },
  { wear: 'borka', woman: 1, look: 3, top: '#25262d', scarf: '#2d2e37', shoe: '#1b1613', pose: 'easy' },
  { wear: 'shirt', top: '#5b7d5f', low: '#2f3746', shoe: '#e8e6df', look: 0, hair: 'side', sleeves: 'long', pose: 'easy' },
  { wear: 'kameez', woman: 1, look: 1, top: '#c9963e', dot: '#8f3f46', low: '#3f5f5a', orna: '#e0c58a', shoe: '#5a3b26', hair: 'long', plaits: '#7a2f45', sleeves: 'half', pose: 'easy' },
  { wear: 'shirt', top: '#f0f0ec', low: '#e9e9e4', shoe: '#efefec', look: 0, hair: 'short', pose: ['easy', 'ready'], racket: '#2b3a4a' },
  { wear: 'shirt', top: '#d9b23c', low: '#33405c', shoe: '#efefec', look: 0, hair: 'crop', pose: ['held', 'held'], bat: '#c9a676' },
  { wear: 'panjabi', top: '#7f94a8', low: '#e2e0d8', shoe: '#5a3b26', look: 0, hair: 'short', pose: 'easy' },
].flatMap((o, i) => [1, 2, 6, 8, 9].includes(i) ? [o, { ...o, kid: 1.24, bag: undefined }] : [o]);
KINDS.push(...[{ scarf: '#f3f3ef' }, { hair: 'long', plaits: '#f3f3ef' }].map(o => ({ wear: 'uniform', woman: 1, look: 1, top: '#1d6245', fold: '#eef0ec', low: '#efefeb', shoe: '#ececea', pose: 'easy', school: 1, ...o }))); // the green and white dress of the girls' school
const GROWN = KINDS.map((k, i) => [k, i]).filter(([k]) => !k.kid && !k.racket && !k.bat && !k.school).map(q => q[1]), SMALL = KINDS.map((k, i) => [k, i]).filter(([k]) => k.kid).map(q => q[1]), YOUNG = GROWN.filter(i => !KINDS[i].beard), PLAYER = KINDS.findIndex(k => k.racket), BATTER = KINDS.findIndex(k => k.bat), PRAYS = KINDS.findIndex(k => k.cap), PUPILS = KINDS.map((k, i) => k.school ? i : -1).filter(i => i >= 0);

export function visitors(scene, zooLines, phone) {
  reseed(808); const G = new T.Group(); scene.add(G); const mat = hide({ walk: true }), of = l => l[Math.floor(rnd() * l.length)];
  const beside = (x, y0, y1) => range(Math.ceil((y1 - y0) / 9) + 1).map(i => bend(x, Math.min(y1, y0 + i * 9)).slice(0, 2)), west = (o, y0, y1) => range(Math.ceil((y1 - y0) / 14) + 1).map(i => { const y = Math.min(y1, y0 + i * 14); return [collegeRoad(y) + o, y]; });
  // lines to walk on: width, points, how many, who, where
  const roads = [[1.6, beside(58.2, -12, 250), 6, GROWN, 'road'], [1.2, beside(68.7, -170, 250), 7, GROWN, 'road'], [1.4, west(4.6, -240, 74), 6, GROWN, 'road'], [1.4, west(-4.4, -130, 76), 6, GROWN, 'road'],
    [5, [[-233, 12], [-262, 14], [-300, 10], [-345, 14], [-366, 15]], 9, [...GROWN, PRAYS, PRAYS], 'west'], [3, [[-245, -10], [-290, -18], [-345, -16], [-362, 6], [-350, 40], [-300, 44], [-252, 36], [-243, 10]], 8, YOUNG, 'west'],
    [2.6, [[-242, -94], [-262, -92.5], [-296, -92], [-318, -88]], 4, YOUNG, 'west'], [1.6, [[-272.6, -90], [-272.4, -62], [-272, -38]], 2, YOUNG, 'west'],
    [4, [[-226.4, 88], [-228, 102], [-226, 120], [-220, 134]], 9, YOUNG, 'west'], [4.4, [[-248, 131.4], [-214, 132.4], [-172, 133.6]], 12, YOUNG, 'west'], [2, range(25).map(i => [-184 + 19.6 * Math.cos(i / 24 * 6.283), 114 + 15.4 * Math.sin(i / 24 * 6.283)]), 8, YOUNG, 'west']];
  roads.push([1.3, COLLEGE.part(34, COLLEGE.len - 14, 4.35, 12), 12, YOUNG, 'west'], [1.4, STADIUM_ROAD.part(0, 150, 1, 12), 6, YOUNG, 'west'], [2, COLLEGE.part(34, 170, -4.4, 12), 5, GROWN, 'road'], ...parkLines.filter(l => l[2]).map(([w, p, n]) => [w, p, n, [...GROWN, ...YOUNG], 'park']), ...girlsLines.map(([w, p, n]) => [w, p, n, PUPILS, 'girls']));
  const L = [...zooLines.map(([w, p], i) => [w, p, [7, 5, 6, 5, 8, 1, 3, 3][i] ?? 5, GROWN, 'zoo']), ...roads].map(([w, p, n, who, where]) => { const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { w, p, n, who, where, at, len: at[at.length - 1] }; });
  const all = [], add = o => all.push({ kind: of(GROWN), k: .95 + rnd() * .08, ph: rnd() * 6, ...o });
  for (const l of L) for (let j = 0; j < l.n; j++) { const v = (.75 + rnd() * .45) * (rnd() < .5 ? 1 : -1), s = rnd() * l.len, o = (rnd() - .5) * (l.w - .6), q = { l, v, where: l.where }; add({ ...q, s, o, kind: of(l.who) }); if (rnd() < .42) add({ ...q, s: s + .3, o: o + (o > 0 ? -.66 : .66), kind: of(l.who) }); if (l.where !== 'road' && l.where !== 'west' && l.where !== 'girls' && rnd() < .4) add({ ...q, s: s - .2, o: o + (o > 0 ? .5 : -.5), k: .6 + rnd() * .16, kind: of(SMALL) }); }
  const N = 0, W = PI / 2, S = PI, E = -PI / 2, stand = (where, list) => { for (const [x, y, a, k, kind] of list) add({ x, y, a: a + (rnd() - .5) * .3, k: k || 1, kind: kind ?? (k && k < .8 ? of(SMALL) : of(where === 'west' ? YOUNG : GROWN)), where }); };
  stand('zoo', [[125.8, -26, W, 1], [125.7, -25.2, W, .62], [125.9, -18, W, 1], [155, -62.4, S, 1], [156, -62.2, S + .2, .98], [160.6, -62.3, S, .6], [161.4, -62.1, S - .2, 1], [189, -62.2, S, 1], [195, -62.3, S + .2, 1], [195.9, -62.1, S, .66], [148, -1.4, S, 1], [155, -1.3, S, .98], [155.8, -1.5, S, .6], [178, -4.2, S, 1], [185, -4, S, 1], [140.6, -43.6, N, 1], [146, -43.4, N + .3, .6], [147, -43.4, N + .2, 1], [159, -47.2, N, 1], [164.6, -47.2, N, .64], [181, -45.2, N, 1], [130.4, -62.8, N, 1], [131.4, -62.6, N, .66], [96, 12, N, 1], [97, 11.6, N, .6], [84, 33, N, .62], [104, 41, N, 1], [105.4, 41.4, N, .66], [83.4, -47.4, E, 1], [83.4, -64.2, E, 1], [82.6, -64.8, E + .2, .98], [83.8, -70.3, E, 1], [82.9, -70.6, E, 1]]);
  stand('road', [[75.4, -41.7, W, 1, 1], [73.1, -41.2, E, 1], [73.2, -42.2, E, 1], [76.9, -69.4, W, 1], [70.6, -29.6, W, 1, 3], [68.6, -29.4, E, 1], [57.9, -36.6, N, 1, 3], [79.4, -44.9, -1.2, 1]]);
  // a game of cricket between the two sets of stumps on the Eidgah field, and talk in the shade
  stand('west', [[-309, 21.2, E, 1, BATTER], [-311.4, 21, E, 1, 1], [-287.6, 21.6, W, 1, BATTER], [-285, 24.6, W, 1, 2], [-300, 33, S, 1], [-296, 6, N, 1], [-322, 30, E + .4, 1], [-275, 12, W - .3, .74], [-278, 34, W + .4, .7], [-353, 24, W, .97, PRAYS], [-354.4, 20.4, W, 1, PRAYS], [-251, -17.6, W, 1], [-252, -18.6, .4, 1], [-250.4, -19, 1.2, 1], [-246, 40, 2.2, 1], [-247, 41, -1, 1],
    [-186, 131, S, 1], [-187, 130, -1, 1], [-185, 130, 1, 1], [-205, 133.6, -2, 1], [-206, 132.6, .6, 1], [-162, 114.6, -.6, 1], [-163, 115.4, -.8, 1], [-177, 112, 1.4, 1], [-178.4, 112.6, -1.4, 1], [-178, 111, .2, 1], [-229.6, 92, -1.2, 1], [-228.4, 92.6, 1.8, 1], [-117, 164, 2.4, 1], [-116, 163, .8, 1], [-309.4, -83.4, .2, 1], [-311, -83, -.3, 1]]);
  COURTS.forEach(([x, y, r], i) => { for (const [u, v, a] of i ? [[2.4, -11.6, N], [-1.6, 11.9, S]] : [[3, -11.2, N], [-3, -4.6, N], [-2.6, 11.4, S], [2.8, 4.4, S]]) add({ x: x + u * Math.cos(r) - v * Math.sin(r), y: y + u * Math.sin(r) + v * Math.cos(r), a: a + r, k: 1, kind: PLAYER, where: 'court' }); });
  for (const [i, [x, y, a]] of girlsSpots.entries()) add({ x, y, a, k: .9 + (i % 5) * .02, kind: PUPILS[i % 3 ? 0 : 1], where: 'girls' });
  const sets = KINDS.map((o, i) => { const list = all.filter(p => p.kind === i), n = Math.max(1, list.length), low = body(o, 2), forms = [0, 1, 2].map(() => { const g = low.clone(), m = new T.InstancedMesh(g, mat, n); g.setAttribute('gait', new T.InstancedBufferAttribute(new Float32Array(n * 2), 2)); m.frustumCulled = false; m.receiveShadow = true; G.add(m); return m; });
    const have = [2, 2], put = (f, g) => { const c = g.clone(); c.setAttribute('gait', forms[f].geometry.attributes.gait); forms[f].geometry = c; }; if (list.length) for (const level of phone ? [1] : [1, 0]) finer({ o, level, rank: 20 + i, done: g => { put(level, g); if (level && have[0] === 2) put(0, g); have[level] = level; } }); return { list, forms }; });
  let day = 1, wet = 0;
  return { group: G, time: k => { day = k; }, rain: k => { wet = k; }, tick: (t, dt, eye, shade) => {
    mat.userData.U.wt.value = t; for (const { list, forms } of sets) { const n = [0, 0, 0]; for (const p of list) {
      if (day < .5 && (p.where === 'zoo' || p.where === 'girls' || p.where !== 'court' && p.ph > 2)) continue; if (wet > .4 && p.where !== 'zoo' && (p.where === 'court' || p.ph > 2.4)) continue; let { x, y, a } = p;
      if (p.l) { const l = p.l; p.s += p.v * dt; if (p.s > l.len) { p.s = l.len; p.v = -Math.abs(p.v); p.o = -p.o; } if (p.s < 0) { p.s = 0; p.v = Math.abs(p.v); p.o = -p.o; } let i = 1; while (i < l.at.length - 1 && l.at[i] < p.s) i++; const f = (p.s - l.at[i - 1]) / (l.at[i] - l.at[i - 1] || 1), b = l.p[i - 1], c = l.p[i], dx = c[0] - b[0], dy = c[1] - b[1], q = Math.hypot(dx, dy) || 1; x = b[0] + dx * f - dy / q * p.o; y = b[1] + dy * f + dx / q * p.o; const want = Math.atan2(dy * Math.sign(p.v), dx * Math.sign(p.v)) - PI / 2; let turn = want - (p.now ?? want); turn = Math.atan2(Math.sin(turn), Math.cos(turn)); a = p.now = (p.now ?? want) + turn * Math.min(1, dt * 5); }
      const d = Math.hypot(x - eye.x, y - eye.y, eye.z - 1); if (d > 260) continue; if (d < 140) shade.person(x, y, .055, p.k); const f = d < 5 ? 0 : d < 16 ? 1 : 2, m = forms[f], i = n[f]++; m.setMatrixAt(i, M.compose(P.set(x, y, .04), Q.setFromAxisAngle(Z, a), K.setScalar(p.k))); const g = m.geometry.attributes.gait; g.array[i * 2] = p.ph; g.array[i * 2 + 1] = p.l ? Math.abs(p.v) / p.k : 0;
    } forms.forEach((m, f) => { m.count = n[f]; m.visible = n[f] > 0; if (n[f]) m.instanceMatrix.needsUpdate = m.geometry.attributes.gait.needsUpdate = true; }); }
  } };
}

// someone seated, looking along +x: h is the height of the seat; ride puts the hands on the bars and the feet on the pedals
export const sitter = (o, h = .47, ride) => body({ wear: 'shirt', look: 2, hair: 'crop', shoe: '#3a2a20', ...o, sit: h, pose: ride ? 'bars' : 'lap' }, 1).rotateZ(-PI / 2);
