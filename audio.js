/* Synchronos — OST en fondu enchaîné, réglables dans les paramètres.
   Thème dans les menus et les salons, P1 à P4 pendant les épreuves (selon la place de la pendule
   dans son chapitre), volume divisé par deux pendant la résolution.
   ambiance.mp3 reste facultatif : tant qu'il manque, rien n'est joué. */
const Bgm = (() => {
  const FILES = {
    theme: 'theme synchronos 1.mp3',
    p1: 'synchronos P1.mp3', p2: 'synchronos P2.mp3', p3: 'synchronos P3.mp3', p4: 'synchronos P4.mp3',
    ambient: 'ambiance.mp3',
  };
  const AMBIENT_VOLUME = 0.3, FADE_MS = 2000, TICK = 50;
  const read = (k, def) => { try { return localStorage.getItem('synchronos:' + k) ?? def; } catch { return def; } };
  const write = (k, v) => { try { localStorage.setItem('synchronos:' + k, v); } catch { /* stockage indisponible */ } };
  const on = { music: read('music', '1') !== '0', ambient: read('ambient', '1') !== '0' };
  let muted = read('muted', '0') === '1';   // coupure générale (icône 🔊 en jeu)
  let volume = Math.min(100, Math.max(0, +read('volume', '50') || 0));
  let blocked = false, scene = 'theme';   // blocked : le navigateur refuse le son avant un premier toucher
  const players = {};   // nom → { el, level (0..1, avancement du fondu), missing }

  function player(name) {
    if (!players[name]) {
      const p = { el: new Audio(), level: 0, missing: false };
      p.el.preload = 'none'; p.el.loop = true; p.el.volume = 0;
      p.el.addEventListener('error', () => { p.missing = true; });
      p.el.src = encodeURI(FILES[name]);
      players[name] = p;
    }
    return players[name];
  }

  /* Deux pistes : A = thème (menus et salons), B = morceau de la pendule, dès qu'on arrive devant elle.
     La piste A reprend là où elle s'était arrêtée au retour au menu. */
  function current() {
    const atClock = typeof state !== 'undefined' && document.body.dataset.view === 'game' && state.level;
    if (!atClock) return { name: 'theme', duck: 1 };
    const n = +String(state.level.id).split('-')[1] || 1;
    return { name: 'p' + ((n - 1) % 4 + 1), duck: state.phase === 'resolution' ? 0.5 : 1 };
  }

  function play(p) {
    if (!p.el.paused || p.starting || blocked) return;
    p.starting = true;
    Promise.resolve(p.el.play())
      .catch((e) => { if (e && e.name === 'NotAllowedError') blocked = true; })
      .finally(() => { p.starting = false; });
  }

  let duckNow = 1;
  function tick() {
    if (document.hidden) { Object.values(players).forEach((p) => p.el.pause()); return; }
    if (muted) { Object.values(players).forEach((p) => { p.level = 0; p.el.volume = 0; p.el.pause(); }); return; }
    const { name, duck } = current();
    if (name !== scene) {                       // nouvelle épreuve : le morceau repart du début
      const p = players[name];
      if (p && name !== 'theme' && p.level === 0) p.el.currentTime = 0;
      scene = name;
    }
    const step = TICK / FADE_MS;
    duckNow += Math.max(-step, Math.min(step, duck - duckNow));
    if (on.music) player(name);
    if (on.ambient) player('ambient');
    for (const [k, p] of Object.entries(players)) {
      const wanted = !p.missing && (k === 'ambient' ? on.ambient : on.music && k === name);
      p.level = wanted ? (p.el.paused ? p.level : Math.min(1, p.level + step)) : Math.max(0, p.level - step);
      const max = k === 'ambient' ? AMBIENT_VOLUME : (volume / 100) * duckNow;
      p.el.volume = Math.max(0, Math.min(1, p.level * max));
      if (wanted) play(p); else if (p.level === 0) p.el.pause();
    }
  }
  setInterval(tick, TICK);

  /* On lance dès l'ouverture (accepté par l'application installée). Dans un onglet, le navigateur
     peut refuser : on recommence alors au premier toucher ou clic. */
  const unlock = () => { blocked = false; tick(); };
  ['pointerup', 'click', 'keydown'].forEach((e) => document.addEventListener(e, unlock, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', tick);
  tick();

  return {
    isOn: (k) => on[k],
    set(k, v) { on[k] = v; blocked = false; write(k, v ? '1' : '0'); tick(); },
    volume: () => volume,
    muted: () => muted,
    setMuted(v) { muted = !!v; blocked = false; write('muted', muted ? '1' : '0'); tick(); },
    setVolume(v) { volume = Math.min(100, Math.max(0, +v || 0)); write('volume', volume); tick(); },
  };
})();
