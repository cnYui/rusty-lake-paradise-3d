// 后两场共用建模零件；工厂的实例独立，静态几何与材质共享以控制绘制成本。
import * as THREE from 'three';
import { toon, unlit, canvasTexture, tex } from './materials.js';
export { THREE, canvasTexture, unlit };
export const PI = Math.PI;
export const TAU = PI * 2; const cache = new Map();
export const cached = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
export const mat = (color, outline = 0.0015) => cached(`late:mat:${color}:${outline}`, () => toon(color, { outline }));
export const wood = (color = '#96612E') => cached(`late:wood:${color}`, () => toon('#ffffff', { map: tex.wood({ base: color, seed: 47, lines: 7 }), outline: 0.002 }));
export const group = (name) => { const o = new THREE.Group(); o.name = name; return o; };
export function add(parent, geo, material, name, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material); m.name = name; m.position.fromArray(pos); m.rotation.fromArray(rot); parent.add(m); return m;
}
export function box(parent, name, size, pos, color = '#96612E', bevel = false) {
  const geo = cached(`late:box:${size}`, () => new THREE.BoxGeometry(...size));
  return add(parent, geo, typeof color === 'string' ? mat(color) : color, name, pos); }
export function cylinder(parent, name, r, height, pos, color = '#96612E', rot = [0, 0, 0], r2 = r, segments = 16) {
  return add(parent, cached(`late:cyl:${r}:${r2}:${height}:${segments}`, () => new THREE.CylinderGeometry(r, r2, height, segments)), typeof color === 'string' ? mat(color) : color, name, pos, rot);
}
export function sphere(parent, name, scale, pos, color = '#96612E') {
  const m = add(parent, cached('late:sphere', () => new THREE.SphereGeometry(1, 12, 8)), typeof color === 'string' ? mat(color) : color, name, pos); m.scale.fromArray(scale); return m;
}
export function torus(parent, name, radius, tube, pos, color = '#96612E', rot = [0, 0, 0], arc = TAU) {
  return add(parent, cached(`late:torus:${radius}:${tube}:${arc}`, () => new THREE.TorusGeometry(radius, tube, 5, 24, arc)), typeof color === 'string' ? mat(color) : color, name, pos, rot);
}
export function rod(parent, name, points, radius, color = '#3D332A') {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return add(parent, new THREE.TubeGeometry(curve, Math.max(10, points.length * 6), radius, 6, false), typeof color === 'string' ? mat(color) : color, name);
}
export function shape(parent, name, points, depth, color, pos = [0, 0, 0]) {
  const s = new THREE.Shape(); points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  return add(parent, new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), mat(color), name, pos); }
export function proxy(parent, name, size, pos) {
  const m = box(parent, name, size, pos, cached('late:proxy', () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })));
  m.userData.proxy = true; return m; }
export function textPlane(parent, name, size, pos, draw) { const texture = canvasTexture(256, 256, draw, { wrap: false });
  return add(parent, new THREE.PlaneGeometry(...size), unlit('#ffffff', { map: texture, side: THREE.DoubleSide }), name, pos);
}
export function frame(parent, name, w, h, pos, color = '#956632') {
  const root = group(name); parent.add(root); root.position.fromArray(pos);
  box(root, `${name}_back`, [w, h, 0.045], [0, 0, 0], '#30291F');
  for (const s of [-1, 1]) { box(root, `${name}_side`, [0.045, h, 0.055], [s * (w - 0.045) / 2, 0, 0.025], wood(color)); box(root, `${name}_rail`, [w, 0.045, 0.055], [0, s * (h - 0.045) / 2, 0.025], wood(color)); }
  return root; }
