/* Synchronos — musique et ambiance en boucle, réglables dans les paramètres.
   Déposer musique.mp3 et ambiance.mp3 à la racine du dépôt : tant qu'ils manquent, rien n'est joué. */
const Bgm = (() => {
  const TRACKS = { music: { file: 'musique.mp3', volume: 0.45 }, ambient: { file: 'ambiance.mp3', volume: 0.3 } };
  let gesture = false;
  Object.entries(TRACKS).forEach(([k, t]) => {
    t.on = true; t.el = null; t.missing = false;
    try { t.on = localStorage.getItem('synchronos:' + k) !== '0'; } catch { /* stockage indisponible */ }
  });

  function sync() {
    for (const t of Object.values(TRACKS)) {
      if (!t.on || !gesture || document.hidden || t.missing) { t.el?.pause(); continue; }
      if (!t.el) {
        t.el = new Audio(t.file); t.el.loop = true; t.el.volume = t.volume;
        t.el.addEventListener('error', () => { t.missing = true; });
      }
      t.el.play()?.catch(() => { /* lecture refusée : on réessaiera au prochain réglage */ });
    }
  }
  // les navigateurs n'autorisent le son qu'après un premier geste
  ['pointerdown', 'keydown'].forEach((e) => document.addEventListener(e, () => { gesture = true; sync(); }, { once: true, passive: true }));
  document.addEventListener('visibilitychange', sync);

  return {
    isOn: (k) => TRACKS[k].on,
    set(k, on) {
      TRACKS[k].on = on; gesture = true;
      try { localStorage.setItem('synchronos:' + k, on ? '1' : '0'); } catch { /* ignoré */ }
      sync();
    },
  };
})();
