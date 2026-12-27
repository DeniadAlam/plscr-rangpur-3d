// The joystick on the left and the up and down buttons on the right.
const $ = id => document.getElementById(id);
export function pad(ctl) {
  const base = $('stick'), knob = $('knob'), now = { x: 0, y: 0, z: 0 }, send = () => ctl.push(now.x, now.y, now.z);
  let id = null; const show = () => { const r = base.clientWidth * .32; knob.style.transform = `translate(${(now.x * r).toFixed(1)}px,${(-now.y * r).toFixed(1)}px)`; base.classList.toggle('on', !!(now.x || now.y)); };
  const set = e => { const b = base.getBoundingClientRect(), r = b.width * .38; let x = (e.clientX - b.left - b.width / 2) / r, y = -(e.clientY - b.top - b.height / 2) / r; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const k = l < .12 ? 0 : 1; now.x = x * k; now.y = y * k; show(); send(); };
  const end = e => { if (e && e.pointerId !== id) return; id = null; now.x = now.y = 0; show(); send(); };
  base.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { base.setPointerCapture(id); } catch {} set(e); }); base.addEventListener('pointermove', e => { if (e.pointerId === id) set(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) base.addEventListener(t, end); base.addEventListener('contextmenu', e => e.preventDefault());
  // with the keyboard: arrow keys on the joystick
  const held = new Set(), dir = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }, keys = () => { let x = 0, y = 0; for (const k of held) { x += dir[k][0]; y += dir[k][1]; } const l = Math.hypot(x, y) || 1; now.x = x / l; now.y = y / l; show(); send(); };
  base.addEventListener('keydown', e => { if (dir[e.key]) { e.preventDefault(); e.stopPropagation(); held.add(e.key); keys(); } }); base.addEventListener('keyup', e => { if (held.delete(e.key)) keys(); }); base.addEventListener('blur', () => { held.clear(); if (id === null) { now.x = now.y = 0; show(); send(); } });
  for (const [name, z] of [['rise', 1], ['sink', -1]]) {
    const b = $(name), go = v => { now.z = v; b.classList.toggle('on', !!v); send(); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} go(z); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(t, () => now.z === z && go(0));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) go(z); } }); b.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') go(0); }); b.addEventListener('contextmenu', e => e.preventDefault());
  }
  addEventListener('blur', () => { held.clear(); now.x = now.y = now.z = 0; id = null; show(); send(); });
}
