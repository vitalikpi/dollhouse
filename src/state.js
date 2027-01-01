// The scene as a list of item records: rebuilt on undo/load, saved to localStorage after every change.
import { createItem, recOf, ITEMS } from './catalog.js';

const KEY = 'dollhouse3d-v2'; // bumped when the house layout changes, so the new starter scene shows
const WHITE = '#f7f5f0';

// ---------- starter scene ----------
let n = 0;
const R = (type, pos, o = {}) => ({ uid: 's' + ++n, type, pos, rotY: 0, parent: null, ...o });
const on = (parent, type, pos, o = {}) => R(type, pos, { parent: parent.uid, ...o });
const seat = (parent, type, anchor, pose = 'sit', o = {}) => R(type, [0, 0, 0], { parent: parent.uid, anchor, pose, ...o });

const sofa = R('sofa', [-3.7, 0, -2.4]);
const coffee = R('coffeetable', [-3.7, 0, -1.1]);
const tvstand = R('tvstand', [-4.62, 0, 0.6], { rotY: Math.PI / 2 });
const fridge = R('fridge', [1.5, 0, -2.55]);
const stove = R('stove', [2.25, 0, -2.58]);
const counter = R('counter', [3.15, 0, -2.58]);
const table = R('table', [3.0, 0, 0.7]);
const chair1 = R('chair', [2.0, 0, 0.7], { rotY: Math.PI / 2 });
const chair2 = R('chair', [4.0, 0, 0.7], { rotY: -Math.PI / 2 });
const highchair = R('highchair', [3.0, 0, 1.7], { rotY: Math.PI });
const bed = R('bed', [-3.9, 3, -1.85], { color: '#f6d77a' });
const nightstand = R('nightstand', [-2.85, 3, -2.65]);
const dresser = R('dresser', [-4.62, 3, 1.2], { rotY: Math.PI / 2, color: '#f6d77a' });
const crib = R('crib', [-1.3, 3, 1.9]);
const tub = R('bathtub', [4.35, 3, -1.9]);

const g1bed = R('singlebed', [-4.3, 6, -1.85]);
const g1stand = R('nightstand', [-3.45, 6, -2.65], { color: '#f2a3b5' });
const g1stool = R('stool', [-2.4, 6, -2.05], { rotY: Math.PI, color: '#f2a3b5' });
const g2bed = R('singlebed', [-0.95, 6, -1.85], { color: '#c9a7e8' });
const g2dresser = R('dresser', [0.85, 6, -2.62]);
const g3bunk = R('bunk', [4.3, 6, -1.85], { color: '#f2a3b5' });
const g3desk = R('desk', [2.5, 6, -2.6], { color: WHITE });
const g3shelf = R('cubeshelf', [4.72, 6, 1.2], { rotY: -Math.PI / 2, color: '#f2a3b5' });
const b1bed = R('singlebed', [-1.0, 9, -1.85], { color: '#8fb8e8' });
const b1box = R('toybox', [-3.1, 9, -0.6], { rotY: Math.PI / 2, color: '#4f86c6' });
const b2bed = R('singlebed', [1.0, 9, -1.85], { color: '#4f86c6' });
const b2desk = R('desk', [2.7, 9, -2.6], { color: '#9fc4d8' });
const bench = R('bench', [7.4, -0.4, 3.6], { rotY: -0.6 });

