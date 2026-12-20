// 小红书专用：离线探测客户端版本，统一管理短振 / 长振和频率。由 build.py 在 game.js 前加载。
(function () { 'use strict'; var api = window.__XHS = window.__XHS || {}; if (api.haptic) return; var clientVersion = null;
  function readVersion(options) { var env = options && options.miniToolEnv; var value = env && env.buildVersion;
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    if (!/^[1-9]\d{6,}$/.test(String(value))) return null; var number = Number(value);
    return Number.isSafeInteger(number) ? Math.floor(number / 1000) : null; }
  function miniTool(minimum, method) { try { var mt = window.xhs && window.xhs.miniTool;
      return clientVersion !== null && clientVersion >= minimum && mt && typeof mt[method] === 'function' ? mt : null;
    } catch (err) { return null; }
  }
  var ready = new Promise(function (resolve) { var finished = false, timer = null;
    function finish(value) { if (finished) return; finished = true; clearTimeout(timer); clientVersion = value;
      resolve(value); }
    try { var xhs = window.xhs; var syncVersion = readVersion(xhs && xhs.launchOptions);
      if (syncVersion !== null) { finish(syncVersion); return; }
      var mt = xhs && xhs.miniTool; if (!mt || typeof mt.getLaunchOptions !== 'function') { finish(null); return; }
      timer = setTimeout(function () { finish(null); }, 1500);
      Promise.resolve(mt.getLaunchOptions()).then(function (options) { finish(readVersion(options));
      }).catch(function () { finish(null); }); } catch (err) { finish(null); } });
  api.client = { ready: ready, miniTool: miniTool }; var lastShort = -Infinity, lastLong = -Infinity;
  var pending = null, shortTimer = null; var strength = { light: 1, medium: 2, heavy: 3 };
  function ignoreResult(value) { Promise.resolve(value).catch(function () {}); }
  function sendShort(type) { try { var mt = miniTool(9500, 'vibrateShort'); if (!mt) return; lastShort = Date.now();
      ignoreResult(mt.vibrateShort({ type: type })); } catch (err) {  }
  }
  api.haptic = {
    short: function (type) { try {
        if (!Object.prototype.hasOwnProperty.call(strength, type) || !miniTool(9500, 'vibrateShort')) return;
        var remaining = 80 - (Date.now() - lastShort); if (remaining <= 0) { sendShort(type); return; }
        if (type === 'light') return; if (!pending || strength[type] > strength[pending]) pending = type;
        if (shortTimer !== null) return; shortTimer = setTimeout(function () { shortTimer = null; var next = pending;
          pending = null; if (next) api.haptic.short(next); }, Math.max(1, remaining)); } catch (err) {  } },
    long: function () { try { var mt = miniTool(9500, 'vibrateLong'), now = Date.now();
        if (!mt || now - lastLong < 1000) return; lastLong = lastShort = now; clearTimeout(shortTimer); shortTimer = null;
        pending = null; ignoreResult(mt.vibrateLong()); } catch (err) {  }
    } }; document.addEventListener('click', function (event) { var node = event.target; while (node && node !== document) {
      if (node.tagName === 'BUTTON') { if (!node.disabled) api.haptic.short('light'); return; }
      node = node.parentNode; }
  }, true); })();
