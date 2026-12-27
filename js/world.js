// Everything that is not a building: sky and daylight, ground, trees, people, vehicles and lamps.
import * as T from 'three';
import { box, cbox, beam, cyl, lathe, face, prism, arc, rounded, take, rnd, reseed, rgb, bend } from './geo.js';
import { rod } from './campus.js';
import { WIND, leafy, stand } from './trees.js';
import { COURTS, collegeRoad } from './west.js';
import { COLLEGE, STADIUM_ROAD } from './roads.js';
import { leaves, flag, glow, halo as aura, cloudNoise, EIDGAH } from './surfaces.js';

const range = n => Array.from({ length: n }, (_, i) => i), PI = Math.PI;
const bearing = (az, el) => { const a = az * PI / 180, e = el * PI / 180; return new T.Vector3(Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)); };

// ---- times of day ------------------------------------------------------------------
const C = h => new T.Color(h);
// day: how bright the open sky is; shafts: light streaming past roofs; cut and bloom: the glow of lamps
export const TIMES = {
  morning: { sun: [128, 34], light: C('#ffe6c4'), power: 3.7, sky: C('#cfdff2'), soil: C('#8d8466'), fill: .92, top: C('#4688cd'), low: C('#dbe7ee'), glow: C('#ffe0b0'), fog: .00095, cloud: .42, cloudy: C('#ffffff'), lamps: 0, stars: 0, env: .62, exposure: .93, day: 1, shafts: .24, cut: 1.5, bloom: .3 },
  noon: { sun: [168, 60], light: C('#fff5e6'), power: 4.1, sky: C('#cfe2f8'), soil: C('#8f8a68'), fill: .95, top: C('#2c72c0'), low: C('#c9def0'), glow: C('#fff6e0'), fog: .0007, cloud: .5, cloudy: C('#ffffff'), lamps: 0, stars: 0, env: .68, exposure: .86, day: 1, shafts: 0, cut: 1.7, bloom: .22 },
  afternoon: { sun: [238, 29], light: C('#ffd3a0'), power: 3.9, sky: C('#cddcf0'), soil: C('#94855f'), fill: .84, top: C('#3a7bc2'), low: C('#e8e4d4'), glow: C('#ffd698'), fog: .001, cloud: .46, cloudy: C('#fff6e8'), lamps: 0, stars: 0, env: .6, exposure: .93, day: .95, shafts: .26, cut: 1.5, bloom: .34 },
  sunset: { sun: [258, 7], light: C('#ffa060'), power: 3.3, sky: C('#aeb0d6'), soil: C('#8a7362'), fill: 1.1, top: C('#37508f'), low: C('#eeb088'), glow: C('#ff9448'), fog: .0012, cloud: .46, cloudy: C('#f7b797'), lamps: .8, stars: .1, env: .75, exposure: 1.06, day: .5, shafts: .42, cut: 1.1, bloom: .6 },
  night: { sun: [148, 42], light: C('#9db8ea'), power: 1.2, sky: C('#465c92'), soil: C('#2a3040'), fill: 1.6, top: C('#070d20'), low: C('#1c2947'), glow: C('#4c639a'), fog: .0012, cloud: .3, cloudy: C('#33415f'), lamps: 1, stars: 1, env: .5, exposure: 1.18, day: .055, shafts: .05, cut: .75, bloom: .85 },
};

