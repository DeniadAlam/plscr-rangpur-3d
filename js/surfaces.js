// Surfaces painted in the browser: brick, grass, plaster, tiles and the rest, each as a tile that repeats.
import * as T from 'three';

let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// noise that joins up at its edges
function noise(n, cells, oct = 4, sx = 1, sy = 1) {
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++, amp *= .5) {
    const cx = Math.round(cells * sx) << o, cy = Math.round(cells * sy) << o; if (cx > n || cy > n) break;
    const g = Float32Array.from({ length: cx * cy }, R); sum += amp;
    for (let y = 0; y < n; y++) {
      const v = y / n * cy, j = v | 0, b = v - j, tb = b * b * (3 - 2 * b), r0 = j * cx, r1 = (j + 1) % cy * cx;
      for (let x = 0; x < n; x++) { const u = x / n * cx, i = u | 0, a = u - i, ta = a * a * (3 - 2 * a), i1 = (i + 1) % cx; out[y * n + x] += amp * mix(mix(g[r0 + i], g[r0 + i1], ta), mix(g[r1 + i], g[r1 + i1], ta), tb); }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
let ANISO = 8;
function texture(n, data, metres, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n); im.data.set(data); x.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres); t.anisotropy = ANISO; if (srgb) t.colorSpace = T.SRGBColorSpace; return t;
}
// paint(x, y, i) gives [r, g, b, height]; the height becomes a normal map
function tile(n, metres, depth, paint) {
  const col = new Uint8ClampedArray(n * n * 4), h = new Float32Array(n * n), nor = new Uint8ClampedArray(n * n * 4);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const p = paint(x, n - 1 - y, i); col[i * 4] = p[0]; col[i * 4 + 1] = p[1]; col[i * 4 + 2] = p[2]; col[i * 4 + 3] = 255; h[i] = p[3]; }
  const r = { map: texture(n, col, metres, true) };
  if (depth) {
    const k = depth / (metres / n) / 2;
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
      const dx = (h[y * n + (x + n - 1) % n] - h[y * n + (x + 1) % n]) * k, dy = (h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x]) * k, l = Math.hypot(dx, dy, 1);
      nor[i * 4] = 127 + 128 * dx / l; nor[i * 4 + 1] = 127 + 128 * dy / l; nor[i * 4 + 2] = 127 + 128 / l; nor[i * 4 + 3] = 255;
    }
    r.normalMap = texture(n, nor, metres, false);
  }
  return r;
}
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
// blocks laid in courses: w by h metres, joints of j metres, every other course shifted
function courses(n, metres, w, h, j, shift, cols, joint, grain, depthJ = 1) {
  const nx = Math.round(metres / w), ny = Math.round(metres / h), pick = Array.from({ length: nx * ny }, () => [cols[Math.floor(R() * cols.length)], .88 + R() * .24]), g = noise(n, 32, 4), big = noise(n, 4, 3);
  return (x, y, i) => {
    const v = y / n * ny, r = Math.floor(v), u = (x / n * nx + (r % 2 ? shift : 0)) % nx, q = Math.floor(u), a = (u - q) * metres / nx, b = (v - r) * metres / ny, W = metres / nx, H = metres / ny;
    const e = Math.min(a, W - a, b, H - b), t = clamp((e - j / 2) / (j * .45)), [c, k] = pick[(r * nx + q) % pick.length], l = k * (1 + (g[i] - .5) * grain) * (1 + (big[i] - .5) * .2);
    return [mix(joint[0] * (.8 + .4 * g[i]), c[0] * l, t), mix(joint[1] * (.8 + .4 * g[i]), c[1] * l, t), mix(joint[2] * (.8 + .4 * g[i]), c[2] * l, t), t * depthJ + g[i] * .25];
  };
}

