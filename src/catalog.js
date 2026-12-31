// Everything you can place in the house. Each item is built from primitives with its origin at
// floor level (or at its back-centre for wall-mounted items) and faces +z.
//   size:     [w, h, d] footprint used for keeping items inside rooms
//   surfaces: tops other items can be stacked on, in the item's local space
//   anchors:  spots where figurines snap to sit or lie
import * as THREE from 'three';
import { box, cyl, sph, cap, cone, torus, G, rot, scl, mat, shade, noShadow } from './prims.js';
import { buildFigure, PRESETS, OUTFITS } from './figures.js';

export const CATEGORIES = ['Furniture', 'Kitchen', 'Bathroom', 'Decor & toys', 'People', 'Pets', 'Garden'];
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

// ---------------------------------------------------------------- Decor & toys
cat = 'Decor & toys';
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
