// Engine: renderer + scene + camera + OutlineEffect + the game clock.
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';
import { bindClock } from './tween.js';
export class Engine { constructor(canvas) { this.canvas = canvas;
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    this.maxPixelRatio = Math.min(coarse ? 1.75 : 2, window.devicePixelRatio || 1);
    if (typeof window !== "undefined" && window.__RLP_LITE) this.maxPixelRatio = Math.min(this.maxPixelRatio, 1);
    this.minPixelRatio = Math.min(this.maxPixelRatio, coarse ? 0.75 : 1); this.pixelRatio = this.maxPixelRatio;
    this.autoQuality = !navigator.webdriver; this._perf = { frames: 0, slow: 0 };
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(this.pixelRatio); renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = !(typeof window !== "undefined" && window.__RLP_LITE);
    renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false; this.renderer = renderer;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#8f969a');
    this.camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.05, 4000); this.camera.position.set(0, 2, 10);
    this.outline = new OutlineEffect(renderer, {
      defaultThickness: 0.0045, defaultColor: [0.05, 0.05, 0.05], defaultAlpha: 1, defaultKeepAlive: true, });
    this.timeScale = 1; this.elapsed = 0; this.realElapsed = 0; this.frame = 0; this.renderEnabled = true;
    this.lastDrawCalls = 0; this.lastTriangles = 0; this.width = 1; this.height = 1; this._update = []; this._frame = [];
    this._render = []; this._failed = new WeakSet(); this._last = 0; this._raf = 0; this._running = false; bindClock(this);
    this._resize = this._resize.bind(this); this._loop = this._loop.bind(this); if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._resize()); this._ro.observe(canvas); }
    window.addEventListener('resize', this._resize); this._resize(); }
  onUpdate(fn) { return this._sub(this._update, fn); }
  onFrame(fn) { return this._sub(this._frame, fn); }
  onRender(fn) { return this._sub(this._render, fn); }
  _sub(list, fn) { list.push(fn); return () => { const i = list.indexOf(fn); if (i >= 0) list.splice(i, 1); }; }
  start() { if (this._running) return; this._running = true; this._last = this._startedAt = performance.now();
    this._raf = requestAnimationFrame(this._loop); }
  stop() { this._running = false; cancelAnimationFrame(this._raf); }
  step(dt) { this.frame++; this.elapsed += dt; this._call(this._update, dt, this.elapsed); }
  render() { const info = this.renderer.info; info.reset(); this.outline.render(this.scene, this.camera);
    this.lastDrawCalls = info.render.calls; this.lastTriangles = info.render.triangles;
    this._call(this._render, 0, this.realElapsed); }
  capture({ width = 0, type = 'image/jpeg', quality = 0.8 } = {}) { this.render(); const src = this.canvas;
    if (!width || width >= src.width) return src.toDataURL(type, quality); const c = document.createElement('canvas');
    c.width = width; c.height = Math.round((src.height / src.width) * width);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c.toDataURL(type, quality); }
  setPixelRatio(pr) { this.pixelRatio = Math.max(this.minPixelRatio, Math.min(this.maxPixelRatio, pr));
    this.renderer.setPixelRatio(this.pixelRatio); this.renderer.setSize(this.width, this.height, false); }
  _adaptQuality(now, frameMs) {
    if (!this.autoQuality || !this.renderEnabled || now - this._startedAt < 4000 || document.hidden || frameMs > 1000) return;
    const p = this._perf; p.frames++; p.ms = (p.ms || 0) + frameMs; if (frameMs > 26) p.slow++;
    if (p.frames < 90 && (p.ms < 2000 || p.frames < 5)) return; const slow = p.slow / p.frames;
    p.frames = p.slow = p.ms = 0;
    if (slow > 0.5 && this.pixelRatio > this.minPixelRatio) this.setPixelRatio(this.pixelRatio - 0.25); }
  _loop(now) { if (!this._running) return; this._raf = requestAnimationFrame(this._loop);
    this._adaptQuality(now, now - this._last); const realDt = Math.min(0.05, Math.max(0, (now - this._last) / 1000));
    this._last = now; const dt = realDt * this.timeScale; this.frame++; this.elapsed += dt; this.realElapsed += realDt;
    this._call(this._update, dt, this.elapsed); this._call(this._frame, realDt, this.realElapsed);
    if (this.renderEnabled) this.render(); }
  _call(list, a, b) { for (const fn of list.slice()) { try { fn(a, b); } catch (err) { if (!this._failed.has(fn)) {
          this._failed.add(fn); console.error('[engine] frame callback failed:', err); try {
            window.dispatchEvent(new ErrorEvent('error', { error: err, message: String(err && err.message || err) }));
          } catch {  }
        }
      }
    }
  }
  _resize() { const w = Math.max(1, Math.round(this.canvas.clientWidth || this.canvas.width || 1));
    const h = Math.max(1, Math.round(this.canvas.clientHeight || this.canvas.height || 1));
    if (w === this.width && h === this.height) return; this.width = w; this.height = h; this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this._running && this.renderEnabled) this.render(); }
}
