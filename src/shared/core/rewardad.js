// 233 乐园激励视频广告封装（官方 RewardAdService.ts 的 JS 版，参考副本在 dev/common/leyuan-ref/，说明见 iaa-ad-SKILL.md）。
const AD_TYPE_REWARD_VIDEO = 1; const STATUS = { FAILED: -1, SHOWN: 0, CLOSED: 1, SKIPPED: 2, CLICKED: 3, REWARDED: 4 };
const REWARD_AD_TIMEOUT_MS = 120000;
const log = (event, detail, raw) => console.log(`[RewardAd] ${event}: ${detail}`, raw ?? '');
function getWindow() { return typeof window === 'undefined' ? null : window; }
function parseMaybeJson(v) { if (v === null || v === undefined) return null;
  if (typeof v === 'string') { try { return JSON.parse(v); } catch { return null; } }
  return v; }
function unwrapSdkEnvelope(v, depth = 0) { const parsed = parseMaybeJson(v);
  if (depth >= 5 || parsed === null || parsed === undefined || typeof parsed !== 'object') return parsed;
  if ('response' in parsed) return unwrapSdkEnvelope(parsed.response, depth + 1); return parsed; }
function toNumber(value) { if (value === null || value === undefined || value === '') return null; const n = Number(value);
  return Number.isFinite(n) ? n : null; }
export function normalizeAdResult(raw) { const result = unwrapSdkEnvelope(raw);
  const data = unwrapSdkEnvelope(result && result.data); const dataIsObject = !!data && typeof data === 'object';
  const code = toNumber(result?.code ?? result?.errCode); const rawStatus = dataIsObject
    ? data.status ?? data.rewardStatus ?? data.state
    : data ?? result?.status ?? result?.rewardStatus ?? result?.state; const status = toNumber(rawStatus);
  const message = String(result?.message ?? result?.msg ?? (dataIsObject ? data.message : '') ?? '');
  const explicitReward = !!(
    result?.rewarded === true || result?.reward === true || result?.completed === true ||
    (dataIsObject && (data.rewarded === true || data.reward === true || data.completed === true))
  ); return { code, status, message, isApiOk: code === 0, isRewarded: status === STATUS.REWARDED || explicitReward }; }
