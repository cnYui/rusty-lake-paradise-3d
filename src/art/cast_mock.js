// 第六到八灾的人物。章节一律调 makePerson(id)（文件末尾）：有正式模型的人物用网格 / 程序化人物，没有的用占位人物。
import * as THREE from 'three';
import { toon } from '../shared/art-kit/materials.js';
import { makeCharacter } from './characters.js';
import { gerardBody, davidBody, nicholasBody, margaretBody, armsDown, seatedPose, mergePose, STOOP } from './cast.js';
import { lifeIdle } from './human.js';
import { getModel, removableHat } from './rlpm.js';
import { buildMusicianModel } from './musician_model.js';
import { PATIENT_BACK_Y } from './p6_patient_surface.js';
const SKIN = '#e7d3bf';
export const MOCK_PEOPLE = {
  plague_doctor: { height: 1.86, coat: '#26232a', legs: '#1d1b20', hair: null, hat: 'top', beak: true, robe: true },
  gerard_patient: { height: 1.84, coat: '#ddd5c8', legs: '#6a5f55', hair: '#6e4a2c', hat: 'cap', mustache: true, shirtless: true },
  gerard_p7: { height: 1.84, coat: '#efe9df', legs: '#5a4636', vest: '#8e3f22', hair: '#6e4a2c', hat: 'fedora', mustache: true },
  margaret: { height: 1.47, coat: '#6e5641', legs: '#6e5641', apron: '#e8ddc6', hair: '#e7e3dc', hat: 'kerchief', robe: true },
  caroline: { height: 1.66, coat: '#7a4a2e', legs: '#7a4a2e', apron: '#f0ece2', hair: '#9c3f22', robe: true },
  ice_youth: { height: 1.78, coat: SKIN, legs: '#e9e4da', hair: '#c9a24a', shirtless: true },
  jakob_child: { height: 1.31, coat: '#e9e4da', legs: '#8a7b68', hair: '#7a4b2a' },
  nicholas_deer: { height: 1.88, coat: '#ecebe4', legs: '#ecebe4', hair: null, robe: true, deer: true },
  ida_snow: { height: 1.58, coat: '#f4f4f2', legs: '#f4f4f2', hair: '#d9d6cf', hat: 'bonnet', robe: true },
  musician_fat: { height: 1.8, coat: '#3d3a52', legs: '#2c2a33', hair: '#4a3324', hat: 'top', mustache: true, fat: true },
  musician_feather: { height: 1.76, coat: '#5a6b3d', legs: '#3a3528', hair: '#8a5a2c', hat: 'fedora', feather: true },
  musician_old: { height: 1.84, coat: '#6b5a48', legs: '#3d342c', hair: '#ecebe6', thin: true },
  seer: { height: 1.64, coat: '#2f4a46', legs: '#2f4a46', hair: '#b4361f', robe: true, eyes: '#f4f4ef', longHair: true },
  shadow: { height: 1.9, coat: '#101012', legs: '#101012', skin: '#141416', eyes: '#f4f4ef', robe: true },
  mother: { height: 1.62, coat: '#3c4a66', legs: '#3c4a66', apron: '#e8e2d2', hair: '#6e4a2c', robe: true, longHair: true },
};
const mesh = (geo, color, name, opts) => { const m = new THREE.Mesh(geo, toon(color, opts)); m.name = name; m.castShadow = true; return m; };
function hat(kind, headR) { const g = new THREE.Group(); g.name = 'hat'; if (kind === 'top') {
    g.add(mesh(new THREE.CylinderGeometry(headR * 1.75, headR * 1.75, 0.015, 24), '#151417', 'hat_brim'));
    const crown = mesh(new THREE.CylinderGeometry(headR * 0.95, headR * 1.0, 0.16, 20), '#151417', 'hat_crown'); crown.position.y = 0.08; g.add(crown);
    g.position.y = headR * 0.72; } else if (kind === 'fedora') {
    g.add(mesh(new THREE.CylinderGeometry(headR * 1.6, headR * 1.6, 0.012, 24), '#6b4a2e', 'hat_brim'));
    const crown = mesh(new THREE.CylinderGeometry(headR * 0.85, headR * 1.0, 0.11, 20), '#6b4a2e', 'hat_crown'); crown.position.y = 0.055; g.add(crown);
    g.position.y = headR * 0.7; } else if (kind === 'cap') {
    const crown = mesh(new THREE.SphereGeometry(headR * 1.04, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#b9b3a8', 'hat_crown'); g.add(crown);
    g.position.y = headR * 0.25; } else if (kind === 'kerchief' || kind === 'bonnet') {
    const color = kind === 'kerchief' ? '#d9cfae' : '#f6f4ef';
    const crown = mesh(new THREE.SphereGeometry(headR * 1.08, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), color, 'hat_crown'); g.add(crown);
    g.position.y = headR * 0.05; }
  return g; }
export function makeMockPerson(id, overrides = {}) {
  const spec = { ...(MOCK_PEOPLE[id] || MOCK_PEOPLE.gerard_p7), ...overrides };
  const H = spec.height, headR = H * 0.072, skin = spec.skin || SKIN;
  const root = new THREE.Group(); root.name = `mock_${id}`;
  const body = new THREE.Group(); body.name = 'body'; root.add(body); const parts = { body };
  const legH = H * 0.46, torsoH = H * 0.33; if (spec.robe) {
    const skirt = mesh(new THREE.CylinderGeometry(H * 0.1, H * 0.15, legH, 18), spec.legs, 'skirt'); skirt.position.y = legH / 2; body.add(skirt); parts.skirt = skirt;
  } else { for (const side of [-1, 1]) {
      const leg = new THREE.Group(); leg.name = side < 0 ? 'legL' : 'legR'; leg.position.set(side * H * 0.045, legH, 0);
      const shin = mesh(new THREE.CylinderGeometry(H * 0.032, H * 0.028, legH, 10), spec.legs, 'leg_mesh'); shin.position.y = -legH / 2; leg.add(shin);
      const foot = mesh(new THREE.BoxGeometry(H * 0.05, H * 0.03, H * 0.1), '#3b3029', 'foot'); foot.position.set(0, -legH + H * 0.015, H * 0.025); leg.add(foot);
      body.add(leg); parts[leg.name] = leg; }
  }
  const girth = spec.fat ? 1.5 : spec.thin ? 0.8 : 1;
  const torso = mesh(new THREE.CylinderGeometry(H * 0.085 * girth, H * 0.1 * girth, torsoH, 16), spec.coat, 'torso'); torso.position.y = legH + torsoH / 2; body.add(torso); parts.torso = torso;
  if (spec.fat) { const belly = mesh(new THREE.SphereGeometry(H * 0.15, 16, 12), spec.coat, 'belly'); belly.position.set(0, legH + torsoH * 0.3, H * 0.06); body.add(belly); }
  if (spec.vest) { const v = mesh(new THREE.CylinderGeometry(H * 0.088, H * 0.102, torsoH * 0.8, 16, 1, true), spec.vest, 'vest', { side: THREE.DoubleSide }); v.position.y = legH + torsoH * 0.45; body.add(v); }
  if (spec.apron) { const a = mesh(new THREE.BoxGeometry(H * 0.15, legH * 0.9, 0.01), spec.apron, 'apron'); a.position.set(0, legH * 0.55, H * 0.13); body.add(a); }
  for (const side of [-1, 1]) { const arm = new THREE.Group(); arm.name = side < 0 ? 'armL' : 'armR';
    arm.position.set(side * H * 0.11, legH + torsoH * 0.92, 0);
    const sleeve = mesh(new THREE.CylinderGeometry(H * 0.026, H * 0.022, H * 0.3, 10), spec.shirtless ? skin : spec.coat, 'arm_mesh'); sleeve.position.y = -H * 0.15; arm.add(sleeve);
    const hand = mesh(new THREE.SphereGeometry(H * 0.024, 10, 8), spec.deer ? '#ecebe4' : skin, 'hand'); hand.position.y = -H * 0.31; arm.add(hand);
    arm.rotation.z = side * 0.08; body.add(arm); parts[arm.name] = arm; }
  const holder = new THREE.Group(); holder.name = 'held'; holder.position.y = -H * 0.32; parts.armR.add(holder); parts.held = holder;
  const head = new THREE.Group(); head.name = 'head'; head.position.y = H - headR; body.add(head); parts.head = head;
  const skull = mesh(new THREE.SphereGeometry(headR, 20, 14), spec.deer ? '#a7855c' : skin, 'skull'); head.add(skull);
  const neck = mesh(new THREE.CylinderGeometry(headR * 0.4, headR * 0.45, H - headR * 1.6 - legH - torsoH, 10), skin, 'neck');
  neck.position.y = legH + torsoH + (H - headR * 1.6 - legH - torsoH) / 2; body.add(neck);
  for (const side of [-1, 1]) { const eye = mesh(new THREE.SphereGeometry(headR * 0.12, 8, 6), spec.eyes || '#1c1a1c', 'eye'); eye.position.set(side * headR * 0.36, headR * 0.12, headR * 0.9); head.add(eye); }
  if (spec.hair) { const hair = mesh(new THREE.SphereGeometry(headR * 1.04, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), spec.hair, 'hair'); hair.rotation.x = -0.25; head.add(hair); }
  if (spec.longHair) { const lh = mesh(new THREE.CylinderGeometry(headR * 0.95, headR * 1.15, headR * 2.4, 16, 1, true, Math.PI * 0.35, Math.PI * 1.3), spec.hair, 'hair_long', { side: THREE.DoubleSide }); lh.position.set(0, -headR * 0.75, -headR * 0.15); head.add(lh); }
  if (spec.mustache) { const m = mesh(new THREE.BoxGeometry(headR * 0.9, headR * 0.12, headR * 0.12), spec.hair || '#5a3a22', 'mustache'); m.position.set(0, -headR * 0.3, headR * 0.92); head.add(m); }
  if (spec.beak) { const beak = mesh(new THREE.ConeGeometry(headR * 0.42, headR * 2.2, 14), '#efe8da', 'beak');
    beak.rotation.x = Math.PI / 2 + 0.35; beak.position.set(0, -headR * 0.35, headR * 1.6); head.add(beak);
    skull.material = toon('#efe8da'); }
  if (spec.deer) { for (const side of [-1, 1]) {
      const antler = mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.34, 6), '#d8d0bf', 'antler');
      antler.position.set(side * headR * 0.6, headR * 1.2, 0); antler.rotation.z = -side * 0.5; head.add(antler); }
    const snout = mesh(new THREE.BoxGeometry(headR * 0.7, headR * 0.6, headR * 1.2), '#a7855c', 'snout'); snout.position.set(0, -headR * 0.35, headR * 0.9); head.add(snout);
  }
  if (spec.hat) head.add(hat(spec.hat, headR)); if (spec.feather) {
    const f = mesh(new THREE.SphereGeometry(headR * 0.2, 10, 6), '#efe6cf', 'feather'); f.scale.set(0.45, 3.4, 0.2);
    f.position.set(headR * 0.85, headR * 0.45, -headR * 0.2); f.rotation.z = -0.55; head.getObjectByName('hat').add(f); }
  const rig = { id, root, parts, placeholder: true, pose: 'stand', bobbing: true, setPose(p) {
      rig.pose = p; body.rotation.set(0, 0, 0); body.position.set(0, 0, 0);
      for (const k of ['legL', 'legR']) if (parts[k]) parts[k].rotation.x = 0; if (p === 'sit') {
        for (const k of ['legL', 'legR']) if (parts[k]) parts[k].rotation.x = -Math.PI / 2; body.position.y = 0.45 - legH;
        if (parts.skirt) { parts.skirt.scale.y = 0.55; parts.skirt.position.y = legH - legH * 0.275; }
      } else if (p === 'lie') { body.rotation.x = -Math.PI / 2; body.position.y = H * 0.1;
      } else if (parts.skirt) { parts.skirt.scale.y = 1; parts.skirt.position.y = legH / 2; } },
    setHeld(obj) { holder.clear(); if (obj) holder.add(obj); }, bob(on) { rig.bobbing = on; },
    update(dt, t) { if (rig.bobbing && rig.pose !== 'lie') head.position.y = H - headR + Math.sin(t * 1.6 + H) * 0.006; },
  }; root.userData.placeholder = true; root.userData.rig = rig; return rig; }
