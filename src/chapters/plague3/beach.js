// 海滩（天堂门前）：左石的苍蝇拍、右石的贻贝、两石之间沙地上的 X、挖出来的滑块盒（docs/plague3_design.md 4.1）。
import { W, SPOTS, placeProp, closeup, hint, giveItem, instant, numberFlag, addCircle } from './world.js';
import { SLIDER_START, sliderBoard, sliderPress, sliderSolved, sliderMovable, sliderSolve, SLIDER_N } from './puzzles.js';
import { T } from './text.js';
let S;
export function readBoard(ctx) { const raw = ctx.flag('p3_slider_discs');
  const discs = typeof raw === 'string' ? raw.split(',').map(Number) : null;
  if (!discs || discs.length !== 3 || discs.some((d) => !Number.isInteger(d))) return sliderBoard(SLIDER_START);
  return { discs, empty: numberFlag(ctx, 'p3_slider_empty', SLIDER_START.empty) }; }
const writeBoard = (ctx, b) => { ctx.setFlag('p3_slider_discs', b.discs.join(',')); ctx.setFlag('p3_slider_empty', b.empty); };
export async function setup(ctx) { const ext = W.zones.exterior;
  const rockLeft = placeProp(ext, 'p3_symbol_rock', SPOTS.rockLeft.pos, { rotY: SPOTS.rockLeft.rotY, props: { symbol: 'dot' } });
  const rockRight = placeProp(ext, 'p3_symbol_rock', SPOTS.rockRight.pos, { rotY: SPOTS.rockRight.rotY, props: { symbol: 'cross' } });
  const digX = placeProp(ext, 'p3_dig_x', SPOTS.digX.pos); const swatter = placeProp(rockLeft, 'p3_swatter', [0, 0, 0]);
  const swSpot = rockLeft.getObjectByName('swatter_spot');
  swatter.position.copy(swSpot.position); swatter.rotation.copy(swSpot.rotation); swatter.scale.setScalar(swSpot.userData.scale || 1);
  const mussel = placeProp(rockRight, 'p3_mussel_shell', [0, 0, 0]);
  const muSpot = rockRight.getObjectByName('mussel_spot');
  mussel.position.copy(muSpot.position); mussel.quaternion.copy(muSpot.quaternion); mussel.scale.setScalar(muSpot.userData.scale || 1);
  const box = placeProp(digX, 'p3_slider_box', [0, 0, 0]); const boxSpot = digX.getObjectByName('box_spot');
  box.position.copy(boxSpot.position); box.scale.setScalar(boxSpot.userData.scale || 1); box.visible = false;
  S = { rockLeft, rockRight, digX, swatter, mussel, box }; Object.assign(W, S);
  addCircle(SPOTS.rockLeft.pos[0], SPOTS.rockLeft.pos[2], 0.5);
  addCircle(SPOTS.rockRight.pos[0], SPOTS.rockRight.pos[2], 0.5);
  closeup(ctx, 'p3_rock_left', rockLeft, 'beach_mid', { target: [-0.08, 0.28, 0.1], eye: [0.05, 0.62, 1.55], fov: 40 });
  closeup(ctx, 'p3_rock_right', rockRight, 'beach_mid', { target: [0.1, 0.22, 0.1], eye: [0.0, 0.55, 1.5], fov: 40 });
  closeup(ctx, 'p3_dig', digX, 'beach_mid', { target: [0.05, 0, 0], eye: [0.05, 1.75, 0.4], fov: 42 });
  closeup(ctx, 'p3_slider', box, 'p3_dig', {
    target: [0, 0.1, 0.02], eye: [0, 0.92, 0.17], fov: 42, onEnter: (c) => { hint(c, 'slider', 'hintSlider'); }, });
  ctx.hotspots.define({ id: 'p3_rock_left_zoom', views: ['beach_mid'], object: rockLeft, cursor: 'zoom', goto: 'p3_rock_left' });
  ctx.hotspots.define({ id: 'p3_rock_right_zoom', views: ['beach_mid'], object: rockRight, cursor: 'zoom', goto: 'p3_rock_right' });
  ctx.hotspots.define({
    id: 'p3_swatter', views: ['p3_rock_left'], object: swatter, cursor: 'grab', when: () => !ctx.flag('p3_swatter_taken'),
    onClick: async () => { if (!(await giveItem(ctx, 'p3_swatter', swatter))) return;
      ctx.setFlag('p3_swatter_taken'); swatter.visible = false; }, }); ctx.hotspots.define({
    id: 'p3_mussel', views: ['p3_rock_right'], object: mussel, cursor: 'use', when: () => !ctx.flag('p3_mussel_taken'),
    onClick: async () => { if (!ctx.flag('p3_mussel_open')) return ctx.say(T.musselStuck); await ctx.cutscene(async () => {
        if (!(await giveItem(ctx, 'p3_mussel', mussel))) return; ctx.setFlag('p3_mussel_taken'); await mussel.take(); }); },
    onItem: { p3_shovel: () => ctx.cutscene(async () => { if (ctx.flag('p3_mussel_open')) return;
        ctx.setFlag('p3_mussel_open'); ctx.state.select(null); ctx.sfx('wing'); await mussel.open(); }), }, });
  ctx.hotspots.define({ id: 'p3_dig_x', views: ['beach_mid'], object: digX, cursor: 'zoom', when: () => !ctx.flag('p3_x_dug'), goto: 'p3_dig' });
  ctx.hotspots.define({
    id: 'p3_dig_spot', views: ['p3_dig'], object: digX, cursor: 'use', when: () => !ctx.flag('p3_x_dug'), onItem: {
      p3_shovel: () => ctx.cutscene(async () => { if (ctx.flag('p3_x_dug')) return;
        ctx.setFlag('p3_x_dug'); ctx.state.select(null); ctx.sfx('squish'); await digX.dig();
        box.visible = true; box.setBoard(sliderBoard(SLIDER_START)); }), }, }); ctx.hotspots.define({
    id: 'p3_box', views: ['beach_mid', 'p3_dig'], object: box.getObjectByName('slider_box_hit'), cursor: 'zoom',
    when: () => !!ctx.flag('p3_x_dug') && !ctx.flag('p3_box_bulb_taken'), goto: 'p3_slider', });
  for (let i = 0; i < SLIDER_N; i++) { ctx.hotspots.define({
      id: `p3_cell_${i}`, views: ['p3_slider'], object: box.getObjectByName(`slider_cell_${i}`), cursor: 'pointer',
      when: () => !ctx.flag('p3_slider_solved') && sliderMovable(readBoard(ctx)).includes(i),
      onClick: () => ctx.cutscene(async () => { const step = sliderPress(readBoard(ctx), i); if (!step) return;
        writeBoard(ctx, step.board); ctx.sfx('click'); await box.slide(step.from, step.to); if (sliderSolved(step.board)) {
          ctx.setFlag('p3_slider_solved'); ctx.sfx('unlock'); await box.solve(); }
      }), }); }
  ctx.hotspots.define({
    id: 'p3_box_latch', views: ['p3_slider'], object: box.getObjectByName('slider_latch_hit'), cursor: 'use',
    when: () => !ctx.flag('p3_box_open'), onClick: async () => {
      if (!ctx.flag('p3_slider_solved')) return ctx.say(T.boxLocked);
      await ctx.cutscene(async () => { ctx.setFlag('p3_box_open'); ctx.sfx('lid'); await box.open(); }); }, });
  ctx.hotspots.define({
    id: 'p3_box_bulb', views: ['p3_slider'], object: box.getObjectByName('slider_bulb_hit'), cursor: 'grab',
    when: () => !!ctx.flag('p3_box_open') && !ctx.flag('p3_box_bulb_taken'), onClick: async () => {
      if (!(await giveItem(ctx, 'p3_bulb', box.getObjectByName('slider_bulb_hit')))) return;
      ctx.setFlag('p3_box_bulb_taken'); await box.takeBulb(); }, }); }
