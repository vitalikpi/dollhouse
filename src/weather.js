// Weather and seasonal touches around the house: rain and puddles, snow and drifts, bees and blossom,
// falling leaves and petals, fireflies on summer nights and a rainbow at the start of spring.
import * as THREE from 'three';
import { WINDOWS } from './house.js';
import { box, cyl, sph, rot, scl, G, mat } from './prims.js';

const SNOW_WHITE = '#f4f8fb', GROUND = -0.4;
const rand = (a, b) => a + Math.random() * (b - a);

// Falling things stay in a ring around the house, out of its footprint so nothing falls indoors.
const AREA = { x: 20, y0: GROUND, y1: 22, z0: -12, z1: 16 };
const indoors = (x, z, m = 0) => Math.abs(x) < 6.2 + m && z > -4 - m && z < 3.9 + m;
function spot() {
  let x, z;
  do { x = rand(-AREA.x, AREA.x); z = rand(AREA.z0, AREA.z1); } while (indoors(x, z));
  return [x, z];
}
// A point on the lawn, at least `m` clear of the house.
function lawnSpot(m = 0, r = 14) {
  let x, z;
  do { x = rand(-r, r); z = rand(-r, r); } while (indoors(x, z, m) || x * x + z * z > r * r);
  return [x, z];
}

// A soft round dot for snowflakes and fireflies rather than the default square point.
function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const ctx = c.getContext('2d'), grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

// A chubby bumblebee facing +z, with wing pivots to flap.
function makeBee() {
  const wingMat = mat('#eaf6ff', { transparent: true, opacity: 0.65 });
  const wings = [-1, 1].map(s => {
    const w = scl(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), wingMat), 1, 0.15, 0.6);
    w.position.set(s * 0.06, 0, -0.01);
    const pivot = G(w);
    pivot.position.set(s * 0.02, 0.06, 0);
    return pivot;
  });
  const bee = G(scl(sph(0.075, '#f6c33a', 0, 0, 0), 0.9, 0.9, 1.3),
    [-0.03, 0.03].map(z => scl(rot(cyl(0.072, 0.072, 0.025, '#2b2420', 0, 0, z, 16), Math.PI / 2, 0, 0), 0.92, 1, 0.92)),
    sph(0.05, '#2b2420', 0, 0.005, 0.1), sph(0.012, '#2b2420', 0, 0, -0.105), wings);
  bee.traverse(o => { o.castShadow = false; });
  bee.userData.wings = wings;
  return scl(bee, 1.5);
}

// Crown spheres of the garden 'tree' item as [x, y, z, r], for blossom and falling leaves.
const CROWN = [[0, 1.75, 0, 0.75], [0.45, 2.15, 0.2, 0.55], [-0.42, 2.25, -0.12, 0.5], [0.05, 2.55, 0, 0.45]];
function makeBlossom() {
  const g = new THREE.Group(), cols = ['#f7b6c8', '#fbd3df', '#ffffff', '#f49ab4'];
  for (let i = 0; i < 90 && g.children.length < 55; i++) {
    const [cx, cy, cz, r] = CROWN[i % CROWN.length];
    const d = new THREE.Vector3(rand(-1, 1), rand(-0.3, 1), rand(-1, 1)).normalize();
    const p = d.multiplyScalar(r).add(new THREE.Vector3(cx, cy, cz));
    // Only on the visible outside of the crown.
    if (CROWN.some(([x, y, z, r2]) => r2 !== r && p.distanceTo(new THREE.Vector3(x, y, z)) < r2 * 0.98)) continue;
    const s = sph(0.055, cols[i % cols.length], p.x, p.y, p.z);
    s.castShadow = false;
    g.add(s);
  }
  return g;
}

