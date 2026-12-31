// Peg-doll figurines. Poses only rotate pivot groups, so no skeleton or animation files are needed.
import * as THREE from 'three';
import { box, cap, sph, cyl, cone, torus, hemi, rot, scl } from './prims.js';

export const PRESETS = {
  man:     { name: 'Dad', scale: 1, hair: 'short', hairColor: '#4a3020', skin: '#f1c7a5', outfit: '#4f86c6', legs: '#33415c' },
  woman:   { name: 'Mum', scale: 0.95, hair: 'long', hairColor: '#8a4b2a', skin: '#eebd94', outfit: '#e5735f', legs: '#5a4a6a', dress: true },
  boy:     { name: 'Boy', scale: 0.68, hair: 'short', hairColor: '#d9a441', skin: '#f6d3b8', outfit: '#6cb36b', legs: '#33415c' },
  girl:    { name: 'Girl', scale: 0.64, hair: 'pigtails', hairColor: '#2b1d14', skin: '#a86f45', outfit: '#c86bc6', legs: '#f7f5f0', dress: true },
  baby:    { name: 'Baby', scale: 0.42, hair: 'tuft', hairColor: '#8a4b2a', skin: '#f6d3b8', outfit: '#f1c24b', onesie: true, bigHead: true },
  grandpa: { name: 'Grandpa', scale: 0.97, hair: 'bald', hairColor: '#dddddd', skin: '#eebd94', outfit: '#9b7b5a', legs: '#555555', glasses: true, mustache: true },
  grandma: { name: 'Grandma', scale: 0.92, hair: 'bun', hairColor: '#dddddd', skin: '#f1c7a5', outfit: '#8fa6d8', legs: '#8fa6d8', dress: true, glasses: true },
};

export const SKINS = ['#f6d3b8', '#f1c7a5', '#eebd94', '#d39a6a', '#a86f45', '#7a4a2c', '#5a3520'];
export const HAIRS = ['#2b1d14', '#4a3020', '#8a4b2a', '#d9a441', '#e8d9a0', '#dddddd', '#c0392b', '#6c8ebf'];
export const OUTFITS = ['#e5735f', '#4f86c6', '#6cb36b', '#f1c24b', '#c86bc6', '#3fb3a8', '#ee9a4d', '#9b7b5a', '#8fa6d8', '#555555', '#f7f5f0'];

const SHOES = '#3a2a20';

