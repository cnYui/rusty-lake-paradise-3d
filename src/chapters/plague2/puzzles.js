// 第二灾谜题的纯逻辑（不依赖 three / DOM），章节和测试共用。规则来源：docs/plague2_design.md 第 3 节。
export const LILY_COLS = 6;
export const LILY_ROWS = 5;
export const LILY_CELL = 0.55;
export const LILY_LEVELS = [
  {
    start: [3, 3], goal: [0, 1], goalKind: 'stone', pads: [[2, 1], [3, 1], [4, 1]],
    solution: [[3, 1], [4, 1], [2, 1], [0, 1]], }, { start: [0, 1], goal: [3, 4], goalKind: 'stone',
    pads: [[1, 0], [3, 0], [4, 0], [2, 1], [4, 1], [1, 2], [2, 2], [3, 2], [4, 2], [4, 3]],
    solution: [[2, 1], [2, 2], [4, 2], [4, 3], [4, 1], [4, 0], [3, 0], [1, 0], [1, 2], [3, 2], [3, 4]], }, {
    start: [3, 4], goal: [2, 0], goalKind: 'stone', pads: [[2, 1], [0, 2], [1, 2], [0, 3], [2, 3], [1, 4], [2, 4]],
    solution: [[2, 4], [1, 4], [1, 2], [0, 2], [0, 3], [2, 3], [2, 1], [2, 0]], }, {
    start: [2, 0], goal: [5, 3], goalKind: 'stone',
    pads: [[0, 0], [1, 1], [3, 1], [0, 2], [1, 2], [2, 2], [1, 3], [2, 3], [3, 3]],
    solution: [[0, 0], [0, 2], [1, 2], [2, 2], [2, 3], [1, 3], [1, 1], [3, 1], [3, 3], [5, 3]], }, {
    start: [5, 3], goal: [2, 0], goalKind: 'stump',
    pads: [[0, 0], [1, 1], [3, 1], [0, 2], [1, 2], [2, 2], [1, 3], [2, 3], [3, 3]],
    solution: [[3, 3], [3, 1], [1, 1], [1, 3], [2, 3], [2, 2], [1, 2], [0, 2], [0, 0], [2, 0]], }, ];
export const cellKey = ([c, r]) => `${c},${r}`;
export const sameCell = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const inBoard = ([c, r]) => c >= 0 && c < LILY_COLS && r >= 0 && r < LILY_ROWS;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export function lilyLevel(level) { if (level && typeof level === 'object') return level;
  const def = LILY_LEVELS[(Number(level) || 1) - 1];
  if (!def) throw new Error(`lily level ${level} 不存在（只有 1..${LILY_LEVELS.length}）`); return def; }
const keySet = (pads) => (pads instanceof Set ? new Set(pads) : new Set((pads || []).map(cellKey)));
export function lilyReach(from) { const out = []; for (const [dc, dr] of DIRS) { for (const d of [1, 2]) {
      const cell = [from[0] + dc * d, from[1] + dr * d]; if (inBoard(cell)) out.push(cell); }
  }
  return out; }
export function lilyTargets(level, padsLeft, from) { const def = lilyLevel(level); const left = keySet(padsLeft);
  return lilyReach(from).filter((cell) => left.has(cellKey(cell)) || (left.size === 0 && sameCell(cell, def.goal))); }
export function lilyIsStuck(level, padsLeft, from) { const def = lilyLevel(level);
  if (sameCell(from, def.goal)) return false; return lilyTargets(def, padsLeft, from).length === 0; }
export function lilyJump(level, padsLeft, from, to) { const def = lilyLevel(level); const left = keySet(padsLeft);
  const reach = lilyReach(from).some((c) => sameCell(c, to));
  const arr = () => [...left].map((k) => k.split(',').map(Number));
  if (!reach) return { kind: 'illegal', padsLeft: arr(), stuck: false };
  if (sameCell(to, def.goal)) return { kind: left.size === 0 ? 'win' : 'fail', padsLeft: arr(), stuck: false };
  if (!left.has(cellKey(to))) return { kind: 'illegal', padsLeft: arr(), stuck: false }; left.delete(cellKey(to));
  const next = arr(); return { kind: 'move', padsLeft: next, stuck: lilyIsStuck(def, next, to) }; }
