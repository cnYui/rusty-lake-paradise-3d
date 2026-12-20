// 第三灾谜题的纯逻辑（不依赖 three / DOM），章节和测试共用。规则来源：docs/plague3_design.md 第 4 节。
export const SLIDER_N = 26;
export const SLIDER_START = { discs: [2, 10, 20], empty: 25 };
export const SLIDER_EYES = [12, 14, 22];
export const sliderRC = (i) => (i < 21 ? [Math.floor(i / 7), i % 7] : [3, i - 21 + 1]);
export function sliderIndex(r, c) { if (r < 0 || r > 3 || c < 0 || c > 6) return -1;
  if (r === 3) return c >= 1 && c <= 5 ? 21 + c - 1 : -1; return r * 7 + c; }
export function sliderNeighbors(i) { const [r, c] = sliderRC(i);
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].map(([a, b]) => sliderIndex(a, b)).filter((x) => x >= 0); }
export const sliderBoard = (b = SLIDER_START) => ({ discs: [...b.discs], empty: b.empty });
export function sliderPress(board, cell) {
  if (!Number.isInteger(cell) || cell < 0 || cell >= SLIDER_N || cell === board.empty) return null;
  if (!sliderNeighbors(board.empty).includes(cell)) return null; const disc = board.discs.indexOf(cell);
  const discs = board.discs.map((d) => (d === cell ? board.empty : d));
  return { board: { discs, empty: cell }, from: cell, to: board.empty, disc }; }
export const sliderSolved = (board) => SLIDER_EYES.every((e) => board.discs.includes(e));
export const sliderMovable = (board) => sliderNeighbors(board.empty);
export const SLIDER_SOLUTION = [19, 20, 13, 12, 19, 18, 17, 10, 9, 2, 1, 8, 9, 16, 17, 23, 22, 16, 15, 8, 7, 14, 15];
export function sliderSolve(board = SLIDER_START, maxStates = 200000) {
  const key = (b) => `${[...b.discs].sort((x, y) => x - y).join(',')}|${b.empty}`;
  const seen = new Map([[key(board), null]]); const queue = [board];
  for (let head = 0; head < queue.length && seen.size < maxStates; head++) { const cur = queue[head];
    if (sliderSolved(cur)) { const path = [];
      for (let k = key(cur); seen.get(k); k = seen.get(k).prev) path.unshift(seen.get(k).cell); return path; }
    for (const cell of sliderMovable(cur)) { const { board: next } = sliderPress(cur, cell); const k = key(next);
      if (!seen.has(k)) { seen.set(k, { prev: key(cur), cell }); queue.push(next); }
    }
  }
  return null; }
export const HIVE_HOLE_COUNT = 7;
export const HIVE_ORDER = [4, 1, 5, 0, 6, 2, 3];
export function hivePress(step, hole) {
  if (!Number.isInteger(hole) || hole < 0 || hole >= HIVE_HOLE_COUNT || step >= HIVE_ORDER.length) return { kind: 'ignored', step };
  if (step === 0) return { kind: 'next', step: 1, release: HIVE_ORDER[0] };
  if (hole !== HIVE_ORDER[step - 1]) return { kind: 'wrong', step: 0 }; const next = step + 1;
  return { kind: next >= HIVE_ORDER.length ? 'done' : 'next', step: next, release: HIVE_ORDER[step] }; }
export const hiveBees = (step) => HIVE_ORDER.slice(0, Math.max(0, Math.min(HIVE_ORDER.length, step)));
export const POT_START = [0, 0, 0];
export const POT_TARGETS = { slim: [2, 2, 3], urn: [3, 3, 1] };
export const POT_VARIANTS = 4;
export function potPoke(shape, seg) { if (!(seg >= 0 && seg <= 2)) return [...shape]; const next = [...shape];
  next[seg] = (next[seg] + 1) % POT_VARIANTS; return next; }
export function potMatch(shape) {
  for (const [kind, t] of Object.entries(POT_TARGETS)) if (t.every((v, i) => v === shape[i])) return kind; return null; }
export function potRecipe(kind, from = POT_START) { const t = POT_TARGETS[kind], out = [];
  for (let s = 0; s < 3; s++) for (let n = (t[s] - from[s] + POT_VARIANTS) % POT_VARIANTS; n > 0; n--) out.push(s);
  return out; }
