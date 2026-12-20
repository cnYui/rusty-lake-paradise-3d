// 第八灾的谜题只依赖可序列化的数据：存档、点击和自动通关共用同一套规则（设计见 docs/plague8_design.md）。
export const ATTRS = ['hat', 'mustache', 'white_hair', 'fat'];
export const MUSICIANS = [
  { id: 'fat', attrs: [1, 1, 0, 1] }, { id: 'feather', attrs: [1, 0, 0, 0] }, { id: 'old', attrs: [0, 1, 1, 0] }, ];
export const BOX_COLUMNS = [
  [1, 0, 0, 0], [0, 1, 1, 0], [1, 1, 0, 1], [0, 0, 1, 0], [1, 0, 1, 1], [0, 1, 0, 1], ];
export const BOX_START = [0, 1, 2]; const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
export function moveSlider(slots, slider, col) {
  if (!Array.isArray(slots) || !(slider in slots) || !Number.isInteger(col) || col < 0 || col >= BOX_COLUMNS.length) return null;
  const next = [...slots], other = next.indexOf(col); if (other >= 0) next[other] = next[slider]; next[slider] = col;
  return next; }
export const boxSolved = (slots) => Array.isArray(slots) && slots.length === MUSICIANS.length
  && slots.every((col, i) => BOX_COLUMNS[col] && same(BOX_COLUMNS[col], MUSICIANS[i].attrs));
export const boxAnswer = () => MUSICIANS.map((m) => BOX_COLUMNS.findIndex((c) => same(c, m.attrs)));
export const LOCUST_LEVELS = [3, 1, 5, 2, 4];
export const SCORE = [2, 4, 3, 5, 1, 4];
export function chorusPress(step, level) { const s = Number.isInteger(step) && step >= 0 && step < SCORE.length ? step : 0;
  if (level === SCORE[s]) return s + 1; return level === SCORE[0] ? 1 : 0; }
export const chorusDone = (step) => step >= SCORE.length;
export const treeOfLevel = (level) => LOCUST_LEVELS.indexOf(level);
export const LURES = { glow_moth: 'goat', firefly: 'owl', fog_horn: 'margaret' };
