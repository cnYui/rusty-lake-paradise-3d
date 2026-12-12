// 爱奇艺互动小应用：请求横屏（普通脚本，build.py 只给爱奇艺包带上）。
// 小应用容器默认竖屏。爱奇艺 App 17.11.0 起有 Device.setScreenOrientation，可以把页面固定成横屏；
// 老版本没有这个接口、普通浏览器没有原生桥，就保持当前方向，由游戏自己在竖屏里把画面转 90°（马孔多自带，薄命司用 iq_rotate.js）。
// 按开发手册：只调一次，不校验结果、不重试；成功后补发几次 resize，让画面按新的宽高重排。
(function () {
  'use strict';
  var asked = false, tries = 0;

  function relayout() {
    var fire = function () {
      try { window.dispatchEvent(new Event('resize')); } catch (e) { /* 老内核没有 Event 构造函数就算了 */ }
    };
    setTimeout(fire, 0);
    setTimeout(fire, 300);
    setTimeout(fire, 1000);
  }

  function ask() {
    if (asked) return;
    var iq = window.iqiyi;
    if (iq && typeof iq.nativeCallback === 'function') {
      asked = true;
      try {
        iq.nativeCallback('Device', 'setScreenOrientation', { orientation: 'landscape' }, function (data, error) {
          if (!error) relayout();
        });
      } catch (e) { /* 没有这个接口：保持当前方向 */ }
      return;
    }
    if (++tries < 40) setTimeout(ask, 250);   // JSSDK 是 async 加载的：最多等 10 秒
  }
  ask();
})();