export function sync(ctx) { if (!S) return; const { swatter, mussel, digX, box } = S;
  swatter.visible = !ctx.flag('p3_swatter_taken');
  mussel.setState({ open: !!ctx.flag('p3_mussel_open'), taken: !!ctx.flag('p3_mussel_taken') });
  const dug = !!ctx.flag('p3_x_dug'); digX.setState({ dug }); box.visible = dug; const b = readBoard(ctx); box.setState({
    discs: b.discs, empty: b.empty, solved: !!ctx.flag('p3_slider_solved'),
    open: !!ctx.flag('p3_box_open'), bulbTaken: !!ctx.flag('p3_box_bulb_taken'), }); }
export const walkthrough = [
  { go: 'beach_mid' }, { click: 'p3_rock_left_zoom' }, { expectView: 'p3_rock_left' }, { click: 'p3_swatter' }, { expectItem: 'p3_swatter' }, { back: true },
];
export const shovelWalkthrough = [
  { go: 'beach_mid' }, { click: 'p3_rock_right_zoom' }, { expectView: 'p3_rock_right' },
  { click: 'p3_mussel' }, { use: 'p3_shovel', on: 'p3_mussel' }, { expectFlag: 'p3_mussel_open' }, { click: 'p3_mussel' }, { expectItem: 'p3_mussel' }, { back: true },
  { click: 'p3_dig_x' }, { expectView: 'p3_dig' }, { use: 'p3_shovel', on: 'p3_dig_spot' }, { expectFlag: 'p3_x_dug' },
  { click: 'p3_box' }, { expectView: 'p3_slider' }, ...sliderSolve(SLIDER_START).map((i) => ({ click: `p3_cell_${i}` })),
  { expectFlag: 'p3_slider_solved' }, { click: 'p3_box_latch' }, { expectFlag: 'p3_box_open' }, { click: 'p3_box_bulb' }, { expectItem: 'p3_bulb' },
  { back: true }, { back: true }, ];
