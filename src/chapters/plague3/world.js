// 第三灾布景（docs/plague3_design.md 第 0、1、2 节）：把第一灾留下的世界改成“蛙灾已经结束、湖水干净”的样子，
import * as THREE from 'three';
import { makeProp } from '../../art/props.js';
import { makeCharacter } from '../../art/characters.js';
import { P, SETS } from '../../art/layout.js';
import { BUILDING_DIMS } from '../../art/buildings.js';
import { groveRoamAt, GROVE_LAYOUT } from '../../art/props_p3_grove.js';
import { MAX_SLOTS } from '../../shared/core/state.js';
import { T } from './text.js';
const HOUSE = SETS.house_int.origin; const TEMPLE = SETS.temple_int.origin;
export const GROVE_ORIGIN = [600, 0, 0];
export const SPOTS = { rockLeft: { pos: [-3.1, 0.5, 44.4], rotY: 0.25 }, rockRight: { pos: [3.1, 0.5, 44.6], rotY: -0.25 },
  digX: { pos: [0.1, 0.5, 44.5], rotY: 0 },
  flytrap: { pos: [5.0, 0.5, 16.4], rotY: 0 }, xTree: { pos: [-2.9, 0.5, 9.4], rotY: 0 },
  portal: { pos: [-2.9, 0.5, 7.6], rotY: 0 },
  mound: { pos: [19.4, 0.5, 4.6], rotY: 0 },
  hive: { pos: [12.9, 3.3, 2.1], rotY: 0 },
  margaret: { pos: [24.4, 0.5, -30.6], rotY: -0.35 },
  stump: { pos: [25.9, 0.5, -30.3], rotY: 0 },
  house: {
    gerard: { pos: [HOUSE[0] - 1.4, 0, HOUSE[2] - 0.9], rotY: 0 },
    jarTable: { pos: [HOUSE[0], 0, HOUSE[2] - 1.25], rotY: 0 },
    shovel: { pos: [HOUSE[0] + 0.42, 0.5, HOUSE[2] - 1.13], rotY: 0 },
    wheel: { pos: [HOUSE[0] + 1.3, 0, HOUSE[2] - 1.1], rotY: 0 },
    drawing: { pos: [HOUSE[0] + 2.0, 1.0, HOUSE[2] - 1.58], rotY: 0 }, }, temple: {
    stool: { pos: [TEMPLE[0] + 1.9, 0, TEMPLE[2] - 1.45], rotY: -0.3 }, }, };
export const W = { ctx: null, zones: null, gate: null, shedDoor: null, grove: null, groveArea: null, groveExitPortal: null,
  houseArea: null,
  spots: SPOTS, removedColliders: null, }; let groveExitOff = null; let groveLeaving = false;
export const instant = { instant: true };
export const numberFlag = (ctx, key, fallback = 0) => Number(ctx.flag(key) ?? fallback);
const cam = (pos, target, fov = 48) => ({ pos, target, fov });
const view = (ctx, id, pose, rest = {}) => ctx.views.define({ id, zone: 'exterior', cam: pose, ...rest });
export function hint(ctx, key, name) {
  return ctx.hintOnce(key, ctx.ui.touchMode && T[`${name}Touch`] ? T[`${name}Touch`] : T[name]); }
let propSeq = 0;
export function placeProp(parent, id, pos, { rotY = 0, scale = 1, props = {}, name = null } = {}) {
  const o = makeProp(id, props); o.position.fromArray(pos); o.rotation.y = rotY; o.scale.setScalar(scale);
  if (name) o.name = name; parent.add(o);
  if (typeof o.update === 'function') W.ctx.register('prop', `p3_${id}_${propSeq++}`, o); return o; }
export function character(ctx, id, spot, zone = 'exterior') { const rig = makeCharacter(id);
  rig.root.position.fromArray(spot.pos); rig.root.rotation.y = spot.rotY || 0; W.zones[zone].add(rig.root);
  ctx.register('char', `p3_${id}`, rig); return rig; }
