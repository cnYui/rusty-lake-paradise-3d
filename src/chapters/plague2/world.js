// 第二灾布景（docs/plague2_design.md 第 1、2、7 节）：把第一灾留下的世界改成“血灾已经结束”的样子，
import { makeProp } from '../../art/props.js';
import { buildForestMist } from '../../art/mist_p2.js';
import { P, SETS } from '../../art/layout.js';
import { BUILDING_DIMS } from '../../art/buildings.js';
import { T } from './text.js';
const KITCHEN = SETS.house_int.origin; const TEMPLE = SETS.temple_int.origin;
export const SPOTS = { david: { pos: [...P.david.pos], rotY: Math.PI - .12 }, davidRock: { pos: [...P.davidRock.pos] },
  lilyBoard: { pos: [5.3, 0.03, 49.5] },
  gerard: { pos: [-5.6, 0.5, 17.2], rotY: 0.6 },
  ida: { pos: [16.4, 0.5, 2.6], rotY: 0 },
  basin: { pos: [18.7, 0.5, 2.5], rotY: 0 }, woodPile: { pos: [27.4, 0.5, -32.2], rotY: 0.4 },
  kitchen: {
    origin: [...KITCHEN], chest: { pos: [KITCHEN[0] - 1.6, 0, KITCHEN[2] - 1.25], rotY: 0 },
    table: { pos: [KITCHEN[0] - 0.2, 0, KITCHEN[2] - 0.95], rotY: 0 },
    cauldron: { pos: [KITCHEN[0] + 1.1, 0, KITCHEN[2] - 0.85], rotY: 0 },
    margaret: { pos: [KITCHEN[0] + 1.55, 0, KITCHEN[2] - 1.2], rotY: -0.35 },
    memoryFrame: { pos: [KITCHEN[0] - 0.9, 0.55, KITCHEN[2] - 1.58], rotY: 0 }, }, temple: { origin: [...TEMPLE],
    stool: { pos: [TEMPLE[0] - 1.9, 0, TEMPLE[2] - 1.45], rotY: 0.3 },
    cabinet: { pos: [TEMPLE[0] + 1.9, 0, TEMPLE[2] - 1.6], rotY: -0.25 },
    painting: { pos: [TEMPLE[0], 1.35, TEMPLE[2] - 1.68] }, }, };
export const W = { ctx: null, zones: null, gate: null, shedDoor: null, davidRock: null, davidTop: null, mist: null,
  kitchenArea: null,
  spots: SPOTS, removedColliders: null, }; const cam = (pos, target, fov = 48) => ({ pos, target, fov });
const view = (ctx, id, pose, rest = {}) => ctx.views.define({ id, zone: 'exterior', cam: pose, ...rest });
export function hint(ctx, key, name) {
  return ctx.hintOnce(key, ctx.ui.touchMode && T[`${name}Touch`] ? T[`${name}Touch`] : T[name]); }
export function placeProp(parent, id, pos, { rotY = 0, scale = 1, props = {}, name = null } = {}) {
  const o = makeProp(id, props); if (Array.isArray(pos)) o.position.fromArray(pos); else if (pos) o.position.copy(pos);
  o.rotation.y = rotY; o.scale.setScalar(scale); if (name) o.name = name; parent.add(o); return o; }
export function addCircle(x, z, r) { W.ctx.world.colliders.circles.push([x, z, r]); }
export function addBox(x0, z0, x1, z1) { W.ctx.world.colliders.boxes.push([x0, z0, x1, z1]); }
export function addKitchenObstacles({ circles = [], boxes = [] } = {}) { const a = W.kitchenArea;
  a.circles.push(...circles); a.boxes.push(...boxes); W.ctx.views.defineRoamArea('house_int', a); }
