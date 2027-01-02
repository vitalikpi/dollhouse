// Everything you can place in the house. Each item is built from primitives with its origin at
// floor level (or at its back-centre for wall-mounted items) and faces +z.
//   size:     [w, h, d] footprint used for keeping items inside rooms
//   surfaces: tops other items can be stacked on, in the item's local space
//   anchors:  spots where figurines snap to sit or lie
import * as THREE from 'three';
import { box, cyl, sph, cap, cone, torus, hemi, G, rot, scl, mat, shade, noShadow } from './prims.js';
import { buildFigure, PRESETS, OUTFITS } from './figures.js';

export const CATEGORIES = ['Furniture', 'Kitchen', 'Food', 'Bathroom', 'Decor', 'Toys', 'Seasonal', 'People', 'Pets', 'Wildlife', 'Garden'];
export const ITEMS = {};
const def = (id, o) => { ITEMS[id] = { id, colors: [], surfaces: [], anchors: [], ...o }; };
export const uid = () => Math.random().toString(36).slice(2, 10);

const WOOD = '#b07a4a', DARKWOOD = '#7a4826', WHITE = '#f7f5f0', METAL = '#b8c2c8', BLACK = '#2b2b2b', BRASS = '#f2d48a';
const FABRIC = ['#6c8ebf', '#e5735f', '#7cb77c', '#c9a7e8', '#e8c170', '#8a8f99'];
const PAINT = [WOOD, WHITE, '#8f5f36', '#9fc4d8', '#f2a3b5', '#a8d5a2'];
const BRIGHT = ['#e5735f', '#4f86c6', '#f1c24b', '#7cb77c', '#c86bc6'];
const BOOKS = ['#e5735f', '#4f86c6', '#6cb36b', '#f1c24b', '#9b6cc6', '#ee9a4d', '#3fb3a8'];
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const glow = c => mat(c, { emissive: c, emissiveIntensity: 0.5 });
const legs4 = (w, d, h, c, r = 0.03, inset = 0.06) =>
  CORNERS.map(([sx, sz]) => cyl(r, r, h, c, sx * (w / 2 - inset), h / 2, sz * (d / 2 - inset), 12));
const MIRROR = mat('#d6ecf3', { metalness: 0.6, roughness: 0.1 });
// A curved rocker runner of radius R lying in the y–z plane, its lowest point at floor level.
const runner = (R, arc, c, x) => rot(torus(R, 0.02, c, x, R + 0.02, 0, arc), 0, Math.PI / 2, -Math.PI / 2 - arc / 2);
// A round rod from point a to point b.
function rod(a, b, r, c) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const m = cyl(r, r, va.distanceTo(vb), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 8);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  return m;
}
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const GLASS = c => noShadow(mat(c, { transparent: true, opacity: 0.35, roughness: 0.05 }));
// An upright half-disc (flat edge down) of thickness t, for slices.
function halfDisc(r, t, c, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, t, 24, 1, false, Math.PI / 2, Math.PI), mat(c));
  m.position.set(x, y, z);
  m.rotation.x = Math.PI / 2;
  m.castShadow = m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- Furniture
let cat = 'Furniture';
def('bed', {
  name: 'Double bed', cat, size: [1.6, 1.0, 2.1], colors: ['#f2a3b5', '#8fb8e8', '#a8d5a2', '#f6d77a', '#c9a7e8'],
  surfaces: [{ y: 0.62, w: 1.5, d: 1.85, z: 0.1 }],
  anchors: [{ type: 'lie', pos: [-0.36, 0.6, 0.12], rotY: 0 }, { type: 'lie', pos: [0.36, 0.6, 0.12], rotY: 0 }],
  build: c => G(
    box(1.6, 0.25, 2.1, WOOD, 0, 0.25, 0), legs4(1.6, 2.1, 0.14, DARKWOOD, 0.04),
    box(1.5, 0.22, 1.95, WHITE, 0, 0.47, 0.05, 0.05), box(1.54, 0.08, 1.3, c, 0, 0.6, 0.38, 0.03),
    box(0.55, 0.12, 0.32, WHITE, -0.36, 0.64, -0.68, 0.05), box(0.55, 0.12, 0.32, WHITE, 0.36, 0.64, -0.68, 0.05),
    box(1.6, 1.0, 0.1, WOOD, 0, 0.5, -1.0)),
});
def('bunk', {
  name: 'Bunk bed', cat, size: [1.1, 1.9, 2.1], colors: ['#8fb8e8', '#f2a3b5', '#a8d5a2', '#f6d77a'],
  surfaces: [{ y: 0.5, w: 0.95, d: 1.9 }, { y: 1.45, w: 0.95, d: 1.9 }],
  anchors: [{ type: 'lie', pos: [0, 0.5, 0.08], rotY: 0 }, { type: 'lie', pos: [0, 1.45, 0.08], rotY: 0 }],
  build: c => G(
    CORNERS.map(([sx, sz]) => box(0.08, 1.9, 0.08, WOOD, sx * 0.51, 0.95, sz * 1.01)),
    [0.3, 1.25].map(y => [
      box(1.02, 0.1, 2.0, WOOD, 0, y, 0), box(0.95, 0.14, 1.9, WHITE, 0, y + 0.12, 0, 0.04),
      box(0.97, 0.05, 1.2, c, 0, y + 0.2, 0.35), box(0.5, 0.1, 0.28, WHITE, 0, y + 0.23, -0.75, 0.04)]),
    box(0.04, 1.6, 0.04, WOOD, -0.2, 0.8, 1.07), box(0.04, 1.6, 0.04, WOOD, 0.2, 0.8, 1.07),
    [0.45, 0.8, 1.15, 1.5].map(y => box(0.44, 0.04, 0.04, WOOD, 0, y, 1.07))),
});
def('crib', {
  name: 'Crib', cat, size: [0.75, 1.0, 1.3], colors: [WHITE, '#f6d77a', '#a8d5a2', '#8fb8e8'],
  surfaces: [{ y: 0.5, w: 0.62, d: 1.18 }], anchors: [{ type: 'lie', pos: [0, 0.5, 0.05], rotY: 0 }],
  build: c => {
    const g = G(box(0.72, 0.08, 1.26, c, 0, 0.4, 0), box(0.64, 0.08, 1.18, WHITE, 0, 0.47, 0, 0.03));
    for (const [sx, sz] of CORNERS) g.add(box(0.05, 1.0, 0.05, c, sx * 0.35, 0.5, sz * 0.62));
    for (const sx of [-1, 1]) {
      g.add(box(0.04, 0.04, 1.24, c, sx * 0.35, 0.97, 0));
      for (let z = -0.5; z <= 0.51; z += 0.125) g.add(cyl(0.012, 0.012, 0.52, c, sx * 0.35, 0.68, z, 8));
    }
    for (const sz of [-1, 1]) {
      g.add(box(0.7, 0.04, 0.04, c, 0, 0.97, sz * 0.62));
      for (let x = -0.25; x <= 0.26; x += 0.125) g.add(cyl(0.012, 0.012, 0.52, c, x, 0.68, sz * 0.62, 8));
    }
    return g;
  },
});
def('sofa', {
  name: 'Sofa', cat, size: [2.0, 0.9, 0.9], colors: FABRIC,
  surfaces: [{ y: 0.51, w: 1.56, d: 0.55, z: 0.1 }],
  anchors: [-0.5, 0, 0.5].map(x => ({ type: 'sit', pos: [x, 0.5, -0.04], rotY: 0 })),
  build: c => {
    const d = shade(c, -0.08);
    return G(
      box(2.0, 0.3, 0.9, d, 0, 0.22, 0, 0.06),
      box(0.79, 0.14, 0.62, c, -0.4, 0.44, 0.11, 0.06), box(0.79, 0.14, 0.62, c, 0.4, 0.44, 0.11, 0.06),
      box(1.6, 0.5, 0.24, c, 0, 0.62, -0.32, 0.08),
      box(0.2, 0.56, 0.9, d, -0.9, 0.35, 0, 0.07), box(0.2, 0.56, 0.9, d, 0.9, 0.35, 0, 0.07),
      legs4(1.9, 0.8, 0.08, DARKWOOD, 0.03, 0.05));
  },
});
def('armchair', {
  name: 'Armchair', cat, size: [1.0, 0.9, 0.9], colors: FABRIC,
  surfaces: [{ y: 0.51, w: 0.56, d: 0.55, z: 0.1 }], anchors: [{ type: 'sit', pos: [0, 0.5, -0.04], rotY: 0 }],
  build: c => {
    const d = shade(c, -0.08);
    return G(
      box(1.0, 0.3, 0.9, d, 0, 0.22, 0, 0.06), box(0.6, 0.14, 0.62, c, 0, 0.44, 0.11, 0.06),
      box(0.6, 0.5, 0.24, c, 0, 0.62, -0.32, 0.08),
      box(0.2, 0.56, 0.9, d, -0.4, 0.35, 0, 0.07), box(0.2, 0.56, 0.9, d, 0.4, 0.35, 0, 0.07),
      legs4(0.9, 0.8, 0.08, DARKWOOD, 0.03, 0.05));
  },
});
def('chair', {
  name: 'Chair', cat, size: [0.48, 0.95, 0.48], colors: [WOOD, '#e5735f', '#6c8ebf', WHITE, '#7cb77c'],
  surfaces: [{ y: 0.45, w: 0.42, d: 0.42 }], anchors: [{ type: 'sit', pos: [0, 0.45, -0.04], rotY: 0 }],
  build: c => G(
    box(0.48, 0.05, 0.48, c, 0, 0.425, 0, 0.015), legs4(0.48, 0.48, 0.4, c, 0.022, 0.04),
    box(0.06, 0.5, 0.04, c, -0.2, 0.7, -0.22, 0.015), box(0.06, 0.5, 0.04, c, 0.2, 0.7, -0.22, 0.015),
    box(0.46, 0.14, 0.04, c, 0, 0.88, -0.22, 0.015), box(0.46, 0.06, 0.04, c, 0, 0.64, -0.22, 0.015)),
});
def('table', {
  name: 'Dining table', cat, size: [1.6, 0.75, 0.9], colors: PAINT, surfaces: [{ y: 0.75, w: 1.56, d: 0.86 }],
  build: c => G(box(1.6, 0.05, 0.9, c, 0, 0.725, 0, 0.015), box(1.44, 0.07, 0.74, shade(c, -0.08), 0, 0.665, 0, 0.01),
    legs4(1.6, 0.9, 0.7, shade(c, -0.08), 0.035, 0.1)),
});
def('roundtable', {
  name: 'Round table', cat, size: [1.0, 0.75, 1.0], colors: PAINT, surfaces: [{ y: 0.75, w: 0.7, d: 0.7 }],
  build: c => G(cyl(0.5, 0.5, 0.05, c, 0, 0.725, 0, 40), cyl(0.05, 0.07, 0.7, shade(c, -0.08), 0, 0.35, 0, 16),
    cyl(0.28, 0.3, 0.04, shade(c, -0.08), 0, 0.02, 0, 32)),
});
def('coffeetable', {
  name: 'Coffee table', cat, size: [1.0, 0.4, 0.6], colors: PAINT, surfaces: [{ y: 0.4, w: 0.96, d: 0.56 }],
  build: c => G(box(1.0, 0.05, 0.6, c, 0, 0.375, 0, 0.015), box(0.9, 0.03, 0.5, shade(c, -0.08), 0, 0.12, 0, 0.01),
    legs4(1.0, 0.6, 0.35, shade(c, -0.08), 0.03, 0.06)),
});
def('desk', {
  name: 'Desk', cat, size: [1.2, 0.75, 0.6], colors: PAINT, surfaces: [{ y: 0.75, w: 1.16, d: 0.56 }],
  build: c => {
    const d = shade(c, -0.08), f = shade(c, 0.06);
    return G(box(1.2, 0.05, 0.6, c, 0, 0.725, 0, 0.015), box(0.4, 0.7, 0.56, d, 0.38, 0.35, 0, 0.01),
      box(0.36, 0.2, 0.015, f, 0.38, 0.55, 0.285, 0), box(0.36, 0.2, 0.015, f, 0.38, 0.3, 0.285, 0),
      sph(0.02, BRASS, 0.38, 0.55, 0.3), sph(0.02, BRASS, 0.38, 0.3, 0.3),
      cyl(0.03, 0.03, 0.7, d, -0.54, 0.35, -0.24, 10), cyl(0.03, 0.03, 0.7, d, -0.54, 0.35, 0.24, 10));
  },
});
def('wardrobe', {
  name: 'Wardrobe', cat, size: [1.0, 2.0, 0.55], colors: PAINT, surfaces: [{ y: 2.0, w: 0.96, d: 0.5 }],
  build: c => G(
    box(1.0, 1.88, 0.55, c, 0, 1.02, 0, 0.015), box(0.96, 0.08, 0.5, shade(c, -0.15), 0, 0.04, 0, 0),
    box(1.04, 0.06, 0.59, c, 0, 1.97, 0, 0.01),
    box(0.47, 1.76, 0.02, shade(c, 0.06), -0.245, 1.02, 0.28, 0.005), box(0.47, 1.76, 0.02, shade(c, 0.06), 0.245, 1.02, 0.28, 0.005),
    sph(0.025, BRASS, -0.04, 1.05, 0.3), sph(0.025, BRASS, 0.04, 1.05, 0.3)),
});
def('bookshelf', {
  name: 'Bookshelf', cat, size: [0.9, 1.8, 0.35], colors: PAINT,
  surfaces: [{ y: 0.635, w: 0.8, d: 0.3 }, { y: 1.215, w: 0.8, d: 0.3 }, { y: 1.8, w: 0.88, d: 0.33 }],
  build: c => {
    const g = G(
      box(0.04, 1.8, 0.35, c, -0.43, 0.9, 0, 0), box(0.04, 1.8, 0.35, c, 0.43, 0.9, 0, 0),
      box(0.9, 0.04, 0.35, c, 0, 1.78, 0, 0), box(0.9, 0.06, 0.35, c, 0, 0.03, 0, 0),
      box(0.86, 1.74, 0.02, shade(c, -0.15), 0, 0.9, -0.165, 0),
      box(0.82, 0.03, 0.33, c, 0, 0.62, 0, 0), box(0.82, 0.03, 0.33, c, 0, 1.2, 0, 0));
    for (let i = 0, x = -0.39; x < 0.3; i++) {
      const w = 0.05 + ((i * 7) % 4) * 0.012, h = 0.36 + ((i * 5) % 5) * 0.03;
      g.add(box(w, h, 0.24, BOOKS[i % 7], x + w / 2, 0.06 + h / 2, 0.02, 0.006));
      x += w + 0.006;
    }
    return g;
  },
});
def('nightstand', {
  name: 'Nightstand', cat, size: [0.45, 0.5, 0.4], colors: PAINT, surfaces: [{ y: 0.5, w: 0.43, d: 0.38 }],
  build: c => G(
    box(0.45, 0.44, 0.4, c, 0, 0.26, 0, 0.015), box(0.47, 0.03, 0.42, shade(c, -0.1), 0, 0.485, 0, 0.008),
    box(0.39, 0.17, 0.015, shade(c, 0.06), 0, 0.37, 0.2, 0), box(0.39, 0.17, 0.015, shade(c, 0.06), 0, 0.17, 0.2, 0),
    sph(0.018, BRASS, 0, 0.37, 0.21), sph(0.018, BRASS, 0, 0.17, 0.21), legs4(0.43, 0.38, 0.05, DARKWOOD, 0.018, 0.03)),
});
def('tvstand', {
  name: 'TV stand', cat, size: [1.3, 0.45, 0.4], colors: PAINT, surfaces: [{ y: 0.45, w: 1.26, d: 0.36 }],
  build: c => G(
    box(1.3, 0.41, 0.4, c, 0, 0.245, 0, 0.015),
    box(0.62, 0.3, 0.015, shade(c, 0.06), -0.32, 0.245, 0.2, 0), box(0.62, 0.3, 0.015, shade(c, 0.06), 0.32, 0.245, 0.2, 0),
    sph(0.018, BRASS, -0.05, 0.245, 0.21), sph(0.018, BRASS, 0.05, 0.245, 0.21), legs4(1.25, 0.35, 0.05, DARKWOOD, 0.02, 0.04)),
});
def('tv', {
  name: 'TV', cat, size: [0.9, 0.6, 0.2], colors: [BLACK, '#e8e8e8', '#c0392b'],
  build: c => G(
    box(0.9, 0.52, 0.05, c, 0, 0.34, 0, 0.015),
    box(0.84, 0.46, 0.006, mat('#3a6ea5', { emissive: '#3a6ea5', emissiveIntensity: 0.35, roughness: 0.2 }), 0, 0.34, 0.026, 0),
    box(0.06, 0.1, 0.04, c, 0, 0.05, 0, 0.01), box(0.36, 0.02, 0.18, c, 0, 0.01, 0, 0.005)),
});
def('rug', {
  name: 'Rug', cat, size: [2.0, 0.02, 1.3], colors: ['#c9584a', '#4f86c6', '#7cb77c', '#c9a7e8', '#e8a33d'],
  build: c => G(
    noShadow(scl(cyl(1, 1, 0.016, c, 0, 0.008, 0, 48), 1, 1, 0.65)),
    noShadow(scl(cyl(0.8, 0.8, 0.018, shade(c, 0.2), 0, 0.009, 0, 48), 1, 1, 0.65)),
    noShadow(scl(cyl(0.55, 0.55, 0.02, c, 0, 0.01, 0, 48), 1, 1, 0.65))),
});
def('floorlamp', {
  name: 'Floor lamp', cat, size: [0.4, 1.6, 0.4], colors: ['#f6e3a8', '#f2a3b5', '#9fd0e8', WHITE],
  build: c => G(cyl(0.18, 0.2, 0.04, '#444', 0, 0.02, 0), cyl(0.018, 0.018, 1.4, '#444', 0, 0.72, 0, 8), cyl(0.13, 0.22, 0.3, glow(c), 0, 1.45, 0)),
});
def('tablelamp', {
  name: 'Table lamp', cat, size: [0.25, 0.42, 0.25], colors: ['#f6e3a8', '#f2a3b5', '#9fd0e8', WHITE],
  build: c => G(scl(sph(0.08, '#e5735f', 0, 0.08, 0), 1, 1, 1), cyl(0.012, 0.012, 0.15, '#444', 0, 0.22, 0, 8), cyl(0.07, 0.12, 0.14, glow(c), 0, 0.34, 0)),
});
def('plant', {
  name: 'House plant', cat, size: [0.45, 0.95, 0.45], colors: ['#e5735f', WHITE, '#4f86c6', '#f1c24b'],
  build: c => G(cyl(0.16, 0.12, 0.32, c, 0, 0.16, 0), cyl(0.15, 0.15, 0.02, '#5a3d25', 0, 0.31, 0),
    sph(0.17, '#5fae45', 0, 0.5, 0), sph(0.14, '#6cbf4f', 0.11, 0.64, 0.05), sph(0.13, '#4f9a3a', -0.1, 0.68, -0.04), sph(0.11, '#6cbf4f', 0.01, 0.82, 0)),
});
def('shelf', {
  name: 'Wall shelf', cat, size: [0.8, 0.06, 0.26], wallMount: true, colors: PAINT,
  surfaces: [{ y: 0.02, w: 0.78, d: 0.22, z: 0.13 }],
  build: c => G(box(0.8, 0.04, 0.25, c, 0, 0, 0.125, 0.01),
    box(0.03, 0.12, 0.2, shade(c, -0.15), -0.3, -0.08, 0.1, 0.005), box(0.03, 0.12, 0.2, shade(c, -0.15), 0.3, -0.08, 0.1, 0.005)),
});

