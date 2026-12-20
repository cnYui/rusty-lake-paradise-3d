// 第三灾人物变体：回忆里的一家人（参考 13:20–13:36：白桦林岩壁前排成一排，像一张老照片；半透明淡入，玫瑰花瓣飘散后淡出）。
import {
  THREE, V, TAU, clamp, lerp, smooth, place, prep, sphere, lathe, orient, leafGeo, taperTube, line, blob, eye, FX, FY, faceSet, headSurface,
  canvasTexture, rng, mergeGeometries, ribbonGeo, getPropFactory, animate, Ease, } from './charkit.js';
import { hands, finish, lifeIdle, lockGeo, hairStrands, hairCap, torsoSkin, limbSkin, cloth, fabric } from './human.js';
import {
  gerardBody, gerardPockets, margaretBody, STOOP, seatedPose, mergePose as P, womanBody, SKIN_IDA, SKIN_GERARD,
  buildCaroline, holdUpright, nicholasBody, armsDown, bags, brow, } from './cast.js';
function merged(geos, mat, name = '') {
  const m = new THREE.Mesh(geos.length === 1 ? prep(geos[0]) : mergeGeometries(geos.map(prep), false), mat); m.name = name;
  m.castShadow = !mat.transparent; return m; }
function ownMaterials(obj) { const copies = new Map();
  const own = (m) => { if (!copies.has(m)) copies.set(m, m.clone()); return copies.get(m); };
  obj.traverse((o) => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material); });
  return obj; }
export function ghostFade(rig) { if (rig.ghostTwins) return rig; const depthMats = {}; const depthMat = (side) => {
    if (!depthMats[side]) {
      const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, opacity: 1, side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
      m.userData.outlineParameters = { visible: false }; depthMats[side] = m; }
    return depthMats[side]; }; const twins = [], meshes = [];
  rig.root.traverse((o) => { if (o.isMesh && !o.userData.proxy) meshes.push(o); }); for (const m of meshes) {
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!mat || mat.transparent || mat.visible === false) continue;
    const t = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, depthMat(mat.side)) : new THREE.Mesh(m.geometry, depthMat(mat.side));
    if (m.isSkinnedMesh) { t.bind(m.skeleton, m.bindMatrix); t.boundingSphere = m.boundingSphere; }
    t.name = `${m.name}:depth`; t.userData.ghostTwin = true; t.visible = false; t.renderOrder = -1;
    t.castShadow = false; t.receiveShadow = false; t.frustumCulled = m.frustumCulled; m.add(t); twins.push(t); }
  let on = false; rig.ghostTwins = twins; rig.setOpacity = (a = 1) => { const ghost = a < 0.999 && a > 0.001;
    for (const t of twins) t.visible = ghost; rig.root.traverse((o) => { if (!o.material || o.userData.ghostTwin) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) { const u = m.userData;
        if (!u.ghostBase) u.ghostBase = { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite };
        m.opacity = u.ghostBase.opacity * a; m.transparent = a < 1 || u.ghostBase.transparent;
        m.depthWrite = ghost ? false : u.ghostBase.depthWrite; if (u.outlineParameters) u.outlineParameters.alpha = a;
        if (ghost !== on) m.needsUpdate = true; } }); on = ghost; }; return rig; }
function prop(id, opts = {}) { const f = getPropFactory();
  try { const o = f ? f(id, opts) : null; return o ? ownMaterials(o) : null; } catch (e) { return null; }
}
function swapMaterial(rig, from, to) { rig.root.traverse((o) => { if (o.material === from) o.material = to; }); }
const BABY_SKIN = '#e9c9bd';
function paintBaby(kind) { return (g) => { if (kind === 'calm') { for (const s of [-1, 1]) {
        g.fillStyle = '#2a201c'; g.beginPath(); g.arc(FX(s * 0.3), FY(0.05), 0.06 * 256, 0, TAU); g.fill();
        line(g, [[s * 0.14, 0.27], [s * 0.3, 0.31], [s * 0.46, 0.27]], 4, 'rgba(150,95,50,0.75)'); }
      line(g, [[-0.03, -0.1], [0.03, -0.2]], 3.5, 'rgba(90,55,45,0.55)');
      line(g, [[-0.13, -0.44], [0, -0.47], [0.13, -0.44]], 5, '#6a3e33'); return; }
    for (const s of [-1, 1]) line(g, [[s * 0.12, 0.08], [s * 0.32, 0.03], [s * 0.5, 0.08]], 6);
    line(g, [[-0.16, -0.32], [0.04, -0.42], [0.18, -0.33], [0.1, -0.62], [-0.12, -0.58], [-0.16, -0.32]], 1);
    const p = [[-0.16, -0.32], [0.04, -0.42], [0.18, -0.33], [0.1, -0.62], [-0.12, -0.58]].map(([x, y]) => [FX(x), FY(y)]);
    g.beginPath(); g.moveTo(...p[0]); for (const q of p.slice(1)) g.lineTo(...q); g.closePath(); g.fillStyle = '#5d3930'; g.fill();
  }; }
