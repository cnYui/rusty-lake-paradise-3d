// World layout — the single source of truth for WHERE things are.
export const LAKE_Y = 0;
export const GROUND_Y = 0.5;
export const ISLAND_OUTLINE = [
  [-19, 46.5], [-25, 42.5], [-32, 35], [-37.5, 22], [-38, 8], [-33, -7], [-25, -21], [-13, -30.5],
  [1, -34.5], [14, -37.5], [23, -38.5], [32, -40.5], [37.5, -35], [40, -22], [39, -6], [37, 10],
  [33, 26], [27, 38], [21, 46.5], [10, 48.2], [0, 48.6], [-9, 48.2], ];
export const PALISADE = { z: 40, xMin: -30.5, xMax: 28.6, height: 4.2, logRadius: 0.17, gateGap: 4.4 };
export const SHED_FENCE = { height: 2.9, runs: [
    [[15, -13], [14.5, -13], [10.5, -13.5], [6, -13.3]],
    [[0, -13.3], [-6.8, -11.8], [-11.5, -12.75], [-14.3, -13.23], [-19.58, -13.47], [-25.27, -13.85], [-32.5, -14]],
    [[20, -15.6], [24.32, -15.45], [28.46, -15.79], [30.98, -14.87], [34.15, -14.01], [36.97, -13.98], [42.5, -14]], ], };
const SHED_LINE = [...SHED_FENCE.runs[1].slice().reverse(), ...SHED_FENCE.runs[0].slice().reverse(), [20, -13], ...SHED_FENCE.runs[2]];
export function shedLineZ(x) { const L = SHED_LINE; if (x <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) {
    const [x0, z0] = L[i - 1], [x1, z1] = L[i];
    if (x <= x1) return x1 === x0 ? Math.min(z0, z1) : z0 + ((z1 - z0) * (x - x0)) / (x1 - x0); }
  return L[L.length - 1][1]; }
export const P = { gate:        { pos: [0, GROUND_Y, 40], rotY: 0 }, dockSteps:   { pos: [0, GROUND_Y, 47.4], rotY: 0 },
  davidRock:   { pos: [-23.5, 0, 46.5] },
  david:       { pos: [-23.5, 0.95, 46.5], rotY: 0.35 }, bambooClump: { pos: [-12.5, GROUND_Y, 41.4] },
  bambooCane:  { pos: [-10.9, GROUND_Y, 41.6] },
  fruit:       { pos: [-6, GROUND_Y, 43.6], rotY: 0.3 }, shoreTree:   { pos: [9, GROUND_Y, 38.6] },
  rowboat:     { pos: [16.5, 0.08, 47.2], rotY: -0.5 },
  tower:       { pos: [-24, 2.2, 14], height: 38, radius: 6.9 }, forestPath:  { pos: [0, GROUND_Y, 33] },
  clearingG:   { pos: [0, GROUND_Y, 17] },
  margaret:    { pos: [-6, GROUND_Y, 17], rotY: 0.35 },
  goat:        { pos: [-3, GROUND_Y, 17.6], rotY: Math.PI / 2 },
  bucket:      { pos: [-2.3, GROUND_Y, 17.6] },
  whiteTreesG: [[3.5, GROUND_Y, 14.5], [6, GROUND_Y, 15.5], [8.5, GROUND_Y, 14.2]],
  pathGtoP:    { pos: [12, GROUND_Y, 13] }, clearingP:   { pos: [17, GROUND_Y, 3] },
  pumpTree:    { pos: [12, GROUND_Y, 1] },
  pump:        { pos: [19, GROUND_Y, 2], rotY: 0 },
  thorns:      { pos: [25, GROUND_Y, 3] }, pathPtoH:    { pos: [10, GROUND_Y, -1] },
  clearingH:   { pos: [4, GROUND_Y, -9] }, owlTotem:    { pos: [-2, GROUND_Y, -8], rotY: 0.25 },
  house:       { pos: [3, GROUND_Y, -14], rotY: 0, size: [6, 3.2, 5] },
  bigTreesH:   [[8.5, GROUND_Y, -11], [10.5, GROUND_Y, -13.5], [12.5, GROUND_Y, -10.5], [14.5, GROUND_Y, -13]],
  shedWall:    { pos: [17.5, GROUND_Y, -13], rotY: 0 }, shedDoor:    { pos: [17.5, GROUND_Y, -12.85], rotY: 0 },
  soulPath:    { pos: [21, GROUND_Y, -21] },
  soul:        { pos: [21, GROUND_Y, -22.5], rotY: 0 },
  lakeshore:   { pos: [24, GROUND_Y, -29] },
  temple:      { pos: [30.5, GROUND_Y, -35.5], rotY: -0.6, radius: 3.4, wallHeight: 4.2 },
  bloodPool:   { pos: [19.5, LAKE_Y, -42.5], radius: 4.5 },
  coffin:      { pos: [19.5, LAKE_Y, -42.5], rotY: 0.2 }, overviewCam: { pos: [2, 7.5, 150], target: [0, 6, 22], fov: 32 },
};
export const SETS = { house_int:  { origin: [300, 0, 0] }, temple_int: { origin: [400, 0, 0] },
  memory:     { origin: [500, 0, 0] }, };
export const v3 = (THREE, arr) => new THREE.Vector3(arr[0], arr[1], arr[2]); const _edgeCache = new WeakMap();
function edgesOf(outline) { let e = _edgeCache.get(outline); if (!e) { const n = outline.length;
    e = new Float64Array(n * 5); for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, az] = outline[j], [bx, bz] = outline[i]; const dx = bx - ax, dz = bz - az;
      e[i * 5] = ax; e[i * 5 + 1] = az; e[i * 5 + 2] = dx; e[i * 5 + 3] = dz; e[i * 5 + 4] = 1 / (dx * dx + dz * dz); }
    _edgeCache.set(outline, e); }
  return e; }
export function onIsland(x, z, outline = ISLAND_OUTLINE) { let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const [xi, zi] = outline[i], [xj, zj] = outline[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside; }
  return inside; }
export function shoreDistance(x, z, outline = ISLAND_OUTLINE) { const e = edgesOf(outline), n = outline.length;
  let best = Infinity, inside = false; for (let i = 0, j = n - 1; i < n; j = i++) {
    const o = i * 5, ax = e[o], az = e[o + 1], dx = e[o + 2], dz = e[o + 3];
    let t = ((x - ax) * dx + (z - az) * dz) * e[o + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - ax - dx * t, ez = z - az - dz * t, d2 = ex * ex + ez * ez; if (d2 < best) best = d2;
    const bx = ax + dx, bz = az + dz;
    if ((bz > z) !== (az > z) && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) inside = !inside; }
  const d = Math.sqrt(best); return inside ? -d : d; }