def('singlebed', {
  name: 'Single bed', cat, size: [1.0, 0.9, 2.0], colors: ['#f2a3b5', '#8fb8e8', '#f6d77a', '#c9a7e8', '#a8d5a2'],
  surfaces: [{ y: 0.62, w: 0.9, d: 1.7, z: 0.1 }], anchors: [{ type: 'lie', pos: [0, 0.58, 0.1], rotY: 0 }],
  build: c => G(
    box(1.0, 0.22, 2.0, WHITE, 0, 0.25, 0), legs4(1.0, 2.0, 0.14, WHITE, 0.035),
    box(0.92, 0.2, 1.86, WHITE, 0, 0.46, 0.04, 0.05), box(0.96, 0.08, 1.25, c, 0, 0.58, 0.36, 0.03),
    box(0.55, 0.12, 0.32, shade(c, 0.12), 0, 0.62, -0.65, 0.05),
    box(1.0, 0.9, 0.08, WHITE, 0, 0.45, -0.96), box(0.7, 0.3, 0.02, c, 0, 0.72, -0.915, 0.01)),
});
def('dresser', {
  name: 'Chest of drawers', cat, size: [1.0, 0.92, 0.5], colors: ['#f2a3b5', '#8fb8e8', WHITE, WOOD, '#f6d77a'],
  surfaces: [{ y: 0.92, w: 0.98, d: 0.48 }],
  build: c => G(
    box(1.0, 0.84, 0.5, c, 0, 0.46, 0, 0.015), box(1.04, 0.04, 0.54, shade(c, -0.1), 0, 0.9, 0, 0.01),
    [0.24, 0.48, 0.72].map(y => [box(0.92, 0.2, 0.015, shade(c, 0.06), 0, y, 0.25, 0.005),
      sph(0.02, BRASS, -0.25, y, 0.265), sph(0.02, BRASS, 0.25, y, 0.265)]),
    legs4(0.94, 0.44, 0.04, DARKWOOD, 0.02, 0.03)),
});
def('vanity', {
  name: 'Dressing table', cat, size: [1.0, 1.45, 0.45], colors: [WHITE, '#f2a3b5', '#c9a7e8', WOOD],
  surfaces: [{ y: 0.75, w: 0.96, d: 0.26, z: 0.08 }],
  build: c => G(
    box(1.0, 0.04, 0.45, c, 0, 0.73, 0, 0.01), box(0.96, 0.12, 0.42, c, 0, 0.65, 0, 0.01),
    box(0.4, 0.08, 0.01, shade(c, 0.06), 0, 0.65, 0.215, 0), sph(0.018, BRASS, 0, 0.65, 0.225),
    legs4(1.0, 0.45, 0.6, c, 0.025, 0.05),
    box(0.06, 0.14, 0.04, c, 0, 0.81, -0.17, 0.01),
    rot(cyl(0.3, 0.3, 0.03, c, 0, 1.15, -0.17, 32), Math.PI / 2, 0, 0),
    rot(cyl(0.26, 0.26, 0.032, MIRROR, 0, 1.15, -0.168, 32), Math.PI / 2, 0, 0)),
});
def('stool', {
  name: 'Stool', cat, size: [0.36, 0.5, 0.36], colors: [WOOD, '#f2a3b5', '#8fb8e8', WHITE, '#e5735f'],
  surfaces: [{ y: 0.5, w: 0.26, d: 0.26 }], anchors: [{ type: 'sit', pos: [0, 0.5, 0], rotY: 0 }],
  build: c => G(cyl(0.18, 0.18, 0.05, c, 0, 0.475, 0),
    [0, 2.09, 4.19].map(a => cyl(0.018, 0.018, 0.46, shade(c, -0.1), Math.sin(a) * 0.12, 0.23, Math.cos(a) * 0.12, 8))),
});
def('rocker', {
  name: 'Rocking chair', cat, size: [0.6, 1.07, 0.65], colors: [WOOD, WHITE, '#7cb77c', '#f2a3b5'],
  surfaces: [{ y: 0.49, w: 0.42, d: 0.4 }], anchors: [{ type: 'sit', pos: [0, 0.48, -0.02], rotY: 0 }],
  build: c => G(
    [-1, 1].map(sx => [
      runner(0.8, 0.8, c, sx * 0.24),
      cyl(0.02, 0.02, 0.38, c, sx * 0.24, 0.25, 0.2, 8), cyl(0.02, 0.02, 0.38, c, sx * 0.24, 0.25, -0.2, 8),
      box(0.04, 0.6, 0.04, c, sx * 0.24, 0.75, -0.23, 0.01), box(0.04, 0.03, 0.42, c, sx * 0.24, 0.66, -0.02, 0.01),
      cyl(0.015, 0.015, 0.2, c, sx * 0.24, 0.56, 0.18, 8)]),
    box(0.52, 0.05, 0.5, c, 0, 0.44, 0, 0.01), box(0.46, 0.05, 0.44, shade(c, 0.15), 0, 0.47, 0, 0.02),
    box(0.52, 0.06, 0.04, c, 0, 1.04, -0.23, 0.01), [-0.12, 0, 0.12].map(x => box(0.04, 0.5, 0.02, c, x, 0.77, -0.23, 0.005))),
});
def('beanbag', {
  name: 'Bean bag', cat, size: [0.75, 0.65, 0.75], colors: ['#f2a3b5', '#8fb8e8', '#e5735f', '#7cb77c', '#c9a7e8'],
  anchors: [{ type: 'sit', pos: [0, 0.36, 0.05], rotY: 0 }],
  build: c => G(scl(sph(0.36, c, 0, 0.2, 0.05), 1, 0.6, 1), scl(sph(0.3, shade(c, -0.05), 0, 0.38, -0.17), 1.05, 0.85, 0.7)),
});
def('cubeshelf', {
  name: 'Toy shelf', cat, size: [0.9, 0.9, 0.35], colors: [WHITE, '#f2a3b5', '#8fb8e8', WOOD],
  surfaces: [{ y: 0.9, w: 0.86, d: 0.32 }],
  build: c => G(
    box(0.03, 0.9, 0.35, c, -0.435, 0.45, 0, 0), box(0.03, 0.9, 0.35, c, 0.435, 0.45, 0, 0),
    box(0.9, 0.03, 0.35, c, 0, 0.885, 0, 0), box(0.9, 0.03, 0.35, c, 0, 0.015, 0, 0),
    box(0.84, 0.03, 0.35, c, 0, 0.45, 0, 0), box(0.03, 0.84, 0.35, c, 0, 0.45, 0, 0),
    box(0.87, 0.87, 0.015, shade(c, -0.1), 0, 0.45, -0.17, 0),
    [['#e5735f', -0.22, 0.18], ['#f1c24b', 0.22, 0.18], ['#7cb77c', -0.22, 0.615], ['#4f86c6', 0.22, 0.615]].map(([bc, x, y]) =>
      [box(0.36, 0.3, 0.3, bc, x, y, 0.01, 0.02), box(0.1, 0.03, 0.01, shade(bc, -0.2), x, y + 0.08, 0.165, 0.005)])),
});
def('coatstand', {
  name: 'Coat stand', cat, size: [0.44, 1.7, 0.44], colors: [WOOD, DARKWOOD, WHITE, BLACK],
  build: c => G(cyl(0.2, 0.22, 0.04, c, 0, 0.02, 0), cyl(0.025, 0.025, 1.6, c, 0, 0.82, 0, 10), sph(0.045, c, 0, 1.65, 0),
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].map(a => rot(cyl(0.012, 0.012, 0.14, c, Math.sin(a) * 0.06, 1.52, Math.cos(a) * 0.06, 8), Math.cos(a) * 0.8, 0, -Math.sin(a) * 0.8)),
    box(0.32, 0.55, 0.08, '#e5735f', 0, 1.22, 0.12, 0.03)),
});

def('fireplace', {
  name: 'Fireplace', cat, size: [1.4, 1.2, 0.45], colors: ['#c8785a', WHITE, '#9a9a9a', '#e8d3a8'],
  surfaces: [{ y: 1.18, w: 1.36, d: 0.4 }],
  build: c => G(box(1.3, 1.1, 0.4, c, 0, 0.55, 0, 0.02), box(1.4, 0.08, 0.45, WHITE, 0, 1.14, 0.01, 0.02),
    box(0.72, 0.56, 0.01, '#2b2220', 0, 0.36, 0.2, 0), box(0.9, 0.06, 0.16, '#8a8a8a', 0, 0.03, 0.27, 0.01),
    rot(cyl(0.035, 0.035, 0.42, '#6b3e22', 0, 0.12, 0.24, 10), 0, 0.2, Math.PI / 2), rot(cyl(0.035, 0.035, 0.42, '#7a4826', 0, 0.17, 0.25, 10), 0, -0.25, Math.PI / 2),
    cone(0.07, 0.2, glow('#ff9a3c'), -0.1, 0.28, 0.25, 10), cone(0.09, 0.3, glow('#ffcf4d'), 0.02, 0.32, 0.25, 10), cone(0.06, 0.18, glow('#ff6b3c'), 0.13, 0.27, 0.25, 10)),
});

// ---------------------------------------------------------------- Kitchen
cat = 'Kitchen';
def('fridge', {
  name: 'Fridge', cat, size: [0.7, 1.8, 0.65], colors: ['#eef5f8', '#f2a3b5', '#9fd0e8', '#f6d77a'],
  surfaces: [{ y: 1.78, w: 0.66, d: 0.6 }],
  build: c => G(box(0.7, 1.78, 0.65, c, 0, 0.89, 0, 0.06), box(0.7, 0.015, 0.01, '#9fb3bd', 0, 1.2, 0.326, 0),
    box(0.03, 0.25, 0.04, METAL, 0.28, 1.45, 0.34, 0.01), box(0.03, 0.45, 0.04, METAL, 0.28, 0.85, 0.34, 0.01),
    sph(0.03, '#e5735f', -0.15, 1.0, 0.33), box(0.12, 0.09, 0.005, WHITE, -0.15, 0.9, 0.328, 0)),
});
def('stove', {
  name: 'Stove', cat, size: [0.7, 0.9, 0.62], colors: [WHITE, '#e8e1d0', '#e5735f', '#9fd0e8'],
  surfaces: [{ y: 0.9, w: 0.66, d: 0.58 }],
  build: c => G(
    box(0.7, 0.86, 0.62, c, 0, 0.43, 0, 0.02), box(0.7, 0.04, 0.62, '#333', 0, 0.88, 0, 0.01),
    CORNERS.map(([sx, sz]) => cyl(0.1, 0.1, 0.012, '#555', sx * 0.16, 0.905, sz * 0.14)),
    box(0.56, 0.45, 0.02, '#2b2b2b', 0, 0.38, 0.315, 0.01), box(0.5, 0.03, 0.04, METAL, 0, 0.66, 0.33, 0.01),
    [-0.24, -0.08, 0.08, 0.24].map(x => rot(cyl(0.025, 0.025, 0.03, '#555', x, 0.78, 0.32, 12), Math.PI / 2, 0, 0))),
});
def('counter', {
  name: 'Kitchen counter', cat, size: [0.9, 0.9, 0.62], colors: ['#9fc4d8', WHITE, '#a8d5a2', WOOD, '#f2a3b5'],
  surfaces: [{ y: 0.9, w: 0.88, d: 0.58 }],
  build: c => G(box(0.9, 0.86, 0.6, c, 0, 0.43, -0.01, 0.01), box(0.94, 0.04, 0.64, '#e6e2da', 0, 0.88, 0, 0.01),
    box(0.42, 0.7, 0.015, shade(c, 0.06), -0.215, 0.45, 0.295, 0), box(0.42, 0.7, 0.015, shade(c, 0.06), 0.215, 0.45, 0.295, 0),
    sph(0.02, BRASS, -0.04, 0.7, 0.31), sph(0.02, BRASS, 0.04, 0.7, 0.31)),
});
def('ksink', {
  name: 'Kitchen sink', cat, size: [0.9, 1.15, 0.62], colors: ['#9fc4d8', WHITE, '#a8d5a2', WOOD, '#f2a3b5'],
  surfaces: [{ y: 0.9, w: 0.88, d: 0.58 }],
  build: c => G(box(0.9, 0.86, 0.6, c, 0, 0.43, -0.01, 0.01), box(0.94, 0.04, 0.64, '#e6e2da', 0, 0.88, 0, 0.01),
    box(0.5, 0.01, 0.38, '#9aa6ad', 0, 0.902, 0.02, 0),
    box(0.42, 0.7, 0.015, shade(c, 0.06), -0.215, 0.45, 0.295, 0), box(0.42, 0.7, 0.015, shade(c, 0.06), 0.215, 0.45, 0.295, 0),
    cyl(0.018, 0.018, 0.25, METAL, 0, 1.02, -0.22, 10), box(0.035, 0.035, 0.16, METAL, 0, 1.14, -0.16, 0.01)),
});
def('saucepan', {
  name: 'Saucepan', cat, size: [0.45, 0.14, 0.3], colors: [METAL, '#e5735f', '#4f86c6'],
  build: c => G(cyl(0.13, 0.13, 0.12, c, 0, 0.06, 0), cyl(0.12, 0.12, 0.01, '#666', 0, 0.121, 0), box(0.18, 0.025, 0.04, BLACK, 0.21, 0.1, 0, 0.01)),
});
def('kettle', {
  name: 'Kettle', cat, size: [0.3, 0.25, 0.2], colors: ['#e5735f', METAL, WHITE, '#7cb77c'],
  build: c => G(scl(sph(0.09, c, 0, 0.09, 0), 1, 0.9, 1), sph(0.02, BLACK, 0, 0.18, 0),
    rot(cyl(0.012, 0.022, 0.1, c, 0.1, 0.12, 0, 10), 0, 0, -0.9), torus(0.06, 0.012, BLACK, -0.02, 0.14, 0, Math.PI)),
});
def('plate', {
  name: 'Plate', cat, size: [0.26, 0.03, 0.26], colors: [WHITE, '#9fd0e8', '#f6d77a', '#f2a3b5'],
  build: c => G(cyl(0.13, 0.1, 0.02, c, 0, 0.01, 0, 32)),
});
def('cup', {
  name: 'Cup', cat, size: [0.14, 0.1, 0.1], colors: BRIGHT,
  build: c => G(cyl(0.045, 0.04, 0.09, c, 0, 0.045, 0, 16), torus(0.03, 0.008, c, 0.05, 0.05, 0)),
});
def('microwave', {
  name: 'Microwave', cat, size: [0.5, 0.3, 0.36], colors: [WHITE, BLACK, METAL, '#f2a3b5'],
  surfaces: [{ y: 0.3, w: 0.46, d: 0.32 }],
  build: c => G(box(0.5, 0.3, 0.36, c, 0, 0.15, 0, 0.02), box(0.3, 0.2, 0.01, '#2b3a44', -0.07, 0.15, 0.181, 0.005),
    box(0.1, 0.22, 0.01, '#555', 0.17, 0.15, 0.181, 0), [0.21, 0.17, 0.13].map(y => sph(0.012, '#9fd0e8', 0.17, y, 0.19))),
});
def('toaster', {
  name: 'Toaster', cat, size: [0.26, 0.24, 0.15], colors: [METAL, '#e5735f', '#9fd0e8', WHITE],
  build: c => G(box(0.26, 0.18, 0.15, c, 0, 0.09, 0, 0.04),
    [-0.035, 0.035].map(z => [box(0.18, 0.01, 0.025, BLACK, 0, 0.181, z, 0), box(0.14, 0.06, 0.015, '#d9a05b', 0, 0.2, z, 0.005)]),
    box(0.02, 0.04, 0.03, BLACK, 0.14, 0.12, 0, 0.005)),
});
def('highchair', {
  name: 'High chair', cat, size: [0.5, 1.05, 0.55], colors: [WHITE, '#f6d77a', '#9fd0e8', '#f2a3b5'],
  surfaces: [{ y: 0.815, w: 0.38, d: 0.16, z: 0.22 }], anchors: [{ type: 'sit', pos: [0, 0.645, -0.02], rotY: 0 }],
  build: c => G(legs4(0.5, 0.5, 0.6, c, 0.022, 0.04), box(0.38, 0.05, 0.36, c, 0, 0.62, 0, 0.01),
    box(0.38, 0.4, 0.04, c, 0, 0.84, -0.17, 0.015), box(0.42, 0.03, 0.22, WHITE, 0, 0.8, 0.22, 0.01),
    box(0.03, 0.15, 0.3, c, -0.18, 0.72, 0.02, 0.01), box(0.03, 0.15, 0.3, c, 0.18, 0.72, 0.02, 0.01)),
});

def('blender', {
  name: 'Blender', cat, size: [0.16, 0.34, 0.16], colors: ['#e5735f', WHITE, BLACK, '#7cb77c'],
  build: c => G(box(0.15, 0.1, 0.15, c, 0, 0.05, 0, 0.03), cyl(0.065, 0.05, 0.2, GLASS('#d6ecf3'), 0, 0.2, 0, 16),
    cyl(0.045, 0.04, 0.09, '#f2a3b5', 0, 0.15, 0, 16), cyl(0.068, 0.068, 0.03, c, 0, 0.315, 0, 16), sph(0.015, BLACK, 0, 0.05, 0.077)),
});
def('coffeemaker', {
  name: 'Coffee maker', cat, size: [0.2, 0.32, 0.22], colors: [BLACK, '#e5735f', METAL, WHITE],
  build: c => G(box(0.2, 0.04, 0.22, c, 0, 0.02, 0, 0.01), box(0.2, 0.3, 0.08, c, 0, 0.15, -0.07, 0.02), box(0.2, 0.06, 0.2, c, 0, 0.29, -0.01, 0.02),
    cyl(0.055, 0.06, 0.1, GLASS('#d6ecf3'), 0, 0.09, 0.04, 16), cyl(0.05, 0.055, 0.05, '#5a3a22', 0, 0.065, 0.04, 16),
    box(0.02, 0.07, 0.02, BLACK, 0.07, 0.1, 0.04, 0.005), sph(0.01, glow('#ff4d4d'), 0.06, 0.2, -0.028)),
});
def('trashcan', {
  name: 'Kitchen bin', cat, size: [0.3, 0.46, 0.3], colors: [METAL, '#7cb77c', '#e5735f', WHITE],
  build: c => G(cyl(0.14, 0.12, 0.4, c, 0, 0.2, 0, 20), scl(hemi(0.145, Math.PI / 2, shade(c, -0.08), 0, 0.4, 0), 1, 0.35, 1),
    box(0.1, 0.02, 0.05, BLACK, 0, 0.01, 0.15, 0.005)),
});
def('spray', {
  name: 'Cleaning spray', cat, size: [0.12, 0.24, 0.08], colors: ['#4f86c6', '#7cb77c', '#f1c24b', '#e5735f'],
  build: c => G(cyl(0.036, 0.038, 0.15, c, 0, 0.075, 0, 18), cyl(0.0375, 0.0385, 0.05, WHITE, 0, 0.07, 0, 18),
    cyl(0.014, 0.02, 0.03, WHITE, 0, 0.165, 0, 12), box(0.06, 0.035, 0.03, WHITE, 0.012, 0.195, 0, 0.01),
    box(0.02, 0.014, 0.014, BLACK, 0.048, 0.2, 0, 0.004), rot(box(0.01, 0.045, 0.016, WHITE, 0.035, 0.165, 0, 0.004), 0, 0, 0.35)),
});
def('dishsoap', {
  name: 'Washing-up liquid', cat, size: [0.22, 0.18, 0.08], colors: ['#7cb77c', '#f1c24b', '#4f86c6', '#f2a3b5'],
  build: c => G(box(0.06, 0.13, 0.04, c, -0.05, 0.065, 0, 0.018), cone(0.014, 0.03, WHITE, -0.05, 0.145, 0, 10),
    box(0.04, 0.04, 0.003, WHITE, -0.05, 0.06, 0.021, 0),
    // A sponge with a green scrubby side, and a few bubbles.
    box(0.1, 0.03, 0.065, '#f6d04d', 0.055, 0.015, 0, 0.01), box(0.1, 0.012, 0.065, '#3f8f5a', 0.055, 0.036, 0, 0.004),
    noShadow(sph(0.012, mat('#ffffff', { transparent: true, opacity: 0.7 }), 0.03, 0.055, 0.01)),
    noShadow(sph(0.009, mat('#ffffff', { transparent: true, opacity: 0.7 }), 0.07, 0.052, -0.015))),
});
def('mopbucket', {
  name: 'Mop & bucket', cat, size: [0.36, 1.0, 0.34], colors: ['#4f86c6', '#e5735f', '#f1c24b', '#7cb77c'],
  build: c => G(cyl(0.15, 0.12, 0.24, c, 0, 0.12, 0, 22), rot(torus(0.15, 0.012, shade(c, -0.1), 0, 0.24, 0), Math.PI / 2, 0, 0),
    torus(0.15, 0.006, METAL, 0, 0.24, 0, Math.PI), noShadow(cyl(0.14, 0.14, 0.01, mat('#8fd3f0', { transparent: true, opacity: 0.6 }), 0, 0.21, 0)),
    cyl(0.055, 0.07, 0.07, '#ece6d8', 0.03, 0.225, 0, 14), rod([0.03, 0.25, 0], [0.11, 0.98, -0.05], 0.012, WOOD)),
});
def('broom', {
  name: 'Broom & dustpan', cat, size: [0.5, 1.05, 0.22], colors: ['#e5735f', '#4f86c6', '#7cb77c', '#f1c24b'],
  build: c => G(box(0.26, 0.15, 0.04, '#e0c27a', -0.1, 0.075, 0, 0.01), box(0.28, 0.06, 0.06, c, -0.1, 0.18, 0, 0.015),
    cyl(0.013, 0.013, 0.84, WOOD, -0.1, 0.63, 0, 8), sph(0.02, c, -0.1, 1.05, 0),
    box(0.2, 0.012, 0.18, c, 0.15, 0.006, 0.02, 0.004), box(0.2, 0.06, 0.012, c, 0.15, 0.03, -0.068, 0.004),
    rot(box(0.03, 0.015, 0.1, shade(c, -0.1), 0.15, 0.06, -0.11, 0.005), 0.4, 0, 0)),
});