export function cabinet(name, w = 0.8, h = 0.8, d = 0.4, drawers = 0) {
  const root = group(name); box(root, `${name}_body`, [w, h, d], [0, h / 2, 0], wood());
  box(root, `${name}_top`, [w + 0.06, 0.05, d + 0.04], [0, h + 0.025, 0], wood('#AE763D'));
  if (drawers) for (let i = 0; i < drawers; i++) { const y = 0.12 + (h - 0.16) / drawers * (i + 0.5);
    box(root, `${name}_drawer_${i}`, [w - 0.07, (h - 0.2) / drawers, 0.025], [0, y, d / 2 + 0.018], wood('#AB6C28'));
    torus(root, `${name}_handle`, 0.035, 0.007, [0, y, d / 2 + 0.045], '#C5A550'); } else {
    box(root, `${name}_door`, [w - 0.09, h - 0.1, 0.025], [0, h / 2, d / 2 + 0.02], wood('#70523A'));
    sphere(root, `${name}_knob`, [0.018, 0.018, 0.014], [w * 0.3, h / 2, d / 2 + 0.045], '#C7A443'); }
  proxy(root, `${name}_hit`, [w, h, d], [0, h / 2, 0]); return root; }
export function urn(name = 'urn', color = '#86ABA2') { const root = group(name);
  cylinder(root, 'urn_foot', .095, .025, [0, .0125, 0], color, [0, 0, 0], .11);
  cylinder(root, 'urn_stem', .035, .065, [0, .0575, 0], color, [0, 0, 0], .065);
  cylinder(root, 'urn_bowl', .12, .14, [0, .16, 0], color, [0, 0, 0], .043, 24);
  torus(root, 'urn_rim', .12, .009, [0, .23, 0], color, [PI / 2, 0, 0]);
  cylinder(root, 'urn_soil', .11, .006, [0, .225, 0], '#4A4938');
  for (let i = 0; i < 14; i++) { const a = i * TAU / 14; rod(root, 'urn_flute', [[Math.cos(a) * .045, .095, Math.sin(a) * .045], [Math.cos(a) * .078, .15, Math.sin(a) * .078], [Math.cos(a) * .116, .222, Math.sin(a) * .116]], .002, mat('#54776F', false)); }
  root.userData.size = [.27, .24, .27]; return root; }
export function smallSafe(symbols = false) {
  const root = group(symbols ? 'safe3' : 'safe2'); root.add(cabinet('safe_case', .5, .48, .33));
  const door = group('safe_door'); door.position.set(-.205, .245, .19); root.add(door);
  box(door, 'safe_door_panel', [.4, .39, .035], [.2, 0, 0], '#655547');
  for (const x of [.02, .38]) box(door, 'safe_door_border', [.024, .39, .045], [x, 0, .01], '#362E27');
  for (const y of [-.18, .18]) box(door, 'safe_door_border', [.38, .024, .045], [.2, y, .01], '#362E27');
  sphere(door, 'safe_knob', [.025, .025, .015], [symbols ? .2 : .09, symbols ? -.075 : .02, .033], '#D0B127');
  if (!symbols) { cylinder(door, 'safe_keyhole', .008, .003, [.09, -.025, .034], '#262820', [PI / 2, 0, 0]); box(door, 'safe_keyhole_slot', [.006, .017, .004], [.09, -.033, .035], '#262820'); }
  const dials = [];
  if (symbols) for (let i = 0; i < 3; i++) { box(door, 'safe_dial_bezel', [.085, .11, .012], [.1 + i * .1, .065, .033], '#282A22');
    dials.push(textPlane(door, `safe_symbol_${i}`, [.068, .087], [.1 + i * .1, .065, .041], (g,w,h) => { g.fillStyle = '#C7A526'; g.fillRect(0,0,w,h); g.strokeStyle = '#3F482C'; g.lineWidth = 11; g.beginPath(); g.moveTo(w/2, 24); g.lineTo(28,h-38); g.lineTo(w-28,h-38); g.closePath(); g.moveTo(w/2,24); g.lineTo(w/2,h-18); g.stroke(); }));
  }
  root.setState = ({ open = false } = {}) => { door.rotation.y = open ? -PI * .62 : 0; };
  root.setState(); root.userData.size = [.57,.53,.4]; return root; }