export function surfaces(aniso) {
  ANISO = aniso;
  const M = (t, o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, ...t, ...o });
  const m = {};
  { const n = 512, a = noise(n, 5, 5), b = noise(n, 40, 3), st = noise(n, 26, 3, 1, .12); // plaster, with rain marks running down
    m.plaster = M(tile(n, 7, .006, (x, y, i) => { const k = 243 + (a[i] - .5) * 18 + (b[i] - .5) * 12 - Math.max(0, st[i] - .6) * 46; return [k, k - 1, k - 5, b[i]]; }), { roughness: .93 });
    m.inside = m.plaster.clone(); m.inside.side = T.DoubleSide; }
  m.brick = M(tile(1024, 1.92, .012, courses(1024, 1.92, .24, .08, .011, .5, ['#9a5140', '#8f4839', '#a65b45', '#84413a', '#9c553f', '#ae6a52', '#74403a'].map(hex), hex('#b3a596'), .5)), { roughness: .92 });
  m.brickkerb = M(tile(256, 1.6, .006, courses(256, 1.6, .2, .1, .01, .5, ['#ffffff', '#efe6e0', '#e2d6cf'].map(hex), hex('#a59a90'), .3)));
  m.pave = M(tile(512, 1.6, .008, courses(512, 1.6, .2, .1, .008, .5, ['#f4ece6', '#e6d9d0', '#ffffff', '#d5c5bb'].map(hex), hex('#8f8378'), .35)));
  m.tile = M(tile(512, 2.4, .003, courses(512, 2.4, .6, .6, .008, 0, ['#ffffff', '#f3f1ee', '#e9e7e3'].map(hex), hex('#a9a49b'), .1)), { roughness: .55 });
  m.gtile = M(tile(512, 1.6, .003, courses(512, 1.6, .4, .4, .008, 0, ['#fffaf0', '#f3eada', '#ece1cd', '#fbf3e4'].map(hex), hex('#b9ab93'), .22)), { roughness: .4 });
  m.plaza = M(tile(1024, 5, .02, courses(1024, 5, 1.25, 5 / 7, .075, .5, ['#d9d2bd', '#cfc7b0', '#dfd8c6', '#c9c1ab'].map(hex), hex('#6c8140'), .3)));
  { const f = courses(512, 2.64, .66, .44, .012, 0, ['#26272c', '#202126', '#2c2d33'].map(hex), hex('#6a6d72'), .2), sp = noise(512, 128, 2); m.granite = M(tile(512, 2.64, .002, (x, y, i) => { const p = f(x, y, i), k = Math.max(0, sp[i] - .72) * 190; return [p[0] + k, p[1] + k, p[2] + k, p[3]]; }), { roughness: .16 }); }
  m.sunred = M(tile(256, .8, .002, courses(256, .8, .1, .1, .006, 0, ['#ffffff', '#f2e6e6', '#ffe9e9'].map(hex), hex('#b86a6a'), .1)), { roughness: .25 });
  { const n = 512, a = noise(n, 6, 5), b = noise(n, 90, 2), c = noise(n, 3, 3); // concrete yard and roads
    m.concrete = M(tile(n, 6, .006, (x, y, i) => { const j = Math.min(x % 256, y % 256) < 2 ? .72 : 1, k = (222 + (a[i] - .5) * 60 + (b[i] - .5) * 26) * j; return [k, k * .985, k * .95, b[i] + j]; }), { roughness: .95 });
    m.roof = M(tile(n, 11, .008, (x, y, i) => { const k = 212 + (a[i] - .5) * 62 + (b[i] - .5) * 30 - Math.max(0, c[i] - .55) * 130; return [k, k * .98, k * .94, b[i]]; }), { roughness: .97 });
    m.asphalt = M(tile(n, 5, .008, (x, y, i) => { const k = 92 + (a[i] - .5) * 34 + (b[i] - .5) * 46; return [k, k * .975, k * .93, b[i]]; }), { roughness: .96 });
    m.soil = M(tile(n, 5, .012, (x, y, i) => { const k = .86 + (a[i] - .5) * .5 + (b[i] - .5) * .3, g = clamp((c[i] - .5) * 3); return [mix(176, 128, g) * k, mix(158, 142, g) * k, mix(120, 78, g) * k, b[i]]; }), { roughness: 1 });
    m.marble = M(tile(n, 3, 0, (x, y, i) => { const v = Math.abs(a[i] - .5) < .01 ? 4 : 0, k = 250 - v - (c[i] - .5) * 12; return [k, k, k - 2, 0]; }), { roughness: .42 }); }
  { const n = 1024, a = noise(n, 9, 4), b = noise(n, 170, 3, 1, .5), c = noise(n, 60, 2); // grass, blade by blade
    const g = tile(n, 3.2, .03, (x, y, i) => { const k = .55 + b[i] * .85 + (a[i] - .5) * .35, y1 = clamp((c[i] - .55) * 2.4); return [mix(116, 168, y1) * k, mix(152, 168, y1) * k, mix(70, 88, y1) * k, b[i]]; });
    const G = (stripe) => { const k = ground(M(g, { roughness: 1 }), stripe); k.userData.soft = true; return k; }; m.grass = G('{ float worn = 0.; vec2 w = (vec2(n1(vW.xy * .55), n1(vW.xy * .55 + 31.)) - .5) * 3.2; float dist = length(cameraPosition - vW); vec3 wide = texture2D(map, vMapUv * .073).rgb * texture2D(map, vMapUv * .29 + .3).rgb * 2.6; diffuseColor.rgb = mix(diffuseColor.rgb, wide, smoothstep(16., 110., dist) * .7); ' + [[17, -14, 5.2, 3], [-3, -4, 8, 2.5], [12, 3, 3.6, 2], [-6, -23.5, 9, 5.2], [26, 4, 3, 5]].map(e => `worn = max(worn, 1. - smoothstep(.45, 1.15, length((vW.xy + w - vec2(${e[0].toFixed(1)}, ${e[1].toFixed(1)})) / vec2(${e[2].toFixed(1)}, ${e[3].toFixed(1)})) + (n1(vW.xy * 3.1) - .5) * .5));`).join(' ') + ' float l = dot(diffuseColor.rgb, vec3(.33)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50, .385, .25) * (.62 + l * 1.7) * (.86 + .28 * n1(vW.xy * 1.3)), worn * .9); }'); m.field = G('{ float dist = length(cameraPosition - vW); vec3 wide = texture2D(map, vMapUv * .073).rgb * texture2D(map, vMapUv * .29 + .3).rgb * 2.6; diffuseColor.rgb = mix(diffuseColor.rgb, wide, smoothstep(16., 110., dist) * .7); float dry = smoothstep(.5, .78, n1(vW.xy * .07 + 9.) * .6 + n1(vW.xy * .23) * .4); vec2 g = abs(vW.xy - vec2(-9.5, -127.)); float worn = (1. - smoothstep(3., 9., length((g - vec2(0., 54.)) * vec2(.7, 1.)))) * n1(vW.xy * .9); diffuseColor.rgb *= mix(vec3(1.), vec3(1.16, .98, .74), dry * .7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .33, .2), worn * .8); }'); m.round = G('diffuseColor.rgb *= mix(.93, 1.09, smoothstep(-.3, .3, sin(length(vW.xy - vec2(-146., -63.)) * .72)));'); m.meadow = G('{ float far1 = n1(vW.xy * .013 + 3.) * .55 + n1(vW.xy * .05) * .3 + n1(vW.xy * .21) * .15, dist = length(cameraPosition - vW); vec3 wide = texture2D(map, vMapUv * .061).rgb * texture2D(map, vMapUv * .23 + .3).rgb * 2.6; diffuseColor.rgb = mix(diffuseColor.rgb, wide * vec3(.8, .82, .78), smoothstep(14., 90., dist) * .85); diffuseColor.rgb *= mix(vec3(.62, .69, .54), vec3(1.02, .94, .74), smoothstep(.35, .7, far1)); float earth = smoothstep(.56, .74, n1(vW.xy * .031 + 40.) * .5 + n1(vW.xy * .11 + 7.) * .32 + n1(vW.xy * .6) * .18); float l1 = dot(diffuseColor.rgb, vec3(.33)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.44, .36, .25) * (.55 + l1 * 1.6), earth * .72); if (vW.y < -330. && vW.y > -410. && abs(vW.x) < 60.) { vec2 w2 = vW.xy + (vec2(n1(vW.xy * .35), n1(vW.xy * .35 + 31.)) - .5) * 6.; float red = max(1. - smoothstep(.8, 1.12, length((w2 - vec2(3., -358.)) / vec2(17., 25.))), max(1. - smoothstep(.8, 1.12, length((w2 - vec2(1., -386.)) / vec2(15., 13.))), (1. - smoothstep(.75, 1.15, length((w2 - vec2(-38., -360.)) / vec2(12., 13.)))) * .8)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52, .285, .17) * (.62 + l1 * 1.5) * (.84 + .32 * n1(vW.xy * 1.3)), red * (.8 + .2 * n1(vW.xy * .8))); } }'); }
  { const n = 256, a = noise(n, 8, 4), b = noise(n, 30, 3, .1, 1); m.wood = M(tile(n, 1, .002, (x, y, i) => { const k = 215 + (b[i] - .5) * 90 + (a[i] - .5) * 30; return [k, k * .97, k * .92, b[i]]; }), { roughness: .6 });
    m.sheet = M(tile(n, 1.44, .06, (x, y, i) => { const w = Math.sin(x / n * Math.PI * 2 * 8), k = 232 + w * 14 + (a[i] - .5) * 26; return [k, k, k, w * .5]; }), { roughness: .45, metalness: .25 }); }
  m.tin = m.sheet.clone(); m.tin.side = T.DoubleSide; m.paint = M({}, { roughness: .55 }); m.letter = M({}, { roughness: .42 }); m.metal = M({}, { roughness: .4, metalness: .55 }); m.steel = M({}, { roughness: .22, metalness: .85 });
  m.glass = M({}, { color: '#5d7f8a', roughness: .06, metalness: .72 });
  m.lit = M({}, { color: '#5d7f8a', roughness: .08, metalness: .72, emissive: '#ffc874', emissiveIntensity: 0 });
  m.tube = M({}, { emissive: '#fff4dc', emissiveIntensity: .25 });
  m.vehicle = M({}, { roughness: .32, metalness: .1 }); m.railing = M({}, { roughness: .55, metalness: .2 }); m.gloss = M({}, { roughness: .12 }); m.wire = M({}, { roughness: .7 }); m.cloth2 = M({}, { roughness: .9, side: T.DoubleSide });
  { const n = 256, a = noise(n, 8, 4), b = noise(n, 44, 2); m.rock = M(tile(n, 1.6, .06, (x, y, i) => { const k = 236 + (a[i] - .5) * 90 + (b[i] - .5) * 40; return [k, k, k, a[i] * .7 + b[i] * .3]; }), { roughness: .9 }); m.gold = M(tile(n, 1.1, .07, (x, y, i) => { const k = 226 + (b[i] - .5) * 90; return [k, k, k, b[i]]; }), { roughness: .4, metalness: .35 }); }
  // still water with small waves that run over it
  m.water = M({}, { color: '#7f9c86', roughness: .07, metalness: 0, envMapIntensity: 1.5 }); m.water.userData.t = { value: 0 };
  m.water.onBeforeCompile = sh => { sh.uniforms.wt = m.water.userData.t; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float wt;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 g = vec2(0.), p = vW.xy; float far1 = clamp(1. - length(cameraPosition - vW) / 260., .12, 1.); for (int i = 0; i < 7; i++) { float k = float(i), a = k * 2.399 + .4, f = .9 + k * 1.05; vec2 d = vec2(cos(a), sin(a)); g += d * cos(dot(d, p + .6 * sin(p.yx * .31 + k)) * f + wt * (.7 + k * .32)) * (.032 / (1. + k * .12)); } normal = normalize((viewMatrix * vec4(-g * far1, 1., 0.)).xyz); }`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .85 + .3 * sin(vW.x * .05 + 1.) * sin(vW.y * .07);'); };
  // rooms behind the glass: walls, ceiling, curtains and a lamp, worked out for each pane
  m.room = { day: { value: 1 }, lamp: { value: 0 } }; for (const k of ['glass', 'lit']) rooms(m[k], m.room, k === 'lit');
  { const n = 512, a = noise(n, 6, 5), b = noise(n, 90, 2); m.court = M(tile(n, 3, .002, (x, y, i) => { const k = 232 + (b[i] - .5) * 44 + (a[i] - .5) * 26; return [k, k, k, b[i]]; }), { roughness: .82 }); m.court.onBeforeCompile = s => { s.uniforms.lampOn = m.room.lamp; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lampOn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * lampOn * .11; // the masts are switched on after dark'); }; }
  { const n = 256, a = noise(n, 5, 4, 1, .4), b = noise(n, 34, 3, 1, .16); m.bark = M(tile(n, 1.1, .035, (x, y, i) => { const c = Math.min(1, Math.abs(b[i] - .5) / .16), g = .74 + .26 * c * c * (3 - 2 * c), k = (182 + (a[i] - .5) * 96 + (b[i] - .5) * 30) * g; return [k, k * .955, k * .89, b[i] * .5 + g]; }), { roughness: .97 }); }
  { const g = tile(1024, 4.2, .014, (() => { const n = 1024, a = noise(n, 6, 5), b = noise(n, 150, 2), c = noise(n, 40, 3); return (x, y, i) => { const k = .9 + (a[i] - .5) * .3 + (b[i] - .5) * .34 - Math.max(0, .36 - c[i]) * .9; return [196 * k, 174 * k, 140 * k, b[i] * .5 + a[i]]; }; })()); // the Eidgah field: bare earth where people walk and play, thin grass between
    m.eid = ground(M(g, { roughness: 1 }), `float dist = length(cameraPosition - vW), wide = smoothstep(12., 85., dist), bare; vec2 p = vW.xy; float gr = eidGrass(p, bare);
  vec3 earth = calm(map, p, 4.2, wide), turf = calm(turfT, p + 3.1, 3.2, wide); float l = dot(earth, vec3(.36)), t = dot(turf, vec3(.4)), big = n1(p * .037 + 5.), mid = n1(p * .23 + 2.);
  earth = mix(vec3(.47, .355, .225), vec3(.60, .475, .32), n1(p * .11 + 8.)) * (.34 + l * 1.75) * (.84 + .32 * mid); earth *= 1. - .22 * smoothstep(.62, .85, n1(p * .5 + 40.)) * (1. - bare); earth = mix(earth, earth * vec3(1.1, 1.08, 1.02), bare); // damp hollows, dust where people walk
  vec3 dry = vec3(.46, .40, .17) * (.35 + t * 2.4), fresh = turf * mix(vec3(.92, .98, .72), vec3(1.05, 1.04, .8), big); turf = mix(fresh, dry, clamp(smoothstep(.45, .9, n1(p * .16 + 61.) * .65 + mid * .35) * .75 + (1. - gr) * .5, 0., .85));
  float blade = n1(p * 11.) * .45 + n1(p * 29.) * .35 + mid * .2, cover = smoothstep(.0, .5, gr - blade * .62 * (1. - wide * .55)); diffuseColor.rgb = mix(earth, turf, cover); diffuseColor.rgb *= .94 + .12 * big;`, .1);
    const go = m.eid.onBeforeCompile; m.eid.onBeforeCompile = sh => { go(sh); sh.uniforms.turfT = { value: m.grass.map }; sh.fragmentShader = sh.fragmentShader.replace('float n1(vec2 p){', `uniform sampler2D turfT;