export function makeSky(scene, renderer, quality) {
  const U = { top: { value: C('#fff') }, low: { value: C('#fff') }, glowC: { value: C('#fff') }, cloudC: { value: C('#fff') }, sun: { value: new T.Vector3() }, t: { value: 0 }, cover: { value: .5 }, stars: { value: 0 }, moon: { value: 0 }, tex: { value: cloudNoise() }, disc: { value: 1 } };
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position.z = gl_Position.w * .99999; }',
    fragmentShader: `varying vec3 d; uniform vec3 top, low, glowC, cloudC, sun; uniform float t, cover, stars, moon, disc; uniform sampler2D tex;
      float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){
        vec3 v = normalize(d); float h = max(v.z, 0.), s = max(dot(v, sun), 0.);
        vec3 c = mix(low, top, 1. - exp(-h * 4.6)); c = mix(c, glowC, pow(s, 7.) * .42 * disc * (1. - .75 * moon) * exp(-h * 1.6));
        c += glowC * (pow(s, 60.) * .28 + pow(s, 420.) * .5) * (1. - .55 * moon) * disc;
        c += disc * mix(vec3(9., 7.6, 5.4), vec3(1.5, 1.55, 1.6), moon) * smoothstep(mix(.99962, .99978, moon), mix(.99985, .99984, moon), s);
        if (stars > .01) { vec3 g = v * 95., q = floor(g); float k = hash(q); if (k > .955) { vec3 o = vec3(hash(q + 7.), hash(q + 19.), hash(q + 31.)) * .5 + .25; float b = fract(k * 731.); c += mix(vec3(1., .86, .7), vec3(.78, .88, 1.), fract(k * 97.)) * smoothstep(.09 + .05 * b, .0, length(fract(g) - o)) * (.35 + 2.6 * b * b * b) * stars * smoothstep(.0, .25, h) * (.75 + .25 * sin(t * 2.4 + k * 900.)); } }
        if (v.z > .015) {
          vec2 p = v.xy / (v.z + .09); vec4 a = texture2D(tex, p * .055 + t * .0006), b = texture2D(tex, p * .17 - t * .0011);
          float n = (a.r * .68 + b.g * .32 - .5) * 2.1 + .5, k = smoothstep(1. - cover, 1.16 - cover, n) * smoothstep(.015, .16, v.z);
          float n2 = texture2D(tex, (p + sun.xy * .4) * .055 + t * .0006).r; float lit = clamp(.95 + (a.r - n2) * 2.4, .62, 1.12);
          c = mix(c, cloudC * lit + glowC * pow(s, 5.) * .25, k * mix(.97, .86, disc));
        }
        // when the sun is low the other half of the sky turns cool
        float side = .5 + .5 * dot(normalize(v.xy + 1e-4), normalize(sun.xy + 1e-4)); c *= mix(vec3(1.), vec3(.66, .76, 1.12), (1. - smoothstep(.1, .85, side)) * (1. - smoothstep(.12, .42, sun.z)) * (1. - moon) * disc);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(10, 48, 32), mat); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  
  const sun = new T.DirectionalLight('#fff', 3), fill = new T.HemisphereLight('#fff', '#888', 1); fill.position.set(0, 0, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(quality.shadow, quality.shadow); sun.shadow.bias = -.0003;
  sun.target.position.set(3, -4, 4); scene.add(sun, sun.target, fill);
  // the sky again, small, for reflections
  const pm = new T.PMREMGenerator(renderer), mini = new T.Scene(), copy = new T.Mesh(dome.geometry, mat.clone()); copy.material.uniforms = U; copy.material.toneMapped = false; copy.frustumCulled = false;
  const land = new T.Mesh(new T.CircleGeometry(9, 32), new T.MeshBasicMaterial({ color: '#66704f', toneMapped: false })); land.position.z = -.4; mini.add(copy, land); let env = null;
  const cur = structuredCloneTime(TIMES.noon), weather = { mist: 0, rain: 0 }, look = { low: C('#fff'), glow: C('#fff'), light: C('#fff'), sun: new T.Vector3() }, tmp = C('#fff'), place = { x: 3, y: -4, half: 90 };
  const to = (c, r, g, b, k) => c.lerp(tmp.setRGB(r * cur.day, g * cur.day, b * cur.day), k);
  const apply = () => {
    const dir = bearing(...cur.sun), r = weather.rain, m = weather.mist;
    to(to(U.top.value.copy(cur.top), .3, .36, .43, r * .94), .7, .75, .8, m * .75); to(to(U.low.value.copy(cur.low), .5, .55, .59, r * .92), .74, .79, .82, m * .85); to(to(U.glowC.value.copy(cur.glow), .5, .55, .59, r * .95), .86, .86, .83, m * .6); to(U.cloudC.value.copy(cur.cloudy), .46, .51, .56, r * .95);
    U.sun.value.copy(dir); U.cover.value = cur.cloud + (1.12 - cur.cloud) * r; U.stars.value = cur.stars * (1 - r) * (1 - m); U.moon.value = cur.stars > .5 ? 1 : 0; U.disc.value = (1 - r) * (1 - m * .86);
    sun.color.copy(cur.light); sun.intensity = cur.power * (1 - .86 * r) * (1 - .62 * m); fill.color.copy(cur.sky); fill.groundColor.copy(cur.soil); fill.intensity = cur.fill * (1 + .5 * r + .55 * m);
    scene.environmentIntensity = cur.env * (1 + .12 * r); land.material.color.copy(cur.soil).multiplyScalar(.7);
    look.low.copy(U.low.value); look.glow.copy(U.glowC.value); look.light.copy(cur.light); look.sun.copy(dir); look.fog = cur.fog * (1 + 1.9 * r); look.mist = m + r * .1; look.rain = r; look.shafts = cur.shafts * (1 - r) * (1 + m); look.bloom = cur.bloom + m * .15; look.night = cur.stars; look.cut = cur.cut; look.exposure = cur.exposure * (1 + .12 * r);
    follow(place.x, place.y, place.half, true);
  };
  // the shadow picture follows the place you look at: small and sharp when near, wide from the air
  const right = new T.Vector3(), above = new T.Vector3(), follow = (x, y, want, force) => {
    let half = 28; while (half < want && half < 330) half *= 1.8; if (!force && half === place.half && Math.hypot(x - place.x, y - place.y) < half * .3) return;
    Object.assign(place, { x, y, half }); const dir = look.sun, t = sun.target.position.set(x, y, 4), px = 2 * half / quality.shadow, k = sun.shadow.camera; right.set(0, 0, 1).cross(dir).normalize(); above.copy(dir).cross(right);
    const a = t.dot(right), b = t.dot(above); t.addScaledVector(right, Math.round(a / px) * px - a).addScaledVector(above, Math.round(b / px) * px - b);
    sun.position.copy(t).addScaledVector(dir, 240 + half); k.left = k.bottom = -half; k.right = k.top = half; k.near = 10; k.far = 400 + half * 2.4; k.updateProjectionMatrix(); sun.shadow.normalBias = .015 + px * .55; sun.shadow.needsUpdate = true;
  };
  const reflect = () => { const old = env; env = pm.fromScene(mini, 0, .1, 100); scene.environment = env.texture; old?.dispose(); };
  return { U, cur, sun, apply, reflect, dome, follow, weather, look };
}
function structuredCloneTime(t) { const o = {}; for (const k in t) o[k] = t[k].isColor ? t[k].clone() : Array.isArray(t[k]) ? [...t[k]] : t[k]; return o; }
export function blendTime(cur, a, b, k) { for (const i in b) { if (b[i].isColor) cur[i].copy(a[i]).lerp(b[i], k); else if (Array.isArray(b[i])) cur[i] = b[i].map((v, j) => a[i][j] + (v - a[i][j]) * k); else cur[i] = a[i] + (b[i] - a[i]) * k; } }
export const copyTime = structuredCloneTime;

// ---- ground and roads --------------------------------------------------------------
export function land() {
  const g = '#ffffff', slabAt = (m, x0, x1, y0, y1, z, c = g) => face(m, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, [0, 0, 1]);
  const N = 12, S = 1500; for (const i of range(N)) for (const j of range(N)) slabAt('meadow', -S + i * 2 * S / N, -S + (i + 1) * 2 * S / N, -S + j * 2 * S / N, -S + (j + 1) * 2 * S / N, -.08);
  
  for (const [a, b] of [[-700, -190], [-190, 60], [60, 104]]) { slabAt('concrete', 56.6, 70.4, a, b, -.03, '#cfc4b2'); slabAt('asphalt', 59, 68, a, b, .0); }
  for (let y = -330; y < 330; y += 9) { const a = bend(63.5, y), b = bend(63.5, y + 4); beam('paint', a, b, .16, .004, .012, '#eceae2'); } for (const x of [59.4, 67.6]) for (let y = -330; y < 330; y += y < 94 ? 106 : 11) { const e = y < 94 ? Math.min(y + 106, 94) : y + 11; beam('paint', bend(x, y), bend(x, e), .1, .004, .012, '#e4e2d9'); if (e === 94) y = 94 - 11; }
}

// ---- trees -------------------------------------------------------------------------
// a crown is a cloud of leafy cards whose shading follows the crown's round shape
function crown(cards, clumps, size, tint, o = {}) {
  const p = [], n = [], u = [], c = [], ix = [], [r, g, b] = rgb(tint);
  for (let i = 0; i < cards; i++) {
    const k = clumps[i % clumps.length], a = rnd() * 2 * PI, z = 1 - 2 * Math.pow(rnd(), .85) * (o.half ? .62 : .92), q = Math.sqrt(1 - z * z), f = .72 + .28 * rnd(), d = [q * Math.cos(a), q * Math.sin(a), z];
    const at = [k[0] + d[0] * k[3] * f, k[1] + d[1] * k[3] * f, k[2] + d[2] * k[4] * f], m = o.mid || [0, 0, clumps[0][2]];
    let w = new T.Vector3(d[0] + (rnd() - .5) * .9, d[1] + (rnd() - .5) * .9, d[2] * .6 + (rnd() - .5) * .9).normalize(); const t = new T.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).cross(w).normalize(), s = w.clone().cross(t), h = size * (.8 + rnd() * .45) / 2;
    const nn = new T.Vector3(at[0] - m[0], at[1] - m[1], (at[2] - m[2]) * 1.15 + .6).normalize().lerp(new T.Vector3(...d), .45).normalize(), dark = .5 + .32 * (z * .5 + .5) + .3 * Math.max(0, Math.min(1, (at[2] - m[2]) / (k[4] * 1.6) * .5 + .5)), j = .9 + rnd() * .2, v = p.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(at[0] + (t.x * x + s.x * y) * h, at[1] + (t.y * x + s.y * y) * h, at[2] + (t.z * x + s.z * y) * h); n.push(nn.x, nn.y, nn.z); u.push(x * .5 + .5, y * .5 + .5); c.push(r * dark * j, g * dark * j, b * dark * j); }
    ix.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G.setIndex(ix); return G;
}
export { WIND };
function plant(scene, geo, mat, spots, shadow = true) {
  const m = new T.InstancedMesh(geo, mat, spots.length), M = new T.Matrix4(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), col = new T.Color();
  spots.forEach((s, i) => { const k = s[3] ?? 1; M.compose(new T.Vector3(s[0], s[1], s[2] || 0), Q.setFromAxisAngle(Z, s[4] ?? rnd() * 6.28), new T.Vector3(k, k, k * (.92 + rnd() * .16))); m.setMatrixAt(i, M); const v = .82 + rnd() * .32; m.setColorAt(i, col.setRGB(v * (.92 + rnd() * .2), v, v * (.85 + rnd() * .2))); });
  m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m;
}
const scatter = (n, x, y, w, h, lo, hi) => range(n).map(() => [x + (rnd() - .5) * w, y + (rnd() - .5) * h, 0, lo + rnd() * (hi - lo)]);

// every tree of the page: the campus, the zoo, the places in the west and the town between them
export function forest(scene, N, K, G, W, chart, ground) {
  reseed(4242); const L = { mango: [...K.big, ...G.big, ...W.mango], slim: [...K.thin, ...G.slim, ...W.slim], rain: [...W.rain], flame: [...G.flame], debdaru: [...G.firs, ...W.debdaru], thuja: K.row, palm: [...K.palms, ...G.palms, ...W.palm] };
  for (const k in L) L[k] = L[k].filter(p => Math.hypot(p[0] + 230, p[1] + 100) > 10); // the sign of the Cricket Garden stays free
  chart.spot(-230, -100, 10);
  for (const l of Object.values(L)) for (const s of l) chart.spot(s[0], s[1], 2.4);
  const patch = (x, y) => Math.sin(x * .011 + 1.3) + Math.sin(y * .013 - .6) + Math.sin((x + y) * .007) + Math.sin((x - y * 1.3) * .021) * .6;
  let n = 0; for (let i = 0; i < 90000 && n < (K.phone ? 5000 : 9500); i++) { const a = rnd() * 6.283, r = Math.pow(rnd(), .7) * 1180, x = r * Math.cos(a) - 40, y = r * Math.sin(a) + 40; if (chart.busy(x, y) || patch(x, y) + rnd() * 2.6 < (r > 900 ? .9 : .1)) continue; const q = rnd(), k = q < .5 ? 'mango' : q < .72 ? 'slim' : q < .89 ? 'rain' : 'palm', s = (k === 'rain' ? .5 + rnd() * .3 : .62 + rnd() * .55) * (r > 700 ? 1.2 : 1); chart.spot(x, y, k === 'rain' ? 4.5 : 1.8 + rnd() * 2); L[k].push([x, y, s, 0, [.86 + rnd() * .24, .9 + rnd() * .14, .78 + rnd() * .22]]); n++; }
  const all = Object.entries(L).map(([k, l]) => stand(scene, N[k].parts, N[k].snap, l, { thuja: 46, palm: 80, rain: 78 }[k] || 62, k === 'mango' ? 110 : 60));
  plant(scene, K.bush, K.A, G.bushes); plant(scene, K.bloom, K.R, G.flowers.filter(f => !f[5])); const many = G.flowers.filter(f => f[5]), F = plant(scene, K.bloom, K.B, many), tint = ['#e8402a', '#f0562e', '#e4322a', '#f2b23a', '#e4577f'].map(C); for (let i = 0; i < F.count; i++) F.setColorAt(i, tint[i % 5].clone().lerp(C('#a9c977'), .2));
  const trunk = { rain: .5, mango: .3, slim: .22, flame: .28, debdaru: .2, palm: .2, thuja: .3 }; for (const [k, l] of Object.entries(L)) for (const [x, y, s = 1] of l) ground.post(x, y, trunk[k] * s);
  return eye => { let any = false; for (const f of all) any = f(eye) || any; return any; };
}
export const inZoo = (x, y) => x > 70 && x < 404 && y > -216 && y < 86;
const away = s => !inZoo(s[0], s[1]);
export function trees(scene, surf) {
  reseed(1234); const A = leafy(leaves(false)), B = leafy(leaves(true)), R = leafy(leaves(true, '#e8321a', 70));
  const big = [...range(10).map(i => [-65 + (rnd() - .5) * 2, -186 + i * 13.3, 0, 1 + rnd() * .25]), ...scatter(9, -52, 66, 40, 22, .8, 1), [-60, -8, 0, .95], [78, 38, 0, 1.1]].filter(away);
  const thin = [...range(6).map(i => [-61.5, -40 + i * 13.5, 0, .95]), [-58, -47, 0, .9], [-47, -47.5, 0, .8], [-37.5, -46.8, 0, .82], ...range(4).map(i => [54.6, 58 + i * 9, 0, .7 + rnd() * .15]), [44, -31, 0, .55], [-25.5, 40, 0, .75], [-28, 45, 0, .8]].filter(away);
  const row = range(32).map(i => [-23.2 + i * 59.2 / 31, -37.6, .94 + rnd() * .12]), palms = [[31.2, 30.5, .95], [-19.4, 14.4, .9], [-60, 34, 1.05], [-63, 44, .95], [-34, 52, 1.1], [-46, 56, 1], [-66, 56, 1.15]];
  // shrubs and flowers
  const bush = crown(46, [[0, 0, .34, .42, .36]], .34, '#9cc46c', { mid: [0, 0, .1], half: true }), bloom = crown(46, [[0, 0, .32, .4, .36]], .36, '#ffffff', { mid: [0, 0, .1], half: true });
  const beds = [...range(13).map(i => [-15.6 + 1.28 * i, 16.2 + (rnd() - .5) * .3, .22, .8 + rnd() * .3]), ...range(16).map(i => [-15.8 + 1.24 * i, 31 + (rnd() - .5) * .3, .22, .85 + rnd() * .3])], edge = range(12).map(i => [-14 + 3.8 * i, 12.4, .1, .75 + rnd() * .2]), spots = [[13, 31], [17, 31], [22, 31], [35.4, -19.4], [38.4, -19.4], [2.2, 17], [-17.6, 17.4], [-17.6, 29.6]].map(p => [...p, .05, 1.15]);
  plant(scene, bush, A, [...beds.filter((_, i) => i % 3 === 0), ...edge.filter((_, i) => i % 2), ...scatter(26, 20, -47, 32, 12, .5, .8), ...scatter(18, -57, 0, 5, 70, 1.2, 2.2)]);
  const F = plant(scene, bloom, B, [...beds.filter((_, i) => i % 3), ...edge.filter((_, i) => i % 2 === 0), ...spots, ...scatter(16, 18, -47, 30, 12, .45, .7)]), tint = ['#e4577f', '#f2c14a', '#ffffff', '#e4572e', '#f7a8c4', '#d9346b'].map(C); for (let i = 0; i < F.count; i++) F.setColorAt(i, tint[i % 6].clone().lerp(C('#a9c977'), .35));
  const vine = crown(60, [[0, 0, 0, .28, .5]], .36, '#93bd5f', { mid: [.3, 0, 0] }); plant(scene, vine, A, range(12).map(i => [28.42, 13.3 + .6 * i, 3 + .25 * Math.sin(i * 1.7), .95]));
  const flat = l => l.map(([x, y, , k]) => [x, y, k]); return { A, B, R, bush, bloom, row, palms, big: flat(big), thin: flat(thin) };
}

// short grass that grows only round the place you are looking at, when you are near the ground
export function blades(scene, sky) {
  const n = 26000, S = 17, p = new Float32Array(n * 9), b = new Float32Array(n * 12), c = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) { const x = Math.random() * S, y = Math.random() * S, a = Math.random() * 6.3, h = .035 + Math.random() * .06, w = .0045 + Math.random() * .004, lx = (Math.random() - .5) * .05, ly = (Math.random() - .5) * .05, k = .7 + Math.random() * .6, dry = Math.random() < .16;
    p.set([-w * Math.cos(a), -w * Math.sin(a), 0, w * Math.cos(a), w * Math.sin(a), 0, lx, ly, h], i * 9); for (let j = 0; j < 3; j++) { b.set([x, y, j === 2 ? 1 : 0, k], (i * 3 + j) * 4); const l = (j === 2 ? 1.25 : .6) * k; c.set(dry ? [.36 * l, .33 * l, .1 * l] : [.13 * l, .3 * l, .045 * l], (i * 3 + j) * 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('base', new T.BufferAttribute(b, 4)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 9).map((_, i) => i % 3 === 2 ? 1 : 0), 3));
  // where grass grows: x -64…48, y -194…16
  const cv = document.createElement('canvas'), W = 1024, H = 1920, x0 = -64, y0 = -194, sx = W / 112, sy = H / 210; cv.width = W; cv.height = H; const x = cv.getContext('2d'), P = (q, f) => { x.fillStyle = f; x.beginPath(); for (const [a, b2] of q) x.lineTo((a - x0) * sx, H - (b2 - y0) * sy); x.fill(); }, blob = (cx, cy, a, b2) => range(40).map(i => { const t = i / 40 * 6.283, k = 1 + .13 * Math.sin(3 * t + cx) + .08 * Math.sin(5 * t + cy); return [cx + a * k * Math.cos(t), cy + b2 * k * Math.sin(t)]; });
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H); P([[-24.3, -33.9], [29.3, -33.9], [29.3, 8.2], ...arc(24.4, 8.2, 4.9, 4.9, 0, 90, 8), [-16.5, 13.1], [-16.5, 10.8], [-19.7, 10.8], [-19.7, 1.9], [-24.3, 1.9]], '#fff'); P(rounded(6.8, -47.6, 62.2, 18.4, [.5, 7, .5, .5]), '#fff'); P(rounded(-34, -50.1, 21.8, 13.4, .4), '#fff'); P(rounded(-9.5, -127, 106.8, 127.8, 3), '#fff');
  P([[-20.6, -57], [4.6, -57], [4.6, -43.8], [-20.6, -43.8]], '#000'); for (const q of [[17, -14, 4.5, 2.5], [-3, -4, 7, 2], [12, 3, 3, 1.5], [-6, -23.5, 7.7, 4.3]]) P(blob(...q), '#000'); P([[-25.6, -5.5], [-21.2, -5.5], [-21.2, -.5], [-25.6, -.5]], '#000');
  const mask = new T.CanvasTexture(cv); mask.generateMipmaps = false; mask.minFilter = T.LinearFilter;
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), U = { focus: { value: new T.Vector2() }, mask: { value: mask }, t: sky.U.t, grow: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 base; uniform vec2 focus; uniform sampler2D mask; uniform float t, grow;\nfloat h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\nfloat n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }\n' + EIDGAH)
      .replace('#include <begin_vertex>', `vec2 q = mod(base.xy - focus + ${(S / 2).toFixed(2)}, ${S}.) - ${(S / 2).toFixed(2)}; vec2 o = q + focus; vec2 uvm = (o - vec2(${x0}., ${y0}.)) / vec2(112., 210.); float ok = step(.5, texture2D(mask, uvm).r) * step(0., uvm.x) * step(uvm.x, 1.) * step(0., uvm.y) * step(uvm.y, 1.), lie = o.y < -62.9 ? .11 : .13, tall = 1.;
        if (o.x < -236. && o.x > -371.5 && o.y > -30.4 && o.y < 56.6) { float b; ok = step(.3 + .6 * fract(base.x * 7.3 + base.y * 3.1), eidGrass(o, b)); lie = .05; tall = .85; } else if (length(o - vec2(-146., -63.)) < 69.2) { ok = step(1.8, abs(o.x + 148.5) - 3.6 + max(0., abs(o.y + 63.) - 11.) * 9.); lie = .12; tall = .7; }
        float k = ok * grow * (1. - smoothstep(${(S * .3).toFixed(2)}, ${(S * .49).toFixed(2)}, length(q))); vec3 transformed = vec3(o, lie) + position * vec3(1., 1., k * tall) + vec3(base.z * k * .012 * sin(t * 1.7 + o.x * 1.3 + o.y), 0., 0.); if (k < .02) transformed.z = -5.;`);
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
{ float nr = length(vViewPosition); if (nr < 3.4 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > smoothstep(1., 3.4, nr)) discard; }`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh); return { mesh, U };
}

