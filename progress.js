/* Synchronos — progression (horloges réussies) et compte Google.
   Sans compte : sauvegarde sur l'appareil. Avec compte : synchronisée dans synchronos/users/{uid}/progress.
   Dépend de : engine.js (LEVELS), net.js. */
const CHAPTERS = Array.from({ length: 10 }, (_, i) => ({
  no: i + 1,
  roman: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i],
  name: ['Éveil', 'Interdit', 'Démesure', 'Tumulte', 'Quiétude', 'Profondeur'][i] || '',          // compléter les noms au fil des chapitres
  clocks: [1, 2, 3, 4].map((c) => `${i + 1}-${c}`),
}));
/* extension : affichée après le chapitre IV, débloquée à part du jeu de base */
CHAPTERS.splice(4, 0, { ext: true, roman: 'Mirage', name: '', clocks: [1, 2, 3, 4].map((c) => `M-${c}`) });
const chapterTitle = (ch) => (ch.ext ? `Extension ${ch.roman}` : `Chapitre ${ch.roman}${ch.name ? ' · ' + ch.name : ''}`);

const Progress = (() => {
  const GUEST = 'synchronos:progress';
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };
  const drop = (k) => { try { localStorage.removeItem(k); } catch { /* ignoré */ } };
  const path = (id) => `synchronos/users/${id}/progress`;
  const subs = new Set();
  let user = null, done = read(GUEST), auth = null, A = null, error = '', syncing = false;

  const emit = () => subs.forEach((f) => f());
  const key = () => (user ? `${GUEST}:${user.uid}` : GUEST);

  async function push(entries) {
    if (!user || !Object.keys(entries).length) return;
    try { await Net.db.update(path(user.uid), entries); error = ''; }
    catch { error = 'Sauvegarde en ligne impossible (vérifie les règles Firebase). La progression reste sur cet appareil.'; emit(); }
  }

  async function onUser(u) {
    user = u;
    if (!u) { done = read(GUEST); error = ''; return emit(); }
    const guest = read(GUEST);
    done = { ...guest, ...read(key()) };
    write(key(), done); drop(GUEST);               // la progression « invité » passe sur le compte, une seule fois
    syncing = true; emit();
    try {
      const cloud = (await Net.db.get(path(u.uid))) || {};
      if (user !== u) return;
      const missing = Object.fromEntries(Object.entries(done).filter(([id, v]) => !cloud[id] || (v.x && !cloud[id].x)));
      done = { ...done, ...cloud, ...missing }; write(key(), done);
      await push(missing);
    } catch {
      error = 'Lecture de la sauvegarde impossible (vérifie les règles Firebase).';
    }
    syncing = false; emit();
  }

  /* Chargé dès l'ouverture : la fenêtre Google doit s'ouvrir directement au clic (sinon bloquée sur mobile). */
  async function init() {
    if (Net.mode !== 'firebase') return;
    try {
      await Net.db.ready;
      A = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');
      auth = A.getAuth(Net.db.app);
      A.onAuthStateChanged(auth, onUser);
      emit();
    } catch { error = 'Connexion Google indisponible (réseau ?).'; emit(); }
  }

  init();

  return {
    get user() { return user; },
    get available() { return !!auth; },
    get error() { return error; },
    get syncing() { return syncing; },
    isDone: (id) => !!done[id],
    isExpert: (id) => !!done[id]?.x,               // réussie aussi avec l'oiseau (mode expert)
    /* mode expert : débloqué une fois les 4 horloges Mirage réussies */
    mirageCount: () => ['M-1', 'M-2', 'M-3', 'M-4'].filter((id) => done[id]).length,
    get expertOpen() { return this.mirageCount() === 4; },
    /* jouable : déjà réussie (même chez un ami), la première, ou celle qui suit une réussite */
    isUnlocked(id) {
      const ext = id.startsWith('M-'), all = CHAPTERS.filter((c) => !!c.ext === ext).flatMap((c) => c.clocks), i = all.indexOf(id);
      return !!done[id] || i === 0 || (i > 0 && !!done[all[i - 1]]);
    },
    count: () => CHAPTERS.reduce((s, c) => s + c.clocks.filter((id) => done[id]).length, 0),
    total: CHAPTERS.length * 4,
    onChange(f) { subs.add(f); },
    complete(id, expert) {
      if (done[id] && (!expert || done[id].x)) return;
      const entry = { at: done[id]?.at || Date.now(), ...(expert ? { x: 1 } : {}) };
      done = { ...done, [id]: entry }; write(key(), done);
      push({ [id]: entry }); emit();
    },
    async login() {
      if (!auth) return;
      try { error = ''; await A.signInWithPopup(auth, new A.GoogleAuthProvider()); }
      catch (e) {
        const c = e && e.code;
        if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
        error = c === 'auth/unauthorized-domain' ? 'Ce site n’est pas autorisé dans Firebase Authentication (Domaines autorisés).'
          : c === 'auth/operation-not-allowed' || c === 'auth/configuration-not-found' ? 'La connexion Google n’est pas activée dans la console Firebase.'
          : c === 'auth/popup-blocked' ? 'Fenêtre bloquée : autorise les fenêtres pop-up puis réessaie.'
          : 'Connexion impossible. Ouvre la page dans Chrome ou Safari puis réessaie.';
        emit();
      }
    },
    async logout() { if (auth) await A.signOut(auth); },
  };
})();