const SEAT = 0.45;
const withIdle = (rig, o = {}) => { lifeIdle(rig, { breath: 0.012, sway: 0.008, look: 0.06, ...o }); rig.play('idle'); rig.apply(); return rig; };
function deer() { const rig = makeCharacter('nicholas_deer'); rig.showCube(false); return rig; }
function ida() { const rig = makeCharacter('ida'); rig.showFrog(false); return rig; }
function caroline() { const rig = makeCharacter('caroline'); rig.root.getObjectByName('caroline_baby').visible = false; return rig; }
function feathered(rig) { const [rx, ry, rz] = rig.dims.headR; const g = new THREE.Group(); g.name = 'hat_feathers';
  if (rig.isModel) g.position.set(-0.132, 0.135, -0.03); else g.position.set(-rx * 1.25, ry * 1.0, -rz * 0.2);
  g.rotation.set(-0.5, 0, 0.35); [['#efe6cf', 0.15, 0], ['#8a5a2c', 0.12, 0.25]].forEach(([color, len, tilt]) => {
    const f = mesh(new THREE.SphereGeometry(0.5, 12, 8), color, 'feather');
    f.scale.set(0.024, len, 0.008); f.position.set(0, len * 0.45, 0); f.rotation.z = tilt; g.add(f); });
  rig.joints.head.add(g); return rig; }
