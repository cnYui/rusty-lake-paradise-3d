// The shared context handed to every chapter handler: core services + helpers.
import * as THREE from 'three';
import { state } from './state.js';
import { views } from './views.js';
import { hotspots } from './hotspots.js';
import { items } from './items.js';
import { ui } from './ui.js';
import { audio } from './audio.js';
import { tween, animate, wait, Ease } from './tween.js';
export const ctx = { engine: null, world: null, get state() { return state; }, get views() { return views; },
  get hotspots() { return hotspots; }, get items() { return items; }, get ui() { return ui; },
  get audio() { return audio; }, THREE, tween, animate, wait, Ease,
  chars: {},
  props: {},
  chapter: null, achievementDefs: {}, hitPoint: null,
  go: (viewId, opts) => views.go(viewId, opts), async give(id, opts = {}) { const index = state.inventory.length;
    ui.markPending(index); if (!state.give(id)) { ui.renderInventory(); return false; }
    audio.sfx('pickup', id); ui.say(items.name(id), { kind: 'item' }); await ui.flyToSlot(id, index, opts.from || null);
    return true; }, take(id) { return state.take(id); }, replace(oldId, newId) { return state.replace(oldId, newId); },
  flag(k) { return state.flag(k); }, setFlag(k, v = true) { state.setFlag(k, v); }, achieve(id, opts = {}) {
    const def = ctx.achievementDefs[id] || { zh: id, en: id };
    const isNew = state.achieve(id, { zh: def.zh, en: def.en, ch: state.chapter });
    if (isNew) ui.toast({ id, zh: def.zh, en: def.en }, opts); return isNew; },
  defineAchievements(defs) { Object.assign(ctx.achievementDefs, defs); }, async cutscene(fn) { ui.lock(); try {
      return await fn(ctx); } finally { ui.unlock(); views.refreshArrows(); state.save(); } },
  say: (text, opts) => ui.say(text, opts),
  sfx: (name) => audio.sfx(name),
  thought: (anchor, item, opts) => ui.thought(anchor, item, opts), hintOnce(key, text, opts) { const f = `_hint_${key}`;
    if (state.flag(f)) return Promise.resolve(); state.setFlag(f, true); return ui.hint(text, opts); },
  register(kind, id, obj) { (kind === 'char' ? ctx.chars : ctx.props)[id] = obj; return obj; }, };
export function initContext({ engine, world }) { ctx.engine = engine; ctx.world = world; return ctx; }
