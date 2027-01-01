import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildHouse, ROOM_BY_ID, Z1 } from './house.js';
import { createLighting } from './lighting.js';
import { createDecor } from './decor.js';
import { createSound } from './sound.js';
import { createState } from './state.js';
import { createInteraction } from './interaction.js';
import { createUI } from './ui.js';
import './style.css';

const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
view.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#bfe3ff');
scene.fog = new THREE.Fog('#bfe3ff', 40, 90);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
const HOME = { pos: new THREE.Vector3(0, 6.4, 23), target: new THREE.Vector3(0, 5.8, 0) };
camera.position.copy(HOME.pos);

// The camera stays in front of the open side of the house.
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.minDistance = 3;
controls.maxDistance = 36;
controls.minPolarAngle = 0.3;
controls.maxPolarAngle = 1.62;
controls.minAzimuthAngle = -1.2;
controls.maxAzimuthAngle = 1.2;
controls.screenSpacePanning = true;
const TARGET_MIN = new THREE.Vector3(-7, -0.5, -3), TARGET_MAX = new THREE.Vector3(7, 12, 6);

const house = buildHouse();
scene.add(house.group);
const itemRoot = new THREE.Group();
scene.add(itemRoot);

const world = { scene, camera, renderer, controls, house, itemRoot, focusRoom: 'house', sound: createSound() };
world.lighting = createLighting(world);
world.decor = createDecor(world);
world.state = createState(world);
world.interaction = createInteraction(world);

// Smoothly frame one room (or the whole house / garden).
let tween = null;
world.focus = id => {
  world.focusRoom = id;
  const r = ROOM_BY_ID[id];
  let target, pos;
  if (r) {
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const w = r.x1 - r.x0 + 1.2, h = r.h + 0.8;
    const d = Math.max(h / 2 / tanH, w / 2 / (tanH * camera.aspect));
    const cx = (r.x0 + r.x1) / 2, cy = r.y + r.h * 0.45;
    target = new THREE.Vector3(cx, cy, 0);
    // Look level into the attic rooms so the roof eave doesn't block the view.
    pos = new THREE.Vector3(cx, cy + (r.y >= 9 ? 0 : 1.2), Z1 + d);
  } else if (id === 'garden') {
    target = new THREE.Vector3(0, 1.5, 2);
    pos = new THREE.Vector3(0, 6, 22);
  } else {
    target = HOME.target.clone();
    pos = HOME.pos.clone();
  }
  tween = { t0: performance.now(), fromP: camera.position.clone(), fromT: controls.target.clone(), toP: pos, toT: target };
};
controls.addEventListener('start', () => { tween = null; });

createUI(world);
world.state.init();
world.lighting.onChange(() => world.state.persist());
world.decor.onChange(() => world.state.persist());
world.lighting.onChange(() => world.sound.setScene(world.lighting.season, world.lighting.night));
world.sound.setScene(world.lighting.season, world.lighting.night);

function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(view);
resize();

renderer.setAnimationLoop(ms => {
  if (tween) {
    const k = Math.min(1, (performance.now() - tween.t0) / 700);
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    camera.position.lerpVectors(tween.fromP, tween.toP, e);
    controls.target.lerpVectors(tween.fromT, tween.toT, e);
    if (k >= 1) tween = null;
  }
  controls.update();
  controls.target.clamp(TARGET_MIN, TARGET_MAX);
  world.interaction.tick(ms / 1000);
  world.lighting.tick(ms / 1000);
  renderer.render(scene, camera);
});
