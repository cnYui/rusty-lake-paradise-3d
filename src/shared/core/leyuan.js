// 233 乐园 / 爱奇艺提示与激励广告开关。只在 233 乐园包或爱奇艺包出现，网页版、小红书包无此入口。
export function isIqiyi() { try { if (window.__RLP_IQIYI === true) return true;
    return new URLSearchParams(location.search).get('iqiyi') === '1'; } catch { return false; }
}
export function isLeyuan() { try { if (window.__RLP_233 === true || isIqiyi()) return true;
    return new URLSearchParams(location.search).get('leyuan') === '1'; } catch { return false; }
}
