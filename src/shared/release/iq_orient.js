// 爱奇艺互动小应用：请求横屏（普通脚本，build.py 只给爱奇艺包带上）。
(function () { 'use strict'; var asked = false, tries = 0;
  function relayout() { var fire = function () { try { window.dispatchEvent(new Event('resize')); } catch (e) {  } };
    setTimeout(fire, 0); setTimeout(fire, 300); setTimeout(fire, 1000); }
  function ask() { if (asked) return; var iq = window.iqiyi; if (iq && typeof iq.nativeCallback === 'function') {
      asked = true; try {
        iq.nativeCallback('Device', 'setScreenOrientation', { orientation: 'landscape' }, function (data, error) {
          if (!error) relayout(); }); } catch (e) {  }
      return; }
    if (++tries < 40) setTimeout(ask, 250); }
  ask(); })();