const REAL = { plague_doctor: () => (getModel('doctor') ? makeCharacter('plague_doctor') : null),
  gerard_patient: () => makeCharacter('gerard_patient'),
  margaret: () => withIdle(margaretBody('margaret_seated', { seat: SEAT }), { seated: true }),
  nicholas_deer: deer,
  jakob_child: () => makeCharacter('jakob_child'), ida, caroline,
  ice_youth: () => makeCharacter('ice_youth'),
  gerard_p7: () => removableHat(withIdle(gerardBody('gerard_p7')), 'gerard'),
  musician_fat: () => buildMusicianModel('musician_fat') || withIdle(gerardBody('gerard_p8')),
  musician_feather: () => buildMusicianModel('musician_feather') || feathered(withIdle(davidBody('david_p8'))),
  musician_old: () => buildMusicianModel('musician_old') || withIdle(nicholasBody('nicholas_p8').rig),
  seer: ida,
  mother: caroline,
  shadow: () => makeCharacter('soul'),
  gerard_p9: () => withIdle(gerardBody('gerard_p9')),
  david_p9: () => withIdle(davidBody('david_p9')),
  nicholas_p9: () => withIdle(nicholasBody('nicholas_p9').rig),
  gerard_p10: () => withIdle(gerardBody('gerard_p10')),
  david_p10: () => withIdle(davidBody('david_p10')),
  nicholas_p10: () => withIdle(nicholasBody('nicholas_p10').rig),
  gerard_boar: () => makeCharacter('gerard_boar'),
  david_rabbit: () => makeCharacter('david_rabbit'),
  margaret_pigeon: () => makeCharacter('margaret_pigeon'),
  ida_pheasant: () => makeCharacter('ida_pheasant'), }; const OWN_POSE = new Set(['shadow']);
