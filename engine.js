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
    needle: 0,                 // quartier de départ par défaut (modifiable dans le menu)
    noLimit: true,
    quarters: [
      { rules: [{ type: 'count', n: 1, color: 'solar' }] },
      { rules: [] }, { rules: [] }, { rules: [] }, { rules: [] },
      { rules: [{ type: 'count', n: 3 }] },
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
  return '';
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
      if (r.type !== 'count') return;
      const cs = quarters[i].cards;
      const okCount = cs.length === r.n;
      const okColor = !r.color || cs.every((p) => p.card.color === r.color);
      checks.push({
        id: `rule-${i}`, ok: okCount && okColor,
        label: `Quartier n°${pos(i)} : ${describeRule(r).toLowerCase()}`,
        detail: !okCount ? `${cs.length} carte${cs.length > 1 ? 's' : ''} posée${cs.length > 1 ? 's' : ''}`
              : !okColor ? `Carte ${COLOR_NAME[r.color === 'solar' ? 'lunar' : 'solar']} présente` : '',
        quarters: [i],
      });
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