function makeBaby(M, o = {}) { const sit = !!o.sit; const root = new THREE.Group(); root.name = o.name || 'baby';
  const g = new THREE.Group(); g.scale.setScalar(o.scale ?? 1); root.add(g);
  const wrap = M.toon('#ffffff', { map: fabric(o.wrap || '#e3e4df', { folds: 5, ink: 0.25, blocks: 2 }) });
  const skin = M.toon(o.skin || BABY_SKIN);
  const wraps = [place(sphere(0.07, sit ? 0.092 : 0.15, 0.06, 28, 20), [0, sit ? 0.03 : -0.02, 0])]; const skins = [];
  const head = new THREE.Group(); head.name = `${root.name}_head`; head.position.set(0, sit ? 0.162 : 0.135, 0.02); g.add(head);
  head.add(merged([sphere(0.042, 0.048, 0.04, 24, 16)], skin, `${root.name}_skull`));
  const face = faceSet(paintBaby(o.face || (sit ? 'calm' : 'sleep')));
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.08), M.unlit('#ffffff', { map: face('neutral'), transparent: true, depthWrite: false }));
  fm.name = `${root.name}_face`; fm.position.set(0, -0.005, 0.042); head.add(fm); if (o.hair) {
    const cap = new THREE.SphereGeometry(1, 22, 10, 0, TAU, 0, Math.PI * 0.4);
    const tuft = orient(leafGeo(0.034, 0.02, { at: 0.35, depth: 0.004, baseW: 0.8 }), V(0.004, 0.044, 0.018), [0.35, -0.55, 1], [0, 0.4, 1]);
    head.add(merged([place(cap, [0, 0.003, -0.006], [-0.42, 0, 0], [0.046, 0.053, 0.045]), tuft], M.toon('#ffffff', { map: hairStrands(o.hair, '#7a4316', 17) }), `${root.name}_hair`));
  }
  if (sit) { const pants = M.toon('#ffffff', { map: fabric(o.pants || '#8a4f2c', { folds: 4, ink: 0.3, blocks: 2 }) });
    const pg = [place(sphere(0.074, 0.046, 0.072, 20, 12), [0, -0.045, 0.004])]; for (const s of [-1, 1]) {
      pg.push(taperTube([V(s * 0.032, -0.05, 0.0), V(s * 0.036, -0.058, 0.07), V(s * 0.032, -0.062, 0.14)], 0.032, 0.025, 12, 10));
      skins.push(place(sphere(0.02, 0.022, 0.028, 12, 8), [s * 0.033, -0.06, 0.165]));
      wraps.push(taperTube([V(s * 0.058, 0.085, 0.0), V(s * 0.074, 0.035, 0.02), V(s * 0.062, -0.008, 0.05)], 0.02, 0.017, 10, 8));
      skins.push(place(sphere(0.016, 0.016, 0.017, 10, 8), [s * 0.058, -0.018, 0.064])); }
    g.add(merged(pg, pants, `${root.name}_pants`)); } else if (o.cloth !== false) {
    const tex = canvasTexture(128, 256, (c, w, h) => { c.fillStyle = '#ecece7'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(80,80,74,0.8)'; c.lineWidth = 3;
      c.beginPath(); for (let x = 0; x <= w; x += 12) c.lineTo(x, h - 30 + ((x / 12) % 2 ? 10 : 0)); c.stroke();
      c.beginPath(); for (let x = 0; x <= w; x += 12) c.lineTo(x, h - 50 + ((x / 12) % 2 ? 10 : 0)); c.stroke();
      c.strokeRect(4, 4, w - 8, h - 8); });
    const hang = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.22, 4, 8), M.toon('#ffffff', { map: tex, side: THREE.DoubleSide }));
    hang.position.set(-0.02, -0.17, 0.065); hang.rotation.z = 0.25; g.add(hang); }
  g.add(merged(wraps, wrap, `${root.name}_wrap`)); if (skins.length) g.add(merged(skins, skin, `${root.name}_hands`));
  root.userData.head = head; return root; }
function paintGerardYoung(g, v) { const closed = v === 'blink'; for (const s of [-1, 1]) {
    bags(g, s * 0.34, 0.03, 0.19, 0.1, s, { depth: 1.9, lines: 1, color: 'rgba(66,72,62,0.42)' });
    eye(g, s * 0.34, 0.04, 0.17, 0.08, s, { skin: SKIN_GERARD, lid: 0.56, pupil: 0.58, closed, droop: 0.06, lw: 6, crease: false, look: [0.08, 0] });
    brow(g, [[s * 0.1, 0.15], [s * 0.3, 0.235], [s * 0.6, 0.21]], 11, '#7a4a22');
    line(g, [[s * 0.3, -0.2], [s * 0.42, -0.4], [s * 0.38, -0.6]], 3.2, 'rgba(60,50,46,0.6)');
    line(g, [[s * 0.55, 0.0], [s * 0.62, -0.25], [s * 0.5, -0.55]], 2.6, 'rgba(60,50,46,0.28)'); }
  line(g, [[-0.07, 0.04], [-0.1, -0.16], [-0.05, -0.25], [0.08, -0.26]], 4, 'rgba(20,20,20,0.7)');
  if (v === 'talk') blob(g, [[-0.18, -0.52], [0, -0.55], [0.2, -0.52], [0.1, -0.72], [-0.08, -0.72]], '#321e1a'); else {
    line(g, [[-0.2, -0.55], [-0.08, -0.555], [0.1, -0.55], [0.22, -0.6]], 5.5);
    line(g, [[-0.1, -0.66], [0.04, -0.67], [0.12, -0.65]], 2.6, 'rgba(60,45,40,0.45)'); }
}
function youngGerardHair(rig) { const M = rig.mats, J = rig.joints, [rx, ry, rz] = rig.dims.headR;
  const hm = M.toon('#ffffff', { side: THREE.DoubleSide, map: hairStrands('#a4673a', '#563420', 64) });
  hairCap(rig, { front: 0.26 * Math.PI, side: 0.47 * Math.PI, back: 0.74 * Math.PI, scale: 1.08, top: 0.14, quiff: 0.2 }, hm);
  const at = (x, y, z) => V(x * rx, y * ry, z * rz); const locks = [
    [[at(-0.45, 0.95, -0.35), at(-0.1, 1.2, 0.25), at(0.35, 1.16, 0.62), at(0.8, 0.92, 0.6), at(1.02, 0.78, 0.4)], 0.38, 0.13],
    [[at(-0.65, 0.85, 0.1), at(-0.3, 1.1, 0.62), at(0.15, 1.02, 0.86), at(0.55, 0.84, 0.86), at(0.78, 0.66, 0.78)], 0.3, 0.1],
    [[at(-0.1, 1.08, -0.55), at(0.3, 1.26, -0.05), at(0.66, 1.3, 0.24), at(0.92, 1.24, 0.3)], 0.28, 0.1],
    [[at(0.25, 1.08, -0.6), at(0.65, 1.14, -0.25), at(0.98, 1.06, 0.0), at(1.16, 0.94, 0.08)], 0.24, 0.09],
    [[at(-0.8, 0.5, 0.2), at(-1.03, 0.3, 0.05), at(-1.06, 0.1, -0.12)], 0.18, 0.08],
    [[at(0.8, 0.5, 0.2), at(1.03, 0.3, 0.05), at(1.06, 0.1, -0.12)], 0.18, 0.08], ];
  for (const [pts, w, t] of locks) rig.ps.add(J.head, lockGeo(pts, rx * w, rx * t, { tip: 0.22 }), hm, 'hair'); }