export async function playEnding(ctx) { ctx.setFlag('plague2_complete'); await ctx.ui.ending(T.ending); }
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
export async function setup(ctx) { const ext = ctx.world.zones.exterior; const houseZone = ctx.world.zones.house_int;
  W.ctx = ctx; W.zones = ctx.world.zones; const anchor = (id) => ctx.world.anchor(id);
  const wpos = (id) => anchor(id).getWorldPosition(new ctx.THREE.Vector3());
  if (ctx.world.groundHeight) SPOTS.woodPile.pos[1] = ctx.world.groundHeight(SPOTS.woodPile.pos[0], SPOTS.woodPile.pos[2]);
  W.removedColliders = removePlague1Colliders(ctx.world.colliders);
  W.gate = placeProp(ext, 'paradise_gate', anchor('gate').position, { rotY: anchor('gate').rotation.y });
  W.shedDoor = placeProp(ext, 'shed_door', anchor('shedDoor').position, { rotY: anchor('shedDoor').rotation.y });
  W.davidRock = placeProp(ext, 'david_rock', SPOTS.davidRock.pos);
  W.davidTop = W.davidRock.getObjectByName('rock_top') || W.davidRock; W.mist = buildForestMist(); ext.add(W.mist.group);
  ctx.register('prop', 'p2_mist', { update: (dt, t) => { if (ext.visible) W.mist.update(dt, t, ctx.engine.camera); } });
  applyScenery(ctx);
  view(ctx, 'overview', cam(P.overviewCam.pos, P.overviewCam.target, P.overviewCam.fov), { fixed: true });
  view(ctx, 'beach_mid', cam([0, 2.4, 48], [0, 1.8, 39]), {
    back: 'overview', left: 'beach_left', right: 'beach_right', up: 'forest_path',
    onEnter: (c) => { hint(c, 'roam', 'hintRoam'); }, });
  view(ctx, 'beach_left', cam([-12.5, 2.2, 47.4], [-19.5, 1.5, 43]), { right: 'beach_mid', back: 'overview' });
  view(ctx, 'beach_right', cam([2.6, 2.2, 46.4], [7.4, 0.6, 50.4]), { left: 'beach_mid', back: 'overview' });
  view(ctx, 'forest_path', cam([0, 2.2, 38], [0, 2, 29]), { back: 'beach_mid', up: 'forest_clearing', upAt: [0, 1.2, 32] });
  view(ctx, 'forest_clearing', cam([-2, 2.5, 25], [-2.6, 1.5, 16]), { back: 'forest_path', right: 'pump_clearing', up: 'house_clearing', upAt: [3, 1, -3] });
  view(ctx, 'pump_clearing', cam([17, 2.4, 9], [17, 1.5, 2]), { left: 'forest_clearing', up: 'house_clearing', upAt: [10, 1, -1] });
  view(ctx, 'house_clearing', cam([7, 2.3, -4], [3, 1.5, -11]), { back: 'forest_clearing', right: 'shed_clearing' });
  view(ctx, 'shed_clearing', cam([15, 2.2, -7], [17, 1.5, -13]), { left: 'house_clearing', up: 'soul_path', upAt: [20, 1, -18] });
  view(ctx, 'soul_path', cam([21, 2.2, -16.8], [21, 1.5, -23]), { back: 'shed_clearing', right: 'lake_shore' });
  view(ctx, 'lake_shore', cam([25, 2.4, -31], [30, 1.5, -36]), { left: 'soul_path', right: 'temple_door' });
  view(ctx, 'temple_door', cam([24.6, 2.5, -28.0], [30.2, 3.4, -35.4], 52), { left: 'lake_shore', up: 'temple_int', upAt: [31, 1.4, -36] });
  const o = wpos('house_int.center'); const HD = BUILDING_DIMS.house_int; W.kitchenArea = {
    bounds: [o.x - HD.width / 2, o.z + HD.wallZ, o.x + HD.width / 2, o.z + HD.wallZ + HD.depth],
    circles: [], boxes: [], eye: 1.65, floor: o.y, }; ctx.views.defineRoamArea('house_int', W.kitchenArea);
  ctx.views.define({
    id: 'house_int', zone: 'house_int', roam: true, back: 'house_clearing',
    cam: { pos: [o.x, 1.65, o.z + 2.3], target: [o.x, 1.3, o.z - 1.5], fov: 50 },
    onEnter: (c) => { hint(c, 'house', 'hintHouse'); }, }); ctx.views.define({
    id: 'temple_int', zone: 'temple_int', closeup: true, back: 'temple_door',
    cam: { pos: [TEMPLE[0], 2.2, TEMPLE[2] + 3.5], target: [TEMPLE[0], 1.45, TEMPLE[2] - 1.2], fov: 50 }, });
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
}
export function sync(ctx) { if (!W.ctx) return; applyScenery(ctx); }
export const walkthrough = [
  { go: 'overview' }, { click: 'overview_island' }, { expectView: 'beach_mid' },
  { go: 'forest_path' }, { go: 'forest_clearing' }, { go: 'pump_clearing' }, { go: 'house_clearing' },
  { click: 'house_entry' }, { expectView: 'house_int' }, { click: 'house_exit' }, { expectView: 'house_clearing' },
  { go: 'shed_clearing' }, { go: 'soul_path' }, { go: 'lake_shore' }, { go: 'temple_door' },
  { click: 'temple_entry' }, { expectView: 'temple_int' }, { back: true }, { expectView: 'temple_door' },
  { go: 'beach_mid' }, ];