function adapt(rig, id) { const D = rig.dims, Y = rig.Y; const base = rig.setPose;
  const zero = {}; for (const k in rig.pose) zero[k] = OWN_POSE.has(id) ? rig.pose[k].slice() : [0, 0, 0];
  zero.body = zero.body || [0, 0, 0]; zero['body.p'] = [0, 0, 0];
  const stand = OWN_POSE.has(id) ? zero : mergePose(zero, armsDown(rig, { spread: 0.07, bend: 0.12 }));
  rig.POSES = { ...(rig.POSES || {}), stand }; if (Y && D.thigh) addPoses(rig, id, stand); return finishAdapt(rig, base); }
function addPoses(rig, id, stand) { const D = rig.dims, Y = rig.Y;
  const sitLegs = mergePose(stand, seatedPose(rig, SEAT, { spread: 0.1, thigh: 1.5, back: -0.02 }), { torso: [0.05, 0, 0] }, id === 'margaret' ? STOOP(0.7) : {});
  const lap = SEAT + 0.05 * D.height / 1.78 + 0.1;
  const sit = rig.solve(sitLegs, { L: { pos: [0.12, lap, 0.24], pole: [1, -0.4, -0.5] }, R: { pos: [-0.12, lap, 0.24], pole: [-1, -0.4, -0.5] } });
  const lie = mergePose(stand, { body: [-Math.PI / 2, 0, 0], 'body.p': [0, 0.13 - D.hipY, -D.hipY] });
  if (id === 'gerard_patient') Object.assign(lie, armsDown(rig, { spread: 0.075, bend: 0.025 }), {
    'body.p': [0, PATIENT_BACK_Y - D.hipY, -D.hipY], armL: [0, 0, 0.09], armR: [0, 0, -0.09],
    'head.p': [0, 0, 0.045], 'armL.p': [0, 0, -0.036], 'armR.p': [0, 0, -0.036],
    handL: [0, -0.12, 0.02], handR: [0, 0.12, -0.02], }); const kneelLegs = mergePose(stand, {
    'body.p': [0, D.thigh + 0.06 - D.hipY, -0.02], torso: [0.12, 0, 0], head: [0.1, 0, 0],
    legL: [0.05, 0, 0.06], kneeL: [1.5, 0, 0], footL: [1.1, 0, 0], legR: [0.05, 0, -0.06], kneeR: [1.5, 0, 0], footR: [1.1, 0, 0],
  }); const ky = Y.chest + D.thigh + 0.06 - D.hipY - 0.06;
  const kneel = rig.solve(kneelLegs, { L: { pos: [0.03, ky, 0.27], pole: [1, -1, -0.2] }, R: { pos: [-0.03, ky, 0.27], pole: [-1, -1, -0.2] } });
  Object.assign(rig.POSES, { sit, lie, kneel }); }
function finishAdapt(rig, base) { const J = rig.joints, root = rig.root;
  const holder = new THREE.Group(); holder.name = 'held'; holder.position.set(0, -0.07, 0.03); J.handR.add(holder);
  rig.parts = { ...rig.parts, body: root, head: J.head, armL: J.armL, armR: J.armR, held: holder }; rig.placeholder = false;
  rig.bob = () => {}; rig.setHeld = (obj) => { holder.clear(); if (obj) holder.add(obj); }; rig.setPose = (p) => {
    if (typeof p !== 'string') return base(p); rig.poseName = p; rig.basePose = rig.POSES[p] || rig.POSES.stand;
    base(rig.basePose); if (rig._idleFn) rig.play(p === 'lie' ? 'none' : 'idle'); };
  rig.reach = (side, pos, { pole, aim, hand } = {}) => base(rig.solve(rig.basePose, {
    [side]: { pos, pole: pole || [side === 'L' ? 1 : -1, -0.6, -0.4], aim, hand }, })); rig.setPose('stand'); return rig; }
export function makePerson(id) { const make = REAL[id]; const rig = make ? make() : null;
  if (!rig) return makeMockPerson(id); return rig.adapted ? rig : adapt(rig, id); }
