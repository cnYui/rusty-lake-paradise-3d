// 小红书小工具包里的人物模型加载器：打包时替换 src/art/models.js（接口一样：CHAPTER_MODELS / preloadModels / getModel）。
import * as THREE from 'three';
import { toon } from '../shared/art-kit/materials.js';
const cache = new Map();
export const CHAPTER_MODELS = { dinner1: ['crow', 'toad', 'boar', 'pheasant', 'deer', 'rabbit', 'pigeon', 'bellboy'],
  dinner2: ['crow', 'toad', 'boar', 'pheasant', 'rabbit', 'pigeon', 'bellboy'],
  dinner3: ['crow', 'toad', 'boar', 'pheasant', 'pigeon', 'bellboy'],
  dinner4: ['crow', 'toad', 'boar', 'pheasant', 'bellboy'],
  dinner5: ['crow', 'toad', 'boar', 'pheasant', 'deer', 'rabbit', 'pigeon', 'bellboy', 'owl'], };
function b64ToBytes(chunks) { let total = 0; const parts = chunks.map((s) => { const bin = atob(s);
    const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); total += u.length;
    return u; }); const out = new Uint8Array(total); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out; }
const pad4 = (n) => (n + 3) & ~3;
function buildGeometry(m) { const { n, ni, box } = m; const bytes = b64ToBytes(m.data); const buf = bytes.buffer;
  let off = 0; const take = (Type, count, size) => { const a = new Type(buf.slice(off, off + count * size));
    off += pad4(count * size); return a; }; const qp = take(Int16Array, n * 3, 2); const qn = take(Int8Array, n * 3, 1);
  const qu = take(Uint16Array, n * 2, 2); const ji = take(Uint8Array, n * 4, 1); const qw = take(Uint8Array, n * 4, 1);
  const idx = take(Uint16Array, ni, 2); const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = box[k] + ((qp[i * 3 + k] + 32767) / 65534) * box[3 + k]; }
  const nor = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) nor[i] = qn[i] / 127;
  const uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = qu[i] / 65535;
  const wt = new Float32Array(n * 4); for (let i = 0; i < n; i++) {
    const s = qw[i * 4] + qw[i * 4 + 1] + qw[i * 4 + 2] + qw[i * 4 + 3] || 1;
    for (let k = 0; k < 4; k++) wt[i * 4 + k] = qw[i * 4 + k] / s; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(ji), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g; }
function loadImage(url) { return new Promise((resolve, reject) => { const img = new Image();
    img.onload = () => resolve(img); img.onerror = () => reject(new Error(`贴图载入失败：${url}`)); img.src = url; }); }
async function loadOne(id) { const d = window.__RLP_MODELS && window.__RLP_MODELS[id];
  if (!d) throw new Error(`没有内嵌模型数据：${id}`); const img = await loadImage(`./tex/${id}.jpg`);
  const map = new THREE.Texture(img); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
  map.needsUpdate = true; const geo = buildGeometry(d.mesh); d.mesh.data = null; const bones = d.bones.map((b) => {
    const bone = new THREE.Bone(); bone.name = b[0]; bone.position.fromArray(b[2]); bone.quaternion.fromArray(b[3]);
    bone.scale.fromArray(b[4]); return bone; }); const arm = new THREE.Group(); arm.name = d.armature.name;
  d.bones.forEach((b, i) => { (b[1] >= 0 ? bones[b[1]] : arm).add(bones[i]); });
  const mesh = new THREE.SkinnedMesh(geo, toon('#ffffff', { map })); mesh.name = `${id}_mesh`; mesh.castShadow = true;
  mesh.receiveShadow = true; mesh.frustumCulled = false; const scene = new THREE.Group(); scene.add(arm); scene.add(mesh);
  scene.updateMatrixWorld(true); const ibmBytes = b64ToBytes([d.ibm]);
  const ibm = new Float32Array(ibmBytes.buffer.slice(0, ibmBytes.length));
  const inverses = bones.map((_, i) => new THREE.Matrix4().fromArray(ibm, i * 16));
  mesh.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4()); const model = { scene, meta: d.meta };
  if (d.meta.antlerSplit) splitAntler(model); cache.set(id, model); }
function splitAntler(model) { let sm = null; model.scene.traverse((o) => { if (o.isSkinnedMesh && !sm) sm = o; });
  if (!sm) return; const g = sm.geometry; const pos = g.getAttribute('position'); const idx = g.index;
  const { cutY, xMax } = model.meta.antlerSplit; const body = [], outer = []; for (let i = 0; i < idx.count; i += 3) {
    const t = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)];
    const inOuter = t.every((v) => pos.getY(v) > cutY && pos.getX(v) < xMax);
    (inOuter ? outer : body).push(t[0], t[1], t[2]); }
  const make = (arr) => { const ng = new THREE.BufferGeometry();
    for (const k of Object.keys(g.attributes)) ng.setAttribute(k, g.attributes[k]);
    ng.setIndex(new THREE.BufferAttribute(new Uint32Array(arr), 1)); return ng; }; sm.geometry = make(body);
  model.scene.userData.outerGeom = make(outer); }
export async function preloadModels(ids = []) { await Promise.all(ids.map(async (id) => { if (cache.has(id)) return;
    cache.set(id, null); try { await loadOne(id); } catch (err) { console.warn(`[models] ${id} 载入失败，用方块占位代替：`, err);
      cache.set(id, null); }
  })); }
export function getModel(id) { return cache.get(id) || null; }
