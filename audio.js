/* Synchronos — OST en fondu enchaîné, réglables dans les paramètres.
   Thème dans les menus et les salons, P1 à P4 pendant les épreuves (selon la place de la pendule
   dans son chapitre), volume divisé par deux pendant la résolution.
   Mirage et mode expert : les quatre morceaux « -1 » s'enchaînent, en commençant par celui de la
   place de la pendule.
   ambiance.mp3 reste facultatif : tant qu'il manque, rien n'est joué. */
const Bgm = (() => {
  const FILES = {
    theme: 'theme synchronos 1.mp3',
    p1: 'synchronos P1.mp3', p2: 'synchronos P2.mp3', p3: 'synchronos P3.mp3', p4: 'synchronos P4.mp3',
    x1: 'synchronos P1-1.mp3', x2: 'synchronos P2-1.mp3', x3: 'synchronos p3-1.mp3', x4: 'synchronos p4-1.mp3',
    ambient: 'ambiance.mp3',
  };
  const AMBIENT_VOLUME = 0.3, FADE_MS = 2000, TICK = 50;
  const read = (k, def) => { try { return localStorage.getItem('synchronos:' + k) ?? def; } catch { return def; } };
  const write = (k, v) => { try { localStorage.setItem('synchronos:' + k, v); } catch { /* stockage indisponible */ } };
  const on = { all: read('all', '1') !== '0', music: read('music', '1') !== '0', ambient: read('ambient', '1') !== '0' };
  let volume = Math.min(100, Math.max(0, +read('volume', '50') || 0));
  let gesture = false, scene = 'theme';
  const players = {};   // nom → { el, level (0..1, avancement du fondu), missing }
  const list = { clock: null, i: 0 };   // enchaînement Mirage / expert : pendule en cours, morceau en cours

  function player(name) {
    if (!players[name]) {
      const p = { el: new Audio(), level: 0, missing: false };
      p.el.preload = 'auto'; p.el.loop = name[0] !== 'x'; p.el.volume = 0;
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
    const place = (n - 1) % 4, duck = state.phase === 'resolution' ? 0.5 : 1;
    if (state.level.ext || state.ren) {
      const clock = state.level.id + (state.ren ? '+' : '');
      if (list.clock !== clock) { list.clock = clock; list.i = place; }
      else if (players['x' + (list.i + 1)]?.el.ended) list.i = (list.i + 1) % 4;    // morceau fini : le suivant
      for (let k = 0; k < 4; k++) {                                                // un fichier absent est sauté
        const i = (list.i + k) % 4;
        if (!players['x' + (i + 1)]?.missing) { list.i = i; return { name: 'x' + (i + 1), duck }; }
      }
    }
    return { name: 'p' + (place + 1), duck };
  }

  const play = (p) => { if (p.el.paused) p.el.play()?.catch(() => { /* refusé : nouvel essai au prochain toucher */ }); };

  let duckNow = 1;
  function tick() {
    if (!on.all || document.hidden) { Object.values(players).forEach((p) => p.el.pause()); return; }
    if (!gesture) return;                       // ne pas couper l'essai de lecture en cours à l'ouverture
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
      p.level = wanted ? Math.min(1, p.level + step) : Math.max(0, p.level - step);
      const max = k === 'ambient' ? AMBIENT_VOLUME : (volume / 100) * duckNow;
      p.el.volume = Math.max(0, Math.min(1, p.level * max));
      if (wanted) play(p); else if (p.level === 0) p.el.pause();
    }
  }
  setInterval(tick, TICK);

  // les navigateurs n'autorisent le son qu'après un premier toucher (relâché) ou clic
  ['pointerup', 'click', 'keydown'].forEach((e) => document.addEventListener(e, () => { gesture = true; tick(); }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', tick);

  /* Lance le thème. Répond false si le navigateur exige d'abord un toucher. */
  function start() {
    if (!on.all || !on.music) return Promise.resolve(true);
    const playing = player('theme').el.play();
    if (!playing) return Promise.resolve(true);
    const result = playing.then(() => { gesture = true; tick(); return true; }, (e) => e.name !== 'NotAllowedError');
    // toujours en chargement au bout d'1,5 s : le son est autorisé, il arrivera tout seul
    return Promise.race([result, new Promise((ok) => setTimeout(() => ok(true), 1500))]);
  }

  return {
    start,
    isOn: (k) => on[k],
    set(k, v) { on[k] = v; gesture = true; write(k, v ? '1' : '0'); tick(); },
    volume: () => volume,
    setVolume(v) { volume = Math.min(100, Math.max(0, +v || 0)); write('volume', volume); tick(); },
  };
})();

/* Son des boutons de sable (les boutons jaunes). Coupé par « Son du jeu (tout) ». */
(() => {
  const tap = new Audio('touche%20sable.mp3');
  tap.preload = 'auto';
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('.btn:not(.alt)');
    if (!b || b.disabled || !Bgm.isOn('all')) return;
    tap.currentTime = 0; tap.play()?.catch(() => { /* fichier absent ou son refusé */ });
  }, { capture: true });
})();