export function solveLily(level) { const def = lilyLevel(level); const path = []; const dfs = (from, left) => {
    for (const to of lilyTargets(def, left, from)) { path.push(to); if (sameCell(to, def.goal)) return true;
      const next = new Set(left); next.delete(cellKey(to)); if (dfs(to, next)) return true; path.pop(); }
    return false; }; return dfs(def.start, keySet(def.pads)) ? path.slice() : null; }
export function checkLilyPath(level, steps) { const def = lilyLevel(level);
  let from = def.start, left = def.pads.map((c) => c.slice()); for (let i = 0; i < steps.length; i++) {
    const res = lilyJump(def, left, from, steps[i]); const last = i === steps.length - 1;
    if (last ? res.kind !== 'win' : res.kind !== 'move') return { ok: false, at: i, reason: `第 ${i + 1} 步 ${cellKey(steps[i])} 判定为 ${res.kind}` };
    from = steps[i]; left = res.padsLeft; }
  return { ok: true, at: steps.length, reason: '' }; }
export const DIAL = { mid: { stepDeg: 45, steps: 8, start: 3 }, out: { stepDeg: 30, steps: 12, start: 8 }, };
export function dialNext(ring, step) { const r = DIAL[ring]; if (!r) throw new Error(`dial ring "${ring}" 不存在（mid | out）`);
  return (((Number(step) || 0) + 1) % r.steps + r.steps) % r.steps; }
export function dialSolved(mid, out) {
  return ((Number(mid) || 0) % DIAL.mid.steps) === 0 && ((Number(out) || 0) % DIAL.out.steps) === 0; }
export function dialClicksLeft(ring, step) { const r = DIAL[ring];
  return (r.steps - (((Number(step) || 0) % r.steps) + r.steps) % r.steps) % r.steps; }
export const IDA_COLORS = ['lime', 'orange', 'green', 'teal', 'lime', 'orange'];
export const IDA_FINAL_PHRASE = IDA_COLORS.length - 1;
export const IDA_PHRASE_COOLDOWN_MS = 1200;
export const POT_FROGS_NEEDED = 4;
export const SPAWN_PAIRS = [[7, 9], [1, 12], [4, 10], [3, 11], [2, 8], [5, 6]];
export const SPAWN = { count: 12, reeds: { 1: 'lr', 3: 'r', 7: 'r', 9: 'r', 11: 'r', 12: 'lr' }, full: 0xfff,
  pairs: SPAWN_PAIRS, initial() { return 0xfff; }, isOn(mask, i) { return ((mask >> (i - 1)) & 1) === 1; },
  press({ mask = 0xfff, pending = 0 } = {}, i) {
    if (!Number.isInteger(i) || i < 1 || i > 12 || !SPAWN.isOn(mask, i)) return { mask, pending, kind: 'ignored' };
    if (!pending) return { mask: mask & ~(1 << (i - 1)), pending: i, kind: 'first' };
    const pair = SPAWN_PAIRS.some(([a, b]) => (a === pending && b === i) || (b === pending && a === i));
    if (!pair) return { mask: 0xfff, pending: 0, kind: 'fail' }; const next = mask & ~(1 << (i - 1));
    return { mask: next, pending: 0, kind: next === 0 ? 'win' : 'pair' }; },
  isCleared(mask) { return (mask & 0xfff) === 0; },
  list(mask) { const out = []; for (let i = 1; i <= 12; i++) if (SPAWN.isOn(mask, i)) out.push(i); return out; }, };
