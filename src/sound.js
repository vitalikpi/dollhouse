// All the game's sounds. Effects (pop, whoosh, click…) and the seasonal ambience are synthesised with
// Web Audio; animals and the baby play short recorded clips from public/sounds (credited in credits.js).
// Browsers only allow audio after a tap or key press, so nothing is created until then.
const KEY = 'dollhouse3d-sound';

// Which clip an item plays when tapped, and at what speed (small animals share a squeak, sped up).
const ITEM_SOUNDS = {
  dog: ['dog'], cat: ['cat'], guineapig: ['guineapig'], bunny: ['guineapig', 1.3], hamstercage: ['guineapig', 1.6],
  parrot: ['parrot'], hen: ['hen'], pony: ['pony'], mallard: ['duck'], frog: ['frog'], pond: ['frog', 0.9], owl: ['owl'],
  fishbowl: ['bubbles'], aquarium: ['bubbles'], robin: ['robin'], birdhouse: ['robin', 1.1], squirrel: ['squirrel'],
  fox: ['fox'], p_baby: ['baby'],
};
const CLIPS = [...new Set(Object.values(ITEM_SOUNDS).map(([c]) => c))];

export function createSound() {
  let ctx = null, master, sfx, amb, noise, muted = false;
  let scene = { season: 'summer', night: false };
  const loops = {}, listeners = [], clips = {};
  try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* no storage: sound stays on */ }

  // ---------- setup on the first gesture ----------
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = gain(muted ? 0 : 1, ctx.destination);
      sfx = gain(0.5, master);
      amb = gain(0.35, master);
      // Two seconds of white noise, reused by rain, wind and whooshes.
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      buildLoops();
      setScene(scene.season, scene.night);
      // Fetch the recorded clips in the background (about 250 KB); relative URLs work under any sub-path.
      for (const c of CLIPS) {
        clips[c] = fetch(`sounds/${c}.mp3`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).catch(() => null);
      }
    }
    if (ctx.state === 'suspended' && !muted && !document.hidden) ctx.resume();
    return true;
  }
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, ensure, { capture: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (!muted) ctx.resume();
  });

  function gain(v, to) {
    const g = ctx.createGain();
    g.gain.value = v;
    g.connect(to);
    return g;
  }
  const now = () => ctx.currentTime;

  // A single note with a quick attack and exponential fade, optionally sliding in pitch.
  function tone(freq, dur, { type = 'sine', vol = 0.3, to = null, at = 0, out = sfx } = {}) {
    const t = now() + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  // A burst of filtered noise, with the filter sweeping from f0 to f1.
  function hiss(dur, f0, f1, vol = 0.3) {
    const t = now(), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise;
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(sfx);
    s.start(t, Math.random());
    s.stop(t + dur + 0.02);
  }
  const notes = (list, gap, opts) => list.forEach((f, i) => tone(f, opts.dur ?? 0.25, { ...opts, at: i * gap }));

  const EFFECTS = {
    pop: () => tone(380, 0.12, { to: 900, vol: 0.35 }),
    place: () => { tone(200, 0.14, { to: 110, vol: 0.4 }); hiss(0.08, 900, 400, 0.08); },
    pickup: () => tone(480, 0.08, { to: 680, vol: 0.18 }),
    whoosh: () => hiss(0.4, 2200, 260, 0.35),
    click: () => { tone(1900, 0.03, { type: 'square', vol: 0.08 }); tone(1100, 0.04, { type: 'square', vol: 0.06, at: 0.04 }); },
    tick: () => tone(950, 0.05, { type: 'triangle', vol: 0.15 }),
    sparkle: () => notes([1047, 1319, 1568, 2093], 0.055, { vol: 0.12, dur: 0.3 }),
    chime: () => notes([523, 659, 784], 0.11, { type: 'triangle', vol: 0.2, dur: 0.5 }),
    day: () => notes([392, 523, 659], 0.1, { type: 'triangle', vol: 0.18, dur: 0.4 }),
    night: () => notes([659, 523, 392], 0.12, { type: 'triangle', vol: 0.18, dur: 0.5 }),
  };

  // ---------- ambience ----------
  // Continuous layers whose volume fades in and out with the scene.
  function buildLoops() {
    const src = () => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.start(); return s; };
    // Rain: bright noise, gently filtered.
    const rain = gain(0, amb), rf = ctx.createBiquadFilter();
    rf.type = 'bandpass'; rf.frequency.value = 1800; rf.Q.value = 0.4;
    src().connect(rf).connect(rain);
    // Wind: low noise whose filter drifts slowly up and down.
    const wind = gain(0, amb), wf = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    wf.type = 'lowpass'; wf.frequency.value = 450; wf.Q.value = 3;
    lfo.frequency.value = 0.12; depth.gain.value = 250;
    lfo.connect(depth).connect(wf.frequency);
    lfo.start();
    src().connect(wf).connect(wind);
    // Bees: two slightly detuned buzzes, swelling as if they fly past.
    const bees = gain(0, amb), bf = ctx.createBiquadFilter(), swell = ctx.createGain(), slfo = ctx.createOscillator(), sdepth = ctx.createGain();
    bf.type = 'lowpass'; bf.frequency.value = 700;
    swell.gain.value = 0.5;
    slfo.frequency.value = 0.15; sdepth.gain.value = 0.45;
    slfo.connect(sdepth).connect(swell.gain);
    slfo.start();
    for (const f of [170, 176]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = f;
      o.connect(bf);
      o.start();
    }
    bf.connect(swell).connect(bees);
    Object.assign(loops, { rain, wind, bees });
  }

  // Occasional sounds: birdsong by day in spring and summer, crickets on summer nights.
  const chirp = () => {
    const n = 2 + Math.floor(Math.random() * 3), base = 2400 + Math.random() * 900;
    for (let i = 0; i < n; i++) tone(base, 0.09, { to: base * 1.45, vol: 0.05, at: i * 0.13, out: amb });
  };
  const cricket = () => { for (let i = 0; i < 3; i++) tone(4400, 0.035, { vol: 0.035, at: i * 0.06, out: amb }); };
  setInterval(() => {
    if (!ctx || muted || ctx.state !== 'running') return;
    const { season, night } = scene;
    if (!night && (season === 'spring' || season === 'summer') && Math.random() < 0.12) chirp();
    if (night && season === 'summer' && Math.random() < 0.35) cricket();
  }, 400);

  function setScene(season, night) {
    scene = { season, night };
    if (!ctx) return;
    const level = { rain: season === 'autumn' ? 0.35 : 0, wind: season === 'winter' ? (night ? 0.3 : 0.22) : 0, bees: season === 'spring' && !night ? 0.025 : 0 };
    for (const [k, v] of Object.entries(level)) loops[k].gain.setTargetAtTime(v, now(), 0.6);
  }

  return {
    get muted() { return muted; },
    onChange: f => listeners.push(f),
    play(name) {
      if (muted || !ensure() || ctx.state !== 'running') return;
      EFFECTS[name]?.();
    },
    // The animal sound for an item type, if it has one.
    async playItem(type) {
      const s = ITEM_SOUNDS[type];
      if (!s || muted || !ensure() || ctx.state !== 'running') return;
      const buf = await clips[s[0]];
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = (s[1] ?? 1) * (0.95 + Math.random() * 0.1);
      src.connect(sfx);
      src.start();
    },
    setScene,
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch { /* not remembered */ }
      if (ctx) {
        master.gain.setTargetAtTime(muted ? 0 : 1, now(), 0.05);
        if (muted) setTimeout(() => muted && ctx.suspend(), 200); else ctx.resume();
      }
      for (const f of listeners) f();
    },
  };
}
