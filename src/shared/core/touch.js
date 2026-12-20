// 触屏输入（手机 / 平板）：
import { ui } from './ui.js';
const SLOP = 12; const STICK_ZONE = 0.42; const STICK_TRAVEL = 3.2; const ZERO = Object.freeze({ x: 0, y: 0 }); const tc = {
  active: false,
  canvas: null,
  el: null,
  knob: null,
  roaming: () => false, onActivate: null,
  stick: { id: null, ox: 0, oy: 0, x: 0, y: 0, on: false },
  look: { id: null, sx: 0, sy: 0, lx: 0, ly: 0, dx: 0, dy: 0, on: false }, };
function em() { const r = ui.stage ? ui.stage.getBoundingClientRect() : null; return (r && r.width / 80) || 16; }
function isTouch(ev) { return ev.pointerType === 'touch' || ev.pointerType === 'pen'; }
function releaseStick() { Object.assign(tc.stick, { id: null, x: 0, y: 0, on: false }); if (!tc.el) return;
  tc.el.classList.remove('on'); tc.el.style.left = tc.el.style.top = ''; tc.knob.style.transform = ''; }
function releaseLook() { Object.assign(tc.look, { id: null, dx: 0, dy: 0, on: false }); }
function setActive(on) { on = !!on; if (tc.active === on) return; tc.active = on; ui.stage?.classList.toggle('touch', on);
  releaseStick(); releaseLook(); if (on && tc.onActivate) tc.onActivate(); }
function onDown(ev) { if (!isTouch(ev)) return; setActive(true); const r = tc.canvas.getBoundingClientRect();
  const fx = (ev.clientX - r.left) / (r.width || 1); if (tc.stick.id === null && tc.roaming() && fx < STICK_ZONE) {
    Object.assign(tc.stick, { id: ev.pointerId, ox: ev.clientX, oy: ev.clientY, x: 0, y: 0, on: false }); return; }
  if (tc.look.id === null) {
    Object.assign(tc.look, { id: ev.pointerId, sx: ev.clientX, sy: ev.clientY, lx: ev.clientX, ly: ev.clientY, dx: 0, dy: 0, on: false });
  }
}
function onMove(ev) { const s = tc.stick; if (ev.pointerId === s.id) { const dx = ev.clientX - s.ox, dy = ev.clientY - s.oy;
    if (!s.on && Math.hypot(dx, dy) > SLOP) { s.on = true; const v = ui.vp.getBoundingClientRect();
      tc.el.style.left = `${s.ox - v.left}px`; tc.el.style.top = `${s.oy - v.top}px`; tc.el.classList.add('on'); }
    if (s.on) { const R = STICK_TRAVEL * em(); let x = dx / R, y = -dy / R; const m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      s.x = x; s.y = y; tc.knob.style.transform = `translate(${x * R}px, ${-y * R}px)`; }
    return; }
  const L = tc.look; if (ev.pointerId !== L.id) return;
  if (!L.on && Math.hypot(ev.clientX - L.sx, ev.clientY - L.sy) > SLOP) { L.on = true; L.lx = ev.clientX; L.ly = ev.clientY;
  }
  if (L.on) { L.dx += ev.clientX - L.lx; L.dy += ev.clientY - L.ly; L.lx = ev.clientX; L.ly = ev.clientY; }
}
function onUp(ev) { if (ev.pointerId === tc.stick.id) releaseStick(); if (ev.pointerId === tc.look.id) releaseLook(); }
export const touch = { SLOP, get active() { return tc.active; },
  get stick() { return tc.stick.on ? { x: tc.stick.x, y: tc.stick.y } : ZERO; }, get looking() { return tc.look.on; },
  takeLook() { const { dx, dy } = tc.look; tc.look.dx = 0; tc.look.dy = 0; return { dx, dy }; },
  init(engine, { roaming, onActivate } = {}) { tc.canvas = engine.canvas; if (roaming) tc.roaming = roaming;
    tc.onActivate = onActivate || null; const el = document.createElement('div'); el.className = 'stick';
    el.innerHTML = '<div class="ring"></div><div class="knob"></div>'; ui.vp.appendChild(el); tc.el = el;
    tc.knob = el.querySelector('.knob'); const c = tc.canvas; c.addEventListener('pointerdown', onDown);
    c.addEventListener('pointermove', onMove); c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', onUp);
    window.addEventListener('pointerdown', (ev) => { if (isTouch(ev)) setActive(true); }, true);
    window.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'mouse' && tc.active && (ev.movementX || ev.movementY)) setActive(false); }, true);
    window.addEventListener('blur', () => { releaseStick(); releaseLook(); });
    setActive(typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches); }, setActive, };