function buildGerardYoung() { const rig = gerardBody('gerard_young', { hat: false, beard: false });
  rig.showTag('hair', false); youngGerardHair(rig); rig.face.tex = faceSet(paintGerardYoung);
  rig.face.cur = ''; rig.refreshFace(); rig.ps.build(rig); const yaw = 0.26; const stand = P(gerardPockets(rig), {
    body: [0, yaw, 0], torso: [-0.03, 0.02, 0.01], neck: [0.02, -0.04, 0], head: [0.05, -0.14, 0.03],
    legL: [-0.07, 0, 0.06], kneeL: [0.1, 0, 0], footL: [-0.03, 0.15, 0], legR: [0.01, 0, -0.04], footR: [0, -0.1, 0], });
  rig.POSES = { stand }; rig.setPose(stand); rig.hideHand('L', true); rig.hideHand('R', true);
  lifeIdle(rig, { breath: 0.016, sway: 0.009, look: 0.05, lookEvery: 6 }); rig.play('idle'); rig.apply();
  return ghostFade(rig); }
function margaretHair(rig) { const M = rig.mats, J = rig.joints, [rx, ry, rz] = rig.dims.headR;
  const hm = M.toon('#ffffff', { side: THREE.DoubleSide, map: hairStrands('#e4e2de', '#8d8b89', 27) });
  hairCap(rig, { front: 0.26 * Math.PI, side: 0.44 * Math.PI, back: 0.66 * Math.PI, scale: 1.08, top: 0.08, quiff: 0.05 }, hm);
  const dir = (x, y, z, r = 1.1) => V(x * rx, y * ry, z * rz).normalize().multiply(V(rx, ry, rz)).multiplyScalar(r);
  for (const s of [-1, 1]) { for (const [k, w] of [[0, 0.2], [1, 0.19], [2, 0.18]]) {
      const pts = [dir(s * 0.1, 0.95 - k * 0.12, 0.45 + k * 0.1), dir(s * (0.6 + k * 0.1), 0.78 - k * 0.2, 0.5), dir(s * (1.0 + k * 0.02), 0.3 - k * 0.18, 0.12), dir(s * (0.85 - k * 0.04), -0.05 - k * 0.1, -0.6)];
      rig.ps.add(J.head, lockGeo(pts, rx * w, rx * 0.06, { tip: 0.45 }), hm, 'hair'); }
  }
  rig.ps.add(J.head, place(sphere(rx * 0.42, ry * 0.3, rz * 0.3, 18, 12), [0, ry * 0.45, -rz * 1.02]), hm, 'hair'); }
function margaretBib(rig) { const Y = rig.Y; const apron = (rig.tags.apron || [])[0]?.material; if (!apron) return;
  const ks = [
    [Y.belt + 0.005, 0.146, 0.12, 0.006, 0.7], [Y.waist + 0.04, 0.15, 0.12, 0.01, 0.62], [Y.chest, 0.158, 0.118, 0.008, 0.52],
    [Y.armpit, 0.16, 0.112, -0.004, 0.46], [Y.shoulder - 0.005, 0.156, 0.1, -0.012, 0.42], [Y.shoulder + 0.03, 0.118, 0.084, -0.016, 0.5],
  ];
  torsoSkin(rig, ks.map(([y, w, d, cz, arc]) => ({ y, w: w * 1.06 + 0.005, d: d * 1.07 + 0.006, cz, arc })), apron, { tag: 'bib', armBlend: 0.4 });
  retag(rig, 'scarf', apron); }
