// Unified Boot & Chapter Lifecycle Engine (shared by Hotel & Paradise).
import { ctx, initContext } from './context.js';
import { Engine } from './engine.js';
import { state } from './state.js';
import { views, configureViewsLayout } from './views.js';
import { hotspots } from './hotspots.js';
import { items } from './items.js';
import { ui } from './ui.js';
import { audio } from './audio.js';
import { touch } from './touch.js';
import { installDebug, registerDebugHui } from './debug.js';
import { resumeChapter, nextChapter, liveSave, completeFlag } from './progress.js';
import { initHints } from './hintflow.js';
import { nextHint, isDone } from './hints.js';
function parseValue(v) { if (v === undefined) return true; if (v === 'true') return true; if (v === 'false') return false;
  if (v === 'null') return null; if (v !== '' && !Number.isNaN(Number(v))) return Number(v); return v; }
export function parseFlags(str) { const out = {}; if (!str) return out; for (const part of String(str).split(',')) {
    const s = part.trim(); if (!s) continue; const eq = s.indexOf('='); if (eq < 0) out[s] = true;
    else out[s.slice(0, eq).trim()] = parseValue(s.slice(eq + 1).trim()); }
  return out; }
export function isDeadEndView(id) { const spec = views.get(id); if (!spec || spec.roam || !spec.fixed) return false;
  const n = views.neighbours(spec); if (n.left || n.right || n.up || n.back) return false;
  return !hotspots.all().some((h) => h.views.includes(id)); }
