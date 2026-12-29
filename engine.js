/* Synchronos — moteur de jeu (pur, sans DOM).
   Port JS du moteur Kotlin (ResolutionEngine / Card / Placement) + niveaux en données. */

const QUARTERS = 6;

/* ---------- Niveaux ----------
   needle  : index du quartier de départ (l'aiguille)
   noLimit : symbole ∞ au centre = pas de plafond à 24
   quarters[i].rules : règles propres au quartier i
     { type:'count', n:1, color:'solar' }  -> exactement n cartes (toutes de cette couleur si color) */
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
  return '';
}

const ruleLabel = (r) => r.type === 'count' ? `${r.n}×${r.color ? ' ' + COLOR_GLYPH[r.color] : ''}`
  : r.type === 'range' ? `${r.min}·${r.max}`
  : r.type === 'first' ? (r.n === 1 ? '1re' : r.n + 'e')
  : r.type === 'target' ? `◎ ${r.v}`
  : r.type === 'forbid' ? `✕ ${r.values[0]}-${r.values[r.values.length - 1]}`
  : `${COLOR_GLYPH.solar}+${COLOR_GLYPH.lunar}`;

/* Quartier imposé pour la prochaine carte (placed = nombre déjà posé), ou null si libre. */
function forcedQuarter(level, needle, placed) {
  const p = level.quarters.findIndex((q) => q.rules.some((r) => r.type === 'first' && r.n === placed + 1));
  return p < 0 ? null : (needle + p) % QUARTERS;
}

/* La carte (valeur) peut-elle aller sur le quartier qi ? (quartier imposé et cartes interdites) */
function canPlaceOn(level, needle, placed, value, qi) {
  const forced = forcedQuarter(level, needle, placed);
  if (forced !== null && qi !== forced) return false;
  const rules = level.quarters[(qi - needle + QUARTERS) % QUARTERS].rules;
  return !rules.some((r) => r.type === 'forbid' && r.values.includes(value));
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

  const checks = [];

  const empty = order.filter((i) => quarters[i].cards.length === 0);
  checks.push({
    id: 'filled', ok: empty.length === 0,
    label: 'Au moins 1 carte devant chaque quartier',
    detail: empty.length ? `Quartier${empty.length > 1 ? 's' : ''} vide${empty.length > 1 ? 's' : ''} : n°${empty.map(pos).join(', n°')}` : '',
    quarters: empty,
  });

  const bad = [];
  for (let k = 1; k < QUARTERS; k++)
    if (quarters[order[k]].sum < quarters[order[k - 1]].sum) bad.push(order[k]);
  checks.push({
    id: 'order', ok: bad.length === 0,
    label: 'Valeurs croissantes dans le sens horaire, depuis l’aiguille',
    detail: bad.length ? bad.map((i) => `n°${pos(i)} (${quarters[i].sum}) est plus petit que n°${pos(i) - 1} (${quarters[order[pos(i) - 2]].sum})`).join(' ; ') : '',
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
      } else if (r.type === 'pair') {
        ok = cs.length === 2 && cs[0].card.color !== cs[1].card.color;
        detail = cs.length !== 2 ? many : 'Deux cartes de la même couleur';
      }
      checks.push({ id: `rule-${i}`, ok, label: `Quartier n°${pos(i)} : ${describeRule(r).toLowerCase()}`, detail: ok ? '' : detail, quarters: [i] });
    });
  });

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

function newGameNode(order, levelId, attempt, bonus) {
  const d = dealIds(order);
  return {
    phase: 'discussion', levelId, attempt, bonus: bonus || 0, order,
    hands: d.hands, reserve: d.reserve,
    played: Object.fromEntries(order.map((u) => [u, 0])),
    lotB: false, starter: null, turn: null, placements: [], faceUsed: 0, success: null,
  };
}