export function closeup(ctx, id, object, back, { target = [0, 1, 0], eye = [0, 1.2, 2], fov = 40, zone = 'exterior', onEnter } = {}) {
  const val = (v) => (typeof v === 'function' ? v() : v); ctx.views.define({
    id, zone, closeup: true, back, look: 0, onEnter, cam: () => { object.updateWorldMatrix(true, false);
      const at = (p) => object.localToWorld(new THREE.Vector3(...val(p))).toArray();
      return { pos: at(eye), target: at(target), fov: val(fov) }; }, }); }
export function addCircle(x, z, r) { const c = [x, z, r]; W.ctx.world.colliders.circles.push(c); return c; }
export function removeCircle(c) { const a = W.ctx.world.colliders.circles; const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); }
export function addBox(x0, z0, x1, z1) { const b = [x0, z0, x1, z1]; W.ctx.world.colliders.boxes.push(b); return b; }
export function addHouseObstacles({ circles = [], boxes = [] } = {}) { const a = W.houseArea; a.circles.push(...circles);
  a.boxes.push(...boxes); W.ctx.views.defineRoamArea('house_int', a); }
export async function giveItem(ctx, id, from) { if (ctx.state.inventory.length >= MAX_SLOTS) { ctx.sfx('wrong');
    await ctx.say(T.inventoryFull); return false; }
  return ctx.give(id, { from }); }
function removePlague1Colliders(col) { const near = (x, z, p, tol) => Math.hypot(x - p.pos[0], z - p.pos[2]) < tol;
  const PROPS = [[P.pump, 0.45], [P.owlTotem, 0.6], [P.margaret, 0.55], [P.bucket, 0.3]];
  const removed = { circles: [], segments: [] }; col.circles = col.circles.filter((c) => { const [x, z, r] = c;
    const hit = PROPS.some(([p, pr]) => near(x, z, p, 0.05) && Math.abs(r - pr) < 1e-6); if (hit) removed.circles.push(c);
    return !hit; }); col.segments = col.segments.filter((s) => { const [ax, az, bx, bz, w] = s;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const hit = (near(mx, mz, P.rowboat, 0.3) && Math.abs(w - 0.62) < 1e-6) || (near(mx, mz, P.goat, 0.3) && Math.abs(w - 0.3) < 1e-6);
    if (hit) removed.segments.push(s); return !hit; }); return removed; }
