// The dollhouse shell: two storeys + attic, open at the front (+z), on a plinth and lawn.
// Units are roughly metres. Floors are tagged `userData.support` so items can be placed on them.
import * as THREE from 'three';
import { tex, rep } from './textures.js';
import { mat, box, cyl } from './prims.js';

export const Z0 = -2.9;  // inner face of the back wall
export const Z1 = 3.0;   // open front edge

// x0/x1 are the placement bounds; lamp is [x, z, ceilingY?].
export const ROOMS = [
  { id: 'attic', name: 'Attic', x0: -3.9, x1: 3.9, y: 6.0, h: 2.6, lamp: [0, 0.3, 8.25] },
  { id: 'bedroom', name: 'Bedroom', x0: -4.9, x1: 0.4, y: 3.0, h: 2.8, lamp: [-2.2, 0.8] },
  { id: 'bathroom', name: 'Bathroom', x0: 0.6, x1: 4.9, y: 3.0, h: 2.8, lamp: [2.75, 0.6] },
  { id: 'living', name: 'Living room', x0: -4.9, x1: 0.9, y: 0, h: 2.8, lamp: [-2.0, 0.8] },
  { id: 'kitchen', name: 'Kitchen', x0: 1.1, x1: 4.9, y: 0, h: 2.8, lamp: [3.0, 0.6] },
];
export const ROOM_BY_ID = Object.fromEntries(ROOMS.map(r => [r.id, r]));

// The room a point on a wall/ceiling belongs to (nearest by x when on a shared wall).
export function findRoom(p) {
  let best = null, bd = Infinity;
  for (const r of ROOMS) {
    if (p.y < r.y - 0.05 || p.y > r.y + r.h + 0.05) continue;
    if (p.x < r.x0 - 0.35 || p.x > r.x1 + 0.35 || p.z < Z0 - 0.35 || p.z > Z1 + 0.6) continue;
    const d = Math.abs(p.x - (r.x0 + r.x1) / 2);
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}

// Back-wall windows as [x0, y0, x1, y1].
const WINDOWS = [
  [-4.3, 1.0, -3.1, 2.2], [2.4, 1.3, 3.8, 2.2],
  [-4.2, 4.0, -3.0, 5.2], [2.3, 4.3, 3.5, 5.2],
  [-0.5, 6.6, 0.5, 7.4],
];
// Staircase in the living room, rising towards −x into a hole in the bedroom floor.
const STAIR = { x0: -2.6, x1: 0.4, z0: -2.9, z1: -2.0, steps: 10, rise: 0.3 };

const v2 = ([x, y]) => new THREE.Vector2(x, y);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// A wall outline with a doorway cut out of its bottom edge.
const door = (a0, a1, y0, y1, d0, d1, dt) => [[a0, y0], [d0, y0], [d0, dt], [d1, dt], [d1, y0], [a1, y0], [a1, y1], [a0, y1]];

function shapeFrom(pts, holes = []) {
  const s = new THREE.Shape(pts.map(v2));
  for (const [x0, y0, x1, y1] of holes) s.holes.push(new THREE.Path(rect(x0, y0, x1, y1).map(v2)));
  return s;
}
const winHoles = (x0, x1, y0, y1) => WINDOWS.filter(w => w[0] >= x0 && w[2] <= x1 && w[1] >= y0 && w[3] <= y1);
const extrude = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });

export function buildHouse() {
  const g = new THREE.Group();
  const EXT = mat('#f3d2bd'), TRIM = mat('#ffffff'), SLAB = mat('#c9925e'), CEIL = mat('#fffaf0');
  const surface = t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });

  const add = (m, ud) => {
    m.castShadow = true;
    m.receiveShadow = true;
    if (ud) Object.assign(m.userData, ud);
    g.add(m);
    return m;
  };
  // Flat interior surfaces (wallpaper, floors, ceilings). Shape UVs are in metres.
  const plane = (pts, holes, material, place, ud) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeFrom(pts, holes)), material);
    place(m);
    m.receiveShadow = true;
    if (ud) Object.assign(m.userData, ud);
    g.add(m);
    return m;
  };
  // Shape coordinates per orientation: back (x, y) · left (−z, y) · right (z, y) · floor (x, −z) · ceiling (x, z)
  const at = {
    back: z => m => { m.position.z = z; },
    left: x => m => { m.rotation.y = Math.PI / 2; m.position.x = x; },
    right: x => m => { m.rotation.y = -Math.PI / 2; m.position.x = x; },
    floor: y => m => { m.rotation.x = -Math.PI / 2; m.position.y = y; },
    ceil: y => m => { m.rotation.x = Math.PI / 2; m.position.y = y; },
  };
  const e = 0.002;

  // ---------- ground ----------
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(18, 64), mat('#8fcf6a', { roughness: 1 }));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.4;
  lawn.receiveShadow = true;
  lawn.userData.support = { room: 'garden' };
  g.add(lawn);
  add(box(11.0, 0.4, 7.0, '#8f5f36', 0, -0.2, -0.05, 0));
  for (const [x, z] of [[0, 4.3], [0.35, 5.3], [-0.2, 6.3], [0.2, 7.3]]) {
    const s = cyl(0.32, 0.34, 0.06, '#c9c3b8', x, -0.37, z, 20);
    s.scale.z = 0.75;
    s.userData.support = { room: 'garden' };
    g.add(s);
  }

  // ---------- shell ----------
  add(new THREE.Mesh(extrude(shapeFrom(rect(-5.1, 0, 5.1, 6.0), winHoles(-5.1, 5.1, 0, 6.0)), 0.2), EXT)).position.z = -3.1;
  add(new THREE.Mesh(extrude(shapeFrom([[-5.1, 6.0], [5.1, 6.0], [0, 8.75]], winHoles(-5, 5, 6, 9)), 0.2), EXT)).position.z = -3.1;
  add(box(0.2, 6.0, 6.1, EXT, -5.0, 3.0, -0.05, 0));
  add(box(0.2, 6.0, 6.1, EXT, 5.0, 3.0, -0.05, 0));

  const slab1 = add(new THREE.Mesh(extrude(shapeFrom(rect(-5.1, -3.0, 5.1, 3.1), [[STAIR.x0, -STAIR.z1, STAIR.x1, -STAIR.z0]]), 0.2), SLAB));
  slab1.rotation.x = -Math.PI / 2;
  slab1.position.y = 2.8;
  add(box(10.2, 0.2, 6.1, SLAB, 0, 5.9, -0.05, 0));

  // Partition walls with doorways.
  add(box(0.2, 2.8, 1.3, EXT, 1.0, 1.4, -2.25, 0));
  add(box(0.2, 2.8, 3.6, EXT, 1.0, 1.4, 1.2, 0));
  add(box(0.2, 0.7, 1.0, EXT, 1.0, 2.45, -1.1, 0));
  add(box(0.2, 2.8, 2.3, EXT, 0.5, 4.4, -1.75, 0));
  add(box(0.2, 2.8, 2.6, EXT, 0.5, 4.4, 1.7, 0));
  add(box(0.2, 0.7, 1.0, EXT, 0.5, 5.45, -0.1, 0));

  // White trim around the open front.
  add(box(10.44, 0.24, 0.06, TRIM, 0, 2.9, 3.03, 0));
  add(box(10.44, 0.24, 0.06, TRIM, 0, 5.9, 3.03, 0));
  for (const x of [-5.0, 5.0]) add(box(0.24, 6.0, 0.06, TRIM, x, 3.0, 3.03, 0));
  add(box(0.24, 2.8, 0.06, TRIM, 1.0, 1.4, 3.03, 0));
  add(box(0.24, 2.8, 0.06, TRIM, 0.5, 4.4, 3.03, 0));

  // ---------- rooms ----------
  const W = {
    living: surface(tex.stripes('#fff4cf', '#fbe6a5', 0.5)),
    kitchen: surface(tex.tiles('#eef8e4', '#cfe6bf', 0.3)),
    bedroom: surface(tex.dots('#fde6ee', '#f6b8cb', 0.35)),
    bathroom: surface(tex.tiles('#dff4f7', '#ffffff', 0.25)),
    attic: surface(tex.planks('#e2c29b', '#d3ae84', 0.8, true)),
  };
  const F = {
    living: surface(tex.planks('#b9824f', '#a8733f', 1.2)),
    kitchen: surface(tex.checker('#f4f4f4', '#3d3d3d', 0.6)),
    bedroom: surface(tex.dots('#d9a0b4', '#cf93a8', 0.12)),
    bathroom: surface(tex.checker('#ffffff', '#a6d6de', 0.4)),
    attic: surface(tex.planks('#a77b4f', '#9a6f45', 1.0)),
  };
  const support = room => ({ support: { room } });

  // Living room (with the stair hole in its ceiling)
  plane(rect(-4.9, 0, 0.9, 2.8), winHoles(-4.9, 0.9, 0, 2.8), W.living, at.back(Z0 + e));
  plane(rect(-Z1, 0, -Z0, 2.8), [], W.living, at.left(-4.9 + e));
  plane(door(Z0, Z1, 0, 2.8, -1.6, -0.6, 2.1), [], W.living, at.right(0.9 - e));
  plane(rect(-4.9, -Z1, 0.9, -Z0), [], F.living, at.floor(e), support('living'));
  plane([[-4.9, Z0], [STAIR.x0, Z0], [STAIR.x0, STAIR.z1], [STAIR.x1, STAIR.z1], [STAIR.x1, Z0], [0.9, Z0], [0.9, Z1], [-4.9, Z1]], [], CEIL, at.ceil(2.8 - e));

  // Kitchen
  plane(rect(1.1, 0, 4.9, 2.8), winHoles(1.1, 4.9, 0, 2.8), W.kitchen, at.back(Z0 + e));
  plane(door(-Z1, -Z0, 0, 2.8, 0.6, 1.6, 2.1), [], W.kitchen, at.left(1.1 + e));
  plane(rect(Z0, 0, Z1, 2.8), [], W.kitchen, at.right(4.9 - e));
  plane(rect(1.1, -Z1, 4.9, -Z0), [], F.kitchen, at.floor(e), support('kitchen'));
  plane(rect(1.1, Z0, 4.9, Z1), [], CEIL, at.ceil(2.8 - e));

  // Bedroom (floor has the stair hole cut out of its back-right corner)
  plane(rect(-4.9, 3.0, 0.4, 5.8), winHoles(-4.9, 0.4, 3.0, 5.8), W.bedroom, at.back(Z0 + e));
  plane(rect(-Z1, 3.0, -Z0, 5.8), [], W.bedroom, at.left(-4.9 + e));
  plane(door(Z0, Z1, 3.0, 5.8, -0.6, 0.4, 5.1), [], W.bedroom, at.right(0.4 - e));
  plane([[-4.9, -Z1], [0.4, -Z1], [0.4, -STAIR.z1], [STAIR.x0, -STAIR.z1], [STAIR.x0, -Z0], [-4.9, -Z0]], [], F.bedroom, at.floor(3.0 + e), support('bedroom'));
  plane(rect(-4.9, Z0, 0.4, Z1), [], CEIL, at.ceil(5.8 - e));

  // Bathroom
  plane(rect(0.6, 3.0, 4.9, 5.8), winHoles(0.6, 4.9, 3.0, 5.8), W.bathroom, at.back(Z0 + e));
  plane(door(-Z1, -Z0, 3.0, 5.8, -0.4, 0.6, 5.1), [], W.bathroom, at.left(0.6 + e));
  plane(rect(Z0, 3.0, Z1, 5.8), [], W.bathroom, at.right(4.9 - e));
  plane(rect(0.6, -Z1, 4.9, -Z0), [], F.bathroom, at.floor(3.0 + e), support('bathroom'));
  plane(rect(0.6, Z0, 4.9, Z1), [], CEIL, at.ceil(5.8 - e));

  // Attic
  plane([[-4.92, 6.0], [4.92, 6.0], [0, 8.56]], winHoles(-5, 5, 6, 9), W.attic, at.back(Z0 + e));
  plane(rect(-4.95, -Z1, 4.95, -Z0), [], F.attic, at.floor(6.0 + e), support('attic'));

  // ---------- stairs ----------
  const STEP = mat('#d9a877'), depth = STAIR.z1 - STAIR.z0, zc = (STAIR.z0 + STAIR.z1) / 2;
  for (let i = 0; i < STAIR.steps; i++) {
    const top = (i + 1) * STAIR.rise, xr = STAIR.x1 - i * 0.3;
    add(box(0.3, top, depth, STEP, xr - 0.15, top / 2, zc, 0), { walkable: true });
    if (i % 3 === 1) add(cyl(0.025, 0.025, 0.9, TRIM, xr - 0.15, top + 0.45, STAIR.z1 - 0.03, 8));
  }
  add(box(4.243, 0.05, 0.05, TRIM, -1.1, 2.55, STAIR.z1 - 0.03, 0)).rotation.z = -Math.PI / 4;
  add(box(3.0, 0.05, 0.05, TRIM, -1.1, 3.9, STAIR.z1 + 0.03, 0));
  for (let x = STAIR.x0 + 0.05; x <= STAIR.x1; x += 0.5) add(cyl(0.025, 0.025, 0.9, TRIM, x, 3.45, STAIR.z1 + 0.03, 8));

  // ---------- windows ----------
  const glass = mat('#cfefff', { transparent: true, opacity: 0.18, roughness: 0.05 });
  for (const [x0, y0, x1, y1] of WINDOWS) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0, z = -3.0, t = 0.07, d = 0.26;
    add(box(w, t, d, TRIM, cx, y1 - t / 2, z, 0));
    add(box(w, t, d, TRIM, cx, y0 + t / 2, z, 0));
    add(box(t, h, d, TRIM, x0 + t / 2, cy, z, 0));
    add(box(t, h, d, TRIM, x1 - t / 2, cy, z, 0));
    add(box(0.04, h, 0.05, TRIM, cx, cy, z, 0));
    add(box(w, 0.04, 0.05, TRIM, cx, cy, z, 0));
    add(box(w + 0.16, 0.04, 0.36, TRIM, cx, y0 - 0.02, z + 0.03, 0));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass);
    pane.position.set(cx, cy, z - 0.02);
    pane.userData.ignore = true;
    g.add(pane);
  }

  // ---------- roof ----------
  // Inner roof line runs from (±5.0, 6.0) up to the ridge at (0, 8.6), overhanging to ±5.6.
  const th = Math.atan2(2.6, 5.0), L = 5.6 / Math.cos(th);
  const roofMats = [
    EXT, EXT,
    new THREE.MeshStandardMaterial({ map: rep(tex.shingles('#c2533f', '#9e3f2e'), 9, 11), roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ map: rep(tex.planks('#e2c29b', '#d3ae84', 1, true), 6, 1), roughness: 0.9 }),
    EXT, EXT,
  ];
  for (const s of [-1, 1]) {
    const m = add(new THREE.Mesh(new THREE.BoxGeometry(L, 0.2, 6.6), roofMats));
    m.position.set(s * (2.8 + 0.1 * Math.sin(th)), 6.0 + 2.2 * Math.tan(th) + 0.1 * Math.cos(th), 0);
    m.rotation.z = -s * th;
  }
  add(cyl(0.13, 0.13, 6.7, '#9e3f2e', 0, 8.78, 0, 16)).rotation.x = Math.PI / 2;
  add(box(0.6, 2.3, 0.6, '#b5523c', 3.0, 8.5, -1.4, 0.02));

  return { group: g };
}