function waistTie(rig) { const M = rig.mats, J = rig.joints, Y = rig.Y;
  const mat = M.toon('#ffffff', { map: fabric('#4f565b', { folds: 2, ink: 0.3, blocks: 2 }), side: THREE.DoubleSide });
  const y = Y.belt + 0.016 - rig.dims.hipY, w = 0.166, d = 0.141, cz = 0.008;
  rig.ps.add(J.body, lathe([[w, y - 0.015], [w, y + 0.015]], 40).scale(1, 1, d / w).translate(0, 0, cz), mat, 'sash');
  const a = -0.95, kx = Math.sin(a) * w * 1.02, kz = Math.cos(a) * d * 1.02 + cz;
  rig.ps.add(J.body, place(sphere(0.02, 0.017, 0.012, 14, 10), [kx, y, kz], [0, a, 0]), mat, 'sash');
  for (const [dx, len, tw] of [[-0.008, 0.13, 0.25], [0.012, 0.105, -0.2]]) {
    rig.ps.add(J.body, orient(leafGeo(len, 0.024, { at: 0.2, depth: 0.004, baseW: 0.75, tipW: 0.5 }), V(kx + dx, y - 0.008, kz + 0.006), [tw * 0.6, -1, 0.12], [Math.sin(a), 0, Math.cos(a)]), mat, 'sash');
  }
}
function buildMargaretBaby() { const rig = margaretBody('margaret_baby', { stool: true, seat: 0.4 });
  const M = rig.mats, J = rig.joints;
  rig.tags.scarf = (rig.tags.scarf || []).filter((m) => { if (m.parent === J.head) { m.removeFromParent(); return false; } return true; });
  margaretHair(rig); margaretBib(rig); waistTie(rig); rig.ps.build(rig); rig.bindSkins(); const seat = rig.stoolSeat || 0.4;
  const sit = P(seatedPose(rig, seat, { spread: 0.13, thigh: 1.45, back: -0.02 }), STOOP(0.55), { head: [-0.12, 0.05, 0.03] });
  const baby = makeBaby(M, { name: 'margaret_baby_infant', sit: true, scale: 1.3, hair: '#c27a35', pants: '#8a4f2c', face: 'calm' });
  baby.position.set(0.095, 0.655, 0.15); baby.rotation.y = 0.55; baby.userData.head.rotation.set(0.05, -0.4, 0);
  rig.root.add(baby); rig.baby = baby; const pose = rig.solve(sit, {
    R: { pos: [0.07, 0.67, 0.27], pole: [-1, -0.6, -0.2], aim: { fingers: [1, 0.15, -0.25], palm: [0.25, 0, -1] } },
    L: { pos: [0.235, 0.56, 0.33], pole: [1, -0.4, -0.5], aim: { fingers: [-0.2, 0, 1], palm: [-0.3, 1, 0] } }, });
  rig.POSES = { sit: pose }; rig.setPose(pose); rig.setHand('R', 'flat'); rig.setHand('L', 'relax');
  lifeIdle(rig, { breath: 0.01, sway: 0.006, look: 0.04, seated: true, lookEvery: 7, arms: 0 });
  const bh = baby.userData.head;
  rig._upd.push((dt, t) => { bh.rotation.z = Math.sin(t * 1.1) * 0.06; bh.rotation.x = 0.05 + Math.sin(t * 0.7 + 1) * 0.04; });
  rig.play('idle'); rig.apply(); return ghostFade(rig); }
const IDA_CHILD_H = 1.13;
function paintIdaChild(g, v) { const closed = v === 'blink' || v === 'closed'; for (const s of [-1, 1]) {
    bags(g, s * 0.36, 0.0, 0.17, 0.08, s, { depth: 0.9, lines: 0, color: 'rgba(100,90,110,0.18)' });
    eye(g, s * 0.36, 0.03, 0.23, 0.125, s, { skin: SKIN_IDA, white: '#ecece8', lid: closed ? 1 : 0.12, closed, droop: 0.02, pupil: 0, lw: 5, crease: false });
    if (!closed) { g.fillStyle = '#2a2322'; g.beginPath(); g.arc(FX(s * 0.36), FY(0.015), 0.04 * 256, 0, TAU); g.fill(); }
    line(g, [[s * 0.15, 0.25], [s * 0.38, 0.29], [s * 0.62, 0.24]], 3.5, '#6a3a25'); }
  line(g, [[0.0, 0.08], [-0.04, -0.2], [0.07, -0.27]], 3.2);
  if (v === 'talk') blob(g, [[-0.13, -0.52], [0, -0.48], [0.13, -0.52], [0.02, -0.62]], '#392927');
  else line(g, [[-0.14, -0.55], [0, -0.545], [0.14, -0.56]], 4.5); line(g, [[0.0, -0.64], [0.0, -0.74]], 2.5, '#3a3030'); }
