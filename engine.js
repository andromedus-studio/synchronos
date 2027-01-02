/* Synchronos — moteur de jeu (pur, sans DOM).
   Port JS du moteur Kotlin (ResolutionEngine / Card / Placement) + niveaux en données. */

const QUARTERS = 6;

/* ---------- Niveaux ----------
   needle  : index du quartier de départ (l'aiguille)
   noLimit : symbole ∞ au centre = pas de plafond à 24
   quarters[i].rules : règles propres au quartier i
     { type:'count', n:1, color:'solar' }  -> exactement n cartes (toutes de cette couleur si color)
   turnable  : les joueurs tournent le plateau avant la pose (l'aiguille reste au nord)
   perQuarter: règle du centre « exactement n cartes devant chaque quartier » (chapitres V et VI)
   diff      : c'est l'écart (plus grande - plus petite) de chaque quartier qui doit monter (chapitre VI) ;
               toutes les autres règles continuent de porter sur la somme */
const LEVELS = [
  {
    id: '1-1',
    chapter: 'Éveil', chapterNo: 'I', clock: 1,
    title: 'Éveil I · Horloge 1',
    theme: 'nuit',
    needle: 0,                 // quartier de départ par défaut (modifiable dans le menu)
    noLimit: true,
    quarters: [
      { rules: [{ type: 'count', n: 1, color: 'solar' }] },
      { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] },
      { rules: [{ type: 'count', n: 3 }] },
    ],
  },
  {
    id: '1-2', chapter: 'Éveil', chapterNo: 'I', clock: 2, title: 'Éveil I · Horloge 2',
    theme: 'mirage', needle: 0, noLimit: true,
    quarters: [
      { rules: [] }, { rules: [] },
      { rules: [{ type: 'range', min: 8, max: 12 }] },
      { rules: [{ type: 'count', n: 3 }] },
      { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '1-3', chapter: 'Éveil', chapterNo: 'I', clock: 3, title: 'Éveil I · Horloge 3',
    theme: 'tempete', needle: 0, noLimit: true,
    quarters: [
      { rules: [] },
      { rules: [{ type: 'first', n: 2 }] },
      { rules: [{ type: 'first', n: 1 }] },
      { rules: [] }, { rules: [] },
      { rules: [{ type: 'range', min: 20, max: 30 }] },
    ],
  },
  {
    id: '1-4', chapter: 'Éveil', chapterNo: 'I', clock: 4, title: 'Éveil I · Horloge 4 · Boss',
    theme: 'boss', boss: true, needle: 0, noLimit: false,   // à partir d'ici : 24 maximum par quartier
    quarters: [
      { rules: [{ type: 'target', v: 6 }] },
      { rules: [] }, { rules: [] },
      { rules: [{ type: 'pair' }] },
      { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '2-1', chapter: 'Interdit', chapterNo: 'II', clock: 1, title: 'Interdit II · Horloge 1',
    theme: 'sapins', needle: 0, noLimit: false,
    quarters: [
      { rules: [{ type: 'forbid', values: [1, 2, 3] }] }, { rules: [{ type: 'forbid', values: [1, 2, 3] }] }, { rules: [{ type: 'forbid', values: [1, 2, 3] }] }, { rules: [] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '2-2', chapter: 'Interdit', chapterNo: 'II', clock: 2, title: 'Interdit II · Horloge 2',
    theme: 'lac', needle: 0, noLimit: false,
    quarters: [
      { rules: [] }, { rules: [] }, { rules: [{ type: 'forbid', values: [7, 8, 9] }] }, { rules: [{ type: 'forbid', values: [7, 8, 9] }] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '2-3', chapter: 'Interdit', chapterNo: 'II', clock: 3, title: 'Interdit II · Horloge 3',
    theme: 'sousbois', needle: 0, noLimit: false,
    quarters: [
      { rules: [{ type: 'forbid', values: [1, 2, 3] }] }, { rules: [] }, { rules: [{ type: 'forbid', values: [4, 5, 6] }] }, { rules: [{ type: 'forbid', values: [7, 8, 9] }] }, { rules: [] }, { rules: [{ type: 'forbid', values: [10, 11, 12] }] },
    ],
  },
  {
    id: '2-4', chapter: 'Interdit', chapterNo: 'II', clock: 4, title: 'Interdit II · Horloge 4 · Boss',
    theme: 'arbredor', needle: 0, noLimit: false, boss: true, noFaceUp: true,
    quarters: [
      { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '3-1', chapter: 'Démesure', chapterNo: 'III', clock: 1, title: 'Démesure III · Horloge 1',
    theme: 'marais', needle: 0, noLimit: false, turnable: true,
    quarters: [
      { rules: [] }, { rules: [] }, { rules: [] }, { rules: [{ type: 'max' }] }, { rules: [] }, { rules: [{ type: 'target', v: 20 }] },
    ],
  },
  {
    id: '3-2', chapter: 'Démesure', chapterNo: 'III', clock: 2, title: 'Démesure III · Horloge 2',
    theme: 'nenuphars', needle: 0, noLimit: false, turnable: true,
    quarters: [
      { rules: [{ type: 'min' }] }, { rules: [] }, { rules: [] }, { rules: [{ type: 'min' }] }, { rules: [{ type: 'last' }] }, { rules: [] },
    ],
  },
  {
    id: '3-3', chapter: 'Démesure', chapterNo: 'III', clock: 3, title: 'Démesure III · Horloge 3',
    theme: 'roseaux', needle: 0, noLimit: false, turnable: true,
    quarters: [
      { rules: [] }, { rules: [{ type: 'min' }] }, { rules: [{ type: 'first', n: 1 }, { type: 'first', n: 2 }] }, { rules: [] }, { rules: [] }, { rules: [{ type: 'max' }] },
    ],
  },
  {
    id: '3-4', chapter: 'Démesure', chapterNo: 'III', clock: 4, title: 'Démesure III · Horloge 4 · Boss',
    theme: 'libellule', needle: 0, noLimit: false, turnable: true, boss: true,
    quarters: [
      { rules: [{ type: 'target', v: 6 }] }, { rules: [{ type: 'min', color: 'solar' }] }, { rules: [] }, { rules: [{ type: 'max', color: 'lunar' }] }, { rules: [] }, { rules: [{ type: 'count', n: 2 }] },
    ],
  },
  {
    id: '4-1', chapter: 'Tumulte', chapterNo: 'IV', clock: 1, title: 'Tumulte IV · Horloge 1',
    theme: 'lagon', needle: 0, noLimit: false, turnable: true, order: 'desc',
    quarters: [
      { rules: [{ type: 'first', n: 1 }] }, { rules: [] }, { rules: [] }, { rules: [{ type: 'count', n: 1 }] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '4-2', chapter: 'Tumulte', chapterNo: 'IV', clock: 2, title: 'Tumulte IV · Horloge 2',
    theme: 'corail', needle: 0, noLimit: false, turnable: true, order: 'asc',
    quarters: [
      { rules: [{ type: 'max' }] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [{ type: 'first', n: 1 }] },
    ],
  },
  {
    id: '4-3', chapter: 'Tumulte', chapterNo: 'IV', clock: 3, title: 'Tumulte IV · Horloge 3',
    theme: 'abysses', needle: 0, noLimit: false, turnable: true, order: 'hand',
    quarters: [
      { rules: [{ type: 'forbid', values: [1, 2, 3] }] }, { rules: [] }, { rules: [{ type: 'forbid', values: [1, 2, 3] }] }, { rules: [] }, { rules: [{ type: 'forbid', values: [1, 2, 3] }] }, { rules: [] },
    ],
  },
  {
    id: '4-4', chapter: 'Tumulte', chapterNo: 'IV', clock: 4, title: 'Tumulte IV · Horloge 4 · Boss',
    theme: 'tortue', needle: 0, noLimit: false, turnable: true, order: 'hand', boss: true,
    quarters: [
      { rules: [] }, { rules: [] }, { rules: [{ type: 'target', v: 12 }] }, { rules: [{ type: 'min' }] }, { rules: [{ type: 'max' }] }, { rules: [] },
    ],
  },
  {
    id: '5-1', chapter: 'Quiétude', chapterNo: 'V', clock: 1, title: 'Quiétude V · Horloge 1',
    theme: 'recif', needle: 0, noLimit: false, turnable: true, perQuarter: 2,
    quarters: [
      { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '5-2', chapter: 'Quiétude', chapterNo: 'V', clock: 2, title: 'Quiétude V · Horloge 2',
    theme: 'polypes', needle: 0, noLimit: false, turnable: true, perQuarter: 2,
    quarters: [
      { rules: [{ type: 'min' }] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [{ type: 'target', v: 15 }] }, { rules: [] },
    ],
  },
  {
    id: '5-3', chapter: 'Quiétude', chapterNo: 'V', clock: 3, title: 'Quiétude V · Horloge 3',
    theme: 'gorgones', needle: 0, noLimit: false, turnable: true, perQuarter: 2,
    quarters: [
      { rules: [{ type: 'min' }] }, { rules: [{ type: 'max' }] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '5-4', chapter: 'Quiétude', chapterNo: 'V', clock: 4, title: 'Quiétude V · Horloge 4 · Boss',
    theme: 'corailor', needle: 0, noLimit: false, turnable: true, perQuarter: 2, boss: true,
    quarters: [
      { rules: [{ type: 'first', n: 3 }] }, { rules: [{ type: 'pair' }] }, { rules: [{ type: 'pair' }] }, { rules: [{ type: 'first', n: 2 }] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '6-1', chapter: 'Profondeur', chapterNo: 'VI', clock: 1, title: 'Profondeur VI · Horloge 1',
    theme: 'gouffre', needle: 0, noLimit: false, turnable: true, perQuarter: 2, diff: true,
    quarters: [
      { rules: [{ type: 'max' }] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '6-2', chapter: 'Profondeur', chapterNo: 'VI', clock: 2, title: 'Profondeur VI · Horloge 2',
    theme: 'meduses', needle: 0, noLimit: false, turnable: true, perQuarter: 2, diff: true,
    quarters: [
      { rules: [{ type: 'forbid', values: [1, 2, 3] }] }, { rules: [{ type: 'pair' }] }, { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '6-3', chapter: 'Profondeur', chapterNo: 'VI', clock: 3, title: 'Profondeur VI · Horloge 3',
    theme: 'ballet', needle: 0, noLimit: false, turnable: true, perQuarter: 2, diff: true,
    quarters: [
      { rules: [{ type: 'target', v: 12 }] }, { rules: [] }, { rules: [] }, { rules: [{ type: 'first', n: 2 }, { type: 'first', n: 3 }] }, { rules: [] }, { rules: [] },
    ],
  },
  {
    id: '6-4', chapter: 'Profondeur', chapterNo: 'VI', clock: 4, title: 'Profondeur VI · Horloge 4 · Boss',
    theme: 'meduseor', needle: 0, noLimit: false, turnable: true, perQuarter: 2, diff: true, boss: true,
    quarters: [
      { rules: [{ type: 'max', color: 'lunar' }] }, { rules: [] }, { rules: [] }, { rules: [{ type: 'min', color: 'solar' }] }, { rules: [{ type: 'target', v: 24 }] }, { rules: [] },
    ],
  },

  /* ---- Extension Mirage : l'Oiseau de Sable ----
     bird.start = quartier de départ (compté depuis l'aiguille, 0 = n°1) ; bird.mode : 'never' ne franchit jamais l'aiguille,
     'last' la franchit avec la dernière carte et pas avant. quarters[i].move : + sens horaire, - antihoraire. */
  ...[
    ['M-1', 1, 'tourbillon', 'never', 0, [1, 1, 0, 1, 0, 0]],
    ['M-2', 2, 'perles', 'never', 3, [0, 0, 1, 0, -5, 0]],
    ['M-3', 3, 'vitraux', 'never', 5, [-2, 0, -2, 0, -2, 0]],
    ['M-4', 4, 'oiseaudor', 'last', 2, [-1, -2, -3, 3, 2, 1]],
  ].map(([id, clock, theme, mode, start, moves]) => ({
    id, ext: 'mirage', chapter: 'Mirage', chapterNo: 'M', clock, theme, needle: 0, noLimit: false, boss: clock === 4,
    title: `Mirage · Horloge ${clock}${clock === 4 ? ' · Boss' : ''}`, bird: { start, mode, step: 1 },
    quarters: moves.map((move) => ({ rules: [], move })),
  })),
];

const COLOR_NAME = { solar: 'Solaire', lunar: 'Lunaire' };
const COLOR_GLYPH = { solar: '☀', lunar: '☾' };

function describeRule(r) {
  if (r.type === 'count') {
    const c = r.color ? ` (${COLOR_NAME[r.color]})` : ', sans distinction de couleur';
    return `Exactement ${r.n} carte${r.n > 1 ? 's' : ''}${r.n === 1 && r.color ? ', ' + COLOR_NAME[r.color] : c}`;
  }
  if (r.type === 'range') return `Somme comprise entre ${r.min} et ${r.max}`;
  if (r.type === 'first') return `La ${r.n === 1 ? '1re' : r.n + 'e'} carte de la partie se pose ici`;
  if (r.type === 'target') return `Somme la plus proche de ${r.v} parmi tous les quartiers`;
  if (r.type === 'forbid') return `Cartes ${r.values.join(', ')} interdites`;
  if (r.type === 'pair') return 'Exactement 2 cartes : 1 Solaire et 1 Lunaire';
  if (r.type === 'last') return 'La dernière carte de la partie se pose ici';
  if (r.type === 'max' || r.type === 'min') {
    const which = r.color ? ` ${COLOR_NAME[r.color]}` : '';
    return `La plus ${r.type === 'max' ? 'grande' : 'petite'} carte${which} du groupe doit être ici`;
  }
  return '';
}

const ruleLabel = (r) => r.type === 'count' ? `${r.n}×${r.color ? ' ' + COLOR_GLYPH[r.color] : ''}`
  : r.type === 'range' ? `${r.min}·${r.max}`
  : r.type === 'first' ? (r.n === 1 ? '1re' : r.n + 'e')
  : r.type === 'target' ? `◎ ${r.v}`
  : r.type === 'last' ? 'Dern.'
  : r.type === 'max' ? `▲${r.color ? ' ' + COLOR_GLYPH[r.color] : ''}`
  : r.type === 'min' ? `▼${r.color ? ' ' + COLOR_GLYPH[r.color] : ''}`
  : r.type === 'forbid' ? `✕ ${r.values[0]}-${r.values[r.values.length - 1]}`
  : `${COLOR_GLYPH.solar}+${COLOR_GLYPH.lunar}`;

/* ---------- Oiseau de Sable ---------- */
const BIRD_RULE = {
  never: { icon: '✕', text: 'L’Oiseau de Sable ne doit jamais franchir l’aiguille' },
  last: { icon: '⏱', text: 'L’Oiseau de Sable franchit l’aiguille avec la dernière carte, et pas avant' },
};
const moveLabel = (m) => (m > 0 ? `↻ ${m}` : `↺ ${-m}`);
const describeMove = (m) => `Chaque carte jouée ici déplace l’Oiseau de ${Math.abs(m)} quartier${Math.abs(m) > 1 ? 's' : ''} dans le sens ${m > 0 ? 'horaire' : 'antihoraire'}`;

/* Horloge du jeu de base avec le jeton Renaissance : l'oiseau (2 quartiers) part du quartier de l'aiguille. */
const withRenaissance = (level) => (level.bird ? level : { ...level, renaissance: true, bird: { start: 0, mode: 'last', step: 2 } });
const levelOf = (id, ren) => (ren ? withRenaissance(levelById(id)) : levelById(id));

/* Rejoue les déplacements. total = quartiers parcourus depuis le quartier n°1 (non ramené à 0-5),
   crossed = ordres des cartes qui ont fait franchir l'aiguille, night = face Nuit du jeton Renaissance. */
function birdTrace(level, needle, placements) {
  if (!level.bird) return null;
  let total = level.bird.start, night = !!level.renaissance;
  const crossed = [];
  placements.slice().sort((a, b) => a.order - b.order).forEach((p) => {
    const at = (p.quarter - needle + QUARTERS) % QUARTERS, pos = ((total % QUARTERS) + QUARTERS) % QUARTERS;
    const here = at === pos;
    const move = (level.quarters[at].move || 0) + (here ? level.bird.step : 0);
    if (pos + move < 0 || pos + move >= QUARTERS) crossed.push(p.order);
    total += move;
    if (here && level.renaissance) night = !night;
  });
  return { total, pos: ((total % QUARTERS) + QUARTERS) % QUARTERS, crossed, night };
}
/* l'épreuve est-elle déjà perdue à cause de l'oiseau ? */
const birdFailed = (level, trace) => !!trace && trace.crossed.some((o) => level.bird.mode === 'never' || o < 12);
/* a-t-on le droit de jouer une carte face visible maintenant ? */
function canFaceUp(level, needle, placements) {
  if (level.noFaceUp) return false;
  return !(level.renaissance && birdTrace(level, needle, placements).night);
}

/* Quartier imposé pour la prochaine carte (placed = nombre déjà posé), ou null si libre. */
function forcedQuarter(level, needle, placed) {
  const p = level.quarters.findIndex((q) => q.rules.some((r) => (r.type === 'first' && r.n === placed + 1) || (r.type === 'last' && placed === 11)));
  return p < 0 ? null : (needle + p) % QUARTERS;
}

/* La carte (valeur) peut-elle aller sur le quartier qi ? (quartier imposé et cartes interdites) */
function canPlaceOn(level, needle, placed, value, qi) {
  const forced = forcedQuarter(level, needle, placed);
  if (forced !== null && qi !== forced) return false;
  const rules = level.quarters[(qi - needle + QUARTERS) % QUARTERS].rules;
  return !rules.some((r) => r.type === 'forbid' && r.values.includes(value));
}

/* Plateau tourné de `rot` crans (sens horaire) : les défis changent de place, l'aiguille ne bouge pas. */
function turned(level, rot) {
  if (!level.turnable || !rot) return level;
  return { ...level, quarters: level.quarters.map((_, p) => level.quarters[(p - rot + QUARTERS) % QUARTERS]) };
}

/* Règle au centre de l'aiguille : ordre dans lequel chaque joueur pose ses propres cartes. */
const ORDERS = {
  desc: { label: '12→1', text: 'Chaque joueur pose ses cartes de la plus grande à la plus petite' },
  asc: { label: '1→12', text: 'Chaque joueur pose ses cartes de la plus petite à la plus grande' },
  hand: { label: 'G→D', text: 'Chaque joueur pose ses cartes de gauche à droite, dans l’ordre reçu à la donne' },
};

/* La carte peut-elle être jouée maintenant ? (hand = cartes restantes, dans l'ordre de la donne) */
function canPlay(level, hand, cardId) {
  const card = hand.find((c) => c.id === cardId);
  if (!card) return false;
  if (level.order === 'hand') return hand[0].id === cardId;
  if (level.order === 'desc') return hand.every((c) => c.value <= card.value);
  if (level.order === 'asc') return hand.every((c) => c.value >= card.value);
  return true;
}

/* ---------- Cartes ---------- */
function makeDeck() {
  const deck = [];
  for (const color of ['solar', 'lunar'])
    for (let v = 1; v <= 12; v++) deck.push({ id: `${color}_${v}`, color, value: v });
  return deck;
}

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Donne : 12 cartes sur 24. 2 joueurs : 6 chacun (lot de 4 + réserve de 2) ; 3 : 4 ; 4 : 3. */
function deal(nPlayers) {
  const cards = shuffle(makeDeck()).slice(0, 12);
  const per = 12 / nPlayers;
  return Array.from({ length: nPlayers }, (_, i) => {
    const mine = cards.slice(i * per, (i + 1) * per);
    return nPlayers === 2
      ? { hand: mine.slice(0, 4), reserve: mine.slice(4) }
      : { hand: mine, reserve: [] };
  });
}

/* Valeur d'un quartier pour l'ordre croissant : la somme, ou l'écart entre ses cartes (chapitre VI). */
const quarterValue = (level, values) => (!level.diff ? values.reduce((s, v) => s + v, 0) : values.length ? Math.max(...values) - Math.min(...values) : 0);

/* ---------- Résolution ----------
   placements : [{ card, quarter, order, faceUp, owner }] */
function clockwiseOrder(needle) {
  return Array.from({ length: QUARTERS }, (_, k) => (needle + k) % QUARTERS);
}

function evaluate(level, placements) {
  const order = clockwiseOrder(level.needle);
  const pos = (qi) => order.indexOf(qi) + 1; // n° du quartier à partir de l'aiguille
  const quarters = Array.from({ length: QUARTERS }, (_, i) => ({ index: i, cards: [], sum: 0 }));
  placements.slice().sort((a, b) => a.order - b.order).forEach((p) => quarters[p.quarter].cards.push(p));
  quarters.forEach((q) => (q.sum = q.cards.reduce((s, p) => s + p.card.value, 0)));

  /* l'oiseau a franchi l'aiguille au mauvais moment : la partie s'arrête là, rien d'autre n'est jugé */
  if (level.bird) {
    const t = birdTrace(level, level.needle, placements);
    if (birdFailed(level, t)) return { order, quarters, stopped: true, success: false,
      checks: [{ id: 'bird', ok: false, label: BIRD_RULE[level.bird.mode].text, detail: `Aiguille franchie à la carte n°${t.crossed[0]} : partie arrêtée`, quarters: [] }] };
  }

  const checks = [];

  const empty = order.filter((i) => quarters[i].cards.length === 0);
  if (level.perQuarter) {
    const off = order.filter((i) => quarters[i].cards.length !== level.perQuarter);
    checks.push({
      id: 'filled', ok: off.length === 0,
      label: `Exactement ${level.perQuarter} cartes devant chaque quartier`,
      detail: off.map((i) => `n°${pos(i)} : ${quarters[i].cards.length}`).join(' ; '),
      quarters: off,
    });
  } else checks.push({
    id: 'filled', ok: empty.length === 0,
    label: 'Au moins 1 carte devant chaque quartier',
    detail: empty.length ? `Quartier${empty.length > 1 ? 's' : ''} vide${empty.length > 1 ? 's' : ''} : n°${empty.map(pos).join(', n°')}` : '',
    quarters: empty,
  });

  quarters.forEach((q) => (q.value = quarterValue(level, q.cards.map((p) => p.card.value))));
  const bad = [];
  for (let k = 1; k < QUARTERS; k++)
    if (quarters[order[k]].value < quarters[order[k - 1]].value) bad.push(order[k]);
  checks.push({
    id: 'order', ok: bad.length === 0,
    label: `${level.diff ? 'Différences' : 'Valeurs'} croissantes dans le sens horaire, depuis l’aiguille`,
    detail: bad.length ? bad.map((i) => `n°${pos(i)} (${quarters[i].value}) est plus petit que n°${pos(i) - 1} (${quarters[order[pos(i) - 2]].value})`).join(' ; ') : '',
    quarters: bad,
  });

  if (!level.noLimit) {
    const over = order.filter((i) => quarters[i].sum > 24);
    checks.push({
      id: 'limit', ok: over.length === 0,
      label: 'Chaque quartier vaut 24 au maximum',
      detail: over.length ? over.map((i) => `n°${pos(i)} = ${quarters[i].sum}`).join(' ; ') : '',
      quarters: over,
    });
  }

  // « la plus petite / grande du groupe » : parmi les 12 cartes de la donne (toutes posées à la fin)
  const group = placements.map((p) => p.card);
  const values = (color) => group.filter((c) => !color || c.color === color).map((c) => c.value).sort((a, b) => a - b);
  // plusieurs quartiers « plus petite » sans couleur : ils se partagent les plus petites cartes
  const minSpots = level.quarters.map((qd, p) => ({ p, hit: qd.rules.some((r) => r.type === 'min' && !r.color) })).filter((x) => x.hit);
  const lows = minSpots.map((x) => Math.min(...quarters[(level.needle + x.p) % QUARTERS].cards.map((c) => c.card.value))).sort((a, b) => a - b);
  const lowest = values().slice(0, minSpots.length);
  const lowsOk = lows.every((v, k) => v === lowest[k]);

  // les règles de quartier sont rangées par POSITION depuis l'aiguille (0 = quartier de l'aiguille, 5 = final)
  level.quarters.forEach((qd, p) => {
    const i = (level.needle + p) % QUARTERS;
    (qd.rules || []).forEach((r) => {
      const q = quarters[i], cs = q.cards, many = `${cs.length} carte${cs.length > 1 ? 's' : ''} posée${cs.length > 1 ? 's' : ''}`;
      let ok = true, detail = '';
      if (r.type === 'count') {
        const okCount = cs.length === r.n, okColor = !r.color || cs.every((c) => c.card.color === r.color);
        ok = okCount && okColor;
        detail = !okCount ? many : !okColor ? `Carte ${COLOR_NAME[r.color === 'solar' ? 'lunar' : 'solar']} présente` : '';
      } else if (r.type === 'range') {
        ok = q.sum >= r.min && q.sum <= r.max; detail = `Somme : ${q.sum}`;
      } else if (r.type === 'first') {
        ok = cs.some((c) => c.order === r.n); detail = 'Posée ailleurs';
      } else if (r.type === 'target') {
        const d = Math.abs(q.sum - r.v), closer = quarters.filter((o) => o.index !== i && Math.abs(o.sum - r.v) < d);   // égalité admise
        ok = !closer.length; detail = `Somme : ${q.sum}${closer.length ? ` (${closer.map((o) => `n°${pos(o.index)} = ${o.sum}`).join(', ')} plus proche)` : ''}`;
      } else if (r.type === 'forbid') {
        const bad = cs.filter((c) => r.values.includes(c.card.value));
        ok = !bad.length; detail = `Carte interdite : ${bad.map((c) => c.card.value).join(', ')}`;
      } else if (r.type === 'last') {
        ok = cs.some((c) => c.order === 12); detail = 'Posée ailleurs';
      } else if (r.type === 'max' || r.type === 'min') {
        const vs = values(r.color), want = r.type === 'max' ? vs[vs.length - 1] : vs[0];
        if (r.type === 'min' && !r.color && minSpots.length > 1) {
          ok = lowsOk; detail = `Les ${minSpots.length} quartiers « ▼ » doivent contenir les cartes ${lowest.join(' et ')}`;
        } else {
          ok = !vs.length || cs.some((c) => c.card.value === want && (!r.color || c.card.color === r.color));
          detail = `Attendu : ${want}${r.color ? ' ' + COLOR_NAME[r.color] : ''}`;
        }
      } else if (r.type === 'pair') {
        ok = cs.length === 2 && cs[0].card.color !== cs[1].card.color;
        detail = cs.length !== 2 ? many : 'Deux cartes de la même couleur';
      }
      checks.push({ id: `rule-${i}-${r.type}${r.n || ''}`, ok, label: `Quartier n°${pos(i)} : ${describeRule(r).toLowerCase()}`, detail: ok ? '' : detail, quarters: [i] });
    });
  });

  if (level.bird) {
    const t = birdTrace(level, level.needle, placements);
    const ok = level.bird.mode === 'never' || t.crossed.includes(12);
    checks.push({ id: 'bird', ok, label: BIRD_RULE[level.bird.mode].text,
      detail: ok ? '' : 'La dernière carte ne l’a pas fait franchir', quarters: [] });
  }

  return { order, quarters, checks, success: checks.every((c) => c.ok) };
}

/* Exemple du livret (Éveil I, horloge 1) : valeurs 3 · 8 · 11 · 11 · 20 · 24.
   NB : le test Kotlin utilisait deux fois le 8 Lunaire ; ici toutes les cartes sont distinctes. */
function bookExample() {
  const c = (color, v) => ({ id: `${color}_${v}`, color, value: v });
  const rows = [
    [c('solar', 3), 0], [c('lunar', 8), 1], [c('lunar', 11), 2], [c('solar', 11), 3],
    [c('lunar', 12), 4], [c('solar', 8), 4],
    [c('lunar', 10), 5], [c('solar', 9), 5], [c('lunar', 5), 5],
  ];
  return rows.map(([card, quarter], i) => ({ card, quarter, order: i + 1, faceUp: false, owner: 0 }));
}


/* ---------- Utilitaires partagés (réseau / interface) ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Firebase renvoie parfois un objet {0:..,1:..} ou rien du tout à la place d'un tableau */
const arr = (x) => (Array.isArray(x) ? x : x && typeof x === 'object' ? Object.keys(x).sort((a, b) => a - b).map((k) => x[k]) : []);
const cardFromId = (id) => { const [color, v] = String(id).split('_'); return { id, color, value: +v }; };
const levelById = (id) => LEVELS.find((l) => l.id === id) || LEVELS[0];

/* Donne en ligne : identifiants de cartes par joueur (2 joueurs : lot de 4 + réserve de 2). */
function dealIds(order) {
  const cards = shuffle(makeDeck()).slice(0, 12);
  const n = order.length, per = 12 / n, hands = {}, reserve = {};
  order.forEach((u, i) => {
    const mine = cards.slice(i * per, (i + 1) * per).map((c) => c.id);
    if (n === 2) { hands[u] = mine.slice(0, 4); reserve[u] = mine.slice(4); } else { hands[u] = mine; reserve[u] = []; }
  });
  return { hands, reserve };
}

function newGameNode(order, levelId, attempt, bonus, rot, ren) {
  const d = dealIds(order);
  return {
    phase: 'discussion', levelId, attempt, bonus: bonus || 0, rot: rot || 0, ren: ren ? 1 : 0, order,
    hands: d.hands, reserve: d.reserve,
    played: Object.fromEntries(order.map((u) => [u, 0])),
    lotB: false, starter: null, turn: null, placements: [], faceUsed: 0, success: null,
  };
}
