// The scene as a list of item records: rebuilt on undo/load, saved to localStorage after every change.
import { createItem, recOf, ITEMS } from './catalog.js';

const KEY = 'dollhouse3d-v1';

// ---------- starter scene ----------
let n = 0;
const R = (type, pos, o = {}) => ({ uid: 's' + ++n, type, pos, rotY: 0, parent: null, ...o });
const on = (parent, type, pos, o = {}) => R(type, pos, { parent: parent.uid, ...o });
const seat = (parent, type, anchor, pose = 'sit') => R(type, [0, 0, 0], { parent: parent.uid, anchor, pose });

const sofa = R('sofa', [-3.7, 0, -2.4]);
const coffee = R('coffeetable', [-3.7, 0, -1.1]);
const tvstand = R('tvstand', [-4.62, 0, 0.6], { rotY: Math.PI / 2 });
const stove = R('stove', [2.25, 0, -2.58]);
const table = R('table', [3.0, 0, 0.7]);
const chair1 = R('chair', [2.0, 0, 0.7], { rotY: Math.PI / 2 });
const chair2 = R('chair', [4.0, 0, 0.7], { rotY: -Math.PI / 2 });
const bed = R('bed', [-3.9, 3, -1.85]);
const nightstand = R('nightstand', [-2.85, 3, -2.65]);
const tub = R('bathtub', [4.35, 3, -1.9]);
const bench = R('bench', [7.4, -0.4, 3.6], { rotY: -0.6 });

const STARTER = [
  R('rug', [-3.4, 0, -0.9]), sofa, seat(sofa, 'p_man', 0), coffee, on(coffee, 'fruitbowl', [0, 0.4, 0]),
  tvstand, on(tvstand, 'tv', [0, 0.45, 0]), R('plant', [0.4, 0, 2.5]),
  R('p_girl', [-1.6, 0, 1.0], { pose: 'wave' }), R('dog', [-0.6, 0, 1.6], { rotY: -0.5 }),

  R('fridge', [1.5, 0, -2.55]), stove, on(stove, 'saucepan', [0.16, 0.9, 0.14]),
  R('counter', [3.15, 0, -2.58]), R('ksink', [4.05, 0, -2.58]),
  table, on(table, 'cake', [0, 0.75, 0]), on(table, 'plate', [-0.5, 0.75, 0]), on(table, 'plate', [0.5, 0.75, 0]),
  chair1, seat(chair1, 'p_woman', 0), chair2, seat(chair2, 'p_grandma', 0),

  bed, on(bed, 'teddy', [0.35, 0.62, -0.2]), nightstand, on(nightstand, 'tablelamp', [0, 0.5, 0]),
  R('wardrobe', [0.1, 3, 1.8], { rotY: -Math.PI / 2 }), R('rug', [-2.0, 3, 0.9], { color: '#c9a7e8' }),
  R('picture', [-3.9, 4.75, -2.895]), R('p_boy', [-1.2, 3, 1.2]),

  tub, on(tub, 'duck', [0, 0.46, 0.4]), R('toilet', [1.2, 3, -2.5]), R('bsink', [2.4, 3, -2.65]),
  R('mirror', [2.4, 4.55, -2.895]), R('towelrail', [4.895, 4.3, 0.8], { rotY: -Math.PI / 2 }),

  R('toybox', [-2.2, 6, -2.5]), R('blocks', [-0.6, 6, 0.4]), R('ball', [1.2, 6, 0.9]), R('p_baby', [0, 6, 1.0], { pose: 'sit' }),

  R('tree', [-7.6, -0.4, 0.8]), R('pine', [7.8, -0.4, -1.2]), R('bush', [6.6, -0.4, 2.2]),
  R('flowers', [-6.4, -0.4, 3.6]), bench, seat(bench, 'p_grandpa', 0), R('cat', [6.0, -0.4, 4.6], { rotY: 0.8 }),
  R('swing', [-8.2, -0.4, -2.2], { rotY: 0.4 }),
];

export function createState(world) {
  const { itemRoot } = world;
  const undoStack = [], listeners = [];
  let current = '[]', lastKey = null, lastT = 0;

  function serialize() {
    const out = [];
    const walk = (o, parent) => {
      for (const c of o.children) if (c.userData.uid) { out.push(recOf(c, parent)); walk(c, c.userData.uid); }
    };
    walk(itemRoot, null);
    return out;
  }

  function restore(list) {
    for (const c of [...itemRoot.children]) itemRoot.remove(c);
    const map = new Map();
    for (const r of list) {
      if (!r || !ITEMS[r.type] || !Array.isArray(r.pos) || r.pos.length !== 3 || !r.pos.every(Number.isFinite)) continue;
      const o = createItem(r);
      const parent = map.get(r.parent) || itemRoot;
      parent.add(o);
      if (r.anchor != null) {
        // Seated figures take their spot from the furniture's anchor.
        const a = parent.userData.def?.anchors?.[r.anchor];
        if (a) { o.position.fromArray(a.pos); o.rotation.y = a.rotY; }
        else { o.userData.anchor = null; o.userData.ctl?.setPose(o.userData.pose, false); }
      }
      map.set(o.userData.uid, o);
    }
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, items: JSON.parse(current), lamps: world.lighting.lamps, night: world.lighting.night }));
    } catch { /* storage full or unavailable: the scene still works, it just isn't remembered */ }
  }
  const emit = () => { for (const f of listeners) f(); };

  const api = {
    onChange: f => listeners.push(f),
    get canUndo() { return undoStack.length > 0; },
    persist,

    // Record the current scene. Calls with the same key in quick succession share one undo step.
    commit(key) {
      const s = JSON.stringify(serialize());
      if (s === current) return;
      const now = performance.now();
      if (!(key && key === lastKey && now - lastT < 800)) {
        undoStack.push(current);
        if (undoStack.length > 100) undoStack.shift();
      }
      lastKey = key || null;
      lastT = now;
      current = s;
      persist();
      emit();
    },
    undo() {
      if (!undoStack.length) return;
      current = undoStack.pop();
      lastKey = null;
      world.interaction.select(null);
      restore(JSON.parse(current));
      persist();
      emit();
    },
    // Throw away uncommitted changes (e.g. a cancelled drag).
    revert() { restore(JSON.parse(current)); },
    clear() { world.interaction.select(null); restore([]); api.commit(); },
    exportData() {
      return { v: 1, items: JSON.parse(current), lamps: world.lighting.lamps, night: world.lighting.night };
    },
    load(data) {
      if (!Array.isArray(data?.items)) throw new Error('not a dollhouse file');
      world.interaction.select(null);
      restore(data.items);
      world.lighting.setLamps(data.lamps);
      world.lighting.setNight(!!data.night);
      api.commit();
    },
    init() {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* ignore corrupt save */ }
      if (Array.isArray(saved?.items)) {
        restore(saved.items);
        world.lighting.setLamps(saved.lamps);
        world.lighting.setNight(!!saved.night);
      } else {
        restore(STARTER);
      }
      current = JSON.stringify(serialize());
      persist();
      emit();
    },
  };
  return api;
}
