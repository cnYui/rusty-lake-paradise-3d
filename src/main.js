import './core/audio.js';
import { bootGame, parseFlags } from './shared/core/boot.js';
import { state } from './shared/core/state.js';
import { registerDialogue } from './core/dialogue.js';
import { addSecrets, marks } from './chapters/secrets.js';
import { CHAPTERS } from './chapters/index.js';
import * as LAYOUT from './art/layout.js';
const { P } = LAYOUT;
import { preloadModels, CHAPTER_MODELS } from './art/rlpm.js';
import { buildWorld } from './art/world.js';
import { GAME, shareCaps, postClearNote, postClearComment } from './core/share.js';
export { parseFlags };
async function saveBeforeLeave() { state.save(); const store = window.__RLP_STORE;
  if (store && typeof store.flush === 'function') await Promise.race([store.flush(), new Promise((r) => setTimeout(r, 1500))]);
}
bootGame({ CHAPTERS, overviewCam: P.overviewCam, layout: LAYOUT, buildWorld, preloadModels, CHAPTER_MODELS,
  preWorldModels: ['tower'],
  uiConfig: { game: 'paradise', titleLines: ['RUSTY LAKE', 'PARADISE'], marks, desktopSlotClick: true },
  onChapterSetup(ctx, chapter, entry) { addSecrets(ctx, chapter.number);
    if (entry?.strings) registerDialogue(chapter.id, entry.strings); }, async endingShare({ chapter, engine }) {
    const caps = await shareCaps(); if (!caps.note && !caps.comment) return null;
    const cur = CHAPTERS.find((c) => chapter && c.id === chapter.id) || null;
    const open = CHAPTERS.filter((c) => c.load && !c.wip);
    const ids = cur?.achievements ? Object.keys(cur.achievements) : []; const got = new Set(state.allAchievements());
    const info = () => ({ game: GAME,
      chapter: cur ? { id: cur.id, number: cur.number, label: cur.label, title: cur.title } : { id: '', number: 0, label: { zh: '' }, title: { zh: '' } },
      achGot: ids.filter((id) => got.has(id)).length, achTotal: ids.length,
      cleared: open.filter((c) => state.isCleared(c.id)).length, total: open.length, }); return {
      note: caps.note ? () => postClearNote(info(), engine) : null,
      comment: caps.comment ? () => postClearComment(info(), engine, saveBeforeLeave) : null, }; }, });
