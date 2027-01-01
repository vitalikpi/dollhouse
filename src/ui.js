// HTML around the 3D view: catalogue, top bar, room buttons, selected-item panel, keyboard shortcuts.
import * as THREE from 'three';
import { ITEMS, CATEGORIES, createItem } from './catalog.js';
import { PRESETS, SKINS, HAIRS } from './figures.js';
import { ROOMS, ROOM_BY_ID } from './house.js';
import { PATTERNS, PALETTE, previewUrl } from './decor.js';
import { SOUND_CREDITS, SOFTWARE_CREDITS } from './credits.js';
import { SEASONS } from './lighting.js';

const $ = s => document.querySelector(s);
const ICON = { Furniture: '🛋️', Kitchen: '🍳', Food: '🍕', Bathroom: '🛁', Decor: '🖼️', Toys: '🧸', Seasonal: '🎄', People: '🧍', Pets: '🐶', Wildlife: '🦔', Garden: '🌳' };
const POSES = [['stand', 'Stand'], ['sit', 'Sit'], ['lie', 'Lie down'], ['wave', 'Wave']];
const TAB_KEY = 'dollhouse3d-tab', HELP_KEY = 'dollhouse3d-help-seen';

const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

export function createUI(world) {
  const { interaction: ix, state, lighting } = world;

  // ---------- catalogue ----------
  const tabsEl = $('#tabs'), grid = $('#grid'), thumbs = {};
  let tab = CATEGORIES.includes(store.get(TAB_KEY)) ? store.get(TAB_KEY) : CATEGORIES[0];

  function renderTabs() {
    tabsEl.innerHTML = CATEGORIES.map(c => `<button class="${c === tab ? 'on' : ''}" data-tab="${c}">${ICON[c]} ${c}</button>`).join('');
  }
  const thumbHtml = id => (thumbs[id] ? `<img src="${thumbs[id]}" alt="" draggable="false">` : '');
  function renderGrid() {
    grid.innerHTML = Object.values(ITEMS).filter(d => d.cat === tab)
      .map(d => `<div class="tile" data-id="${d.id}" title="Drag into the house, or click to add"><div class="thumb">${thumbHtml(d.id)}</div><span>${d.name}</span></div>`)
      .join('');
  }
  tabsEl.addEventListener('click', e => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    tab = b.dataset.tab;
    store.set(TAB_KEY, tab);
    renderTabs();
    renderGrid();
  });
  grid.addEventListener('pointerdown', e => {
    const t = e.target.closest('.tile');
    if (!t || e.button !== 0) return;
    if (e.pointerType === 'touch') return touchTile(t.dataset.id, e);
    e.preventDefault();
    ix.beginNew(t.dataset.id, e);
  });
  // On touch the list must still scroll: a swipe up/down scrolls it (the browser then cancels the
  // pointer), a sideways swipe drags the item out towards the house, and a tap drops it in the room.
  function touchTile(id, down) {
    const start = { clientX: down.clientX, clientY: down.clientY };
    const done = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', done);
    };
    const move = e => {
      if (e.pointerId !== down.pointerId) return;
      const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
      if (Math.hypot(dx, dy) < 10) return;
      done();
      if (Math.abs(dx) > Math.abs(dy)) ix.beginNew(id, start);
    };
    const up = e => {
      if (e.pointerId !== down.pointerId) return;
      done();
      ix.addNew(id);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', done);
  }

  // Thumbnails are rendered once with a small offscreen renderer, current tab first.
  async function makeThumbs() {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(112, 112);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#ffffff', '#b59a72', 2.2));
    const dl = new THREE.DirectionalLight('#ffffff', 2.2);
    dl.position.set(2, 4, 3);
    sc.add(dl);
    const cam = new THREE.PerspectiveCamera(28, 1, 0.01, 100);
    const bbox = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3();
    const dir = new THREE.Vector3(0.6, 0.5, 1).normalize();
    const ids = Object.values(ITEMS).sort((a, b) => (a.cat === tab ? 0 : 1) - (b.cat === tab ? 0 : 1)).map(d => d.id);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i], o = createItem({ type: id });
      sc.add(o);
      o.updateMatrixWorld(true);
      bbox.makeEmpty();
      o.traverse(m => { if (m.isMesh && !m.userData.surface) bbox.expandByObject(m); });
      bbox.getCenter(c);
      bbox.getSize(s);
      cam.position.copy(c).addScaledVector(dir, (s.length() / 2) / Math.sin(THREE.MathUtils.degToRad(14)));
      cam.lookAt(c);
      r.render(sc, cam);
      thumbs[id] = r.domElement.toDataURL('image/png');
      sc.remove(o);
      const slot = grid.querySelector(`.tile[data-id="${id}"] .thumb`);
      if (slot) slot.innerHTML = thumbHtml(id);
      if (i % 6 === 5) await new Promise(res => setTimeout(res));
    }
    r.dispose();
    r.forceContextLoss();
  }

  // ---------- top bar ----------
  const { sound } = world;
  const toggleNight = () => { lighting.setNight(!lighting.night); sound.play(lighting.night ? 'night' : 'day'); };
  const nextSeason = () => { lighting.nextSeason(); sound.play('chime'); };
  // Full screen hides the browser's own bars (Silk, Chrome…); older WebKit needs the prefixed calls.
  const doc = document.documentElement;
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFullscreen = !!(doc.requestFullscreen || doc.webkitRequestFullscreen);
  const toggleFullscreen = () => {
    if (fsElement()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (doc.requestFullscreen || doc.webkitRequestFullscreen).call(doc)?.catch?.(() => {});
  };
  const fsBtn = $('[data-act=fullscreen]');
  fsBtn.hidden = !canFullscreen;
  const markFullscreen = () => { fsBtn.textContent = fsElement() ? '⛶ Exit full screen' : '⛶ Full screen'; };
  document.addEventListener('fullscreenchange', markFullscreen);
  document.addEventListener('webkitfullscreenchange', markFullscreen);
  const act = {
    undo: () => state.undo(),
    night: toggleNight,
    season: nextSeason,
    sound: () => sound.toggleMute(),
    fullscreen: toggleFullscreen,
    clear: () => state.clear(),
    save: () => {
      const blob = new Blob([JSON.stringify(state.exportData(), null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'dollhouse.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    open: () => $('#file').click(),
    help: () => { $('#about').hidden = true; $('#help').hidden = !$('#help').hidden; },
    about: () => { $('#help').hidden = true; $('#about').hidden = !$('#about').hidden; },
  };
  $('#topbar').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) act[b.dataset.act]();
  });
  $('#file').addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { state.load(JSON.parse(await f.text())); } catch { alert("That file doesn't look like a dollhouse save."); }
  });
  $('#help').addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { $('#help').hidden = true; store.set(HELP_KEY, '1'); }
  });
  if (!store.get(HELP_KEY)) $('#help').hidden = false;
  $('#help').addEventListener('click', e => {
    if (e.target.closest('[data-about]')) { e.preventDefault(); act.about(); }
  });

  // ---------- about & credits ----------
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${esc(text)}</a>`;
  $('#about').innerHTML = `<h2>🏠 Dollhouse</h2>
    <p>A 3D dollhouse to decorate and play in. Free and non-commercial, made with love. The code is open source under the
      ${link('https://github.com/vitalikpi/dollhouse/blob/main/LICENSE', 'MIT licence')} on ${link('https://github.com/vitalikpi/dollhouse', 'GitHub')}.</p>
    <h3>🔊 Sounds</h3>
    <p class="credits">Animal sounds come from ${link('https://freesound.org', 'Freesound')}, trimmed and volume-levelled for the game.
      They keep their own licences (not MIT). Thank you to every author!</p>
    <ul>${SOUND_CREDITS.map(c => `<li><b>${esc(c.use)}:</b> ${link(c.url, '“' + c.title + '”')} by ${esc(c.author)}
      <span class="lic">(${link(c.licenseUrl, c.license)})</span></li>`).join('')}</ul>
    <h3>🧩 Software</h3>
    <ul>${SOFTWARE_CREDITS.map(c => `<li>${link(c.url, c.name)} <span class="lic">(${link(c.licenseUrl, c.license)})</span></li>`).join('')}</ul>
    <p class="credits">Everything else (models, patterns, effects and weather sounds) is made in code for this game.
      Full licence texts: ${link('licenses.txt', 'licenses.txt')}.</p>
    <button data-close>Close</button>`;
  $('#about').addEventListener('click', e => { if (e.target.closest('[data-close]')) $('#about').hidden = true; });

  // ---------- rooms bar ----------
  const roomsEl = $('#rooms');
  roomsEl.innerHTML = `<button data-focus="house">🏠 Whole house</button>`
    + ROOMS.map((r, i) => `<span class="room"><button data-focus="${r.id}" title="Key ${i + 1}">${r.name}</button><button class="bulb" data-lamp="${r.id}" title="Light on/off">💡</button></span>`).join('')
    + `<button data-focus="garden">🌳 Garden</button>`;
  const markFocus = () => {
    for (const b of roomsEl.querySelectorAll('[data-focus]')) b.classList.toggle('on', b.dataset.focus === world.focusRoom);
  };
  const focus = id => { world.focus(id); markFocus(); };
  roomsEl.addEventListener('click', e => {
    const f = e.target.closest('[data-focus]');
    if (f) focus(f.dataset.focus);
    const l = e.target.closest('[data-lamp]');
    if (l) { lighting.toggleLamp(l.dataset.lamp); sound.play('click'); }
  });

  function refresh() {
    $('[data-act=undo]').disabled = !state.canUndo;
    $('[data-act=night]').textContent = lighting.night ? '☀️ Day' : '🌙 Night';
    $('[data-act=season]').textContent = SEASONS[lighting.season].name;
    $('[data-act=sound]').textContent = sound.muted ? '🔇 Sound off' : '🔊 Sound';
    for (const b of roomsEl.querySelectorAll('[data-lamp]')) b.classList.toggle('lit', !!lighting.lamps[b.dataset.lamp]);
  }
  state.onChange(refresh);
  lighting.onChange(refresh);
  sound.onChange(refresh);

  // ---------- selected item panel ----------
  const panel = $('#selpanel');
  const swatches = (label, list, cur, key) =>
    `<div class="sp-label">${label}</div><div class="sw">${list.map(c => `<button class="swatch${c === cur ? ' on' : ''}" style="background:${c}" data-k="${key}" data-c="${c}" title="${c}"></button>`).join('')}</div>`;

  function renderPanel(o) {
    if (!o) { panel.hidden = true; return; }
    const u = o.userData, d = u.def;
    let h = `<div class="sp-head"><b>${d.name}</b><button data-a="close" title="Deselect (Esc)">✕</button></div>
      <div class="sp-row">
        <button data-a="rotL" title="Rotate left (Shift+R)">↺ Turn</button><button data-a="rotR" title="Rotate right (R)">↻ Turn</button>
        <button data-a="dup" title="Duplicate (D)">⧉ Copy</button><button data-a="del" class="danger" title="Delete (Backspace)">🗑 Delete</button>
      </div>`;
    if (u.ctl) {
      const p = PRESETS[d.figure];
      h += `<div class="sp-label">Pose</div><div class="sp-row">${POSES.map(([k, l]) => `<button data-pose="${k}" class="${u.pose === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
      h += swatches('Clothes', d.colors, u.color, 'color');
      h += swatches('Skin', SKINS, u.opts?.skin ?? p.skin, 'skin');
      h += swatches('Hair', HAIRS, u.opts?.hairColor ?? p.hairColor, 'hairColor');
    } else if (d.colors.length > 1) {
      h += swatches('Colour', d.colors, u.color, 'color');
    }
    panel.innerHTML = h;
    panel.hidden = false;
  }
  // Decorating panel: pattern and colour for the walls or floor of the room that was tapped.
  let paint = null;
  function renderPaint(t) {
    paint = t;
    const st = world.decor.styles[t.room][t.part];
    panel.innerHTML = `<div class="sp-head"><b>🎨 ${ROOM_BY_ID[t.room].name}</b><button data-a="close" title="Close (Esc)">✕</button></div>
      <div class="sp-row">${[['wall', '🧱 Walls'], ['floor', '🟫 Floor']].map(([k, l]) => `<button data-part="${k}" class="${t.part === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="sp-label">Pattern</div><div class="sw">${PATTERNS[t.part].map(([p, l]) =>
        `<button class="pat${p === st.p ? ' on' : ''}" data-pat="${p}" title="${l}" style="background-image:url(${previewUrl(t.part, p, st.a)})"></button>`).join('')}</div>
      ${swatches('Colour', PALETTE[t.part], st.a, 'paint')}`;
    panel.hidden = false;
  }
  ix.onPaint(renderPaint);

  panel.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (paint && !ix.selected) {
      if (b.dataset.part) return renderPaint({ ...paint, part: b.dataset.part });
      if (b.dataset.pat) { world.decor.set(paint.room, paint.part, { p: b.dataset.pat }); sound.play('sparkle'); return renderPaint(paint); }
      if (b.dataset.k === 'paint') { world.decor.set(paint.room, paint.part, { a: b.dataset.c }); sound.play('sparkle'); return renderPaint(paint); }
    }
    if (b.dataset.a) ({ close: () => ix.select(null), rotL: () => ix.rotate(45), rotR: () => ix.rotate(-45), dup: ix.duplicate, del: ix.remove })[b.dataset.a]();
    else if (b.dataset.pose) ix.setPose(b.dataset.pose);
    else if (b.dataset.k === 'color') ix.rebuild({ color: b.dataset.c });
    else if (b.dataset.k) ix.rebuild({ opts: { [b.dataset.k]: b.dataset.c } });
  });
  ix.onSelect(renderPanel);

  // ---------- keyboard ----------
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea')) return;
    const k = e.key, mod = e.metaKey || e.ctrlKey;
    if (mod && k.toLowerCase() === 'z') { e.preventDefault(); state.undo(); return; }
    if (mod || e.altKey) return;
    const keys = {
      Backspace: ix.remove, Delete: ix.remove, Escape: () => ix.select(null),
      r: () => ix.rotate(-45), R: () => ix.rotate(45), d: ix.duplicate, n: toggleNight, s: nextSeason, m: () => sound.toggleMute(), f: () => canFullscreen && toggleFullscreen(),
      0: () => focus('house'),
    };
    ROOMS.forEach((r, i) => { keys[i + 1] = () => focus(r.id); });
    if (keys[k]) { e.preventDefault(); keys[k](); }
  });

  renderTabs();
  renderGrid();
  markFocus();
  refresh();
  makeThumbs();
}