// opts: { outfit, skin, hairColor } override the preset.
export function buildFigure(presetId, opts = {}) {
  const p = { ...PRESETS[presetId] };
  for (const [k, v] of Object.entries(opts)) if (v) p[k] = v;
  const s = p.scale;
  const legC = p.onesie ? p.outfit : p.legs;

  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.setScalar(s);
  group.add(inner);

  // Legs: hip pivot → thigh, knee pivot → shin + shoe. Feet touch y = 0 when standing.
  const legs = [-1, 1].map(side => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.09, 0.8, 0);
    hip.add(cap(0.07, 0.26, legC, 0, -0.2, 0));
    const knee = new THREE.Group();
    knee.position.y = -0.4;
    knee.add(cap(0.065, 0.26, legC, 0, -0.18, 0), box(0.13, 0.08, 0.2, SHOES, 0, -0.36, 0.03, 0.03));
    hip.add(knee);
    inner.add(hip);
    return { hip, knee };
  });

  const upper = new THREE.Group();
  upper.position.y = 0.8;
  inner.add(upper);
  upper.add(cap(0.17, 0.32, p.outfit, 0, 0.3, 0));

  const head = new THREE.Group();
  head.position.y = p.bigHead ? 0.86 : 0.82;
  if (p.bigHead) head.scale.setScalar(1.3);
  upper.add(head);
  head.add(
    sph(0.19, p.skin, 0, 0, 0),
    sph(0.025, '#2b2b2b', -0.065, 0.02, 0.172), sph(0.025, '#2b2b2b', 0.065, 0.02, 0.172),
    rot(torus(0.05, 0.012, '#b5524a', 0, -0.05, 0.175, Math.PI), 0, 0, Math.PI),
    scl(sph(0.035, '#f19a9a', -0.11, -0.035, 0.145), 1, 0.6, 0.4),
    scl(sph(0.035, '#f19a9a', 0.11, -0.035, 0.145), 1, 0.6, 0.4),
  );

  const H = p.hairColor;
  const top = () => rot(hemi(0.205, Math.PI * 0.5, H, 0, 0, 0), -0.35, 0, 0);
  switch (p.hair) {
    case 'short': head.add(top()); break;
    case 'long': head.add(rot(hemi(0.21, Math.PI * 0.55, H, 0, 0, 0), -0.3, 0, 0), box(0.38, 0.4, 0.14, H, 0, -0.15, -0.11, 0.06)); break;
    case 'pigtails': head.add(top(), sph(0.075, H, -0.2, -0.02, -0.04), sph(0.075, H, 0.2, -0.02, -0.04)); break;
    case 'bun': head.add(top(), sph(0.09, H, 0, 0.16, -0.13)); break;
    case 'bald': head.add(rot(hemi(0.2, Math.PI * 0.3, H, 0, 0, 0), -1.7, 0, 0), scl(sph(0.06, H, -0.17, 0, -0.04), 0.7, 1, 1), scl(sph(0.06, H, 0.17, 0, -0.04), 0.7, 1, 1)); break;
    case 'tuft': head.add(rot(cone(0.04, 0.09, H, 0, 0.21, 0), 0, 0, 0.3)); break;
  }
  if (p.glasses) head.add(torus(0.048, 0.01, '#333', -0.065, 0.02, 0.185), torus(0.048, 0.01, '#333', 0.065, 0.02, 0.185), box(0.04, 0.012, 0.012, '#333', 0, 0.025, 0.19, 0));
  if (p.mustache) head.add(box(0.13, 0.035, 0.03, H, 0, -0.035, 0.18, 0.012));

  // arms[0] is the figure's right arm (−x, since figures face +z).
  const arms = [-1, 1].map(side => {
    const sh = new THREE.Group();
    sh.position.set(side * 0.21, 0.56, 0);
    sh.add(cap(0.055, 0.36, p.outfit, 0, -0.23, 0), sph(0.065, p.skin, 0, -0.5, 0));
    upper.add(sh);
    return sh;
  });

  let dress = null;
  if (p.dress) inner.add((dress = cyl(0.175, 0.3, 0.45, p.outfit, 0, 0.775, 0)));

  const ctl = {
    pose: 'stand',
    seated: false,
    phase: Math.random() * 6,
    // seated: sitting on furniture (knees bent) rather than on the floor (legs straight out).
    setPose(pose, seated = false) {
      this.pose = pose;
      this.seated = seated;
      inner.position.set(0, 0, 0);
      inner.rotation.set(0, 0, 0);
      upper.scale.set(1, 1, 1);
      for (const l of legs) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); }
      for (const a of arms) a.rotation.set(0, 0, 0);
      if (dress) { dress.scale.set(1, 1, 1); dress.position.y = 0.775; }

      if (pose === 'sit') {
        // The root sits on the seat surface; hips rest just above it.
        for (const l of legs) { l.hip.rotation.x = -Math.PI / 2; l.knee.rotation.x = seated ? Math.PI / 2 : 0; }
        inner.position.y = -0.73 * s;
        for (const a of arms) a.rotation.x = -0.45;
        if (dress) { dress.scale.y = 0.4; dress.position.y = 0.87; }
      } else if (pose === 'lie') {
        // On the back, head towards −z, centred on the root.
        inner.rotation.x = -Math.PI / 2;
        inner.position.set(0, 0.17 * s, 0.9 * s);
        arms[0].rotation.z = -0.15;
        arms[1].rotation.z = 0.15;
      } else if (pose === 'wave') {
        arms[0].rotation.z = -2.5;
      }
    },
    tick(t) {
      if (this.pose === 'wave') arms[0].rotation.z = -2.5 + 0.35 * Math.sin(t * 7 + this.phase);
      else if (this.pose === 'stand') upper.scale.y = 1 + 0.012 * Math.sin(t * 2.2 + this.phase);
    },
  };

  return { group, ctl };
}