// ---------------------------------------------------------------- Food
cat = 'Food';
def('fruitbowl', {
  name: 'Fruit bowl', cat, size: [0.32, 0.2, 0.32], colors: [WHITE, '#4f86c6', WOOD],
  build: c => G(scl(sph(0.15, c, 0, 0.07, 0), 1, 0.45, 1),
    sph(0.055, '#e74c3c', -0.05, 0.13, 0.03), sph(0.055, '#f39c12', 0.06, 0.13, -0.02), sph(0.05, '#8bc34a', 0, 0.14, -0.07),
    rot(scl(cap(0.025, 0.12, '#f6d04d', 0.01, 0.17, 0.05), 1, 1, 1), 0.2, 0.4, 1.3)),
});
def('cake', {
  name: 'Birthday cake', cat, size: [0.36, 0.3, 0.36], colors: ['#f2a3b5', '#8b5a3c', '#f6d77a', '#a8d5a2'],
  build: c => G(cyl(0.18, 0.17, 0.02, WHITE, 0, 0.01, 0, 32), cyl(0.15, 0.15, 0.12, c, 0, 0.08, 0, 32),
    cyl(0.155, 0.155, 0.025, '#fff6e0', 0, 0.15, 0, 32), cyl(0.11, 0.11, 0.08, c, 0, 0.2, 0, 32),
    [[-0.04, 0], [0.04, 0.02], [0, -0.05]].map(([x, z]) => [cyl(0.008, 0.008, 0.06, WHITE, x, 0.27, z, 6), sph(0.014, glow('#ffb347'), x, 0.31, z)])),
});
def('bread', {
  name: 'Bread', cat, size: [0.26, 0.12, 0.14],
  build: () => G(box(0.26, 0.12, 0.14, '#d9a05b', 0, 0.06, 0, 0.05)),
});

def('pizza', {
  name: 'Pizza', cat, size: [0.4, 0.06, 0.4],
  build: () => G(cyl(0.2, 0.2, 0.02, WOOD, 0, 0.01, 0, 32), cyl(0.17, 0.17, 0.02, '#e0a95a', 0, 0.03, 0, 32),
    cyl(0.152, 0.152, 0.006, '#d9472b', 0, 0.042, 0, 32), cyl(0.145, 0.145, 0.008, '#f6d77a', 0, 0.044, 0, 32),
    [[0.06, 0.03], [-0.07, 0.05], [0, -0.08], [-0.03, -0.01], [0.08, -0.06], [-0.08, -0.06], [0.03, 0.09]].map(([x, z]) => cyl(0.022, 0.022, 0.006, '#b5302a', x, 0.05, z, 16))),
});
def('burger', {
  name: 'Burger', cat, size: [0.17, 0.15, 0.17],
  build: () => G(cyl(0.075, 0.07, 0.03, '#d9964a', 0, 0.015, 0), cyl(0.08, 0.08, 0.025, '#6b3e22', 0, 0.042, 0),
    rot(box(0.12, 0.006, 0.12, '#f6c33d', 0, 0.057, 0, 0), 0, Math.PI / 4, 0), cyl(0.083, 0.083, 0.01, '#7cc36b', 0, 0.064, 0),
    cyl(0.07, 0.07, 0.012, '#e04a3a', 0, 0.075, 0), scl(hemi(0.077, Math.PI / 2, '#e0a050', 0, 0.081, 0), 1, 0.75, 1),
    [[0.02, 0.03], [-0.03, 0.01], [0.01, -0.035], [-0.01, 0.045]].map(([x, z]) => scl(sph(0.007, '#fff6e0', x, 0.133, z), 1, 0.5, 1.5))),
});
def('hotdog', {
  name: 'Hot dog', cat, size: [0.26, 0.07, 0.09],
  build: () => G(rot(cap(0.022, 0.17, '#e0a050', 0, 0.026, -0.022), 0, 0, Math.PI / 2), rot(cap(0.022, 0.17, '#e0a050', 0, 0.026, 0.022), 0, 0, Math.PI / 2),
    rot(cap(0.019, 0.2, '#b5452f', 0, 0.04, 0), 0, 0, Math.PI / 2), box(0.17, 0.006, 0.012, '#f6d04d', 0, 0.06, 0, 0.003)),
});
def('sandwich', {
  name: 'Sandwich', cat, size: [0.2, 0.08, 0.18],
  build: () => G(cyl(0.1, 0.1, 0.025, '#f3d9a4', 0, 0.0125, 0, 3), cyl(0.108, 0.108, 0.008, '#7cc36b', 0, 0.029, 0, 3),
    cyl(0.098, 0.098, 0.012, '#f2a3b5', 0, 0.039, 0, 3), cyl(0.104, 0.104, 0.006, '#f6c33d', 0, 0.048, 0, 3),
    cyl(0.1, 0.1, 0.025, '#f3d9a4', 0, 0.064, 0, 3)),
});
def('pancakes', {
  name: 'Pancakes', cat, size: [0.26, 0.15, 0.26],
  build: () => G(cyl(0.13, 0.1, 0.02, WHITE, 0, 0.01, 0, 32), [0, 1, 2, 3].map(i => cyl(0.085, 0.085, 0.022, '#d9a05b', 0, 0.033 + i * 0.024, 0, 24)),
    cyl(0.075, 0.075, 0.006, '#8b4513', 0, 0.119, 0), box(0.04, 0.025, 0.04, '#fff1a8', 0, 0.133, 0, 0.005),
    sph(0.012, '#3b4a9c', 0.04, 0.125, 0.03), sph(0.012, '#3b4a9c', -0.035, 0.125, 0.04), sph(0.012, '#d62b3a', 0.02, 0.125, -0.045)),
});
def('breakfast', {
  name: 'Eggs & bacon', cat, size: [0.26, 0.05, 0.26], colors: ['#9fd0e8', '#f6d77a', '#f2a3b5'],
  build: c => G(cyl(0.13, 0.1, 0.02, c, 0, 0.01, 0, 32),
    [[-0.04, 0.02], [0.04, -0.04]].map(([x, z]) => [scl(cyl(0.05, 0.05, 0.008, WHITE, x, 0.024, z, 20), 1, 1, 0.85), scl(sph(0.02, '#f6b51e', x, 0.028, z), 1, 0.6, 1)]),
    rot(box(0.14, 0.008, 0.03, '#b5452f', 0.01, 0.026, 0.07, 0.003), 0, 0.15, 0), rot(box(0.14, 0.008, 0.03, '#c9583c', 0.01, 0.03, 0.035, 0.003), 0, -0.1, 0)),
});
def('spaghetti', {
  name: 'Spaghetti', cat, size: [0.28, 0.17, 0.28], colors: [WHITE, '#e5735f', '#4f86c6'],
  build: c => G(scl(sph(0.13, c, 0, 0.06, 0), 1, 0.45, 1), scl(sph(0.11, '#f3d27a', 0, 0.1, 0), 1, 0.35, 1),
    scl(sph(0.06, '#c8382a', 0, 0.125, 0), 1, 0.35, 1), sph(0.025, '#6b3e22', 0.03, 0.14, 0.02), sph(0.025, '#6b3e22', -0.03, 0.14, -0.01), sph(0.022, '#6b3e22', 0.01, 0.142, -0.04)),
});
def('pie', {
  name: 'Pie', cat, size: [0.32, 0.08, 0.32], colors: ['#8e2b4a', '#4a3f8f', '#e8a33d'],
  build: c => G(cyl(0.15, 0.12, 0.05, '#e8e1d0', 0, 0.025, 0, 32), cyl(0.13, 0.13, 0.012, c, 0, 0.052, 0, 32),
    rot(torus(0.135, 0.018, '#e0a95a', 0, 0.055, 0), Math.PI / 2, 0, 0),
    [-0.06, 0, 0.06].map(o => {
      const len = 2 * Math.sqrt(0.13 ** 2 - o ** 2);
      return [box(0.02, 0.008, len, '#e8b96a', o, 0.06, 0, 0.003), box(len, 0.008, 0.02, '#e8b96a', 0, 0.064, o, 0.003)];
    })),
});
def('donut', {
  name: 'Donut', cat, size: [0.15, 0.06, 0.15], colors: ['#f2a3b5', '#6b3e22', WHITE, '#8fb8e8'],
  build: c => G(rot(torus(0.045, 0.025, '#d9a05b', 0, 0.025, 0), Math.PI / 2, 0, 0), scl(rot(torus(0.045, 0.024, c, 0, 0.034, 0), Math.PI / 2, 0, 0), 1, 1, 0.7),
    [0, 1, 2, 3, 4, 5, 6].map(i => rot(box(0.014, 0.004, 0.004, BRIGHT[i % 5], Math.cos(i * 0.9) * 0.045, 0.052, Math.sin(i * 0.9) * 0.045, 0), 0, i, 0))),
});
def('cupcake', {
  name: 'Cupcake', cat, size: [0.12, 0.16, 0.12], colors: ['#f2a3b5', WHITE, '#6b3e22', '#8fb8e8'],
  build: c => G(cyl(0.05, 0.038, 0.06, '#8fd3f0', 0, 0.03, 0, 16), scl(sph(0.055, c, 0, 0.075, 0), 1, 0.7, 1), sph(0.035, c, 0, 0.11, 0),
    sph(0.015, '#d62b3a', 0, 0.145, 0)),
});
def('icecream', {
  name: 'Ice cream', cat, size: [0.1, 0.27, 0.1], colors: ['#f2a3b5', '#6b3e22', '#a8e0c0', '#fff3e0'],
  build: c => G(rot(cone(0.04, 0.13, '#d9a05b', 0, 0.065, 0), Math.PI, 0, 0), sph(0.045, c, 0, 0.155, 0),
    sph(0.04, shade(c, 0.12), 0, 0.215, 0), sph(0.012, '#d62b3a', 0, 0.26, 0)),
});
def('cookiejar', {
  name: 'Cookie jar', cat, size: [0.2, 0.27, 0.2], colors: ['#e5735f', '#4f86c6', '#f2a3b5', WHITE],
  build: c => G(noShadow(cyl(0.09, 0.09, 0.2, mat('#dff4ff', { transparent: true, opacity: 0.35, roughness: 0.05 }), 0, 0.1, 0)),
    [[0, 0.02, 0, 0], [0.02, 0.05, 0.01, 0.3], [-0.02, 0.08, -0.01, -0.3], [0.01, 0.11, 0, 0.2], [-0.01, 0.14, 0.01, -0.2]].map(([x, y, z, t]) =>
      rot(cyl(0.05, 0.05, 0.015, '#c88a4a', x, y, z, 16), t, 0, t)),
    cyl(0.095, 0.095, 0.03, c, 0, 0.215, 0), sph(0.025, c, 0, 0.24, 0)),
});
def('teapot', {
  name: 'Teapot', cat, size: [0.3, 0.18, 0.2], colors: [WHITE, '#4f86c6', '#f2a3b5', '#7cb77c'],
  build: c => G(scl(sph(0.08, c, 0, 0.075, 0), 1.15, 0.9, 1.15), scl(sph(0.045, c, 0, 0.14, 0), 1, 0.5, 1), sph(0.014, c, 0, 0.165, 0),
    rot(cyl(0.01, 0.02, 0.09, c, 0.1, 0.1, 0, 10), 0, 0, -0.9), rot(torus(0.04, 0.01, c, -0.095, 0.08, 0, Math.PI), 0, 0, Math.PI / 2)),
});
def('milk', {
  name: 'Milk', cat, size: [0.08, 0.22, 0.08], colors: ['#4f86c6', '#e5735f', '#7cb77c'],
  build: c => G(box(0.07, 0.14, 0.07, WHITE, 0, 0.07, 0, 0.005), box(0.072, 0.05, 0.072, c, 0, 0.06, 0, 0.005),
    rot(cyl(0.0404, 0.0404, 0.07, WHITE, 0, 0.1602, 0, 3), -Math.PI / 2, 0, 0), box(0.07, 0.02, 0.006, WHITE, 0, 0.205, 0, 0)),
});
def('juice', {
  name: 'Juice', cat, size: [0.08, 0.19, 0.08], colors: ['#f39c12', '#8e44ad', '#e74c3c', '#8bc34a'],
  build: c => G(cyl(0.035, 0.035, 0.13, c, 0, 0.065, 0, 16), cyl(0.0355, 0.0355, 0.05, WHITE, 0, 0.06, 0, 16),
    cyl(0.014, 0.035, 0.035, c, 0, 0.1475, 0, 16), cyl(0.016, 0.016, 0.018, WHITE, 0, 0.174, 0, 12)),
});
def('cereal', {
  name: 'Cereal', cat, size: [0.18, 0.27, 0.06], colors: ['#f1c24b', '#e5735f', '#4f86c6', '#7cb77c'],
  build: c => G(box(0.18, 0.27, 0.06, c, 0, 0.135, 0, 0.008), box(0.13, 0.1, 0.004, WHITE, 0, 0.13, 0.031, 0),
    box(0.15, 0.035, 0.004, shade(c, -0.2), 0, 0.225, 0.031, 0), scl(sph(0.035, '#4f86c6', 0, 0.11, 0.033), 1, 0.5, 0.15),
    [[-0.015, 0.135], [0.012, 0.14], [0, 0.15]].map(([x, y]) => scl(sph(0.012, '#e8b04b', x, y, 0.034), 1, 1, 0.3))),
});
def('apple', {
  name: 'Apple', cat, size: [0.11, 0.12, 0.11], colors: ['#e74c3c', '#8bc34a', '#f6d04d'],
  build: c => G(scl(sph(0.05, c, 0, 0.05, 0), 1, 0.9, 1), cyl(0.005, 0.005, 0.03, '#6b4a2b', 0, 0.1, 0, 6), scl(sph(0.015, '#5fae45', 0.015, 0.105, 0), 1.4, 0.4, 0.8)),
});
def('banana', {
  name: 'Banana', cat, size: [0.16, 0.04, 0.1],
  build: () => G(rot(torus(0.08, 0.018, '#f6d04d', -0.028, 0.018, -0.04, Math.PI * 0.6), Math.PI / 2, 0, 0), sph(0.01, '#6b4a2b', 0.052, 0.018, -0.04)),
});
def('watermelon', {
  name: 'Watermelon', cat, size: [0.24, 0.12, 0.05],
  build: () => G(halfDisc(0.12, 0.04, '#3f8f3a', 0, 0, 0), halfDisc(0.112, 0.042, '#f4f1dc', 0, 0, 0), halfDisc(0.102, 0.044, '#e8475a', 0, 0, 0),
    [[-0.04, 0.03], [0, 0.05], [0.04, 0.03], [-0.02, 0.07], [0.02, 0.07]].map(([x, y]) => [-1, 1].map(s => scl(sph(0.007, BLACK, x, y, s * 0.022), 1, 1.4, 0.4)))),
});
def('carrot', {
  name: 'Carrot', cat, size: [0.24, 0.05, 0.06],
  build: () => G(rot(cone(0.025, 0.16, '#ee8a2d', 0, 0.025, 0), 0, 0, Math.PI / 2),
    [-0.4, 0, 0.4].map(a => rot(cyl(0.006, 0.006, 0.08, '#5fae45', 0.12, 0.025 + a * 0.03, 0, 6), 0, 0, -Math.PI / 2 + a))),
});
def('cheese', {
  name: 'Cheese', cat, size: [0.14, 0.06, 0.12],
  build: () => G(cyl(0.08, 0.08, 0.06, '#f6c33d', 0, 0.03, 0, 3),
    [[0, 0.02], [-0.02, -0.02], [0.025, -0.015]].map(([x, z]) => scl(sph(0.012, '#d9a520', x, 0.06, z), 1, 0.3, 1))),
});
const plate = c => cyl(0.13, 0.1, 0.02, c, 0, 0.01, 0, 32);
def('sausages', {
  name: 'Sausages', cat, size: [0.26, 0.06, 0.26], colors: [WHITE, '#9fd0e8', '#f6d77a'],
  build: c => G(plate(c), [-0.05, 0, 0.05].map((z, i) => rot(cap(0.02, 0.12, '#a8452c', 0, 0.04, z), 0, (i - 1) * 0.12, Math.PI / 2)),
    scl(sph(0.025, '#f6c33d', 0.08, 0.025, 0.07), 1, 0.3, 1)),
});
def('butter', {
  name: 'Butter', cat, size: [0.2, 0.07, 0.13], colors: [WHITE, '#9fd0e8', '#f2a3b5'],
  build: c => G(box(0.2, 0.015, 0.13, c, 0, 0.0075, 0, 0.006), box(0.13, 0.045, 0.07, '#f9e08a', 0, 0.037, 0, 0.008),
    rot(box(0.13, 0.004, 0.016, METAL, 0.03, 0.064, 0.02, 0.002), 0, 0.3, 0)),
});
def('potatoes', {
  name: 'Potatoes', cat, size: [0.28, 0.15, 0.28], colors: [WOOD, '#8f5f36', '#e8c170'],
  build: c => G(cyl(0.13, 0.1, 0.08, c, 0, 0.04, 0, 20),
    [[0, 0.1, 0, 0], [0.06, 0.09, 0.04, 1], [-0.06, 0.09, 0.03, 2], [0.03, 0.09, -0.06, 3], [-0.04, 0.095, -0.05, 4]].map(([x, y, z, r]) =>
      rot(scl(sph(0.04, '#c49a5a', x, y, z), 1.3, 0.8, 1), 0, r, 0))),
});
def('pasta', {
  name: 'Spaghetti packet', cat, size: [0.08, 0.3, 0.03], colors: ['#4f86c6', '#e5735f', '#7cb77c'],
  build: c => G(box(0.08, 0.26, 0.03, c, 0, 0.13, 0, 0.006), box(0.05, 0.17, 0.004, '#f3d27a', 0, 0.12, 0.016, 0),
    [-0.02, -0.01, 0, 0.01, 0.02].map((x, i) => cyl(0.002, 0.002, 0.04, '#f3d27a', x, 0.27 + (i % 2) * 0.01, 0, 5))),
});
// A plastic bottle: see-through body, coloured label and cap.
const bottle = (body, label, capC) => [cyl(0.032, 0.032, 0.15, body, 0, 0.075, 0, 18), cyl(0.033, 0.033, 0.05, label, 0, 0.08, 0, 18),
  cyl(0.013, 0.032, 0.045, body, 0, 0.1725, 0, 18), cyl(0.014, 0.014, 0.02, capC, 0, 0.205, 0, 12)];
