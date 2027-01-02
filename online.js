/* Synchronos — écrans (titre, création, liste, salle d'attente) et actions réseau.
   Dépend de : engine.js, net.js, game.js (state, syncGame, startLocal…). */
const Online = (() => {
  const BASE = 'synchronos/lobbies';
  const db = Net.db, uid = Net.uid, screens = $('#screens');
  const KEY = 'synchronos:pseudo';
  let pseudo = ''; try { pseudo = localStorage.getItem(KEY) || ''; } catch { /* stockage indisponible */ }
  let code = null, unsubLob = null, unsubList = null, flash = '';
  const form = { name: '', max: 4, start: null, ren: false };

  const setView = (v) => { if (v !== 'game') { delete document.body.dataset.ext; delete document.body.dataset.expert; } const changed = document.body.dataset.view !== v; document.body.dataset.view = v; if (changed) Fade.into(document.querySelector(v === 'game' ? '.layout' : '#screens')); $('#who').textContent = pseudo ? '👤 ' + pseudo : ''; };
  const stopList = () => { unsubList?.(); unsubList = null; };
  function show(html, cls = '') {
    stopList();
    const fresh = screens.firstElementChild?.className !== `screen ${cls}`;      // nouvel écran (pas un simple rafraîchissement)
    screens.innerHTML = `<div class="screen ${cls}">${html}</div>`;
    if (fresh && document.body.dataset.view === 'screens') Fade.into(screens);
    setView('screens');
  }
  const savePseudo = (v) => { pseudo = v.trim().slice(0, 16); try { localStorage.setItem(KEY, pseudo); } catch { /* ignoré */ } };
  /* pendules d'un salon : une ligne par chapitre, une pastille par horloge */
  const levelChips = (ids) => CHAPTERS.map((ch) => {
    const mine = arr(ids).filter((id) => ch.clocks.includes(id));
    if (!mine.length) return '';
    return `<div class="chipRow"><span>${chapterTitle(ch)}</span><span class="chips">${mine.map((id) => {
      const boss = levelById(id).boss;
      return `<i class="chip ${boss ? 'boss' : ''}">${ch.clocks.indexOf(id) + 1}${boss ? ' Boss' : ''}</i>`;
    }).join('')}</span></div>`;
  }).join('');
  /* repère d'un salon en mode expert : le petit Oiseau de Sable */
  const expertTag = `<div class="exTag">${birdShadowSvg()}<span>Mode expert</span></div>`;
  /* salons en attente qui ont encore une place */
  const waiting = (all) => Object.entries(all || {}).filter(([, l]) => l && l.meta && l.meta.status === 'waiting' && Net.now() - l.meta.updatedAt < 6 * 3600e3);
  const isOpen = ([, l]) => Object.keys(l.players || {}).length < l.meta.maxPlayers;
  const sortedPlayers = (pm) => Object.entries(pm || {}).map(([u, p]) => ({ uid: u, ...p })).sort((a, b) => a.joinedAt - b.joinedAt || (a.uid < b.uid ? -1 : 1));
  const seg = (k, vals, cur) => `<span class="seg">${vals.map((v) => `<button data-n="form" data-k="${k}" data-v="${v}" class="${cur === v ? 'on' : ''}">${v}</button>`).join('')}</span>`;
  const note = () => flash ? `<div class="warn">${esc(flash)}</div>` : '';

  /* ---------- Compte et progression ---------- */
  function accountHtml() {
    const u = Progress.user;
    const body = u
      ? `<div class="field"><span>☁️ ${esc(u.displayName || u.email || 'Compte Google')}<br><small class="dim">${Progress.syncing ? 'Synchronisation…' : 'Progression sauvegardée sur ton compte'}</small></span><button class="ghost" data-n="logout">Déconnexion</button></div>`
      : Net.mode === 'firebase'
        ? `<button class="btn alt" data-n="login" ${Progress.available ? '' : 'disabled'}>Se connecter avec Google</button><p class="note">Sans compte, la progression reste sur cet appareil.</p>`
        : '<p class="note">Progression sauvegardée sur cet appareil.</p>';
    return body + (Progress.error ? `<div class="warn">${esc(Progress.error)}</div>` : '');
  }
  const countLabel = () => `Chapitres et horloges · ${Progress.count()}/${Progress.total}`;

  /* ---------- Paramètres (fenêtre ouverte depuis l'en-tête, aussi pendant une partie) ---------- */
  const toggle = (k, label, on) => `<div class="field"><span>${label}</span><label class="toggle"><input type="checkbox" data-set="${k}" aria-label="${label}" ${on ? 'checked' : ''}><i></i></label></div>`;
  function openSettings() {
    closeSettings();
    const d = document.createElement('div'); d.id = 'settingsPop';
    d.innerHTML = `<div class="popBox" role="dialog" aria-modal="true" aria-label="Paramètres">
      <h3>Paramètres</h3>
      <div><h4>Profil</h4><div id="account">${accountHtml()}</div></div>
      <div><h4>Son</h4>
        ${toggle('all', 'Son du jeu (tout)', Bgm.isOn('all'))}
        ${toggle('music', 'Musiques (OST)', Bgm.isOn('music'))}
        <div class="field"><span>Volume</span><span class="volBox"><input type="range" class="vol" min="0" max="100" step="5" value="${Bgm.volume()}" aria-label="Volume des musiques"><output>${Bgm.volume()} %</output></span></div>
        ${toggle('ambient', 'Ambiance', Bgm.isOn('ambient'))}
        ${toggle('sfx', 'Sons de la résolution', !Sfx.muted)}</div>
      <button class="btn" type="button" data-n="close">Fermer</button></div>`;
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.closest('[data-n=close]')) return Fade.close(d);
      const n = e.target.closest('[data-n]')?.dataset.n;
      if (n === 'login') Progress.login(); else if (n === 'logout') Progress.logout();
    });
    d.addEventListener('input', (e) => {
      if (!e.target.matches('.vol')) return;
      Bgm.setVolume(e.target.value); e.target.nextElementSibling.textContent = Bgm.volume() + ' %';
    });
    d.addEventListener('change', (e) => {
      const k = e.target.dataset.set; if (!k) return;
      if (k === 'all') return setAllSound(e.target.checked);
      if (k !== 'sfx') return Bgm.set(k, e.target.checked);
      if (Sfx.muted === e.target.checked) Sfx.toggle();
    });
    document.body.append(d); Fade.into(d, 260);
  }
  function closeSettings() { $('#settingsPop')?.remove(); }
  $('#btnSettings').addEventListener('click', openSettings);

  /* ---------- Chapitres ---------- */
  /* « Tu en es là » : la première horloge jouable pas encore réussie (sinon la première). */
  const frontier = () => (LEVELS.find((l) => Progress.isUnlocked(l.id) && !Progress.isDone(l.id)) || LEVELS[0]).id;

  /* pick = false : entraînement local (tout est ouvert) ; pick = true : choix de l'horloge de départ d'un salon */
  function chaptersHtml(pick = false) {
    const here = frontier();
    const shown = CHAPTERS.filter((ch) => !pick || ch.clocks.some((id) => LEVELS.some((l) => l.id === id)));
    const block = (ch) => {
      const n = ch.clocks.filter((id) => Progress.isDone(id)).length;
      return `<section class="chapter ${n === 4 ? 'full' : ''} ${ch.ext ? 'ext' : ''}">
        ${ch.ext ? '<span class="extTag">Extension</span>' : ''}
        <div class="chHead"><b>${ch.ext ? ch.roman : chapterTitle(ch)}</b><span class="dim">${n}/4</span></div>
        <div class="clocks">${ch.clocks.map((id, i) => {
          const lv = LEVELS.find((l) => l.id === id), ok = Progress.isDone(id);
          const ready = !!lv && (!pick || Progress.isUnlocked(id)), sel = pick && form.start === id, p = `${pick ? 's' : 't'}${id}-`;
          const art = lv ? `<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${clockArt(100, lv.theme, p)}</svg>` : '';
          const text = !lv ? 'À venir' : !ready ? '🔒' : ok ? '✓ Réussie' : pick && id === here ? 'Tu en es là' : lv.boss ? 'Boss' : 'Jouer';
          const ex = Progress.isExpert(id);
          return `<div class="tileWrap"><button type="button" class="clockTile ${ok ? 'done' : ''} ${lv && lv.boss ? 'boss' : ''} ${sel ? 'sel' : ''}" data-n="${pick ? 'pick' : 'play'}" data-id="${id}" ${ready ? '' : 'disabled'} ${pick ? `aria-pressed="${sel}"` : ''} aria-label="${chapterTitle(ch)}, horloge ${i + 1}, ${text.replace('🔒', 'verrouillée').replace('✓ ', '')}${ex ? ', validée en mode expert' : ''}">
            ${art}<span class="num">${i + 1}</span><small>${text}</small></button>${ex ? `<span class="exDone" title="Validée avec l’Oiseau">${birdShadowSvg()}</span>` : ''}</div>`;
        }).join('')}</div></section>`;
    };
    /* l'extension à part, en haut ; puis le jeu de base */
    return shown.filter((ch) => ch.ext).map(block).join('') + '<h3 class="baseTitle">Jeu de base</h3>' + shown.filter((ch) => !ch.ext).map(block).join('');
  }
  function showChapters() {
    show(`<button class="back" data-n="title">← Retour</button><h2>Chapitres et horloges</h2>
      <p class="dim" id="progCount">${Progress.count()} / ${Progress.total} horloges réussies</p>
      <p class="note">Toutes les horloges sont ouvertes en partie locale, pour s’entraîner : elle ne compte pas. Les ✓ se gagnent en salon.</p>
      <div id="chapterList" class="list">${chaptersHtml()}</div>`, 'chapters');
  }

  /* mise à jour ciblée (sans recréer l'écran, pour ne pas couper la saisie du pseudo) */
  Progress.onChange(() => {
    const set = (sel, html) => { const e = $(sel); if (e) e.innerHTML = html; };
    set('#account', accountHtml()); set('#btnChapters', countLabel());
    set('#chapterList', chaptersHtml()); set('#progCount', `${Progress.count()} / ${Progress.total} horloges réussies`);
    if ($('.screen.create')) showCreate();
  });

  /* ---------- Titre ---------- */
  function showTitle(msg) {
    teardown(); flash = msg || '';
    const fb = Net.mode === 'firebase';
    show(`
      <button type="button" class="bookBtn" data-n="book" aria-label="Règles du jeu">${Book.icon()}<span>Règles</span></button>
      <div class="hero"><svg class="heroClock" viewBox="0 0 200 200" aria-hidden="true">${clockArt(100, 'nuit', 'h-')}${clockHub(100, false, 'h-')}</svg><img class="heroNeedle" src="needle.svg?v=20261229-1045" alt=""></div>
      <h1>Synchronos</h1>
      <p class="dim">Jeu coopératif de pendules — fan-made d’après <i>Take Time</i></p>
      <div class="box">
        ${note()}
        <label class="lab" for="pseudo">Ton pseudo</label>
        <input id="pseudo" maxlength="16" autocomplete="off" placeholder="Choisis un pseudo" value="${esc(pseudo)}">
        <button class="btn" data-n="create" ${pseudo.length < 2 ? 'disabled' : ''}>Créer un salon</button>
        <div class="joinWrap"><button class="btn" data-n="browse" ${pseudo.length < 2 ? 'disabled' : ''}>Rejoindre un salon</button><span id="openCount" class="openCount" hidden></span></div>
        <p id="openLine" class="openLine" hidden></p>
        <button class="btn alt" data-n="local">Partie locale (test sur cet appareil)</button>
        <p class="note">${fb ? 'Serveur Firebase actif : les salons sont visibles par tous les joueurs.'
          : 'Mode test local : les salons ne sont visibles que dans les onglets de <b>ce navigateur</b>. Pour jouer à distance, renseigne <code>firebase-config.js</code> et héberge la page (GitHub Pages).'}</p>
      </div>
      <button class="btn" id="btnChapters" data-n="chapters">${countLabel()}</button>`, 'title');
    unsubList = db.on(BASE, (all) => {
      const badge = $('#openCount'), line = $('#openLine'); if (!badge || !line) return;
      const n = waiting(all).filter(isOpen).length;
      badge.hidden = line.hidden = !n;
      badge.textContent = n > 99 ? '99+' : n;
      badge.setAttribute('aria-label', `${n} salon${n > 1 ? 's' : ''} ouvert${n > 1 ? 's' : ''}`);
      line.textContent = n > 1 ? `${n} salons cherchent des joueurs` : '1 salon cherche des joueurs';
    });
  }

  /* ---------- Création ---------- */
  function showCreate() {
    if (!form.name) form.name = `Salon de ${pseudo}`;
    if (!form.start || !Progress.isUnlocked(form.start)) form.start = frontier();
    show(`
      <button class="back" data-n="title">← Retour</button>
      <h2>Créer un salon</h2>
      <div class="box">
        <label class="lab" for="rname">Nom du salon</label>
        <input id="rname" maxlength="30" value="${esc(form.name)}">
        <div class="field"><span>Joueurs maximum</span>${seg('max', [2, 3, 4], form.max)}</div>
      </div>
      ${levelById(form.start).ext ? '<p class="note">Mode expert : réservé aux horloges du jeu de base (Mirage a déjà son oiseau).</p>' : expertCard(form.ren, 'id="ren"')}
      <h3 class="pickTitle">Choisis l’horloge de départ</h3>
      <div class="list">${chaptersHtml(true)}</div>
      <div class="openBar"><button class="btn" data-n="open">Ouvrir le salon · ${esc(levelById(form.start).title)}</button></div>`, 'create');
  }

  async function openLobby() {
    // départ choisi, puis les horloges suivantes dans l'ordre
    const ext = !!levelById(form.start).ext, all = LEVELS.filter((l) => !!l.ext === ext).map((l) => l.id), levels = all.slice(Math.max(0, all.indexOf(form.start)));
    const c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
    const now = Net.now();
    await db.set(`${BASE}/${c}`, {
      meta: { name: form.name.trim() || `Salon de ${pseudo}`, host: uid, hostName: pseudo, maxPlayers: form.max, levels, ren: !ext && form.ren && Progress.expertOpen ? 1 : 0, status: 'waiting', createdAt: now, updatedAt: now },
      players: { [uid]: { name: pseudo, joinedAt: now } },
    });
    db.onDisconnectRemove(`${BASE}/${c}`);
    enter(c, true);
  }

  /* ---------- Liste des salons ---------- */
  function showBrowse() {
    show(`<button class="back" data-n="title">← Retour</button><h2>Rejoindre un salon</h2>${note()}<div id="lobbyList" class="list"><p class="dim">Recherche des salons…</p></div>`, 'browse');
    flash = '';
    unsubList = db.on(BASE, (all) => {
      const box = $('#lobbyList'); if (!box) return;
      const rows = waiting(all)
        .sort((a, b) => b[1].meta.createdAt - a[1].meta.createdAt);
      box.innerHTML = rows.length ? rows.map(([c, l]) => {
        const pl = sortedPlayers(l.players), full = pl.length >= l.meta.maxPlayers;
        return `<div class="lobby">
          <div class="lh"><b>${esc(l.meta.name)}</b><span class="dim">code ${esc(c)}</span></div>
          ${l.meta.ren ? expertTag : ''}
          <div class="dim">Hôte : ${esc(l.meta.hostName)} · Joueurs ${pl.length}/${l.meta.maxPlayers} : ${pl.map((p) => esc(p.name)).join(', ')}</div>
          <div class="dim">Départ :</div>${levelChips(arr(l.meta.levels).slice(0, 1))}
          <button class="btn" data-n="join" data-c="${esc(c)}" ${full ? 'disabled' : ''}>${full ? 'Complet' : 'Rejoindre'}</button></div>`;
      }).join('') : `<p class="dim">Aucun salon ouvert pour l’instant. Demande à un ami d’en créer un, ou crée le tien.</p>`;
    });
  }

  async function join(c) {
    const lob = await db.get(`${BASE}/${c}`);
    if (!lob || !lob.meta || lob.meta.status !== 'waiting') { flash = 'Ce salon n’est plus disponible.'; return showBrowse(); }
    const r = await db.tx(`${BASE}/${c}/players`, (cur) => {
      cur = cur || {};
      if (cur[uid]) return cur;
      if (Object.keys(cur).length >= lob.meta.maxPlayers) return undefined;
      let name = pseudo, i = 2; const taken = new Set(Object.values(cur).map((p) => p.name));
      while (taken.has(name)) name = `${pseudo} ${i++}`;
      cur[uid] = { name, joinedAt: Net.now() }; return cur;
    });
    if (!r.committed && !(r.value && r.value[uid])) { flash = 'Ce salon est complet.'; return showBrowse(); }
    db.onDisconnectRemove(`${BASE}/${c}/players/${uid}`);
    enter(c, false);
  }

  /* ---------- Salle d'attente ---------- */
  function enter(c, host) {
    code = c; state.mode = 'online'; state.net = { code: c, isHost: host, lob: null, broken: false, levelIdx: 0 };
    unsubLob?.(); unsubLob = db.on(`${BASE}/${c}`, onLobby);
  }

  function onLobby(lob) {
    if (!code) return;
    if (!lob || !lob.meta) { const host = state.net?.isHost; showTitle(host ? '' : 'Le salon a été fermé par l’hôte.'); return; }
    if (!(lob.players || {})[uid]) { showTitle('Tu n’es plus dans ce salon.'); return; }
    lob.meta.levelsArr = arr(lob.meta.levels);
    state.net.lob = lob;
    if (lob.meta.status === 'playing' && lob.game) { if (document.body.dataset.view !== 'game') setView('game'); syncGame(lob); return; }
    renderRoom(lob);
  }

  function renderRoom(lob) {
    const m = lob.meta, pl = sortedPlayers(lob.players), host = state.net.isHost;
    show(`
      <h2>${esc(m.name)}</h2>
      <p class="dim">Code du salon : <b class="code">${esc(code)}</b> — ${host ? 'partage-le avec tes amis' : 'en attente de l’hôte'}</p>
      <div class="box">
        <div class="field"><span>Hôte</span><b>${esc(m.hostName)}</b></div>
        ${m.ren ? expertTag : ''}
        <div><h3>Horloge de départ</h3>${levelChips(arr(m.levels).slice(0, 1))}<p class="dim" style="font-size:12px;margin:2px 0 0">Puis les suivantes, à chaque réussite.</p></div>
        <div><h3>Joueurs ${pl.length}/${m.maxPlayers}</h3>
          <ul class="plist">${pl.map((p) => `<li><span>${esc(p.name)}${p.uid === m.host ? ' <small class="dim">(hôte)</small>' : ''}${p.uid === uid ? ' <small class="dim">(toi)</small>' : ''}</span>
            ${host && p.uid !== uid ? `<button class="ghost" data-n="kick" data-u="${esc(p.uid)}">Retirer</button>` : ''}</li>`).join('')}</ul></div>
        ${host ? `<button class="btn" data-n="start" ${pl.length < 2 ? 'disabled' : ''}>Valider et lancer la partie</button>
                  ${pl.length < 2 ? '<p class="dim" style="margin:0">Il faut au moins 2 joueurs.</p>' : ''}`
               : '<p class="dim">L’hôte va valider la partie…</p>'}
        <button class="btn alt" data-n="leave">${host ? 'Fermer le salon' : 'Quitter le salon'}</button>
      </div>`, 'room');
  }

  async function startGame() {
    const lob = state.net.lob, order = sortedPlayers(lob.players).map((p) => p.uid);
    if (order.length < 2) return;
    const base = `${BASE}/${code}`;
    await db.update(base, { game: newGameNode(order, arr(lob.meta.levels)[0], 1, 0, 0, lob.meta.ren), 'meta/status': 'playing', 'meta/updatedAt': Net.now() });
  }

  /* ---------- Actions de jeu (transactions sur le nœud « game ») ---------- */
  const gamePath = () => `${BASE}/${code}/game`;

  function claimStart() {
    return db.tx(gamePath(), (g) => {
      if (!g || g.phase !== 'discussion' || g.starter) return undefined;
      g.starter = uid; g.turn = uid; g.phase = 'pose'; return g;
    });
  }

  function playCard(cardId, q, faceUp) {
    return db.tx(gamePath(), (g) => {
      if (!g || g.phase !== 'pose' || g.turn !== uid) return undefined;
      const hand = arr((g.hands || {})[uid]);
      if (!hand.includes(cardId) || !(q >= 0 && q < QUARTERS)) return undefined;
      const order = arr(g.order);
      const lv = turned(levelOf(g.levelId, g.ren), g.rot || 0);
      if (!canPlay(lv, hand.map(cardFromId), cardId)) return undefined;
      if (!canPlaceOn(lv, lv.needle, arr(g.placements).length, cardFromId(cardId).value, q)) return undefined;
      if (!canFaceUp(lv, lv.needle, arr(g.placements).map((p) => ({ quarter: p.q, order: p.o })))) faceUp = false;
      if (faceUp && (g.faceUsed || 0) >= order.length + (g.bonus || 0)) faceUp = false;
      g.hands = g.hands || {}; g.reserve = g.reserve || {}; g.played = g.played || {};
      g.hands[uid] = hand.filter((id) => id !== cardId);
      g.placements = arr(g.placements);
      g.placements.push({ id: cardId, q, f: faceUp ? 1 : 0, u: uid, o: g.placements.length + 1 });
      if (faceUp) g.faceUsed = (g.faceUsed || 0) + 1;
      g.played[uid] = (g.played[uid] || 0) + 1;
      if (order.length === 2 && g.played[uid] === 2 && arr(g.reserve[uid]).length) { g.hands[uid] = g.hands[uid].concat(arr(g.reserve[uid])); g.reserve[uid] = []; }
      const trace = birdTrace(lv, lv.needle, g.placements.map((p) => ({ quarter: p.q, order: p.o })));
      if (g.placements.length >= 12 || birdFailed(lv, trace)) {
        const ev = evaluate(lv, g.placements.map((p) => ({ card: cardFromId(p.id), quarter: p.q, order: p.o, faceUp: !!p.f })));
        g.phase = 'resolution'; g.turn = null; g.success = ev.success;
        g.bonus = ev.success ? 0 : Math.min(3, (g.bonus || 0) + 1);
      } else {
        const i = order.indexOf(uid);
        for (let k = 1; k <= order.length; k++) { const u = order[(i + k) % order.length]; if (arr(g.hands[u]).length) { g.turn = u; break; } }
      }
      return g;
    });
  }

  /* tourner le plateau : n'importe quel joueur, tant que la pose n'a pas commencé */
  function turnBoard(dir) {
    return db.tx(gamePath(), (g) => {
      if (!g || g.phase !== 'discussion') return undefined;
      g.rot = ((g.rot || 0) + dir + QUARTERS) % QUARTERS; return g;
    });
  }

  async function retry(nextLevel) {
    const N = state.net, g = N.lob.game, lv = arr(N.lob.meta.levels);
    const node = nextLevel ? newGameNode(arr(g.order), lv[N.levelIdx + 1], 1, 0, 0, g.ren)
      : newGameNode(arr(g.order), g.levelId, (g.attempt || 1) + 1, g.success ? 0 : g.bonus || 0, g.rot || 0, g.ren);
    await db.set(gamePath(), node);
  }

  /* ---------- Sortie ---------- */
  function teardown() {
    unsubLob?.(); unsubLob = null; code = null;
    state.net = null; state.mode = 'local'; state.runId++; state.key = null; state.phase = 'setup';
  }
  async function leave() {
    const c = code, host = state.net?.isHost;
    teardown();
    try { if (c) await db.remove(host ? `${BASE}/${c}` : `${BASE}/${c}/players/${uid}`); } catch { /* le salon peut déjà avoir disparu */ }
    showTitle();
  }

  /* ---------- Événements ---------- */
  screens.addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]'); if (!b || b.disabled || b.tagName === 'INPUT') return;
    const n = b.dataset.n;
    if (n === 'book') Book.open();
    else if (n === 'create') Fade.go(() => { flash = ''; showCreate(); });
    else if (n === 'browse') Fade.go(showBrowse);
    else if (n === 'local') Fade.go(() => startLocal());
    else if (n === 'chapters') Fade.go(showChapters);
    else if (n === 'play') Fade.go(() => startLocal(b.dataset.id));
    else if (n === 'title') Fade.go(() => showTitle());
    else if (n === 'form') { form[b.dataset.k] = +b.dataset.v; showCreate(); }
    else if (n === 'pick') { form.start = b.dataset.id; const y = scrollY; showCreate(); scrollTo(0, y); }
    else if (n === 'open') openLobby();
    else if (n === 'join') join(b.dataset.c);
    else if (n === 'start') startGame();
    else if (n === 'kick') db.remove(`${BASE}/${code}/players/${b.dataset.u}`);
    else if (n === 'leave') Fade.go(leave);
  });
  screens.addEventListener('input', (e) => {
    if (e.target.id === 'pseudo') {
      savePseudo(e.target.value); $('#who').textContent = pseudo ? '👤 ' + pseudo : '';
      screens.querySelectorAll('[data-n=create],[data-n=browse]').forEach((x) => (x.disabled = pseudo.length < 2));
    }
    if (e.target.id === 'rname') form.name = e.target.value;
    if (e.target.id === 'ren') { form.ren = e.target.checked; e.target.closest('.expert').classList.toggle('on', form.ren); }
  });
  function sendChat(text) {
    if (!code) return;
    const key = Date.now().toString(36).padStart(9, '0') + Math.random().toString(36).slice(2, 5);
    return db.set(`${BASE}/${code}/chat/${key}`, { u: uid, n: pseudo || 'Joueur', t: String(text).slice(0, 200), at: Net.now() });
  }

  return { showTitle, leave, claimStart, turnBoard, playCard, retry, sendChat };
})();
Online.showTitle();
