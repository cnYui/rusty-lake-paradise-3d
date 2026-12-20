// 小红书小工具：声音输出线路（普通脚本，在 game.js 之前加载；容器 CSP 不许内联脚本，所以单独一个文件）。
(function () { 'use strict'; var DEBUG = !!window.RLP_AUDIO_DEBUG; var forced = null;
  try { forced = new URLSearchParams(location.search).get('audioroute'); } catch (e) {  }
  var ua = navigator.userAgent || '';
  var isIOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  var hasSession = false; try { hasSession = !!navigator.audioSession; } catch (e) {  }
  var wantMedia = forced === 'media' || (forced !== 'direct' && (isIOS || hasSession)); var S = window.__RLP_AUDIO = {
    ctx: null, node: null, msd: null, media: null, route: '未接', direct: false, session: '无', playState: '-',
    taps: 0, level: 0, err: '', wantMedia: wantMedia, debug: DEBUG, summary: summary, };
  function noop() {}
  function short(e) { return String((e && (e.name || e.message)) || e).slice(0, 50); }
  function setSession() { try {
      if (navigator.audioSession) { navigator.audioSession.type = 'playback'; S.session = String(navigator.audioSession.type); }
    } catch (e) { S.err = '会话 ' + short(e); }
  }
  setSession();
  function goDirect(why) { if (S.direct || !S.ctx || !S.node) return; S.direct = true;
    try { S.node.connect(S.ctx.destination); } catch (e) {  }
    S.route = why ? '直连(' + why + ')' : '直连'; }
  function tryPlay() { var m = S.media; if (!m || !(m.paused || m.ended)) return; try { var p = m.play();
      S.playState = '请求中'; if (p && p.then) { p.then(function () { S.playState = '播放中'; }, function (e) {
          var n = e && e.name; if (n === 'NotAllowedError') { S.playState = '被拒(等点按)'; return; }
          if (n === 'AbortError') { S.playState = '被打断'; return; }
          S.playState = '失败 ' + short(e); goDirect('媒体流失败 ' + short(e)); }); } else S.playState = '播放中';
    } catch (e) { S.playState = '失败 ' + short(e); goDirect('媒体流失败 ' + short(e)); }
  }
  var primed = false;
  function prime(c) { if (primed) return; primed = true;
    try { var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {  }
  }
  var ENDS = { touchend: 1, pointerup: 1, click: 1, keydown: 1 };
  function onGesture(ev) { var c = S.ctx; if (ev && ENDS[ev.type]) S.taps++; if (!c) return;
    if (c.state !== 'running') { try { var p = c.resume(); if (p && p.catch) p.catch(noop); } catch (e) {  } }
    tryPlay(); if (ev && ENDS[ev.type]) prime(c); }
  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (n) { window.addEventListener(n, onGesture, true); });
  document.addEventListener('visibilitychange', function () { var c = S.ctx, m = S.media; if (document.hidden) {
      try { if (c && c.state === 'running') { var p = c.suspend(); if (p && p.catch) p.catch(noop); } } catch (e) {  }
      try { if (m && !m.paused) m.pause(); } catch (e) {  }
    } else { onGesture(null); } }); window.__RLP_AUDIO_OUT = function (ctx, node) {
    S.ctx = ctx; S.node = node; S.direct = false; S.msd = null; S.media = null; setSession();
    try { ctx.addEventListener('statechange', function () { if (ctx.state === 'running') tryPlay(); }); } catch (e) {  }
    var ok = false; if (wantMedia && ctx.createMediaStreamDestination && typeof Audio === 'function') { try {
        var msd = ctx.createMediaStreamDestination(); node.connect(msd); var m = new Audio();
        m.setAttribute('playsinline', ''); m.srcObject = msd.stream;
        m.addEventListener('error', function () { S.err = '媒体错误'; goDirect('媒体错误'); });
        S.msd = msd; S.media = m; S.route = '媒体流'; ok = true;
      } catch (e) { S.err = '媒体流 ' + short(e); S.msd = null; S.media = null; }
    }
    if (!ok) goDirect(wantMedia ? '媒体流创建失败' : ''); if (DEBUG) meter(ctx, node); tryPlay();
    if (ctx.state !== 'running') { try { var p = ctx.resume(); if (p && p.catch) p.catch(noop); } catch (e) {  } } };
  function gameAudio() { try { return window.RLP && window.RLP.ctx && window.RLP.ctx.audio; } catch (e) { return null; }
  }
  function summary() { var c = S.ctx, a = gameAudio(); var parts = [
      c ? c.state : '还没创建', S.route, S.media ? (S.media.paused ? '<audio>暂停' : '<audio>播放中') : '无<audio>',
      '会话 ' + S.session, '电平 ' + S.level.toFixed(3), '手势结束 ' + S.taps, ];
    if (a) parts.push((a.currentAmbience || '-') + '/' + (a.currentMusic || '-') + (a.muted ? ' 已静音' : ''));
    if (S.playState !== '-' && S.playState !== '播放中') parts.push('play ' + S.playState);
    if (S.err) parts.push('⚠ ' + S.err); return parts.join(' | '); }
  var meterRead = null;
  function meter(ctx, node) { try { var an = ctx.createAnalyser(); an.fftSize = 1024; node.connect(an);
      var buf = new Float32Array(an.fftSize); meterRead = function () { an.getFloatTimeDomainData(buf); var s = 0;
        for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i]; var rms = Math.sqrt(s / buf.length);
        S.level = Math.max(rms, S.level * 0.85); }; } catch (e) { S.err = '电平表 ' + short(e); }
  }
  if (DEBUG) { var bar = null; var mount = function () { if (bar) return; bar = document.createElement('div');
      bar.style.cssText = 'position:absolute;left:4px;bottom:4px;z-index:2147483647;pointer-events:none;' +
        'font:10px/1.4 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#fff;background:rgba(0,0,0,.6);' +
        'padding:2px 6px;border-radius:4px;max-width:92%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      (document.getElementById('rot') || document.body || document.documentElement).appendChild(bar); }; mount();
    setInterval(function () { if (meterRead) meterRead(); }, 100);
    setInterval(function () { mount(); bar.textContent = '♪ ' + summary(); }, 400); }
})();