function idaChildHair(rig) { const M = rig.mats, J = rig.joints, def = rig.headDef, [rx, ry, rz] = rig.dims.headR;
  const hm = M.toon('#ffffff', { side: THREE.DoubleSide, map: hairStrands('#b4461f', '#64240a', 39) });
  hairCap(rig, { front: 0.3 * Math.PI, side: 0.56 * Math.PI, back: 0.72 * Math.PI, top: 0.06, scale: 1.06 }, hm);
  for (const s of [-1, 1]) { for (let j = 0; j < 3; j++) {
      const pts = [[s * 0.03, 0.97], [s * (0.1 + j * 0.12), 0.82 - j * 0.02], [s * (0.2 + j * 0.17), 0.64 - j * 0.07]].map(([x, y], k) => headSurface(def, x, y).multiplyScalar(1.05 + k * 0.004));
      rig.ps.add(J.head, lockGeo(pts, rx * 0.1, rx * 0.035, { tip: 0.25 }), hm, 'fringe'); }
    for (const [dx, dy, wd] of [[0, 0, 0.2], [0.08, -0.06, 0.18]]) {
      const pts = [[s * (0.05 + dx), 0.98 + dy], [s * (0.5 + dx), 0.86 + dy], [s * (0.9 + dx * 0.3), 0.58 + dy], [s * 1.02, 0.1 + dy]].map(([x, y], k) => headSurface(def, x, y).multiplyScalar(1.05 + k * 0.01));
      rig.ps.add(J.head, lockGeo(pts, rx * wd, rx * 0.06, { tip: 0.5 }), hm, 'fringe'); }
  }
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) {
      const a = 1.1 + i * 0.32, x = s * Math.sin(a) * rx * 1.06, z = Math.cos(a) * rz * 1.04;
      const front = i < 2, end = -ry * (front ? 1.7 - (i % 2) * 0.1 : 1.3 + (i % 3) * 0.15);
      const zf = front ? rz * 0.3 : z;
      rig.ps.add(J.head, lockGeo([V(x * 0.92, ry * 0.5, z * 0.92), V(x * 1.06, -ry * 0.1, z * 1.02), V(x * (front ? 1.22 : 1.14), -ry * 0.8, front ? zf : z * 1.05), V(x * (front ? 1.32 : 1.2), end, front ? zf + 0.02 : z * 1.1)], rx * 0.24, rx * 0.06, { tip: 0.3 }), hm, 'long_hair');
    }
  }
}
function idaCollar(rig, mat) { const Y = rig.Y, front = rig.shirtFront, top = Y.neck + 0.004, w = 0.058, h = 0.05;
  for (const s of [-1, 1]) { const shape = new THREE.Shape(); shape.moveTo(s * 0.008, 0); shape.lineTo(s * w, -0.008);
    shape.quadraticCurveTo(s * (w + 0.004), -h * 0.62, s * w * 0.78, -h); shape.lineTo(s * 0.012, -h * 0.42);
    shape.closePath(); const g = new THREE.ShapeGeometry(shape, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i);
      p.setXYZ(i, x, top + yy, front(top + yy) + 0.012 - Math.pow(Math.abs(x) / (w * 1.05), 2) * 0.02); }
    g.computeVertexNormals(); torsoSkin(rig, null, mat, { tag: 'collar', geo: g }); }
}
function buildIdaChild() { const rig = womanBody('ida_child', {
    height: IDA_CHILD_H, seed: 73, dress: '#e3ddce', puff: true, puffBand: '#d3ccbb', skirtW: 0.27, hem: 0.15, pleats: 12, shoes: '#4a3626', legs: '#dad4cc',
    dims: { head: 0.092, headW: 0.82, headD: 0.88, shoulderW: 0.088, hip: 0.5, knee: 0.27, neck: 0.81 },
    head: { skin: SKIN_IDA, jaw: 0.22, chin: 0.08, crown: 0.1, flat: 0.08, nose: { top: 0.04, y: -0.24, len: 0.016, w: 0.0105, tip: 1.0, wing: 0.5 }, paint: paintIdaChild },
  }); const M = rig.mats, Y = rig.Y, sc = rig.dims.height / 1.62;
  const collar = M.toon('#f0ebe1', { side: THREE.DoubleSide, outline: 0.0035 }); idaCollar(rig, collar);
  torsoSkin(rig, null, M.toon('#efe9de', { outline: 0.002 }), { tag: 'buttons', geo: place(sphere(0.0065, 0.0065, 0.004, 10, 6), [0, Y.neck - 0.03, rig.shirtFront(Y.neck - 0.03) + 0.014]) });
  const yy = Y.belt + 0.03, fz = rig.shirtFront(yy);
  torsoSkin(rig, [{ y: yy - 0.016, w: 0.118 * sc, d: fz - 0.002, cz: 0.004 }, { y: yy + 0.02, w: 0.117 * sc, d: fz - 0.002, cz: 0.004 }], M.toon('#ffffff', { map: fabric('#ddd6c6', { folds: 2, ink: 0.25 }), side: THREE.DoubleSide }), { tag: 'sash', steps: 1, armBlend: 0 });
  rig.showTag('sleeve', false); const D = rig.dims, dressM = (rig.tags.skirt || [])[0]?.material;
  for (const side of ['L', 'R']) { limbSkin(rig, side, 'arm', [
      { s: -0.04, w: 0.024, d: 0.027, ox: -0.018 }, { s: -0.012, w: 0.039, d: 0.039, ox: -0.006 }, { s: 0.04, w: 0.041, d: 0.04 },
      { s: D.upper * 0.5, w: 0.04, d: 0.039 }, { s: D.upper * 0.62, w: 0.037, d: 0.036 },
    ], dressM, { tag: 'short_sleeve', cap: 'top' });
    limbSkin(rig, side, 'arm', [{ s: D.upper * 0.56, w: 0.0385, d: 0.0375 }, { s: D.upper * 0.63, w: 0.0385, d: 0.0375 }], M.toon('#c8c0ae', { side: THREE.DoubleSide, outline: 0.002 }), { tag: 'short_sleeve', steps: 1 });
  }
  idaChildHair(rig); hands(rig, 0.95, ['relax']); finish(rig);
  const hang = P(armsDown(rig, { spread: 0.07, bend: 0.14 }), { head: [0.05, 0.04, 0.03], neck: [0.03, 0, 0], torso: [0.01, 0, 0] });
  rig.POSES = { hang }; rig.setPose(hang);
  lifeIdle(rig, { breath: 0.01, sway: 0.006, look: 0.04, lookEvery: 7, arms: 0.4 });
  rig.headTop.position.y = rig.dims.headR[1] + 0.2; rig.play('idle'); rig.apply(); return ghostFade(rig); }
function fallbackRose(M) { const root = new THREE.Group(); root.name = 'p3_rose';
  root.add(merged([new THREE.CylinderGeometry(0.003, 0.0035, 0.22, 6).translate(0, 0.11, 0)], M.toon('#4f7a30'), 'rose_stem'));
  const head = new THREE.Group(); head.name = 'rose_head'; head.position.set(0, 0.224, 0); root.add(head);
  head.add(merged([place(sphere(0.03, 0.026, 0.03, 14, 10), [0, 0.022, 0])], M.toon('#d0231d'), 'rose_petal'));
  root.userData.head = head; return root; }
function makePetals(M, n = 12) {
  const group = new THREE.Group(); group.name = 'caroline_rose_petals'; group.visible = false;
  const geo = new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI * 0.4).scale(0.019, 0.007, 0.024);
  geo.translate(0, -0.006, 0);
  const mats = [M.toon('#d0231d', { side: THREE.DoubleSide, outline: 0.003 }), M.toon('#a3161a', { side: THREE.DoubleSide, outline: 0.003 })];
  const r = rng(53); const list = []; for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mats[i % 3 === 0 ? 1 : 0]);
    m.name = 'caroline_rose_petal'; m.castShadow = false; group.add(m); const a = (i / n) * TAU + r() * 0.5; list.push({
      m, a, delay: r() * 0.14, off: V(Math.cos(a) * 0.024, 0.006 + (r() - 0.4) * 0.03, Math.sin(a) * 0.02),
      d: V(Math.cos(a) * (0.1 + r() * 0.26) + 0.08, 0.9 + r() * 0.5, Math.sin(a) * (0.06 + r() * 0.16) + 0.04),
      q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * TAU, r() * TAU, r() * TAU)),
      axis: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), spin: (r() < 0.5 ? -1 : 1) * (2 + r() * 3), ph: r() * TAU, }); }
  const _q = new THREE.Quaternion(); group.userData.layout = (k, origin) => { for (const p of list) {
      const t = clamp((k - p.delay) / (1 - p.delay), 0, 1);
      const e = 0.35 * (1 - Math.pow(1 - t, 3)) + 0.65 * t * t * (1.2 - 0.2 * t);
      p.m.position.copy(origin).addScaledVector(p.off, 1 + t * 3).addScaledVector(p.d, e);
      p.m.position.x += Math.sin(t * 6 + p.ph) * 0.05 * t; p.m.position.z += Math.cos(t * 5 + p.ph) * 0.035 * t;
      p.m.quaternion.copy(p.q0).multiply(_q.setFromAxisAngle(p.axis, p.spin * t));
      const sc = t <= 0 ? 1 : 1 - smooth(clamp((t - 0.78) / 0.22, 0, 1)); p.m.scale.setScalar(Math.max(0.001, sc));
      p.m.visible = sc > 0.01; } }; return group; }