export function hotelWindow({ arched = false, curtains = false } = {}) {
  const root = group('hotel_window'); const w = arched ? .85 : 1.05, h = 1.65;
  const pane = shape(root, 'window_night', arched ? [[-w/2,0], [w/2,0], [w/2,1.22], [.3,1.43], [0,h], [-.3,1.43], [-w/2,1.22]] : [[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]], .02, '#173D38');
  for (const s of [-1,1]) { box(root, 'window_jamb', [.035, arched ? 1.22 : h, .055], [s*w/2,(arched ? 1.22 : h)/2,.025], '#BBB89C');
    if (arched) rod(root, 'window_arch', [[s*w/2,1.22,.025], [s*.29,1.45,.025], [0,h,.025]], .018, '#BBB89C'); }
  for (const x of [-w*.25,0,w*.25]) box(root, 'window_mullion', [.011, arched ? 1.43 : h, .023], [x,(arched ? 1.43 : h)/2,.045], '#9CA58B');
  for (const y of [.36,.85,1.2]) box(root, 'window_transom', [w,.012,.023], [0,y,.045], '#9CA58B');
  box(root, 'window_sill', [w+.14,.05,.13], [0,-.02,.045], '#BCB89E');
  for (const s of [-1,1]) shape(root, 'window_mountain', [[s*w/2,0],[s*w/2,.13],[s*.27,.25],[s*.2,.13],[s*.11,.29],[0,.08],[0,0]], .003, '#0B2828', [0,0,.026]);
  if (curtains) for (const s of [-1,1]) { const c=group('window_curtain'); root.add(c); c.position.x=s*(w/2+.02);
    for (let i=0;i<5;i++) rod(c, 'window_curtain_fold', [[s*(i*.022-.03),0,.08],[s*(i*.011+.005),.7,.08],[s*(i*.03-.04),h,.08]], .018, '#8E2026');
    box(c, 'window_tie', [.12,.025,.03], [s*.025,.7,.105], '#B99E48'); }
  root.userData.size=[w+.3,h+.08,.16]; return root; }
export function roomShell(name, origin, color, motif = 'feather') {
  const root = group(name); root.position.fromArray(origin);
  const wallTex = cached(`late:wall:${color}:${motif}`, () => canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h); for (let y = -128; y <= h; y += 128) for (let x = -128; x <= w; x += 128) {
      g.save(); g.translate(x + ((y / 128) % 2 ? 64 : 0), y); if (motif === 'feather') {
        g.strokeStyle = '#9BBBA8'; g.fillStyle = '#CBD6B7'; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(0, 123); g.bezierCurveTo(-18, 85, 13, 51, 0, 6); g.stroke(); for (const s of [-1, 1]) {
          g.save(); g.scale(s, 1);
          g.beginPath(); g.moveTo(0, 116); g.bezierCurveTo(52, 100, 48, 53, 20, 45); g.bezierCurveTo(3, 40, 5, 17, 26, 10); g.bezierCurveTo(49, -4, 61, 20, 45, 31); g.bezierCurveTo(32, 40, 27, 20, 35, 21); g.stroke();
          for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(2, 108 - k * 7); g.quadraticCurveTo(22 + k, 103 - k * 6, 26 + Math.sin(k * .65) * 10, 92 - k * 6); g.stroke(); }
          g.beginPath(); g.ellipse(31, 20, 11, 7, -.5, 0, TAU); g.stroke();
          for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(48 - k * 6, 107 + k * 2, 1.5, 2, 0, 0, TAU); g.fill(); }
          g.restore(); }
      } else { g.fillStyle = '#E2DABF'; g.strokeStyle = '#D6CDB2'; g.lineWidth = 1; for (const s of [-1, 1]) {
          g.save(); g.scale(s, 1);
          for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(0, 82); g.bezierCurveTo(21 + k * 6, 62, 11 + k * 9, 13 + k * 2, 2 + k * 8, 12 + k * 7); g.bezierCurveTo(9 + k * 9, 55, 14 + k * 4, 63, 0, 82); g.fill(); g.stroke(); }
          g.beginPath(); g.moveTo(0, 86); g.bezierCurveTo(53, 62, 64, 85, 43, 98); g.bezierCurveTo(27, 107, 17, 88, 33, 86); g.bezierCurveTo(47, 82, 38, 98, 28, 94); g.bezierCurveTo(10, 87, 5, 109, 0, 117); g.fill(); g.stroke();
          g.beginPath(); g.ellipse(56, 45, 8, 15, .4, 0, TAU); g.fill(); g.restore(); }
        g.beginPath(); g.ellipse(0, 119, 6, 8, 0, 0, TAU); g.fill(); }
      g.restore(); }
  }, { repeat: [3, 2] })); const wall = toon('#ffffff', { map: wallTex, outline: false });
  box(root, 'north_wall', [4, 3.2, 0.08], [0, 1.6, -2], wall); box(root, 'west_wall', [0.08, 3.2, 4], [-2, 1.6, 0], wall);
  box(root, 'east_wall', [0.08, 3.2, 4], [2, 1.6, 0], wall); box(root, 'ceiling', [4, 0.08, 4], [0, 3.24, 0], '#C9C2AC');
  for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) box(root, 'floor_tile', [0.5, 0.04, 0.5], [-1.75 + x * 0.5, -0.02, -1.75 + z * 0.5], (x + z) % 2 ? '#AB7F7D' : '#D0CBC0');
  for (const z of [-1.95, 1.95]) box(root, 'skirting', [4, 0.16, 0.06], [0, 0.08, z], '#B8AE95');
  root.userData.size = [4, 3.2, 4]; return root; }
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noOutline } from './materials.js';
import { animate, wait, Ease } from '../core/tween.js';
export { RoundedBoxGeometry, mergeGeometries, noOutline, toon, animate, wait, Ease };
export const once = cached;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (k, a, b) => clamp01((k - a) / (b - a));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const opt = (o) => (o && typeof o === 'object' ? o : {});
export const isInstant = (o) => !!(o && typeof o === 'object' && o.instant === true);
export function run(instant, ms, fn, ease = Ease.inOutSine) { if (instant || ms <= 0) { fn(1); return Promise.resolve(); }
  return animate(ms, fn, ease); }
