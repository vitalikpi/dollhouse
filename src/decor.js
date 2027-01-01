// Each room's wallpaper and flooring: a pattern plus a colour, picked by tapping a wall or floor.
// A style is { p: pattern, a: main colour, b: second colour } and b is derived from a, so a child only picks two things.
import * as THREE from 'three';
import { tex } from './textures.js';
import { shade } from './prims.js';

export const PATTERNS = {
  wall: [['plain', 'Plain'], ['stripes', 'Stripes'], ['dots', 'Dots'], ['hearts', 'Hearts'], ['stars', 'Stars'], ['tiles', 'Tiles']],
  floor: [['planks', 'Wood'], ['carpet', 'Carpet'], ['tiles', 'Tiles'], ['checker', 'Checks'], ['plain', 'Plain']],
};
export const PALETTE = {
  wall: ['#fdf0e6', '#fff4c8', '#fde6ee', '#ffe4d6', '#eef8e4', '#dff4f7', '#e2efff', '#efe6fb', '#ffffff', '#e9e4dc'],
  floor: ['#b9824f', '#d6a865', '#8f5f36', '#f4f4f4', '#e8a9bf', '#a9c4e0', '#a8d5a2', '#c9a7e8', '#f1c24b', '#6b6f78'],
};

// The house as it first looks.
export const DEFAULT_DECOR = {
  living: { wall: { p: 'stripes', a: '#fdf0e6', b: '#f7e0cf' }, floor: { p: 'planks', a: '#b9824f', b: '#a8733f' } },
  kitchen: { wall: { p: 'tiles', a: '#eef8e4', b: '#cfe6bf' }, floor: { p: 'checker', a: '#f4f4f4', b: '#3d3d3d' } },
  parents: { wall: { p: 'stripes', a: '#fff4c8', b: '#fbe49a' }, floor: { p: 'planks', a: '#d6a865', b: '#c99a58' } },
  bathroom: { wall: { p: 'tiles', a: '#dff4f7', b: '#ffffff' }, floor: { p: 'checker', a: '#ffffff', b: '#a6d6de' } },
  girl1: { wall: { p: 'hearts', a: '#fde6ee', b: '#f49ab5' }, floor: { p: 'carpet', a: '#e8a9bf', b: '#de9bb2' } },
  girl2: { wall: { p: 'stripes', a: '#fde3ec', b: '#f9c9da' }, floor: { p: 'planks', a: '#ecc0cf', b: '#e2b1c2' } },
  girl3: { wall: { p: 'dots', a: '#ffe9f2', b: '#f7a8c4' }, floor: { p: 'checker', a: '#fbd3e0', b: '#f5bcd0' } },
  boy1: { wall: { p: 'stars', a: '#e2efff', b: '#8fb8e8' }, floor: { p: 'planks', a: '#a9c4e0', b: '#9bb8d6' } },
  boy2: { wall: { p: 'stripes', a: '#e4f0fb', b: '#c9def5' }, floor: { p: 'carpet', a: '#9fbbe0', b: '#93b0d6' } },
};

// The second colour for a pattern: a shade of the first, or a stronger tint for motifs like hearts.
function derive(p, a) {
  if (p === 'dots' || p === 'hearts' || p === 'stars') {
    const c = new THREE.Color(a);
    c.offsetHSL(0, 0.35, -0.27);
    return '#' + c.getHexString();
  }
  return shade(a, { checker: -0.2, tiles: -0.1, carpet: -0.04 }[p] ?? -0.05);
}

export function texFor(part, { p, a, b }) {
  switch (p) {
    case 'stripes': return tex.stripes(a, b, 0.45);
    case 'dots': return tex.dots(a, b, 0.3);
    case 'hearts': return tex.hearts(a, b, 0.4);
    case 'stars': return tex.stars(a, b, 0.45);
    case 'tiles': return tex.tiles(a, b, part === 'floor' ? 0.5 : 0.28);
    case 'checker': return tex.checker(a, b, 0.5);
    case 'planks': return tex.planks(a, b, 1.2);
    case 'carpet': return tex.dots(a, b, 0.12);
    default: return tex.plain(a);
  }
}

// A small picture of a pattern in a colour, for the picker buttons.
const previews = new Map();
export function previewUrl(part, p, a) {
  const key = part + p + a;
  if (!previews.has(key)) {
    const t = texFor(part, { p, a, b: derive(p, a) });
    previews.set(key, t.image.toDataURL());
    t.dispose();
  }
  return previews.get(key);
}

export function createDecor({ house }) {
  const styles = structuredClone(DEFAULT_DECOR);
  const mats = { wall: house.walls, floor: house.floors };
  const listeners = [];

  function apply(room, part) {
    const m = mats[part][room];
    m.map?.dispose();
    m.map = texFor(part, styles[room][part]);
    m.needsUpdate = true;
  }
  const valid = (part, s) => s && typeof s.a === 'string' && PATTERNS[part].some(([id]) => id === s.p);

  return {
    styles,
    onChange: f => listeners.push(f),
    // Change the pattern and/or colour of one room's walls or floor.
    set(room, part, { p, a }) {
      const cur = styles[room][part];
      p ??= cur.p;
      a ??= cur.a;
      styles[room][part] = { p, a, b: derive(p, a) };
      apply(room, part);
      for (const f of listeners) f();
    },
    // Restore saved styles; anything missing or unknown falls back to the original look.
    load(saved) {
      for (const room in DEFAULT_DECOR) {
        for (const part of ['wall', 'floor']) {
          const s = saved?.[room]?.[part];
          styles[room][part] = valid(part, s) ? { p: s.p, a: s.a, b: s.b || derive(s.p, s.a) } : { ...DEFAULT_DECOR[room][part] };
          apply(room, part);
        }
      }
    },
  };
}