function retag(rig, tag, mat) { for (const m of rig.tags[tag] || []) m.material = mat; }
function restyleCaroline(rig) { const M = rig.mats, J = rig.joints, Y = rig.Y, sc = rig.dims.height / 1.62, D = rig.dims;
  const w = (x) => x * sc; const brown = cloth(rig, '#7d675c', { seed: 99, folds: 5, ink: 0.3 });
  const blue = cloth(rig, '#a9bcc5', { seed: 103, folds: 6, ink: 0.25 });
  retag(rig, 'skirt', cloth(rig, '#786459', { seed: 98, folds: 14, ink: 0.42, len: 0.75 })); retag(rig, 'bodice', brown);
  retag(rig, 'sleeve', blue); retag(rig, 'blouse', rig.skinMat); const hw = 0.066, y0 = Y.shoulder - 0.014;
  const gapAt = (ww) => Math.asin(clamp(hw / ww, 0, 0.97)); const at = (y) => { const ks = [
      [Y.chest, w(0.132), w(0.104), 0.018], [Y.armpit, w(0.136), w(0.094), 0.008], [Y.shoulder - 0.004, w(0.135), w(0.078), 0],
      [Y.shoulder + 0.026, w(0.1), w(0.068), -0.004], [Y.neck + 0.002, D.headR[0] * 0.55, D.headR[0] * 0.5, -0.006], ];
    let i = 0; while (i < ks.length - 2 && ks[i + 1][0] < y) i++;
    const a = ks[i], b = ks[i + 1], k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
    return { y, w: lerp(a[1], b[1], k) * 1.05 + 0.003, d: lerp(a[2], b[2], k) * 1.07 + 0.004, cz: lerp(a[3], b[3], k) }; };
  const ys = [Y.chest + 0.03, Y.armpit, y0 - 0.002, y0, Y.shoulder - 0.004, Y.shoulder + 0.026, Y.neck + 0.002];
  const keys = ys.map((y) => { const k = at(y); return { ...k, gap: y < y0 ? 0 : gapAt(k.w) }; });
  torsoSkin(rig, keys, brown, { tag: 'yoke', armBlend: 0.5 }); const trim = [];
  const front = (y, x) => { const k = at(y); return k.cz + k.d * Math.sqrt(Math.max(0.0001, 1 - (x / k.w) ** 2)); };
  const top = y0 + 0.045;
  for (const [x, y] of [[-hw, top], [-hw, y0 + 0.02], [-hw, y0], [-hw * 0.5, y0], [0, y0], [hw * 0.5, y0], [hw, y0], [hw, y0 + 0.02], [hw, top]]) trim.push(V(x, y, front(y, x) + 0.002));
  torsoSkin(rig, null, M.toon('#bda98f', { side: THREE.DoubleSide, outline: 0.002 }), {
    tag: 'trim', armBlend: 0, geo: ribbonGeo(trim, 0.014, { seg: 40, lift: 0.002, nrm: (p, o) => o.set(p.x * 1.5, 0, 1).normalize() }),
  }); torsoSkin(rig, [
    { y: Y.belt + 0.012, w: w(0.113) * 1.09 + 0.006, d: w(0.09) * 1.09 + 0.006, cz: 0.006 }, { y: Y.belt + 0.042, w: w(0.115) * 1.09 + 0.006, d: w(0.092) * 1.09 + 0.006, cz: 0.008 },
  ], M.toon('#3b302c', { side: THREE.DoubleSide, outline: 0.002 }), { tag: 'trim', steps: 1, armBlend: 0 });
  const cuff = M.toon('#ecebe5', { side: THREE.DoubleSide, outline: 0.0025 });
  for (const side of ['L', 'R']) limbSkin(rig, side, 'arm', [
    { s: D.upper + D.fore - 0.036, w: w(0.037), d: w(0.035) }, { s: D.upper + D.fore + 0.004, w: w(0.04), d: w(0.038) },
  ], cuff, { tag: 'cuff', steps: 1 }); const capTex = canvasTexture(256, 256, (g, ww, hh) => {
    const colors = ['#9fb0ba', '#c9bba5', '#d2d3d1', '#8599a6', '#b8a389', '#cfd1d0']; const n = 14;
    for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(0, (i / n) * hh, ww, hh / n + 1); g.fillStyle = 'rgba(60,48,40,0.5)'; g.fillRect(0, (i / n) * hh, ww, 2); }
  });
  for (const m of rig.tags.hat || []) m.material = m.material.map ? M.toon('#ffffff', { map: capTex }) : M.toon('#7d7468');
  const [rx, ry, rz] = D.headR, flap = M.toon('#b3ab9c', { outline: 0.003 }); for (const s of [-1, 1]) {
    const p = V(s * 0.95, -0.02, -0.06); rig.headDef(p);
    rig.ps.add(J.head, place(sphere(rx * 0.16, ry * 0.3, rz * 0.24, 14, 10), [p.x + s * rx * 0.1, p.y - ry * 0.02, p.z], [0, s * 0.25, 0]), flap, 'hat');
  }
  const hm = M.toon('#ffffff', { side: THREE.DoubleSide, map: hairStrands('#5a4234', '#2e2018', 41) });
  for (const s of [-1, 1]) { for (const [dy, wd] of [[0, 0.2], [-0.07, 0.17]]) {
      const pts = [[s * 0.03, 0.57 + dy], [s * 0.38, 0.52 + dy], [s * 0.72, 0.4 + dy], [s * 0.94, 0.2 + dy], [s * 1.0, -0.12 + dy]]
        .map(([x, y], k) => headSurface(rig.headDef, x, y).multiplyScalar(1.03 + k * 0.004));
      rig.ps.add(J.head, lockGeo(pts, rx * wd, rx * 0.05, { tip: 0.5 }), hm, 'hair'); }
  }
  rig.ps.build(rig); rig.bindSkins(); }