function installLogFallback(w) { for (const name of ['logBlue', 'logGreen', 'logRed', 'logYellow']) {
    if (typeof w[name] !== 'function') w[name] = (...args) => console.debug(`[MetaH5Ad:${name}]`, ...args); }
}
function hasIqiyiSdk(w) { return !!(w && w.iqiyi && typeof w.iqiyi.nativeCallback === 'function'); }
function isIqiyiEnv(w) { return !!(w && w.__RLP_IQIYI === true); }
export function isMockMode() { const w = getWindow();
  if (!w || w.MetaH5Ad || (isIqiyiEnv(w) && hasIqiyiSdk(w))) return false; try {
    if (w.__PM_BUILD_PROFILE__ === 'fast') return true; const host = (w.location && w.location.hostname) || '';
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1'; } catch { return false; }
}
export async function isSupported(adType = AD_TYPE_REWARD_VIDEO) { const w = getWindow(); if (isMockMode()) return true;
  if (isIqiyiEnv(w)) return hasIqiyiSdk(w);
  if (!w || !w.MetaH5Ad || typeof w.MetaH5Ad.isAdSupport !== 'function') return false; return new Promise((resolve) => {
    let done = false; const finish = (v) => { if (!done) { done = true; clearTimeout(timer); resolve(v); } };
    const timer = setTimeout(() => { log('support_timeout', 'isAdSupport 超时按不支持处理'); finish(false); }, 1500); try {
      w.MetaH5Ad.isAdSupport(adType, (raw) => { const r = unwrapSdkEnvelope(raw);
        const ok = Number(r?.code) === 0 && Number(r?.data) === 1; log('support', `supported=${ok}`, raw); finish(ok); });
    } catch (error) { log('support_exception', 'isAdSupport 异常', error); finish(false); } }); }
const MOCK_RESULTS = { rewarded: { success: true, status: STATUS.REWARDED, reason: 'rewarded' },
  failed: { success: false, status: STATUS.FAILED, reason: 'failed' },
  closed: { success: false, status: STATUS.CLOSED, reason: 'closed' },
  skipped: { success: false, status: STATUS.SKIPPED, reason: 'skipped' }, };
async function showMock(pickMock) {
  if (typeof pickMock !== 'function') return { success: false, status: null, reason: 'unsupported', mocked: true };
  let pick = 'closed'; try { pick = await pickMock(); } catch { pick = 'closed'; }
  const base = MOCK_RESULTS[pick] || MOCK_RESULTS.closed;
  const result = { ...base, mocked: true, raw: { mock: true, status: base.status } };
  log('mock_result', `${result.reason} status=${result.status}`); return result; }
export async function showRewardVideoAd({ timeoutMs = REWARD_AD_TIMEOUT_MS, pickMock } = {}) { const w = getWindow();
  if (w) installLogFallback(w); if (isMockMode()) return showMock(pickMock); if (isIqiyiEnv(w)) {
    if (!hasIqiyiSdk(w)) return { success: false, status: null, reason: 'sdk_missing', mocked: false };
    return new Promise((resolve) => { let settled = false; let timer = null; const settle = (result) => {
        if (settled) return; settled = true; if (timer) clearTimeout(timer);
        log('iqiyi_settled', `${result.reason} code=${result.status}`, result.raw); resolve(result); };
      timer = setTimeout(() => settle({ success: false, status: null, reason: 'timeout', mocked: false }), timeoutMs); timer?.unref?.();
      try { w.iqiyi.nativeCallback('Ad', 'showRewardAdByH5Game', {}, (data) => { const code = data?.code ?? null;
          if (code === 1001) { settle({ success: true, status: 1001, reason: 'rewarded', mocked: false, raw: data });
          } else if (code === 1002 || code === 1003) {
            settle({ success: false, status: code, reason: 'failed', mocked: false, raw: data }); } else {
            settle({ success: false, status: code, reason: 'exception', mocked: false, raw: data }); } }); } catch (error) {
        settle({ success: false, status: null, reason: 'exception', mocked: false, error }); } }); }
  if (!w || !w.MetaH5Ad || typeof w.MetaH5Ad.showAd !== 'function') {
    return { success: false, status: null, reason: 'sdk_missing', mocked: false }; }
  if (!(await isSupported())) return { success: false, status: null, reason: 'unsupported', mocked: false };
  return new Promise((resolve) => { let settled = false; let lastRaw; let lastStatus = null; let timer = null;
    const settle = (result) => { if (settled) return; settled = true; if (timer) clearTimeout(timer);
      log('settled', `${result.reason} status=${result.status}`, result.raw); resolve(result); };
    const fail = (reason, status, raw, extra) => settle({ success: false, status, reason, mocked: false, raw, ...extra });
    timer = setTimeout(() => fail('timeout', lastStatus, lastRaw), timeoutMs); timer?.unref?.(); try {
      w.MetaH5Ad.showAd(AD_TYPE_REWARD_VIDEO, (raw) => { lastRaw = raw; const n = normalizeAdResult(raw);
        lastStatus = n.status; log('showAd_event', `code=${n.code} status=${n.status} message=${n.message}`, raw);
        if (n.code !== null && n.code !== 0) { fail('failed', n.status ?? STATUS.FAILED, raw); return; }
        if (n.isRewarded) { settle({ success: true, status: STATUS.REWARDED, reason: 'rewarded', mocked: false, raw }); return; }
        if (n.status === STATUS.SHOWN || n.status === STATUS.CLICKED) { log('progress', `过程态 status=${n.status}，继续等待`); return; }
        if (n.status === STATUS.CLOSED) { fail('closed', STATUS.CLOSED, raw); return; }
        if (n.status === STATUS.SKIPPED) { fail('skipped', STATUS.SKIPPED, raw); return; }
        if (n.status === STATUS.FAILED) { fail('failed', STATUS.FAILED, raw); return; }
        log('unknown_status', '未知非终态，继续等待到超时', raw); }); } catch (error) {
      fail('exception', lastStatus, lastRaw, { error }); } }); }
export const rewardAd = { isMockMode, isSupported, showRewardVideoAd };
