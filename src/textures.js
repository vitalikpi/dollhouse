// Wallpaper and floor patterns drawn on a canvas, so the project needs no image files.
// `tile` is the size of one repeat in metres (house geometry uses world-space UVs).
import * as THREE from 'three';

function make(px, draw, tile) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  draw(c.getContext('2d'), px);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(1 / tile, 1 / tile);
  return t;
}

// Copy of a texture with an explicit repeat (for geometry with 0..1 UVs).
export function rep(t, x, y) {
  const c = t.clone();
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
}

export const tex = {
  plain: a => make(8, (g, s) => { g.fillStyle = a; g.fillRect(0, 0, s, s); }, 1),

  stripes: (a, b, tile = 0.5) => make(64, (g, s) => {
    g.fillStyle = a; g.fillRect(0, 0, s, s);
    g.fillStyle = b; g.fillRect(0, 0, s / 2, s);
  }, tile),

  dots: (bg, dot, tile = 0.35) => make(128, (g, s) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    g.fillStyle = dot;
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) {
      g.beginPath(); g.arc(x * s, y * s, s * 0.09, 0, Math.PI * 2); g.fill();
    }
  }, tile),

  hearts: (bg, fg, tile = 0.4) => make(128, (g, s) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    g.fillStyle = fg;
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) {
      const cx = x * s, cy = y * s, r = s * 0.06;
      g.beginPath();
      g.arc(cx - r, cy - r * 0.3, r, Math.PI, 0);
      g.arc(cx + r, cy - r * 0.3, r, Math.PI, 0);
      g.lineTo(cx, cy + r * 1.8);
      g.closePath();
      g.fill();
    }
  }, tile),

  stars: (bg, fg, tile = 0.4) => make(128, (g, s) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    g.fillStyle = fg;
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, r = s * (i % 2 ? 0.045 : 0.11);
        g.lineTo(x * s + r * Math.cos(a), y * s + r * Math.sin(a));
      }
      g.fill();
    }
  }, tile),

  tiles: (bg, line, tile = 0.3) => make(128, (g, s) => {
    g.fillStyle = line; g.fillRect(0, 0, s, s);
    g.fillStyle = bg; g.fillRect(s * 0.04, s * 0.04, s * 0.92, s * 0.92);
  }, tile),

  checker: (a, b, tile = 0.5) => make(128, (g, s) => {
    g.fillStyle = a; g.fillRect(0, 0, s, s);
    g.fillStyle = b; g.fillRect(0, 0, s / 2, s / 2); g.fillRect(s / 2, s / 2, s / 2, s / 2);
  }, tile),

  planks: (a, b, tile = 1, vertical = false) => make(256, (g, s) => {
    const n = 4, w = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? a : b;
      if (vertical) g.fillRect(i * w, 0, w, s); else g.fillRect(0, i * w, s, w);
      g.fillStyle = 'rgba(0,0,0,.16)';
      const seam = (i * 97) % s;
      if (vertical) { g.fillRect(i * w, 0, 2, s); g.fillRect(i * w, seam, w, 2); }
      else { g.fillRect(0, i * w, s, 2); g.fillRect(seam, i * w, 2, w); }
    }
  }, tile),

  shingles: (a, b) => make(128, (g, s) => {
    g.fillStyle = b; g.fillRect(0, 0, s, s);
    g.fillStyle = a;
    for (let row = 0; row < 2; row++) {
      for (let i = -1; i < 3; i++) {
        const cx = (i + (row ? 0.5 : 0)) * s / 2, cy = row * s / 2;
        g.beginPath(); g.ellipse(cx + s / 4, cy + s * 0.18, s / 4 - 3, s * 0.3, 0, 0, Math.PI * 2); g.fill();
      }
    }
  }, 1),
};
