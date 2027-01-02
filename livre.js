/* Synchronos — fondus entre les écrans et livre des règles.
   Dépend (au moment de l'appel) de : engine.js, clock.js, game.js. */

/* ---------- Fondus ---------- */
const Fade = (() => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let busy = false;
  const root = () => document.querySelector(document.body.dataset.view === 'game' ? '.layout' : '#screens');
  function into(node, ms = 380) {
    if (node && !calm.matches) node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease' });
  }
  /* fondu de sortie, changement, fondu d'entrée */
  async function go(fn) {
    if (busy) return;
    if (calm.matches) return fn();
    busy = true;
    const old = root(), out = old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease', fill: 'forwards' });
    old.style.pointerEvents = 'none';
    try { await new Promise((r) => setTimeout(r, 200)); await fn(); }
    finally { out.cancel(); old.style.pointerEvents = ''; into(root()); busy = false; }
  }
  /* fermeture d'une fenêtre en fondu */
  function close(node) {
    if (!node || calm.matches) return node?.remove();
    node.style.pointerEvents = 'none';
    node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
    setTimeout(() => node.remove(), 180);
  }
  return { into, go, close };
})();

/* ---------- Livre des règles ---------- */
const Book = (() => {
  /* icône : grimoire de cuir, coins de laiton, engrenage et aiguille sur la couverture */
  const icon = () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs><linearGradient id="bkB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7dfa0"/><stop offset=".45" stop-color="#b8863a"/><stop offset="1" stop-color="#6e4a1c"/></linearGradient>
    <linearGradient id="bkL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27466e"/><stop offset="1" stop-color="#0b1630"/></linearGradient></defs>
    <rect x="12" y="8" width="45" height="52" rx="4" fill="#3a2710"/>
    <rect x="13" y="50" width="42" height="8" fill="#f1e3bd"/><path d="M15 52.5h39M15 55h39" stroke="#b39a63" stroke-width=".8"/>
    <rect x="8" y="4" width="46" height="49" rx="4" fill="url(#bkL)" stroke="url(#bkB)" stroke-width="2.5"/>
    <path d="M15 5v47" stroke="url(#bkB)" stroke-width="2"/>
    <path d="M54 4v10L44 4zM54 53V43L44 53z" fill="url(#bkB)"/>
    <circle cx="34.5" cy="28.5" r="12" fill="none" stroke="url(#bkB)" stroke-width="4" stroke-dasharray="4.2 3.33"/>
    <circle cx="34.5" cy="28.5" r="10" fill="#0b1328" stroke="url(#bkB)" stroke-width="2"/>
    <path d="M34.5 19l2.6 9.5h-5.2z" fill="#fff3c4"/><circle cx="34.5" cy="29" r="2.6" fill="url(#bkB)"/></svg>`;

  const card = (id) => `<img class="bkCard" src="${frontSrc(cardFromId(id))}" alt="${cardLabel(cardFromId(id))}">`;
  const badge = (rules) => `<span class="bkBadge">${rules.map(ruleLabel).join(' · ')}</span>`;

  /* un petit cadran du jeu, avec les numéros de quartiers et, au besoin, les badges des défis */
  function miniClock(theme, p, level) {
    const R = 100, at = (r, d) => [R + r * Math.sin((d * Math.PI) / 180), R - r * Math.cos((d * Math.PI) / 180)];
    let s = `<svg class="bkClock" viewBox="-58 -44 316 288" aria-hidden="true">${clockArt(R, theme, p)}${clockHub(R, level ? level.noLimit : false, p, level && level.noFaceUp, level && level.perQuarter)}`;
    s += `<path d="M${R} 24L${R + 6} ${R - 14}H${R - 6}Z" fill="#f7dfa0" stroke="#3a2710"/>`;
    for (let i = 0; i < 6; i++) {
      const [x, y] = at(126, i * 60 + 30), rules = level ? level.quarters[i].rules : [];
      const move = level && level.quarters[i].move;
      const text = move ? moveLabel(move) : rules.length ? rules.map(ruleLabel).join(' ') : String(i + 1), w = rules.length || move ? 18 + text.length * 10 : 30;
      s += `<rect x="${x - w / 2}" y="${y - 15}" width="${w}" height="30" rx="15" fill="#070e1e" stroke="#d9b45b" stroke-width="1.5"/>
        <text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="#f3dc9a" font="700 16px system-ui" style="font:700 16px system-ui">${text}</text>`;
    }
    return s + '</svg>';
  }

  /* exemple du livret, quartier par quartier */
  function exampleRow() {
    const by = Array.from({ length: 6 }, () => []);
    bookExample().forEach((x) => by[x.quarter].push(x.card));
    return `<div class="bkRow">${by.map((cs, i) => `<div class="bkQ"><small>n°${i + 1}</small>${cs.map((c) => card(c.id)).join('')}<b>${cs.reduce((s, c) => s + c.value, 0)}</b></div>`).join('')}</div>`;
  }

  const defi = (rules, title, example) => `<li>${badge(rules)}<div><b>${title}</b><small>${example}</small></div></li>`;

  const PAGES = [
    ['Le but du jeu', () => `
      <p>Synchronos se joue <b>en équipe</b>, de 2 à 4 : tout le monde gagne ou perd ensemble.</p>
      <p>Vous posez <b>12 cartes</b> autour de l’horloge, sans les montrer. Puis on les retourne, quartier par quartier, depuis l’aiguille. Les sommes doivent <b>monter</b>.</p>
      <h4>Exemple réussi · Éveil, horloge 1</h4>
      ${exampleRow()}
      <p class="bkOk">✓ 3 → 8 → 11 → 11 → 20 → 24 : ça ne redescend jamais.</p>
      <p class="dim">Les défis de cette horloge sont aussi respectés : une seule carte Solaire au n°1, trois cartes au n°6.</p>`],

    ['Les cartes', () => `
      <p>Il y a <b>24 cartes</b> : les Solaires ☀ (fond clair) et les Lunaires ☾ (fond sombre), numérotées de 1 à 12.</p>
      <div class="bkCards">${card('solar_1')}${card('solar_12')}${card('lunar_1')}${card('lunar_12')}</div>
      <p>À chaque épreuve, <b>12 cartes</b> sont distribuées au hasard.</p>
      <table class="bkTable"><tr><th>Joueurs</th><th>Chacun reçoit</th></tr>
        <tr><td>2</td><td>4 cartes + 2 en réserve</td></tr><tr><td>3</td><td>4 cartes</td></tr><tr><td>4</td><td>3 cartes</td></tr></table>
      <p>À 2 joueurs, ta réserve reste cachée. Elle rejoint ta main <b>après ta 2e carte posée</b>.</p>`],

    ['L’horloge', () => `
      <p>Elle a <b>6 quartiers</b>, numérotés dans le sens des aiguilles d’une montre <b>à partir de l’aiguille</b>.</p>
      ${miniClock('nuit', 'bk1-')}
      <p><b>Trois règles de base :</b></p>
      <ul><li>au moins <b>1 carte</b> dans chaque quartier ;</li>
      <li>chaque somme est <b>égale ou plus grande</b> que la précédente ;</li>
      <li>un quartier vaut <b>24 au maximum</b> (sauf si le centre affiche ∞).</li></ul>
      <p class="bkOk">✓ 4 · 9 · 9 · 15 · 18 · 22</p>
      <p class="bkNo">✗ 4 · 9 · 8… : le n°3 est plus petit que le n°2.</p>`],

    ['Une épreuve', () => `
      <h4>1 · Discussion</h4>
      <p>Chacun regarde sa main en secret. Décidez d’une stratégie avec 💬, et de qui commence. Dès le chapitre III, tournez le plateau avec ⟲ ⟳.</p>
      <h4>2 · Pose</h4>
      <p>Le premier qui touche <b>« Je commence ! »</b> joue en premier. Le chat se ferme. À ton tour, touche une carte puis un quartier : la pose est immédiate, <b>sans retour</b>.</p>
      <div class="bkCards">${card('solar_5')}<span class="bkArrow">→</span><span class="bkBadge">Quartier n°3</span></div>
      <h4>3 · Résolution</h4>
      <p>Les cartes se retournent depuis l’aiguille, puis chaque condition reçoit ✓ ou ✗. Une seule ✗ et l’épreuve est à refaire.</p>`],

    ['Indices', () => `
      <p>Certaines cartes peuvent être posées <b>face visible</b> pour aider l’équipe.</p>
      <p><b>Appui long 1,5 s</b> sur une carte de ta main : elle brille et sera posée visible. Un nouvel appui long annule.</p>
      <div class="bkCards"><span class="bkGlow">${card('lunar_7')}<i>👁</i></span></div>
      <p>L’équipe a <b>autant d’indices que de joueurs</b>. Chaque défaite en ajoute 1 (jusqu’à 3 de plus). Après une victoire, le bonus repart à zéro.</p>
      <p class="dim">Exemple : à 2 joueurs, après 2 défaites, vous avez 4 indices.</p>
      <p>Les petits engrenages montrent ceux qui restent. <b>Maintiens le gros engrenage</b> pour revoir les cartes que tu as posées.</p>
      <p class="dim">Interdit II, horloge 4 : aucune carte visible.</p>`],

    ['Les défis', () => `
      <p>Chaque horloge ajoute des défis sur certains quartiers. Touche un badge en jeu pour le relire.</p>
      <ul class="bkDefis">
        ${defi([{ type: 'count', n: 3 }], 'Exactement 3 cartes', 'Ex. 2 + 5 + 9')}
        ${defi([{ type: 'count', n: 1, color: 'solar' }], 'Exactement 1 carte, Solaire', 'Un Lunaire seul : raté')}
        ${defi([{ type: 'pair' }], '1 Solaire et 1 Lunaire', 'Deux cartes, pas plus')}
        ${defi([{ type: 'range', min: 8, max: 12 }], 'Somme de 8 à 12', '3 + 7 = 10 ✓')}
        ${defi([{ type: 'target', v: 6 }], 'Le plus près de 6', 'Aucun autre quartier ne doit être plus près. Égalité admise : 5 et 7 se valent.')}
        ${defi([{ type: 'forbid', values: [1, 2, 3] }], 'Cartes interdites', 'Le jeu refuse de poser un 1, 2 ou 3 ici')}
        ${defi([{ type: 'first', n: 1 }], '1re carte de la partie', '« 2e » = la 2e posée. Ce quartier est alors imposé.')}
        ${defi([{ type: 'last' }], 'Dernière carte', 'La 12e va ici')}
      </ul>`],

    ['Plus petite, plus grande', () => `
      <p>« Le groupe », ce sont les <b>12 cartes distribuées</b> à l’équipe.</p>
      <ul class="bkDefis">
        ${defi([{ type: 'max' }], 'La plus grande du groupe', 'D’autres cartes peuvent l’accompagner')}
        ${defi([{ type: 'min' }], 'La plus petite du groupe', 'Même principe')}
        ${defi([{ type: 'max', color: 'lunar' }], 'La plus grande Lunaire', 'La couleur compte')}
      </ul>
      <h4>Exemple</h4>
      <div class="bkCards">${card('solar_2')}${card('lunar_4')}${card('lunar_10')}${card('solar_11')}</div>
      <p>Parmi ces cartes : ▲ attend le <b>11 ☀</b>, ▲ ☾ le <b>10 ☾</b>, ▼ le <b>2 ☀</b>.</p>
      <p class="dim">S’il y a deux quartiers ▼ (Démesure III, horloge 2), ils reçoivent les deux plus petites cartes, une chacun : ici le 2 et le 4.</p>`],

    ['Tourner le plateau', () => `
      <p>À partir du chapitre III, <b>vous choisissez l’orientation des défis</b> pendant la discussion. L’aiguille reste en haut, les défis tournent autour.</p>
      <h4>Démesure III, horloge 1</h4>
      <div class="bkDuo"><figure>${miniClock('marais', 'bk2-', levelById('3-1'))}<figcaption>De départ</figcaption></figure>
      <figure>${miniClock('marais', 'bk3-', turned(levelById('3-1'), 2))}<figcaption>Après 2 ⟳</figcaption></figure></div>
      <p>Ici, ◎ 20 passe du 6e au 2e quartier. Comme les sommes doivent monter, choisissez bien !</p>`],

    ['La règle du centre', () => `
      <p>Au chapitre IV, le centre impose <b>l’ordre dans lequel chacun joue ses propres cartes</b>. Les autres cartes sont grisées.</p>
      <h4><span class="bkBadge">12→1</span> De la plus grande à la plus petite</h4>
      <div class="bkCards">${card('solar_9')}<span class="bkArrow">→</span>${card('lunar_5')}<span class="bkArrow">→</span>${card('solar_2')}</div>
      <h4><span class="bkBadge">1→12</span> De la plus petite à la plus grande</h4>
      <div class="bkCards">${card('solar_2')}<span class="bkArrow">→</span>${card('lunar_5')}<span class="bkArrow">→</span>${card('solar_9')}</div>
      <h4><span class="bkBadge">G→D</span> De gauche à droite</h4>
      <p>Les cartes restent dans l’ordre de la donne : joue toujours celle de gauche.</p>
      <p class="dim">À 2 joueurs, l’ordre porte sur les cartes que tu as en main, réserve comprise une fois arrivée.</p>`],

    ['Deux par quartier', () => `
      <p>Au chapitre V, le centre impose <b>exactement 2 cartes devant chaque quartier</b> : 12 cartes, 6 quartiers.</p>
      ${miniClock('polypes', 'bk5-', levelById('5-2'))}
      <p>C’est jugé à la <b>résolution</b> : rien n’empêche de poser une 3e carte, mais l’épreuve sera alors perdue.</p>
      <p class="dim">Sur cette horloge, il faut aussi la plus petite carte au n°1 et la somme la plus proche de 15 au n°5.</p>`],

    ['La soustraction', () => `
      <p>Au chapitre VI, toujours <b>2 cartes par quartier</b>, mais on ne les additionne plus pour monter : on prend <b>la grande moins la petite</b>.</p>
      <div class="bkCards">${card('lunar_12')}<span class="bkArrow">−</span>${card('solar_8')}<span class="bkArrow">= 4</span></div>
      <p>Depuis l’aiguille, les différences doivent être <b>égales ou plus grandes</b> :</p>
      <p><b>0 · 2 · 4 · 4 · 5 · 9</b></p>
      <p>Les autres défis (◎, 24 maximum…) portent toujours sur la <b>somme</b> : ici 12 + 8 = 20.</p>`],

    ['Mirage : l’Oiseau de Sable', () => `
      <p>L’extension ajoute un oiseau posé sur le cadran. Il avance quand on pose des cartes, et il surveille l’aiguille.</p>
      <div class="bkBird">${birdSvg(1)}</div>
      <ul><li>Une carte jouée <b>devant lui</b> : il avance de 1 dans le sens horaire.</li>
      <li><span class="bkBadge move cw">↻ 1</span> carte jouée ici : sens horaire.</li>
      <li><span class="bkBadge move ccw">↺ 5</span> carte jouée ici : sens antihoraire.</li>
      <li>S’il est sur ce quartier, les deux s’additionnent : ↺ 5 + ↻ 1 = <b>↺ 4</b>.</li></ul>
      ${miniClock('perles', 'bk4-', levelById('M-2'))}
      <p>Une <b>grande ombre orange</b> montre où il vole. S’il franchit l’aiguille au mauvais moment, la partie <b>s’arrête aussitôt</b>.</p>
      <p><b>✕</b> : il ne doit <b>jamais</b> franchir l’aiguille (horloges 1 à 3).</p>
      <p><b>⏱</b> : il la franchit avec la <b>12e carte</b>, et pas avant (horloge 4).</p>
      <p class="dim">Exemple : au n°6, avancer de 1 le fait passer au n°1 : il franchit l’aiguille.</p>`],

    ['Mode expert : Renaissance', () => `
      <p>Réussissez les <b>4 horloges Mirage</b> en salon pour débloquer le mode expert. Coche alors <b>Mode expert</b> (à la création d’un salon ou en partie locale) pour ajouter ce jeton à <b>n’importe quelle horloge du jeu de base</b>.</p>
      <div class="bkCards"><figure class="bkBird">${tokenSvg(true)}</figure><span class="bkArrow">⇄</span><figure class="bkBird">${tokenSvg(false)}</figure></div>
      <ul><li>L’Oiseau part du quartier n°1 et avance de <b>2</b>.</li>
      <li>Il franchit l’aiguille avec la dernière carte, et pas avant.</li>
      <li>Le jeton commence côté <b>Nuit</b> : aucune carte visible.</li>
      <li>Chaque carte jouée devant l’Oiseau le <b>retourne</b>. Côté Jour, les cartes visibles sont permises.</li></ul>
      <p>Le décor suit le jeton : nuit ou plein jour. Une horloge réussie en salon avec ce mode porte un petit oiseau dans le menu.</p>`],

    ['Les chapitres', () => `
      <div class="bkChaps">${[['I', 'Éveil', 'nuit', 'Les bases. Pas de plafond sur les 3 premières horloges.'], ['II', 'Interdit', 'sapins', 'Des cartes interdites, puis aucun indice.'],
        ['III', 'Démesure', 'marais', 'Le plateau tourne ; plus petites et plus grandes.'], ['IV', 'Tumulte', 'lagon', 'La règle du centre impose l’ordre.'], ['V', 'Quiétude', 'polypes', 'Exactement 2 cartes par quartier.'], ['VI', 'Profondeur', 'ballet', 'On soustrait : les différences doivent monter.']]
        .map(([n, name, th, text], i) => `<div><svg viewBox="0 0 200 200" aria-hidden="true">${clockArt(100, th, 'bkc' + i + '-')}</svg><p><b>${n} · ${name}</b><br>${text}</p></div>`).join('')}</div>
      <p>Chaque chapitre compte 4 horloges, la 4e est un <b>boss</b>.</p>
      <p>L’extension <b>Mirage</b> a ses 4 horloges à part, jouables à tout moment.</p>
      <p>Les horloges se débloquent dans l’ordre, en <b>salon</b>. La partie locale sert à s’entraîner et ne compte pas.</p>`],
  ];

  let page = 0, box = null;
  function draw() {
    const [title, body] = PAGES[page];
    box.querySelector('h3').textContent = title;
    const c = box.querySelector('.bkBody');
    c.innerHTML = body(); c.scrollTop = 0; Fade.into(c, 320);
    box.querySelector('.bkNum').textContent = `${page + 1} / ${PAGES.length}`;
    box.querySelector('[data-b=prev]').disabled = page === 0;
    box.querySelector('[data-b=next]').disabled = page === PAGES.length - 1;
  }
  const turn = (d) => { const n = Math.max(0, Math.min(PAGES.length - 1, page + d)); if (n !== page) { page = n; draw(); } };
  function close() { Fade.close(box); box = null; }
  function open() {
    document.getElementById('bookPop')?.remove();
    box = document.createElement('div'); box.id = 'bookPop'; page = 0;
    box.innerHTML = `<div class="bkBox" role="dialog" aria-modal="true" aria-label="Règles du jeu">
      <div class="bkHead"><h3></h3><button type="button" data-b="close" aria-label="Fermer">✕</button></div>
      <div class="bkBody"></div>
      <div class="bkNav"><button type="button" class="btn" data-b="prev" aria-label="Page précédente">←</button><span class="bkNum"></span><button type="button" class="btn" data-b="next" aria-label="Page suivante">→</button></div></div>`;
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-b]')?.dataset.b;
      if (e.target === box || b === 'close') close(); else if (b === 'prev') turn(-1); else if (b === 'next') turn(1);
    });
    let x0 = null, y0 = 0;                                   // glisser du doigt pour tourner la page
    box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    box.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) turn(dx < 0 ? 1 : -1);
    });
    document.body.append(box); draw(); Fade.into(box, 260);
  }
  return { open, icon };
})();