export function selfTest() { const results = [];
  const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail }); LILY_LEVELS.forEach((def, i) => {
    const n = i + 1; const all = [def.start, def.goal, ...def.pads].map(cellKey);
    check(`lily ${n}: 格子都在棋盘内且不重叠`, [def.start, def.goal, ...def.pads].every(inBoard) && new Set(all).size === all.length);
    const ref = checkLilyPath(def, def.solution); check(`lily ${n}: 参考解合法`, ref.ok, ref.reason);
    check(`lily ${n}: 参考解踩遍所有叶子`, def.solution.length === def.pads.length + 1); const sol = solveLily(def);
    check(`lily ${n}: solveLily 有解`, !!sol && checkLilyPath(def, sol).ok, sol ? sol.map(cellKey).join(' ') : 'null');
    const early = lilyReach(def.start).some((c) => sameCell(c, def.goal));
    if (early) check(`lily ${n}: 提前跳上终点判失败`, lilyJump(def, def.pads, def.start, def.goal).kind === 'fail'); });
  for (let i = 0; i + 1 < LILY_LEVELS.length; i++) {
    check(`lily ${i + 1}→${i + 2}: 终点 = 下一关起点`, sameCell(LILY_LEVELS[i].goal, LILY_LEVELS[i + 1].start)); }
  check('lily: 第 1 关开局可跳的叶子 = (3,1)', JSON.stringify(lilyTargets(1, LILY_LEVELS[0].pads, LILY_LEVELS[0].start)) === JSON.stringify([[3, 1]]));
  check('lily: 无路可走判定', lilyIsStuck(1, [[0, 4]], [5, 0]) && !lilyIsStuck(1, [[2, 1]], [3, 1]));
  check('lily: 叶子没踩完跳上终点 = fail，踩完 = win', lilyJump(3, [[0, 2]], [2, 1], [2, 0]).kind === 'fail' && lilyJump(3, [], [2, 1], [2, 0]).kind === 'win');
  check('lily: 斜跳 / 3 格 / 空水面 = illegal', lilyJump(1, LILY_LEVELS[0].pads, [3, 3], [2, 1]).kind === 'illegal'
    && lilyJump(1, LILY_LEVELS[0].pads, [3, 3], [3, 0]).kind === 'illegal' && lilyJump(1, LILY_LEVELS[0].pads, [3, 3], [3, 2]).kind === 'illegal');
  let mid = DIAL.mid.start, out = DIAL.out.start, clicksMid = 0, clicksOut = 0;
  while (mid !== 0 && clicksMid < 20) { mid = dialNext('mid', mid); clicksMid++; }
  while (out !== 0 && clicksOut < 20) { out = dialNext('out', out); clicksOut++; }
  check('dial: 中圈点 5 次解开', clicksMid === 5 && dialClicksLeft('mid', DIAL.mid.start) === 5);
  check('dial: 外圈点 4 次解开', clicksOut === 4 && dialClicksLeft('out', DIAL.out.start) === 4);
  check('dial: 初始未解开、归零后解开', !dialSolved(DIAL.mid.start, DIAL.out.start) && dialSolved(mid, out));
  check('ida: 第 5 次变色是橙色', IDA_FINAL_PHRASE === 5 && IDA_COLORS[IDA_FINAL_PHRASE] === 'orange' && IDA_COLORS[0] === 'lime');
  let spawn = { mask: SPAWN.initial(), pending: 0 }; for (const i of SPAWN_PAIRS.flat()) spawn = SPAWN.press(spawn, i);
  check('spawn: 连续六对通关', SPAWN.isCleared(spawn.mask) && spawn.pending === 0);
  const first = SPAWN.press({ mask: SPAWN.initial(), pending: 0 }, 7); const wrong = SPAWN.press(first, 1);
  check('spawn: 首选沉下且错配清零', !SPAWN.isOn(first.mask, 7) && wrong.mask === SPAWN.full && wrong.pending === 0);
  return { ok: results.every((r) => r.ok), failed: results.filter((r) => !r.ok), passed: results.filter((r) => r.ok).length, total: results.length, results };
}
