// Tiny helpers for building toy-like models out of primitive shapes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const matCache = new Map();
export function mat(color, opts = {}) {
  if (color instanceof THREE.Material) return color;
  const key = color + JSON.stringify(opts);
  let m = matCache.get(key);
  if (!m) matCache.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...opts })));
  return m;
}

// Lighten (l > 0) or darken (l < 0) a colour.
export function shade(c, l) {
  const col = new THREE.Color(c);
  col.offsetHSL(0, 0, l);
  return '#' + col.getHexString();
}

const geoCache = new Map();
const cached = (key, make) => {
  let g = geoCache.get(key);
  if (!g) geoCache.set(key, (g = make()));
  return g;
};

function mesh(geo, c, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(c));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// All positions are the shape's centre.
export function box(w, h, d, c, x, y, z, r = 0.02) {
  const rr = Math.min(r, Math.min(w, h, d) / 2 - 0.001);
  const geo = rr > 0.003
    ? cached(`rb${w},${h},${d},${rr}`, () => new RoundedBoxGeometry(w, h, d, 2, rr))
    : cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  return mesh(geo, c, x, y, z);
}
export const cyl = (rt, rb, h, c, x, y, z, seg = 24) =>
  mesh(cached(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), c, x, y, z);
export const sph = (r, c, x, y, z) =>
  mesh(cached(`s${r}`, () => new THREE.SphereGeometry(r, 24, 16)), c, x, y, z);
export const cap = (r, len, c, x, y, z) =>
  mesh(cached(`p${r},${len}`, () => new THREE.CapsuleGeometry(r, len, 6, 14)), c, x, y, z);
export const cone = (r, h, c, x, y, z, seg = 24) =>
  mesh(cached(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)), c, x, y, z);
export const torus = (r, t, c, x, y, z, arc = Math.PI * 2) =>
  mesh(cached(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 10, 28, arc)), c, x, y, z);
export const hemi = (r, theta, c, x, y, z) =>
  mesh(cached(`h${r},${theta}`, () => new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, theta)), c, x, y, z);

export function G(...children) {
  const g = new THREE.Group();
  for (const c of children.flat(2)) if (c) g.add(c);
  return g;
}
export const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
export const scl = (o, x, y = x, z = x) => { o.scale.set(x, y, z); return o; };
export const noShadow = o => { o.castShadow = false; return o; };