def('water', {
  name: 'Water', cat, size: [0.07, 0.22, 0.07], colors: ['#4f86c6', '#7fc8ff', '#7cb77c', '#f2a3b5'],
  build: c => G(bottle(noShadow(mat('#cfeeff', { transparent: true, opacity: 0.5, roughness: 0.05 })), c, c)),
});
def('cola', {
  name: 'Cola', cat, size: [0.07, 0.22, 0.07], colors: ['#d62b3a', '#f1c24b', '#7cb77c', '#4f86c6'],
  build: c => G(bottle(mat('#3a1f14', { roughness: 0.2 }), c, c), rot(torus(0.0335, 0.003, WHITE, 0, 0.08, 0), Math.PI / 2, 0, 0)),
});
def('can', {
  name: 'Fizzy can', cat, size: [0.07, 0.12, 0.07], colors: ['#d62b3a', '#4f86c6', '#7cb77c', '#f1c24b', '#c86bc6'],
  build: c => G(cyl(0.03, 0.03, 0.11, c, 0, 0.055, 0, 18), cyl(0.0305, 0.0305, 0.02, WHITE, 0, 0.06, 0, 18),
    cyl(0.026, 0.03, 0.008, METAL, 0, 0.114, 0, 18), box(0.012, 0.003, 0.02, METAL, 0, 0.119, 0.008, 0.001)),
});
def('eggs', {
  name: 'Eggs', cat, size: [0.2, 0.08, 0.11], colors: [WHITE, '#e8c9a0'],
  build: c => G(box(0.2, 0.035, 0.11, '#c9b89a', 0, 0.0175, 0, 0.008),
    [-0.06, 0, 0.06].map(x => [-0.027, 0.027].map(z => scl(sph(0.024, c, x, 0.05, z), 0.9, 1.2, 0.9)))),
});
def('tomato', {
  name: 'Tomato', cat, size: [0.1, 0.1, 0.1],
  build: () => G(scl(sph(0.05, '#e0352b', 0, 0.045, 0), 1, 0.85, 1),
    [0, 1, 2, 3, 4].map(i => rot(box(0.035, 0.004, 0.01, '#3f8f3a', Math.cos(i * 1.26) * 0.012, 0.088, Math.sin(i * 1.26) * 0.012, 0.002), 0, -i * 1.26, 0)),
    cyl(0.004, 0.004, 0.02, '#3f8f3a', 0, 0.095, 0, 6)),
});
def('broccoli', {
  name: 'Broccoli', cat, size: [0.12, 0.14, 0.12],
  build: () => G(cyl(0.018, 0.024, 0.07, '#9ccc65', 0, 0.035, 0, 10),
    [[0, 0.1, 0, 0.035], [0.035, 0.085, 0.01, 0.028], [-0.03, 0.088, 0.02, 0.028], [0.005, 0.088, -0.035, 0.028], [-0.02, 0.09, -0.02, 0.025]].map(([x, y, z, r]) =>
      sph(r, '#3f8f3a', x, y, z))),
});
def('chicken', {
  name: 'Roast chicken', cat, size: [0.32, 0.15, 0.32], colors: [WHITE, '#9fd0e8', '#f6d77a'],
  build: c => G(cyl(0.16, 0.13, 0.02, c, 0, 0.01, 0, 32), scl(sph(0.08, '#c8823c', 0, 0.07, -0.01), 1.1, 0.75, 1.2),
    [-1, 1].map(s => [rot(cap(0.025, 0.05, '#b8742f', s * 0.06, 0.06, 0.08), 0.9, 0, -s * 0.3), sph(0.012, '#fff6e0', s * 0.075, 0.08, 0.12)]),
    sph(0.018, '#e74c3c', 0.1, 0.03, -0.08), sph(0.018, '#8bc34a', -0.1, 0.03, -0.07)),
});
def('fish', {
  name: 'Fish', cat, size: [0.26, 0.06, 0.26], colors: [WHITE, '#9fd0e8', '#f6d77a'],
  build: c => G(plate(c), scl(sph(0.05, '#9fb3c4', -0.01, 0.04, 0), 1.9, 0.5, 0.8),
    rot(scl(cone(0.035, 0.05, '#8aa0b3', 0.1, 0.04, 0, 3), 1, 1, 0.25), 0, 0, -Math.PI / 2), sph(0.008, BLACK, -0.07, 0.05, 0.03),
    box(0.03, 0.01, 0.015, '#f6e27a', 0.02, 0.06, 0.05, 0.004)),
});
def('sauces', {
  name: 'Ketchup & mustard', cat, size: [0.16, 0.2, 0.07],
  build: () => G([[-0.04, '#d62b3a'], [0.04, '#f1c24b']].map(([x, c]) => [
    scl(cap(0.03, 0.08, c, x, 0.07, 0), 1, 1, 0.8), cyl(0.02, 0.022, 0.025, WHITE, x, 0.15, 0, 12), cone(0.008, 0.03, WHITE, x, 0.178, 0, 8)])),
});
def('jam', {
  name: 'Jam', cat, size: [0.08, 0.1, 0.08], colors: ['#c0283a', '#8e44ad', '#f39c12'],
  build: c => G(cyl(0.035, 0.035, 0.07, mat(c, { roughness: 0.15 }), 0, 0.035, 0, 16), cyl(0.036, 0.036, 0.025, WHITE, 0, 0.04, 0, 16),
    cyl(0.038, 0.038, 0.015, '#d62b3a', 0, 0.078, 0, 16), scl(sph(0.045, WHITE, 0, 0.085, 0), 1, 0.15, 1)),
});
def('chocolate', {
  name: 'Chocolate', cat, size: [0.16, 0.02, 0.08], colors: ['#8e44ad', '#d62b3a', '#4f86c6', '#f1c24b'],
  build: c => G(box(0.09, 0.016, 0.08, c, 0.035, 0.008, 0, 0.003), box(0.07, 0.012, 0.072, '#5a3520', -0.045, 0.006, 0, 0.002),
    [-0.065, -0.03].map(x => [-0.018, 0.018].map(z => box(0.03, 0.006, 0.032, '#6b3e22', x, 0.014, z, 0.002)))),
});

// ---------------------------------------------------------------- Bathroom
cat = 'Bathroom';
def('toilet', {
  name: 'Toilet', cat, size: [0.42, 0.88, 0.68], colors: [WHITE, '#f2a3b5', '#9fd0e8'],
  anchors: [{ type: 'sit', pos: [0, 0.44, 0.02], rotY: 0 }],
  build: c => G(scl(cyl(0.13, 0.15, 0.3, c, 0, 0.15, 0.06), 1, 1, 1.2), scl(cyl(0.19, 0.15, 0.12, c, 0, 0.36, 0.08), 1, 1, 1.25),
    scl(rot(torus(0.15, 0.03, c, 0, 0.43, 0.08), Math.PI / 2, 0, 0), 1, 1.25, 1),
    box(0.38, 0.4, 0.16, c, 0, 0.62, -0.24, 0.04), box(0.4, 0.04, 0.18, c, 0, 0.84, -0.24, 0.01), cyl(0.025, 0.025, 0.02, METAL, 0, 0.87, -0.24, 12)),
});
def('bathtub', {
  name: 'Bathtub', cat, size: [0.85, 0.8, 1.9], colors: [WHITE, '#f2a3b5', '#a8d5a2', '#9fd0e8'],
  anchors: [{ type: 'lie', pos: [0, 0.16, 0.05], rotY: 0 }],
  build: c => G(
    box(0.85, 0.1, 1.9, c, 0, 0.1, 0, 0.04),
    box(0.08, 0.5, 1.9, c, -0.385, 0.35, 0, 0.04), box(0.08, 0.5, 1.9, c, 0.385, 0.35, 0, 0.04),
    box(0.85, 0.5, 0.08, c, 0, 0.35, -0.91, 0.04), box(0.85, 0.5, 0.08, c, 0, 0.35, 0.91, 0.04),
    CORNERS.map(([sx, sz]) => sph(0.05, '#c9a227', sx * 0.33, 0.04, sz * 0.8)),
    noShadow(box(0.7, 0.02, 1.74, mat('#8fd3f0', { transparent: true, opacity: 0.5, roughness: 0.1 }), 0, 0.47, 0, 0)),
    sph(0.05, WHITE, 0.15, 0.48, 0.3), sph(0.035, WHITE, -0.1, 0.48, 0.5), sph(0.04, WHITE, 0.2, 0.48, -0.2),
    cyl(0.02, 0.02, 0.2, METAL, 0, 0.7, -0.9, 10), box(0.04, 0.04, 0.12, METAL, 0, 0.78, -0.85, 0.01)),
});
def('bsink', {
  name: 'Washbasin', cat, size: [0.55, 1.0, 0.45], colors: [WHITE, '#f2a3b5', '#9fd0e8'],
  surfaces: [{ y: 0.89, w: 0.5, d: 0.38 }],
  build: c => G(cyl(0.08, 0.12, 0.75, c, 0, 0.375, -0.05), box(0.55, 0.14, 0.42, c, 0, 0.82, 0, 0.06),
    box(0.42, 0.01, 0.28, '#bfe3f0', 0, 0.892, 0.03, 0),
    cyl(0.015, 0.015, 0.12, METAL, 0, 0.95, -0.16, 10), box(0.03, 0.03, 0.09, METAL, 0, 1.0, -0.12, 0.01)),
});
def('mirror', {
  name: 'Mirror', cat, size: [0.5, 0.7, 0.04], wallMount: true, colors: [WHITE, '#c9a227', WOOD, BLACK],
  build: c => G(box(0.5, 0.7, 0.035, c, 0, 0, 0.0175, 0.02), box(0.44, 0.64, 0.005, mat('#d6ecf3', { metalness: 0.6, roughness: 0.1 }), 0, 0, 0.037, 0)),
});
def('towelrail', {
  name: 'Towel rail', cat, size: [0.6, 0.6, 0.12], wallMount: true, colors: ['#4f86c6', '#e5735f', WHITE, '#f1c24b'],
  build: c => G(rot(cyl(0.015, 0.015, 0.6, METAL, 0, 0.2, 0.08, 10), 0, 0, Math.PI / 2),
    box(0.03, 0.03, 0.08, METAL, -0.28, 0.2, 0.04, 0.01), box(0.03, 0.03, 0.08, METAL, 0.28, 0.2, 0.04, 0.01),
    box(0.36, 0.55, 0.04, c, 0, -0.05, 0.1, 0.015), box(0.36, 0.06, 0.07, c, 0, 0.21, 0.08, 0.02)),
});
def('basket', {
  name: 'Laundry basket', cat, size: [0.4, 0.5, 0.4], colors: ['#e8d3a8', '#9fd0e8', '#f2a3b5'],
  build: c => G(cyl(0.2, 0.17, 0.45, c, 0, 0.225, 0), rot(torus(0.2, 0.02, shade(c, -0.15), 0, 0.45, 0), Math.PI / 2, 0, 0),
    sph(0.08, '#4f86c6', -0.06, 0.45, 0.02), sph(0.07, '#e5735f', 0.07, 0.46, -0.03)),
});
def('duck', {
  name: 'Rubber duck', cat, size: [0.14, 0.14, 0.14], colors: ['#f6d04d', '#e5735f', '#7cb77c'],
  build: c => G(scl(sph(0.05, c, 0, 0.05, 0), 1, 0.8, 1.2), sph(0.035, c, 0, 0.11, 0.03), box(0.03, 0.012, 0.03, '#ee8a2d', 0, 0.105, 0.07, 0.005),
    sph(0.007, BLACK, -0.018, 0.12, 0.058), sph(0.007, BLACK, 0.018, 0.12, 0.058)),
});

def('washer', {
  name: 'Washing machine', cat, size: [0.6, 0.85, 0.6], colors: [WHITE, '#9fd0e8', '#f2a3b5', METAL],
  surfaces: [{ y: 0.85, w: 0.56, d: 0.56 }],
  build: c => G(box(0.6, 0.85, 0.6, c, 0, 0.425, 0, 0.03), box(0.56, 0.12, 0.01, shade(c, -0.08), 0, 0.76, 0.3, 0),
    sph(0.08, '#e5735f', 0.03, 0.34, 0.24), sph(0.07, '#4f86c6', -0.05, 0.4, 0.24),
    torus(0.17, 0.03, METAL, 0, 0.38, 0.3), rot(cyl(0.15, 0.15, 0.02, GLASS('#9fc4e0'), 0, 0.38, 0.3, 24), Math.PI / 2, 0, 0),
    sph(0.03, '#4f86c6', 0.2, 0.76, 0.31), box(0.12, 0.04, 0.01, '#2b3a44', -0.12, 0.76, 0.307, 0)),
});
def('shower', {
  name: 'Shower', cat, size: [0.9, 2.1, 0.9], colors: ['#9fd0e8', WHITE, '#a8d5a2', '#f2a3b5'],
  surfaces: [{ y: 0.08, w: 0.8, d: 0.8 }],
  build: c => G(box(0.9, 0.08, 0.9, WHITE, 0, 0.04, 0, 0.02), box(0.9, 2.0, 0.04, WHITE, 0, 1.08, -0.43, 0.01),
    box(0.02, 1.9, 0.86, GLASS(c), -0.44, 1.03, 0, 0), box(0.02, 1.9, 0.86, GLASS(c), 0.44, 1.03, 0, 0), box(0.45, 1.9, 0.02, GLASS(c), 0.2, 1.03, 0.44, 0),
    box(0.9, 0.03, 0.03, METAL, 0, 1.99, 0.44, 0), box(0.03, 0.03, 0.9, METAL, -0.44, 1.99, 0, 0), box(0.03, 0.03, 0.9, METAL, 0.44, 1.99, 0, 0),
    cyl(0.015, 0.015, 0.5, METAL, 0, 1.7, -0.39, 8), rot(cyl(0.08, 0.06, 0.03, METAL, 0, 1.95, -0.33, 16), 0.5, 0, 0),
    cyl(0.04, 0.04, 0.005, METAL, 0, 0.083, 0, 12)),
});
def('toothbrush', {
  name: 'Toothbrushes', cat, size: [0.08, 0.2, 0.08], colors: ['#9fd0e8', '#f2a3b5', WHITE, '#a8d5a2'],
  build: c => G(cyl(0.03, 0.025, 0.09, c, 0, 0.045, 0, 14),
    rot(cyl(0.006, 0.006, 0.15, '#e5735f', -0.01, 0.12, 0, 6), 0, 0, 0.2), rot(box(0.012, 0.03, 0.015, WHITE, -0.026, 0.19, 0.006, 0.003), 0, 0, 0.2),
    rot(cyl(0.006, 0.006, 0.15, '#4f86c6', 0.012, 0.12, 0.005, 6), 0, 0, -0.2), rot(box(0.012, 0.03, 0.015, WHITE, 0.028, 0.19, 0.011, 0.003), 0, 0, -0.2)),
});
// A toilet roll standing on end, with its cardboard tube showing.
const loo = (c, x, y, z) => [cyl(0.05, 0.05, 0.1, c, x, y + 0.05, z, 20), cyl(0.019, 0.019, 0.102, '#b08a5a', x, y + 0.05, z, 12)];
def('toiletpaper', {
  name: 'Toilet paper', cat, size: [0.22, 0.2, 0.11], colors: [WHITE, '#f2a3b5', '#9fd0e8', '#f6e7a8'],
  build: c => G(loo(c, -0.052, 0, 0), loo(c, 0.052, 0, 0), loo(c, 0, 0.1, 0)),
});
def('tpholder', {
  name: 'Loo roll holder', cat, size: [0.2, 0.18, 0.13], wallMount: true, colors: [METAL, WHITE, BRASS, BLACK],
  build: c => G(box(0.18, 0.04, 0.02, c, 0, 0.03, 0.01, 0.008),
    box(0.015, 0.015, 0.07, c, -0.075, 0.03, 0.05, 0.005), box(0.015, 0.015, 0.07, c, 0.075, 0.03, 0.05, 0.005),
    rot(cyl(0.008, 0.008, 0.16, c, 0, 0.03, 0.075, 8), 0, 0, Math.PI / 2),
    rot(cyl(0.05, 0.05, 0.11, WHITE, 0, 0.03, 0.075, 20), 0, 0, Math.PI / 2),
    box(0.11, 0.1, 0.004, WHITE, 0, -0.03, 0.124, 0)),
});
def('shampoo', {
  name: 'Shampoo', cat, size: [0.2, 0.24, 0.08], colors: ['#9b6cc6', '#4f86c6', '#f2a3b5', '#7cb77c', '#f1c24b'],
  build: c => G(
    // A pump bottle…
    box(0.08, 0.17, 0.05, c, -0.045, 0.085, 0, 0.02), box(0.055, 0.07, 0.003, WHITE, -0.045, 0.09, 0.026, 0),
    cyl(0.01, 0.01, 0.04, WHITE, -0.045, 0.19, 0, 8), box(0.02, 0.014, 0.02, WHITE, -0.045, 0.214, 0, 0.004),
    box(0.035, 0.01, 0.01, WHITE, -0.025, 0.216, 0, 0.003),
    // …and a squeeze bottle with a flip cap.
    scl(cap(0.035, 0.07, shade(c, 0.15), 0.05, 0.07, 0), 1, 1, 0.75), cyl(0.02, 0.022, 0.03, WHITE, 0.05, 0.155, 0, 12),
    box(0.04, 0.04, 0.003, WHITE, 0.05, 0.07, 0.027, 0)),
});
def('soap', {
  name: 'Soap dish', cat, size: [0.16, 0.08, 0.12], colors: ['#f2a3b5', '#a8d5a2', '#f6e7a8', '#9fd0e8'],
  build: c => G(scl(cyl(0.075, 0.06, 0.02, WHITE, 0, 0.01, 0, 20), 1, 1, 0.75), box(0.1, 0.035, 0.065, c, 0, 0.037, 0, 0.015),
    noShadow(sph(0.012, mat('#ffffff', { transparent: true, opacity: 0.7 }), -0.02, 0.062, 0.01)),
    noShadow(sph(0.008, mat('#ffffff', { transparent: true, opacity: 0.7 }), 0.015, 0.06, -0.01))),
});