export function createWeather({ scene, itemRoot }) {
  const DOT = dotTexture();
  const mode = { season: null, night: false };
  // How far the season has built up (snow drifts, puddles), growing from 0 to 1.
  let depth = 0, now = 0, last = 0, rainbowAt = -Infinity, scanAt = 0, trees = [];

  // ---------- rain ----------
  const RAIN = 1400, LEN = 0.7;
  const rain = { x: new Float32Array(RAIN), y: new Float32Array(RAIN), z: new Float32Array(RAIN), v: new Float32Array(RAIN) };
  const rainPos = new Float32Array(RAIN * 6);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMesh = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#7b8fa3', transparent: true, opacity: 0.75 }));
  for (let i = 0; i < RAIN; i++) {
    [rain.x[i], rain.z[i]] = spot();
    rain.y[i] = rand(AREA.y0, AREA.y1);
    rain.v[i] = rand(13, 17);
  }

  // ---------- snow ----------
  const SNOW = 2500;
  const snow = { x: new Float32Array(SNOW), y: new Float32Array(SNOW), z: new Float32Array(SNOW), v: new Float32Array(SNOW), ph: new Float32Array(SNOW) };
  const snowPos = new Float32Array(SNOW * 3);
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMesh = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.26, map: DOT, transparent: true, depthWrite: false }));
  for (let i = 0; i < SNOW; i++) {
    [snow.x[i], snow.z[i]] = spot();
    snow.y[i] = rand(AREA.y0, AREA.y1);
    snow.v[i] = rand(0.8, 1.5);
    snow.ph[i] = rand(0, Math.PI * 2);
  }
  for (const m of [rainMesh, snowMesh]) { m.frustumCulled = false; scene.add(m); }

  // ---------- snow drifts: against the plinth, around the garden and in the window frames ----------
  const drifts = new THREE.Group();
  const mound = (x, z, sx, sz, h) => {
    const m = scl(sph(1, SNOW_WHITE, x, GROUND, z), sx, 0.01, sz);
    m.castShadow = false;
    m.userData.h = h;
    drifts.add(m);
  };
  for (const z of [-3, -1.2, 0.6, 2.4]) for (const s of [-1, 1]) mound(s * rand(5.55, 5.7), z + rand(-0.3, 0.3), rand(0.45, 0.6), rand(0.7, 1.0), rand(0.25, 0.4));
  for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) mound(x + rand(-0.3, 0.3), -3.65, rand(0.8, 1.1), rand(0.4, 0.55), rand(0.25, 0.4));
  for (const s of [-1, 1]) mound(s * 5.2, 3.6, 0.7, 0.45, 0.3);
  for (let i = 0; i < 12; i++) { const [x, z] = lawnSpot(1.2, 13); mound(x, z, rand(0.5, 1.1), rand(0.5, 1.1), rand(0.15, 0.35)); }
  // The window snow sits in the house's shade, so it glows a little to stand out against the pale sky.
  const sillMat = new THREE.MeshStandardMaterial({ color: SNOW_WHITE, emissive: '#b8c6d4', roughness: 1 });
  for (const [x0, y0, x1] of WINDOWS) {
    const m = box(x1 - x0 - 0.14, 0.18, 0.1, sillMat, (x0 + x1) / 2, y0 + 0.07, -3.08, 0.05);
    m.castShadow = false;
    m.userData.base = y0 + 0.07;
    drifts.add(m);
  }
  scene.add(drifts);

  // ---------- puddles with rain ripples ----------
  const puddles = new THREE.Group();
  const puddleMat = new THREE.MeshStandardMaterial({
    color: '#6f8494', roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const circle = new THREE.CircleGeometry(1, 32);
  for (const [x, z, rx, rz] of [[-9.8, 2.2, 0.9, 0.55], [10.4, 1.4, 1.0, 0.6], [-11.5, -3.5, 0.8, 0.5], [11.8, -4.5, 0.9, 0.5],
    [-3.5, 6.5, 0.9, 0.55], [3.2, 8.6, 1.1, 0.6], [-7.4, 5.6, 0.8, 0.5], [6.0, 7.8, 0.7, 0.45]]) {
    const p = new THREE.Mesh(circle, puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, GROUND + 0.004, z);
    p.receiveShadow = true;
    p.userData.r = [rx, rz];
    puddles.add(p);
  }
  const ripples = [];
  const ringGeo = new THREE.RingGeometry(0.8, 1, 24);
  for (let i = 0; i < 28; i++) {
    const r = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#e8f0f6', transparent: true, depthWrite: false }));
    r.rotation.x = -Math.PI / 2;
    r.userData.t0 = -rand(0, 1);
    ripples.push(r);
    puddles.add(r);
  }
  scene.add(puddles);

  // ---------- bumblebees loop around spots in the garden ----------
  const bees = new THREE.Group();
  scene.add(bees);
  for (let i = 0; i < 14; i++) {
    const R = rand(0.5, 1.7), [x, z] = lawnSpot(R, 13);
    const b = makeBee();
    Object.assign(b.userData, { x, z, R, h: rand(0.4, 2.6), w: (Math.random() < 0.5 ? -1 : 1) * rand(0.9, 1.7), ph: rand(0, 6.3) });
    bees.add(b);
  }
  const beeAt = (u, t, out) => {
    const a = u.w * t + u.ph;
    return out.set(u.x + u.R * Math.cos(a), u.h + 0.2 * Math.sin(a * 3) + 0.1 * Math.sin(t * 7 + u.ph), u.z + u.R * Math.sin(a));
  };
  const ahead = new THREE.Vector3();

  // ---------- leaves (autumn) and petals (spring) drifting down from the trees ----------
  const FALL = 110;
  const fallMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.14, 0.09), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), FALL);
  fallMesh.frustumCulled = false;
  fallMesh.receiveShadow = true;
  const fall = Array.from({ length: FALL }, () => ({ p: new THREE.Vector3(), r: new THREE.Euler(), spin: new THREE.Vector3(), v: 0, ph: 0, rest: 0 }));
  const LEAF_COLS = ['#e8a33d', '#c9583c', '#d9472b', '#f1c24b', '#b5713a'], PETAL_COLS = ['#f7b6c8', '#fbd3df', '#ffffff', '#f49ab4'];
  const tmpObj = new THREE.Object3D(), tmpCol = new THREE.Color();
  function spawnFalling(f, scatter) {
    const tree = trees.length ? trees[Math.floor(Math.random() * trees.length)] : null;
    if (tree) {
      const [cx, cy, cz, r] = CROWN[Math.floor(Math.random() * CROWN.length)];
      f.p.set(cx + rand(-r, r), cy + rand(-r, r) * 0.6, cz + rand(-r, r));
      tree.localToWorld(f.p);
    } else {
      const [x, z] = lawnSpot(1, 14);
      f.p.set(x, rand(2, 3.5), z);
    }
    // On a season change, spread them out so they don't all fall in step.
    if (scatter) f.p.y = rand(GROUND + 0.1, f.p.y);
    f.r.set(rand(0, 6.3), rand(0, 6.3), rand(0, 6.3));
    f.spin.set(rand(-3, 3), rand(-3, 3), rand(-3, 3));
    f.v = rand(0.35, 0.6);
    f.ph = rand(0, 6.3);
    f.rest = 0;
  }
  function resetFalling(kind) {
    const cols = kind === 'petals' ? PETAL_COLS : LEAF_COLS, s = kind === 'petals' ? 0.6 : 1;
    fall.forEach((f, i) => {
      spawnFalling(f, true);
      f.s = s * rand(0.8, 1.2);
      fallMesh.setColorAt(i, tmpCol.set(cols[i % cols.length]));
    });
    if (fallMesh.instanceColor) fallMesh.instanceColor.needsUpdate = true;
  }
  scene.add(fallMesh);

  // ---------- fireflies on summer nights ----------
  const FLIES = 45;
  const flyPos = new Float32Array(FLIES * 3), flyCol = new Float32Array(FLIES * 3);
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  flyGeo.setAttribute('color', new THREE.BufferAttribute(flyCol, 3));
  const flies = new THREE.Points(flyGeo, new THREE.PointsMaterial({
    size: 0.45, map: DOT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
  }));
  flies.frustumCulled = false;
  const fly = Array.from({ length: FLIES }, () => {
    const [x, z] = lawnSpot(1.6, 12);
    return { x, z, h: rand(0.1, 1.6), a: rand(0.2, 0.6), b: rand(0.2, 0.6), ph: rand(0, 6.3), f: rand(1.2, 2.5) };
  });
  scene.add(flies);

  // ---------- rainbow ----------
  const rainbow = new THREE.Group();
  ['#ff4d4d', '#ff9a3c', '#ffe14d', '#5fd35f', '#4da6ff', '#5b5bd6', '#a05bd6'].forEach((c, i) => {
    rainbow.add(new THREE.Mesh(new THREE.TorusGeometry(48 - i * 1.1, 0.55, 8, 96, Math.PI),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false, toneMapped: false, depthWrite: false })));
  });
  rainbow.position.set(-8, -6, -92);
  scene.add(rainbow);

  function apply() {
    const { season, night } = mode;
    rainMesh.visible = season === 'autumn';
    snowMesh.visible = drifts.visible = season === 'winter';
    puddles.visible = season === 'autumn';
    bees.visible = season === 'spring' && !night; // bees go to sleep at night
    flies.visible = season === 'summer' && night;
    fallMesh.visible = season === 'autumn' || season === 'spring';
    for (const t of trees) t.userData.blossom.visible = season === 'spring';
  }

  // Find the garden trees (they come and go as the scene is edited) and give each one blossom.
  function scanTrees() {
    trees = [];
    itemRoot.traverse(o => {
      if (o.userData.type !== 'tree') return;
      if (!o.userData.blossom) o.add((o.userData.blossom = makeBlossom()));
      trees.push(o);
    });
    apply();
  }

  return {
    update(season, night) {
      const changed = season !== mode.season;
      Object.assign(mode, { season, night });
      if (changed) {
        depth = 0;
        scanTrees();
        if (season === 'autumn' || season === 'spring') resetFalling(season === 'spring' ? 'petals' : 'leaves');
      }
      apply();
    },
    rainbow() { rainbowAt = now; },
    tick(t) {
      // Motion steps are capped so a slow frame doesn't jump; the build-up follows real time.
      const dt = Math.min(0.1, t - last), grow = Math.min(1, t - last);
      last = now = t;
      const { season } = mode;
      if (season === 'winter' || season === 'autumn') depth = Math.min(1, depth + grow / 40);
      if (t > scanAt) { scanAt = t + 0.5; scanTrees(); }

      if (rainMesh.visible) {
        for (let i = 0; i < RAIN; i++) {
          if ((rain.y[i] -= rain.v[i] * dt) < AREA.y0) { [rain.x[i], rain.z[i]] = spot(); rain.y[i] = AREA.y1; }
          rainPos.set([rain.x[i], rain.y[i], rain.z[i], rain.x[i], rain.y[i] + LEN, rain.z[i]], i * 6);
        }
        rainGeo.attributes.position.needsUpdate = true;
      }
      if (snowMesh.visible) {
        for (let i = 0; i < SNOW; i++) {
          if ((snow.y[i] -= snow.v[i] * dt) < AREA.y0) { [snow.x[i], snow.z[i]] = spot(); snow.y[i] = AREA.y1; }
          snowPos[i * 3] = snow.x[i] + 0.3 * Math.sin(t * 0.9 + snow.ph[i]);
          snowPos[i * 3 + 1] = snow.y[i];
          snowPos[i * 3 + 2] = snow.z[i];
        }
        snowGeo.attributes.position.needsUpdate = true;
      }
      if (drifts.visible) {
        const d = Math.max(0.01, depth);
        for (const m of drifts.children) {
          if (m.userData.h) m.scale.y = m.userData.h * d;
          else { m.scale.y = d; m.position.y = m.userData.base + 0.09 * d; }
        }
      }
      if (puddles.visible) {
        const d = Math.min(1, depth * 2);
        for (const p of puddles.children) if (p.userData.r) p.scale.set(p.userData.r[0] * d, p.userData.r[1] * d, 1);
        for (const r of ripples) {
          let k = t - r.userData.t0;
          if (k > 0.9) {
            // Start a new ripple somewhere inside a random puddle.
            const p = puddles.children[Math.floor(Math.random() * 8)], a = rand(0, 6.3), q = Math.sqrt(Math.random()) * 0.75 * d;
            r.position.set(p.position.x + Math.cos(a) * q * p.userData.r[0], GROUND + 0.008, p.position.z + Math.sin(a) * q * p.userData.r[1]);
            r.userData.t0 = t + rand(0, 0.4);
            k = t - r.userData.t0;
          }
          r.visible = k >= 0 && d > 0.2;
          const e = Math.max(0, k) / 0.9;
          r.scale.setScalar(0.03 + 0.2 * e);
          r.material.opacity = 0.7 * (1 - e);
        }
      }
      if (bees.visible) {
        for (const b of bees.children) {
          const u = b.userData;
          beeAt(u, t, b.position);
          b.lookAt(beeAt(u, t + 0.05, ahead));
          const flap = Math.sin(t * 60 + u.ph) * 0.6;
          u.wings[0].rotation.z = 0.3 + flap;
          u.wings[1].rotation.z = -0.3 - flap;
        }
      }
      if (fallMesh.visible) {
        fall.forEach((f, i) => {
          if (f.rest > 0) {
            // Lying on the grass for a while before the next one falls.
            if ((f.rest -= dt) <= 0) spawnFalling(f, false);
          } else {
            f.p.y -= f.v * dt;
            f.p.x += (0.15 + 0.35 * Math.sin(t * 1.3 + f.ph)) * dt;
            f.p.z += 0.25 * Math.cos(t * 1.1 + f.ph) * dt;
            f.r.x += f.spin.x * dt; f.r.y += f.spin.y * dt; f.r.z += f.spin.z * dt;
            if (indoors(f.p.x, f.p.z)) spawnFalling(f, false);
            else if (f.p.y <= GROUND + 0.01) { f.p.y = GROUND + 0.01; f.r.set(-Math.PI / 2, 0, f.r.z); f.rest = rand(2, 6); }
          }
          tmpObj.position.copy(f.p);
          tmpObj.rotation.copy(f.r);
          tmpObj.scale.setScalar(f.s);
          tmpObj.updateMatrix();
          fallMesh.setMatrixAt(i, tmpObj.matrix);
        });
        fallMesh.instanceMatrix.needsUpdate = true;
      }
      if (flies.visible) {
        fly.forEach((f, i) => {
          flyPos.set([f.x + 1.2 * Math.sin(t * f.a + f.ph), GROUND + 0.3 + f.h + 0.4 * Math.sin(t * f.b * 1.7 + f.ph), f.z + 1.2 * Math.cos(t * f.b + f.ph * 2)], i * 3);
          const glow = Math.max(0, Math.sin(t * f.f + f.ph)) ** 3;
          flyCol.set([0.85 * glow, 1.0 * glow, 0.35 * glow], i * 3);
        });
        flyGeo.attributes.position.needsUpdate = flyGeo.attributes.color.needsUpdate = true;
      }
      // Rainbow: fade in, hold, fade out.
      const k = t - rainbowAt, op = mode.night ? 0 : k < 1.5 ? k / 1.5 : k < 7 ? 1 : k < 9.5 ? 1 - (k - 7) / 2.5 : 0;
      rainbow.visible = op > 0;
      for (const m of rainbow.children) m.material.opacity = 0.4 * op;
    },
  };
}
