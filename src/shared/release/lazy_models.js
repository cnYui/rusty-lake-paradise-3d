// 小红书离线模型脚本加载器：按章预载时才插入包内普通 script，Chrome 61 可用。
(function () { 'use strict'; var xhs = window.__XHS = window.__XHS || {}; var loading = {};
  function attempt(id) { return new Promise(function (resolve, reject) { var script = document.createElement('script');
      var timer = setTimeout(function () { finish(new Error('加载超时')); }, 15000);
      function finish(error) { clearTimeout(timer); script.onload = script.onerror = null;
        if (script.parentNode) script.parentNode.removeChild(script); if (error) reject(error); else resolve(); }
      script.onload = function () { finish(window.__RLP_MODELS && window.__RLP_MODELS[id] ? null : new Error('模型数据缺失')); };
      script.onerror = function () { finish(new Error('脚本加载失败')); }; script.src = './m_' + id + '.js';
      document.head.appendChild(script); }); }
  xhs.loadModelScript = function (id) { if (!/^[a-z]+$/.test(id)) return Promise.reject(new Error('模型名称无效：' + id));
    if (window.__RLP_MODELS && window.__RLP_MODELS[id]) return Promise.resolve(); if (!loading[id]) {
      loading[id] = attempt(id).catch(function () { return attempt(id); }).catch(function (error) { delete loading[id];
        throw new Error('人物模型 ./m_' + id + '.js 载入失败（已重试一次）：' + error.message); }); }
    return loading[id]; }; })();
