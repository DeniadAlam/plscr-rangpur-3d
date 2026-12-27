// Puts the campus together, then runs the page: places, time of day, tour, labels.
import * as T from 'three';
import { bend, meshes, setSigns } from './geo.js';
import * as campus from './campus.js';
import { hang, surfaces } from './surfaces.js';
import { pictures } from './pictures.js';
import { LINES, SHORE, beasts, greenery, zoo } from './zoo.js';
import { MANGO, street, traffic } from './street.js';
import { TIMES, WIND, blades, blendTime, copyTime, forest, land, makeSky, things, trees, wave } from './world.js';
import { people, visitors } from './crowd.js';
import { Moving } from './shade.js';
import { nursery } from './trees.js';
import { west, westTrees } from './west.js';
import { lamp, town as houses } from './town.js';
import { roads, roadTrees } from './roads.js';
import { blocks, raiseFences } from './fences.js';
import { garden } from './garden.js';
import { Controls, look } from './controls.js';
import { Post } from './post.js';
import { Ground, Grounds } from './ground.js';
import { WATER, beel, park, parkTrees } from './beel.js';
import { pad } from './pad.js';
import { LOTUS, girls, girlsTrees } from './girls.js';
import { Sound, creatures, plan, print, weather } from './extras.js';

const $ = id => document.getElementById(id), rest = () => new Promise(r => setTimeout(r, 24)), phone = matchMedia('(pointer: coarse)').matches;
// at: the point looked at; az: 0 looks north, 90 west; label: where the name hangs
const PLACES = [
  { id: 'campus', name: 'পুরো ক্যাম্পাস', line: 'রাস্তার দিক থেকে ওপর থেকে দেখা', at: [8.6, -1.5, 10], az: -32.6, el: 19.2, dist: 205 },
  { id: 'assembly', name: 'অ্যাসেম্বলি মাঠ', line: 'সকালের অ্যাসেম্বলি, সবাই জাতীয় পতাকার দিকে মুখ করে', empty: 'অ্যাসেম্বলি হয় শুধু সকালে, এখন মাঠ ফাঁকা', at: [-5.5, 0, 2.4], az: -20, el: 14, dist: 39, label: [3, -10, 5] },
  { id: 'bhasha', name: 'ভাষা ভবন', line: 'মাঠের উত্তর পাশের সবচেয়ে লম্বা ভবন', at: [20.9, 34.7, 7.5], az: -13, el: -2, dist: 40, label: [18, 38, 23.5] },
  { id: 'swadhinata', name: 'স্বাধীনতা ভবন', line: 'মাঠের পূর্ব পাশে, রাস্তার ধারে', at: [36, 3, 9.5], az: -76, el: 9, dist: 52, label: [47, 6, 26] },
  { id: 'bijoy', name: 'বিজয় ৭১', line: 'মাঠের পশ্চিম পাশে, নীল কার্নিশের ভবন', at: [-32.3, -5.4, 6], az: 68, el: 7, dist: 34, label: [-41, 0, 14.5] },
  { id: 'shoili', name: 'শৈলী ভবন', line: 'লাল তোরণের অডিটোরিয়াম', at: [-27.5, -32, 5], az: 97, el: 6, dist: 32, label: [-42, -32, 13.5] },
  { id: 'minar', name: 'শহীদ মিনার', line: 'লাল সূর্যের সামনে সাদা স্তম্ভ', at: [-22.6, 25.8, 3.1], az: 82, el: 7, dist: 15, label: [-24, 25.8, 9.2] },
  { id: 'gate', name: 'প্রধান ফটক', line: 'মূল রাস্তা থেকে ঢোকার পথ', at: [55, -23.6, 4], az: 76, el: 7, dist: 24, tall: 24, label: [54.5, -24, 9.6] },
  { id: 'gate-two', name: 'দ্বিতীয় গেট', line: 'ভাষা ভবনের পাশে, ঢেউ খেলানো মাথার গেট', at: [57.2, 30.5, 1.5], az: 75, el: 8, dist: 15, tall: 13.5, label: [57.2, 31, 4.6] },
  { id: 'field', name: 'বড় মাঠ', line: 'ক্যাম্পাসের দক্ষিণের খেলার মাঠ', at: [-9.5, -122, 0], az: 24, el: 20, dist: 118, label: [-9.5, -127, 7] },
  { id: 'girls', name: 'রংপুর গার্লস স্কুল', line: 'রংপুর সরকারি বালিকা উচ্চ বিদ্যালয়, বড় মাঠের দক্ষিণে', at: [-18, -311, 3.1], az: 172, el: 4, dist: 19, tall: 24, label: [-18, -311, 9.5], map: [-18, -236] },
  { id: 'cricket', name: 'ক্রিকেট গার্ডেন', line: 'পশ্চিম দিকের গোল মাঠ, চারপাশে স্টিলের গ্রিল', at: [-160, -52, 1.6], az: -72, el: 3, dist: 68, tall: 70, label: [-146, -63, 8] },
  { id: 'eidgah', name: 'ঈদগাহ মাঠ', line: 'কালেক্টরেট ঈদগাহ মাঠ, ক্রিকেট গার্ডেনের পশ্চিম পাশে', at: [-352, 14.4, 3], az: 80, el: 7, dist: 44, tall: 52, label: [-370, 14, 11], map: [-305, 14] },
  { id: 'tennis', name: 'টেনিস কমপ্লেক্স', line: 'ঈদগাহ মাঠের দক্ষিণে, পাশাপাশি দুটো কোর্ট', at: [-270, -60, 1], az: 36, el: 24, dist: 58, label: [-272, -60, 12] },
  { id: 'college', name: 'রংপুর সরকারি কলেজ', line: 'ঈদগাহ মাঠের উত্তর-পূর্বে, কলেজ রোডের ওপারে', at: [-205, 136, 5], az: 12, el: 22, dist: 92, label: [-222, 86, 12], map: [-210, 141] },
  { id: 'stadium', name: 'স্টেডিয়াম', line: 'ক্যাম্পাসের উত্তরে', at: [-11, 277, 0], az: 24, el: 24, dist: 190, label: [-11, 277, 16] },
  { id: 'beel', name: 'চিকলি বিল', line: 'স্টেডিয়ামের উত্তরে, ডান পাড়ে সিটি চিকলি পার্ক', at: [-330, 748, 4], az: 58, el: 14, dist: 120, tall: 150, label: [-340, 712, 9], map: [-150, 408], far: 1500 },
  { id: 'zoo-gate', name: 'চিড়িয়াখানার গেট', line: 'মূল রাস্তার ওপারে, ক্যাম্পাসের ডান পাশে', at: [88, -56, 4.6], az: -90, el: 0, dist: 17, tall: 23, label: [87, -56, 10] },
  { id: 'zoo', name: 'চিড়িয়াখানা', line: 'গেট পেরিয়ে হাতির মূর্তি, তারপর বাঘ, সিংহ, হরিণ আর জলহস্তী', at: [141, -48, 2], az: -64, el: 25, dist: 92, label: [143, -50, 11] },
  { id: 'kids', name: 'শিশু পার্ক', line: 'চিড়িয়াখানার ভেতরে, নাগরদোলা আর চরকির পাশে', at: [98.6, 30, 5.4], az: -3, el: 1, dist: 30, tall: 36, label: [98, 42, 19] },
  { id: 'lake', name: 'লেক', line: 'কাঠের সেতু আর রাজহাঁস নৌকা', at: [186, 29, 1.6], az: 48, el: 6, dist: 30, tall: 34, label: [232, 26, 5], map: [214, 27] },
  { id: 'top', name: 'ওপর থেকে', line: 'সোজা নিচের দিকে তাকিয়ে, নকশার মতো', at: [8, 6, 0], az: 0, el: 88, dist: 170 },
];
// solid blocks, so that a name does not show through a building in front of it: x0, x1, y0, y1, height
const BLOCKS = [[-20, 55, 38, 51, 19.6], [-20, -1, 32, 38, 16], [8, 55, 35, 38, 16], [39.5, 55, -17, 30, 21.5], [-53, -33, -19, 20, 11], [-34, -21, 3, 20, 11], [-57, -30, -42, -22, 9]];
function hidden(a, b) {
  for (const [x0, x1, y0, y1, h] of BLOCKS) {
    let t0 = 0, t1 = .97; for (const [o, d, lo, hi] of [[a.x, b.x - a.x, x0, x1], [a.y, b.y - a.y, y0, y1], [a.z, b.z - a.z, 0, h]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { t0 = 2; break; } continue; } const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
    if (t0 < t1) return true;
  }
  return false;
}
// parts of a place: their names hang only when one is near; far: how near
const PARTS = [
  { id: 'rgc-admin', name: 'প্রশাসনিক ভবন', line: 'রংপুর সরকারি কলেজের প্রথম ভবন', at: [-205, 138, 6], az: 8, el: 8, dist: 52, label: [-194, 138, 15] },
  { id: 'rgc-chem', name: 'রসায়ন বিভাগ', line: 'প্রথম ভবনের পশ্চিম অংশ', at: [-236, 137, 5], az: -8, el: 6, dist: 34, label: [-238, 137, 15] },
  { id: 'rgc-lang', name: 'বিদেশি ভাষা প্রশিক্ষণ কেন্দ্র', line: 'রংপুর সরকারি কলেজ, খিলানওয়ালা নীল-সাদা ভবন', at: [-189.5, 174, 6], az: -14, el: 18, dist: 42, label: [-189.5, 175, 15] },
  { id: 'rgc-two', name: 'দ্বিতীয় ও তৃতীয় ভবন', line: 'রংপুর সরকারি কলেজ, ভাষা কেন্দ্রের পেছনের অংশ', at: [-190, 196, 6], az: 172, el: 16, dist: 44, label: [-190, 199, 15.5] },
  { id: 'rgc-acct', name: 'হিসাববিজ্ঞান বিভাগ', line: 'রংপুর সরকারি কলেজের পূর্ব পাশের ভবন', at: [-141, 184, 6], az: 62, el: 14, dist: 50, label: [-141, 184, 15] },
  { id: 'rgc-new', name: 'নতুন ছয়তলা ভবন', line: 'রংপুর সরকারি কলেজ, জায়গাটা আনুমানিক', at: [-236, 172, 10], az: -20, el: 20, dist: 56, label: [-236, 177, 26] },
  { id: 'rgc-old', name: 'পুরোনো ভবন', line: 'জমিদার আমলের ছাদহীন লাল ইটের ভবন', at: [-124.5, 158, 3], az: 24, el: 9, dist: 24, label: [-124.5, 158.5, 8] },
  { id: 'rgc-hostel', name: 'মহিলা হোস্টেল', line: 'রংপুর সরকারি কলেজের উত্তর মাথায়', at: [-223.5, 238, 4], az: 0, el: 24, dist: 44, label: [-223.5, 240, 10] },
  { id: 'rgc-minar', name: 'কলেজের শহীদ মিনার', line: 'রংপুর সরকারি কলেজ, গোল বাগানের পাশে', at: [-160.4, 121, 2.5], az: -50, el: 8, dist: 20, label: [-160.4, 121, 7] },
  { id: 'stadium-gate', name: 'স্টেডিয়ামের গেট', line: 'কলেজ রোড থেকে স্টেডিয়ামে ঢোকার পথ', at: [-83, 141, 3], az: 2, el: 9, dist: 17, tall: 18, label: [-83, 140, 8] },
  { id: 'indoor', name: 'ইনডোর স্টেডিয়াম', line: 'কলেজ রোডের উত্তর পাশে', at: [24, 152, 6], az: -12, el: 12, dist: 52, label: [24, 158, 17] },
  { id: 'cricket-gate', name: 'ক্রিকেট গার্ডেনের গেট', line: 'কলেজ রোডের পাশে, সবুজ ধনুক সাইনবোর্ড', at: [-230, -100, 2.8], az: -78, el: 3, dist: 15, tall: 20, label: [-230, -100, 7] },
  { id: 'park-gate', name: 'সিটি চিকলি পার্ক', line: 'চিকলি বিলের পূর্ব মাথায় পার্কের গেট', at: [22, 630, 3.4], az: 66, el: 4, dist: 22, tall: 28, label: [22, 630, 9], far: 460 },
  { id: 'park-cafe', name: 'ভাসমান রেস্টুরেন্ট', line: 'চিকলি বিলের পানির ওপর, লাল ছাদ', at: [-86, 644, 2], az: 40, el: 14, dist: 48, label: [-86, 642, 8] },
  { id: 'park-falls', name: 'পাথরের ঝরনা', line: 'সিটি চিকলি পার্কের কৃত্রিম ঝরনা', at: [-176, 725, 2.4], az: -8, el: 6, dist: 24, label: [-176, 729, 9] },
  { id: 'park-train', name: 'টয় ট্রেন', line: 'সিটি চিকলি পার্ক', at: [-300, 781, 1], az: 20, el: 22, dist: 44, label: [-300, 781, 6] },
  { id: 'park-pool', name: 'ওয়াটার পার্ক', line: 'সিটি চিকলি পার্কের সুইমিং পুল', at: [-386, 812, 1], az: 14, el: 26, dist: 46, label: [-386, 814, 10] },
  { id: 'park-wheel', name: 'নাগরদোলা', line: 'চিকলি বিলের পাড়ের বড় সাদা চাকা', at: [-460, 832, 13], az: 16, el: 8, dist: 62, label: [-468, 842, 35], far: 900 },
  { id: 'girls-pond', name: 'পদ্ম পুকুর', line: 'রংপুর গার্লস স্কুল, ১৯৬৪ সালের কৃত্রিম পুকুর', at: [-15.4, -355, .8], az: 158, el: 20, dist: 20, label: [-15.4, -356, 4] },
  { id: 'girls-field', name: 'গার্লস স্কুলের মাঠ', line: 'লাল মাটির খেলার মাঠ, পেছনে দোতলা ভবন', at: [-4, -368, 2], az: 152, el: 18, dist: 60, label: [3, -358, 6] },
  { id: 'girls-old', name: 'পুরোনো নীল ভবন', line: 'রংপুর গার্লস স্কুল, টিনের চাল আর লাল কিনারা', at: [-43, -347, 2.4], az: -18, el: 6, dist: 17, label: [-43.4, -344, 7.5] },
], ALL = [...PLACES, ...PARTS];
const TOUR = ['campus', 'gate', 'assembly', 'bhasha', 'swadhinata', 'minar', 'bijoy', 'shoili', 'field', 'girls', 'girls-field', 'eidgah', 'tennis', 'college', 'stadium', 'beel', 'park-gate', 'park-wheel', 'zoo-gate', 'zoo', 'kids', 'lake'], HOURS = [['morning', 'সকাল'], ['noon', 'দুপুর'], ['afternoon', 'বিকেল'], ['sunset', 'সূর্যাস্ত'], ['night', 'রাত']];

const gather = (...L) => { const o = {}; for (const l of L) for (const [k, v] of Object.entries(l)) (o[k] ||= []).push(...v); return o; };
async function start() {
  const bar = $('bar'), step = async (n, text) => { bar.style.transform = `scaleX(${n})`; $('doing').textContent = text; performance.mark(text); await rest(); };
  const canvas = $('scene'); let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { $('doing').textContent = 'এই ব্রাউজারে 3D চালু হচ্ছে না। ব্রাউজারের গ্রাফিক্স (WebGL) চালু করে আবার খুলুন।'; return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(43, 1, .3, 3200); camera.up.set(0, 0, 1); T.Object3D.DEFAULT_UP.set(0, 0, 1);
  await step(.08, 'নামফলক আনা হচ্ছে'); const [signs, chartData] = await Promise.all(['signs.json', 'town.json'].map(async f => (await fetch(f)).json())); setSigns(signs);
  await step(.18, 'ইট, ঘাস আর দেয়াল আঁকা হচ্ছে'); const surf = surfaces(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  await step(.42, 'ভবনগুলো দাঁড়াচ্ছে'); land(); for (const k of ['bhasha', 'swadhinata', 'bijoy', 'shoili', 'gate', 'roadside', 'minar', 'grounds', 'around', 'stadium', 'neighbours']) campus[k]();
  const near1 = new Ground(), far1 = new Ground(-600, 520, 660, 390), south = new Ground(-100, -450, 200, 235), ground = new Grounds(near1, far1, south), WALLS = new Set(['plaster', 'inside', 'brick', 'gtile', 'tile', 'concrete', 'granite', 'marble', 'sunred', 'sheet', 'pave', 'brickkerb', 'plaza', 'wood', 'rock', 'gold', 'jali', 'link', 'tin', 'bark', 'net']), FLAT = new Set(['meadow', 'asphalt', 'grass', 'field', 'round', 'soil', 'glass', 'lit', 'water', 'wire', 'eid', 'court', 'town']);
  const raise = (fence, G = near1) => { for (const m of meshes(surf)) { if (FLAT.has(m.name)) m.castShadow = false; scene.add(m); if (WALLS.has(m.name)) G.add(m.geometry); else if (fence && (m.name === 'metal' || m.name === 'steel')) G.add(m.geometry, 1); } };
  raise(); await step(.52, 'রাস্তার দোকান আর চায়ের টং বসছে'); const pics = pictures(Math.min(8, renderer.capabilities.getMaxAnisotropy())); hang(surf, pics); street(pics.P); raise();
  await step(.54, 'ঈদগাহ মাঠ, টেনিস কোর্ট আর রংপুর কলেজ বসছে'); west(pics.P); roads(pics.P); garden(pics.P); raise(true); const about = houses(scene, surf, chartData, pics.P); raise();
  await step(.58, 'চিড়িয়াখানার গেট খুলছে'); zoo(pics.P); raise(true); near1.wet(SHORE);
  await step(.59, 'গার্লস স্কুলের গেট আর পদ্ম পুকুর বসছে'); girls(pics.P); raise(true, south); south.wet(LOTUS);
  await step(.6, 'চিকলি বিল আর পাশের পার্ক বসছে'); beel(pics.P); raise(true, far1); far1.wet(WATER);
  await step(.62, 'আকাশ আর আলো'); const sky = makeSky(scene, renderer, { shadow: phone ? 2048 : 4096 }); sky.sun.shadow.autoUpdate = false;
  await step(.72, 'গাছ লাগানো হচ্ছে'); const kit = Object.assign(trees(scene, surf), { phone }), green = greenery(MANGO), leafs = forest(scene, nursery(renderer, surf), kit, green, gather(westTrees(), roadTrees(), parkTrees(), girlsTrees(green)), about.chart, ground); const grass = blades(scene, sky);
  await step(.86, 'সবাই লাইনে দাঁড়াচ্ছে'); const crowd = people(scene, phone), iron = raiseFences(scene, surf), fair = park(scene, surf, phone), stuff = things(scene, surf), animals = beasts(scene, surf), road = traffic(scene, surf, pics.P), town = visitors(scene, LINES, phone), shade = new Moving(scene);
  for (const [a, b] of blocks) ground.line(a, b);
  await step(.96, 'প্রায় শেষ');

  const ctl = new Controls(camera, canvas, renderer, scene, [sky.dome, stuff.night, grass.mesh, shade.mesh, ...iron.far], $('labels')); ctl.ground = ground; pad(ctl);
  const rain = weather(scene, surf, sky, phone), life = creatures(scene, sky, phone), sound = new Sound(); ctl.hide.push(rain.drops, life.flies, life.birds, life.kites);
  const post = new Post(renderer, scene, camera, { shade: !phone, phone });
  // ---- time of day
  let shift = null, hour = 'morning', present = -1; // the assembly is held in the morning only
  const lights = () => { const n = sky.cur.lamps; surf.tube.emissiveIntensity = .25 + n * 2.2; stuff.bulb.emissiveIntensity = n * 4; stuff.halo.opacity = n * .8; stuff.pool.opacity = n * .5; lamp.value = n; surf.room.day.value = sky.cur.day; surf.room.lamp.value = n; surf.sign.emissiveIntensity = .1 * sky.cur.day + n * n * .1; surf.mural.emissiveIntensity = .12 * sky.cur.day + n * n * .16; stuff.night.visible = n > .01; town.time(n > .9 ? 0 : 1); fair.lights(n); road.day.visible = n < .9; };
  const want = { mist: 0, rain: 0 }, held = () => hour === 'morning' && !want.rain ? 1 : 0; // no assembly in the rain
  const setHour = (id, now) => { if (id === 'morning' && hour !== id && !want.rain) sound.schoolBell(); hour = id; for (const b of $('hours').children) b.setAttribute('aria-pressed', b.dataset.id === id); if (here === 'assembly' && !now) say(ALL.find(p => p.id === here)); if (now || ctl.calm) { present = held(); crowd.here(present); blendTime(sky.cur, TIMES[id], TIMES[id], 1); sky.apply(); sky.reflect(); lights(); } else shift = { a: copyTime(sky.cur), b: TIMES[id], t: 0, n: 0 }; };
  // ---- places, tour, labels
  let tour = null, showLabels = true, here = 'campus'; const wide = () => innerWidth / innerHeight, reach = d => d * (wide() < 1 ? Math.min(1.75, 1 / wide() * .95) : 1), far = p => Math.min(reach(p.dist), wide() < 1 && p.tall || 1e9);
  const say = p => { $('name').textContent = p.name; $('line').textContent = p.empty && !held() ? (hour === 'morning' ? 'বৃষ্টিতে অ্যাসেম্বলি হয় না, মাঠ ফাঁকা' : p.empty) : p.line; $('caption').classList.add('on'); clearTimeout(say.t); if (!tour) say.t = setTimeout(() => $('caption').classList.remove('on'), 5200); };
  const mark = id => { here = id; for (const b of $('places').children) { const on = b.dataset.id === id; b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: ctl.calm ? 'auto' : 'smooth' }); } };
  const go = (p, done) => { mark(p.id); say(p); ctl.fly({ ...p, dist: far(p) }, done); };
  const stop = () => { if (!tour) return; clearTimeout(tour.wait); tour = null; $('tour').setAttribute('aria-pressed', false); $('caption').classList.remove('on'); };
  const next = () => { if (!tour) return; const id = TOUR[tour.i++]; if (!id) return stop(); const p = ALL.find(q => q.id === id); tour.drift = false; go(p, () => { if (tour) { tour.drift = true; tour.wait = setTimeout(next, 5500); } }); };
  ctl.onUser = () => { stop(); if (here) { for (const b of $('places').children) b.setAttribute('aria-pressed', false); here = ''; } }; ctl.onZoom = () => $('hint').classList.remove('on');
  const button = (host, id, text, act) => { const b = document.createElement('button'); b.type = 'button'; b.id = `${host}-${id}`; b.dataset.id = id; b.textContent = text; b.setAttribute('aria-pressed', false); b.onclick = act; $(host).append(b); return b; };
  for (const p of PLACES) button('places', p.id, p.name, () => { stop(); go(p); }); for (const [id, t] of HOURS) button('hours', id, t, () => setHour(id));
  for (const id of ['places', 'when']) $(id).addEventListener('wheel', e => { if ($(id).scrollWidth > $(id).clientWidth && !e.deltaX) { $(id).scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  ctl.aim = tag => { const p = ALL.find(q => q.id === tag.dataset?.id); return p && new T.Vector3(...p.at); };
  const tags = ALL.filter(p => p.label).map(p => { const b = button('labels', p.id, p.name, () => { stop(); go(p); }); b.tabIndex = -1; b.removeAttribute('aria-pressed'); const part = PARTS.includes(p); b.classList.toggle('part', part); return { b, far: p.far || (part ? 300 : 620), near: part ? 26 : 42, min: part ? 30 : 62, p: new T.Vector3(...p.label) }; }), v = new T.Vector3();
  let tools = null; addEventListener('resize', () => { tools = null; }); const labels = () => { const w = canvas.clientWidth, h = canvas.clientHeight; const taken = []; tools ||= $('side').getBoundingClientRect(); for (const t of tags) t.d = t.p.distanceTo(ctl.pos); tags.sort((a, b) => a.d - b.d); for (const t of tags) { const { b, p, d } = t; v.copy(p).project(camera); const on = showLabels && ctl.centreDist > t.min && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1 && d > t.near && d < t.far && !(v.y > 1 - 180 / h && v.x < -1 + 960 / w) && !hidden(ctl.pos, p), x = (v.x + 1) * w / 2, y = (1 - v.y) * h / 2; let show = on; if (on) { t.w ||= b.offsetWidth / 2 + 2; if ((x + t.w > tools.left - 4 && x - t.w < tools.right && y - 40 < tools.bottom && y > tools.top) || taken.some(o => Math.abs(o[0] - x) < o[2] + t.w && Math.abs(o[1] - y) < 33)) show = false; else taken.push([x, y, t.w]); } b.classList.toggle('on', show); if (show) b.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } };
  $('in').onclick = () => ctl.middle(.7); $('out').onclick = () => ctl.middle(-.7); $('home').onclick = () => { stop(); go(PLACES[0]); };
  $('names').onclick = () => { showLabels = !showLabels; $('names').setAttribute('aria-pressed', showLabels); }; $('tour').onclick = () => { if (tour) stop(); else { tour = { i: 0 }; $('tour').setAttribute('aria-pressed', true); next(); } };
  if (document.fullscreenEnabled) $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); else $('full').hidden = true;
  // ---- weather, sound, map, picture
  for (const k of ['mist', 'rain']) $(k).onclick = () => { want[k] = want[k] ? 0 : 1; $(k).setAttribute('aria-pressed', !!want[k]); if (here === 'assembly') say(ALL.find(p => p.id === here)); };
  $('sound').onclick = async () => { const on = !sound.on; try { if (on) await sound.start(); else sound.stop(); } catch { return; } $('sound').setAttribute('aria-pressed', sound.on); };
  for (const d of ['map', 'photo']) { $(d + '-close').onclick = () => $(d).close(); $(d).addEventListener('click', e => { if (e.target === $(d)) $(d).close(); }); }
  let paper = null; const chart = () => { // the map is a picture of the model itself, by daylight
    const c = copyTime(sky.cur), w = { ...sky.weather }; blendTime(sky.cur, TIMES.noon, TIMES.noon, 1); sky.weather.mist = sky.weather.rain = 0; sky.apply(); sky.follow(-78, 90, 330, true); rain.tick(1, 1, 99);
    paper = plan(renderer, scene, [sky.dome, stuff.night, grass.mesh, shade.mesh, life.flies, life.birds, life.kites, rain.drops], phone ? 768 : 1200); blendTime(sky.cur, c, c, 1); Object.assign(sky.weather, w); sky.apply(); $('plan').prepend(paper.canvas);
    for (const p of PLACES.filter(p => p.label && p.id !== 'assembly' && p.id !== 'cricket')) { const b = document.createElement('button'), [x, y] = paper.from(...(p.map || p.label)); b.type = 'button'; b.append(Object.assign(document.createElement('span'), { textContent: p.name })); b.title = p.name; b.setAttribute('aria-label', p.name); b.dataset.id = p.id; b.style.left = Math.min(95, x * 100) + '%'; b.style.top = y * 100 + '%'; b.onclick = e => { e.stopPropagation(); $('map').close(); stop(); go(p); }; $('plan').append(b); }
  };
  const spot = () => { if (!$('map').open) return; const [x, y] = paper.from(ctl.pos.x, ctl.pos.y), k = v => Math.min(98.5, Math.max(1.5, v * 100)); $('me').style.left = k(x) + '%'; $('me').style.top = k(y) + '%'; $('me').style.transform = `rotate(${-ctl.az}rad)`; };
  const names = () => { // where two names would touch, the less important one keeps only its dot
    const all = [...$('plan').querySelectorAll('button')], rank = ['beel', 'eidgah', 'college', 'tennis', 'stadium', 'gate', 'zoo-gate', 'minar', 'field', 'girls', 'lake', 'kids', 'bhasha', 'shoili', 'bijoy'], at = b => { const i = rank.indexOf(b.dataset.id); return i < 0 ? 99 : i; }, kept = []; all.forEach(b => b.classList.remove('dot'));
    for (const b of all.sort((a, c) => at(a) - at(c))) { const r = b.firstChild.getBoundingClientRect(); if (kept.some(k => r.left < k.right + 3 && r.right > k.left - 3 && r.top < k.bottom + 7 && r.bottom > k.top - 7)) b.classList.add('dot'); else kept.push(r); }
  };
  $('open-map').onclick = () => { stop(); if (!paper) chart(); $('map').showModal(); names(); spot(); }; addEventListener('resize', () => { if ($('map').open) names(); });
  $('plan').onclick = e => { const b = $('plan').getBoundingClientRect(), [x, y] = paper.to((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height), f = look(ctl.az, 0); $('map').close(); stop(); mark(''); $('caption').classList.remove('on'); let clear = true; for (let a = 0; a < 6.28; a += .5) for (const r of [0, .8, 1.6]) if (ground.solid(x + r * Math.cos(a), y + r * Math.sin(a), 1.2)) clear = false;
    if (clear) ctl.fly({ at: [x + f.x * 4, y + f.y * 4, ground.floor(x, y) + 1.6], az: ctl.az * 180 / Math.PI, el: 1, dist: 4 }, () => { ctl.walking = true; }); else ctl.fly({ at: [x, y, 8], az: ctl.az * 180 / Math.PI, el: 32, dist: reach(52) }); };
  let link = '', blob = null; $('save').hidden = false;
  $('snap').onclick = async () => {
    const p = ALL.find(q => q.id === here), when = HOURS.find(h => h[0] === hour)[1], sort = [want.mist && 'কুয়াশা', want.rain && 'বৃষ্টি'].filter(Boolean); post.render(sky.look); const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); sound.shutter();
    const line = [p && p.id !== 'campus' && p.name, when, ...sort].filter(Boolean).join(', '); blob = await print(c, 'পুলিশ লাইন্স স্কুল অ্যান্ড কলেজ, রংপুর', line); if (link) URL.revokeObjectURL(link); link = URL.createObjectURL(blob); $('shot').src = link; $('shot').alt = `ক্যাম্পাসের ছবি: ${line}`; $('how').textContent = 'সেভ না হলে ছবিটা চেপে ধরুন, বা ডান ক্লিক করুন'; $('photo').showModal();
  };
  $('save').onclick = () => { const a = document.createElement('a'); a.href = link; a.download = 'plscr-campus.jpg'; document.body.append(a); a.click(); a.remove(); };
  addEventListener('hashchange', () => { const p = ALL.find(q => '#' + q.id === location.hash); if (p) { stop(); go(p); } });
  if (phone) $('hint').textContent = 'জয়স্টিক টেনে হাঁটুন। দুই আঙুল ফাঁক করলে সেখানেই কাছে যাবে';
  addEventListener('keydown', () => document.body.classList.add('keys'), true); addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
  // ---- frames
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75), size = ''; const fit = () => { const w = innerWidth, h = innerHeight, s = `${w} ${h} ${ratio}`; if (s === size) return; size = s; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); post.size(Math.round(w * ratio), Math.round(h * ratio)); camera.aspect = w / h; camera.fov = w < h ? 54 : 43; camera.updateProjectionMatrix(); };
  fit(); addEventListener('resize', fit); setHour('morning', true); const first = ALL.find(q => '#' + q.id === location.hash) || PLACES[0]; ctl.centreDist = first.dist; { const f = look(first.az * Math.PI / 180, first.el * Math.PI / 180); ctl.az = first.az * Math.PI / 180; ctl.pitch = first.el * Math.PI / 180; ctl.pos.set(...first.at).addScaledVector(f, -far(first)); ctl.apply(); }
  mark(first.id); post.render(sky.look); performance.mark('ready');
  let last = performance.now(), slow = 0, quick = 0, idle = 0, raised = -1e9, top = ratio, clouds = 0;
  const frame = now => {
    requestAnimationFrame(frame); const gap = now - last; if (idle > 40 && gap < 30) return; last = now; const dt = Math.min(.2, gap / 1000);
    if (tour?.drift && !ctl.calm) { ctl.pivot.copy(look(ctl.az, ctl.pitch)).multiplyScalar(ctl.centreDist).add(ctl.pos); ctl.spin[0] = .012; }
    const be = held(); if (present !== be) { present = be > present ? Math.min(1, present + dt / 1.6) : Math.max(0, present - dt / 1.6); crowd.here(present); sky.sun.shadow.needsUpdate = true; }
    let sway = false; for (const k of ['mist', 'rain']) if (sky.weather[k] !== want[k]) { sway = true; const s = ctl.calm ? 1 : dt / 2.6; sky.weather[k] = want[k] > sky.weather[k] ? Math.min(1, sky.weather[k] + s) : Math.max(0, sky.weather[k] - s); } WIND.gust.value = 1 + sky.weather.rain * 1.1;
    const busy = ctl.update(dt) || shift || sway || present !== be; idle = busy ? 0 : idle + 1; sky.U.t.value += ctl.calm ? 0 : dt; WIND.t.value += ctl.calm ? 0 : dt;
    if (shift) { shift.t = Math.min(1, shift.t + dt / 2.4); blendTime(sky.cur, shift.a, shift.b, shift.t * shift.t * (3 - 2 * shift.t)); sky.apply(); if (shift.n++ % 5 && shift.t < 1) sky.sun.shadow.needsUpdate = false; else sky.reflect(); lights(); if (shift.t >= 1) shift = null; }
    else if (sway) { sky.apply(); if (clouds++ % 6 && (sky.weather.mist !== want.mist || sky.weather.rain !== want.rain)) sky.sun.shadow.needsUpdate = false; else sky.reflect(); }
    shade.light(sky.look.sun, .62 * Math.min(1, sky.sun.intensity / 3)); shade.begin(); if (!ctl.calm) { wave(stuff.flags, sky.U.t.value); for (const c of stuff.fleet) { const u = c.userData; u.y = (u.y ?? c.position.y) + u.d * u.v * dt; u.x ??= c.position.x; if (u.y > 575) u.y = -300; if (u.y < -300) u.y = 575; const q = bend(u.x, u.y); c.position.x = q[0]; c.position.y = q[1]; c.rotation.z = (u.d > 0 ? Math.PI / 2 : -Math.PI / 2) + q[2]; } } for (const c of stuff.fleet) shade.thing(c.position.x, c.position.y, c.rotation.z, c.userData.l, c.userData.w, c.userData.h);
    const near = Math.max(0, Math.min(1, (16 - ctl.pos.z) / 8)); grass.mesh.visible = near > 0; if (near) { const f = look(ctl.az, ctl.pitch); grass.U.focus.value.set(ctl.pos.x + f.x * 6, ctl.pos.y + f.y * 6); grass.U.grow.value = near; }
    stuff.shine(sky.cur.lamps ** 3, ctl.pos, look(ctl.az, ctl.pitch), Math.min(40, ctl.centreDist)); surf.water.userData.t.value += ctl.calm ? 0 : dt; animals.group.visible = Math.hypot(ctl.pos.x - 140, ctl.pos.y + 20) < 420; const T0 = sky.U.t.value, dm = ctl.calm ? 0 : dt; animals.tick(ctl.calm ? 0 : T0); road.tick(T0, dm, shade); town.rain(want.rain ? 1 : 0); town.tick(T0, dm, ctl.pos, shade); fair.tick(ctl.calm ? 0 : T0, ctl.pos); shade.end(); if (leafs(ctl.pos)) sky.sun.shadow.needsUpdate = true; if (iron.tick(ctl.pos)) sky.sun.shadow.needsUpdate = true;
    rain.tick(ratio, sky.cur.day, ctl.pos.z, ctl.calm); life.tick(ctl.calm ? 0 : T0, hour, ratio); sound.tick(dt, { day: sky.cur.day, rain: sky.weather.rain, mist: sky.weather.mist, eye: ctl.pos, side: ctl.az + (ctl.pos.x < 63 ? Math.PI / 2 : -Math.PI / 2) });
    if (present > 0) { const h = camera.fov * Math.PI / 360; if (crowd.sort(ctl.pos, ctl.az, ctl.pitch, Math.atan(Math.tan(h) * camera.aspect)) && ctl.pos.z < 30) sky.sun.shadow.needsUpdate = true; } { const d = Math.min(ctl.centreDist, ctl.pos.z * 3 + 60), f = look(ctl.az, ctl.pitch), g = d * .8; sky.follow(ctl.pos.x + f.x * g, ctl.pos.y + f.y * g, 14 + d * .85); } renderer.toneMappingExposure = sky.look.exposure; post.render(sky.look); labels();
    // sharpness follows the computer: down when frames come late, up again when there is room
    if (busy && gap < 160) {
      if (gap > 34) slow++; else if (gap < 19) quick++;
      if (slow > 14) { if (now - raised < 5000) top = ratio * .9; if (ratio <= .72) { if (post.main.samples > 2) post.samples(2); else if (post.shade) post.shade = false; else post.samples(0); } ratio = Math.max(.7, ratio * .82); slow = quick = 0; fit(); }
      else if (quick > 200) { slow = quick = 0; if (ratio < top) { ratio = Math.min(top, ratio * 1.2); raised = now; fit(); } }
    }
  };
  requestAnimationFrame(frame); $('wait').classList.add('gone'); $('hint').classList.add('on'); setTimeout(() => $('hint').classList.remove('on'), 16000); say(first); document.body.classList.add('ready');
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') window.view = { want, sound, life, rain, plan: () => paper, bare: () => { for (const i of ['hint', 'caption', 'dock', 'stick', 'lift', 'side']) $(i).style.display = 'none'; }, eye: (x, y, z, az, pit) => { const c = ctl; c.flight = null; c.spin = [0, 0]; c.slide = [0, 0]; c.zoom = 0; c.az = az * Math.PI / 180; c.pitch = -pit * Math.PI / 180; c.pos.set(x, y, z); c.centreDist = 20; c.apply(); }, post, ground, animals, road, town, near: (at, az, el, dist) => { ctl.fly({ at, az, el, dist }); for (let i = 0; i < 90; i++) ctl.update(.05); }, jump: id => { go(ALL.find(p => p.id === id)); for (let i = 0; i < 90; i++) ctl.update(.05); }, stuff, crowd, grass, surf, ctl, renderer, scene, camera, sky, setHour, go, PLACES, T };
}
start().catch(e => { console.error(e); $('doing').textContent = 'ক্যাম্পাসটা লোড হলো না। পেজটা আবার খুলে দেখুন।'; });
