// 小红书小工具壳（普通脚本，容器 CSP 不允许内联脚本，所以单独放一个文件，必须在 game.js 之前加载）。
(function () { 'use strict'; window.__RLP_ERRORS = []; window.__RLP_CAPTURE = true;
  var box = document.getElementById('rot'); var BOOT_KEY = 'rlp3d.boot'; window.__RLP_LITE = false; try {
    var bootNow = Date.now(), bootRaw = localStorage.getItem(BOOT_KEY), bootSt = bootRaw ? JSON.parse(bootRaw) : null;
    var bootN = bootSt && !bootSt.done && bootNow - bootSt.t < 30000 ? bootSt.n : 0; window.__RLP_LITE = bootN >= 2;
    localStorage.setItem(BOOT_KEY, JSON.stringify({ t: bootNow, n: bootN + 1, done: false })); } catch (e) {  }
  window.__RLP_BOOT_DONE = function () {
    try { localStorage.setItem(BOOT_KEY, JSON.stringify({ t: Date.now(), n: 0, done: true })); } catch (e) {  } };
  var banner = null, bannerTimer = 0;
  function showError(msg) { try { if (!banner) { banner = document.createElement('div'); banner.className = 'rlp-err';
        banner.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); banner.classList.remove('show'); });
        box.appendChild(banner); }
      banner.textContent = '出错了：' + String(msg).slice(0, 140) + '（点这里关闭）'; banner.classList.add('show');
      clearTimeout(bannerTimer); bannerTimer = setTimeout(function () { banner.classList.remove('show'); }, 15000);
    } catch (e) {  }
  }
  window.addEventListener('error', function (e) { var message = String(e.message || (e.error && e.error.message) || e);
    window.__RLP_ERRORS.push({ type: 'error', message: message, stack: e.error && e.error.stack, source: e.filename, line: e.lineno });
    showError(message); }); window.addEventListener('unhandledrejection', function (e) { var r = e.reason;
    var message = String((r && r.message) || r);
    window.__RLP_ERRORS.push({ type: 'unhandledrejection', message: message, stack: r && r.stack }); showError(message); });
  var lastFrame = performance.now();
  function tick() { return new Promise(function (resolve) { var done = false;
      function fin() { if (!done) { done = true; resolve(); } }
      if (performance.now() - lastFrame < 80) { setTimeout(fin, 0); return; }
      if (window.requestAnimationFrame) requestAnimationFrame(function () { lastFrame = performance.now(); setTimeout(fin, 0); });
      setTimeout(fin, 100); }); }
  window.__RLP_STAGE = function (text) { var b = document.getElementById('boot');
    if (b && text && !b.classList.contains('error')) b.textContent = text; return tick(); };
  window.__RLP_WARM = function (engine, world) { var zones = world && world.zones;
    if (!zones || !engine || typeof engine.render !== 'function' || !engine.renderer) return Promise.resolve();
    var stage = window.__RLP_STAGE || function () { return Promise.resolve(); }; var info = engine.renderer.info;
    var programs = info && info.programs ? info.programs.length : 0; var gl = null;
    try { gl = engine.renderer.getContext ? engine.renderer.getContext() : null; } catch (e) { gl = null; }
    var ids = Object.keys(zones); var order = ids.indexOf('exterior') >= 0 ? ['exterior'] : [];
    for (var i = 0; i < ids.length; i++) if (ids[i] !== 'exterior') order.push(ids[i]); var plan = [];
    for (var n = 0; n < order.length; n++) { var id = order[n], zone = zones[id];
      if (!zone || typeof zone.traverse !== 'function') continue; var nodes = [], groups = [], byMat = Object.create(null);
      zone.traverse(function (o) {
        var rec = { o: o, vis: o.visible, fc: o.frustumCulled, render: !!(o.isMesh || o.isLine || o.isPoints || o.isSprite) };
        nodes.push(rec); if (!rec.render) return; var mats = Array.isArray(o.material) ? o.material : [o.material];
        var key = mats.map(function (x) { return x ? x.uuid : '-'; }).join(','); var grp = byMat[key];
        if (!grp) { grp = byMat[key] = []; groups.push(grp); }
        grp.push(rec); });
      if (groups.length) plan.push({ id: id, zone: zone, vis: zone.visible, nodes: nodes, groups: groups }); }
    if (!plan.length) return Promise.resolve(); var total = 0;
    for (var t = 0; t < plan.length; t++) total += plan[t].groups.length;
    var pi = 0, gi = 0, done = 0, lastYield = performance.now(), restored = false;
    function showGroup(p, grp) { for (var a = 0; a < p.nodes.length; a++) { var rec = p.nodes[a]; if (!rec.render) continue;
        rec.o.visible = (p.id === 'exterior' && rec.o.name === 'lake') ? rec.vis : false; }
      for (var b = 0; b < grp.length; b++) { var e = grp[b]; e.o.visible = true; e.o.frustumCulled = false;
        var up = e.o.parent; while (up && up !== p.zone) { up.visible = true; up = up.parent; }
      }
    }
    function showZone(p) { for (var z = 0; z < plan.length; z++) plan[z].zone.visible = plan[z] === p; }
    function restore() { if (restored) return; restored = true; for (var z = 0; z < plan.length; z++) { var p = plan[z];
        for (var k = 0; k < p.nodes.length; k++) { p.nodes[k].o.visible = p.nodes[k].vis;
          p.nodes[k].o.frustumCulled = p.nodes[k].fc; }
        p.zone.visible = p.vis; }
    }
    function waitGpu(gl) { return new Promise(function (resolve) {
        if (!gl || typeof gl.fenceSync !== 'function') { resolve(); return; }
        var s = null; try { s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) { resolve(); return; }
          gl.flush(); } catch (e) { if (s) { try { gl.deleteSync(s); } catch (e2) {  } }
          resolve(); return; }
        var start = performance.now(), done = false;
        function fin() { if (done) return; done = true; try { gl.deleteSync(s); } catch (e) {  }
          resolve(); }
        function poll() { if (done) return; var signaled = false;
          try { signaled = gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED; } catch (e) { signaled = true; }
          if (signaled || performance.now() - start > 20000) { fin(); return; }
          setTimeout(poll, 16); }
        setTimeout(poll, 16); }); }
    function renderGroup(p, grp) { var before = info && info.programs ? info.programs.length : 0; showGroup(p, grp);
      var renderStart = performance.now(); engine.render(); var renderMs = performance.now() - renderStart; done++;
      var after = info && info.programs ? info.programs.length : before; if (after > before) programs = after; gi++;
      if (gi >= p.groups.length) { pi++; gi = 0; }
      var now = performance.now(); if (after > before || renderMs > 25) return 'wait';
      if (now - lastYield < 25) return 'continue'; return 'yield'; }
    function yieldStep() { var text = '准备画面 ' + done + '/' + total + '…';
      if (programs) text = '准备画面 ' + done + '/' + total + '（已编译 ' + programs + ' 个程序）…';
      return stage(text).then(function () { lastYield = performance.now(); return step(); }); }
    function afterCompileWait(p, grp) { var next = renderGroup(p, grp);
      if (next === 'wait') return waitGpu(gl).then(yieldStep); if (next === 'continue') return step(); return yieldStep(); }
    function step() { for (;;) { if (pi >= plan.length) return Promise.resolve(); var p = plan[pi], grp = p.groups[gi];
        if (gi === 0) showZone(p); var before = info && info.programs ? info.programs.length : 0; if (engine.camera) {
          for (var c = 0; c < grp.length; c++) {
            try { engine.renderer.compile(grp[c].o, engine.camera, engine.scene); } catch (e) {  }
          }
        }
        var afterCompile = info && info.programs ? info.programs.length : before;
        if (afterCompile > before) programs = afterCompile;
        if (afterCompile > before) return waitGpu(gl).then(function () { return afterCompileWait(p, grp); });
        var next = renderGroup(p, grp); if (next === 'continue') continue;
        if (next === 'wait') return waitGpu(gl).then(yieldStep); return yieldStep(); }
    }
    try { return step().then(restore, function (err) { restore(); throw err; }); } catch (err) { restore();
      return Promise.reject(err); } }; var noRot = !!window.__RLP_NOROT;
  var canRot = !noRot && new URLSearchParams(location.search).get('rot') !== '0';
  var S = window.__RLP_ROT = { rot: false, fw: window.innerWidth, fh: window.innerHeight };
  function layout() { var fw = window.innerWidth || document.documentElement.clientWidth || 0;
    var fh = window.innerHeight || document.documentElement.clientHeight || 0; if (!fw || !fh) return; S.fw = fw; S.fh = fh;
    S.rot = canRot && fh > fw; var padW = 0, padH = 0; try { var cs = window.getComputedStyle(box);
      padW = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      padH = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0); } catch (e) {  }
    var vw = (S.rot ? fh : fw) - padW, vh = (S.rot ? fw : fh) - padH; box.style.width = (vw + padW) + 'px';
    box.style.height = (vh + padH) + 'px'; box.style.setProperty('--rw', vw + 'px');
    box.style.setProperty('--rh', vh + 'px'); var sw = Math.min(vw, vh * 1.77778), sh = Math.min(vw * 0.5625, vh);
    box.style.setProperty('--sw', sw + 'px'); box.style.setProperty('--sh', sh + 'px');
    box.style.setProperty('--fs', (sw / 80) + 'px');
    box.style.transform = S.rot ? 'translateX(' + fw + 'px) rotate(90deg)' : 'none'; }
  layout(); window.addEventListener('resize', layout); window.addEventListener('orientationchange', layout);
  window.addEventListener('pageshow', layout); window.addEventListener('load', layout);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', layout); var relayouts = 0;
  var relayoutTimer = setInterval(function () { layout(); if (++relayouts >= 20) clearInterval(relayoutTimer); }, 300);
  function mapEventProto(proto) { if (!proto) return;
    var gx = Object.getOwnPropertyDescriptor(proto, 'clientX'), gy = Object.getOwnPropertyDescriptor(proto, 'clientY');
    if (!gx || !gx.get || !gy || !gy.get) return; var rx = gx.get, ry = gy.get;
    var virtX = function () { return ry.call(this); }; var virtY = function () { return S.fw - rx.call(this); };
    [['clientX', virtX], ['clientY', virtY], ['pageX', virtX], ['pageY', virtY], ['x', virtX], ['y', virtY]].forEach(function (p) {
      var d = Object.getOwnPropertyDescriptor(proto, p[0]); if (!d || !d.get) return; var orig = d.get, fn = p[1];
      Object.defineProperty(proto, p[0], { configurable: true, enumerable: d.enumerable, get: function () { return S.rot ? fn.call(this) : orig.call(this); } });
    }); }
  if (!noRot) { mapEventProto(window.MouseEvent && MouseEvent.prototype); mapEventProto(window.Touch && Touch.prototype); }
  if (!noRot) { var gbcr = Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect = function () {
      var r = gbcr.call(this); if (!S.rot || !box.contains(this)) return r;
      var x = r.top, y = S.fw - r.right, w = r.height, h = r.width;
      return typeof DOMRect === 'function' ? new DOMRect(x, y, w, h) : { x: x, y: y, left: x, top: y, right: x + w, bottom: y + h, width: w, height: h }; }; }
  var diag = null, diagOn = false, diagTimer = 0, taps = [], lastDown = '还没点过', fps = 0, fpsN = 0, fpsT = 0;
  function gpuInfo() { try { var e = window.RLP && window.RLP.ctx && window.RLP.ctx.engine;
      var gl = e && e.renderer && e.renderer.getContext(); if (!gl) return '还没有';
      var dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return gl.getParameter(gl.VERSION) + ' | ' + (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) +
        ' | 并行编译' + (gl.getExtension('KHR_parallel_shader_compile') ? '有' : '没有');
    } catch (err) { return '读取失败：' + err.message; }
  }
  function diagText() { var e = window.RLP && window.RLP.ctx && window.RLP.ctx.engine; var errs = window.__RLP_ERRORS;
    return [
      '窗口 ' + window.innerWidth + '×' + window.innerHeight + ' @' + (window.devicePixelRatio || 1) + (S.rot ? '（画面已转 90°）' : '（没转）'),
      '触点 ' + (navigator.maxTouchPoints || 0) + ' | 粗指针 ' + (window.matchMedia ? matchMedia('(pointer: coarse)').matches : '?') +
        ' | 核数 ' + (navigator.hardwareConcurrency || '?') + ' | 内存 ' + (navigator.deviceMemory || '?') + 'G',
      'GL ' + gpuInfo(), '启动(ms) ' + JSON.stringify((window.RLP && window.RLP.bootTimes) || '还没启动完'),
      '帧率 ' + fps + ' | 像素比 ' + (e ? e.pixelRatio : '?') + ' | 绘制 ' + (e ? e.lastDrawCalls : '?') + ' 次 ' + (e ? Math.round(e.lastTriangles / 1000) : '?') + 'k 三角形',
      '模式 ' + (window.__RLP_LITE ? '轻量（上几次启动没走完，已关阴影 / 倒影，像素比 1）' : '正常'),
      '声音 ' + (window.__RLP_AUDIO ? window.__RLP_AUDIO.summary() : '音频脚本没加载'), '最近一次按下 ' + lastDown,
      '报错 ' + errs.length + ' 条' + (errs.length ? '：' + errs[errs.length - 1].message : ''), navigator.userAgent,
    ].join('\n'); }
  function diagFrame() { if (!diagOn) return; fpsN++; var now = performance.now();
    if (now - fpsT >= 1000) { fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; }
    requestAnimationFrame(diagFrame); }
  function toggleDiag() { if (!diag) { diag = document.createElement('pre'); diag.className = 'rlp-diag';
      diag.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); toggleDiag(); }); box.appendChild(diag); }
    diagOn = !diagOn; diag.classList.toggle('show', diagOn); clearInterval(diagTimer); if (diagOn) {
      fps = 0; fpsN = 0; fpsT = performance.now(); requestAnimationFrame(diagFrame); diag.textContent = diagText();
      diagTimer = setInterval(function () { diag.textContent = diagText(); }, 500); }
  }
  window.addEventListener('pointerdown', function (ev) { try { var t = ev.target;
      var cls = t && typeof t.className === 'string' ? t.className.split(' ')[0] : '';
      lastDown = ev.pointerType + ' (' + Math.round(ev.clientX) + ',' + Math.round(ev.clientY) + ') ' + (t && t.tagName ? t.tagName.toLowerCase() : '?') + (cls ? '.' + cls : '');
      if (ev.clientX < 100 && ev.clientY < 100) { var now = Date.now(); taps.push(now);
        taps = taps.filter(function (x) { return now - x < 2000; }); if (taps.length >= 5) { taps = []; toggleDiag(); }
      }
    } catch (e) {  }
  }, true); })();
