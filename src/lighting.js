// Sun, moon and sky, day–night switch, seasons, and a pendant lamp in every room.
import * as THREE from 'three';
import { ROOMS } from './house.js';
import { cyl } from './prims.js';
import { createWeather } from './weather.js';

const DAY = {
  bg: '#bfe3ff', hemiSky: '#dff1ff', hemiGround: '#b59a72', hemi: 1.3, amb: 0.35,
  sun: 2.4, sunColor: '#fff1dc', sunPos: [7, 17, 12], lamp: 2.5,
};
const NIGHT = {
  bg: '#121a40', hemiSky: '#4a5aa0', hemiGround: '#2a2a3a', hemi: 0.18, amb: 0.06,
  sun: 0.35, sunColor: '#9fb4ff', sunPos: [-8, 17, 10], lamp: 6,
};
// Each season tweaks the daytime sky and sets the lawn colour and weather.
export const SEASONS = {
  spring: { name: '🌷 Spring', lawn: '#7fd055', day: { bg: '#a8dcff', hemiSky: '#e6f5ff', sun: 2.9, sunColor: '#fff4d6' }, sunDisc: true },
  summer: { name: '🌻 Summer', lawn: '#7fd055', day: { bg: '#a8dcff', hemiSky: '#e6f5ff', sun: 2.9, sunColor: '#fff4d6' }, sunDisc: true },
  autumn: { name: '🍂 Autumn', lawn: '#d9b84a', day: { bg: '#b8c2cc', hemiSky: '#d8dde2', hemiGround: '#a88a55', sun: 1.3, sunColor: '#ffe6c8', hemi: 1.45 } },
  winter: { name: '❄️ Winter', lawn: '#f2f6fa', day: { bg: '#dbe6ef', hemiSky: '#f2f7fc', hemiGround: '#e4eaf0', sun: 1.8, sunColor: '#eef3ff' }, roofSnow: true },
};
const SEASON_IDS = Object.keys(SEASONS);

export function createLighting({ scene, house, itemRoot }) {
  const hemi = new THREE.HemisphereLight();
  const amb = new THREE.AmbientLight('#ffffff');
  const sun = new THREE.DirectionalLight();
  sun.target.position.set(0, 4, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 55 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, amb, sun, sun.target);

  // Stars on the upper sky dome, only shown at night.
  const pts = [];
  for (let i = 0; i < 600; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.42, r = 90;
    pts.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.5, fog: false }));
  scene.add(stars);

  // A bright sun disc with a glow, up in the sky in front of the house on summer days.
  const sunDisc = new THREE.Group();
  sunDisc.add(new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: '#fffbe0', fog: false, toneMapped: false })));
  for (const [r, o] of [[7, 0.35], [11, 0.15]]) {
    const halo = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: o, fog: false, depthWrite: false, toneMapped: false }));
    halo.position.z = -0.1 * r;
    sunDisc.add(halo);
  }
  sunDisc.position.set(34, 34, -95);
  sunDisc.lookAt(0, 6, 23);
  scene.add(sunDisc);

  // A pale moon with a few craters and a soft glow, up in the night sky.
  const moon = new THREE.Group();
  const moonMat = c => new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false });
  moon.add(new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), moonMat('#f3f0dc')));
  for (const [x, y, r] of [[-1, 0.9, 0.7], [1.1, -0.4, 0.55], [-0.3, -1.3, 0.45], [0.6, 1.5, 0.3]]) {
    const c = new THREE.Mesh(new THREE.CircleGeometry(r, 20), moonMat('#dcd6bd'));
    c.position.set(x, y, 0.02);
    moon.add(c);
  }
  for (const [r, o] of [[4.5, 0.08], [6.5, 0.04]]) {
    const glow = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#cfd8ff', transparent: true, opacity: o, fog: false, depthWrite: false }));
    glow.position.z = -0.1 * r;
    moon.add(glow);
  }
  moon.position.set(-32, 30, -95);
  moon.lookAt(0, 6, 23);
  scene.add(moon);

  const weather = createWeather({ scene, itemRoot });

  const lampGroup = new THREE.Group();
  scene.add(lampGroup);
  const lamps = {}, fixtures = {}, listeners = [];
  for (const r of ROOMS) {
    const [x, z, top = r.y + r.h] = r.lamp;
    const g = new THREE.Group();
    g.position.set(x, top, z);
    const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff8e0', emissive: '#ffcf6b', emissiveIntensity: 0 });
    const shadeMat = new THREE.MeshStandardMaterial({ color: '#f6e3a8', emissive: '#ffcf6b', emissiveIntensity: 0, side: THREE.DoubleSide, roughness: 0.6 });
    const shadeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.26, 0.24, 24, 1, true), shadeMat);
    shadeMesh.position.y = -0.45;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), bulbMat);
    bulb.position.y = -0.5;
    const light = new THREE.PointLight('#ffd9a0', 0, 9, 1.5);
    light.position.y = -0.6;
    g.add(cyl(0.012, 0.012, 0.35, '#444', 0, -0.175, 0), cyl(0.1, 0.1, 0.02, '#f6e3a8', 0, -0.34, 0), shadeMesh, bulb, light);
    g.traverse(o => { o.userData.lampRoom = r.id; o.castShadow = false; });
    lampGroup.add(g);
    lamps[r.id] = false;
    fixtures[r.id] = { light, bulbMat, shadeMat };
  }

  function apply() {
    const S = SEASONS[api.season];
    const m = api.night ? NIGHT : { ...DAY, ...S.day };
    scene.background.set(m.bg);
    scene.fog.color.set(m.bg);
    hemi.color.set(m.hemiSky);
    hemi.groundColor.set(m.hemiGround);
    hemi.intensity = m.hemi;
    amb.intensity = m.amb;
    sun.intensity = m.sun;
    sun.color.set(m.sunColor);
    sun.position.set(...m.sunPos);
    stars.visible = api.night;
    sunDisc.visible = !api.night && !!S.sunDisc;
    moon.visible = api.night;
    house.lawn.material.color.set(S.lawn);
    house.roofSnow.visible = !!S.roofSnow;
    weather.update(api.season, api.night);
    for (const [id, f] of Object.entries(fixtures)) {
      const on = lamps[id];
      f.light.intensity = on ? m.lamp : 0;
      f.bulbMat.emissiveIntensity = on ? 3 : 0;
      f.shadeMat.emissiveIntensity = on ? 0.6 : 0;
    }
    for (const fn of listeners) fn();
  }

  const api = {
    night: false,
    season: 'summer',
    lamps,
    lampGroup,
    onChange: fn => listeners.push(fn),
    setNight(n) { api.night = !!n; apply(); },
    setSeason(id) { api.season = SEASONS[id] ? id : 'summer'; apply(); },
    nextSeason() {
      api.setSeason(SEASON_IDS[(SEASON_IDS.indexOf(api.season) + 1) % SEASON_IDS.length]);
      if (api.season === 'spring') weather.rainbow();
    },
    tick: t => weather.tick(t),
    toggleLamp(id) { lamps[id] = !lamps[id]; apply(); },
    setLamps(o) { for (const k in lamps) lamps[k] = !!o?.[k]; apply(); },
  };
  apply();
  return api;
}
