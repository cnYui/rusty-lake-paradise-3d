// 第三灾 · 蚊灾和虱灾。章节对象：组合 world（布景 / 视图 / 导航）和 beach、forest、house、lake、temple、grove 六个部分。
import { defineItems } from './items.js';
import { HINTS } from './hints.js';
import { T, ACHIEVEMENTS } from './text.js';
import * as puzzles from './puzzles.js';
import * as world from './world.js';
import * as beach from './beach.js';
import * as forest from './forest.js';
import * as house from './house.js';
import * as lake from './lake.js';
import * as temple from './temple.js';
import * as grove from './grove.js';
import { chapterTitle } from './title.js';
import { SLIDER_START as ART_SLIDER_START, SLIDER_EYES as ART_SLIDER_EYES, SLIDER_CELLS } from '../../art/props_p3_beach.js';
import { HIVE_HOLES } from '../../art/props_p3_forest.js';
import { POT } from '../../art/props_p3_shared.js';
const PARTS = [world, beach, forest, house, lake, temple, grove];
function checkArt() { const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b); const checks = [
    ['滑块起始盘面', eq(ART_SLIDER_START, puzzles.SLIDER_START)], ['滑块目标格', eq(ART_SLIDER_EYES, puzzles.SLIDER_EYES)],
    ['滑块格子映射', SLIDER_CELLS.length === puzzles.SLIDER_N && SLIDER_CELLS.every((rc, i) => eq(rc, puzzles.sliderRC(i)))],
    ['蜂孔数量', HIVE_HOLES.length === puzzles.HIVE_HOLE_COUNT], ['陶轮目标器形', eq(POT.targets, puzzles.POT_TARGETS)],
    ['陶轮起始泥团', eq(POT.start, puzzles.POT_START)], ];
  return { ok: checks.every(([, ok]) => ok), checks: checks.map(([name, ok]) => ({ name, ok })) }; }
async function intro(ctx) { await ctx.go('overview', { instant: true }); await chapterTitle(ctx, T.chapter); }
export default { id: 'plague3', number: 3, title: { zh: '蚊灾和虱灾', en: 'Gnats & Lice' },
  label: { zh: '第三灾', en: 'Plague III' }, completeFlag: 'plague3_complete',
  hints: HINTS, async setup(ctx) { ctx.defineAchievements(ACHIEVEMENTS);
    ctx.p3 = { world: world.W, spots: world.SPOTS, puzzles, checkArt }; defineItems(ctx);
    for (const part of PARTS) await part.setup(ctx); }, async start(ctx, { skipIntro = false } = {}) {
    if (!skipIntro && !ctx.flag('intro_done')) await intro(ctx); ctx.setFlag('intro_done');
    if (!ctx.state.view || ctx.state.view === 'none') await ctx.go('overview', { instant: true }); }, sync(ctx) {
    for (const part of PARTS) part.sync(ctx); }, walkthrough: [
    ...world.walkthrough, ...beach.walkthrough, ...house.walkthrough, ...lake.walkthrough, ...temple.walkthrough,
    ...forest.hiveWalkthrough, ...forest.moundWalkthrough, ...forest.feedWalkthrough(['p3_gnats', 'p3_snail']),
    ...house.hairWalkthrough, ...house.wheelWalkthrough, ...beach.shovelWalkthrough,
    ...forest.feedWalkthrough(['p3_mussel', 'p3_ear']), ...forest.flowerWalkthrough, ...forest.chopWalkthrough,
    { click: 'p3_grove_entry' }, { expectView: 'p3_grove' },
    ...grove.berryWalkthrough, ...grove.sapWalkthrough, ...grove.davidWalkthrough, ...grove.shrineWalkthrough([
      { use: 'p3_flower_yellow', on: 'p3_shrine_slot_0' },
      { use: 'p3_vase_slim', on: 'p3_shrine_slot_1' }, { use: 'p3_vase_urn', on: 'p3_shrine_slot_2' }, ]),
    { click: 'p3_grove_exit' }, { expectView: 'forest_clearing' }, ...house.jarWalkthrough, ...temple.harveyWalkthrough,
    { go: 'forest_clearing' }, { click: 'p3_grove_entry' }, { expectView: 'p3_grove' }, ...grove.shrineWalkthrough([
      { use: 'p3_flower_orange', on: 'p3_shrine_slot_1' }, { use: 'p3_rose', on: 'p3_shrine_slot_2' }, ]),
    { expectFlag: 'p3_portrait_eyes' }, ...grove.memoryWalkthrough,
    { click: 'p3_grove_exit' }, ...temple.endingWalkthrough, ], };