export const potKey = (shape) => shape.join(',');
export const potParse = (s) => { const a = typeof s === 'string' ? s.split(',').map(Number) : [];
  return a.length === 3 && a.every((v) => Number.isInteger(v) && v >= 0 && v < POT_VARIANTS) ? a : [...POT_START]; };
export const TRAP_FOOD = ['p3_gnats', 'p3_snail', 'p3_mussel', 'p3_ear'];
export const TRAP_NEEDED = 4;
export const isTrapFood = (id) => TRAP_FOOD.includes(id);
export const VASE_KIND = { p3_vase_slim: 'slim', p3_vase_urn: 'urn' };
export const FLOWER_KIND = { p3_flower_yellow: 'yellow', p3_flower_orange: 'orange', p3_rose: 'rose' };
export const FLOWER_ITEM = { yellow: 'p3_flower_yellow', orange: 'p3_flower_orange', rose: 'p3_rose' };
export const VASE_ITEM = { slim: 'p3_vase_slim', urn: 'p3_vase_urn' };
export function shrineUse(st, slot, item) { if (VASE_KIND[item]) {
    if (slot < 1 || slot > 2 || st.vases[slot - 1]) return null; return { kind: 'vase', value: VASE_KIND[item] }; }
  const flower = FLOWER_KIND[item]; if (!flower || st.flowers[slot]) return null;
  if (slot === 0) return flower === 'yellow' ? { kind: 'flower', value: flower } : null;
  if (!st.vases[slot - 1] || flower === 'yellow') return null; return { kind: 'flower', value: flower }; }
export const shrineComplete = (st) => st.flowers.every(Boolean);
export function selfTest() { const out = []; const check = (name, ok, info = '') => out.push({ name, ok: !!ok, info });
  check('slider: 26 格且互为反函数', Array.from({ length: SLIDER_N }, (_, i) => sliderIndex(...sliderRC(i)) === i).every(Boolean));
  check('slider: 起点空格在 25，邻居是 19 和 24', sliderNeighbors(25).sort((a, b) => a - b).join() === '19,24');
  let b = sliderBoard(), legal = true;
  for (const cell of SLIDER_SOLUTION) { const r = sliderPress(b, cell); if (!r) { legal = false; break; } b = r.board; }
  check('slider: 参考解每一步合法', legal); check('slider: 参考解走完解开', legal && sliderSolved(b), JSON.stringify(b));
  const bfs = sliderSolve(SLIDER_START); check('slider: BFS 能解起始盘面', !!bfs, bfs ? `${bfs.length} 步` : '');
  check('slider: 不相邻的点击无效', sliderPress(sliderBoard(), 0) === null && sliderPress(sliderBoard(), 25) === null);
  let step = 0, ok = true; const first = hivePress(0, 3); step = first.step;
  for (let k = 0; k < 6; k++) { const r = hivePress(step, HIVE_ORDER[k]); ok = ok && (k === 5 ? r.kind === 'done' : r.kind === 'next'); step = r.step; }
  check('hive: 任意孔 + 链上前 6 个孔 → 完成', ok && step === 7);
  check('hive: 点错复位', hivePress(3, 0).kind === 'wrong' && hivePress(3, 0).step === 0);
  check('pot: 细颈瓶配方 7 次点击', potRecipe('slim').length === 7 && potMatch(potRecipe('slim').reduce(potPoke, POT_START)) === 'slim');
  check('pot: 罐配方 7 次点击', potRecipe('urn').length === 7 && potMatch(potRecipe('urn').reduce(potPoke, POT_START)) === 'urn');
  const st = { vases: [null, null], flowers: [null, null, null] };
  check('shrine: 左柱只接黄花', shrineUse(st, 0, 'p3_flower_yellow')?.value === 'yellow' && shrineUse(st, 0, 'p3_rose') === null);
  check('shrine: 没有花瓶不能插橙花', shrineUse(st, 1, 'p3_flower_orange') === null && shrineUse(st, 1, 'p3_vase_urn')?.kind === 'vase');
  return { ok: out.every((x) => x.ok), checks: out }; }