// ---------------------------------------------------------------- Decor
cat = 'Decor';
def('picture', {
  name: 'Picture', cat, size: [0.6, 0.45, 0.04], wallMount: true, colors: ['#c9a227', '#8f5f36', WHITE, BLACK],
  build: c => G(box(0.6, 0.45, 0.035, c, 0, 0, 0.0175, 0.01), box(0.5, 0.35, 0.006, '#bfe3ff', 0, 0, 0.037, 0),
    box(0.5, 0.12, 0.006, '#7cc36b', 0, -0.115, 0.039, 0), scl(sph(0.04, '#f6d04d', 0.15, 0.08, 0.04), 1, 1, 0.2),
    box(0.1, 0.08, 0.006, '#e5735f', -0.1, -0.04, 0.041, 0), rot(box(0.09, 0.09, 0.006, '#a9432f', -0.1, 0.01, 0.042, 0), 0, 0, Math.PI / 4)),
});
def('clock', {
  name: 'Wall clock', cat, size: [0.4, 0.4, 0.06], wallMount: true, colors: ['#e5735f', '#4f86c6', WOOD, BLACK],
  build: c => {
    const hand = (len, w, a) => rot(box(w, len, 0.01, BLACK, Math.sin(a) * len / 2, Math.cos(a) * len / 2, 0.058, 0), 0, 0, -a);
    return G(rot(cyl(0.2, 0.2, 0.05, c, 0, 0, 0.025, 32), Math.PI / 2, 0, 0), rot(cyl(0.17, 0.17, 0.052, WHITE, 0, 0, 0.027, 32), Math.PI / 2, 0, 0),
      hand(0.11, 0.02, 0.5), hand(0.15, 0.014, 2.2), sph(0.015, BLACK, 0, 0, 0.06));
  },
});
def('vase', {
  name: 'Flowers in vase', cat, size: [0.2, 0.45, 0.2], colors: ['#4f86c6', '#e5735f', WHITE, '#f1c24b'],
  build: c => G(cyl(0.06, 0.08, 0.2, c, 0, 0.1, 0), cyl(0.04, 0.06, 0.04, c, 0, 0.22, 0),
    [[0, 0.42, 0, '#e5735f'], [0.06, 0.38, 0.03, '#f1c24b'], [-0.06, 0.39, -0.02, '#c86bc6'], [0.02, 0.36, -0.05, WHITE]]
      .map(([x, y, z, col]) => [cyl(0.006, 0.006, y - 0.2, '#3f8f3a', x * 0.6, (y + 0.2) / 2, z * 0.6, 6), sph(0.035, col, x, y, z)])),
});
def('books', {
  name: 'Books', cat, size: [0.25, 0.15, 0.18],
  build: () => G(rot(box(0.24, 0.05, 0.17, '#4f86c6', 0, 0.025, 0, 0.008), 0, 0.1, 0), rot(box(0.22, 0.05, 0.16, '#e5735f', 0, 0.075, 0, 0.008), 0, -0.15, 0),
    rot(box(0.2, 0.045, 0.15, '#f1c24b', 0, 0.123, 0, 0.008), 0, 0.2, 0)),
});
def('piano', {
  name: 'Piano', cat, size: [1.4, 1.25, 0.6], colors: [BLACK, WOOD, WHITE],
  surfaces: [{ y: 1.25, w: 1.36, d: 0.36, z: -0.1 }],
  build: c => G(box(1.4, 1.2, 0.4, c, 0, 0.65, -0.1, 0.02), box(1.3, 0.06, 0.25, c, 0, 0.7, 0.2, 0.01), box(1.24, 0.03, 0.2, WHITE, 0, 0.745, 0.2, 0),
    Array.from({ length: 14 }, (_, i) => (i % 7 === 2 || i % 7 === 6 ? null : box(0.025, 0.02, 0.11, BLACK, -0.6 + i * 0.086 + 0.043, 0.765, 0.15, 0))),
    box(0.06, 0.65, 0.5, c, -0.67, 0.33, 0.05, 0.01), box(0.06, 0.65, 0.5, c, 0.67, 0.33, 0.05, 0.01)),
});
def('laptop', {
  name: 'Laptop', cat, size: [0.34, 0.24, 0.26], colors: [METAL, BLACK, '#f2a3b5', '#8fb8e8'],
  build: c => {
    const lid = at(G(box(0.34, 0.22, 0.015, c, 0, 0.11, 0, 0.005), box(0.3, 0.18, 0.002, glow('#8fd0ff'), 0, 0.11, 0.009, 0)), 0, 0.02, -0.1);
    lid.rotation.x = -0.25;
    return G(box(0.34, 0.02, 0.24, c, 0, 0.01, 0.02, 0.005), box(0.3, 0.004, 0.11, '#444', 0, 0.021, -0.01, 0), box(0.1, 0.003, 0.06, '#999', 0, 0.021, 0.09, 0), lid);
  },
});
def('vacuum', {
  name: 'Vacuum cleaner', cat, size: [0.3, 1.0, 0.3], colors: ['#e5735f', '#4f86c6', '#7cb77c', '#c86bc6'],
  build: c => G(box(0.3, 0.08, 0.22, c, 0, 0.06, 0.04, 0.03), [-1, 1].map(s => rot(cyl(0.035, 0.035, 0.02, BLACK, s * 0.13, 0.035, -0.05, 12), 0, 0, Math.PI / 2)),
    cap(0.07, 0.32, c, 0, 0.38, -0.04), cyl(0.015, 0.015, 0.38, METAL, 0, 0.8, -0.04, 8), box(0.14, 0.03, 0.03, BLACK, 0, 0.99, -0.04, 0.01)),
});
def('candles', {
  name: 'Candles', cat, size: [0.22, 0.3, 0.1], colors: [WHITE, '#f2a3b5', '#f6d77a', '#e5735f'],
  build: c => G(box(0.22, 0.02, 0.09, BRASS, 0, 0.01, 0, 0.005),
    [[-0.065, 0.14], [0, 0.2], [0.065, 0.11]].map(([x, h]) => [cyl(0.022, 0.022, h, c, x, 0.02 + h / 2, 0, 12),
      cyl(0.002, 0.002, 0.015, BLACK, x, 0.027 + h, 0, 4), scl(sph(0.012, glow('#ffb347'), x, 0.045 + h, 0), 1, 1.7, 1)])),
});
def('globe', {
  name: 'Globe', cat, size: [0.3, 0.4, 0.3], colors: ['#4f86c6', '#3fb3a8', '#7fb6e0'],
  build: c => {
    const earth = at(G(sph(0.12, c, 0, 0, 0), scl(sph(0.06, '#7cb77c', 0.05, 0.04, 0.08), 1, 0.9, 0.5), scl(sph(0.05, '#7cb77c', -0.08, -0.02, 0.06), 1, 1.3, 0.5),
      scl(sph(0.045, '#e8c170', 0.02, -0.07, -0.09), 1, 1, 0.6), scl(sph(0.04, '#7cb77c', -0.05, 0.06, -0.08), 1, 0.8, 0.5)), 0, 0.24, 0);
    earth.rotation.z = 0.4;
    return G(cyl(0.08, 0.1, 0.03, '#8f5f36', 0, 0.015, 0), cyl(0.012, 0.012, 0.08, '#8f5f36', 0, 0.07, 0, 8), earth,
      rot(torus(0.135, 0.008, BRASS, 0, 0.24, 0, Math.PI), 0, Math.PI / 2, -Math.PI / 2 + 0.4));
  },
});
def('curtains', {
  name: 'Curtains', cat, size: [1.6, 1.5, 0.14], wallMount: true, colors: ['#f2a3b5', '#8fb8e8', '#f6d77a', '#a8d5a2', WHITE],
  build: c => G(rot(cyl(0.015, 0.015, 1.6, BRASS, 0, 0.7, 0.09, 8), 0, 0, Math.PI / 2), sph(0.03, BRASS, -0.8, 0.7, 0.09), sph(0.03, BRASS, 0.8, 0.7, 0.09),
    [-1, 1].map(s => [0, 1, 2, 3, 4].map(i => cyl(0.045, 0.055, 1.38, i % 2 ? shade(c, -0.05) : c, s * (0.42 + i * 0.075), 0, 0.07, 10))),
    [-1, 1].map(s => box(0.42, 0.04, 0.03, shade(c, -0.15), s * 0.57, -0.1, 0.13, 0.01))),
});
def('bigplant', {
  name: 'Big plant', cat, size: [0.6, 1.3, 0.6], colors: ['#e5735f', WHITE, '#4f86c6', '#c8945a'],
  build: c => G(cyl(0.18, 0.14, 0.32, c, 0, 0.16, 0, 16), cyl(0.16, 0.16, 0.02, '#5a3a22', 0, 0.31, 0, 16),
    Array.from({ length: 9 }, (_, i) => {
      const a = i * 2.4, h = 0.6 + (i % 3) * 0.2;
      return [rod([0, 0.3, 0], [Math.sin(a) * 0.18, 0.3 + h, Math.cos(a) * 0.18], 0.008, '#3f8f3a'),
        rot(scl(sph(0.12, shade('#4f9a3a', (i % 3) * 0.04), Math.sin(a) * 0.22, 0.32 + h, Math.cos(a) * 0.22), 1, 0.25, 0.6), 0.3, a, 0)];
    })),
});

// ---------------------------------------------------------------- Toys
cat = 'Toys';
def('toybox', {
  name: 'Toy box', cat, size: [0.8, 0.5, 0.45], colors: BRIGHT, surfaces: [{ y: 0.5, w: 0.76, d: 0.42 }],
  build: c => G(box(0.8, 0.42, 0.45, c, 0, 0.21, 0, 0.03), box(0.84, 0.08, 0.49, shade(c, -0.1), 0, 0.46, 0, 0.03), box(0.81, 0.05, 0.46, WHITE, 0, 0.24, 0, 0.01)),
});
def('teddy', {
  name: 'Teddy bear', cat, size: [0.3, 0.42, 0.25], colors: ['#b07a4a', '#e8c170', '#f2a3b5', WHITE],
  build: c => {
    const m = shade(c, 0.18);
    return G(scl(sph(0.11, c, 0, 0.14, 0), 1, 1.1, 0.9), sph(0.085, c, 0, 0.31, 0), sph(0.035, c, -0.065, 0.38, 0), sph(0.035, c, 0.065, 0.38, 0),
      scl(sph(0.035, m, 0, 0.29, 0.07), 1, 0.8, 0.8), sph(0.012, BLACK, -0.03, 0.33, 0.075), sph(0.012, BLACK, 0.03, 0.33, 0.075), sph(0.012, BLACK, 0, 0.3, 0.105),
      sph(0.045, c, -0.11, 0.16, 0.03), sph(0.045, c, 0.11, 0.16, 0.03), sph(0.05, c, -0.06, 0.04, 0.07), sph(0.05, c, 0.06, 0.04, 0.07));
  },
});
def('ball', {
  name: 'Ball', cat, size: [0.22, 0.22, 0.22], colors: BRIGHT,
  build: c => G(sph(0.11, c, 0, 0.11, 0), torus(0.111, 0.012, WHITE, 0, 0.11, 0), rot(torus(0.111, 0.012, WHITE, 0, 0.11, 0), 0, Math.PI / 2, 0)),
});
def('blocks', {
  name: 'Toy blocks', cat, size: [0.28, 0.25, 0.14],
  build: () => G(box(0.12, 0.12, 0.12, '#e5735f', -0.07, 0.06, 0, 0.015), box(0.12, 0.12, 0.12, '#4f86c6', 0.07, 0.06, 0.02, 0.015),
    rot(box(0.12, 0.12, 0.12, '#f1c24b', 0, 0.18, 0.01, 0.015), 0, 0.4, 0)),
});
def('toycar', {
  name: 'Toy car', cat, size: [0.3, 0.16, 0.18], colors: BRIGHT,
  build: c => G(box(0.3, 0.07, 0.16, c, 0, 0.065, 0, 0.02), box(0.16, 0.06, 0.14, shade(c, 0.15), -0.02, 0.125, 0, 0.02),
    CORNERS.map(([sx, sz]) => rot(cyl(0.035, 0.035, 0.02, '#222', sx * 0.09, 0.035, sz * 0.085, 14), Math.PI / 2, 0, 0))),
});

def('rockinghorse', {
  name: 'Rocking horse', cat, size: [0.35, 0.85, 0.7], colors: [WHITE, '#c8945a', '#f2a3b5', '#8fb8e8'],
  build: c => G(runner(0.7, 0.9, '#c0392b', -0.12), runner(0.7, 0.9, '#c0392b', 0.12),
    CORNERS.map(([sx, sz]) => cyl(0.025, 0.025, 0.3, c, sx * 0.1, 0.2, sz * 0.15, 8)),
    rot(cap(0.1, 0.3, c, 0, 0.42, 0), Math.PI / 2, 0, 0), rot(cap(0.06, 0.14, c, 0, 0.58, 0.22), 0.5, 0, 0),
    rot(cap(0.055, 0.12, c, 0, 0.7, 0.32), 1.3, 0, 0), rot(box(0.03, 0.2, 0.06, '#6b3e22', 0, 0.64, 0.17, 0.01), 0.5, 0, 0),
    rot(cone(0.04, 0.16, '#6b3e22', 0, 0.42, -0.27), -2.2, 0, 0), box(0.22, 0.03, 0.18, '#e5735f', 0, 0.52, 0, 0.01),
    sph(0.012, BLACK, -0.05, 0.74, 0.34), sph(0.012, BLACK, 0.05, 0.74, 0.34),
    cone(0.02, 0.05, c, -0.03, 0.8, 0.28, 8), cone(0.02, 0.05, c, 0.03, 0.8, 0.28, 8)),
});
def('robot', {
  name: 'Toy robot', cat, size: [0.24, 0.4, 0.12], colors: ['#9fb3bd', '#e5735f', '#4f86c6', '#f1c24b'],
  build: c => G(box(0.05, 0.1, 0.06, c, -0.04, 0.05, 0, 0.01), box(0.05, 0.1, 0.06, c, 0.04, 0.05, 0, 0.01),
    box(0.16, 0.14, 0.1, c, 0, 0.17, 0, 0.02), box(0.08, 0.05, 0.01, glow('#7fe0ff'), 0, 0.18, 0.051, 0),
    box(0.04, 0.11, 0.04, c, -0.1, 0.16, 0, 0.01), box(0.04, 0.11, 0.04, c, 0.1, 0.16, 0, 0.01),
    box(0.12, 0.09, 0.09, shade(c, 0.1), 0, 0.29, 0, 0.02), sph(0.015, glow('#ffd34d'), -0.03, 0.3, 0.046), sph(0.015, glow('#ffd34d'), 0.03, 0.3, 0.046),
    cyl(0.006, 0.006, 0.05, BLACK, 0, 0.36, 0, 6), sph(0.015, '#e5735f', 0, 0.39, 0)),
});

def('minihouse', {
  name: 'Doll house', cat, size: [0.5, 0.6, 0.32], colors: ['#f2a3b5', '#8fb8e8', '#f6d77a', WHITE],
  build: c => G(box(0.46, 0.36, 0.28, c, 0, 0.18, 0, 0.01), scl(G(rot(cone(0.37, 0.24, '#c2533f', 0, 0.48, 0, 4), 0, Math.PI / 4, 0)), 1, 1, 0.62),
    box(0.05, 0.12, 0.05, '#c2533f', 0.12, 0.52, 0, 0), box(0.08, 0.14, 0.005, '#8f5f36', 0, 0.07, 0.141, 0),
    [-0.13, 0.13].map(x => [box(0.08, 0.08, 0.005, '#bfe3ff', x, 0.24, 0.141, 0), box(0.09, 0.015, 0.01, WHITE, x, 0.195, 0.143, 0)])),
});
def('train', {
  name: 'Toy train', cat, size: [0.7, 0.18, 0.12], colors: BRIGHT,
  build: c => {
    const k = BRIGHT.indexOf(c), wheels = xs => xs.flatMap(x => [-1, 1].map(s => rot(cyl(0.025, 0.025, 0.015, BLACK, x, 0.025, s * 0.05, 12), Math.PI / 2, 0, 0)));
    return G(box(0.2, 0.03, 0.1, BLACK, 0.22, 0.04, 0, 0.005), rot(cyl(0.045, 0.045, 0.13, c, 0.26, 0.1, 0, 16), 0, 0, Math.PI / 2),
      box(0.08, 0.1, 0.1, shade(c, -0.1), 0.15, 0.11, 0, 0.01), box(0.1, 0.015, 0.11, BLACK, 0.15, 0.168, 0, 0.005), cyl(0.015, 0.02, 0.05, BLACK, 0.29, 0.16, 0, 10),
      wheels([0.15, 0.22, 0.29]),
      [0, -0.22].map((x, i) => [box(0.17, 0.08, 0.1, BRIGHT[(k + 1 + i) % 5], x, 0.075, 0, 0.01), box(0.05, 0.01, 0.01, BLACK, x + 0.1, 0.04, 0, 0), ...wheels([x - 0.05, x + 0.05])]));
  },
});
def('drum', {
  name: 'Drum', cat, size: [0.3, 0.24, 0.3], colors: ['#e5735f', '#4f86c6', '#f1c24b', '#7cb77c'],
  build: c => G(cyl(0.14, 0.14, 0.18, c, 0, 0.09, 0, 24), cyl(0.135, 0.135, 0.01, '#f4eedc', 0, 0.185, 0, 24),
    [0.005, 0.18].map(y => rot(torus(0.142, 0.01, WHITE, 0, y, 0), Math.PI / 2, 0, 0)),
    Array.from({ length: 8 }, (_, i) => rot(cyl(0.004, 0.004, 0.18, WHITE, Math.sin(i * 0.785) * 0.142, 0.09, Math.cos(i * 0.785) * 0.142, 4), 0, i * 0.785, 0.4)),
    [-1, 1].map(s => [rot(cyl(0.006, 0.006, 0.22, '#e8c170', 0, 0.2, s * 0.04, 6), 0, s * 0.3, Math.PI / 2),
      sph(0.014, '#e8c170', Math.cos(s * 0.3) * 0.11, 0.2, s * 0.04 - Math.sin(s * 0.3) * 0.11)])),
});
def('xylophone', {
  name: 'Xylophone', cat, size: [0.42, 0.1, 0.32],
  build: () => G([-1, 1].map(s => box(0.42, 0.03, 0.025, WOOD, 0, 0.015, s * 0.07, 0.005)),
    ['#e5735f', '#ee9a4d', '#f1c24b', '#7cb77c', '#3fb3a8', '#4f86c6', '#9b6cc6', '#c86bc6'].map((col, i) =>
      [box(0.038, 0.018, 0.2 - i * 0.014, col, -0.16 + i * 0.046, 0.04, 0, 0.005), sph(0.005, METAL, -0.16 + i * 0.046, 0.05, 0.07), sph(0.005, METAL, -0.16 + i * 0.046, 0.05, -0.07)]),
    rot(cyl(0.005, 0.005, 0.2, '#e8c170', 0.05, 0.06, 0.14, 6), 0, 0, Math.PI / 2), sph(0.015, '#e5735f', 0.15, 0.06, 0.14)),
});
def('stacker', {
  name: 'Stacking rings', cat, size: [0.16, 0.26, 0.16],
  build: () => G(cyl(0.075, 0.075, 0.03, '#e5735f', 0, 0.015, 0, 20), cyl(0.012, 0.012, 0.2, '#f6d04d', 0, 0.12, 0, 8),
    [[0.065, '#4f86c6'], [0.056, '#7cb77c'], [0.047, '#f1c24b'], [0.039, '#ee9a4d'], [0.031, '#e5735f']]
      .map(([r, col], i) => rot(torus(r, 0.018, col, 0, 0.048 + i * 0.037, 0), Math.PI / 2, 0, 0)),
    sph(0.026, '#c86bc6', 0, 0.235, 0)),
});
def('top', {
  name: 'Spinning top', cat, size: [0.14, 0.17, 0.14], colors: BRIGHT,
  build: c => G(rot(cone(0.07, 0.07, c, 0, 0.035, 0, 16), Math.PI, 0, 0), cyl(0.07, 0.07, 0.03, shade(c, 0.15), 0, 0.085, 0, 16),
    rot(torus(0.07, 0.006, WHITE, 0, 0.085, 0), Math.PI / 2, 0, 0), cyl(0.01, 0.01, 0.06, BLACK, 0, 0.13, 0, 8), sph(0.016, BLACK, 0, 0.16, 0)),
});
def('dino', {
  name: 'Toy dinosaur', cat, size: [0.5, 0.34, 0.16], colors: ['#7cb77c', '#e5735f', '#8fb8e8', '#c86bc6'],
  build: c => {
    const spikes = [-0.09, -0.045, 0, 0.045, 0.09].map(x => cone(0.018, 0.05, '#f1c24b', x, 0.145 + 0.09 * Math.sqrt(1 - (x / 0.13) ** 2) + 0.01, 0, 6));
    return G(scl(sph(0.1, c, 0, 0.14, 0), 1.3, 0.9, 0.8), rot(cap(0.04, 0.1, c, 0.13, 0.22, 0), 0, 0, -0.6), scl(sph(0.055, c, 0.2, 0.29, 0), 1.3, 0.9, 0.9),
      sph(0.01, BLACK, 0.23, 0.31, 0.04), sph(0.01, BLACK, 0.23, 0.31, -0.04), rot(cone(0.06, 0.24, c, -0.22, 0.12, 0, 12), 0, 0, Math.PI / 2 + 0.25),
      CORNERS.map(([sx, sz]) => cyl(0.03, 0.03, 0.08, shade(c, -0.05), sx * 0.06, 0.04, sz * 0.05, 10)), spikes);
  },
});
def('jackbox', {
  name: 'Jack-in-the-box', cat, size: [0.2, 0.37, 0.2], colors: BRIGHT,
  build: c => G(box(0.18, 0.18, 0.18, c, 0, 0.09, 0, 0.01), box(0.184, 0.03, 0.184, WHITE, 0, 0.09, 0, 0), box(0.18, 0.18, 0.01, shade(c, -0.1), 0, 0.27, -0.095, 0.005),
    [0.2, 0.22, 0.24].map(y => rot(torus(0.025, 0.006, METAL, 0, y, 0), Math.PI / 2, 0, 0)), rot(torus(0.04, 0.012, WHITE, 0, 0.255, 0), Math.PI / 2, 0, 0),
    sph(0.045, '#f1c7a5', 0, 0.29, 0), sph(0.012, '#e5735f', 0, 0.29, 0.045), sph(0.007, BLACK, -0.017, 0.305, 0.04), sph(0.007, BLACK, 0.017, 0.305, 0.04),
    cone(0.032, 0.07, '#c86bc6', 0, 0.355, 0, 10), sph(0.01, '#f1c24b', 0, 0.39, 0)),
});
def('tent', {
  name: 'Play tent', cat, size: [1.1, 1.55, 1.1], colors: ['#f6d77a', '#f2a3b5', '#8fb8e8', WHITE],
  build: c => {
    const door = at(G(scl(cone(0.22, 0.7, '#5a4030', 0, 0.35, 0, 3), 1, 1, 0.03)), 0, 0, 0.482);
    door.rotation.x = -0.35;
    return G(rot(cone(0.55, 1.3, c, 0, 0.65, 0, 6), 0, Math.PI / 6, 0), door,
      [0, 1, 2].map(i => rod([0, 1.15, 0], [Math.sin(i * 2.1) * 0.12, 1.5, Math.cos(i * 2.1) * 0.12 - 0.02], 0.012, '#8f5f36')),
      rod([0, 1.45, -0.05], [0, 1.6, -0.05], 0.006, '#8f5f36'), rot(cone(0.05, 0.1, '#e5735f', 0.05, 1.57, -0.05, 3), 0, 0, -Math.PI / 2));
  },
});
def('easel', {
  name: 'Easel', cat, size: [0.6, 1.2, 0.5], colors: [WHITE, '#f6d77a', '#bfe3ff'],
  build: c => {
    const art = at(G(box(0.5, 0.45, 0.02, c, 0, 0, 0, 0), scl(sph(0.05, '#f1c24b', 0.13, 0.12, 0.011), 1, 1, 0.15),
      box(0.18, 0.12, 0.004, '#e5735f', -0.06, -0.08, 0.012, 0), rot(box(0.13, 0.13, 0.004, '#a9432f', -0.06, -0.01, 0.013, 0), 0, 0, Math.PI / 4),
      box(0.5, 0.07, 0.004, '#7cc36b', 0, -0.19, 0.014, 0)), 0, 0.8, 0.05);
    art.rotation.x = -0.15;
    return G(rot(box(0.04, 1.2, 0.04, WOOD, -0.22, 0.6, 0.05, 0.01), -0.15, 0, -0.1), rot(box(0.04, 1.2, 0.04, WOOD, 0.22, 0.6, 0.05, 0.01), -0.15, 0, 0.1),
      rot(box(0.04, 1.2, 0.04, WOOD, 0, 0.58, -0.17, 0.01), 0.3, 0, 0), box(0.52, 0.03, 0.08, WOOD, 0, 0.52, 0.11, 0.01), art,
      [['#e5735f', -0.15], ['#4f86c6', -0.05], ['#f1c24b', 0.05]].map(([col, x]) => cyl(0.02, 0.02, 0.04, col, x, 0.555, 0.11, 10)));
  },
});
def('guitar', {
  name: 'Guitar', cat, size: [0.32, 1.02, 0.12], colors: ['#c8945a', '#e5735f', '#4f86c6', BLACK],
  build: c => G(scl(sph(0.15, c, 0, 0.17, 0), 1, 1, 0.3), scl(sph(0.115, c, 0, 0.37, 0), 1, 1, 0.3),
    rot(cyl(0.045, 0.045, 0.01, BLACK, 0, 0.3, 0.043, 16), Math.PI / 2, 0, 0), box(0.05, 0.45, 0.025, '#6b3e22', 0, 0.68, 0.02, 0.005),
    box(0.07, 0.12, 0.025, '#6b3e22', 0, 0.95, 0.02, 0.01), box(0.08, 0.015, 0.012, BLACK, 0, 0.12, 0.046, 0), box(0.03, 0.8, 0.003, '#eeeeee', 0, 0.52, 0.052, 0)),
});
def('pram', {
  name: 'Doll pram', cat, size: [0.5, 1.0, 1.1], colors: ['#f2a3b5', '#8fb8e8', '#c9a7e8', '#a8d5a2'],
  surfaces: [{ y: 0.62, w: 0.38, d: 0.7 }], anchors: [{ type: 'lie', pos: [0, 0.62, 0.05], rotY: 0 }],
  build: c => G(box(0.42, 0.24, 0.8, c, 0, 0.5, 0, 0.06), box(0.36, 0.02, 0.72, WHITE, 0, 0.615, 0, 0.01),
    scl(rot(hemi(0.21, Math.PI / 2, mat(shade(c, -0.08), { side: THREE.DoubleSide }), 0, 0.6, -0.3), -Math.PI / 2, 0, 0), 1, 1, 0.9),
    CORNERS.map(([sx, sz]) => [rot(cyl(0.1, 0.1, 0.03, BLACK, sx * 0.24, 0.1, sz * 0.3, 18), 0, 0, Math.PI / 2), rod([sx * 0.2, 0.1, sz * 0.3], [sx * 0.17, 0.4, sz * 0.2], 0.012, METAL)]),
    [-1, 1].map(sx => rod([sx * 0.19, 0.58, -0.38], [sx * 0.19, 0.95, -0.55], 0.012, METAL)), rod([-0.2, 0.95, -0.55], [0.2, 0.95, -0.55], 0.02, BLACK)),
});