function buildCarolineRose() { const rig = buildCaroline(); rig.id = 'caroline_rose'; rig.root.name = 'caroline_rose';
  const M = rig.mats, J = rig.joints, Y = rig.Y; restyleCaroline(rig);
  const oldBaby = rig.root.getObjectByName('caroline_baby');
  if (oldBaby) { oldBaby.removeFromParent(); if (rig._upd.length === 1) rig._upd.length = 0; }
  const mount = new THREE.Group(); mount.name = 'caroline_rose_mount';
  J.handR.add(mount); mount.position.set(0.016, -0.085, 0.0); const rose = prop('p3_rose') || fallbackRose(M);
  rose.position.set(0, -0.07, 0); mount.add(rose);
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, 0, 0.1));
  holdUpright(rig, J.handR, mount, () => tilt); const head = rose.userData.head || null;
  const petals = makePetals(M); rig.root.add(petals); rig.rose = rose;
  const base = { head: [0.03, 0.03, -0.05], neck: [0.02, 0, 0], torso: [-0.01, -0.03, 0.02] };
  const raise = rig.solve(base, {
    R: { pos: [-0.24, Y.chin + 0.04, 0.12], pole: [-0.35, -1, 0.45], aim: { fingers: [0.15, 1, 0.1], palm: [0.5, 0, -0.8] } },
    L: { pos: [0.2, Y.hip - 0.03, 0.03], pole: [1, 0, -0.9], hand: [0.1, 0, 0.12] }, }); rig.POSES = { raise };
  rig.setPose(raise); rig.setHand('R', 'grip'); rig.setHand('L', 'relax');
  lifeIdle(rig, { breath: 0.01, sway: 0.006, look: 0.03, lookEvery: 7, arms: 0 }); let hasPetals = true, run = 0;
  const _o = V(); const show = (on) => { hasPetals = on; if (head) head.visible = on; petals.visible = false; };
  rig.dropPetals = async ({ instant = false } = {}) => { const my = ++run;
    if (!hasPetals || instant || !head) { show(false); return; }
    rig.jointToRoot(head, _o.set(0, 0.024, 0), _o); const origin = _o.clone(); show(false); petals.visible = true;
    await animate(3200, (k) => { if (my === run) petals.userData.layout(k, origin); }, Ease.linear);
    if (my === run) petals.visible = false; };
  rig.setState = (s = {}) => { run++; if (s.petals !== undefined) show(!!s.petals); return Promise.resolve(); };
  rig.getState = () => ({ petals: hasPetals }); rig.play('idle'); rig.apply(); return ghostFade(rig); }
const CAROLINE_FROM_NICK = [-0.42, 0, 0.22];
function nickBoots(rig, mat, { top = 0.55, r = [0.058, 0.05] } = {}) {
  const D = rig.dims, T = D.thigh, S = D.shin, from = T + S * (1 - top);
  for (const side of ['L', 'R']) limbSkin(rig, side, 'leg', [
    { s: from, w: r[0] * 1.1, d: r[0] * 1.07 }, { s: from + 0.02, w: r[0], d: r[0] * 0.98 },
    { s: lerp(from, T + S, 0.6), w: lerp(r[0], r[1], 0.6), d: lerp(r[0], r[1], 0.6), oz: 0.003 },
    { s: T + S + 0.01, w: r[1], d: r[1] * 1.05, oz: 0.006 },
  ], mat, { tag: 'boots', pleat: (th, k) => 0.03 * Math.sin(th * 2 + k * 9) * (1 - k) }); }
function nickScarf(rig) { const M = rig.mats, Y = rig.Y; rig.showTag('jabot', false); rig.showTag('collar', false);
  const stripeAt = (sw, gap) => M.toon('#ffffff', { map: fabric('#f1f0ec', { seed: 5, folds: 2, ink: 0.2, blocks: 0, stripes: ['rgba(88,88,90,0.8)', sw, gap] }), side: THREE.DoubleSide, outline: 0.003 });
  torsoSkin(rig, [
    { y: Y.neck - 0.05, w: 0.07, d: 0.064, cz: 0.002 }, { y: Y.neck - 0.005, w: 0.077, d: 0.07, cz: 0.006 }, { y: Y.neck + 0.045, w: 0.07, d: 0.065, cz: 0.002 },
    { y: Y.neck + 0.08, w: 0.056, d: 0.054, cz: -0.006 },
  ], stripeAt(26, 52), { tag: 'scarf', radial: 32, steps: 2, armBlend: 0 });
  const K = [[Y.hip - 0.03, 0.098], [Y.belt, 0.1], [Y.waist + 0.05, 0.108], [Y.chest, 0.118], [Y.armpit, 0.106], [Y.shoulder - 0.005, 0.086], [Y.shoulder + 0.03, 0.07]];
  const front = (y) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < y) i++; const a = K[i], b = K[i + 1]; return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0]), 0, 1)); };
  const tail = (x0, x1, top, bottom, width, sw) => { const pts = [];
    for (let i = 0; i <= 5; i++) { const k = i / 5, y = lerp(top, bottom, k); pts.push(V(lerp(x0, x1, k), y, front(y) + 0.014)); }
    torsoSkin(rig, null, stripeAt(sw, 70), {
      tag: 'scarf', armBlend: 0, geo: ribbonGeo(pts, width, { seg: 24, lift: 0.002, nrm: (p, o) => o.set(0, 0, 1), widthFn: (k) => 1 + k * 0.12 }),
    }); }; tail(-0.034, -0.05, Y.neck - 0.02, Y.belt + 0.06, 0.07, 34);
  tail(0.02, 0.03, Y.neck - 0.03, Y.waist + 0.0, 0.066, 34); }