// ---- lamps, benches, cycles, cars, houses ---------------------------------------------
export function things(scene, surf) {
  const V = surf.vehicle, copies = (geo, mat, list) => { const m = new T.InstancedMesh(geo, mat, list.length), M = new T.Matrix4(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1); list.forEach(([x, y, z, r = 0, k = 1], i) => m.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(Z, r), new T.Vector3(k, k, k)))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m; };
  const lamps = [[-40, -57.45], [-22, -57.45], [8, -57.45], [24, -57.45], [38, -34.2], [31.4, -8], [30.6, 27.6], [5.4, 28.6], [-18.2, 12.4], [-28, -20.8], [52, -33], [-31.6, 1.8], [121, -48.6], [139, -63.4], [121, -63.4], [139.6, -48.4], [133.6, -26], [152, -51], [178, -48.6], [121, 9.4], [150, 11.4], [178, 8], [91, 10.4], [101, -51.6], [109, -60.4], [-218.6, 80.4], [-231.4, 78.2], [-223.4, 96], [-224, 111], [-221, 125], [-203, 129], [-184, 129], [-277.6, -84], [-267.6, -41], [-22.4, -315.4], [-26, -347], [-7.4, -367.6], [-28.2, -371.6], [-21.8, -397], ...Array.from({ length: 10 }, (_, i) => COLLEGE.at(30 + i * 28, 3.95).slice(0, 2)), ...Array.from({ length: 5 }, (_, i) => STADIUM_ROAD.at(16 + i * 27, -3.3).slice(0, 2))].map(p => [...p, .06]);
  cyl('t', 0, 0, 0, 5, .07, '#3c4044', 12, .05); cyl('t', 0, 0, 0, .4, .2, '#3c4044', 14, .12); cyl('t', 0, 0, 4.92, 5.02, .15, '#3c4044', 16); cyl('t', 0, 0, 5.5, 5.62, .3, '#3c4044', 18, .06); copies(take('t'), V, lamps);
  const bulb = new T.MeshStandardMaterial({ color: '#f4efe0', emissive: '#ffdf9e', emissiveIntensity: 0, roughness: .3 }), GL = new T.CylinderGeometry(.2, .15, .48, 18); GL.rotateX(PI / 2); copies(GL, bulb, lamps.map(p => [p[0], p[1], 5.32]));
  const road = [...range(20).map(i => [57.9, -290 + i * 14]), ...range(34).map(i => [57.9, 60 + i * 14])].filter(p => p[1] < -70 || (p[1] > 55 && (p[1] < 104 || p[1] > 124))).map(p => { const q = bend(...p); return [q[0], q[1], 0, q[2]]; }); for (let y = -96; y < 76; y += 19) road.push([collegeRoad(y) - 4.6, y, 0, 0]); cyl('t', 0, 0, 0, 7, .09, '#8b9094', 8, .06); rod('t', [0, 0, 6.95], [1.8, 0, 7.35], .08, '#8b9094'); cbox('t', 2, 0, 7.3, .6, .22, .09, '#50555a'); copies(take('t'), V, road);
  const gt = glow(), cool = new T.SpriteMaterial({ map: aura(), color: '#e6efff', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: true }), halo = new T.SpriteMaterial({ map: aura(), color: '#ffd28a', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: true }), pool = new T.MeshBasicMaterial({ map: gt, color: '#ffb65c', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), night = new T.Group(); scene.add(night);
  const light = (x, y, z, s, r, m = halo) => { const a = new T.Sprite(m); a.position.set(x, y, z); a.scale.setScalar(s); a.userData.soft = true; const q = new T.Mesh(new T.PlaneGeometry(r, r), pool); q.position.set(x, y, .175); q.userData.soft = true; night.add(a, q); };
  for (const p of lamps) light(p[0], p[1], 5.32, 3.2, 17); for (const p of road) light(p[0] + 2, p[1], 7.25, 3, 22); light(54.5, -23.6, 6.1, 2.4, 15); light(29, 16.6, 3, 1.6, 9); light(-26, -32, 5, .01, 12); for (const y of [-44, -66.6]) light(72.6, y, 5.6, 3.2, 19); light(69.4, -20.4, 1.9, 1.1, 7); for (const y of [-78, -82, -87]) light(70.4, y, 2.2, .9, 6);
  const masts = COURTS.flatMap(([x, y, r]) => [-8.9, 8.9].flatMap(u => [-9.5, 9.5].map(v => [x + u * Math.cos(r) - v * Math.sin(r), y + u * Math.sin(r) + v * Math.cos(r)]))); for (const [x, y] of masts) light(x, y, 11.45, 7, .01, cool);
  // real light after dark where people look most: the monument, the gate, the flags
  // (three lamps are enough: they go where the visitor is)
  const sites = [[-15.6, 25.8, 4.2, '#fff0dc', 42], [60.5, -23, 5, '#ffdca8', 150], [8.6, 24, 6.5, '#ffe3b8', 130], [74.6, -46.5, 5.4, '#ffe0b0', 105], [74.6, -64.5, 5.4, '#ffe0b0', 105], [69.4, -20.4, 2.3, '#ffcf8a', 15], [70.4, -82, 2.6, '#ffd59a', 60], [60.6, -52, 3.4, '#ffd59a', 90], [58, 26, 4.4, '#ffdca8', 90], [90, 33.5, 6.5, '#ffd9b0', 95], [130, -49, 6, '#ffe0b0', 120], [124, 8, 6, '#ffe0b0', 110], [165, 9, 6, '#ffe0b0', 110], [165, -50, 6, '#ffe0b0', 110], [104, -56, 6, '#ffe0b0', 90], [-26, -32, 4, '#ffe0b0', 90], ...COURTS.map(([x, y]) => [x, y, 10, '#eef4ff', 330]), [-18, -303.6, 5.6, '#ffe6c0', 62], [-25, -346, 5, '#ffe0b0', 90], [-8, -366, 5, '#ffe0b0', 100], [-22.6, -397, 5, '#ffe0b0', 90], [-224.6, 79.6, 6, '#ffe0b0', 100], [-224.6, 104, 6, '#ffe0b0', 100], [-203, 126.6, 6, '#ffe0b0', 110], [-277, -82, 6, '#ffe0b0', 90]], spots = [0, 1, 2].map(() => { const l = new T.PointLight('#fff', 0, 38, 1.7); scene.add(l); return l; });
  let lastEye = null; const shine = (n, eye, f, d) => { if (n < .01) { if (lastEye) { for (const l of spots) l.intensity = 0; lastEye = null; } return; } const x = eye.x + f.x * d, y = eye.y + f.y * d; if (!lastEye || Math.hypot(lastEye[0] - x, lastEye[1] - y) > 3) { lastEye = [x, y]; const near = [...sites].sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y)).slice(0, 3), free1 = spots.filter(l => !near.includes(l.userData.site)); for (const s of near) if (!spots.some(l => l.userData.site === s)) { const l = free1.pop(); l.userData.site = s; l.position.set(s[0], s[1], s[2]); l.color.set(s[3]); l.userData.on = 0; } } for (const l of spots) { l.userData.on = Math.min(1, l.userData.on + .06); l.intensity = n * l.userData.site[4] * l.userData.on; } };
  // benches
  for (const y of [-.16, 0, .16]) cbox('t', 0, y, .42, 1.7, .12, .04, '#a0683a'); for (const z of [.62, .78]) cbox('t', 0, .27, z, 1.7, .035, .11, '#a0683a'); for (const x of [-.7, .7]) { cbox('t', x, -.17, 0, .06, .06, .43, '#33373b'); cbox('t', x, .2, 0, .06, .06, .43, '#33373b'); rod('t', [x, .24, .4], [x, .3, .92], .05, '#33373b'); } copies(take('t'), V, [...[12, 20, 28].map(x => [x, -55.6, .14, PI]), ...[-14, -2, 8].map(y => [31.6, y, .06, -PI / 2])]);
  // cycles by the gate
  for (const x of [-.52, .52]) { for (const i of range(22)) { const a = i / 22 * 6.283, b = (i + 1) / 22 * 6.283; rod('t', [x + .33 * Math.cos(a), 0, .34 + .33 * Math.sin(a)], [x + .33 * Math.cos(b), 0, .34 + .33 * Math.sin(b)], .032, '#17181a'); } for (const i of range(9)) { const a = i / 9 * 6.283; rod('t', [x, 0, .34], [x + .32 * Math.cos(a), 0, .34 + .32 * Math.sin(a)], .006, '#c9cdd0'); } }
  for (const [a, b, t] of [[[-.52, 0, .34], [-.08, 0, .32], .025], [[-.08, 0, .32], [-.22, 0, .84], .032], [[-.22, 0, .8], [.36, 0, .82], .032], [[-.08, 0, .32], [.36, 0, .76], .034], [[-.52, 0, .34], [-.22, 0, .78], .022], [[.52, 0, .34], [.34, 0, .96], .032], [[.34, -.27, .98], [.34, .27, .98], .026]]) rod('t', a, b, t, '#24528f'); cbox('t', -.24, 0, .84, .25, .14, .05, '#1a1a1c'); cbox('t', -.55, 0, .7, .36, .14, .02, '#8a8f94'); copies(take('t'), V, range(7).map(i => [33, -22.6 - i * .85, .07, 1.36 + .05 * (i % 3)]));
  // cars, a bus and battery rickshaws that keep moving along the road
  const wheel = (x, y, r, w = .2) => { const n = 16, p = arc(x, r, r, r, 0, 337.5, 15); for (const i of range(n)) { const a = p[i], b = p[(i + 1) % n]; face('t', [[a[0], y - w / 2, a[1]], [b[0], y - w / 2, b[1]], [b[0], y + w / 2, b[1]], [a[0], y + w / 2, a[1]]], '#17181a', [a[0] - x, 0, a[1] - r]); } for (const s of [-1, 1]) { face('t', p.map(q => [q[0], y + s * w / 2, q[1]]), '#1d1e20', [0, s, 0]); face('t', arc(x, r, r * .56, r * .56, 0, 337.5, 15).map(q => [q[0], y + s * (w / 2 + .004), q[1]]), '#b9bec2', [0, s, 0]); } };
  // a side view given a width; w may narrow with height
  const solid = (pts, w, c) => {
    const W = typeof w === 'number' ? () => w / 2 : z => w(z) / 2, turn = T.ShapeUtils.isClockWise(pts.map(p => new T.Vector2(...p))) ? 1 : -1, n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; face('t', [[a[0], -W(a[1]), a[1]], [b[0], -W(b[1]), b[1]], [b[0], W(b[1]), b[1]], [a[0], W(a[1]), a[1]]], c, [b[1] - a[1], 0, a[0] - b[0]].map(v => -v * turn)); }
    for (const s of [-1, 1]) for (const t of T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(...p)), [])) face('t', t.map(i => [pts[i][0], s * W(pts[i][1]), pts[i][1]]), c, [0, s, 0]);
  };
  const arch = (x, y, r) => face('t', arc(x, r * .96, r * 1.2, r * 1.2, 0, 337.5, 15).map(q => [q[0], y, Math.max(.24, q[1])]), '#121315', [0, Math.sign(y), 0]);
  const rider = (x, y, z, shirt, arms = 0) => { // someone sitting inside, seen from the road
    const L = r => r.map(q => [q[0] + z, q[1], q[2], x + (q[3] || 0), y]); lathe('t', L([[0, .13, .17], [.1, .14, .19], [.34, .13, .2], [.45, .08, .15], [.5, .045, .05]]), shirt, 8); lathe('t', L([[.5, .04, .045], [.56, .075, .07], [.65, .09, .08], [.72, .085, .075]]), '#9a6a49', 8); lathe('t', L([[.66, .097, .088, -.012], [.74, .088, .08, -.01], [.8, .04, .04, -.005]]), '#15130f', 8);
    for (const s of [-1, 1]) { rod('t', [x + .02, y + s * .09, z + .06], [x + .36, y + s * .1, z + .08], .12, '#38404c'); rod('t', [x + .36, y + s * .1, z + .08], [x + .4, y + s * .1, z - .28], .1, '#38404c'); rod('t', [x, y + s * .2, z + .4], [x + (arms ? .34 : .22), y + s * (arms ? .2 : .1), z + (arms ? .26 : .12)], .07, shirt); }
  };
  const car = c => {
    solid([[-2.04, .3], [2.0, .3], [2.13, .42], [2.16, .6], [2.06, .76], [1.05, .93], [-1.75, 1], [-2.1, .93], [-2.17, .6]], z => z > .7 ? 1.74 - (z - .7) * .35 : z < .45 ? 1.66 : 1.74, c);
    const W = z => 1.6 - (z - .95) * .66; solid([[-1.78, .97], [1.12, .92], [.42, 1.4], [-1.18, 1.42]], W, '#1a242a'); solid([[-1.26, 1.4], [.46, 1.38], [.28, 1.475], [-.4, 1.51], [-1.08, 1.49]], z => W(z) + .03, c);
    for (const s of [-1, 1]) { const y = z => s * (W(z) / 2 + .004); for (const [x0, z0, x1, z1, t] of [[1.12, .93, .44, 1.39, .07], [-1.76, .98, -1.2, 1.41, .1], [-.32, .96, -.36, 1.41, .08], [-1.12, .97, -1.0, 1.41, .06]]) rod('t', [x0, y(z0), z0], [x1, y(z1), z1], t, c); for (const x of [-1.32, 1.34]) { arch(x, s * .872, .32); wheel(x, s * .79, .32); } cbox('t', .78, s * .93, .93, .12, .16, .11, c); for (const x of [-.55, .4]) cbox('t', x, s * .868, .74, .16, .012, .025, '#d6dadd'); box('t', -.98, 1.0, s * .874 - .004, s * .874 + .004, .33, .37, '#1c1e20'); box('t', -.352, -.344, s * .872 - .003, s * .872 + .003, .36, .9, '#24282b'); }
    for (const y of [-.62, .62]) { cbox('t', 2.115, y, .56, .06, .38, .14, '#fff6dc'); cbox('t', -2.13, y, .64, .06, .36, .15, '#b3202a'); } cbox('t', 2.14, 0, .56, .04, .78, .1, '#1b1d1f'); cbox('t', 2.155, 0, .37, .03, .5, .12, '#eceae0'); cbox('t', -2.165, 0, .44, .03, .5, .12, '#eceae0'); cbox('t', 2.1, 0, .3, .1, 1.62, .1, '#26292c'); cbox('t', -2.12, 0, .3, .1, 1.62, .12, '#26292c'); return take('t');
  };
  const bus = () => {
    const red = '#b8262b', cream = '#ece4cf', dark = '#1c2a32'; solid([[-5, .5], [4.95, .5], [5.08, .7], [5.1, 1.55], [-5.05, 1.5]], 2.4, red); solid([[-5.05, 1.5], [5.1, 1.55], [5.02, 2.5], [4.82, 2.92], [4.5, 3.06], [-4.7, 3.1], [-4.98, 2.95]], z => 2.4 - Math.max(0, z - 2.3) * .28, cream);
    for (const s of [-1, 1]) { for (const i of range(8)) { if (s < 0 && i === 7) continue; const x = -4.35 + i * 1.12; cbox('t', x, s * 1.204, 1.68, .98, .012, .86, dark); cbox('t', x, s * 1.214, 2.08, .98, .016, .035, '#c9ccc9'); cbox('t', x + .02, s * 1.214, 1.68, .035, .016, .86, '#c9ccc9'); if (i % 3 !== 1) { lathe('t', [[1.7, .16, .1, x + .2, s * 1.16], [1.95, .15, .09, x + .2, s * 1.16], [2.0, .05, .04, x + .2, s * 1.16], [2.06, .09, .06, x + .2, s * 1.16], [2.2, .085, .06, x + .2, s * 1.16], [2.24, .03, .03, x + .2, s * 1.16]], ['#7a4f38', '#6f93b8', '#c9a03a', '#8a5f45'][i % 4], 8); } }
      for (const [z, h, c] of [[1.24, .1, '#f2c230'], [1.12, .05, cream], [.86, .05, cream]]) cbox('t', 0, s * 1.206, z, 9.9, .014, h, c); for (const x of [-3.1, 3.25]) { arch(x, s * 1.206, .48); wheel(x, s * 1.08, .48, .28); } rod('t', [4.95, s * 1.2, 2.5], [5.3, s * 1.42, 2.35], .035, '#222'); cbox('t', 5.32, s * 1.44, 1.95, .06, .2, .42, '#222'); }
    cbox('t', 4.1, -1.206, .55, .86, .016, 1.98, '#2a3338'); cbox('t', 4.1, -1.216, .75, .035, .016, 1.7, '#c9ccc9'); // the door
    face('t', [[5.108, -1.08, 1.62], [5.108, 1.08, 1.62], [5.03, 1.04, 2.48], [5.03, -1.04, 2.48]], dark, [1, 0, 0]); rod('t', [5.11, 0, 1.62], [5.035, 0, 2.48], .05, cream); cbox('t', 4.98, 0, 2.54, .1, 1.7, .3, '#174a2c'); face('t', [[-5.045, -1, 1.75], [-5.045, 1, 1.75], [-4.99, .96, 2.55], [-4.99, -.96, 2.55]], dark, [-1, 0, 0]);
    for (const y of [-.86, .86]) { cbox('t', 5.1, y, .82, .05, .36, .26, '#fff6dc'); cbox('t', 5.1, y * .62, .86, .05, .16, .18, '#f0a030'); cbox('t', -5.05, y, .8, .05, .3, .3, '#c02530'); } for (const i of range(5)) cbox('t', 5.105, 0, .74 + i * .1, .03, .8, .045, '#2b2e30'); cbox('t', 5.1, 0, .42, .16, 2.34, .2, '#d8d9d6'); cbox('t', -5.05, 0, .42, .14, 2.34, .2, '#d8d9d6'); cbox('t', -5.06, 0, .98, .03, .56, .14, '#eceae0');
    for (const y of [-.95, .95]) box('t', -4.2, 2.6, y - .025, y + .025, 3.24, 3.29, '#8d9296'); for (const i of range(9)) box('t', -4.2 + i * .85 - .02, -4.2 + i * .85 + .02, -.95, .95, 3.2, 3.24, '#8d9296'); for (const [x, y, w, d, h, c] of [[-3, .2, .9, .7, .45, '#c9a878'], [-1.9, -.3, .8, .6, .35, '#3f6a8a'], [-.9, .3, .7, .7, .5, '#b9a27a']]) cbox('t', x, y, 3.24, w, d, h, c); return take('t');
  };
  // the battery three-wheeler everyone in Rangpur rides
  const rick = (c, d = '#e8c02c') => {
    solid([[-1.42, .3], [.72, .3], [1.12, .36], [1.36, .52], [1.42, .74], [1.36, .98], [1.2, 1.1], [1.02, 1.1], [.92, .42], [-1.42, .42]], z => z > .7 ? 1.12 - (z - .7) * .3 : 1.12, c); solid([[-1.5, 1.7], [1.02, 1.67], [1.16, 1.71], [1.05, 1.81], [.7, 1.87], [-1.3, 1.9], [-1.5, 1.82]], z => 1.24 - Math.max(0, z - 1.72) * .8, d);
    for (const s of [-1, 1]) { const y = s * .54; box('t', -1.42, -.52, y - .02, y + .02, .42, .92, c); box('t', -1.2, -.72, y + s * .021 - .004, y + s * .021 + .004, .52, .8, d); box('t', -1.44, -.5, y - .03, y + .03, .92, .96, '#c9cdd0'); for (const [x, x1, z] of [[-1.4, -1.42, .9], [-.52, -.5, .42], [.98, .92, 1.08]]) rod('t', [x, y, z], [x1, y, 1.72], .035, '#d4d7da'); wheel(-.98, s * .56, .26, .1); face('t', arc(-.98, .3, .34, .34, 0, 180, 8).map(q => [q[0], y + s * .022, q[1]]), '#15171a', [0, s, 0]); rod('t', [1.0, s * .5, 1.35], [1.2, s * .74, 1.32], .02, '#222'); cbox('t', 1.2, s * .78, 1.22, .03, .1, .2, '#222'); cbox('t', 1.4, s * .32, .66, .04, .14, .09, '#f0a030'); cbox('t', -1.43, s * .42, .56, .03, .14, .1, '#c02530'); }
    box('t', -1.44, -1.4, -.54, .54, .42, 1.0, c); cbox('t', -1.445, 0, .56, .012, .7, .34, d); rod('t', [1.02, -.5, 1.68], [1.02, .5, 1.68], .04, '#d4d7da'); face('t', [[1.13, -.48, 1.12], [1.13, .48, 1.12], [1.045, .48, 1.66], [1.045, -.48, 1.66]], '#7f98a1', [1, 0, .1]); rod('t', [1.14, -.5, 1.11], [1.14, .5, 1.11], .04, '#d4d7da');
    cyl('t', 1.4, 0, 0, .01, .01, c, 3); lathe('t', [[.7, .06, .12, 1.4], [.8, .075, .15, 1.4], [.9, .06, .12, 1.4]], '#fff6dc', 10); wheel(1.0, 0, .26, .1); for (const [x, w] of [[-1.16, .4], [-.3, .3], [.34, .3]]) { cbox('t', x, 0, .62, w, .98, .12, '#7a2430'); cbox('t', x - (x < 0 && x > -1 ? -.17 : w / 2 - .02), 0, .74, .06, .98, .42, '#7a2430'); }
    rider(.36, 0, .74, '#5f7f9f', 1); rider(-1.08, -.24, .74, d === '#e8c02c' ? '#c9a878' : '#8a3a52'); if (c !== '#b8272c') rider(-1.08, .24, .74, '#e3ddd0'); rod('t', [.98, 0, .9], [.8, 0, 1.16], .04, '#222'); rod('t', [.8, -.3, 1.16], [.8, .3, 1.16], .035, '#222'); return take('t');
  };
  const fleet = [[car('#c9ced3'), 65.4, -1, 8.6, -70], [car('#8c2f2b'), 61.9, 1, 8, -2], [car('#2f4a6b'), 65.4, -1, 8.2, 150], [bus(), 62, 1, 7, -190], [rick('#1f7a4a'), 66, -1, 5.2, 20], [rick('#b8272c'), 61.3, 1, 4.8, 44], [rick('#1f5fa8', '#d8332f'), 66, -1, 5.4, -120], [rick('#c9352c', '#2a8a55'), 61.4, 1, 5.6, -96], [rick('#1f7a4a', '#e07a2c'), 66, -1, 5, 96]].map(([g, x, d, v, y]) => { const m = new T.Mesh(g, V); m.receiveShadow = true; g.computeBoundingBox(); const bb = g.boundingBox;  m.position.set(x, y, .01); m.rotation.z = d > 0 ? PI / 2 : -PI / 2; m.userData = { d, v, l: bb.max.x - bb.min.x, w: bb.max.y - bb.min.y, h: bb.max.z * .92 }; scene.add(m); return m; });
  // flags
  const flags = [[flag(), 7.46, 2.2, 1.32, 8.6], [null, 9.86, 1.8, 1.1, 8.6]].map(([map, x, w, h, z]) => { const g = new T.PlaneGeometry(w, h, 26, 12); g.translate(w / 2, 0, 0); g.rotateX(PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ map, color: map ? '#ffffff' : '#2458b0', side: T.DoubleSide, roughness: .8 })); m.position.set(x, 17.4, z); m.userData = { base: g.attributes.position.array.slice(), w }; scene.add(m); return m; });
  return { shine, bulb, halo: { set opacity(v) { halo.opacity = cool.opacity = v; } }, pool, night, fleet, flags };
}
export function wave(flags, t) { for (const m of flags) { const p = m.geometry.attributes.position, b = m.userData.base, w = m.userData.w; for (let i = 0; i < p.count; i++) { const x = b[i * 3], z = b[i * 3 + 2], k = x / w; p.setXYZ(i, x * .97, Math.sin(x * 3.4 - t * 4.2 + z * .8) * .16 * k + Math.sin(x * 6.1 - t * 6.3) * .04 * k, z - .1 * k * k + Math.sin(x * 2.6 - t * 3.1) * .035 * k); } p.needsUpdate = true; m.geometry.computeVertexNormals(); } }
