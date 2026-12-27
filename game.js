/* Synchronos — plateau + déroulement d'une épreuve (Discussion → Pose → Résolution).
   Deux modes : 'local' (un seul appareil) et 'online' (état synchronisé par online.js). */

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const pad2 = (n) => String(n).padStart(2, '0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const frontSrc = (c) => `card_${c.color}_${pad2(c.value)}.webp`;
const backSrc = (color) => `card_back_${color}.webp`;
const cardLabel = (c) => `${COLOR_GLYPH[c.color]} ${c.value}`;

/* Aiguille (needle.webp 189×598) : pivot = boucle, à 49,8 % / 80,1 % */
const NEEDLE = { fx: 94.1 / 189, fy: 479 / 598, ratio: 189 / 598, tipToPivot: 0.30 };

const state = {
  mode: 'local',                // local | online
  phase: 'setup',               // setup | discussion | pose | resolution | result
  level: LEVELS[0],
  nPlayers: 2, cover: false, rappel: 2, bonus: 0, attempts: 0, offset: 30, needle: 0,
  players: [], placements: [], starter: 0, cur: 0, me: 0, cards: {},
  selected: null, pending: null, pendingFace: false, faceUsed: 0, lotB: false, handShown: true,
  revealed: new Set(), sums: Array(QUARTERS).fill(null), qstat: Array(QUARTERS).fill(null),
  active: null, needleAngle: 0, result: null, badQuarters: null, demo: false,
  runId: 0, key: null, animStarted: false,
  net: null,                    // { code, isHost, lob } en ligne
};

const mineIdx = () => (state.mode === 'online' ? state.me : state.cur);
const isOnline = () => state.mode === 'online';
const myTurn = () => !isOnline() || (state.phase === 'pose' && state.cur === state.me);
const stage = $('#stage'), panel = $('#panel');
const cardEls = new Map();
let parts = null;

/* =============================  PLATEAU  ============================= */
function buildStage() {
  stage.innerHTML = '';
  const clock = el('img', 'clockImg'); clock.src = 'clock_face.webp'; clock.alt = 'Horloge';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'sectors');
  const needle = el('img', 'needle'); needle.src = 'needle.webp'; needle.alt = 'Aiguille';
  stage.append(clock, svg, needle);
  const q = [];
  for (let i = 0; i < QUARTERS; i++) {
    const slot = el('div', 'slot', `<span>${i + 1}</span>`);
    const badge = el('div', 'badge'); badge.hidden = true;
    const sum = el('div', 'sum');
    const hit = el('div', 'hit'); hit.dataset.q = i; hit.setAttribute('role', 'button'); hit.setAttribute('aria-label', `Quartier ${i + 1}`);
    stage.append(slot, badge, sum);
    q.push({ slot, badge, sum, hit });
  }
  const layer = el('div'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  stage.append(layer);
  q.forEach((x) => stage.append(x.hit));
  const hold = el('button', 'holdBtn', '👁 Maintenir pour voir mes cartes'); hold.type = 'button';
  const setPeek = (v) => { if (state.peek !== v) { state.peek = v; renderStage(); } };
  hold.addEventListener('pointerdown', (ev) => { ev.preventDefault(); try { hold.setPointerCapture(ev.pointerId); } catch (_) {} setPeek(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach((t) => hold.addEventListener(t, () => setPeek(false)));
  hold.addEventListener('contextmenu', (ev) => ev.preventDefault());
  hold.addEventListener('keydown', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); setPeek(true); } });
  hold.addEventListener('keyup', () => setPeek(false));
  stage.append(hold);
  parts = { clock, svg, needle, q, layer, hold };
  cardEls.clear();
}

const ang = (qi) => qi * 60 + state.offset;             // centre du quartier qi (30° = cartes au milieu des secteurs)
const needleRest = () => ang(state.needle) - 30;        // l'aiguille repose ENTRE deux quartiers
const curLevel = () => ({ ...state.level, needle: state.needle });
const rad = (d) => (d * Math.PI) / 180;
const unit = (qi) => ({ x: Math.sin(rad(ang(qi))), y: -Math.cos(rad(ang(qi))) });

function geom() {
  const S = stage.clientWidth;
  const D = S * 0.36, R = D / 2;
  const ch = S * 0.165, cw = (ch * 240) / 440;
  const gap = Math.max(24, S * 0.05);
  return { S, c: S / 2, D, R, cw, ch, gap, r0: R + gap + ch / 2 };
}

function cardCenter(g, qi, idx, n) {
  const u = unit(qi);
  const rmax = Math.min(
    (g.S / 2 - g.cw / 2 - 3) / Math.max(Math.abs(u.x), 1e-6),
    (g.S / 2 - g.ch / 2 - 3) / Math.max(Math.abs(u.y), 1e-6));
  const ext = g.cw * Math.abs(u.x) + g.ch * Math.abs(u.y);          // épaisseur de la carte le long de la direction
  const off = n > 1 ? Math.min(g.ch * 0.46, ext * 0.5, Math.max(0, rmax - g.r0) / (n - 1)) : 0;
  const r = g.r0 + idx * off;
  return { x: g.c + u.x * r, y: g.c + u.y * r };
}

function wedge(R, a, r1, r2) {
  const p = (r, d) => [R + r * Math.sin(rad(d)), R - r * Math.cos(rad(d))];
  const [x1, y1] = p(r2, a - 30), [x2, y2] = p(r2, a + 30), [x3, y3] = p(r1, a + 30), [x4, y4] = p(r1, a - 30);
  return `M${x1} ${y1}A${r2} ${r2} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 0 0 ${x4} ${y4}Z`;
}

function placeBox(e, x, y, w, h) { Object.assign(e.style, { left: x - w / 2 + 'px', top: y - h / 2 + 'px', width: w + 'px', height: h + 'px' }); }

function renderStage() {
  if (!parts) buildStage();
  const g = geom(); if (!g.S) return;
  const { clock, svg, needle, q, layer } = parts;
  const lvl = state.level;

  Object.assign(clock.style, { left: g.c - g.R + 'px', top: g.c - g.R + 'px', width: g.D + 'px', height: g.D + 'px' });
  svg.setAttribute('width', g.D); svg.setAttribute('height', g.D); svg.setAttribute('viewBox', `0 0 ${g.D} ${g.D}`);
  svg.style.left = g.c - g.R + 'px'; svg.style.top = g.c - g.R + 'px';
  clock.style.display = 'none';
  const R = g.R, pt = (r, d) => [R + r * Math.sin(rad(d)), R - r * Math.cos(rad(d))], f = (n) => n.toFixed(1);
  const sun = [R * 1.28, R * 1.02];
  let s = `<defs>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbeab0"/><stop offset=".45" stop-color="#d4aa52"/><stop offset="1" stop-color="#8f6d28"/></linearGradient>
    <linearGradient id="marble" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef8f6"/><stop offset=".55" stop-color="#cfe6e4"/><stop offset="1" stop-color="#a9cbcc"/></linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d3550"/><stop offset="1" stop-color="#0a5656"/></linearGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2f6e"/><stop offset=".5" stop-color="#7f6cae"/><stop offset="1" stop-color="#d8bd9a"/></linearGradient>
    <radialGradient id="glow" cx="${sun[0] / (2 * R)}" cy="${sun[1] / (2 * R)}" r=".5" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#fffbe8"/><stop offset=".18" stop-color="#ffe9b8" stop-opacity=".85"/><stop offset="1" stop-color="#ffd7a0" stop-opacity="0"/></radialGradient>
    <clipPath id="face"><circle cx="${R}" cy="${R}" r="${R * 0.63}"/></clipPath>
    <filter id="cs" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#000" flood-opacity=".5"/></filter></defs>`;
  // plateau marbré (anneau clair), cranté entre les secteurs
  s += `<circle cx="${R}" cy="${R}" r="${R * 0.975}" fill="url(#marble)" stroke="#9fc3c4" stroke-width="1.5" filter="url(#cs)"/>`;
  for (let i = 0; i < 12; i++) {                      // 12 segments de marbre
    const d = i * 30, [x1, y1] = pt(R * 0.78, d), [x2, y2] = pt(R * 0.975, d);
    s += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#8fb5b7" stroke-width="1.3"/>`;
    const [cx, cy] = pt(R * 0.88, d + 15); s += `<path d="M${f(cx)} ${f(cy - R * 0.035)} L${f(cx + R * 0.02)} ${f(cy)} L${f(cx)} ${f(cy + R * 0.035)} L${f(cx - R * 0.02)} ${f(cy)}Z" fill="none" stroke="url(#gold)" stroke-width="1.2" transform="rotate(${d + 15} ${f(cx)} ${f(cy)})"/>`;
  }
  // anneau bleu-vert étoilé
  s += `<circle cx="${R}" cy="${R}" r="${R * 0.705}" fill="none" stroke="url(#sea)" stroke-width="${R * 0.15}"/>`;
  for (let i = 0; i < 46; i++) { const [x, y] = pt(R * (0.66 + ((i * 37) % 10) * 0.008), i * 7.83 + 3); s += `<circle cx="${f(x)}" cy="${f(y)}" r="${i % 5 ? 0.9 : 1.6}" fill="#f6e3a6" opacity=".75"/>`; }
  s += `<circle cx="${R}" cy="${R}" r="${R * 0.78}" fill="none" stroke="url(#gold)" stroke-width="${Math.max(2, R * 0.016)}"/>`;
  s += `<circle cx="${R}" cy="${R}" r="${R * 0.635}" fill="none" stroke="url(#gold)" stroke-width="${Math.max(2.5, R * 0.022)}"/>`;
  // ciel : dégradé, rayons, soleil, vagues
  s += `<g clip-path="url(#face)"><rect width="${2 * R}" height="${2 * R}" fill="url(#sky)"/>`;
  for (let i = 0; i < 28; i++) {
    const a0 = -100 + i * 8, a1 = a0 + 3.2, L = R * 2.2, p0 = [sun[0] + L * Math.sin(rad(a0)), sun[1] - L * Math.cos(rad(a0))], p1 = [sun[0] + L * Math.sin(rad(a1)), sun[1] - L * Math.cos(rad(a1))];
    s += `<path d="M${f(sun[0])} ${f(sun[1])} L${f(p0[0])} ${f(p0[1])} L${f(p1[0])} ${f(p1[1])}Z" fill="#fff" opacity="${i % 2 ? 0.1 : 0.2}"/>`;
  }
  s += `<rect width="${2 * R}" height="${2 * R}" fill="url(#glow)"/>`;
  s += `<path d="M${f(R * 0.3)} ${f(R * 1.0)} C${f(R * 0.6)} ${f(R * 0.8)} ${f(R * 0.8)} ${f(R * 1.15)} ${f(R * 1.7)} ${f(R * 0.98)} L${f(R * 1.7)} ${f(R * 1.08)} C${f(R * 0.9)} ${f(R * 1.3)} ${f(R * 0.6)} ${f(R * 0.95)} ${f(R * 0.3)} ${f(R * 1.12)}Z" fill="#8576b8" opacity=".85"/>`;
  s += `<path d="M${f(R * 0.3)} ${f(R * 1.28)} C${f(R * 0.7)} ${f(R * 1.1)} ${f(R * 1.0)} ${f(R * 1.45)} ${f(R * 1.7)} ${f(R * 1.2)} L${f(R * 1.7)} ${f(R * 1.7)} L${f(R * 0.3)} ${f(R * 1.7)}Z" fill="#4a3d86" opacity=".7"/>`;
  s += `<path d="M${f(R * 0.3)} ${f(R * 1.3)} C${f(R * 0.7)} ${f(R * 1.12)} ${f(R * 1.0)} ${f(R * 1.47)} ${f(R * 1.7)} ${f(R * 1.22)}" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>`;
  s += `</g>`;
  // numéro de chaque secteur (selon l'aiguille)
  for (let i = 0; i < QUARTERS; i++) {
    const [x, y] = pt(R * 0.46, ang(i));
    s += `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central" fill="#fff" opacity=".4" font-family="Georgia,serif" font-weight="700" font-size="${f(R * 0.17)}">${((i - state.needle + QUARTERS) % QUARTERS) + 1}</text>`;
  }
  // séparateurs de secteurs + pointes dorées
  for (let i = 0; i < QUARTERS; i++) {
    const d = ang(i) + 30, [x1, y1] = pt(R * 0.2, d), [x2, y2] = pt(R * 0.63, d);
    s += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="rgba(255,240,200,.35)" stroke-width="1.2"/>`;
    const [a, b] = pt(R * 0.74, d), [c, e2] = pt(R * 1.0, d), [l1, l2] = pt(R * 0.84, d - 7), [r1, r2] = pt(R * 0.84, d + 7);
    s += `<path d="M${f(a)} ${f(b)} L${f(l1)} ${f(l2)} L${f(c)} ${f(e2)} L${f(r1)} ${f(r2)}Z" fill="url(#gold)" stroke="#8f6d28" stroke-width="1"/>`;
    s += `<path d="M${f(a)} ${f(b)} L${f(c)} ${f(e2)}" stroke="#fff6d0" stroke-width="1" opacity=".7"/>`;
  }
  // médaillon central
  s += `<circle cx="${R}" cy="${R}" r="${R * 0.115}" fill="url(#gold)" stroke="#7c5c1f" stroke-width="2"/><circle cx="${R}" cy="${R}" r="${R * 0.088}" fill="none" stroke="#fff3c4" stroke-width="1" opacity=".7"/>`;
  s += `<text x="${R}" y="${R}" text-anchor="middle" dominant-baseline="central" fill="#6b4d17" font-family="Georgia,serif" font-weight="700" font-size="${f(R * 0.13)}">∞</text>`;
  if (state.active != null)
    s += `<path d="${wedge(g.R, ang(state.active), g.R * 0.6, g.R * 0.99)}" fill="rgba(243,220,154,.22)" stroke="#f3dc9a" stroke-width="1.5"/>`;
  svg.innerHTML = s;

  const hN = (NEEDLE.tipToPivot * g.D) / (NEEDLE.fy - 2 / 598), wN = hN * NEEDLE.ratio;
  Object.assign(needle.style, {
    width: wN + 'px', height: hN + 'px',
    left: g.c - NEEDLE.fx * wN + 'px', top: g.c - NEEDLE.fy * hN + 'px',
    transformOrigin: `${NEEDLE.fx * 100}% ${NEEDLE.fy * 100}%`,
    transform: `rotate(${state.needleAngle}deg)`,
  });

  const per = Array.from({ length: QUARTERS }, () => []);
  state.placements.slice().sort((a, b) => a.order - b.order).forEach((p) => per[p.quarter].push({ card: p.card, faceUp: p.faceUp, key: p.card.id, owner: p.owner }));
  if (state.pending) per[state.pending.quarter].push({ card: state.cards[state.pending.cardId] || cardFromId(state.pending.cardId), faceUp: state.pendingFace, key: 'ghost', ghost: true, owner: mineIdx() });

  const canAct = state.phase === 'pose' && !!state.selected && myTurn();
  const peek = state.peek && (state.phase === 'pose' || state.phase === 'discussion') && (state.mode === 'online' || !state.cover || state.handShown);
  stage.classList.toggle('peek', !!peek);
  const alive = new Set();
  for (let qi = 0; qi < QUARTERS; qi++) {
    const u = unit(qi), items = per[qi], n = items.length, Q = q[qi];
    const first = cardCenter(g, qi, 0, 1);
    Q.slot.style.display = n ? 'none' : 'flex';
    placeBox(Q.slot, first.x, first.y, g.cw, g.ch);
    Q.slot.firstChild.textContent = ((qi - state.needle + QUARTERS) % QUARTERS) + 1;
    const lastC = cardCenter(g, qi, Math.max(n - 1, 0), Math.max(n, 1));
    placeBox(Q.hit, (first.x + lastC.x) / 2, (first.y + lastC.y) / 2, g.cw * 1.5 + Math.abs(lastC.x - first.x), g.ch * 1.15 + Math.abs(lastC.y - first.y));
    Q.hit.title = n ? `${n} carte${n > 1 ? 's' : ''} : ` + items.map((it) => (it.faceUp || state.revealed.has(it.card.id) ? cardLabel(it.card) : COLOR_GLYPH[it.card.color] + ' ?')).join(', ') : '';
    Q.hit.style.pointerEvents = canAct ? 'auto' : 'none';

    const r = (lvl.quarters[(qi - state.needle + QUARTERS) % QUARTERS].rules || [])[0];
    Q.badge.hidden = !r;
    if (r) {
      Q.badge.innerHTML = `${r.n}×${r.color ? ' ' + COLOR_GLYPH[r.color] : ''}`;
      Q.badge.className = 'badge ' + (r.color || ''); Q.badge.title = describeRule(r);
      const rb = g.R + g.gap / 2;
      Q.badge.style.left = g.c + u.x * rb + 'px'; Q.badge.style.top = g.c + u.y * rb + 'px';
    }

    const sh = Math.max(24, Math.min(32, g.S * 0.07)), sp = g.R * 0.8;
    Q.sum.style.cssText = `left:${g.c + u.x * sp}px;top:${g.c + u.y * sp}px;height:${sh}px;min-width:${sh}px;font-size:${sh * 0.56}px`;
    Q.sum.textContent = state.sums[qi] ?? '';
    Q.sum.className = 'sum' + (state.sums[qi] != null ? ' show' : '') + (state.qstat[qi] ? ' ' + state.qstat[qi] : '');

    items.forEach((it, idx) => {
      const k = it.key; alive.add(k);
      let e = cardEls.get(k);
      if (!e) {
        e = el('div', 'card', `<div class="inner"><img class="back" alt=""><img class="front" alt=""></div>`);
        layer.append(e); cardEls.set(k, e);
      }
      const back = e.querySelector('.back'), front = e.querySelector('.front');
      if (back.getAttribute('src') !== backSrc(it.card.color)) back.src = backSrc(it.card.color);
      if (front.getAttribute('src') !== frontSrc(it.card)) { front.src = frontSrc(it.card); front.alt = cardLabel(it.card); }
      e.classList.toggle('pend', !!it.ghost);
      const isMine = !!peek && it.owner === mineIdx();
      e.classList.toggle('mine', isMine);
      e.classList.toggle('up', !!(it.faceUp || state.revealed.has(it.card.id) || isMine));
      e.classList.toggle('bad', state.phase === 'result' && !!state.badQuarters?.has(qi));
      const c = cardCenter(g, qi, idx, n);
      placeBox(e, c.x, c.y, g.cw, g.ch);
      e.style.zIndex = it.ghost ? 99 : idx + 1;
    });
  }
  for (const [k, e] of cardEls) if (!alive.has(k)) { e.remove(); cardEls.delete(k); }
  stage.classList.toggle('canPlace', canAct && !state.pending);
}

/* =============================  PANNEAU  ============================= */
const stepsHtml = (cur) => {
  const L = [['discussion', '1 Discussion'], ['pose', '2 Pose'], ['resolution', '3 Résolution']];
  const idx = { discussion: 0, pose: 1, resolution: 2, result: 3 }[cur];
  return `<div class="steps">${L.map(([k, t], i) => `<span class="${i === idx ? 'on' : i < idx ? 'done' : ''}">${t}</span>`).join('')}</div>`;
};

function rulesBlock() {
  const lvl = state.level, items = [];
  lvl.quarters.forEach((qd, i) => (qd.rules || []).forEach((r) => {
    const n = i + 1;
    items.push(`<li><b>Quartier n°${n}${n === 1 ? ' (après l’aiguille)' : n === QUARTERS ? ' (final)' : ''}</b> : ${describeRule(r).toLowerCase()}.</li>`);
  }));
  if (lvl.noLimit) items.push(`<li><b>∞</b> Pas de limite à 24 sur cette horloge.</li>`);
  return `<div><h3>Règles de l’horloge</h3><ul class="rules">
    <li>Au moins 1 carte devant chaque quartier.</li>
    <li>Valeurs croissantes (≥) dans le sens horaire, à partir de l’aiguille.</li>
    ${lvl.noLimit ? '' : '<li>Chaque quartier ≤ 24.</li>'}
    ${items.join('')}</ul></div>`;
}

const tokensHtml = () => `<span class="tokens" title="Cartes face visible autorisées">${Array.from({ length: state.rappel + state.bonus }, (_, i) => `<i class="tok ${i < state.rappel + state.bonus - state.faceUsed ? 'on' : ''}"></i>`).join('')}</span>`;
const pName = (p, i) => (p && p.name ? esc(p.name) : `Joueur ${i + 1}`);

function handsOverview() {
  return `<div class="hands">${state.players.map((p, i) => {
    const imgs = p.hand.map((c) => `<img src="${backSrc(c.color)}" alt="">`).join('') + p.reserve.map((c) => `<img class="rsv" src="${backSrc(c.color)}" alt="">`).join('');
    const me = isOnline() && i === state.me ? ' <small>(toi)</small>' : '';
    return `<div class="hrow ${i === state.cur && state.phase === 'pose' ? 'cur' : ''}"><span class="nm">${pName(p, i)}${me}</span><div class="mini">${imgs || '<span class="dim">—</span>'}</div></div>`;
  }).join('')}</div>`;
}

const roomLine = () => isOnline() ? `<p class="dim" style="font-size:12px;margin:-6px 0 0">Salon « ${esc(state.net.lob.meta.name)} » · code ${esc(state.net.code)}</p>` : '';

function renderPanel() {
  $('#lvlTitle').textContent = state.level.title;
  $('#btnReset').hidden = false;
  $('#btnReset').textContent = isOnline() ? 'Quitter' : 'Menu';
  const P = state.phase, online = isOnline();
  let h = '';

  if (online && state.net.broken) {
    panel.innerHTML = `<h2>Partie interrompue</h2><p>Un joueur a quitté le salon : la partie ne peut pas continuer.</p><button class="btn" data-a="menu">Retour au menu</button>`;
    return;
  }

  if (P === 'setup') {
    h = `<h2>${state.level.title}</h2>
      <p class="dim">Partie locale sur un seul appareil. Placez 12 cartes face cachée autour de l’horloge, puis révélez-les dans le sens horaire : les valeurs doivent croître.</p>
      <div>
        <div class="field"><span>Joueurs</span><span class="seg">${[2, 3, 4].map((n) => `<button data-a="set" data-k="nPlayers" data-v="${n}" class="${state.nPlayers === n ? 'on' : ''}">${n}</button>`).join('')}</span></div>
        <div class="field"><span>Cartes face visible <small class="dim">(jeton Rappel)</small></span><span class="seg">${[1, 2, 3].map((n) => `<button data-a="set" data-k="rappel" data-v="${n}" class="${state.rappel === n ? 'on' : ''}">${n}</button>`).join('')}</span></div>
        <div class="field"><span>Aiguille <small class="dim">(avant le n°)</small></span><span class="seg">${[0, 1, 2, 3, 4, 5].map((n) => `<button data-a="needle" data-v="${n}" class="${state.needle === n ? 'on' : ''}">${n + 1}</button>`).join('')}</span></div>
        <div class="field"><span>Décalage des quartiers</span><span class="row" style="flex-wrap:nowrap"><input type="range" id="offset" data-a="offset" min="-30" max="60" step="5" value="${state.offset}" style="width:120px;accent-color:var(--gold)"><b id="offVal" style="width:42px;text-align:right">${state.offset}°</b></span></div>
        <div class="field"><span>Écran de passage <small class="dim">(mains cachées entre amis)</small></span><label class="switch"><input type="checkbox" id="cover" ${state.cover ? 'checked' : ''} data-a="cover"></label></div>
      </div>
      ${rulesBlock()}
      <div class="row"><button class="btn" data-a="start">Commencer l’épreuve</button><button class="btn alt" data-a="demo">Voir l’exemple du livret</button></div>`;
  }

  if (P === 'discussion') {
    h = `${stepsHtml('discussion')}<h2>Discussion</h2>${roomLine()}
      <p>Parlez stratégie <b>sans regarder les faces</b> de vos cartes. Seules les couleurs sont connues (les dos).</p>
      ${rulesBlock()}
      <div><h3>Vos cartes (dos)</h3>${handsOverview()}</div>
      ${state.nPlayers === 2 ? '<p class="note">À 2 joueurs : lot de 4 cartes + réserve de 2 (translucide), ajoutée quand chacun a joué 2 cartes.</p>' : ''}`;
    if (online) h += `<p class="note">Le premier qui clique devient le premier joueur, et la pose commence aussitôt.</p><button class="btn" data-a="claim">Je commence !</button>`;
    else h += `<div class="field"><span>Qui joue la 1<sup>re</sup> carte ?</span><span class="seg">${state.players.map((_, i) => `<button data-a="starter" data-v="${i}" class="${state.starter === i ? 'on' : ''}">J${i + 1}</button>`).join('')}</span></div>
      <button class="btn" data-a="toPose">Nous avons regardé nos cartes → Pose</button>`;
  }

  if (P === 'pose') {
    const left = state.rappel + state.bonus - state.faceUsed;
    const idx = online ? state.me : state.cur;
    const mine = state.players[idx] || { hand: [] };
    h = `${stepsHtml('pose')}<h2>Pose <small class="dim" style="font:13px system-ui">${state.placements.length}/12 cartes</small></h2>${roomLine()}
      <div class="warn">🤫 Plus un mot : on se comprend uniquement avec les cartes posées.</div>`;
    if (state.cur < 0) {
      h += `<div class="cover"><div class="big">12 cartes posées</div><p class="dim">On passe à la Résolution…</p></div>`;
    } else if (!online && state.cover && !state.handShown) {
      h += `<div class="cover"><div class="big">Joueur ${state.cur + 1}</div><p class="dim">Passez l’appareil. Les autres détournent le regard.</p><button class="btn" data-a="show">Afficher ma main</button></div>`;
    } else {
      const turnName = pName(state.players[state.cur], state.cur);
      const can = myTurn();
      h += `<div><h3>${online ? (can ? 'À toi de jouer' : `Au tour de ${turnName}`) : `Au tour de Joueur ${state.cur + 1}`}</h3>
        <div class="myhand">${mine.hand.map((c) => `<button class="hc ${state.selected === c.id ? 'sel' : ''}" ${can ? `data-a="pick" data-v="${c.id}"` : ''} aria-label="${cardLabel(c)}"><img src="${frontSrc(c)}" alt="${cardLabel(c)}"></button>`).join('')}</div></div>`;
      if (can) {
        h += `<div class="row" style="justify-content:space-between"><label class="switch"><input type="checkbox" id="face" data-a="face" ${state.pendingFace ? 'checked' : ''} ${left <= 0 ? 'disabled' : ''}> Poser face visible</label><span class="dim">${left} restante${left > 1 ? 's' : ''} ${tokensHtml()}</span></div>`;
        if (state.pending) {
          const c = state.cards[state.pending.cardId] || cardFromId(state.pending.cardId);
          const n = ((state.pending.quarter - state.needle + QUARTERS) % QUARTERS) + 1;
          h += `<div class="row"><button class="btn" data-a="confirm">Poser ${cardLabel(c)} devant le quartier n°${n}${state.pendingFace ? ' (visible)' : ''}</button><button class="btn alt" data-a="cancel">Annuler</button></div>`;
        } else h += `<p class="dim">${state.selected ? 'Touchez le quartier où poser la carte.' : 'Choisissez une carte, puis un quartier.'}</p>`;
      } else h += `<p class="dim">Tu peux regarder ta main en attendant ton tour. ${left} carte${left > 1 ? 's' : ''} face visible restante${left > 1 ? 's' : ''} ${tokensHtml()}</p>`;
    }
    h += `<div><h3>Mains (dos)</h3>${handsOverview()}</div>`;
  }

  if (P === 'resolution') {
    h = `${stepsHtml('resolution')}<h2>Résolution</h2>${roomLine()}
      <p>On révèle les cartes dans le sens horaire, à partir de l’aiguille…</p><p class="dim" id="resLine"></p>`;
  }

  if (P === 'result') {
    const r = state.result, host = !online || state.net.isHost;
    const next = online && r.success && state.net.lob.game && (state.net.levelIdx + 1 < state.net.lob.meta.levelsArr.length);
    h = `${stepsHtml('result')}<div class="banner ${r.success ? 'ok' : 'no'}">${r.success ? '✓ Épreuve réussie !' : '✗ Épreuve ratée'}</div>
      <ul class="checks">${r.checks.map((c, i) => `<li class="${c.ok ? 'ok' : 'no'}" style="animation-delay:${i * 120}ms"><span class="ic">${c.ok ? '✓' : '✗'}</span><span>${c.label}${c.detail ? `<small>${c.detail}</small>` : ''}</span></li>`).join('')}</ul>`;
    if (state.demo) h += `<p class="note">Exemple du livret : 3 · 8 · 11 · 11 · 20 · 24.</p>`;
    else if (!r.success) h += `<p class="note">Un jeton Bonus est retourné : <b>+1 carte face visible</b> aux prochaines tentatives (${state.bonus}/3).</p>`;
    h += `<div class="row">`;
    if (!state.demo) {
      if (host) {
        if (next) h += `<button class="btn" data-a="nextLevel">Horloge suivante</button>`;
        h += `<button class="btn ${next ? 'alt' : ''}" data-a="retry">${r.success ? 'Rejouer ce niveau' : 'Retenter (nouvelle donne)'}</button>`;
      } else h += `<span class="dim">En attente de l’hôte…</span>`;
    }
    h += `<button class="btn alt" data-a="menu">${online ? 'Quitter' : 'Menu'}</button></div>`;
  }
  panel.innerHTML = h;
}

function renderAll() { renderPanel(); renderStage(); }

/* =============================  DÉROULEMENT  ============================= */
function resetBoard() {
  state.runId++;
  state.revealed = new Set(); state.sums.fill(null); state.qstat.fill(null);
  state.active = null; state.needleAngle = needleRest(); state.selected = state.pending = null; state.pendingFace = false;
  state.result = null; state.badQuarters = null; state.demo = false;
}

function newLocalGame() {
  const dealt = deal(state.nPlayers);
  state.players = dealt.map((d) => ({ ...d, played: 0 }));
  state.cards = {}; dealt.forEach((d) => [...d.hand, ...d.reserve].forEach((c) => (state.cards[c.id] = c)));
  state.placements = []; resetBoard();
  state.faceUsed = 0; state.lotB = false; state.starter = 0; state.cur = 0; state.attempts++;
}

function toDiscussion() { newLocalGame(); state.phase = 'discussion'; renderAll(); }
function toPose() { state.phase = 'pose'; state.cur = state.starter; state.handShown = !state.cover; renderAll(); }

async function confirmPlay() {
  const { cardId, quarter } = state.pending, faceUp = state.pendingFace;
  if (isOnline()) {
    state.selected = state.pending = null; state.pendingFace = false; renderAll();
    await Online.playCard(cardId, quarter, faceUp);
    return;
  }
  const p = state.players[state.cur], card = state.cards[cardId];
  p.hand = p.hand.filter((c) => c.id !== cardId); p.played++;
  state.placements.push({ card, quarter, order: state.placements.length + 1, faceUp, owner: state.cur });
  if (faceUp) state.faceUsed++;
  state.selected = state.pending = null; state.pendingFace = false;
  if (state.nPlayers === 2 && !state.lotB && state.players.every((x) => x.played >= 2)) {
    state.players.forEach((x) => { x.hand.push(...x.reserve); x.reserve = []; }); state.lotB = true;
  }
  if (state.placements.length >= 12) { state.cur = -1; renderAll(); setTimeout(() => runResolution(false), 700); return; }
  let next = (state.cur + 1) % state.nPlayers, guard = 0;
  while (!state.players[next].hand.length && guard++ < state.nPlayers) next = (next + 1) % state.nPlayers;
  state.cur = next; state.handShown = !state.cover; renderAll();
}

async function runResolution(demo) {
  const token = ++state.runId, alive = () => token === state.runId;
  state.phase = 'resolution'; state.demo = demo;
  state.revealed = new Set(); state.sums.fill(null); state.qstat.fill(null); state.active = null; state.selected = state.pending = null;
  const ev = evaluate(curLevel(), state.placements);
  state.needleAngle = needleRest(); renderAll(); await sleep(600); if (!alive()) return;
  const line = (t) => { const l = $('#resLine'); if (l) l.textContent = t; };
  let prev = -Infinity;
  for (let k = 0; k < QUARTERS; k++) {
    const qi = ev.order[k];
    state.active = qi; state.needleAngle = ang(state.needle) + k * 60; renderStage(); line(`Quartier n°${k + 1}…`); await sleep(750); if (!alive()) return;
    let run = 0;
    for (const p of ev.quarters[qi].cards) {
      state.revealed.add(p.card.id); run += p.card.value; state.sums[qi] = run; renderStage();
      line(`Quartier n°${k + 1} : ${run}`); await sleep(650); if (!alive()) return;
    }
    state.qstat[qi] = run >= prev ? 'ok' : 'bad'; prev = run; renderStage(); await sleep(250); if (!alive()) return;
  }
  state.active = null; state.needleAngle = needleRest() + 360; renderStage(); await sleep(900); if (!alive()) return;
  showResult(ev);
  if (!isOnline() && !demo) state.bonus = ev.success ? 0 : Math.min(3, state.bonus + 1);
  renderAll();
}

function showResult(ev) {
  state.result = ev; state.badQuarters = new Set(ev.checks.filter((c) => !c.ok).flatMap((c) => c.quarters)); state.phase = 'result';
}

function runDemo() {
  state.cards = {}; state.players = []; state.demo = true;
  state.placements = bookExample(); state.placements.forEach((p) => (state.cards[p.card.id] = p.card));
  runResolution(true);
}

/* ---------- Synchronisation en ligne (appelée par online.js à chaque mise à jour du salon) ---------- */
function syncGame(lob) {
  const g = lob.game, meta = lob.meta, N = state.net, pm = lob.players || {};
  N.lob = lob;
  const order = arr(g.order);
  N.broken = order.some((u) => !pm[u]);
  state.mode = 'online';
  state.level = levelById(g.levelId); state.needle = state.level.needle; state.offset = 30; state.cover = false;
  N.levelIdx = Math.max(0, meta.levelsArr.indexOf(g.levelId));
  const key = g.levelId + '#' + g.attempt;
  if (state.key !== key) { state.key = key; state.animStarted = false; resetBoard(); }

  state.rappel = meta.rappel; state.bonus = g.bonus || 0; state.faceUsed = g.faceUsed || 0; state.attempts = g.attempt; state.lotB = !!g.lotB;
  state.players = order.map((u) => ({
    uid: u, name: (pm[u] || {}).name || '?',
    hand: arr((g.hands || {})[u]).map(cardFromId), reserve: arr((g.reserve || {})[u]).map(cardFromId), played: ((g.played || {})[u]) || 0,
  }));
  state.nPlayers = order.length; state.me = order.indexOf(Net.uid);
  state.cur = g.turn ? order.indexOf(g.turn) : -1;
  state.cards = {}; state.players.forEach((p) => [...p.hand, ...p.reserve].forEach((c) => (state.cards[c.id] = c)));
  state.placements = arr(g.placements).map((p) => { const card = cardFromId(p.id); state.cards[card.id] = card; return { card, quarter: p.q, order: p.o, faceUp: !!p.f, owner: order.indexOf(p.u) }; });
  if (state.selected && !(state.players[state.me]?.hand || []).some((c) => c.id === state.selected)) state.selected = state.pending = null;

  if (g.phase === 'discussion' || g.phase === 'pose') state.phase = g.phase;
  else if (g.phase === 'resolution' && !state.animStarted) {
    state.animStarted = true; runResolution(false); return;
  }
  renderAll();
}

/* =============================  ÉVÉNEMENTS  ============================= */
panel.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, v = b.dataset.v;
  if (a === 'set') { state[b.dataset.k] = +v; renderPanel(); }
  else if (a === 'needle') { state.needle = +v; state.needleAngle = needleRest(); renderAll(); }
  else if (a === 'start') toDiscussion();
  else if (a === 'demo') runDemo();
  else if (a === 'starter') { state.starter = +v; renderPanel(); }
  else if (a === 'toPose') toPose();
  else if (a === 'show') { state.handShown = true; renderPanel(); }
  else if (a === 'pick') { state.selected = state.selected === v ? null : v; state.pending = null; renderAll(); }
  else if (a === 'confirm') confirmPlay();
  else if (a === 'cancel') { state.pending = null; renderAll(); }
  else if (a === 'claim') Online.claimStart();
  else if (a === 'retry') isOnline() ? Online.retry(false) : toDiscussion();
  else if (a === 'nextLevel') Online.retry(true);
  else if (a === 'menu') goMenu();
});
panel.addEventListener('input', (e) => {
  if (e.target.dataset.a === 'offset') {
    state.offset = +e.target.value; state.needleAngle = needleRest(); $('#offVal').textContent = state.offset + '°'; renderStage();
  }
});
panel.addEventListener('change', (e) => {
  const a = e.target.dataset.a;
  if (a === 'cover') state.cover = e.target.checked;
  if (a === 'face') { state.pendingFace = e.target.checked; renderAll(); }
});
stage.addEventListener('click', (e) => {
  const h = e.target.closest('.hit'); if (!h || state.phase !== 'pose' || !state.selected || !myTurn()) return;
  state.pending = { cardId: state.selected, quarter: +h.dataset.q }; renderAll();
});

function startLocal() {
  state.mode = 'local'; state.net = null; state.phase = 'setup'; state.placements = []; state.players = [];
  state.level = LEVELS[0]; state.needle = state.level.needle; state.offset = 30; state.key = null;
  resetBoard(); document.body.dataset.view = 'game'; renderAll();
}
function goMenu() { state.runId++; if (isOnline()) Online.leave(); else Online.showTitle(); }
$('#btnReset').addEventListener('click', goMenu);
new ResizeObserver(() => renderStage()).observe(stage);