// ---------------------------------------------------------------- Seasonal
cat = 'Seasonal';
const SNOW = '#f4f8fb', PINE = '#3f8f5a', BERRY = '#d62b3a', FLAME = glow('#ffb347');
const bow = (c, x, y, z) => [rot(torus(0.04, 0.012, c, x - 0.035, y, z), 0, 0, 0.5), rot(torus(0.04, 0.012, c, x + 0.035, y, z), 0, 0, -0.5), sph(0.02, c, x, y, z)];
def('xmastree', {
  name: 'Christmas tree', cat, size: [1.2, 2.2, 1.2], colors: ['#e5735f', '#4f86c6', '#c86bc6', '#f7f5f0'],
  build: c => {
    const g = G(cyl(0.2, 0.16, 0.3, BERRY, 0, 0.15, 0), cyl(0.06, 0.08, 0.3, '#8f5f36', 0, 0.4, 0, 10),
      sph(0.07, glow('#f6d04d'), 0, 2.1, 0),
      [0, 1, 2, 3, 4].map(i => rot(box(0.03, 0.2, 0.02, glow('#f6d04d'), 0, 2.1, 0, 0), 0, 0, (i * Math.PI * 2) / 5)));
    // Three cone tiers [radius, height, centre y], each ringed with baubles and fairy lights near its base.
    [[0.6, 0.8, 0.85], [0.46, 0.7, 1.3], [0.32, 0.6, 1.75]].forEach(([R, h, y0], t) => {
      g.add(cone(R, h, shade(PINE, t * 0.05), 0, y0, 0));
      const n = 7 - t * 2, y = y0 - h / 2 + 0.15 * h, r = R * 0.85 + 0.02;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t, a2 = a + Math.PI / n;
        g.add(sph(0.045, i % 2 ? '#f6d04d' : c, Math.sin(a) * r, y - 0.02, Math.cos(a) * r),
          sph(0.02, glow(BRIGHT[(i + t) % 5]), Math.sin(a2) * (r - 0.06), y + 0.12, Math.cos(a2) * (r - 0.06)));
      }
    });
    return g;
  },
});
def('present', {
  name: 'Present', cat, size: [0.3, 0.28, 0.3], colors: BRIGHT, surfaces: [{ y: 0.22, w: 0.28, d: 0.28 }],
  build: c => G(box(0.3, 0.22, 0.3, c, 0, 0.11, 0, 0.02),
    box(0.06, 0.225, 0.305, WHITE, 0, 0.1125, 0, 0.005), box(0.305, 0.225, 0.06, WHITE, 0, 0.1125, 0, 0.005), bow(WHITE, 0, 0.25, 0)),
});
def('snowman', {
  name: 'Snowman', cat, size: [0.7, 1.22, 0.56], colors: ['#e5735f', '#4f86c6', '#7cb77c', '#f1c24b'],
  build: c => G(sph(0.28, SNOW, 0, 0.26, 0), sph(0.2, SNOW, 0, 0.66, 0), sph(0.14, SNOW, 0, 0.96, 0),
    cyl(0.15, 0.15, 0.02, BLACK, 0, 1.08, 0), cyl(0.1, 0.1, 0.14, BLACK, 0, 1.15, 0), cyl(0.102, 0.102, 0.03, BERRY, 0, 1.105, 0),
    rot(cone(0.025, 0.12, '#ee8a2d', 0, 0.96, 0.18), Math.PI / 2, 0, 0),
    sph(0.015, BLACK, -0.045, 1.0, 0.13), sph(0.015, BLACK, 0.045, 1.0, 0.13),
    [0.6, 0.7].map(y => sph(0.02, BLACK, 0, y, 0.195)), [0.22, 0.34].map(y => sph(0.022, BLACK, 0, y, 0.275)),
    rot(torus(0.14, 0.035, c, 0, 0.82, 0), Math.PI / 2, 0, 0), box(0.07, 0.2, 0.03, c, 0.07, 0.72, 0.15, 0.01),
    [-1, 1].map(sx => rot(cyl(0.012, 0.012, 0.35, '#6b4a2b', sx * 0.3, 0.74, 0, 6), 0, 0, -sx * 1.0))),
});
def('wreath', {
  name: 'Wreath', cat, size: [0.5, 0.5, 0.12], wallMount: true, colors: [BERRY, '#f1c24b', '#4f86c6', WHITE],
  build: c => G(torus(0.18, 0.06, PINE, 0, 0, 0.06),
    Array.from({ length: 10 }, (_, i) => sph(0.022, i % 3 ? BERRY : WHITE, Math.sin(i * 0.63) * 0.2, Math.cos(i * 0.63) * 0.2, 0.11)),
    bow(c, 0, -0.18, 0.12)),
});
def('stocking', {
  name: 'Stocking', cat, size: [0.34, 0.5, 0.1], wallMount: true, colors: [BERRY, PINE, '#4f86c6', '#c86bc6'],
  build: c => G(box(0.18, 0.32, 0.07, c, -0.04, 0, 0.05, 0.03), box(0.28, 0.12, 0.07, c, 0.01, -0.17, 0.05, 0.05),
    box(0.22, 0.1, 0.08, WHITE, -0.04, 0.19, 0.05, 0.03), torus(0.03, 0.006, WHITE, -0.12, 0.24, 0.05)),
});
def('lights', {
  name: 'Fairy lights', cat, size: [1.2, 0.25, 0.1], wallMount: true, colors: ['#ffd77a', '#ff6b6b', '#7fc8ff', '#c78bff'],
  build: c => {
    const g = G();
    for (let i = 0, x = -0.55; x < 0.56; i++, x += 0.05) {
      const y = 0.08 - 0.16 * (1 - (x / 0.6) ** 2);
      g.add(sph(0.035, PINE, x, y, 0.04));
      if (i % 3 === 1) g.add(sph(0.022, glow(c), x, y - 0.04, 0.07));
    }
    return g;
  },
});
def('pumpkin', {
  name: "Jack-o'-lantern", cat, size: [0.36, 0.34, 0.36], colors: ['#ee8a2d', '#f6d04d', '#f7f5f0'],
  build: c => G([0, 1, 2, 3, 4, 5].map(i => rot(scl(sph(0.15, c, 0, 0.14, 0), 0.55, 0.9, 1), 0, (i * Math.PI) / 6, 0)),
    cyl(0.02, 0.03, 0.07, '#5a7a2a', 0, 0.3, 0, 8),
    [-1, 1].map(sx => rot(cyl(0.03, 0.03, 0.01, FLAME, sx * 0.05, 0.18, 0.143, 3), Math.PI / 2, 0, 0)),
    box(0.12, 0.03, 0.01, FLAME, 0, 0.1, 0.143, 0.005)),
});
def('ghost', {
  name: 'Ghost', cat, size: [0.22, 0.4, 0.22], colors: [SNOW, '#c9a7e8', '#a8e0c0'],
  build: c => G(cap(0.1, 0.18, c, 0, 0.2, 0), sph(0.018, BLACK, -0.035, 0.28, 0.09), sph(0.018, BLACK, 0.035, 0.28, 0.09),
    scl(sph(0.02, BLACK, 0, 0.22, 0.095), 1, 1.4, 0.5), [-1, 1].map(sx => scl(sph(0.035, c, sx * 0.1, 0.18, 0), 0.6, 1.2, 0.8))),
});
def('easterbasket', {
  name: 'Easter basket', cat, size: [0.34, 0.3, 0.26], colors: ['#c8945a', '#f2a3b5', '#8fb8e8'],
  build: c => G(scl(cyl(0.15, 0.12, 0.14, c, 0, 0.07, 0), 1, 1, 0.75), scl(cyl(0.14, 0.14, 0.02, '#7cc36b', 0, 0.13, 0), 1, 1, 0.75),
    [[-0.07, 0.01, '#f2a3b5'], [0, -0.03, '#f6d77a'], [0.07, 0.02, '#8fb8e8'], [-0.02, 0.05, '#c9a7e8'], [0.05, -0.05, '#a8d5a2']]
      .map(([x, z, col]) => scl(sph(0.035, col, x, 0.16, z), 1, 1.3, 1)),
    torus(0.14, 0.012, shade(c, -0.15), 0, 0.14, 0, Math.PI)),
});
def('leaves', {
  name: 'Leaf pile', cat, size: [0.7, 0.18, 0.5],
  build: () => G([[0, 0, 0.22, '#e8a33d'], [-0.2, 0.05, 0.16, '#c9583c'], [0.2, -0.05, 0.16, '#d9472b'], [0.1, 0.12, 0.13, '#f1c24b'], [-0.12, -0.1, 0.14, '#b5713a']]
    .map(([x, z, r, col]) => scl(sph(r, col, x, 0.02, z), 1, 0.4, 0.8))),
});
def('menorah', {
  name: 'Menorah', cat, size: [0.5, 0.4, 0.12], colors: ['#9fd0e8', WHITE, '#f1c24b'],
  build: c => G(cyl(0.08, 0.1, 0.03, BRASS, 0, 0.015, 0), cyl(0.015, 0.015, 0.2, BRASS, 0, 0.12, 0, 8),
    box(0.44, 0.02, 0.03, BRASS, 0, 0.22, 0, 0.005), cyl(0.02, 0.02, 0.06, BRASS, 0, 0.25, 0, 8),
    [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => {
      const x = i * 0.05, y = i === 0 ? 0.32 : 0.27;
      return [cyl(0.01, 0.01, 0.08, c, x, y, 0, 8), scl(sph(0.012, FLAME, x, y + 0.055, 0), 1, 1.5, 1)];
    })),
});
def('balloons', {
  name: 'Party balloons', cat, size: [0.5, 1.4, 0.3], colors: BRIGHT,
  build: c => G(box(0.08, 0.05, 0.08, '#888', 0, 0.025, 0, 0.01),
    [[-0.13, 1.15, 0, c], [0.12, 1.22, -0.05, BRIGHT[(BRIGHT.indexOf(c) + 1) % 5]], [0.02, 1.32, 0.05, BRIGHT[(BRIGHT.indexOf(c) + 2) % 5]]].map(([x, y, z, col]) => {
      // A straight string from the weight up to the knot under each balloon.
      const top = y - 0.15, len = Math.hypot(x, top - 0.05, z);
      const s = cyl(0.003, 0.003, len, '#ddd', x / 2, (top + 0.05) / 2, z / 2, 4);
      s.lookAt(x, top, z);
      s.rotateX(Math.PI / 2);
      return [scl(sph(0.12, col, x, y, z), 1, 1.2, 1), cone(0.02, 0.03, col, x, top + 0.01, z, 8), s];
    })),
});
def('gingerbread', {
  name: 'Gingerbread house', cat, size: [0.3, 0.3, 0.3],
  build: () => G(box(0.24, 0.16, 0.24, '#b5713a', 0, 0.08, 0, 0.01),
    rot(box(0.19, 0.025, 0.28, WHITE, -0.068, 0.22, 0, 0.01), 0, 0, 0.7), rot(box(0.19, 0.025, 0.28, WHITE, 0.068, 0.22, 0, 0.01), 0, 0, -0.7),
    box(0.06, 0.09, 0.005, '#6b3e22', 0, 0.045, 0.121, 0), box(0.05, 0.05, 0.005, '#f6d77a', 0.121, 0.09, 0, 0),
    [[-0.07, 0.11, BERRY], [0.07, 0.11, '#7cb77c'], [-0.07, 0.04, '#4f86c6'], [0.07, 0.04, '#f1c24b']].map(([x, y, col]) => sph(0.014, col, x, y, 0.122))),
});
def('candycane', {
  name: 'Candy cane', cat, size: [0.1, 0.3, 0.04], colors: [BERRY, PINE, '#4f86c6'],
  build: c => G(Array.from({ length: 8 }, (_, i) => cyl(0.012, 0.012, 0.03, i % 2 ? WHITE : c, -0.035, 0.015 + i * 0.03, 0, 10)),
    torus(0.035, 0.012, c, 0, 0.24, 0, Math.PI)),
});

// ---------------------------------------------------------------- People
for (const [id, p] of Object.entries(PRESETS)) {
  def('p_' + id, {
    name: p.name, cat: 'People', figure: id, size: [0.5 * p.scale, 1.82 * p.scale, 0.4 * p.scale],
    colors: [p.outfit, ...OUTFITS.filter(c => c !== p.outfit)],
  });
}

// ---------------------------------------------------------------- Pets
cat = 'Pets';
def('dog', {
  name: 'Dog', cat, size: [0.3, 0.55, 0.62], colors: ['#c8945a', '#f2f2f2', '#3a3a3a', '#e8c170'],
  build: c => {
    const d = shade(c, -0.18), l = shade(c, 0.12);
    return G(rot(cap(0.13, 0.3, c, 0, 0.3, -0.02), Math.PI / 2, 0, 0),
      CORNERS.map(([sx, sz]) => cyl(0.04, 0.04, 0.24, c, sx * 0.08, 0.12, sz * 0.15 - 0.02, 10)),
      sph(0.12, c, 0, 0.47, 0.23), box(0.1, 0.08, 0.11, l, 0, 0.43, 0.33, 0.035), sph(0.022, BLACK, 0, 0.46, 0.39),
      sph(0.016, BLACK, -0.045, 0.51, 0.33), sph(0.016, BLACK, 0.045, 0.51, 0.33),
      rot(scl(sph(0.05, d, -0.11, 0.47, 0.21), 0.5, 1.3, 0.9), 0, 0, 0.25), rot(scl(sph(0.05, d, 0.11, 0.47, 0.21), 0.5, 1.3, 0.9), 0, 0, -0.25),
      rot(cyl(0.022, 0.014, 0.2, c, 0, 0.4, -0.3, 8), -0.8, 0, 0));
  },
});
def('cat', {
  name: 'Cat', cat, size: [0.22, 0.42, 0.5], colors: ['#f0a04b', '#3a3a3a', '#f2f2f2', '#9a9a9a'],
  build: c => G(rot(cap(0.09, 0.22, c, 0, 0.2, -0.02), Math.PI / 2, 0, 0),
    CORNERS.map(([sx, sz]) => cyl(0.028, 0.028, 0.16, c, sx * 0.05, 0.08, sz * 0.11 - 0.02, 8)),
    sph(0.085, c, 0, 0.33, 0.17), cone(0.032, 0.07, c, -0.05, 0.42, 0.16, 4), cone(0.032, 0.07, c, 0.05, 0.42, 0.16, 4),
    scl(sph(0.03, shade(c, 0.15), 0, 0.31, 0.24), 1.2, 0.8, 0.8), sph(0.014, '#5fae45', -0.033, 0.35, 0.235), sph(0.014, '#5fae45', 0.033, 0.35, 0.235),
    sph(0.01, '#e88a9a', 0, 0.325, 0.255), rot(cyl(0.016, 0.012, 0.3, c, 0, 0.3, -0.26, 8), -0.35, 0, 0)),
});
def('bunny', {
  name: 'Bunny', cat, size: [0.2, 0.42, 0.3], colors: ['#f2f2f2', '#c8a27a', '#9a9a9a'],
  build: c => G(scl(sph(0.1, c, 0, 0.1, -0.02), 1, 0.95, 1.2), sph(0.07, c, 0, 0.2, 0.09),
    rot(cap(0.022, 0.11, c, -0.03, 0.32, 0.07), -0.15, 0, 0.15), rot(cap(0.022, 0.11, c, 0.03, 0.32, 0.07), -0.15, 0, -0.15),
    sph(0.035, WHITE, 0, 0.11, -0.14), sph(0.012, BLACK, -0.03, 0.22, 0.15), sph(0.012, BLACK, 0.03, 0.22, 0.15), sph(0.01, '#e88a9a', 0, 0.2, 0.16)),
});
def('fishbowl', {
  name: 'Fish bowl', cat, size: [0.32, 0.32, 0.32],
  build: () => G(cyl(0.09, 0.1, 0.02, WHITE, 0, 0.01, 0),
    noShadow(sph(0.13, mat('#8fd3f0', { transparent: true, opacity: 0.35, roughness: 0.05 }), 0, 0.15, 0)),
    scl(sph(0.03, '#ee9a4d', 0.02, 0.14, 0), 1.4, 1, 0.6), rot(cone(0.025, 0.04, '#ee9a4d', -0.03, 0.14, 0, 8), 0, 0, Math.PI / 2)),
});
def('petbed', {
  name: 'Pet bed', cat, size: [0.6, 0.15, 0.6], colors: ['#e5735f', '#4f86c6', '#c9a7e8', '#e8c170'],
  build: c => G(rot(torus(0.22, 0.07, c, 0, 0.07, 0), Math.PI / 2, 0, 0), cyl(0.22, 0.22, 0.05, shade(c, 0.15), 0, 0.04, 0)),
});