const STARTER = [
  R('rug', [-3.4, 0, -0.9]), sofa, seat(sofa, 'p_man', 0), coffee, on(coffee, 'fruitbowl', [0, 0.4, 0]),
  tvstand, on(tvstand, 'tv', [0, 0.45, 0]), R('plant', [0.4, 0, 2.5]), R('dog', [-0.6, 0, 1.6], { rotY: -0.5 }),

  fridge, on(fridge, 'cereal', [0, 1.78, 0]), stove, on(stove, 'saucepan', [0.16, 0.9, 0.14]),
  counter, on(counter, 'microwave', [0, 0.9, -0.04]), R('ksink', [4.05, 0, -2.58]),
  table, on(table, 'cake', [0, 0.75, 0]), on(table, 'plate', [-0.5, 0.75, 0]), on(table, 'pancakes', [0.5, 0.75, 0]),
  on(table, 'juice', [0.25, 0.75, -0.3]), on(table, 'pizza', [-0.45, 0.75, 0.15]),
  chair1, seat(chair1, 'p_woman', 0), chair2, seat(chair2, 'p_grandma', 0), highchair, seat(highchair, 'p_baby', 0),

  bed, on(bed, 'teddy', [0.35, 0.62, -0.2]), nightstand, on(nightstand, 'tablelamp', [0, 0.5, 0]),
  dresser, on(dresser, 'vase', [0, 0.92, 0]), crib, on(crib, 'teddy', [0, 0.5, 0.3], { color: '#f6d77a' }),
  R('wardrobe', [0.1, 3, 1.8], { rotY: -Math.PI / 2, color: WHITE }), R('rug', [-2.0, 3, 0.9], { color: '#e8c170' }),
  R('picture', [-3.9, 4.75, -2.895]),

  tub, on(tub, 'duck', [0, 0.46, 0.4]), R('toilet', [1.2, 3, -2.5]), R('bsink', [2.4, 3, -2.65]),
  R('mirror', [2.4, 4.55, -2.895]), R('towelrail', [4.895, 4.3, 0.8], { rotY: -Math.PI / 2 }),

  g1bed, on(g1bed, 'teddy', [0.15, 0.62, -0.5], { color: '#f2a3b5' }), g1stand, on(g1stand, 'tablelamp', [0, 0.5, 0], { color: '#f2a3b5' }),
  R('vanity', [-2.4, 6, -2.65], { color: '#f2a3b5' }), g1stool, seat(g1stool, 'p_girl', 0),
  R('beanbag', [-2.55, 6, 1.6]), R('rug', [-3.3, 6, 0.8], { color: '#f2a3b5' }),

  g2bed, seat(g2bed, 'p_girl', 0, 'lie'), g2dresser, on(g2dresser, 'books', [-0.25, 0.92, 0]), on(g2dresser, 'vase', [0.25, 0.92, 0], { color: WHITE }),
  R('rockinghorse', [0.7, 6, 0.9], { rotY: -0.6 }), R('rug', [0, 6, 1.4], { color: '#c9a7e8' }),

  g3bunk, on(g3bunk, 'teddy', [0, 1.45, -0.6], { color: WHITE }), g3desk, on(g3desk, 'books', [-0.3, 0.75, 0]), on(g3desk, 'cupcake', [0.3, 0.75, 0.05]),
  R('chair', [2.5, 6, -1.95], { rotY: Math.PI, color: '#f2a3b5' }), g3shelf, on(g3shelf, 'ball', [0, 0.9, 0], { color: '#c86bc6' }),
  R('p_girl', [3.0, 6, 1.0], { pose: 'wave', color: '#f1c24b', opts: { skin: '#f1c7a5', hairColor: '#c0392b' } }),

  b1bed, b1box, on(b1box, 'robot', [0, 0.5, 0]), R('toycar', [-1.6, 9, 1.4], { rotY: 0.5, color: '#4f86c6' }),
  R('p_boy', [-2.1, 9, 0.7], { color: '#4f86c6' }), R('rug', [-1.9, 9, 1.0], { color: '#4f86c6' }),

  b2bed, seat(b2bed, 'p_boy', 0, 'lie'), b2desk, on(b2desk, 'books', [0.2, 0.75, 0]),
  R('ball', [2.3, 9, 1.2]), R('blocks', [1.4, 9, 0.9]), R('beanbag', [2.8, 9, 0.6], { color: '#8fb8e8' }),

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
      localStorage.setItem(KEY, JSON.stringify({ v: 1, items: JSON.parse(current), lamps: world.lighting.lamps, night: world.lighting.night, season: world.lighting.season, decor: world.decor.styles }));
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
      return { v: 1, items: JSON.parse(current), lamps: world.lighting.lamps, night: world.lighting.night, season: world.lighting.season, decor: world.decor.styles };
    },
    load(data) {
      if (!Array.isArray(data?.items)) throw new Error('not a dollhouse file');
      world.interaction.select(null);
      restore(data.items);
      world.lighting.setLamps(data.lamps);
      world.lighting.setNight(!!data.night);
      world.lighting.setSeason(data.season);
      world.decor.load(data.decor);
      api.commit();
    },
    init() {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* ignore corrupt save */ }
      if (Array.isArray(saved?.items)) {
        restore(saved.items);
        world.lighting.setLamps(saved.lamps);
        world.lighting.setNight(!!saved.night);
        world.lighting.setSeason(saved.season);
        world.decor.load(saved.decor);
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