export function bootGame({ CHAPTERS, overviewCam, layout = null, buildWorld, preloadModels = async () => {},
  CHAPTER_MODELS = {}, preWorldModels = [], hui = null, uiConfig = {}, onChapterSetup = null, endingShare = null, }) {
  const q = new URLSearchParams(location.search); const AUTOTEST = q.get('autotest') === '1';
  const SWITCH_KEY = 'rlp3d.switch'; const takeSwitch = () => { try { const raw = sessionStorage.getItem(SWITCH_KEY);
      sessionStorage.removeItem(SWITCH_KEY); const v = raw ? JSON.parse(raw) : null;
      return v && Number.isFinite(v.number) ? v : null; } catch { return null; } };
  const SWITCH = AUTOTEST ? null : takeSwitch(); const switchChapter = (choice) => { let stored = false;
    try { sessionStorage.setItem(SWITCH_KEY, JSON.stringify(choice)); stored = true; } catch {  }
    state.save(); if (stored) location.reload();
    else location.search = `?chapter=${choice.number}${choice.fresh === false ? '&keep=1' : ''}`; };
  const bootChapterNumber = () => { if (q.get('chapter')) return Number(q.get('chapter')); if (SWITCH) return SWITCH.number;
    if (AUTOTEST) return 1; try { const r = resumeChapter(CHAPTERS); return (r && r.number) || 1; } catch { return 1; } };
  let saveTimer = 0; const scheduleSave = () => { if (saveTimer || !state.saving) return; const tick = () => {
      saveTimer = 0; if (ui.locked) { saveTimer = setTimeout(tick, 800); return; }
      state.save(); }; saveTimer = setTimeout(tick, 500); };
  let engine = null, world = null, chapter = null, chapterNumber = 0, chapterPromise = null, RLP = null;
  const setupDone = new Set(); const applyDevState = (flags, give) => {
    const f = typeof flags === 'string' ? parseFlags(flags) : (flags || {});
    for (const [k, v] of Object.entries(f)) state.setFlag(k, v);
    const g = typeof give === 'string' ? give.split(',').map((s) => s.trim()).filter(Boolean) : (give || []);
    for (const id of g) state.give(id); }; const ensureChapter = (n) => {
    if (chapterPromise && chapterNumber === n) return chapterPromise; if (chapterPromise) {
      return Promise.reject(new Error(`本页面已装载第 ${chapterNumber} 章，不能再装载第 ${n} 章；请用 ?chapter=${n} 重新打开页面`)); }
    chapterNumber = n; chapterPromise = (async () => { const entry = CHAPTERS.find((c) => c.number === n);
      if (!entry || !entry.load) throw new Error(`chapter ${n} is not available`); const mod = await entry.load();
      chapter = mod.default || mod; ctx.chapter = chapter; const flag = completeFlag(chapter);
      state.on('flag', ({ key, value }) => { if (key === flag && value) state.markCleared(chapter.id); });
      if (!setupDone.has(chapter.id)) { setupDone.add(chapter.id); state.chapter = chapter.id;
        if (entry.achievements) ctx.defineAchievements(entry.achievements);
        await preloadModels(CHAPTER_MODELS[chapter.id] || []); await chapter.setup(ctx);
        if (onChapterSetup) onChapterSetup(ctx, chapter, entry); }
      return chapter; })(); return chapterPromise; }; const startChapter = async (n = 1, opts = {}) => {
    const { skipIntro = false, fresh = true, view = null } = opts; const ch = await ensureChapter(n); ui.menu.hide();
    ui.resetOverlays(); state.saving = true; if (fresh || !state.load(ch.id)) state.reset(ch.id); state.chapter = ch.id;
    const savedView = fresh ? null : state.view; const devFlags = opts.flags !== undefined ? opts.flags : q.get('flags');
    const devGive = opts.give !== undefined ? opts.give : q.get('give');
    if (devFlags || devGive) applyDevState(devFlags, devGive); if (state.flag(completeFlag(ch))) state.markCleared(ch.id);
    const introWillPlay = !skipIntro && !state.flag('intro_done') && !view; if (introWillPlay) { ui.showInventory(false);
      const offView = state.on('view', () => { ui.showInventory(true); offView(); offFlag(); });
      const offFlag = state.on('flag', ({ key }) => { if (key === 'intro_done') { ui.showInventory(true); offView(); offFlag(); } });
    } else { ui.showInventory(true); }
    ch.sync(ctx); audio.music(introWillPlay ? 'intro' : 'plague'); if (ui.fadeLevel > 0) ui.fade(0, 600);
    const started = await ch.start(ctx, { skipIntro: skipIntro || !!view }); ui.showInventory(true);
    if (audio.currentMusic === 'intro') audio.music('plague'); if (view) await views.go(view, { instant: true });
    else if (started && started.keepView) {
    } else if (savedView && views.get(savedView) && !isDeadEndView(savedView) && (!views.current || views.current.id !== savedView)) {
      await views.go(savedView, { instant: true }); }
    state.save(); return state.view; }; const bootTimes = {}; const t0 = performance.now();
  const mark = (k) => { bootTimes[k] = Math.round(performance.now() - t0); }; let bootDone;
  const bootReady = new Promise((r) => { bootDone = r; });
  const stage = (t) => (typeof window !== 'undefined' && window.__RLP_STAGE ? window.__RLP_STAGE(t) : Promise.resolve());
  async function boot() { await stage('初始化画面…'); const canvas = document.getElementById('game');
    engine = new Engine(canvas); if (q.get('norender') === '1') engine.renderEnabled = false; ui.configure(uiConfig);
    ui.init(engine); if (hui) { hui.init(); registerDebugHui(hui); }
    if (layout) configureViewsLayout(layout); views.init(engine); hotspots.init(engine); items.init(engine);
    audio.bind(engine);
    if (typeof window !== 'undefined' && window.__XHS?.haptic?.bind) window.__XHS.haptic.bind(state, audio);
    touch.init(engine, { roaming: () => views.freeMode, onActivate: () => views.dropPointer() }); RLP = installDebug({
      engine, startChapter: async (n, opts) => { await bootReady; return startChapter(n, opts); },
      getChapter: () => chapter, }); RLP.bootTimes = bootTimes; RLP.hints = {
      next: () => { const h = nextHint(chapter, state); return { status: h.status, id: h.task ? h.task.id : null, text: h.text }; },
      tasks: () => ((chapter && chapter.hints) || []).map((t) => ({ id: t.id, after: t.after || [], done: isDone(t, state) })),
    }; mark('core'); if (typeof window !== 'undefined' && window.__RLP_STORE?.ready) await window.__RLP_STORE.ready;
    if (AUTOTEST || q.get('fresh') === '1') state.wipeAll(); state.saving = false;
    for (const evt of ['flag', 'inventory', 'view', 'achievement']) state.on(evt, scheduleSave);
    state.on('flag', () => { if (state.saving && !ui.menu.visible && typeof window !== 'undefined' && window.__XHS?.haptic) window.__XHS.haptic.short('medium'); });
    window.addEventListener('pagehide', () => { if (state.saving && !ui.locked) state.save(); });
    const unlock = () => audio.unlock();
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(type, unlock, { capture: true });
    document.addEventListener('contextmenu', (ev) => ev.preventDefault());
    document.addEventListener('gesturestart', (ev) => ev.preventDefault()); let earlyChoice = null;
    const devJump = q.has('view') || q.get('skipIntro') === '1' || q.has('chapter');
    if (typeof window !== 'undefined' && window.__RLP_STAGE && !AUTOTEST && !SWITCH && !devJump) {
      document.getElementById('stage')?.classList.add('boot-early'); earlyChoice = ui.menu.show(CHAPTERS);
      earlyChoice.then(() => { const m = document.querySelector('.menu'), st = document.querySelector('.menu-status');
        if (m) m.style.pointerEvents = 'none'; if (st) st.textContent = '正在载入，马上开始……';
        document.getElementById('stage')?.classList.add('boot-queued'); }); }
    mark('worldImport'); await stage('搭建场景…');
    if (preWorldModels.length && !(typeof window !== 'undefined' && window.__RLP_MINITOOL && !window.__RLP_233)) {
      await preloadModels(preWorldModels); }
    world = await buildWorld(engine); mark('buildWorld');
    for (const [id, g] of Object.entries(world.zones || {})) views.registerZone(id, g); initContext({ engine, world });
    engine.onUpdate((dt, t) => { if (world.update) world.update(dt, t);
      for (const k in ctx.chars) { const r = ctx.chars[k]; if (r && r.update) r.update(dt, t); }
      for (const k in ctx.props) { const p = ctx.props[k]; if (p && p.update) p.update(dt, t); } });
    views.setCamera(overviewCam); views.setZone('exterior'); await stage('布置场景和人物…');
    if (!earlyChoice) await ensureChapter(bootChapterNumber()); mark('chapterSetup'); await stage('准备画面…');
    if (engine.renderEnabled) {
      try { if (typeof window !== 'undefined' && window.__RLP_WARM) await window.__RLP_WARM(engine, world); } catch {  }
      engine.render(); }
    mark('firstRender'); engine.start(); document.getElementById('boot')?.remove();
    document.getElementById('stage')?.classList.remove('boot-early', 'boot-queued'); ui.on('menu', () => {
      if (!ui.locked) state.save(); location.reload(); }); initHints({ ui, state, ctx }); ui.autoAdvance = !AUTOTEST;
    ui.setEndingNext(() => { const cur = CHAPTERS.find((c) => chapter && c.id === chapter.id);
      const n = cur ? nextChapter(cur, CHAPTERS) : null;
      return n ? { number: n.number, label: n.label, title: n.title } : null; }); ui.on('next', ({ number }) => {
      const n = CHAPTERS.find((c) => c.number === number); switchChapter({ number, fresh: !(n && liveSave(n)) }); });
    if (endingShare) ui.setEndingShare(() => endingShare({ chapter, engine, CHAPTERS })); bootDone();
    if (typeof window !== 'undefined' && window.__XHS?.reward?.start) window.__XHS.reward.start();
    if (typeof window !== 'undefined' && window.__RLP_BOOT_DONE) window.__RLP_BOOT_DONE(); RLP.ready = true;
    if (AUTOTEST) return; if (SWITCH) { ui.fade(1, 0); await startChapter(SWITCH.number, { fresh: SWITCH.fresh !== false });
      return; }
    if (devJump) { ui.fade(1, 0); await startChapter(Number(q.get('chapter') || 1), { skipIntro: q.get('skipIntro') === '1',
        fresh: q.get('keep') !== '1', view: q.get('view') || null, }); } else { views.setCamera(overviewCam);
      views.setZone('exterior'); audio.ambience('lake'); audio.music('intro');
      const choice = await (earlyChoice || ui.menu.show(CHAPTERS)); audio.unlock(); await ui.fade(1, 450);
      if (chapterNumber && choice.number !== chapterNumber) { switchChapter(choice); return; }
      ui.menu.hide(); await startChapter(choice.number, { fresh: choice.fresh }); }
  }
  function showBootError(err) { console.error(err); let box = document.getElementById('boot');
    if (!box && document.getElementById('stage')) {
      box = document.createElement('div'); box.id = 'boot'; document.getElementById('stage').appendChild(box); }
    if (box) { box.classList.add('error'); box.textContent = `载入失败：${err && err.message ? err.message : err}`; }
    if (RLP) { RLP.bootError = String((err && err.message) || err); RLP.ready = true; }
  }
  if (typeof window !== 'undefined' && window.__RLP_STAGE) { let started = false;
    const go = () => { if (started) return; started = true; stage('载入中……').then(() => boot()).catch(showBootError); };
    if (document.readyState === 'complete') go(); else { window.addEventListener('load', go); setTimeout(go, 1500); }
  } else { boot().catch(showBootError); }
}