export function place(o, { name, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s, parent } = {}) { if (name) o.name = name;
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  if (s !== undefined) { if (Array.isArray(s)) o.scale.set(s[0], s[1], s[2]); else o.scale.setScalar(s); }
  if (parent) parent.add(o); return o; }
export const mesh = (geo, material, o = {}) => place(new THREE.Mesh(geo, material), o);
export const makeGroup = (o = {}) => place(new THREE.Group(), o);
export const rbox = (w, h, d, r = 0.008, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.max(0.0005, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
export const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, segs = 16, open = false) => new THREE.CylinderGeometry(rt, rb, h, segs, 1, open);
export const lathe = (profile, segs = 20) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), segs);
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
export function clean(g) { const n = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k);
  if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  if (!n.attributes.normal) n.computeVertexNormals(); n.clearGroups(); return n; }
export const mergeXf = (list) => mergeGeometries(list.map(([g, m]) => { const n = clean(g); if (m) n.applyMatrix4(m); return n; }));
export function planarUV(geo, fu, fv) { const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = fu(p.getX(i), p.getY(i), p.getZ(i)); uv[i * 2 + 1] = fv(p.getX(i), p.getY(i), p.getZ(i)); }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo; }
export function T(color, o = {}) {
  const key = 'toon:' + color + ':' + JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v));
  return cached(key, () => toon(color, o)); }
export const HIT_MAT = noOutline(new THREE.MeshBasicMaterial({ visible: false }));
export function hitBox(w, h, d, x, y, z, parent, name) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HIT_MAT);
  m.name = name || `${parent ? parent.name : 'hit'}_hit`; m.position.set(x, y, z); m.userData.proxy = true;
  if (parent) parent.add(m); return m; }
export function bake(root) { root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), victims = [], m4 = new THREE.Matrix4();
  const namedChain = (o) => { for (let p = o; p && p !== root; p = p.parent) if (p.name || p.userData?.noBake) return true; return false; };
  root.traverse((o) => {
    if (!o.isMesh || o.userData?.proxy || o.userData?.noBake || Array.isArray(o.material) || namedChain(o)) return;
    const g = clean(o.geometry); m4.copy(inv).multiply(o.matrixWorld); g.applyMatrix4(m4);
    let list = buckets.get(o.material); if (!list) buckets.set(o.material, (list = [])); list.push(g); victims.push(o); });
  for (const v of victims) v.removeFromParent(); for (const [material, geos] of buckets) {
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos);
    if (merged) root.add(new THREE.Mesh(merged, material)); }
  return root; }