vec3 calm(sampler2D t, vec2 p, float s, float far1);\nfloat n1(vec2 p){`).replace('void main() {', EIDGAH + `
vec3 calm(sampler2D t, vec2 p, float s, float far1){ vec2 r = mat2(.8, .6, -.6, .8) * p + 7.3; float k = smoothstep(.36, .64, n1(p * .27 + 11.)); vec3 a = mix(texture2D(t, p / s).rgb, texture2D(t, r / (s * 1.37)).rgb, k), m = textureLod(t, p, 9.).rgb; return mix(a, m * (.82 + .36 * n1(p * .9)), far1 * .8); }
void main() {`); }; }
  { const lace = (px, metres, draw) => { const t = picture(px, px, draw); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres); t.anisotropy = 8; return t; }, L = (map, o = {}) => new T.MeshStandardMaterial({ map, vertexColors: true, alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide, roughness: .6, ...o }), line = (x, w, c, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
    m.link = L(lace(128, .3, (x, w) => { for (const [a, b] of [[0, 0], [w / 2, 0], [-w / 2, 0], [w, 0], [-w, 0]]) { line(x, 7, '#fff', [a, b], [a + w, w]); line(x, 7, '#fff', [a, w], [a + w, 0]); } }), { alphaTest: .3 }); m.net = L(lace(128, .2, (x, w) => { for (const k of [0, w / 2, w]) { line(x, 9, '#fff', [k, 0], [k, w]); line(x, 9, '#fff', [0, k], [w, k]); } }), { alphaTest: .22 });
    m.grille = L(lace(256, .8, (x, w) => { for (const k of [0, .2, .4, .6, .8, 1]) line(x, 7, '#fff', [k * w, 0], [k * w, w]); for (const k of [0, .5, 1]) line(x, 10, '#fff', [0, k * w], [w, k * w]); }), { alphaTest: .25 });
    m.jali = L(lace(256, .52, (x, w) => { x.lineJoin = 'round'; for (const [cx, cy] of [[0, 0], [w, 0], [0, w], [w, w], [w / 2, w / 2]]) { const P = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 6.2832, r = i % 2 ? w * .2 : w * .335; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }); line(x, 15, '#fff', ...P); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; line(x, 11, '#f4f4f0', [cx + w * .2 * Math.cos(a + .3927), cy + w * .2 * Math.sin(a + .3927)], [cx + w * .09 * Math.cos(a), cy + w * .09 * Math.sin(a)]); } } for (const [cx, cy] of [[w / 2, 0], [0, w / 2], [w, w / 2], [w / 2, w]]) line(x, 13, '#fff', ...Array.from({ length: 5 }, (_, i) => [cx + w * .165 * Math.cos(i * 1.5708), cy + w * .165 * Math.sin(i * 1.5708)])); }), { roughness: .45 }); }
  for (const k of ['plaster', 'concrete', 'roof', 'brick', 'soil', 'asphalt', 'pave']) ground(m[k], ['asphalt', 'soil', 'roof'].includes(k) ? FINE : '', k === 'plaster' ? .07 : k === 'brick' ? .12 : .2);
  return m;
}
function rooms(mat, U, on) {
  mat.color.set('#ffffff'); mat.metalness = 0; mat.roughness = .05; mat.emissive.set('#000000'); mat.envMapIntensity = 1.15;
  mat.onBeforeCompile = sh => {
    sh.uniforms.roomDay = U.day; sh.uniforms.roomLamp = U.lamp;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vO;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vO = mat3(modelMatrix) * objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW, vO; uniform float roomDay, roomLamp;
float hr(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`)
      .replace('#include <emissivemap_fragment>', `vec3 inRoom = vec3(.03); {
  vec3 N = normalize(vO), V = normalize(vW - cameraPosition); if (dot(N, V) > 0.) N = -N; if (abs(N.z) < .6) {
    vec3 U = normalize(vec3(-N.y, N.x, 0.)), S = vec3(3.7, 3.45, 5.2); vec2 p = vec2(dot(vW, U), vW.z), id = floor(p / S.xy); vec3 q = vec3(p - id * S.xy, 0.), d = vec3(dot(V, U), V.z, max(.02, -dot(V, N)));
    vec3 k = vec3((d.x > 0. ? S.x - q.x : -q.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), (d.y > 0. ? S.y - q.y : -q.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), S.z / d.z); float t = min(k.x, min(k.y, k.z)); vec3 h = q + d * t; float r1 = hr(id + 3.1 + N.xy * 7.), r2 = hr(id * 1.7 + 11.), deep = h.z / S.z;
    vec3 wallC = mix(vec3(.62, .66, .6), r2 < .5 ? vec3(.7, .6, .42) : vec3(.5, .62, .68), .75), c;
    if (t == k.y) c = d.y > 0. ? vec3(.62) : vec3(.26, .22, .18); else c = wallC * (h.y < 1.1 ? .62 : 1.);
    if (t == k.z) { vec2 b = abs(vec2(h.x - S.x * .5, h.y - 1.85)); if (b.x < 1.25 && b.y < .55) c = r1 < .6 ? vec3(.05, .13, .1) : vec3(.75); if (h.y < .95 && fract(h.x * 1.1) < .72) c = vec3(.2, .13, .08); }
    float dayL = mix(.34, .05, sqrt(deep)); c *= roomDay * dayL${on ? ` + roomLamp * vec3(1.05, .74, .4) * (r1 < .86 ? 1. : .1) * (1. - .45 * deep)` : ''};
    float cur = step(r2, .42); vec2 cq = q.xy + d.xy * (.12 / d.z); float cx = cq.x / S.x, open1 = .12 + .3 * r1; if (cur > 0. && (cx < open1 || cx > 1. - open1) && cx > 0. && cx < 1.) { float fold = .72 + .28 * sin(cq.x * 34. + sin(cq.y * 2.) * .8); vec3 cc = r1 < .33 ? vec3(.62, .56, .44) : r1 < .66 ? vec3(.28, .42, .5) : vec3(.55, .3, .26); c = cc * fold * (roomDay * .3${on ? ' + roomLamp * .55 * vec3(1., .78, .5)' : ''}); }
    inRoom = c;
  } } totalEmissiveRadiance = inRoom * vColor;`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.diffuseColor = vec3(.012); material.specularColor = vec3(.13, .145, .15);');
  }; mat.customProgramCacheKey = () => 'rooms' + on;
}
// pictures and lettering, once they are painted
export function hang(m, pics) { m.pics = pics.P; const S = map => new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 }); m.sign = S(pics.sign); m.mural = S(pics.mural); m.mural.roughness = .62; m.mural.envMapIntensity = .5; m.cloth = S(pics.sign); m.cloth.side = T.DoubleSide; m.cloth.roughness = .9; m.fan = m.cloth; }
// large soft patches in world space, so that repeated tiles do not show from the air
// close to the eye the same picture once more, much smaller, so that a road shows its grit
// where grass stands on the Eidgah field, 0…1, and how bare the trodden ways are; the ground and the real blades both use it
const WAYS = [[-240, 12, -303, 57, 1.3], [-240, 12, -366, 14, 1.9], [-241, 13, -364, -31, 1.1], [-297, -7, -294.4, 41, 2.7], [-285.4, -4, -279.6, 50, 2.8], [-370, 40, -300, -30, .9], [-368, 4, -368, 26, 4]], SHADE = [[-247, 36], [-248, 53], [-272, 52], [-294, 54], [-363, 55], [-344, 57], [-324, 58], [-361, -28], [-340, -29.5], [-318, -28], [-296, -27], [-272, -25], [-251, -21]];
export const EIDGAH = `float eidGrass(vec2 p, out float bare){ vec2 q = p + (vec2(n1(p * .4), n1(p * .4 + 17.)) - .5) * 1.5 + (vec2(n1(p * 1.7), n1(p * 1.7 + 9.)) - .5) * .9; bare = 0.; vec2 c, e; float t;
${WAYS.map(([a, b, c, d, w]) => `c = q - vec2(${a.toFixed(1)}, ${b.toFixed(1)}); e = vec2(${(c - a).toFixed(1)}, ${(d - b).toFixed(1)}); t = clamp(dot(c, e) / dot(e, e), 0., 1.); bare = max(bare, 1. - smoothstep(${(w * .45).toFixed(2)}, ${(w * 1.5).toFixed(2)}, length(c - e * t)));`).join('\n')}
${SHADE.map(([a, b]) => `bare = max(bare, .8 - .8 * smoothstep(1., 4.6, length(q - vec2(${a.toFixed(1)}, ${b.toFixed(1)}))));`).join('\n')}
float g = n1(p * .052 + 4.) * .5 + n1(p * .23) * .3 + n1(p * 1.3) * .2; return smoothstep(.3, .6, g) * (1. - bare * .96); }`;
const FINE = `{ vec2 g = fwidth(vMapUv); float nearby = 1. - smoothstep(.0012, .006, g.x + g.y); vec3 grit = texture2D(map, vMapUv * 5.3 + .37).rgb / max(textureLod(map, vMapUv, 9.).rgb, vec3(.02)); diffuseColor.rgb *= mix(vec3(1.), grit * grit, nearby * .7); }`;
function ground(mat, extra, amount = .32) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW;
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q = vW.xy + vW.z * vec2(.7, 1.3); float k = n1(q * .045) * .5 + n1(q * .19) * .32 + n1(q * .83) * .18; diffuseColor.rgb *= 1. + (k - .5) * ${(amount * 2).toFixed(3)}; ${extra} }`);
  };
  mat.customProgramCacheKey = () => extra + amount; return mat;
}

// ---- pictures with see-through parts ------------------------------------------------
// smaller copies of a leaf picture that keep as much leaf as the big one, so that far trees do not go thin
export function keepLeaves(t, cut = 107) {
  const src = t.image, full = src.getContext('2d').getImageData(0, 0, src.width, src.height).data; let n = 0; for (let i = 3; i < full.length; i += 4) if (full[i] > cut) n++; const want = n / (full.length / 4), out = [src]; let last = src;
  while (last.width > 1 || last.height > 1) {
    const c = document.createElement('canvas'); c.width = Math.max(1, last.width >> 1); c.height = Math.max(1, last.height >> 1); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(last, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height), a = []; for (let i = 3; i < d.data.length; i += 4) a.push(d.data[i]);
    const s = [...a].sort((p, q) => q - p), at = s[Math.min(s.length - 1, Math.floor(s.length * want))], k = at > 0 ? Math.max(1, cut / at) : 1; for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.min(255, d.data[i] * k); x.putImageData(d, 0, 0); out.push(c); last = c;
  }
  t.mipmaps = out; t.generateMipmaps = false; return t;
}
export function picture(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
export const leaves = (flower, petal = '#fff', many = 26) => keepLeaves(picture(512, 512, (x, w) => {
  x.clearRect(0, 0, w, w); x.translate(w / 2, w / 2);
  for (let k = 0; k < 240; k++) {
    const a = R() * 6.283, r = Math.sqrt(R()) * 205, l = 20 + R() * 20, d = k / 240; x.save(); x.translate(r * Math.cos(a), r * Math.sin(a)); x.rotate(a + (R() - .5) * 2.2);
    const g = 90 + d * 100 + R() * 36; x.fillStyle = `rgb(${g * .62 | 0},${g | 0},${g * .36 | 0})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * .5, l, 0); x.quadraticCurveTo(0, l * .5, -l, 0); x.fill();
    x.strokeStyle = `rgba(255,255,220,.16)`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); x.restore();
  }
  if (flower) for (let k = 0; k < many; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * 190; x.save(); x.translate(r * Math.cos(a), r * Math.sin(a)); x.fillStyle = petal; for (let i = 0; i < 6; i++) { x.rotate(1.047); x.beginPath(); x.ellipse(13, 0, 12, 7, 0, 0, 6.3); x.fill(); } x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(0, 0, 6, 0, 6.3); x.fill(); x.restore(); }
}));
export const frond = () => keepLeaves(picture(256, 512, (x, w, h) => { x.lineCap = 'round'; for (let i = 0; i < 74; i++) { const y = h - 14 - i * 6.6, k = i / 74, l = 122 * Math.sin(Math.PI * (.12 + .84 * (1 - k))); for (const s of [-1, 1]) { const g = 21 + R() * 13, a = 20 + 40 * k + R() * 12; x.fillStyle = `hsl(${84 + R() * 14} ${38 + R() * 10}% ${g}%)`; x.beginPath(); x.moveTo(w / 2, y + 3.4); x.quadraticCurveTo(w / 2 + s * l * .5, y - a * .25 + 1, w / 2 + s * l, y - a); x.quadraticCurveTo(w / 2 + s * l * .5, y - a * .55 - 1, w / 2, y - 2.6); x.fill(); x.strokeStyle = `hsl(74 40% ${g + 14}% / .5)`; x.lineWidth = .8; x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + s * l * .5, y - a * .4, w / 2 + s * l * .96, y - a * .96); x.stroke(); } } x.strokeStyle = '#8d9450'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 10); x.stroke(); }));
export const flag = () => picture(400, 240, (x, w, h) => { x.fillStyle = '#006a4e'; x.fillRect(0, 0, w, h); x.fillStyle = '#f42a41'; x.beginPath(); x.arc(w * .45, h / 2, w * .2, 0, 6.3); x.fill(); });
export const halo = () => picture(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 20; i++) { const r = i / 20; g.addColorStop(r, `rgba(255,255,255,${(Math.pow(1 - r, 3) * (.35 + .65 * Math.exp(-r * 7))).toFixed(4)})`); } x.fillStyle = g; x.fillRect(0, 0, w, w); });
export const glow = () => picture(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
export const facade = () => { const d = (night) => picture(256, 256, (x, w) => { x.fillStyle = night ? '#000' : '#fff'; x.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const on = R() < .4; x.fillStyle = night ? (on ? '#ffc874' : '#000') : ['#58666b', '#4a565b', '#6a777b'][(i + j) % 3]; x.fillRect(i * 64 + 14, j * 64 + 16, 36, 30); if (!night) { x.fillStyle = '#d6d2c8'; x.fillRect(i * 64 + 31, j * 64 + 16, 2, 30); x.fillRect(i * 64 + 6, j * 64 + 50, 52, 4); } } }); const a = [d(false), d(true)]; for (const t of a) t.wrapS = t.wrapT = T.RepeatWrapping; return a; };
export const cloudNoise = () => { const n = 512, a = noise(n, 4, 7), b = noise(n, 9, 6), d = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 3] = 255; } const t = texture(n, d, 1, false); t.generateMipmaps = true; return t; };
