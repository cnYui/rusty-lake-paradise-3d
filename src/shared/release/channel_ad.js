// 锈湖三部曲共用的轻量渠道广告适配内核（普通脚本，兼容 ES2017 / Chrome 61）。
// 供 233 乐园 MetaH5Ad 与爱奇艺 H5 SDK 复用同一套 JSON 解包、超时、单次结算与奖励判定。
(function () {
  'use strict';
  if (window.__RLP_CHANNEL_AD) return;
  function unpack(r) {
    for (var i = 0; i < 3; i++) {
      if (typeof r === 'string') {
        try { r = JSON.parse(r); } catch (_) { return null; }
      }
      if (!r || r.code !== undefined || !r.data) break;
      r = r.data;
    }
    return r;
  }
  function callWithTimeout(fn, delay) {
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () { finish(false); }, delay);
      function finish(value) {
        if (!done) { done = true; clearTimeout(timer); resolve(value); }
      }
      try { fn(finish); } catch (_) { finish(false); }
    });
  }
  function create233Ad() {
    window.logBlue = window.logBlue || function () {};
    return {
      supported: function () {
        return callWithTimeout(function (finish) {
          window.MetaH5Ad.isAdSupport(1, function (raw) {
            var result = unpack(raw);
            finish(!!result && Number(result.code) === 0 && Number(result.data) === 1);
          });
        }, 4000);
      },
      show: function () {
        return callWithTimeout(function (finish) {
          window.MetaH5Ad.showAd(1, function (raw) {
            var result = unpack(raw);
            if (!result || Number(result.code) !== 0) return finish(false);
            var data = unpack(result.data);
            var status = Number(data != null && typeof data === 'object' ? data.status : data);
            // 0=展示、3=点击均为过程态，继续等待；仅 4=完整观看发放奖励。
            if (status !== 0 && status !== 3) finish(status === 4);
          });
        }, 120000);
      },
    };
  }
  function createIqiyiAd() {
    return {
      supported: function () {
        return Promise.resolve(!!window.iqiyi && typeof window.iqiyi.nativeCallback === 'function');
      },
      show: function () {
        return callWithTimeout(function (finish) {
          window.iqiyi.nativeCallback('Ad', 'showRewardAdByH5Game', {}, function (data, error) {
            finish(!error && !!data && Number(data.code) === 1001);
          });
        }, 120000);
      },
    };
  }
  window.__RLP_CHANNEL_AD = {
    unpack: unpack,
    callWithTimeout: callWithTimeout,
    create233Ad: create233Ad,
    createIqiyiAd: createIqiyiAd,
  };
})();