def('hamstercage', {
  name: 'Hamster cage', cat, size: [0.5, 0.4, 0.35], colors: ['#4f86c6', '#e5735f', '#7cb77c', '#c86bc6'],
  build: c => {
    const bars = [];
    for (let x = -0.24; x <= 0.241; x += 0.06) for (const z of [-0.17, 0.17]) bars.push(cyl(0.004, 0.004, 0.28, METAL, x, 0.22, z, 4));
    for (let z = -0.11; z <= 0.111; z += 0.055) for (const x of [-0.24, 0.24]) bars.push(cyl(0.004, 0.004, 0.28, METAL, x, 0.22, z, 4));
    return G(box(0.5, 0.08, 0.35, c, 0, 0.04, 0, 0.02), box(0.46, 0.02, 0.31, '#f0d9a0', 0, 0.085, 0, 0.005), bars,
      box(0.5, 0.015, 0.35, c, 0, 0.365, 0, 0.005), torus(0.05, 0.008, METAL, 0, 0.38, 0, Math.PI),
      torus(0.08, 0.01, '#f1c24b', 0.13, 0.19, -0.06), cyl(0.012, 0.012, 0.1, '#f1c24b', 0.13, 0.15, -0.06, 8),
      rot(cyl(0.02, 0.02, 0.12, GLASS('#9fd0e8'), -0.2, 0.25, -0.15, 10), 0.3, 0, 0),
      scl(sph(0.04, '#e8b36a', -0.08, 0.125, 0.04), 1, 0.85, 1.2), sph(0.025, '#f6e3c4', -0.08, 0.12, 0.085),
      sph(0.014, '#e8b36a', -0.105, 0.16, 0.06), sph(0.014, '#e8b36a', -0.055, 0.16, 0.06),
      sph(0.007, BLACK, -0.095, 0.135, 0.095), sph(0.007, BLACK, -0.065, 0.135, 0.095), sph(0.006, '#e88a9a', -0.08, 0.122, 0.11));
  },
});
def('parrot', {
  name: 'Parrot', cat, size: [0.4, 1.3, 0.3], colors: ['#3fb34f', '#e5473b', '#3f7fd6', '#f1c24b'],
  build: c => G(cyl(0.15, 0.17, 0.03, WOOD, 0, 0.015, 0, 20), cyl(0.02, 0.02, 1.0, WOOD, 0, 0.5, 0, 8), rot(cyl(0.015, 0.015, 0.36, WOOD, 0, 1.0, 0, 8), 0, 0, Math.PI / 2),
    cyl(0.04, 0.035, 0.04, METAL, 0.15, 1.0, 0, 12), scl(sph(0.06, c, 0, 1.09, 0), 0.9, 1.3, 0.9), sph(0.045, c, 0, 1.2, 0.02),
    rot(box(0.045, 0.2, 0.015, shade(c, -0.12), 0, 0.97, -0.07, 0.01), 0.35, 0, 0),
    [-1, 1].map(s => [scl(sph(0.045, shade(c, -0.15), s * 0.045, 1.08, -0.01), 0.4, 1.15, 1), sph(0.012, WHITE, s * 0.028, 1.215, 0.05), sph(0.006, BLACK, s * 0.03, 1.215, 0.06),
      sph(0.012, '#555', s * 0.02, 1.005, 0.02)]),
    rot(cone(0.018, 0.045, '#333333', 0, 1.185, 0.07, 8), Math.PI / 2 + 0.5, 0, 0)),
});
def('turtle', {
  name: 'Turtle', cat, size: [0.3, 0.14, 0.4], colors: ['#6b8f3a', '#8a6a3a', '#3f8f7a'],
  build: c => G(scl(hemi(0.13, Math.PI / 2, c, 0, 0.04, 0), 1, 0.75, 1.2), scl(cyl(0.13, 0.13, 0.02, shade(c, -0.1), 0, 0.045, 0, 24), 1, 1, 1.2),
    [[0, 0.135, 0], [0.06, 0.12, 0.06], [-0.06, 0.12, 0.06], [0.06, 0.12, -0.06], [-0.06, 0.12, -0.06]].map(([x, y, z]) => scl(sph(0.03, shade(c, 0.12), x, y, z), 1, 0.3, 1)),
    sph(0.045, '#a8c17a', 0, 0.06, 0.19), sph(0.009, BLACK, -0.025, 0.08, 0.22), sph(0.009, BLACK, 0.025, 0.08, 0.22),
    CORNERS.map(([sx, sz]) => scl(sph(0.03, '#a8c17a', sx * 0.1, 0.03, sz * 0.1), 1, 0.6, 1.3)), rot(cone(0.015, 0.05, '#a8c17a', 0, 0.04, -0.17, 6), -Math.PI / 2, 0, 0)),
});
def('guineapig', {
  name: 'Guinea pig', cat, size: [0.18, 0.15, 0.28], colors: ['#c8945a', '#f2f2f2', '#3a3a3a', '#e8c170'],
  build: c => G(scl(sph(0.08, c, 0, 0.075, -0.01), 1, 0.85, 1.4), scl(sph(0.06, c === WHITE ? '#c8945a' : WHITE, 0, 0.1, -0.06), 1.05, 0.7, 1),
    sph(0.055, c, 0, 0.08, 0.09), scl(sph(0.02, '#e8b3a8', -0.04, 0.125, 0.08), 1, 0.5, 1), scl(sph(0.02, '#e8b3a8', 0.04, 0.125, 0.08), 1, 0.5, 1),
    sph(0.009, BLACK, -0.03, 0.1, 0.13), sph(0.009, BLACK, 0.03, 0.1, 0.13), sph(0.008, '#e88a9a', 0, 0.08, 0.145)),
});
def('hen', {
  name: 'Hen', cat, size: [0.22, 0.34, 0.32], colors: ['#c8945a', '#f2f2f2', '#3a3a3a'],
  build: c => G(scl(sph(0.1, c, 0, 0.14, -0.01), 0.85, 0.85, 1.1), rot(cone(0.06, 0.13, shade(c, -0.1), 0, 0.22, -0.11, 6), -0.5, 0, 0),
    [-1, 1].map(s => [scl(sph(0.05, shade(c, -0.08), s * 0.075, 0.15, -0.01), 0.4, 0.8, 1.2), cyl(0.008, 0.008, 0.07, '#f1c24b', s * 0.03, 0.035, 0, 6)]),
    sph(0.05, c, 0, 0.27, 0.07), [0.05, 0.075, 0.1].map((z, i) => sph(0.018, '#d62b3a', 0, 0.32 + (i % 2) * 0.008, z)), sph(0.013, '#d62b3a', 0, 0.235, 0.115),
    rot(cone(0.015, 0.035, '#f1c24b', 0, 0.265, 0.125, 6), Math.PI / 2, 0, 0), sph(0.008, BLACK, -0.03, 0.285, 0.1), sph(0.008, BLACK, 0.03, 0.285, 0.1)),
});
def('aquarium', {
  name: 'Aquarium', cat, size: [0.8, 0.5, 0.35], colors: [BLACK, WHITE, '#4f86c6'],
  build: c => G(box(0.82, 0.03, 0.37, c, 0, 0.015, 0, 0.005), box(0.82, 0.05, 0.37, c, 0, 0.475, 0, 0.01),
    CORNERS.map(([sx, sz]) => box(0.02, 0.43, 0.02, c, sx * 0.4, 0.235, sz * 0.175, 0)), box(0.76, 0.04, 0.31, '#d9b98a', 0, 0.05, 0, 0.01),
    noShadow(box(0.78, 0.38, 0.33, mat('#6fc3e8', { transparent: true, opacity: 0.3, roughness: 0.05 }), 0, 0.24, 0, 0)),
    [[-0.3, 0.25], [-0.22, 0.18], [0.28, 0.28], [0.33, 0.2]].map(([x, h]) => scl(cone(0.03, h, '#3f8f3a', x, 0.07 + h / 2, -0.08, 6), 1, 1, 0.5)),
    scl(sph(0.06, '#9a9a9a', 0.12, 0.08, -0.06), 1.3, 0.8, 1),
    [[-0.1, 0.25, 0.03, '#ee9a4d'], [0.12, 0.32, 0.05, '#f1c24b'], [0.0, 0.18, -0.04, '#4f86c6']].map(([x, y, z, col]) =>
      [scl(sph(0.03, col, x, y, z), 1.4, 1, 0.5), rot(cone(0.022, 0.035, col, x - 0.055, y, z, 6), 0, 0, Math.PI / 2)]),
    [0.15, 0.22, 0.3, 0.37].map((y, i) => sph(0.008 + i * 0.002, mat(WHITE, { transparent: true, opacity: 0.6 }), 0.2 + (i % 2) * 0.01, y, 0.05))),
});
def('pony', {
  name: 'Pony', cat, size: [0.35, 1.15, 1.05], colors: ['#c8945a', '#f2f2f2', '#5a3a22', '#9a9a9a'],
  anchors: [{ type: 'sit', pos: [0, 0.8, -0.04], rotY: 0 }],
  build: c => {
    const mane = shade(c, c === WHITE ? -0.25 : -0.3);
    return G(rot(cap(0.16, 0.42, c, 0, 0.62, 0), Math.PI / 2, 0, 0),
      CORNERS.map(([sx, sz]) => [cyl(0.04, 0.035, 0.5, c, sx * 0.09, 0.25, sz * 0.24, 10), cyl(0.045, 0.045, 0.05, '#333333', sx * 0.09, 0.025, sz * 0.24, 10)]),
      rot(cap(0.09, 0.25, c, 0, 0.86, 0.3), 0.5, 0, 0), rot(cap(0.075, 0.18, c, 0, 0.99, 0.45), 1.9, 0, 0),
      sph(0.045, shade(c, -0.1), 0, 0.94, 0.6), [-1, 1].map(s => [cone(0.025, 0.07, c, s * 0.04, 1.1, 0.38, 6), sph(0.015, BLACK, s * 0.065, 1.03, 0.47)]),
      rot(box(0.04, 0.34, 0.07, mane, 0, 0.93, 0.25, 0.02), 0.5, 0, 0), rot(cyl(0.03, 0.05, 0.38, mane, 0, 0.5, -0.4, 8), 0.3, 0, 0),
      box(0.34, 0.04, 0.28, '#a9432f', 0, 0.78, -0.04, 0.02));
  },
});
def('petbowl', {
  name: 'Food bowl', cat, size: [0.2, 0.07, 0.2], colors: ['#e5735f', '#4f86c6', '#7cb77c', '#c86bc6'],
  build: c => G(cyl(0.09, 0.1, 0.06, c, 0, 0.03, 0, 20), cyl(0.075, 0.075, 0.01, '#8f5f36', 0, 0.055, 0, 20),
    [[0.02, 0.01], [-0.03, 0.02], [0.01, -0.035], [-0.01, 0.045], [0.045, -0.01]].map(([x, z]) => sph(0.013, '#a06a3a', x, 0.062, z))),
});
def('scratchpost', {
  name: 'Scratching post', cat, size: [0.4, 0.8, 0.4], colors: ['#c9a7e8', '#e8c170', '#8fb8e8', '#f2a3b5'],
  surfaces: [{ y: 0.74, w: 0.3, d: 0.3 }],
  build: c => G(box(0.4, 0.05, 0.4, c, 0, 0.025, 0, 0.02), cyl(0.06, 0.06, 0.65, '#d9bf8a', 0, 0.375, 0, 12),
    [0.15, 0.25, 0.35, 0.45, 0.55].map(y => rot(torus(0.062, 0.008, '#c8a878', 0, y, 0), Math.PI / 2, 0, 0)), box(0.34, 0.04, 0.34, c, 0, 0.72, 0, 0.02),
    cyl(0.003, 0.003, 0.25, WHITE, 0.14, 0.58, 0.14, 4), sph(0.03, '#e5735f', 0.14, 0.45, 0.14)),
});

// ---------------------------------------------------------------- Wildlife
cat = 'Wildlife';
def('hedgehog', {
  name: 'Hedgehog', cat, size: [0.24, 0.16, 0.32],
  build: () => {
    const g = G(scl(hemi(0.1, Math.PI / 2, '#6b4a2b', 0, 0.02, 0), 1, 1, 1.3), scl(sph(0.045, '#d9b98a', 0, 0.05, 0.12), 1, 0.9, 1.3),
      sph(0.012, BLACK, 0, 0.055, 0.18), sph(0.008, BLACK, -0.025, 0.07, 0.15), sph(0.008, BLACK, 0.025, 0.07, 0.15),
      CORNERS.map(([sx, sz]) => sph(0.018, '#d9b98a', sx * 0.06, 0.015, sz * 0.08)));
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 60; i++) {
      const y = i / 60, rr = Math.sqrt(1 - y * y), a = i * 2.4, d = new THREE.Vector3(rr * Math.cos(a), y, rr * Math.sin(a));
      if (d.z > 0.55 || y < 0.12) continue;
      const sp = cone(0.012, 0.05, '#4a3220', d.x * 0.1, 0.02 + d.y * 0.1, d.z * 0.13, 5);
      sp.quaternion.setFromUnitVectors(up, d);
      g.add(sp);
    }
    return g;
  },
});
def('squirrel', {
  name: 'Squirrel', cat, size: [0.16, 0.34, 0.3], colors: ['#c0642f', '#8a8a8a', '#5a3a22'],
  build: c => G(scl(sph(0.06, c, 0, 0.08, 0), 1, 1.3, 0.9), scl(sph(0.045, '#f1dcc0', 0, 0.08, 0.025), 0.9, 1.2, 0.8), sph(0.045, c, 0, 0.18, 0.02),
    [-1, 1].map(s => [cone(0.012, 0.035, c, s * 0.025, 0.235, 0.01, 5), sph(0.008, BLACK, s * 0.02, 0.19, 0.058)]), sph(0.008, BLACK, 0, 0.175, 0.066),
    sph(0.018, '#8f5f36', 0, 0.13, 0.06), hemi(0.019, Math.PI / 2, '#5a3a22', 0, 0.138, 0.06),
    [[0, 0.05, -0.08, 0.04], [0, 0.12, -0.12, 0.05], [0, 0.2, -0.12, 0.055], [0, 0.27, -0.09, 0.05], [0, 0.31, -0.04, 0.04]].map(([x, y, z, rr]) => sph(rr, shade(c, 0.05), x, y, z)),
    [-1, 1].map(s => scl(sph(0.02, c, s * 0.035, 0.015, 0.04), 1, 0.6, 1.5))),
});
def('fox', {
  name: 'Fox', cat, size: [0.25, 0.48, 0.8], colors: ['#e0702f', '#b0b0b0', '#c0642f'],
  build: c => G(rot(cap(0.09, 0.28, c, 0, 0.26, 0), Math.PI / 2, 0, 0), CORNERS.map(([sx, sz]) => cyl(0.025, 0.02, 0.18, '#3a2a20', sx * 0.05, 0.09, sz * 0.13, 8)),
    scl(sph(0.06, WHITE, 0, 0.24, 0.15), 0.9, 1, 0.8), sph(0.08, c, 0, 0.36, 0.24), rot(cone(0.045, 0.12, c, 0, 0.34, 0.33, 10), Math.PI / 2, 0, 0),
    scl(sph(0.04, WHITE, 0, 0.32, 0.3), 1, 0.6, 1.3), sph(0.015, BLACK, 0, 0.34, 0.39),
    [-1, 1].map(s => [cone(0.03, 0.08, c, s * 0.045, 0.45, 0.22, 4), cone(0.012, 0.03, '#3a2a20', s * 0.045, 0.48, 0.225, 4), sph(0.012, BLACK, s * 0.035, 0.39, 0.3)]),
    rot(cap(0.055, 0.25, c, 0, 0.2, -0.33), -1.88, 0, 0), sph(0.05, WHITE, 0, 0.13, -0.5)),
});
def('deer', {
  name: 'Deer', cat, size: [0.38, 1.1, 0.95], colors: ['#b07a4a', '#c8945a', '#8f5f36'],
  build: c => G(rot(cap(0.16, 0.34, c, 0, 0.56, 0), Math.PI / 2, 0, 0), CORNERS.map(([sx, sz]) => cyl(0.035, 0.028, 0.46, shade(c, -0.1), sx * 0.08, 0.23, sz * 0.2, 8)),
    CORNERS.map(([sx, sz]) => cyl(0.03, 0.03, 0.03, '#3a2a20', sx * 0.08, 0.015, sz * 0.2, 8)),
    rot(cap(0.07, 0.2, c, 0, 0.8, 0.28), 0.4, 0, 0), rot(cap(0.07, 0.12, c, 0, 0.95, 0.38), 1.7, 0, 0), sph(0.022, BLACK, 0, 0.935, 0.51),
    [-1, 1].map(s => [sph(0.014, BLACK, s * 0.055, 0.98, 0.4), rot(scl(sph(0.035, c, s * 0.075, 1.04, 0.32), 0.5, 1.3, 0.9), 0, 0, -s * 0.6)]),
    scl(sph(0.08, '#f1dcc0', 0, 0.5, 0.2), 0.9, 1, 0.6),
    [[-0.06, -0.1], [0.06, -0.02], [-0.05, 0.06], [0.06, 0.13], [0, -0.2]].map(([x, z]) => sph(0.02, WHITE, x, 0.715, z)), sph(0.035, WHITE, 0, 0.6, -0.32)),
});
def('owl', {
  name: 'Owl', cat, size: [0.35, 0.62, 0.35], colors: ['#8a6a4a', '#c8b090', '#6a6a6a', '#f2f2f2'],
  build: c => G(cyl(0.15, 0.17, 0.3, '#8f5f36', 0, 0.15, 0, 14), cyl(0.145, 0.145, 0.005, '#d9b98a', 0, 0.301, 0, 14),
    scl(sph(0.1, c, 0, 0.42, 0), 0.9, 1.15, 0.85), scl(sph(0.075, shade(c, 0.25), 0, 0.4, 0.03), 0.9, 1.1, 0.8),
    [-1, 1].map(s => [scl(sph(0.04, '#f0e6d0', s * 0.035, 0.5, 0.06), 1, 1, 0.4), sph(0.022, '#f6c33a', s * 0.035, 0.5, 0.072), sph(0.012, BLACK, s * 0.035, 0.5, 0.09),
      cone(0.02, 0.05, c, s * 0.06, 0.58, 0, 4), scl(sph(0.06, shade(c, -0.1), s * 0.08, 0.42, -0.01), 0.35, 1.1, 0.8), sph(0.015, '#e8a33d', s * 0.03, 0.31, 0.06)]),
    rot(cone(0.012, 0.03, '#e8a33d', 0, 0.465, 0.09, 6), Math.PI, 0, 0)),
});
def('mallard', {
  name: 'Wild duck', cat, size: [0.2, 0.25, 0.34],
  build: () => G(scl(sph(0.08, '#9a8a78', 0, 0.08, 0), 0.85, 0.75, 1.4), cyl(0.025, 0.03, 0.06, '#2f7a4a', 0, 0.14, 0.08, 10),
    rot(torus(0.028, 0.006, WHITE, 0, 0.125, 0.08), Math.PI / 2, 0, 0), sph(0.045, '#2f7a4a', 0, 0.19, 0.09), box(0.03, 0.014, 0.06, '#f1c24b', 0, 0.18, 0.145, 0.006),
    sph(0.007, BLACK, -0.03, 0.2, 0.11), sph(0.007, BLACK, 0.03, 0.2, 0.11), rot(cone(0.03, 0.06, '#5a4a3a', 0, 0.1, -0.12, 6), -1.2, 0, 0),
    [-1, 1].map(s => [box(0.005, 0.02, 0.05, '#3f5fd6', s * 0.067, 0.09, -0.02, 0), cyl(0.006, 0.006, 0.03, '#ee8a2d', s * 0.03, 0.015, 0, 6)])),
});
def('frog', {
  name: 'Frog', cat, size: [0.14, 0.1, 0.16], colors: ['#5fae45', '#3fb3a8', '#e5735f'],
  build: c => G(scl(sph(0.05, c, 0, 0.04, 0), 1.1, 0.7, 1.2), scl(sph(0.04, shade(c, 0.2), 0, 0.03, 0.02), 1.1, 0.6, 1.1),
    [-1, 1].map(s => [sph(0.02, c, s * 0.03, 0.072, 0.035), sph(0.013, WHITE, s * 0.032, 0.08, 0.048), sph(0.007, BLACK, s * 0.033, 0.082, 0.058),
      scl(sph(0.03, shade(c, -0.05), s * 0.05, 0.02, -0.03), 0.8, 0.6, 1.5), cyl(0.008, 0.008, 0.03, c, s * 0.035, 0.015, 0.045, 6)])),
});
def('snail', {
  name: 'Snail', cat, size: [0.1, 0.13, 0.2], colors: ['#c8945a', '#e8a33d', '#c86bc6', '#8fb8e8'],
  build: c => G(rot(cap(0.02, 0.14, '#d9c6a8', 0, 0.02, 0.01), Math.PI / 2, 0, 0), rot(cap(0.018, 0.03, '#d9c6a8', 0, 0.045, 0.085), 0.4, 0, 0),
    rot(torus(0.045, 0.022, c, 0, 0.065, -0.015), 0, Math.PI / 2, 0), scl(sph(0.032, shade(c, -0.12), 0, 0.065, -0.015), 0.7, 1, 1), sph(0.014, shade(c, 0.1), 0.02, 0.065, -0.015),
    [-1, 1].map(s => [rod([s * 0.008, 0.06, 0.095], [s * 0.015, 0.095, 0.105], 0.003, '#d9c6a8'), sph(0.006, BLACK, s * 0.015, 0.097, 0.106)])),
});
def('butterfly', {
  name: 'Butterfly', cat, size: [0.2, 0.14, 0.14], colors: ['#f1c24b', '#4f86c6', '#e5735f', '#c86bc6'],
  build: c => G(rot(cap(0.008, 0.07, BLACK, 0, 0.06, 0), Math.PI / 2, 0, 0), sph(0.012, BLACK, 0, 0.065, 0.05),
    [-1, 1].map(s => {
      const wing = G(scl(sph(0.045, c, s * 0.045, 0, 0.02), 1, 0.12, 0.9), scl(sph(0.035, shade(c, -0.1), s * 0.035, 0, -0.035), 0.9, 0.12, 0.8),
        scl(sph(0.012, BLACK, s * 0.06, 0.006, 0.03), 1, 0.2, 1), scl(sph(0.008, WHITE, s * 0.04, 0.006, -0.04), 1, 0.2, 1));
      wing.position.y = 0.06;
      wing.rotation.z = s * 0.5;
      return [wing, rod([s * 0.004, 0.07, 0.055], [s * 0.025, 0.1, 0.085], 0.0025, BLACK), sph(0.005, BLACK, s * 0.025, 0.1, 0.085)];
    })),
});
def('robin', {
  name: 'Robin', cat, size: [0.1, 0.14, 0.17],
  build: () => G(scl(sph(0.04, '#8a6a4a', 0, 0.06, 0), 0.9, 0.95, 1.2), scl(sph(0.032, '#e0602f', 0, 0.06, 0.025), 0.9, 1, 0.8), sph(0.028, '#8a6a4a', 0, 0.1, 0.03),
    scl(sph(0.02, '#e0602f', 0, 0.09, 0.05), 1, 1, 0.6), rot(cone(0.008, 0.02, '#3a2a20', 0, 0.1, 0.065, 6), Math.PI / 2, 0, 0),
    sph(0.005, BLACK, -0.015, 0.108, 0.05), sph(0.005, BLACK, 0.015, 0.108, 0.05), rot(box(0.03, 0.005, 0.06, '#6a4a30', 0, 0.07, -0.06, 0.002), -0.5, 0, 0),
    [-1, 1].map(s => cyl(0.003, 0.003, 0.03, '#3a2a20', s * 0.012, 0.015, 0, 4))),
});
def('pond', {
  name: 'Pond', cat, size: [1.6, 0.6, 1.2],
  surfaces: [{ y: 0.03, w: 1.1, d: 0.7 }],
  build: () => G(scl(cyl(0.7, 0.7, 0.02, mat('#5fb0d8', { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }), 0, 0.02, 0, 32), 1, 1, 0.7),
    Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      return scl(sph(0.08 + (i % 3) * 0.015, shade('#9a9a9a', (i % 4) * 0.04), Math.cos(a) * 0.74, 0.03, Math.sin(a) * 0.52), 1.2, 0.5, 1);
    }),
    [[-0.3, 0.1], [0.25, -0.15], [0.1, 0.22], [-0.05, -0.2]].map(([x, z], i) => [cyl(0.08, 0.08, 0.006, '#4f9a3a', x, 0.033, z, 16), i % 2 ? null : sph(0.025, '#f2a3b5', x + 0.02, 0.05, z)]),
    [-0.5, -0.42, -0.35].map((x, i) => [cyl(0.006, 0.006, 0.5 + i * 0.05, '#4f9a3a', x, 0.27, -0.42, 4), cap(0.015, 0.06, '#6b4a2b', x, 0.5 + i * 0.05, -0.42)])),
});
def('birdhouse', {
  name: 'Bird house', cat, size: [0.3, 1.55, 0.3], colors: ['#e5735f', '#4f86c6', '#f1c24b', '#7cb77c'],
  build: c => G(cyl(0.025, 0.025, 1.2, WOOD, 0, 0.6, 0, 8), box(0.22, 0.22, 0.2, c, 0, 1.32, 0, 0.01),
    rot(box(0.18, 0.02, 0.26, '#a9432f', -0.065, 1.48, 0, 0.005), 0, 0, 0.7), rot(box(0.18, 0.02, 0.26, '#a9432f', 0.065, 1.48, 0, 0.005), 0, 0, -0.7),
    rot(cyl(0.035, 0.035, 0.01, BLACK, 0, 1.35, 0.101, 14), Math.PI / 2, 0, 0), rot(cyl(0.006, 0.006, 0.05, WOOD, 0, 1.28, 0.12, 6), Math.PI / 2, 0, 0)),
});

