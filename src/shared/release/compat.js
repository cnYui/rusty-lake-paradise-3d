// 小红书小工具兼容垫片（普通脚本，必须最先加载，在 rotate.js / game.js 之前）。
(function () { 'use strict';
  function define(proto, name, fn) {
    if (!proto[name]) Object.defineProperty(proto, name, { value: fn, writable: true, configurable: true }); }
  if (!window.AbortController) window.AbortController = function () { this.signal = { aborted: false }; this.abort = function () { this.signal.aborted = true; }; };
  define(Element.prototype, 'replaceChildren', function () { this.textContent = ''; if (arguments.length) this.append.apply(this, arguments); });
  window.lowMemory = (navigator.deviceMemory || 4) <= 4;
  function flatten(arr, depth, out) { for (var i = 0; i < arr.length; i++) { if (!(i in arr)) continue; var v = arr[i];
      if (depth > 0 && Array.isArray(v)) flatten(v, depth - 1, out); else out.push(v); }
    return out; }
  define(Array.prototype, 'flat', function flat(depth) { var d = depth === undefined ? 1 : Number(depth);
    return flatten(this, d > 0 ? d : 0, []); }); define(Array.prototype, 'flatMap', function flatMap(fn, thisArg) {
    if (typeof fn !== 'function') throw new TypeError('flatMap 需要一个函数'); var out = [];
    for (var i = 0; i < this.length; i++) { if (!(i in this)) continue; var r = fn.call(thisArg, this[i], i, this);
      if (Array.isArray(r)) { for (var j = 0; j < r.length; j++) if (j in r) out.push(r[j]); } else out.push(r); }
    return out; }); if (typeof Promise === 'function') { define(Promise.prototype, 'finally', function (fn) {
      if (typeof fn !== 'function') return this.then(fn, fn); var C = this.constructor || Promise; return this.then(
        function (v) { return C.resolve(fn()).then(function () { return v; }); },
        function (e) { return C.resolve(fn()).then(function () { throw e; }); }
      ); }); }
  if (typeof Object.fromEntries !== 'function') { Object.defineProperty(Object, 'fromEntries', {
      value: function fromEntries(iterable) { if (iterable == null) throw new TypeError('fromEntries 需要一个可迭代对象');
        var list = Array.from(iterable), out = {}; for (var i = 0; i < list.length; i++) { var e = list[i];
          if (Object(e) !== e) throw new TypeError('fromEntries 的每一项都必须是 [键, 值]');
          Object.defineProperty(out, e[0], { value: e[1], writable: true, enumerable: true, configurable: true }); }
        return out; }, writable: true, configurable: true
    }); }
  if (typeof CanvasRenderingContext2D === 'function' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, radii) {
      var r = radii === undefined ? [0] : (Array.isArray(radii) ? radii.slice() : [radii]);
      if (!r.length || r.length > 4) throw new RangeError('roundRect: 半径个数必须是 1 到 4');
      r = r.map(function (v) { v = v && typeof v === 'object' ? v.x : v; v = Number(v) || 0; if (v < 0) throw new RangeError('roundRect: 半径不能是负数'); return v; });
      var tl, tr, br, bl; if (r.length === 1) { tl = tr = br = bl = r[0]; }
      else if (r.length === 2) { tl = br = r[0]; tr = bl = r[1]; }
      else if (r.length === 3) { tl = r[0]; tr = bl = r[1]; br = r[2]; }
      else { tl = r[0]; tr = r[1]; br = r[2]; bl = r[3]; }
      var t; if (w < 0) { x += w; w = -w; t = tl; tl = tr; tr = t; t = bl; bl = br; br = t; }
      if (h < 0) { y += h; h = -h; t = tl; tl = bl; bl = t; t = tr; tr = br; br = t; }
      var k = 1; if (tl + tr > 0) k = Math.min(k, w / (tl + tr)); if (bl + br > 0) k = Math.min(k, w / (bl + br));
      if (tl + bl > 0) k = Math.min(k, h / (tl + bl)); if (tr + br > 0) k = Math.min(k, h / (tr + br));
      if (k < 1) { tl *= k; tr *= k; br *= k; bl *= k; }
      this.moveTo(x + tl, y); this.lineTo(x + w - tr, y); this.arcTo(x + w, y, x + w, y + tr, tr);
      this.lineTo(x + w, y + h - br); this.arcTo(x + w, y + h, x + w - br, y + h, br); this.lineTo(x + bl, y + h);
      this.arcTo(x, y + h, x, y + h - bl, bl); this.lineTo(x, y + tl); this.arcTo(x, y, x + tl, y, tl); this.closePath(); };
  }
  try { var force = new URLSearchParams(location.search).get('flexgap') === '0'; var ok = false; if (!force) {
      var d = document.createElement('div');
      d.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;left:-99px;top:0;visibility:hidden;pointer-events:none';
      d.appendChild(document.createElement('div')); d.appendChild(document.createElement('div'));
      (document.body || document.documentElement).appendChild(d); ok = d.scrollHeight === 1; d.parentNode.removeChild(d); }
    if (!ok) document.documentElement.className += ' no-flexgap'; } catch (e) {  }
})();
