// 小红书专用：赞赏入口、每次容器会话一次的首页调用、关闭挽留。构建开关 RLP_XHS_REWARD 默认开启。
(function () { 'use strict'; var api = window.__XHS; if (!api || !api.client || api.reward) return;
  var SESSION_KEY = 'rlp3d.xhs.reward.home.v1';
  var homeAttempted = false, started = false, busy = false, lastCall = -Infinity, sequence = 0; var TIMEOUT = 5000;
  function available() { return api.client.miniTool(9533, 'rewardAuthor'); }
  function invoke() { try { var mt = available(), now = Date.now(); if (!mt || busy || now - lastCall < 800) return false;
      busy = true; lastCall = now; var current = ++sequence;
      function release() { if (sequence === current) busy = false; }
      var timer = setTimeout(release, TIMEOUT); try { Promise.resolve(mt.rewardAuthor()).then(function () {
          clearTimeout(timer); release(); }, function () { clearTimeout(timer); release(); });
      } catch (err) { clearTimeout(timer); release(); }
      return true; } catch (err) { return false; }
  }
  function homeOnce() { if (!available() || homeAttempted) return; homeAttempted = true; try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return; sessionStorage.setItem(SESSION_KEY, '1'); } catch (err) {  }
    invoke(); }
  function button(parent, className, onClick) { var btn = document.createElement('button'); btn.type = 'button';
    btn.className = className + ' xhs-reward-btn'; if (className === 'menu-link') { btn.setAttribute('aria-label','自愿赞赏');
            btn.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" style="vertical-align:middle;display:block"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M12 20.5C9.3 18.4 2.3 13.6 2.3 8.2C2.3 3 8.6 1.7 12 6.3C15.5 1.7 21.7 3 21.7 8.2C21.7 13.6 14.7 18.4 12 20.5Z"/></svg>';
          } else btn.textContent='自愿赞赏'; btn.addEventListener('click', function () {
      try { if (onClick) onClick(); invoke(); } catch (err) {  } }); parent.appendChild(btn); return btn; }
  api.reward = {
    start: function () { if (started) return; started = true; api.client.ready.then(function () { try {
          if (!available()) return; var mt = api.client.miniTool(9533, 'setCloseRetentionEnabled');
          if (mt) Promise.resolve(mt.setCloseRetentionEnabled({ enabled: false })).catch(function () {}); } catch (err) {  }
      }).catch(function () {}); }, menu: function (links) { api.client.ready.then(function () {
        if (!available() || !document.documentElement.contains(links)) return;
        if (!links.querySelector('.xhs-reward-btn')) button(links, 'menu-link'); }).catch(function () {}); },
    ending: function (row, cancelAdvance, currentOpacity, register) { api.client.ready.then(function () {
        if (!available() || !document.documentElement.contains(row)) return;
        if (row.querySelector('.xhs-reward-btn')) return; var btn = button(row, 'btn ending-btn', cancelAdvance);
        btn.style.opacity = currentOpacity(); register(btn); }).catch(function () {}); }, invoke: invoke
  }; })();
