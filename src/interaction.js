// Picking, dragging, stacking, seat snapping and the edit actions on the selected item.
import * as THREE from 'three';
import { createItem, ITEMS, uid, recOf } from './catalog.js';
import { findRoom, ROOM_BY_ID, Z0, Z1 } from './house.js';

const clampC = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
function halfExtents(size, rotY) {
  const c = Math.abs(Math.cos(rotY)), s = Math.abs(Math.sin(rotY)), w = size[0] / 2, d = size[2] / 2;
  return [c * w + s * d, s * w + c * d];
}
// The house plinth on the lawn, which garden items are pushed out of.
const FOOT = { x: 5.5, z0: -3.55, z1: 3.45 };
const LIFT = 0.06; // dragged items float a little above where they'll land

export function createInteraction(world) {
  const { camera, renderer, controls, itemRoot, house, scene } = world;
  const el = renderer.domElement;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  const listeners = [], paintListeners = [];
  let selected = null, drag = null;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 48),
    new THREE.MeshBasicMaterial({ color: '#ff8a5c', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 5;
  ring.visible = false;
  scene.add(ring);

  const ownerItem = o => { for (; o && o !== itemRoot; o = o.parent) if (o.userData.uid) return o; return null; };
  const within = (o, anc) => { for (; o; o = o.parent) if (o === anc) return true; return false; };
  const worldRotY = o => { let r = 0; for (; o && o !== itemRoot; o = o.parent) r += o.rotation.y; return r; };
  const findUid = id => { let f = null; itemRoot.traverse(o => { if (o.userData.uid === id) f = o; }); return f; };

  function setNdc(e) {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }

  // What's under the pointer: an item, a lamp, a room's wall or floor, or nothing (other house parts block the view).
  function pick() {
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects([house.group, itemRoot, world.lighting.lampGroup], true)) {
      const ud = h.object.userData;
      if (ud.surface || ud.ignore) continue;
      if (ud.lampRoom) return { lamp: ud.lampRoom };
      if (ud.paint) return { paint: ud.paint };
      const it = ownerItem(h.object);
      return it ? { item: it } : null;
    }
    return null;
  }

  function select(o) {
    selected = o;
    ring.visible = !!o;
    for (const f of listeners) f(o);
  }

  // ---------- placement ----------
  // Where `obj` would land for the current pointer: { pos, rotY, parent?, wall? } in world space.
  function placementFor(obj) {
    ray.setFromCamera(ndc, camera);
    const targets = [house.group];
    itemRoot.traverse(o => { if (o.userData.surface && !within(o, obj)) targets.push(o); });
    for (const h of ray.intersectObjects(targets, true)) {
      const o = h.object, ud = o.userData;
      if (ud.ignore) continue;
      if (ud.surface) return onSurface(obj, o, h.point);
      if (ud.support) return onFloor(obj, h.point, ud.support.room, h.point.y);
      if (h.face) n.copy(h.face.normal).transformDirection(o.matrixWorld); else n.set(0, 0, 0);
      const room = findRoom(h.point);
      if (!room) return null;
      if (ud.walkable && n.y > 0.9) return onFloor(obj, h.point, room.id, h.point.y);
      if (obj.userData.def.wallMount && Math.abs(n.y) < 0.3) {
        return { pos: h.point.clone().addScaledVector(n, 0.005), rotY: Math.atan2(n.x, n.z), wall: true };
      }
      // Pointing at a wall or ceiling: drop onto that room's floor.
      return onFloor(obj, h.point, room.id, room.y);
    }
    return null;
  }

  function onFloor(obj, p, roomId, y) {
    const def = obj.userData.def, rotY = obj.rotation.y;
    const [hx, hz] = halfExtents(def.size, rotY);
    let x = p.x, z = p.z;
    if (roomId === 'garden') {
      const r = Math.hypot(x, z), max = 16;
      if (r > max) { x *= max / r; z *= max / r; }
      const fx = FOOT.x + hx, f0 = FOOT.z0 - hz, f1 = FOOT.z1 + hz;
      if (Math.abs(x) < fx && z > f0 && z < f1) {
        const dx = fx - Math.abs(x), dF = f1 - z, dB = z - f0, m = Math.min(dx, dF, dB);
        if (m === dx) x = Math.sign(x || 1) * fx; else if (m === dF) z = f1; else z = f0;
      }
    } else {
      const r = ROOM_BY_ID[roomId];
      x = clampC(x, r.x0 + hx, r.x1 - hx);
      z = clampC(z, Z0 + hz, Z1 - hz);
    }
    return { pos: new THREE.Vector3(x, y + (def.wallMount ? def.size[1] / 2 : 0), z), rotY };
  }

  function onSurface(obj, surf, point) {
    const owner = ownerItem(surf), s = surf.userData.surface, def = obj.userData.def;
    const p = owner.worldToLocal(point.clone());
    p.x = clampC(p.x, (s.x || 0) - s.w / 2, (s.x || 0) + s.w / 2);
    p.z = clampC(p.z, (s.z || 0) - s.d / 2, (s.z || 0) + s.d / 2);
    p.y = s.y + (def.wallMount ? def.size[1] / 2 : 0);
    return { pos: owner.localToWorld(p), rotY: obj.rotation.y, parent: owner };
  }

  // Closest free sit/lie spot near `pos` (horizontally), for figurines.
  function nearestAnchor(obj, pos) {
    let best = null, bd = 0.5;
    itemRoot.traverse(o => {
      if (!o.userData.uid || !o.userData.def.anchors.length || within(o, obj)) return;
      o.userData.def.anchors.forEach((a, i) => {
        if (o.children.some(c => c !== obj && c.userData.anchor === i)) return;
        const wp = o.localToWorld(v.fromArray(a.pos));
        const dist = Math.hypot(wp.x - pos.x, wp.z - pos.z);
        if (dist < bd && Math.abs(wp.y - pos.y) < 1.2) { bd = dist; best = { owner: o, i, a, wp: wp.clone() }; }
      });
    });
    return best;
  }

  function applyPreview(d, pl) {
    const o = d.obj, u = o.userData;
    pl.anchor = null;
    if (u.ctl && !pl.wall) {
      const a = nearestAnchor(o, pl.pos);
      if (a) {
        pl.anchor = a;
        o.position.copy(a.wp);
        o.rotation.set(0, worldRotY(a.owner) + a.a.rotY, 0);
        if (u.ctl.pose !== a.a.type || !u.ctl.seated) u.ctl.setPose(a.a.type, true);
        return;
      }
      // Lifted off a seat: stand up again.
      const base = d.wasAnchored ? 'stand' : u.pose;
      if (u.ctl.pose !== base || u.ctl.seated) u.ctl.setPose(base, false);
    }
    o.position.copy(pl.pos);
    o.position.y += LIFT;
    o.rotation.set(0, pl.rotY, 0);
  }

  function finalize(o, pl, d) {
    const u = o.userData;
    if (pl.anchor) {
      const { owner, i, a } = pl.anchor;
      owner.add(o);
      o.position.fromArray(a.pos);
      o.rotation.set(0, a.rotY, 0);
      u.anchor = i;
      u.pose = a.type;
      u.ctl.setPose(a.type, true);
      return;
    }
    u.anchor = null;
    if (u.ctl) {
      if (d.wasAnchored) u.pose = 'stand';
      u.ctl.setPose(u.pose, false);
    }
    o.position.copy(pl.pos);
    o.rotation.set(0, pl.rotY, 0);
    if (pl.parent) {
      pl.parent.attach(o);
      o.rotation.x = o.rotation.z = 0;
    }
  }

  // Clicking a catalogue tile without dragging drops the item into the focused room.
  function autoPlace(o) {
    const r = ROOM_BY_ID[world.focusRoom] || ROOM_BY_ID.living, def = o.userData.def;
    const [hx, hz] = halfExtents(def.size, 0);
    const x = clampC((r.x0 + r.x1) / 2 + (Math.random() - 0.5) * 1.5, r.x0 + hx, r.x1 - hx);
    const z = clampC(0.8 + (Math.random() - 0.5) * 1.2, Z0 + hz, Z1 - hz);
    o.position.set(x, r.y + (def.wallMount ? def.size[1] / 2 : 0), z);
    o.visible = true;
  }

  // ---------- pointer handling ----------
  const startWin = () => {
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
  };
  const stopWin = () => {
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
  };

  // Capture phase so this runs before OrbitControls and can stop the camera from moving.
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || drag) return;
    setNdc(e);
    const p = pick();
    if (p?.lamp) {
      controls.enabled = false;
      world.lighting.toggleLamp(p.lamp);
      world.sound.play('click');
      addEventListener('pointerup', () => { controls.enabled = true; }, { once: true });
      return;
    }
    if (!p?.item) {
      // Deselect on a plain click (and open the decorating panel on a wall or floor), but not when orbiting the camera.
      const sx = e.clientX, sy = e.clientY;
      addEventListener('pointerup', u => {
        if (Math.hypot(u.clientX - sx, u.clientY - sy) >= 5) return;
        select(null);
        if (p?.paint) for (const f of paintListeners) f(p.paint);
      }, { once: true });
      return;
    }
    controls.enabled = false;
    select(p.item);
    drag = { obj: p.item, isNew: false, started: false, moved: false, sx: e.clientX, sy: e.clientY, placement: null };
    startWin();
  }, { capture: true });

  function beginNew(type, e) {
    const obj = createItem({ type, color: ITEMS[type].colors[0] });
    obj.visible = false;
    itemRoot.add(obj);
    controls.enabled = false;
    drag = { obj, isNew: true, started: true, moved: false, sx: e.clientX, sy: e.clientY, placement: null };
    document.body.classList.add('dragging');
    startWin();
  }

  // Drop a new item straight into the room being viewed (a tap on a catalogue tile).
  function addNew(type) {
    const obj = createItem({ type, color: ITEMS[type].colors[0] });
    itemRoot.add(obj);
    autoPlace(obj);
    select(obj);
    world.sound.play('pop');
    world.state.commit();
  }

  function onMove(e) {
    const d = drag;
    if (!d) return;
    const far = Math.hypot(e.clientX - d.sx, e.clientY - d.sy) >= 5;
    if (!d.started) {
      if (!far) return;
      d.started = true;
      d.wasAnchored = d.obj.userData.anchor != null;
      itemRoot.attach(d.obj);
      d.obj.rotation.x = d.obj.rotation.z = 0;
      document.body.classList.add('dragging');
      world.sound.play('pickup');
    }
    if (far) d.moved = true;
    const inside = setNdc(e);
    document.body.classList.toggle('drop-remove', !d.isNew && !inside);
    if (!inside) {
      if (d.isNew) { d.obj.visible = false; d.placement = null; }
      return;
    }
    const pl = placementFor(d.obj);
    if (!pl) return;
    applyPreview(d, pl);
    d.obj.visible = true;
    d.placement = pl;
  }

  function onUp(e) {
    const d = drag;
    drag = null;
    stopWin();
    controls.enabled = true;
    document.body.classList.remove('dragging', 'drop-remove');
    if (!d) return;
    // A tap (no drag) on an animal makes it call out.
    if (!d.started) { if (!d.isNew) world.sound.playItem(d.obj.userData.type); return; }
    const o = d.obj;
    if (d.isNew && !d.moved) {
      autoPlace(o);
      select(o);
      world.sound.play('pop');
      world.state.commit();
      return;
    }
    const overCatalog = !!document.elementFromPoint(e.clientX, e.clientY)?.closest('#catalog');
    if (!d.isNew && overCatalog) {
      o.removeFromParent();
      select(null);
      world.sound.play('whoosh');
      world.state.commit();
      return;
    }
    if (!d.placement || e.type === 'pointercancel') {
      if (d.isNew) o.removeFromParent();
      else {
        const id = o.userData.uid;
        world.state.revert();
        select(findUid(id));
      }
      return;
    }
    finalize(o, d.placement, d);
    world.sound.play(d.isNew ? 'pop' : 'place');
    o.visible = true;
    select(o);
    world.state.commit();
  }

  // Shift + scroll rotates the selected item instead of zooming.
  el.addEventListener('wheel', e => {
    if (!e.shiftKey || !selected) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    selected.rotation.y += (e.deltaY || e.deltaX) * 0.004;
    world.state.commit('wheel');
  }, { capture: true, passive: false });

  el.addEventListener('pointermove', e => {
    if (drag || e.buttons) return;
    setNdc(e);
    const p = pick();
    el.style.cursor = p?.item ? 'grab' : p ? 'pointer' : '';
  });

  // ---------- actions ----------
  return {
    onSelect: f => listeners.push(f),
    onPaint: f => paintListeners.push(f),
    get selected() { return selected; },
    select,
    beginNew,
    addNew,

    rotate(deg) {
      if (!selected) return;
      selected.rotation.y += (deg * Math.PI) / 180;
      world.sound.play('tick');
      world.state.commit('rotate');
    },

    remove() {
      if (!selected) return;
      selected.removeFromParent();
      select(null);
      world.sound.play('whoosh');
      world.state.commit();
    },

    duplicate() {
      if (!selected) return;
      const recs = [];
      const walk = (o, parent) => {
        const r = recOf(o, parent);
        r.uid = uid();
        recs.push(r);
        for (const c of o.children) if (c.userData.uid) walk(c, r.uid);
      };
      walk(selected, null);
      const top = recs[0];
      let parent = selected.parent;
      if (top.anchor != null) {
        // A copy of a seated figure stands next to the seat.
        selected.getWorldPosition(v);
        const room = findRoom(v);
        parent = itemRoot;
        top.anchor = undefined;
        top.pose = 'stand';
        top.pos = [v.x + 0.6, room ? room.y : v.y, v.z];
        top.rotY = worldRotY(selected);
      } else {
        top.pos[0] += 0.5;
        top.pos[2] += 0.3;
      }
      const made = new Map();
      for (const r of recs) {
        const o = createItem(r);
        (made.get(r.parent) || parent).add(o);
        made.set(r.uid, o);
      }
      select(made.get(top.uid));
      world.sound.play('pop');
      world.state.commit();
    },

    // Re-create the selected item with a new colour or figure options, keeping what's on it.
    rebuild(changes) {
      if (!selected) return;
      const o = selected;
      const r = { ...recOf(o, null), ...changes };
      if (changes.opts) r.opts = { ...(o.userData.opts || {}), ...changes.opts };
      const fresh = createItem(r);
      o.parent.add(fresh);
      for (const c of [...o.children]) if (c.userData.uid) fresh.add(c);
      o.removeFromParent();
      select(fresh);
      world.sound.play('tick');
      world.state.commit();
    },

    setPose(p) {
      const o = selected;
      if (!o?.userData.ctl) return;
      const u = o.userData;
      u.pose = p;
      u.ctl.setPose(p, u.anchor != null && p === 'sit');
      world.sound.play('tick');
      world.state.commit();
      select(o);
    },

    tick(t) {
      itemRoot.traverse(o => o.userData.ctl?.tick(t));
      if (!selected) return;
      if (!within(selected, itemRoot)) { select(null); return; }
      const def = selected.userData.def, [hx, hz] = halfExtents(def.size, 0);
      selected.getWorldPosition(v);
      ring.visible = selected.visible;
      ring.position.set(v.x, v.y + 0.03 - (def.wallMount ? def.size[1] / 2 : 0), v.z);
      ring.scale.setScalar(Math.max(hx, hz) + 0.12);
      ring.material.opacity = 0.55 + 0.3 * Math.sin(t * 4);
    },
  };
}