// ---------------------------------------------------------------- Garden
cat = 'Garden';
def('tree', {
  name: 'Tree', cat, size: [1.6, 3.0, 1.6], colors: ['#5fae45', '#7cc36b', '#f2a3b5', '#e8a33d'],
  build: c => G(cyl(0.12, 0.18, 1.3, '#8f5f36', 0, 0.65, 0, 12), sph(0.75, c, 0, 1.75, 0), sph(0.55, shade(c, 0.06), 0.45, 2.15, 0.2),
    sph(0.5, shade(c, -0.06), -0.42, 2.25, -0.12), sph(0.45, c, 0.05, 2.55, 0)),
});
def('pine', {
  name: 'Pine tree', cat, size: [1.4, 3.0, 1.4], colors: ['#3f8f5a', '#4f9a3a', '#2f6f4a'],
  build: c => G(cyl(0.1, 0.14, 0.8, '#8f5f36', 0, 0.4, 0, 12), cone(0.7, 1.1, c, 0, 1.2, 0), cone(0.55, 0.95, shade(c, 0.05), 0, 1.8, 0), cone(0.38, 0.8, shade(c, 0.1), 0, 2.4, 0)),
});
def('bush', {
  name: 'Bush', cat, size: [0.9, 0.7, 0.7], colors: ['#5fae45', '#4f9a3a', '#7cc36b'],
  build: c => G(sph(0.35, c, 0, 0.3, 0), sph(0.28, shade(c, 0.06), 0.3, 0.25, 0.05), sph(0.26, shade(c, -0.05), -0.3, 0.24, -0.02),
    sph(0.04, '#e5735f', 0.1, 0.6, 0.2), sph(0.04, '#e5735f', -0.2, 0.45, 0.25)),
});
def('flowers', {
  name: 'Flower bed', cat, size: [0.8, 0.4, 0.5], colors: ['#e5735f', '#c86bc6', '#f1c24b', WHITE],
  build: c => {
    const g = G(scl(cyl(0.4, 0.4, 0.06, '#6b4a2b', 0, 0.03, 0, 24), 1, 1, 0.65));
    const cols = [c, '#f1c24b', c, '#c86bc6', WHITE, c];
    [[-0.25, 0.05], [-0.1, -0.1], [0.05, 0.08], [0.2, -0.05], [0.28, 0.1], [-0.05, 0.15]].forEach(([x, z], i) => {
      const h = 0.22 + (i % 3) * 0.05;
      g.add(cyl(0.008, 0.008, h, '#3f8f3a', x, h / 2, z, 6), sph(0.045, cols[i], x, h, z), sph(0.018, '#f6d04d', x, h + 0.02, z + 0.03));
    });
    return g;
  },
});
def('bench', {
  name: 'Bench', cat, size: [1.4, 0.85, 0.55], colors: [WOOD, '#7cb77c', '#6c8ebf', WHITE],
  surfaces: [{ y: 0.46, w: 1.3, d: 0.36, z: 0.04 }],
  anchors: [{ type: 'sit', pos: [-0.35, 0.46, -0.02], rotY: 0 }, { type: 'sit', pos: [0.35, 0.46, -0.02], rotY: 0 }],
  build: c => G([-0.12, 0, 0.12].map(z => box(1.4, 0.04, 0.11, c, 0, 0.44, z + 0.04, 0.015)), [0.6, 0.75].map(y => box(1.4, 0.1, 0.04, c, 0, y, -0.22, 0.015)),
    [-1, 1].map(sx => [box(0.06, 0.44, 0.4, '#444', sx * 0.62, 0.22, 0, 0.01), box(0.06, 0.45, 0.05, '#444', sx * 0.62, 0.62, -0.22, 0.01)])),
});
def('swing', {
  name: 'Swing', cat, size: [1.6, 2.05, 0.95], colors: ['#e5735f', '#4f86c6', '#f1c24b'],
  anchors: [{ type: 'sit', pos: [0, 0.53, -0.03], rotY: 0 }],
  build: c => G(rot(cyl(0.04, 0.04, 1.6, '#6c8ebf', 0, 2.0, 0, 12), 0, 0, Math.PI / 2),
    [-1, 1].map(sx => [-1, 1].map(sz => rot(cyl(0.035, 0.035, 2.05, '#6c8ebf', sx * 0.75, 1.0, sz * 0.225, 10), -sz * 0.22, 0, 0))),
    cyl(0.008, 0.008, 1.48, '#ddd', -0.22, 1.26, 0, 6), cyl(0.008, 0.008, 1.48, '#ddd', 0.22, 1.26, 0, 6), box(0.55, 0.05, 0.25, c, 0, 0.5, 0, 0.015)),
});
def('fence', {
  name: 'Fence', cat, size: [1.2, 0.65, 0.08], colors: [WHITE, WOOD, '#7cb77c'],
  build: c => G([-0.5, -0.25, 0, 0.25, 0.5].map(x => [box(0.12, 0.6, 0.03, c, x, 0.3, 0, 0.01), rot(box(0.085, 0.085, 0.03, c, x, 0.6, 0, 0), 0, 0, Math.PI / 4)]),
    box(1.2, 0.06, 0.025, c, 0, 0.2, -0.025, 0.01), box(1.2, 0.06, 0.025, c, 0, 0.45, -0.025, 0.01)),
});
def('mailbox', {
  name: 'Mailbox', cat, size: [0.25, 1.25, 0.36], colors: ['#e5735f', '#4f86c6', '#7cb77c', BLACK],
  build: c => G(box(0.08, 1.0, 0.08, WOOD, 0, 0.5, 0, 0.01), box(0.22, 0.2, 0.35, c, 0, 1.1, 0, 0.08), box(0.02, 0.14, 0.05, '#f1c24b', 0.12, 1.2, -0.08, 0.005)),
});
def('doghouse', {
  name: 'Dog house', cat, size: [0.9, 0.9, 0.9], colors: ['#e5735f', '#4f86c6', WOOD, '#f1c24b'],
  build: c => G(box(0.8, 0.6, 0.9, c, 0, 0.3, 0, 0.02), box(0.3, 0.38, 0.01, BLACK, 0, 0.22, 0.455, 0),
    rot(box(0.6, 0.05, 1.0, '#a9432f', -0.22, 0.72, 0, 0.01), 0, 0, 0.6), rot(box(0.6, 0.05, 1.0, '#a9432f', 0.22, 0.72, 0, 0.01), 0, 0, -0.6)),
});

def('slide', {
  name: 'Slide', cat, size: [0.6, 1.3, 1.8], colors: ['#e5735f', '#4f86c6', '#f1c24b', '#7cb77c'],
  surfaces: [{ y: 1.125, w: 0.5, d: 0.3, z: -0.55 }],
  build: c => {
    const L = Math.hypot(0.95, 1.125), a = Math.atan2(0.95, 1.125);
    return G([-1, 1].map(s => [cyl(0.025, 0.025, 1.15, WHITE, s * 0.25, 0.575, -0.8, 10), cyl(0.025, 0.025, 1.4, WHITE, s * 0.25, 0.7, -0.35, 10)]),
      [0.25, 0.5, 0.75, 1.0].map(y => rot(cyl(0.015, 0.015, 0.5, WHITE, 0, y, -0.8, 8), 0, 0, Math.PI / 2)),
      box(0.55, 0.05, 0.5, '#f1c24b', 0, 1.1, -0.57, 0.01), rot(cyl(0.015, 0.015, 0.5, WHITE, 0, 1.4, -0.35, 8), 0, 0, Math.PI / 2),
      rot(box(0.5, 0.03, L, c, 0, 0.625, 0.19, 0.01), a, 0, 0), [-1, 1].map(s => rot(box(0.04, 0.1, L, shade(c, -0.1), s * 0.25, 0.67, 0.19, 0.01), a, 0, 0)),
      box(0.5, 0.03, 0.22, c, 0, 0.14, 0.85, 0.01), [-1, 1].map(s => cyl(0.02, 0.02, 0.13, WHITE, s * 0.2, 0.065, 0.85, 8)));
  },
});
def('sandbox', {
  name: 'Sandbox', cat, size: [1.4, 0.3, 1.4], colors: ['#e5735f', '#4f86c6', '#7cb77c', '#f1c24b'],
  surfaces: [{ y: 0.14, w: 1.2, d: 1.2 }],
  build: c => G([-1, 1].map(s => [box(1.4, 0.2, 0.08, c, 0, 0.1, s * 0.66, 0.02), box(0.08, 0.2, 1.3, c, s * 0.66, 0.1, 0, 0.02)]),
    box(1.26, 0.12, 1.26, '#f0d9a0', 0, 0.08, 0, 0.02), cyl(0.07, 0.055, 0.12, '#e5735f', 0.3, 0.2, 0.2, 12), torus(0.06, 0.005, BLACK, 0.3, 0.26, 0.2, Math.PI),
    box(0.06, 0.01, 0.09, '#4f86c6', -0.2, 0.145, -0.15, 0.003), box(0.015, 0.01, 0.14, '#4f86c6', -0.2, 0.145, -0.03, 0.003),
    cyl(0.09, 0.1, 0.1, '#e4c98a', -0.25, 0.19, 0.25, 10), cone(0.05, 0.07, '#e4c98a', -0.25, 0.275, 0.25, 10), cone(0.02, 0.04, '#e5735f', -0.25, 0.33, 0.25, 3)),
});
def('trampoline', {
  name: 'Trampoline', cat, size: [1.6, 0.5, 1.6], colors: ['#4f86c6', '#7cb77c', '#e5735f', '#c86bc6'],
  surfaces: [{ y: 0.46, w: 1.3, d: 1.3 }],
  build: c => G(cyl(0.72, 0.72, 0.02, '#2b2b2b', 0, 0.45, 0, 32), rot(torus(0.76, 0.05, c, 0, 0.45, 0), Math.PI / 2, 0, 0),
    Array.from({ length: 6 }, (_, i) => cyl(0.02, 0.02, 0.44, METAL, Math.cos(i * 1.047) * 0.76, 0.22, Math.sin(i * 1.047) * 0.76, 8))),
});
def('bike', {
  name: "Kid's bike", cat, size: [0.45, 0.7, 0.9], colors: ['#e5735f', '#4f86c6', '#c86bc6', '#7cb77c'],
  build: c => {
    const R = [0, 0.2, -0.3], F = [0, 0.2, 0.3], S = [0, 0.48, -0.12], H = [0, 0.55, 0.2], C = [0, 0.2, -0.02];
    return G([R, F].map(([, y, z]) => [rot(torus(0.17, 0.03, BLACK, 0, y, z), 0, Math.PI / 2, 0), rot(cyl(0.02, 0.02, 0.06, METAL, 0, y, z, 8), 0, 0, Math.PI / 2)]),
      rod(R, C, 0.018, c), rod(C, S, 0.02, c), rod(S, H, 0.02, c), rod(C, H, 0.022, c), rod(R, S, 0.015, c), rod(H, F, 0.018, METAL),
      rod(H, [0, 0.65, 0.17], 0.015, METAL), rod([-0.2, 0.65, 0.17], [0.2, 0.65, 0.17], 0.014, METAL),
      [-1, 1].map(s => rot(cyl(0.02, 0.02, 0.06, BLACK, s * 0.2, 0.65, 0.17, 8), 0, 0, Math.PI / 2)),
      box(0.1, 0.03, 0.18, BLACK, 0, 0.5, -0.14, 0.02), rot(cyl(0.04, 0.04, 0.02, METAL, 0, 0.2, -0.02, 12), 0, 0, Math.PI / 2),
      [-1, 1].map(s => box(0.06, 0.015, 0.03, BLACK, s * 0.06, s > 0 ? 0.13 : 0.27, -0.02, 0.003)));
  },
});
// An open-top family car with four seats, so people can be sat in it; it faces +z like a seated figure.
def('car', {
  name: 'Car', cat, size: [1.6, 1.2, 2.7], colors: ['#e5735f', '#4f86c6', '#f1c24b', '#7cb77c', '#c86bc6', WHITE],
  anchors: [[-0.35, 0.12], [0.35, 0.12], [-0.3, -0.6], [0.3, -0.6]].map(([x, z]) => ({ type: 'sit', pos: [x, 0.55, z], rotY: 0 })),
  build: c => {
    const seat = '#5a4a3a';
    return G(box(1.4, 0.2, 2.5, '#333333', 0, 0.25, 0, 0.04),
      [-1, 1].map(s => box(0.1, 0.5, 2.6, c, s * 0.7, 0.55, 0, 0.05)),
      box(1.5, 0.5, 0.6, c, 0, 0.55, 1.0, 0.1), box(1.5, 0.5, 0.45, c, 0, 0.55, -1.075, 0.1),
      // Dashboard, steering wheel and a windscreen leaning back.
      box(1.3, 0.14, 0.12, '#444444', 0, 0.78, 0.64, 0.03), rod([-0.35, 0.78, 0.62], [-0.35, 0.9, 0.52], 0.02, BLACK),
      rot(torus(0.12, 0.018, BLACK, -0.35, 0.92, 0.5), -0.5, 0, 0),
      rot(box(1.3, 0.34, 0.02, GLASS('#cfeeff'), 0, 0.97, 0.74, 0), -0.35, 0, 0),
      rot(box(1.36, 0.03, 0.04, c, 0, 1.13, 0.8, 0.01), -0.35, 0, 0),
      // Two front seats and a back bench.
      [-0.35, 0.35].map(x => [box(0.5, 0.12, 0.42, seat, x, 0.49, 0.12, 0.04), box(0.5, 0.5, 0.1, seat, x, 0.78, -0.13, 0.04)]),
      box(1.2, 0.12, 0.42, seat, 0, 0.49, -0.6, 0.04), box(1.2, 0.5, 0.1, seat, 0, 0.78, -0.85, 0.04),
      // Wheels, lights, bumpers and grille.
      [-0.72, 0.72].flatMap(x => [-0.85, 0.85].flatMap(z => [rot(cyl(0.22, 0.22, 0.16, BLACK, x, 0.22, z, 20), 0, 0, Math.PI / 2),
        rot(cyl(0.1, 0.1, 0.17, METAL, x, 0.22, z, 14), 0, 0, Math.PI / 2)])),
      [-0.5, 0.5].map(x => [scl(sph(0.08, glow('#fff3c0'), x, 0.62, 1.3), 1, 1, 0.4), box(0.16, 0.08, 0.03, glow('#e02b2b'), x, 0.62, -1.3, 0.01)]),
      box(1.55, 0.1, 0.1, METAL, 0, 0.3, 1.33, 0.04), box(1.55, 0.1, 0.1, METAL, 0, 0.3, -1.33, 0.04),
      box(0.5, 0.15, 0.02, '#444444', 0, 0.5, 1.31, 0.01));
  },
});

// ---------------------------------------------------------------- instances
const SURF_MAT = new THREE.MeshBasicMaterial();

// Build a placeable item from a saved record { uid, type, pos, rotY, color, pose, anchor, opts }.
export function createItem(rec) {
  const d = ITEMS[rec.type];
  if (!d) return null;
  const root = new THREE.Group();
  root.rotation.order = 'YXZ'; // keeps yaw intact through attach()
  const color = rec.color ?? d.colors[0];
  let ctl = null;
  if (d.figure) {
    const f = buildFigure(d.figure, { ...(rec.opts || {}), outfit: color });
    root.add(f.group);
    ctl = f.ctl;
  } else {
    root.add(d.build(color));
  }
  // Invisible planes that other items can be dropped onto.
  for (const s of d.surfaces) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.d), SURF_MAT);
    m.rotation.x = -Math.PI / 2;
    m.position.set(s.x || 0, s.y, s.z || 0);
    m.visible = false;
    m.userData.surface = s;
    root.add(m);
  }
  root.userData = {
    uid: rec.uid || uid(), type: d.id, def: d, color, ctl,
    pose: rec.pose || 'stand', anchor: rec.anchor ?? null,
    opts: rec.opts ? { ...rec.opts } : undefined,
  };
  ctl?.setPose(root.userData.pose, root.userData.anchor != null);
  if (Array.isArray(rec.pos)) root.position.fromArray(rec.pos);
  root.rotation.y = rec.rotY || 0;
  return root;
}

const r3 = v => Math.round(v * 1000) / 1000;
// The saveable record of an item (position/rotation are relative to its parent item, if any).
export function recOf(o, parent) {
  const u = o.userData;
  return {
    uid: u.uid, type: u.type, parent: parent ?? null,
    pos: o.position.toArray().map(r3), rotY: r3(o.rotation.y),
    color: u.color ?? undefined,
    pose: u.ctl ? u.pose : undefined,
    anchor: u.anchor ?? undefined,
    opts: u.opts && Object.keys(u.opts).length ? u.opts : undefined,
  };
}