function nickHair(rig) { const M = rig.mats, J = rig.joints, [rx, ry, rz] = rig.dims.headR; rig.showTag('hair', false);
  const hm = M.toon('#ffffff', { side: THREE.DoubleSide, map: hairStrands('#8d8c8a', '#3c3c3c', 7) });
  hairCap(rig, { front: 0.29 * Math.PI, side: 0.5 * Math.PI, back: 0.76 * Math.PI, scale: 1.07, top: 0.1, quiff: 0.14 }, hm);
  const at = (x, y, z) => V(x * rx, y * ry, z * rz); const locks = [
    [[at(0.1, 0.86, 0.66), at(0.3, 1.02, 0.2), at(0.55, 1.0, -0.4), at(0.64, 0.66, -0.9)], 0.28, 0.09],
    [[at(-0.3, 0.82, 0.6), at(-0.5, 0.9, 0.05), at(-0.74, 0.78, -0.55), at(-0.74, 0.4, -0.92)], 0.26, 0.09],
    [[at(-0.78, 0.7, 0.35), at(-1.06, 0.3, 0.2), at(-1.1, -0.1, 0.05)], 0.22, 0.08],
    [[at(0.78, 0.7, 0.35), at(1.06, 0.3, 0.2), at(1.1, -0.1, 0.05)], 0.22, 0.08], ];
  for (const [pts, w, t] of locks) rig.ps.add(J.head, lockGeo(pts, rx * w, rx * t, { tip: 0.35 }), hm, 'hair'); }
function buildNicholasStand() { const { rig } = nicholasBody('nicholas_stand'); const M = rig.mats, Y = rig.Y;
  swapMaterial(rig, cloth(rig, '#2a2a2e', { seed: 31, folds: 10, ink: 0.75 }), cloth(rig, '#6c655b', { seed: 31, folds: 5, ink: 0.3, len: 0.5 }));
  swapMaterial(rig, cloth(rig, '#efeee9', { seed: 33, folds: 4, ink: 0.25 }), cloth(rig, '#80502f', { seed: 34, folds: 4, ink: 0.3 }));
  swapMaterial(rig, cloth(rig, '#2c2b2d', { seed: 35, folds: 9, ink: 0.6 }), cloth(rig, '#6a645c', { seed: 35, folds: 4, ink: 0.3, len: 0.5 }));
  swapMaterial(rig, M.toon('#151515'), M.toon('#5a4232'));
  nickBoots(rig, cloth(rig, '#7a5e48', { seed: 36, folds: 4, ink: 0.3, len: 0.6 })); nickScarf(rig); nickHair(rig);
  rig.ps.build(rig); rig.bindSkins();
  const base = { body: [0, -0.16, 0], torso: [0, -0.02, 0.01], neck: [0.03, 0, 0], head: [0.06, 0.02, 0.05], legL: [0.02, 0, 0.04], legR: [-0.03, 0, -0.04], kneeR: [0.04, 0, 0] };
  const downR = { pos: [-0.18, Y.hip - 0.06, -0.01], pole: [-1, 0.3, -0.6], hand: [0, 0, 0.1] };
  const cx = CAROLINE_FROM_NICK[0], cz = CAROLINE_FROM_NICK[2]; rig.HAND_AT = {
    waist: [-0.03, Y.belt - 0.005, 0.15], shoulder: [cx + 0.12, 1.37, cz - 0.03], };
  const handOn = (at, side = 'L') => rig.solve(base, side === 'L'
    ? { L: { pos: at, pole: [1, -0.3, -0.6], aim: { fingers: [-1, -0.25, 0.1], palm: [0, -0.3, -1] } }, R: downR }
    : { R: { pos: at, pole: [-1, -0.4, -0.5], aim: { fingers: [0.3, -1, 0.2], palm: [0.4, -0.2, -1] } }, L: { pos: [0.21, Y.hip - 0.03, 0.03], pole: [1, 0.3, -0.6] } });
  rig.POSES = { waist: handOn(rig.HAND_AT.waist), shoulder: handOn(rig.HAND_AT.shoulder) }; rig.setPose(rig.POSES.waist);
  rig.setHand('L', 'flat'); rig.setHand('R', 'relax'); rig.restHandOn = (at, { side = 'L', instant = true } = {}) => {
    rig.setHand(side, 'flat'); rig.setHand(side === 'L' ? 'R' : 'L', 'relax');
    return rig.tweenPose(handOn(at, side), 600, Ease.inOutSine, instant); };
  lifeIdle(rig, { breath: 0.01, sway: 0.004, look: 0.03, lookEvery: 7, arms: 0 }); rig.play('idle'); rig.apply();
  return ghostFade(rig); }
export const MEMORY_LINEUP = { gerard_young: { pos: [-0.96, 0, -0.28], yaw: 0 },
  margaret_baby: { pos: [-0.58, 0, 0.0], yaw: 0 },
  ida_child: { pos: [-0.12, 0, 0.16], yaw: 0 },
  jakob_child: { pos: [0.18, 0, 0.12], yaw: 0 },
  caroline_rose: { pos: [0.54, 0, 0.0], yaw: 0 },
  nicholas_stand: { pos: [0.96, 0, -0.22], yaw: 0 }, };
export const CAST = { caroline_rose: buildCarolineRose, margaret_baby: buildMargaretBaby, ida_child: buildIdaChild,
  nicholas_stand: buildNicholasStand,
  gerard_young: buildGerardYoung, };