function applyScenery(ctx) { ctx.world.lake.setBlood(0); ctx.world.lake.setPool(false);
  for (const n of ['gate_doors']) { const o = W.gate.getObjectByName(n); if (o) o.visible = false; }
  for (const n of ['shed_doors', 'padlock', 'shed_bolt']) { const o = W.shedDoor.getObjectByName(n); if (o) o.visible = false; }
}
function snapToGround(ctx) { const h = ctx.world.groundHeight; if (!h) return;
  for (const k of ['rockLeft', 'rockRight', 'digX', 'flytrap', 'xTree', 'portal', 'mound', 'margaret', 'stump']) {
    SPOTS[k].pos[1] = h(SPOTS[k].pos[0], SPOTS[k].pos[2]); }
}
export async function setup(ctx) { const ext = ctx.world.zones.exterior; const houseZone = ctx.world.zones.house_int;
  W.ctx = ctx; W.zones = { ...ctx.world.zones }; const anchor = (id) => ctx.world.anchor(id);
  const wpos = (id) => anchor(id).getWorldPosition(new THREE.Vector3()); snapToGround(ctx);
  W.removedColliders = removePlague1Colliders(ctx.world.colliders);
  W.gate = placeProp(ext, 'paradise_gate', anchor('gate').position.toArray(), { rotY: anchor('gate').rotation.y });
  W.shedDoor = placeProp(ext, 'shed_door', anchor('shedDoor').position.toArray(), { rotY: anchor('shedDoor').rotation.y });
  applyScenery(ctx); const grove = new THREE.Group(); grove.name = 'zone_p3_grove'; ctx.world.root.add(grove);
  ctx.views.registerZone('p3_grove', grove); W.zones.p3_grove = grove;
  W.grove = placeProp(grove, 'p3_grove_set', GROVE_ORIGIN, { props: { lights: true } });
  W.groveArea = groveRoamAt(GROVE_ORIGIN); ctx.views.defineRoamArea('p3_grove', W.groveArea);
  W.groveExitPortal = placeProp(grove, 'p3_grove_portal', [GROVE_ORIGIN[0], 0, GROVE_ORIGIN[2] + 12.4], { rotY: Math.PI });
  const grovePortalFog = W.groveExitPortal.getObjectByName('portal_fog'); if (grovePortalFog) grovePortalFog.position.z = 0;
  view(ctx, 'overview', cam(P.overviewCam.pos, P.overviewCam.target, P.overviewCam.fov), { fixed: true });
  view(ctx, 'beach_mid', cam([0, 2.4, 49.4], [0, 1.2, 41]), {
    back: 'overview', left: 'beach_left', right: 'beach_right', up: 'forest_path',
    onEnter: (c) => { hint(c, 'roam', 'hintRoam'); }, });
  view(ctx, 'beach_left', cam([-12.5, 2.2, 47.4], [-19.5, 1.5, 43]), { right: 'beach_mid', back: 'overview' });
  view(ctx, 'beach_right', cam([2.6, 2.2, 46.4], [7.4, 0.6, 50.4]), { left: 'beach_mid', back: 'overview' });
  view(ctx, 'forest_path', cam([0, 2.2, 38], [0, 2, 29]), { back: 'beach_mid', up: 'forest_clearing', upAt: [0, 1.2, 32] });
  view(ctx, 'forest_clearing', cam([-1, 2.5, 24], [1, 1.5, 14]), { back: 'forest_path', right: 'pump_clearing', up: 'house_clearing', upAt: [3, 1, -3] });
  view(ctx, 'pump_clearing', cam([16.4, 2.4, 10], [16.2, 1.4, 2]), { left: 'forest_clearing', up: 'house_clearing', upAt: [10, 1, -1] });
  view(ctx, 'house_clearing', cam([7, 2.3, -4], [3, 1.5, -11]), { back: 'forest_clearing', right: 'shed_clearing' });
  view(ctx, 'shed_clearing', cam([15, 2.2, -7], [17, 1.5, -13]), { left: 'house_clearing', up: 'soul_path', upAt: [20, 1, -18] });
  view(ctx, 'soul_path', cam([21, 2.2, -16.8], [21, 1.5, -23]), { back: 'shed_clearing', right: 'lake_shore' });
  view(ctx, 'lake_shore', cam([22.6, 2.4, -27.6], [26.5, 1.2, -33]), { left: 'soul_path', right: 'temple_door' });
  view(ctx, 'temple_door', cam([24.6, 2.5, -28.0], [30.2, 3.4, -35.4], 52), { left: 'lake_shore', up: 'temple_int', upAt: [31, 1.4, -36] });
  const o = wpos('house_int.center'); const HD = BUILDING_DIMS.house_int; W.houseArea = {
    bounds: [o.x - HD.width / 2, o.z + HD.wallZ, o.x + HD.width / 2, o.z + HD.wallZ + HD.depth],
    circles: [], boxes: [], eye: 1.65, floor: o.y, }; ctx.views.defineRoamArea('house_int', W.houseArea); ctx.views.define({
    id: 'house_int', zone: 'house_int', roam: true, back: 'house_clearing',
    cam: { pos: [o.x, 1.65, o.z + 2.3], target: [o.x, 1.3, o.z - 1.5], fov: 50 },
    onEnter: (c) => { hint(c, 'house', 'hintHouse'); }, }); ctx.views.define({
    id: 'temple_int', zone: 'temple_int', closeup: true, back: 'temple_door',
    cam: { pos: [TEMPLE[0], 2.2, TEMPLE[2] + 3.5], target: [TEMPLE[0], 1.45, TEMPLE[2] - 1.2], fov: 50 },
    onEnter: (c) => { W.templeEnter?.(c); }, }); const L = GROVE_LAYOUT; ctx.views.define({
    id: 'p3_grove', zone: 'p3_grove', roam: true, back: 'forest_clearing', cam: {
      pos: [GROVE_ORIGIN[0] + L.entry.pos[0], 1.65, GROVE_ORIGIN[2] + L.entry.pos[2]],
      target: [GROVE_ORIGIN[0] - 0.1, 1.3, GROVE_ORIGIN[2] + 0.5], fov: 50, },
    onEnter: (c) => { hint(c, 'grove', 'hintGrove'); }, });
  const overviewIsland = ctx.hotspots.makeProxy(40, 9, 6, [0, 3.6, 43], ext); ctx.hotspots.define({
    id: 'overview_island', views: ['overview'], object: overviewIsland, cursor: 'zoom',
    onClick: async () => { await ctx.go('beach_mid', { fade: true }); }, });
  const houseEntry = ctx.hotspots.makeProxy(2.8, 2.4, 1.5, [3, 1.1, -10.8], ext);
  ctx.hotspots.define({ id: 'house_entry', views: ['house_clearing'], object: houseEntry, cursor: 'zoom', goto: 'house_int' });
  const doorIn = wpos('house_int.door');
  const houseExit = ctx.hotspots.makeProxy(1.3, 2.3, 0.4, [doorIn.x, 1.15, doorIn.z - 0.15], houseZone);
  ctx.hotspots.define({ id: 'house_exit', views: ['house_int'], object: houseExit, cursor: 'zoom', goto: 'house_clearing' });
  const templeEntry = ctx.hotspots.makeProxy(3, 3, 2, [30.5, 1.4, -35.7], ext);
  ctx.hotspots.define({ id: 'temple_entry', views: ['temple_door'], object: templeEntry, cursor: 'zoom', goto: 'temple_int' });
  const groveExit = ctx.hotspots.makeProxy(3.4, 2.8, 0.5, [GROVE_ORIGIN[0], 1.4, GROVE_ORIGIN[2] + 11.6], grove);
  ctx.hotspots.define({ id: 'p3_grove_exit', views: ['p3_grove'], object: groveExit, cursor: 'zoom', goto: 'forest_clearing' });
  if (groveExitOff) { groveExitOff(); groveExitOff = null; }
  groveLeaving = false; groveExitOff = ctx.engine.onUpdate(() => {
    if (groveLeaving || ctx.views.current?.id !== 'p3_grove' || !ctx.views.freeMode || ctx.views.transitioning || ctx.ui.locked) return;
    const p = ctx.views.roamInfo().pos;
    if (Math.abs(p[0] - GROVE_ORIGIN[0]) >= 1.6 || p[2] - GROVE_ORIGIN[2] <= 10.8) return; groveLeaving = true;
    ctx.go('forest_clearing', { fade: true })
      .catch((err) => console.error('[p3] grove exit failed', err))
      .finally(() => { groveLeaving = false; }); }); }
export function sync(ctx) { if (!W.ctx) return; applyScenery(ctx); }
export const walkthrough = [
  { go: 'overview' }, { click: 'overview_island' }, { expectView: 'beach_mid' },
  { go: 'forest_path' }, { go: 'forest_clearing' }, { go: 'pump_clearing' }, { go: 'house_clearing' },
  { click: 'house_entry' }, { expectView: 'house_int' }, { click: 'house_exit' }, { expectView: 'house_clearing' },
  { go: 'shed_clearing' }, { go: 'soul_path' }, { go: 'lake_shore' }, { go: 'temple_door' },
  { click: 'temple_entry' }, { expectView: 'temple_int' }, { back: true }, { expectView: 'temple_door' },
  { go: 'beach_mid' }, ];
