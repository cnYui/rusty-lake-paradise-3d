// 提示按钮（只在 233 乐园版出现，见 leyuan.js）的流程：点灯泡 → 先算出提示（没有可提示的就不放广告）→ 确认看广告 →
import { nextHint } from './hints.js';
import { rewardAd } from './rewardad.js';
import { isIqiyi } from './leyuan.js';
const unsupportedMsg = () => (isIqiyi() ? '当前环境暂不支持广告，请在爱奇艺 App 里打开。' : '当前环境暂不支持广告，请在 233 乐园 App 里打开游戏。');
const FAIL_TEXT = { closed: '广告没有看完，没有获得提示。', skipped: '广告没有看完，没有获得提示。', timeout: '广告确认超时，请稍后再试。',
  sdk_missing: unsupportedMsg,
  unsupported: unsupportedMsg, }; const FAIL_DEFAULT = '广告暂时不可用，请稍后再试。'; const failText = (reason) => {
  const v = FAIL_TEXT[reason]; return typeof v === 'function' ? v() : (v || FAIL_DEFAULT); };
export function initHints({ ui, state, ctx }) { let busy = false; const show = (lines) => ui.dialog({ title: '提示', lines });
  ui.on('hint-request', async () => { if (busy) return; busy = true; try { const first = nextHint(ctx.chapter, state);
      if (first.status !== 'task') { await show(first.text); return; }
      if (!(await rewardAd.isSupported())) { await show(failText('unsupported')); return; }
      const ok = await ui.dialog({ title: '提示', lines: ['观看一段广告后，可以获得一条提示。'],
        buttons: [{ label: '取消', value: false, esc: true }, { label: '观看广告', value: true }], }); if (!ok) return;
      const waiting = ui.dialog({ title: '提示', lines: ['广告加载中……'], buttons: [] }); let result; try {
        result = await rewardAd.showRewardVideoAd({ pickMock: () => { waiting.close(); return mockPicker(ui); }, });
      } finally { waiting.close(); }
      if (!result.success) { await show(failText(result.reason)); return; }
      await show(nextHint(ctx.chapter, state).text); } catch (err) { console.error('[hint]', err); } finally { busy = false;
    } }); }
async function mockPicker(ui) { const v = await ui.dialog({ title: '模拟广告（仅测试）', lines: ['这里没有真实广告，请选择广告结果：'], buttons: [
      { label: '中途关闭', value: 'closed', esc: true }, { label: '跳过广告', value: 'skipped' },
      { label: '播放失败', value: 'failed' }, { label: '完整观看', value: 'rewarded' }, ], }); return v; }
