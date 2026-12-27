// Camera movement. Zoom always goes towards whatever is under the pointer, anywhere on the campus.
import * as T from 'three';

const RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * t * (t * (6 * t - 15) + 10);
const NEAREST = .35, FARTHEST = 700, EDGE = 1120, CENTRE = new T.Vector3(4, 0, 0);
export const look = (az, el, o = new T.Vector3()) => o.set(-Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), -Math.sin(el));

export class Controls {
  constructor(camera, el, renderer, scene, hide = [], over = null) { // over: name tags that lie on top of the picture
    Object.assign(this, { over, camera, el, renderer, scene, hide, pos: new T.Vector3(0, -120, 60), az: 0, pitch: .4, spin: [0, 0], slide: [0, 0], zoom: 0, zoomAt: null, pivot: new T.Vector3(), centreDist: 100, flight: null, keys: new Set(), pointers: new Map(), calm: matchMedia('(prefers-reduced-motion: reduce)').matches, onUser: () => {}, lastPick: 0, stick: { x: 0, y: 0, z: 0 }, speed: new T.Vector3(), walking: false, ground: null });
    // a one-pixel picture of distances: it finds the point under the pointer
    this.rt = new T.WebGLRenderTarget(1, 1); this.px = new Uint8Array(4);
    this.probe = new T.ShaderMaterial({ side: T.DoubleSide,
      vertexShader: '#include <common>\nvarying float far1; void main(){\n#include <begin_vertex>\n#include <project_vertex>\nfar1 = -mvPosition.z; }',
      fragmentShader: 'varying float far1; void main(){ vec3 e = fract(clamp(far1 / 4000., 0., .9999) * vec3(1., 255., 65025.)); e.x -= e.y / 255.; e.y -= e.z / 255.; gl_FragColor = vec4(e, 1.); }' });
    this.listen();
  }
  apply() {
    const c = this.camera; c.position.copy(this.pos); c.up.set(0, 0, 1); c.lookAt(look(this.az, this.pitch).add(this.pos));
    const near = clamp(Math.min(this.centreDist, this.zoomAt ? this.pos.distanceTo(this.zoomAt) : 1e9, Math.max(this.pos.z, .4) * 2) * .12, .03, .8);
    if (Math.abs(near - c.near) > c.near * .15) { c.near = near; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  ray(x, y) { return new T.Vector3(x / this.el.clientWidth * 2 - 1, 1 - y / this.el.clientHeight * 2, .5).unproject(this.camera).sub(this.pos).normalize(); }
  pick(x, y) {
    const { renderer: r, scene, camera: c, el } = this; this.apply();
    const dir = this.ray(x, y), fwd = look(this.az, this.pitch), off = this.hide.filter(o => o.visible), rt = r.getRenderTarget(), a = r.getClearAlpha();
    off.forEach(o => { o.visible = false; }); c.setViewOffset(el.clientWidth, el.clientHeight, x, y, 1, 1); scene.overrideMaterial = this.probe; r.setClearAlpha(0); r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.readRenderTargetPixels(this.rt, 0, 0, 1, 1, this.px);
    r.setRenderTarget(rt); r.setClearAlpha(a); scene.overrideMaterial = null; c.clearViewOffset(); off.forEach(o => { o.visible = true; });
    const p = this.px, z = (p[0] / 255 + p[1] / 65025 + p[2] / 16581375) * 4000; let d = p[3] ? z / Math.max(.05, dir.dot(fwd)) : 0;
    if (!d || d > 1500) d = dir.z < -.02 ? Math.min(this.pos.z / -dir.z, 1500) : 60; // the sky: carry on in that direction
    return dir.multiplyScalar(d).add(this.pos);
  }
  user() { this.flight = null; this.onUser(); }
  // the joystick and the up and down buttons: x right, y forward, z up, each from -1 to 1
  push(x, y, z) { const J = this.stick, was = J.x || J.y || J.z; J.x = x; J.y = y; J.z = z; if ((x || y || z) && !was) { this.user(); this.walking = true; this.zoom = 0; this.slide = [0, 0]; } }
  get inside() { return this.walking && (this.pos.z < 7 || this.speed.lengthSq() > .01); } // looking round from where you stand
  // on foot the arrow keys walk like the joystick, so walls stop you there too
  get steer() {
    const J = this.stick, K = this.keys; if (!K.size || !this.walking || this.pos.z > 7) return J; const on = (...q) => q.some(n => K.has(n)) ? 1 : 0, x = on('arrowright', 'd') - on('arrowleft', 'a'), y = on('arrowup', 'w') - on('arrowdown', 's'), l = Math.hypot(x, y) || 1;
    return { x: J.x || x / l, y: J.y || y / l, z: J.z || on('e', 'pageup') - on('q', 'pagedown'), run: K.has('shift') };
  }
  move(dt) {
    const J = this.steer, V = this.speed; if (!(J.x || J.y || J.z) && V.lengthSq() < 1e-4) { V.set(0, 0, 0); return false; }
    const z = this.pos.z, v = clamp(3.4 + (z - 3) * .8, 3.4, 80) * (J.run ? 2 : 1), u = clamp(z * .75, 1.7, 48), c = Math.cos(this.az), n = Math.sin(this.az), k = 1 - Math.exp(-dt * 6);
    V.lerp(new T.Vector3((c * J.x - n * J.y) * v, (n * J.x + c * J.y) * v, J.z * u), k);
    const P = this.pos, was = P.clone(), G = this.ground, d = V.clone().multiplyScalar(dt), parts = Math.max(1, Math.ceil(Math.hypot(d.x, d.y) / .22)), stuck = G?.solid(P.x, P.y, P.z); d.divideScalar(parts);
    // when a post or an edge is in the way, slip past it if there is room beside it
    const slip = (a, b) => { const s = Math.abs(d[a]) * .8, p = v => { const q = { x: P.x, y: P.y }; q[a] += d[a] + Math.sign(d[a]) * .1; q[b] += v; return !G.solid(q.x, q.y, P.z); }; for (const v of [.25, -.25, .5, -.5, .75, -.75]) if (p(v)) { const q = { x: P.x, y: P.y }; q[b] += Math.sign(v) * s; if (!G.solid(q.x, q.y, P.z)) P[b] = q[b]; return; } };
    for (let i = 0; i < parts; i++) {
      if (stuck || !G?.solid(P.x + d.x, P.y, P.z)) P.x += d.x; else if (Math.abs(d.x) > Math.abs(d.y)) slip('x', 'y');
      if (stuck || !G?.solid(P.x, P.y + d.y, P.z)) P.y += d.y; else if (Math.abs(d.y) > Math.abs(d.x)) slip('y', 'x'); P.z += d.z;
    }
    // near the ground your eyes stay at eye height, also on steps
    this.afoot = !J.z && (z < 3 || this.afoot); if (this.afoot) { const e = (G ? G.floor(P.x, P.y) : .1) + 1.62; P.z += (Math.max(e, Math.min(P.z, e + .5)) - P.z) * (1 - Math.exp(-dt * 7)); }
    P.z = clamp(P.z, NEAREST, 420); const go = P.clone().sub(was); this.pivot.add(go); if (this.zoomAt) this.zoomAt.add(go); return true;
  }
  zoomTo(x, y, dz, point) { this.walking = this.afoot = false; // point: given when the pointer is on a name tag, so that its own building comes closer
    const now = performance.now(), moved = !this.zp || Math.hypot(x - this.zp[0], y - this.zp[1]) > 4;
    if (point) { this.zoomAt = point.clone(); this.zp = [x, y]; }
    else if (!this.zoomAt || moved || now - this.lastPick > 700) { this.zoomAt = this.pick(x, y); this.zp = [x, y]; }
    this.lastPick = now; this.zoom = clamp(this.zoom + dz, -3, 3); this.user(); this.onZoom?.();
  }
  fly(to, done) {
    this.walking = this.afoot = false; this.speed.set(0, 0, 0);
    const f = look(this.az, this.pitch), d0 = clamp(this.centreDist, 3, 260), end = { ...to, az: to.az * RAD, el: to.el * RAD };
    let turn = (end.az - this.az) % (2 * Math.PI); if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI;
    const a = f.multiplyScalar(d0).add(this.pos), b = new T.Vector3(...to.at), gap = a.distanceTo(b); this.spin = [0, 0]; this.slide = [0, 0]; this.zoom = 0; this.zoomAt = null;
    this.flight = { a, b, d0, d1: to.dist, az: this.az, turn, el: this.pitch, el1: end.el, bump: clamp(gap / 260, 0, .55), t: 0, time: this.calm ? .001 : clamp(1.5 + gap / 90 + Math.abs(turn) * .25, 1.6, 3.4), done };
  }
  closer(x, y) { const p = this.pick(x, y), d = clamp(this.pos.distanceTo(p) * .38, 1.2, 200); this.user(); this.centreDist = this.pos.distanceTo(p); this.fly({ at: p.toArray(), az: this.az / RAD, el: clamp(this.pitch / RAD, -10, 60), dist: d }); }
  update(dt) {
    let moving = !this.flight && this.move(dt); const k = 1 - Math.exp(-dt * 8.5), kz = 1 - Math.exp(-dt * 7);
    if (this.flight) {
      const F = this.flight; F.t = Math.min(1, F.t + dt / F.time); const e = ease(F.t), hill = Math.sin(Math.PI * e), d = Math.exp(Math.log(F.d0) + (Math.log(F.d1) - Math.log(F.d0)) * e) * (1 + F.bump * hill);
      this.az = F.az + F.turn * e; this.pitch = F.el + (F.el1 - F.el) * e + F.bump * .35 * hill; this.pos.lerpVectors(F.a, F.b, e).addScaledVector(look(this.az, this.pitch), -d); this.centreDist = d; this.pos.z = Math.max(NEAREST, this.pos.z);
      if (F.t >= 1) { this.flight = null; F.done?.(); } this.apply(); return true;
    }
    const s = this.centreDist, K = this.keys;
    if (K.size && !(this.walking && this.pos.z <= 7)) { const v = clamp(s * .55, 1.5, 70) * dt * (K.has('shift') ? 2.4 : 1), on = (...q) => q.some(n => K.has(n)); if (on('arrowleft', 'a')) this.slide[0] -= v; if (on('arrowright', 'd')) this.slide[0] += v; if (on('arrowup', 'w')) this.slide[1] += v; if (on('arrowdown', 's')) this.slide[1] -= v; const up = (on('e', 'pageup') ? 1 : 0) - (on('q', 'pagedown') ? 1 : 0); if (up) { this.pos.z = clamp(this.pos.z + up * v, NEAREST, 420); moving = true; } }
    if (Math.abs(this.spin[0]) + Math.abs(this.spin[1]) > 1e-5) {
      if (this.mode === 'look') this.pivot.copy(this.pos);
      const a = this.spin[0] * k, e = clamp(this.pitch + this.spin[1] * k, -60 * RAD, 89 * RAD) - this.pitch, v = this.pos.clone().sub(this.pivot);
      this.spin[0] -= a; this.spin[1] *= 1 - k; v.applyAxisAngle(new T.Vector3(0, 0, 1), a); this.az += a; v.applyAxisAngle(new T.Vector3(Math.cos(this.az), Math.sin(this.az), 0), -e); this.pitch += e; this.pos.copy(this.pivot).add(v); moving = true;
    }
    if (Math.abs(this.slide[0]) + Math.abs(this.slide[1]) > 1e-4) {
      const x = this.slide[0] * k, y = this.slide[1] * k, w = this.keys.size ? 1 : clamp((this.pitch / RAD - 8) / 20, 0, 1), c = Math.cos(this.az), n = Math.sin(this.az); this.slide[0] -= x; this.slide[1] -= y;
      const up = new T.Vector3(-n * Math.sin(this.pitch), c * Math.sin(this.pitch), Math.cos(this.pitch)), on = new T.Vector3(-n, c, 0).multiplyScalar(this.keys.size ? 1 : 1 / Math.max(.4, Math.sin(this.pitch)));
      const go = new T.Vector3(c, n, 0).multiplyScalar(x).addScaledVector(up.lerp(on, w), y); this.pos.add(go); this.pivot.add(go); if (this.zoomAt) this.zoomAt.add(go); moving = true;
    }
    if (Math.abs(this.zoom) > 1e-4 && this.zoomAt) {
      const dz = this.zoom * kz, v = this.pos.clone().sub(this.zoomAt), d = v.length(); this.zoom -= dz; const want = Math.max(NEAREST, d * Math.exp(-dz)); if (d <= NEAREST && dz > 0) this.zoom = 0;
      this.pos.copy(this.zoomAt).addScaledVector(v, want / (d || 1)); this.centreDist = clamp(this.centreDist * want / (d || 1), NEAREST, FARTHEST); moving = true;
    }
    if (moving) {
      const out = this.pos.clone().sub(CENTRE), d = out.length(); if (d > EDGE) this.pos.copy(CENTRE).addScaledVector(out, EDGE / d); this.pos.z = Math.max(NEAREST, this.pos.z);
      const now = performance.now(); if (now - (this.probed || 0) > 600) { this.probed = now; this.centreDist = clamp(this.pick(this.el.clientWidth / 2, this.el.clientHeight / 2).distanceTo(this.pos), NEAREST, FARTHEST); }
    }
    this.apply(); return moving || K.size > 0 || this.pointers.size > 0;
  }
  listen() {
    const e = this.el, P = this.pointers, at = v => { const r = e.getBoundingClientRect(); return [v.clientX - r.left, v.clientY - r.top]; };
    const pair = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    const drag = (dx, dy, point) => { const s = 2 * Math.tan(this.camera.fov * RAD / 2) * this.pos.distanceTo(point) / e.clientHeight; this.slide[0] -= dx * s; this.slide[1] += dy * s; };
    let tap = null, lastTap = null, from = null; const on = (type, act, o) => { for (const h of [e, this.over]) h?.addEventListener(type, act, o); };
    on('contextmenu', v => v.preventDefault());
    on('wheel', v => { v.preventDefault(); const unit = v.deltaMode === 1 ? 32 : v.deltaMode === 2 ? 400 : 1; this.zoomTo(...at(v), clamp(-v.deltaY * unit * (v.ctrlKey ? .01 : .0016), -.6, .6), v.target !== e && this.aim?.(v.target)); }, { passive: false });
    on('pointerdown', v => {
      const tag = v.target !== e; if (!tag) { e.focus({ preventScroll: true }); try { e.setPointerCapture(v.pointerId); } catch {} } const [x, y] = at(v); P.set(v.pointerId, { x, y }); this.user(); this.spin = [0, 0]; this.slide = [0, 0]; this.zoom = 0;
      if (P.size === 1) { const pan = v.button === 2 || v.button === 1 || v.shiftKey, look = !pan && this.inside; this.pivot = look ? this.pos.clone() : this.pick(x, y); this.mode = pan ? 'pan' : look ? 'look' : 'turn'; from = { x, y, tag }; tap = tag ? null : { x, y, t: performance.now() }; e.classList.add('held'); }
      else if (P.size === 2) { tap = null; const q = pair(); this.two = q; this.zoomAt = this.pick(q.x, q.y); this.pivot = this.zoomAt.clone(); }
    });
    on('pointermove', v => {
      const o = P.get(v.pointerId); if (!o) return; const [x, y] = at(v), dx = x - o.x, dy = y - o.y; o.x = x; o.y = y; if (tap && Math.hypot(x - tap.x, y - tap.y) > 6) tap = null; if (from?.tag && Math.hypot(x - from.x, y - from.y) > 6) { from.tag = false; try { e.setPointerCapture(v.pointerId); } catch {} }
      if (P.size === 1) { if (this.mode === 'pan') drag(dx, dy, this.pivot); else { const s = 2.9 / e.clientHeight; this.spin[0] -= dx * s; this.spin[1] += dy * s; } }
      else if (P.size === 2 && this.two) { const q = pair(); this.zoom += Math.log(q.d / (this.two.d || 1)); drag(q.x - this.two.x, q.y - this.two.y, this.zoomAt); this.two = q; this.onZoom?.(); }
    });
    const up = v => {
      if (!P.delete(v.pointerId)) return; if (P.size === 1) { this.two = null; const [q] = P.values(); this.mode = this.inside ? 'look' : 'turn'; this.pivot = this.inside ? this.pos.clone() : this.pick(q.x, q.y); } if (P.size) return; e.classList.remove('held');
      const now = performance.now(); if (tap && now - tap.t < 350) { if (lastTap && now - lastTap.t < 380 && Math.hypot(lastTap.x - tap.x, lastTap.y - tap.y) < 24) { this.closer(tap.x, tap.y); this.onZoom?.(); lastTap = null; } else lastTap = { ...tap, t: now }; }
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const names = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd', 'q', 'e', 'pageup', 'pagedown'];
    addEventListener('keydown', v => { const k = v.key.toLowerCase(); if (v.ctrlKey || v.metaKey || v.altKey || document.querySelector('dialog[open]')) return; if (names.includes(k)) { this.keys.add(k); this.user(); v.preventDefault(); } else if (k === 'shift') this.keys.size && this.keys.add(k); else if (k === '+' || k === '=') this.middle(.45); else if (k === '-') this.middle(-.45); });
    addEventListener('keyup', v => { this.keys.delete(v.key.toLowerCase()); if (![...this.keys].some(k => names.includes(k))) this.keys.clear(); }); addEventListener('blur', () => this.keys.clear());
  }
  middle(dz) { this.zoomTo(this.el.clientWidth / 2, this.el.clientHeight / 2, dz); }
}
