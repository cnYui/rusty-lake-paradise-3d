// 章节解锁、下一章和“继续哪一章”的规则：标题菜单、通关结尾和启动时选哪一章都用它。
import { state, storage, getStoragePrefix } from './state.js';
export function wipEnabled() {
  try { return /[?&]wip(=1|=true)?(&|$)/.test(location.search) || storage.get(getStoragePrefix() + 'wip') === '1'; } catch { return false; }
}
export function unlockEnabled() {
  try { return wipEnabled() || /[?&]unlock(=1|=true)?(&|$)/.test(location.search) || storage.get(getStoragePrefix() + 'unlock') === '1'; } catch { return false; }
}
const requiredIds = (c) => (c && c.requires ? [].concat(c.requires) : []);
export const completeFlag = (c) => c.completeFlag || `${c.id}_complete`;
export function chapterStatus(c, chapters = []) { if (!c || !c.load || (c.wip && !wipEnabled())) return 'soon';
  if (requiredIds(c).some((id) => chapters.some((x) => x.id === id) && !state.isCleared(id)) && !unlockEnabled()) return 'locked';
  return 'open'; }
export function requiredChapter(c, chapters = []) {
  const need = requiredIds(c).map((id) => chapters.find((x) => x.id === id)).filter(Boolean);
  return need.find((x) => !state.isCleared(x.id)) || need[0] || null; }
export function liveSave(c) { const d = state.peekSave(c.id); return d && !(d.flags && d.flags[completeFlag(c)]) ? d : null;
}
export function nextChapter(cur, chapters = []) { const n = chapters.find((x) => x.number === cur.number + 1);
  return n && chapterStatus(n, chapters) === 'open' ? n : null; }
export function resumeChapter(chapters = []) { const open = chapters.filter((c) => chapterStatus(c, chapters) === 'open');
  const last = state.lastChapter(); const lastC = open.find((c) => c.id === last);
  if (lastC && liveSave(lastC)) return lastC;
  return open.find((c) => !state.isCleared(c.id)) || open[0] || chapters[0] || null; }
