// The dollhouse shell: three storeys + attic, open at the front (+z), on a plinth and lawn.
// Units are roughly metres. Floors are tagged `userData.support` so items can be placed on them.
import * as THREE from 'three';
import { tex, rep } from './textures.js';
import { mat, box, cyl } from './prims.js';

export const Z0 = -2.9;  // inner face of the back wall
export const Z1 = 3.0;   // open front edge

// x0/x1 are the placement bounds; lamp is [x, z, ceilingY?].
export const ROOMS = [
  { id: 'boy1', name: '💙 Boys 1', x0: -3.8, x1: -0.2, y: 9.0, h: 2.6, lamp: [-2.0, 0.3, 10.5] },
  { id: 'boy2', name: '💙 Boys 2', x0: 0.2, x1: 3.8, y: 9.0, h: 2.6, lamp: [2.0, 0.3, 10.5] },
  { id: 'girl1', name: '🩷 Girls 1', x0: -4.9, x1: -1.75, y: 6.0, h: 2.8, lamp: [-3.3, 0.6] },
  { id: 'girl2', name: '🩷 Girls 2', x0: -1.55, x1: 1.55, y: 6.0, h: 2.8, lamp: [0, 0.6] },
  { id: 'girl3', name: '🩷 Girls 3', x0: 1.75, x1: 4.9, y: 6.0, h: 2.8, lamp: [3.3, 0.6] },
  { id: 'parents', name: '💛 Parents', x0: -4.9, x1: 0.4, y: 3.0, h: 2.8, lamp: [-2.2, 0.8] },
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
export const WINDOWS = [
  [-4.3, 1.0, -3.1, 2.2], [2.4, 1.3, 3.8, 2.2],
  [-4.2, 4.0, -3.0, 5.2], [2.3, 4.3, 3.5, 5.2],
  [-3.9, 7.0, -2.7, 8.2], [-0.6, 7.0, 0.6, 8.2], [2.7, 7.0, 3.9, 8.2],
  [-2.8, 9.35, -1.8, 10.0], [1.8, 9.35, 2.8, 10.0],
];
// Staircase in the living room, rising towards −x into a hole in the parents' bedroom floor.
const STAIR = { x0: -2.6, x1: 0.4, z0: -2.9, z1: -2.0, steps: 10, rise: 0.3 };
// Underside of the roof above the attic floor.
const roofY = x => 11.56 - 0.52 * Math.abs(x);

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
  // Own material (not the shared cache) so the seasons can recolour it.
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(18, 64), new THREE.MeshStandardMaterial({ color: '#8fcf6a', roughness: 1 }));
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
  add(new THREE.Mesh(extrude(shapeFrom(rect(-5.1, 0, 5.1, 9.0), winHoles(-5.1, 5.1, 0, 9.0)), 0.2), EXT)).position.z = -3.1;
  add(new THREE.Mesh(extrude(shapeFrom([[-5.1, 9.0], [5.1, 9.0], [0, 11.75]], winHoles(-5, 5, 9, 12)), 0.2), EXT)).position.z = -3.1;
  add(box(0.2, 9.0, 6.1, EXT, -5.0, 4.5, -0.05, 0));
  add(box(0.2, 9.0, 6.1, EXT, 5.0, 4.5, -0.05, 0));

  const slab1 = add(new THREE.Mesh(extrude(shapeFrom(rect(-5.1, -3.0, 5.1, 3.1), [[STAIR.x0, -STAIR.z1, STAIR.x1, -STAIR.z0]]), 0.2), SLAB));
  slab1.rotation.x = -Math.PI / 2;
  slab1.position.y = 2.8;
  add(box(10.2, 0.2, 6.1, SLAB, 0, 5.9, -0.05, 0));
  add(box(10.2, 0.2, 6.1, SLAB, 0, 8.9, -0.05, 0));

  // Partition walls with doorways.
  add(box(0.2, 2.8, 1.3, EXT, 1.0, 1.4, -2.25, 0));
  add(box(0.2, 2.8, 3.6, EXT, 1.0, 1.4, 1.2, 0));
  add(box(0.2, 0.7, 1.0, EXT, 1.0, 2.45, -1.1, 0));
  add(box(0.2, 2.8, 2.3, EXT, 0.5, 4.4, -1.75, 0));
  add(box(0.2, 2.8, 2.6, EXT, 0.5, 4.4, 1.7, 0));
  add(box(0.2, 0.7, 1.0, EXT, 0.5, 5.45, -0.1, 0));
  for (const x of [-1.65, 1.65]) {
    add(box(0.2, 2.8, 2.3, EXT, x, 7.4, -1.75, 0));
    add(box(0.2, 2.8, 2.6, EXT, x, 7.4, 1.7, 0));
    add(box(0.2, 0.7, 1.0, EXT, x, 8.45, -0.1, 0));
  }
  add(box(0.2, 2.6, 2.3, EXT, 0, 10.3, -1.75, 0));
  add(box(0.2, 2.6, 2.6, EXT, 0, 10.3, 1.7, 0));
  add(box(0.2, 0.5, 1.0, EXT, 0, 11.35, -0.1, 0));

  // White trim around the open front.
  add(box(10.44, 0.24, 0.06, TRIM, 0, 2.9, 3.03, 0));
  add(box(10.44, 0.24, 0.06, TRIM, 0, 5.9, 3.03, 0));
  add(box(10.44, 0.24, 0.06, TRIM, 0, 8.9, 3.03, 0));
  for (const x of [-5.0, 5.0]) add(box(0.24, 9.0, 0.06, TRIM, x, 4.5, 3.03, 0));
  add(box(0.24, 2.8, 0.06, TRIM, 1.0, 1.4, 3.03, 0));
  add(box(0.24, 2.8, 0.06, TRIM, 0.5, 4.4, 3.03, 0));
  for (const x of [-1.65, 1.65]) add(box(0.24, 2.8, 0.06, TRIM, x, 7.4, 3.03, 0));
  add(box(0.24, 2.6, 0.06, TRIM, 0, 10.3, 3.03, 0));

  // ---------- rooms ----------
  const W = {
    living: surface(tex.stripes('#fdf0e6', '#f7e0cf', 0.5)),
    kitchen: surface(tex.tiles('#eef8e4', '#cfe6bf', 0.3)),
    parents: surface(tex.stripes('#fff4c8', '#fbe49a', 0.5)),
    bathroom: surface(tex.tiles('#dff4f7', '#ffffff', 0.25)),
    girl1: surface(tex.hearts('#fde6ee', '#f49ab5', 0.4)),
    girl2: surface(tex.stripes('#fde3ec', '#f9c9da', 0.4)),
    girl3: surface(tex.dots('#ffe9f2', '#f7a8c4', 0.3)),
    boy1: surface(tex.stars('#e2efff', '#8fb8e8', 0.45)),
    boy2: surface(tex.stripes('#e4f0fb', '#c9def5', 0.4)),
  };
  const F = {
    living: surface(tex.planks('#b9824f', '#a8733f', 1.2)),
    kitchen: surface(tex.checker('#f4f4f4', '#3d3d3d', 0.6)),
    parents: surface(tex.planks('#d6a865', '#c99a58', 1.2)),
    bathroom: surface(tex.checker('#ffffff', '#a6d6de', 0.4)),
    girl1: surface(tex.dots('#e8a9bf', '#de9bb2', 0.12)),
    girl2: surface(tex.planks('#ecc0cf', '#e2b1c2', 1.0)),
    girl3: surface(tex.checker('#fbd3e0', '#f5bcd0', 0.5)),
    boy1: surface(tex.planks('#a9c4e0', '#9bb8d6', 1.0)),
    boy2: surface(tex.dots('#9fbbe0', '#93b0d6', 0.12)),
  };
  const support = room => ({ support: { room } });
  // A rectangular room; doorL/doorR are the [z0, z1] spans of doorways in its side walls.
  const boxRoom = (id, { doorL, doorR } = {}) => {
    const { x0, x1, y, h } = ROOM_BY_ID[id], y1 = y + h;
    plane(rect(x0, y, x1, y1), winHoles(x0, x1, y, y1), W[id], at.back(Z0 + e));
    plane(doorL ? door(-Z1, -Z0, y, y1, -doorL[1], -doorL[0], y + 2.1) : rect(-Z1, y, -Z0, y1), [], W[id], at.left(x0 + e));
    plane(doorR ? door(Z0, Z1, y, y1, doorR[0], doorR[1], y + 2.1) : rect(Z0, y, Z1, y1), [], W[id], at.right(x1 - e));
    plane(rect(x0, -Z1, x1, -Z0), [], F[id], at.floor(y + e), support(id));
    plane(rect(x0, Z0, x1, Z1), [], CEIL, at.ceil(y1 - e));
  };
  const DOOR = [-0.6, 0.4];

  // Living room (with the stair hole in its ceiling)
  plane(rect(-4.9, 0, 0.9, 2.8), winHoles(-4.9, 0.9, 0, 2.8), W.living, at.back(Z0 + e));
  plane(rect(-Z1, 0, -Z0, 2.8), [], W.living, at.left(-4.9 + e));
  plane(door(Z0, Z1, 0, 2.8, -1.6, -0.6, 2.1), [], W.living, at.right(0.9 - e));
  plane(rect(-4.9, -Z1, 0.9, -Z0), [], F.living, at.floor(e), support('living'));
  plane([[-4.9, Z0], [STAIR.x0, Z0], [STAIR.x0, STAIR.z1], [STAIR.x1, STAIR.z1], [STAIR.x1, Z0], [0.9, Z0], [0.9, Z1], [-4.9, Z1]], [], CEIL, at.ceil(2.8 - e));

  boxRoom('kitchen', { doorL: [-1.6, -0.6] });

  // Parents' bedroom (floor has the stair hole cut out of its back-right corner)
  plane(rect(-4.9, 3.0, 0.4, 5.8), winHoles(-4.9, 0.4, 3.0, 5.8), W.parents, at.back(Z0 + e));
  plane(rect(-Z1, 3.0, -Z0, 5.8), [], W.parents, at.left(-4.9 + e));
  plane(door(Z0, Z1, 3.0, 5.8, -0.6, 0.4, 5.1), [], W.parents, at.right(0.4 - e));
  plane([[-4.9, -Z1], [0.4, -Z1], [0.4, -STAIR.z1], [STAIR.x0, -STAIR.z1], [STAIR.x0, -Z0], [-4.9, -Z0]], [], F.parents, at.floor(3.0 + e), support('parents'));
  plane(rect(-4.9, Z0, 0.4, Z1), [], CEIL, at.ceil(5.8 - e));

  boxRoom('bathroom', { doorL: DOOR });

  // Girls' floor: three rooms in a row
  boxRoom('girl1', { doorR: DOOR });
  boxRoom('girl2', { doorL: DOOR, doorR: DOOR });
  boxRoom('girl3', { doorL: DOOR });

  // Boys' attic rooms, either side of a central wall under the sloping roof
  for (const [id, s] of [['boy1', -1], ['boy2', 1]]) {
    const xi = s * 0.1, xo = s * 4.92, [a, b] = s < 0 ? [xo, xi] : [xi, xo];
    plane([[a, 9.0], [b, 9.0], [xi, roofY(xi)]], winHoles(a, b, 9, 12), W[id], at.back(Z0 + e));
    plane(rect(a, -Z1, b, -Z0), [], F[id], at.floor(9.0 + e), support(id));
    if (s < 0) plane(door(Z0, Z1, 9.0, 11.5, DOOR[0], DOOR[1], 11.1), [], W[id], at.right(xi - e));
    else plane(door(-Z1, -Z0, 9.0, 11.5, -DOOR[1], -DOOR[0], 11.1), [], W[id], at.left(xi + e));
  }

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
  // Inner roof line runs from (±5.0, 9.0) up to the ridge at (0, 11.6), overhanging to ±5.6.
  const th = Math.atan2(2.6, 5.0), L = 5.6 / Math.cos(th);
  const roofMats = [
    EXT, EXT,
    new THREE.MeshStandardMaterial({ map: rep(tex.shingles('#c2533f', '#9e3f2e'), 9, 11), roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ map: rep(tex.planks('#e2c29b', '#d3ae84', 1, true), 6, 1), roughness: 0.9 }),
    EXT, EXT,
  ];
  for (const s of [-1, 1]) {
    const m = add(new THREE.Mesh(new THREE.BoxGeometry(L, 0.2, 6.6), roofMats));
    m.position.set(s * (2.8 + 0.1 * Math.sin(th)), 9.0 + 2.2 * Math.tan(th) + 0.1 * Math.cos(th), 0);
    m.rotation.z = -s * th;
  }
  add(cyl(0.13, 0.13, 6.7, '#9e3f2e', 0, 11.78, 0, 16)).rotation.x = Math.PI / 2;
  add(box(0.6, 2.3, 0.6, '#b5523c', 3.0, 11.5, -1.4, 0.02));

  // Snow lying on the roof and chimney, shown in winter.
  const roofSnow = new THREE.Group();
  for (const s of [-1, 1]) {
    const m = box(L + 0.05, 0.1, 6.7, '#f4f8fb', 0, 0, 0, 0.04);
    m.position.set(s * (2.8 + 0.25 * Math.sin(th)), 9.0 + 2.2 * Math.tan(th) + 0.25 * Math.cos(th), 0);
    m.rotation.z = -s * th;
    roofSnow.add(m);
  }
  roofSnow.add(box(0.66, 0.1, 0.66, '#f4f8fb', 3.0, 12.69, -1.4, 0.04));
  roofSnow.add(cyl(0.17, 0.17, 6.75, '#f4f8fb', 0, 11.8, 0, 16));
  roofSnow.children.at(-1).rotation.x = Math.PI / 2;
  roofSnow.traverse(o => { o.receiveShadow = true; o.userData.ignore = true; });
  roofSnow.visible = false;
  g.add(roofSnow);

  return { group: g, lawn, roofSnow };
}
