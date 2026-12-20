// 网格石塔（src/art/models/tower.rlpm）：八角形四层石塔，用户给的 AI 模型减面 + 烘贴图后的静态网格。
import * as THREE from 'three';
import { flat } from '../shared/art-kit/materials.js';
export function makeTowerModel(m, pos) { const g = new THREE.Group(); g.name = 'tower';
  g.position.set(pos[0], pos[1] - 0.4, pos[2]); g.rotation.y = 0.12; const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2)); geo.setIndex(new THREE.BufferAttribute(m.index, 1));
  geo.computeBoundingSphere(); const mesh = new THREE.Mesh(geo, flat('#ffffff', { map: m.texture }));
  mesh.name = 'tower_body'; mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return g; }
