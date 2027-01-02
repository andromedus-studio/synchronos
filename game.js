/* Synchronos — plateau + déroulement d'une épreuve (Discussion → Pose → Résolution).
   Deux modes : 'local' (un seul appareil) et 'online' (état synchronisé par online.js). */

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const pad2 = (n) => String(n).padStart(2, '0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const frontSrc = (c) => `card_${c.color}_${pad2(c.value)}.webp`;
const backSrc = (color) => `card_back_${color}.webp`;
const cardLabel = (c) => `${COLOR_GLYPH[c.color]} ${c.value}`;

/* Aiguille (needle.svg 189×598) : pivot = anneau, à 49,8 % / 80,1 % */
const NEEDLE = { fx: 94.1 / 189, fy: 479 / 598, ratio: 189 / 598, tipToPivot: 0.48 };

const state = {
  mode: 'local',                // local | online
  phase: 'setup',               // setup | discussion | pose | resolution | result
  level: LEVELS[0],
  nPlayers: 2, cover: false, get rappel() { return this.players.length || this.nPlayers; }, bonus: 0, attempts: 0, offset: 30, needle: 0,
  players: [], placements: [], starter: 0, cur: 0, me: 0, cards: {},
  rot: 0, turnDeg: 0, ren: false,
  selected: null, pending: null, pendingFace: false, glow: new Set(), peekHand: null, faceUsed: 0, lotB: false, handShown: true,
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


/* =============================  ENGRENAGES  ============================= */
function gearPath(cx, cy, ro, n) {
  const ri = ro * 0.84, p = (2 * Math.PI) / n, P = (r, a) => `${(cx + r * Math.sin(a)).toFixed(1)} ${(cy - r * Math.cos(a)).toFixed(1)}`;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = i * p;
    d += (i ? 'L' : 'M') + P(ri, a - 0.36 * p) + 'L' + P(ro, a - 0.2 * p) + 'L' + P(ro, a + 0.2 * p) + 'L' + P(ri, a + 0.36 * p) + 'A' + ri.toFixed(1) + ' ' + ri.toFixed(1) + ' 0 0 1 ' + P(ri, a + 0.64 * p);
  }
  return d + 'Z';
}
/* engrenage avec relief : corps dégradé, plateau en gradins, fenêtres creusées, moyeu bombé, arêtes éclairées */
function gear(cx, cy, ro, n, o = {}) {
  const dur = o.dur || 60, rev = (o.dir || 1) < 0, teal = o.teal, blk = o.black, F = (v) => v.toFixed(1);
  const body = blk ? 'url(#gearBlack)' : teal ? 'url(#gearTeal)' : 'url(#gearBody)', lit = blk ? '#a9b4c6' : teal ? '#b5fff6' : '#ffe9a8', dk = blk ? '#000' : teal ? '#03181b' : '#1a1204';
  const w = n >= 12 ? 5 : 4;
  let g = `<path d="${gearPath(cx, cy, ro, n)}" fill="${body}" stroke="${dk}" stroke-width="${F(Math.max(1, ro * 0.018))}" stroke-linejoin="round"/>`;
  g += `<path d="${gearPath(cx, cy, ro * 0.985, n)}" fill="none" stroke="${lit}" stroke-opacity=".28" stroke-width="${F(Math.max(.8, ro * 0.01))}" transform="translate(${F(-ro * 0.012)} ${F(-ro * 0.012)})"/>`;   // arête éclairée
  g += `<circle cx="${F(cx)}" cy="${F(cy)}" r="${F(ro * 0.7)}" fill="none" stroke="${dk}" stroke-opacity=".75" stroke-width="${F(ro * 0.035)}"/>`;                                 // marche du plateau
  g += `<circle cx="${F(cx)}" cy="${F(cy)}" r="${F(ro * 0.7 - ro * 0.03)}" fill="none" stroke="${lit}" stroke-opacity=".22" stroke-width="${F(Math.max(.8, ro * 0.012))}"/>`;
  for (let k = 0; k < w; k++) {                                                                                                                                                  // fenêtres creusées
    const a = (k / w) * 2 * Math.PI + (n % 2 ? 0.3 : 0), x = cx + ro * 0.46 * Math.sin(a), y = cy - ro * 0.46 * Math.cos(a), r = ro * 0.13;
    g += `<circle cx="${F(x)}" cy="${F(y)}" r="${F(r)}" fill="#04060c" fill-opacity=".92" stroke="${lit}" stroke-opacity=".3" stroke-width="${F(Math.max(.8, ro * 0.012))}"/>`;
    g += `<circle cx="${F(x + r * 0.18)}" cy="${F(y + r * 0.18)}" r="${F(r * 0.72)}" fill="#000" fill-opacity=".55"/>`;
  }
  g += `<circle cx="${F(cx)}" cy="${F(cy)}" r="${F(ro * 0.2)}" fill="url(#gearHub)" stroke="${dk}" stroke-width="${F(Math.max(1, ro * 0.02))}"/>`;                                        // moyeu bombé
  g += `<circle cx="${F(cx - ro * 0.035)}" cy="${F(cy - ro * 0.035)}" r="${F(ro * 0.07)}" fill="${lit}" fill-opacity=".55"/><circle cx="${F(cx)}" cy="${F(cy)}" r="${F(ro * 0.045)}" fill="${dk}" fill-opacity=".8"/>`;
  return `<g class="gear" style="transform-origin:${F(cx)}px ${F(cy)}px;animation-duration:${dur}s;animation-direction:${rev ? 'reverse' : 'normal'}" opacity="${o.op ?? 1}"><g transform="rotate(${o.phase || 0} ${F(cx)} ${F(cy)})">${g}</g></g>`;
}
const GEAR_DEFS = `<defs>
  <radialGradient id="gearBody" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#2b1d08"/><stop offset=".4" stop-color="#5f4418"/><stop offset=".72" stop-color="#a47c33"/><stop offset=".92" stop-color="#d9b45b"/><stop offset="1" stop-color="#8f6d28"/></radialGradient>
  <radialGradient id="gearTeal" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#04181b"/><stop offset=".45" stop-color="#0d4448"/><stop offset=".8" stop-color="#2a8d8b"/><stop offset="1" stop-color="#1a5f60"/></radialGradient>
  <radialGradient id="gearBlack" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#030406"/><stop offset=".45" stop-color="#10141c"/><stop offset=".8" stop-color="#2d3646"/><stop offset="1" stop-color="#151a24"/></radialGradient>
  <radialGradient id="gearSpec" cx="30%" cy="24%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="gearHub" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#f6e3a6"/><stop offset=".5" stop-color="#a47c33"/><stop offset="1" stop-color="#3b2a0d"/></radialGradient></defs>`;

/* orbites, constellations et étoiles filantes */
function skyAndTime() {
  const G = '#f3dc9a', turn = (cx, cy, dur, body, back) => `<g class="gear" style="transform-origin:${cx}px ${cy}px;animation-duration:${dur}s${back ? ';animation-direction:reverse' : ''}">${body}</g>`;
  let s = '';
  [[200, 46, 9, '#e9a66b', 0], [300, 95, 13, '#8fb7e8', 1], [410, 170, 7, '#d8c6ff', 0]].forEach(([r, dur, size, color, back]) => {   // orbites et planètes
    s += `<circle cx="800" cy="520" r="${r}" fill="none" stroke="${G}" stroke-opacity=".12" stroke-dasharray="2 9"/>`;
    s += turn(800, 520, dur, `<circle cx="${800 + r}" cy="520" r="${size * 2.2}" fill="${color}" opacity=".12"/><circle cx="${800 + r}" cy="520" r="${size}" fill="${color}" opacity=".75"/>`, back);
  });
  // constellations
  [[[590, 150], [640, 110], [695, 175], [760, 140], [790, 205]], [[890, 760], [950, 720], [1000, 790], [940, 850], [890, 760]]].forEach((pts, i) => {
    s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#bfd8ff" stroke-opacity=".22"/>`;
    pts.forEach(([x, y], k) => (s += `<circle class="spark" cx="${x}" cy="${y}" r="3" fill="#eaf2ff" style="animation-delay:${k * 0.7 + i}s;animation-duration:4s"/>`));
  });
  // étoiles filantes
  [[980, 40, 1], [760, 300, 6], [1040, 560, 11]].forEach(([x, y, d]) => {
    s += `<g class="shoot" style="animation-delay:${d}s"><line x1="${x}" y1="${y}" x2="${x + 70}" y2="${y - 40}" stroke="url(#trail)" stroke-width="3" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="3" fill="#fff"/></g>`;
  });
  return `<defs><linearGradient id="trail" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>` + s;
}

function buildBackground() {
  if (document.getElementById('bg')) return;
  const NS = 'http://www.w3.org/2000/svg', bg = document.createElement('div'); bg.id = 'bg'; bg.setAttribute('aria-hidden', 'true');
  let svg = `<svg xmlns="${NS}" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${GEAR_DEFS}`;
  // grand cadran fantôme au centre
  svg += `<g class="gear" style="transform-origin:800px 520px;animation-duration:900s"><circle cx="800" cy="520" r="470" fill="none" stroke="#f3dc9a" stroke-opacity=".07" stroke-width="2"/><circle cx="800" cy="520" r="420" fill="none" stroke="#f3dc9a" stroke-opacity=".05" stroke-width="1"/>`;
  for (let i = 0; i < 60; i++) { const a = rad(i * 6), r1 = i % 5 ? 440 : 420; svg += `<line x1="${(800 + r1 * Math.sin(a)).toFixed(1)}" y1="${(520 - r1 * Math.cos(a)).toFixed(1)}" x2="${(800 + 458 * Math.sin(a)).toFixed(1)}" y2="${(520 - 458 * Math.cos(a)).toFixed(1)}" stroke="#f3dc9a" stroke-opacity="${i % 5 ? 0.06 : 0.12}" stroke-width="${i % 5 ? 1 : 2}"/>`; }
  svg += `</g>`;
  const G = [  // cx, cy, rayon, dents, durée, sens, teinte
    [110, 120, 170, 18, 170, 1, 'g'], [345, 40, 95, 10, 95, -1, 'g'], [1500, 130, 210, 22, 210, -1, 'g'], [1290, 20, 105, 11, 105, 1, 't'],
    [1400, 880, 270, 26, 260, 1, 'g'], [1120, 985, 120, 12, 120, -1, 't'], [130, 900, 230, 24, 230, -1, 'g'], [390, 1010, 110, 11, 110, 1, 't'],
    [20, 520, 120, 13, 130, 1, 't'], [1590, 520, 90, 10, 90, -1, 't'], [640, 1040, 150, 16, 160, 1, 'g'],
  ];
  G.forEach(([x, y, r, n, d, dir, t]) => { svg += gear(x, y, r, n, { dur: d, dir, teal: t === 't', op: t === 'g' ? 0.3 : 0.26, phase: (x + y) % 30 }); });
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 44; i++) svg += `<circle class="spark" cx="${(rnd() * 1600).toFixed(0)}" cy="${(rnd() * 1000).toFixed(0)}" r="${(0.8 + rnd() * 1.8).toFixed(1)}" fill="${i % 3 ? '#f3dc9a' : '#bfa8ff'}" style="animation-delay:${(rnd() * 6).toFixed(1)}s;animation-duration:${(3 + rnd() * 4).toFixed(1)}s"/>`;
  svg += skyAndTime();
  svg += `<defs><radialGradient id="vig" cx="50%" cy="48%" r="75%"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".78"/></radialGradient></defs><rect width="1600" height="1000" fill="url(#vig)"/>`;
  bg.innerHTML = svg + '</svg>';
  document.body.prepend(bg);
  const sky = document.createElement('div'); sky.id = 'sky'; sky.setAttribute('aria-hidden', 'true'); sky.innerHTML = '<i class="night"></i><i class="day"></i>';
  document.body.prepend(sky);                                   // ciels du mode expert, derrière les engrenages
}


/* =============================  SONS DE RÉSOLUTION  =============================
   Deux pistes jouées EN MÊME TEMPS, en boucle, du début de la résolution jusqu'au verdict. */
const Sfx = (() => {
  const FILES = ['son1.mp3', 'son2.mp3'];
  let ctx = null, bufs = null, loading = null, nodes = [], gainNode = null, muted = false, wanted = false;
  try { muted = localStorage.getItem('synchronos_mute') === '1'; } catch (_) {}
  const AC = window.AudioContext || window.webkitAudioContext;
  async function load() {
    if (bufs || !AC) return;
    if (!loading) loading = (async () => {
      ctx = ctx || new AC();
      bufs = await Promise.all(FILES.map(async (f) => ctx.decodeAudioData(await (await fetch(f)).arrayBuffer())));
    })().catch(() => { loading = null; });
    await loading;
  }
  function kill() { nodes.forEach((n) => { try { n.stop(); } catch (_) {} }); nodes = []; gainNode = null; }
  return {
    get muted() { return muted; },
    prepare() { try { if (AC) { ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume(); load(); } } catch (_) {} },
    async start() {
      wanted = true; this.stop(true); wanted = true;
      if (muted || !AC || !Bgm.isOn('all')) return;
      try { await load(); if (!bufs || !wanted) return; await ctx.resume(); } catch (_) { return; }
      if (!wanted) return;
      kill();
      gainNode = ctx.createGain(); gainNode.gain.setValueAtTime(0, ctx.currentTime); gainNode.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 0.5); gainNode.connect(ctx.destination);
      const t0 = ctx.currentTime + 0.05;
      nodes = bufs.map((b) => { const n = ctx.createBufferSource(); n.buffer = b; n.loop = true; n.connect(gainNode); n.start(t0); return n; });  // départ simultané
    },
    stop(quick) {
      wanted = false;
      if (!nodes.length) return;
      const ns = nodes, gn = gainNode; nodes = []; gainNode = null;
      try { const t = ctx.currentTime, d = quick ? 0.02 : 0.45; gn.gain.cancelScheduledValues(t); gn.gain.setValueAtTime(gn.gain.value, t); gn.gain.linearRampToValueAtTime(0, t + d); setTimeout(() => ns.forEach((n) => { try { n.stop(); } catch (_) {} }), d * 1000 + 60); }
      catch (_) { ns.forEach((n) => { try { n.stop(); } catch (_) {} }); }
    },
    toggle() { muted = !muted; try { localStorage.setItem('synchronos_mute', muted ? '1' : '0'); } catch (_) {} if (muted) this.stop(); return muted; },
  };
})();
['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => Sfx.prepare(), { once: true, passive: true }));


/* interrupteur général : musiques, ambiance et sons de la résolution */
function setAllSound(v) {
  Bgm.set('all', v);
  if (!v) Sfx.stop(); else if (state.phase === 'resolution') Sfx.start();
  document.querySelectorAll('.sndBtn').forEach((b) => (b.textContent = v ? '🔊' : '🔇'));
}

/* gros engrenage d'or réaliste = bouton « maintenir pour voir mes cartes » ; petits engrenages = indices (carte face visible) */
function holdGearSvg() {
  const c = 32, ro = 30;
  return `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">${GEAR_DEFS}${gear(c, c, ro, 14, { dur: 7, dir: 1, op: 1 })}
    <circle cx="${c}" cy="${c}" r="${ro}" fill="url(#gearSpec)" pointer-events="none"/>
    <circle cx="${c}" cy="${c}" r="${ro * 0.4}" fill="url(#gearHub)" stroke="#1a1204" stroke-width="1.4"/>
    <path d="M${c - 9.5} ${c} Q${c} ${c - 8.5} ${c + 9.5} ${c} Q${c} ${c + 8.5} ${c - 9.5} ${c}Z" fill="#fff3c4" stroke="#3b2a0d" stroke-width="1.3"/>
    <circle cx="${c}" cy="${c}" r="3.6" fill="#3b2a0d"/><circle cx="${c - 1.1}" cy="${c - 1.1}" r="1.1" fill="#fff"/></svg>`;
}
const miniGearSvg = (st, bonus) => `<svg class="mg ${st}${bonus ? ' bonus' : ''}" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">${gear(12, 12, 11, 9, { dur: 20, op: 1, black: st === 'off' })}</svg>`;

/* popup d'explication d'un défi */
function showRulePopup(qi, rules) {
  const old = document.getElementById('rulePop'); if (old) old.remove();
  const pos = ((qi - state.needle + QUARTERS) % QUARTERS) + 1;
  const legend = rules.some((r) => r.type === 'count' || r.type === 'pair' || r.color)
    ? `<li><b>${COLOR_GLYPH.solar}</b> Solaire : carte à fond clair</li><li><b>${COLOR_GLYPH.lunar}</b> Lunaire : carte à fond sombre</li>` : '';
  const d = document.createElement('div'); d.id = 'rulePop';
  d.innerHTML = `<div class="popBox" role="dialog" aria-modal="true"><h3>Défi du quartier n°${pos}</h3>
    <div class="popChip">${rules.map(ruleLabel).join(' · ')}</div>${rules.map((r) => `<p>${describeRule(r)}.</p>`).join('')}
    <ul>${legend}<li>${state.level.noLimit ? '<b>∞</b> : pas de plafond à 24 sur cette horloge' : '<b>24</b> maximum par quartier'}</li></ul>
    <p class="dim">Rappel : les valeurs doivent croître (≥) dans le sens horaire, à partir de l’aiguille.</p><button class="btn" type="button">Compris</button></div>`;
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.btn')) Fade.close(d); });
  document.body.append(d); Fade.into(d, 220);
}

function showInfoPopup(title, chip, lines) {
  document.getElementById('rulePop')?.remove();
  const d = document.createElement('div'); d.id = 'rulePop';
  d.innerHTML = `<div class="popBox" role="dialog" aria-modal="true"><h3>${title}</h3><div class="popChip">${chip}</div>${lines.map((t) => `<p>${t}</p>`).join('')}<button class="btn" type="button">Compris</button></div>`;
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.btn')) Fade.close(d); });
  document.body.append(d); Fade.into(d, 220);
}
const birdPopup = (level) => showInfoPopup('L’Oiseau de Sable', BIRD_RULE[level.bird.mode].icon, [`${BIRD_RULE[level.bird.mode].text}.`,
  'S’il la franchit au mauvais moment, la partie s’arrête aussitôt sur un échec.',
  `Quand une carte est jouée devant le quartier où il se trouve, il avance de ${level.bird.step} dans le sens horaire. Si ce quartier a aussi une flèche, les deux déplacements s’additionnent.`]);
const renPopup = (night) => showInfoPopup('Jeton Renaissance', night ? '☾ Nuit' : '☀ Jour', [
  night ? 'Côté Nuit : vous ne pouvez pas jouer de carte face visible.' : 'Côté Jour : les cartes face visible sont autorisées.',
  `${BIRD_RULE.last.text}.`, 'Le jeton se retourne à chaque carte jouée devant le quartier de l’Oiseau.']);

/* Mode expert (jeton Renaissance) : case à cocher avec l'oiseau et la règle. input = attributs de la case. */
const expertCard = (checked, input) => !Progress.expertOpen ? `<div class="expert locked">
  <span class="exHead">${birdSvg(2)}<span class="exName"><b>🔒 Mode expert</b><small>Termine les 4 horloges Mirage en salon (${Progress.mirageCount()}/4)</small></span></span></div>` : `<label class="expert ${checked ? 'on' : ''}">
  <span class="exHead">${birdSvg(2)}<span class="exName"><b>Mode expert</b><small>Jeton Renaissance · plus difficile</small></span><input type="checkbox" ${input} ${checked ? 'checked' : ''} aria-label="Mode expert"></span>
  <span class="exRules"><span>L’Oiseau de Sable part du n°1 et avance de <b>2</b> quand une carte est jouée devant lui.</span>
  <span>Il doit franchir l’aiguille avec la <b>dernière carte</b>. Plus tôt : la partie s’arrête.</span>
  <span>Le jeton commence côté <b>Nuit</b> (aucune carte visible) et se retourne à chaque carte jouée devant l’Oiseau.</span></span></label>`;

/* oiseau, symbole central et jeton, posés sur le plateau */
function renderBird(g, lvl) {
  let bird = stage.querySelector('.bird'), tok = stage.querySelector('.renToken');
  if (!bird) {
    bird = el('div', 'bird'); bird.setAttribute('role', 'img'); parts.cones.after(bird);      // derrière le cadran et les cartes
    tok = el('button', 'renToken'); tok.type = 'button'; stage.append(tok);
  }
  const t = birdTrace(lvl, state.needle, state.phase === 'discussion' || state.phase === 'setup' ? [] : state.placements);
  bird.hidden = !t; tok.hidden = !t || !lvl.renaissance;
  if (t && lvl.renaissance) document.body.dataset.expert = t.night ? 'night' : 'day';     // le décor suit le jeton
  else delete document.body.dataset.expert;
  if (!t || !birdFailed(lvl, t)) stage.classList.remove('birdStop');      // nouvelle partie : aiguille normale
  if (!t) return;
  const key = `${lvl.id}|${state.attempts}`;
  if (bird.dataset.key !== key) { bird.dataset.key = key; bird.style.transition = 'none'; void bird.offsetWidth; requestAnimationFrame(() => (bird.style.transition = '')); }
  /* il vole dans la zone des cartes, un peu au-delà, tête dans le sens horaire */
  const a = ang(state.needle) + t.total * 60, size = g.S * 0.42, r = Math.min(g.r0 + g.ch * 0.3, g.S * 0.43);
  Object.assign(bird.style, { left: g.c + 'px', top: g.c + 'px', width: size + 'px', height: size + 'px',
    transform: `translate(-50%,-50%) rotate(${a}deg) translateY(${-r}px) rotate(90deg)` });
  if (!bird.firstChild) bird.innerHTML = birdShadowSvg();
  bird.setAttribute('aria-label', `Oiseau de Sable au quartier n°${t.pos + 1}`);
  bird.classList.toggle('lost', birdFailed(lvl, t));
  const face = t.night ? 'night' : 'day';
  if (tok.dataset.face !== face) {
    if (tok.dataset.face) tok.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)' }, { transform: 'rotateY(0)' }], { duration: 450 });
    tok.dataset.face = face; tok.className = 'renToken ' + face; tok.innerHTML = tokenSvg(t.night); tok.setAttribute('aria-label', `Jeton Renaissance, côté ${t.night ? 'Nuit' : 'Jour'}`);
  }
  tok.onclick = () => renPopup(t.night);
}

function showCenterPopup(order) {
  document.getElementById('rulePop')?.remove();
  const d = document.createElement('div'); d.id = 'rulePop';
  d.innerHTML = `<div class="popBox" role="dialog" aria-modal="true"><h3>Règle du centre</h3>
    <div class="popChip">${order.label}</div><p>${order.text}.</p>
    <p class="dim">Les cartes qui ne peuvent pas encore être jouées sont grisées dans ta main.</p><button class="btn" type="button">Compris</button></div>`;
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.btn')) Fade.close(d); });
  document.body.append(d); Fade.into(d, 220);
}

/* =============================  CHAT (bulle de dialogue)  ============================= */
const Chat = (() => {
  let box = null, open = false, seen = '';
  const msgs = () => Object.entries((state.net && state.net.lob && state.net.lob.chat) || {}).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const mineId = () => Net.uid;
  const unread = () => (open ? 0 : msgs().filter(([k, m]) => k > seen && m.u !== mineId()).length);
  function ensure() {
    if (box) return;
    box = document.createElement('div'); box.id = 'chatPop'; box.hidden = true;
    box.innerHTML = `<div class="chatBox" role="dialog" aria-label="Discussion"><div class="chatHead"><b>💬 Discussion</b><button type="button" class="chatX" aria-label="Fermer">✕</button></div>
      <div class="chatList"></div><form class="chatForm"><input maxlength="200" placeholder="Écris un message…" autocomplete="off" enterkeyhint="send"><button class="btn" type="submit">Envoyer</button></form></div>`;
    document.body.append(box);
    box.querySelector('.chatX').addEventListener('click', () => api.close());
    box.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault(); const i = box.querySelector('input'), t = i.value.trim(); if (!t) return;
      i.value = ''; Online.sendChat(t);
    });
  }
  function render() {
    if (!box || !open) return;
    const L = box.querySelector('.chatList'), atEnd = L.scrollHeight - L.scrollTop - L.clientHeight < 60;
    const ms = msgs();
    L.innerHTML = ms.length ? ms.map(([k, m]) => `<div class="msg ${m.u === mineId() ? 'me' : 'they'}"><small>${m.u === mineId() ? 'Toi' : esc(m.n || '?')}</small><span>${esc(m.t)}</span></div>`).join('') : '<p class="dim" style="text-align:center">Aucun message. Dis bonjour et parlez stratégie !</p>';
    if (atEnd || L.dataset.init !== '1') { L.scrollTop = L.scrollHeight; L.dataset.init = '1'; }
    if (ms.length) seen = ms[ms.length - 1][0];
  }
  const api = {
    toggle() { open ? api.close() : api.open(); },
    open() { ensure(); open = true; box.hidden = false; box.querySelector('.chatList').dataset.init = ''; render(); api.refreshDot(); setTimeout(() => { try { box.querySelector('input').focus(); } catch (_) {} }, 50); },
    close() { open = false; if (box) box.hidden = true; api.refreshDot(); },
    onSync() { render(); api.refreshDot(); },
    refreshDot() {
      const d = parts && parts.chat && parts.chat.querySelector('.chatDot'); if (!d) return;
      const n = unread(); d.hidden = !n; d.textContent = n > 9 ? '9+' : n;
    },
    reset() { open = false; seen = ''; if (box) box.hidden = true; },
  };
  return api;
})();

/* =============================  PLATEAU  ============================= */
function buildStage() {
  stage.innerHTML = '';
  const clock = el('img', 'clockImg'); clock.src = 'clock_face.webp'; clock.alt = 'Horloge';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'sectors');
  const needle = el('img', 'needle'); needle.src = 'needle.svg?v=20261229-1045'; needle.alt = 'Aiguille';
  const mk = (cls) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('class', cls); return e; };
  const gearOut = mk('sectors gearsOut'), gearIn = mk('sectors gearsIn'), svgTop = mk('sectors');
  const cones = mk('sectors cones'); cones.style.overflow = 'hidden';
  stage.append(cones, gearOut, clock, svg, gearIn, svgTop, needle);
  const q = [];
  for (let i = 0; i < QUARTERS; i++) {
    const slot = el('div', 'slot', `<span>${i + 1}</span>`);
    const badge = el('div', 'badge'); badge.hidden = true;
    const sum = el('div', 'sum');
    const hit = el('div', 'hit'); hit.dataset.q = i; hit.setAttribute('role', 'button'); hit.setAttribute('aria-label', `Quartier ${i + 1}`);
    stage.append(slot, badge, sum);
    q.push({ slot, badge, sum, hit });
  }
  state.turnDeg = state.rot * 60;
  const layer = el('div'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  stage.append(layer);
  q.forEach((x) => stage.append(x.hit));
  const wrap = $('#stageWrap'); wrap.querySelectorAll('.gearDock').forEach((x) => x.remove());
  const dock = el('div', 'gearDock');
  const hold = el('button', 'gearBtn'); hold.type = 'button'; hold.setAttribute('aria-label', 'Maintenir pour voir mes cartes'); hold.innerHTML = holdGearSvg();
  const side = el('div', 'gearSide'), minis = el('div', 'miniGears'), cap = el('span', 'gearCap', 'Maintenir pour voir mes cartes');
  side.append(minis, cap);
  const setPeek = (v) => { if (state.peek !== v) { state.peek = v; hold.classList.toggle('on', v); renderStage(); } };
  hold.addEventListener('pointerdown', (ev) => { ev.preventDefault(); try { hold.setPointerCapture(ev.pointerId); } catch (_) {} setPeek(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach((t) => hold.addEventListener(t, () => setPeek(false)));
  hold.addEventListener('contextmenu', (ev) => ev.preventDefault());
  hold.addEventListener('keydown', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); setPeek(true); } });
  hold.addEventListener('keyup', () => setPeek(false));
  const chat = el('button', 'chatBtn', '💬<i class="chatDot" hidden></i>'); chat.type = 'button'; chat.hidden = true; chat.setAttribute('aria-label', 'Discussion avec les joueurs');
  chat.addEventListener('click', () => Chat.toggle());
  const snd = el('button', 'sndBtn', Bgm.isOn('all') ? '🔊' : '🔇'); snd.type = 'button'; snd.title = 'Couper tout le son';
  snd.addEventListener('click', () => setAllSound(!Bgm.isOn('all')));
  const sp = el('span'); sp.style.flex = '1';
  dock.append(hold, side, sp, chat, snd);
  wrap.append(dock);
  parts = { clock, svg, svgTop, gearOut, gearIn, cones, needle, q, layer, hold, minis, dock, chat, gkey: '', tkey: '' };
  cardEls.clear();
}

const ang = (qi) => qi * 60 + state.offset;             // centre du quartier qi (30° = cartes au milieu des secteurs)
const needleRest = () => ang(state.needle) - 30;        // l'aiguille repose ENTRE deux quartiers
const curLevel = () => ({ ...state.level, needle: state.needle });
const rad = (d) => (d * Math.PI) / 180;
const unit = (qi) => ({ x: Math.sin(rad(ang(qi))), y: -Math.cos(rad(ang(qi))) });

function geom() {
  const S = stage.clientWidth;
  const mob = S < 560, D = S * (mob ? 0.40 : 0.44), R = D / 2;
  const ch = S * 0.165, cw = (ch * 240) / 440;
  const gap = Math.max(26, S * (mob ? 0.075 : 0.05));
  return { S, c: S / 2, D, R, cw, ch, gap, mob, r0: R + gap + ch / 2 };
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

/* Pendant la révélation : les cartes du quartier sont côte à côte, toutes entièrement visibles. */
function fanCenter(g, qi, idx, n) {
  const u = unit(qi), k = idx - (n - 1) / 2;
  const sx = u.y > 0.01 ? -1 : 1;                                   // toujours rangées de gauche à droite
  const px = -u.y * sx, py = u.x * sx;                              // direction perpendiculaire au rayon
  const step = g.cw * Math.abs(px) + g.ch * Math.abs(py) + 3;
  return { x: g.c + u.x * g.r0 + px * k * step, y: g.c + u.y * g.r0 + py * k * step };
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
  const { clock, svg, svgTop, gearOut, gearIn, cones, needle, q, layer } = parts;
  const lvl = state.level;

  Object.assign(clock.style, { left: g.c - g.R + 'px', top: g.c - g.R + 'px', width: g.D + 'px', height: g.D + 'px' });
  svg.setAttribute('width', g.D); svg.setAttribute('height', g.D); svg.setAttribute('viewBox', `0 0 ${g.D} ${g.D}`);
  svg.style.left = g.c - g.R + 'px'; svg.style.top = g.c - g.R + 'px';
  [svgTop, gearIn].forEach((e) => { e.setAttribute('width', g.D); e.setAttribute('height', g.D); e.setAttribute('viewBox', `0 0 ${g.D} ${g.D}`); e.style.left = g.c - g.R + 'px'; e.style.top = g.c - g.R + 'px'; });
  gearOut.setAttribute('width', g.S); gearOut.setAttribute('height', g.S); gearOut.setAttribute('viewBox', `0 0 ${g.S} ${g.S}`);
  clock.style.display = 'none';
  const R = g.R, pt = (r, d) => [R + r * Math.sin(rad(d)), R - r * Math.cos(rad(d))], f = (n) => n.toFixed(1);
  const s = clockArt(R, lvl.theme);
  let t = '';
  // numéro du secteur (selon l'aiguille), sur le marbre
  for (let i = 0; i < QUARTERS; i++) {
    const [x, y] = pt(R * 0.875, ang(i)), nn = ((i - state.needle + QUARTERS) % QUARTERS) + 1;
    t += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.075)}" fill="#1c100b" stroke="url(#brass)" stroke-width="1.2"/><text x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central" fill="#f3dc9a" font-family="Georgia,serif" font-weight="700" font-size="${f(R * 0.095)}">${nn}</text>`;
  }
  // séparateurs de secteurs : fil de laiton et losange sur le boîtier
  for (let i = 0; i < QUARTERS; i++) {
    const d = ang(i) + 30, [x1, y1] = pt(R * 0.2, d), [x2, y2] = pt(R * 0.73, d);
    t += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#f7dfa0" stroke-opacity=".5" stroke-width="1.2" stroke-dasharray="1 4" stroke-linecap="round"/>`;
    const [a, b] = pt(R * 0.75, d), [c, e2] = pt(R * 1.0, d), [l1, l2] = pt(R * 0.875, d - 4), [r1, r2] = pt(R * 0.875, d + 4);
    t += `<path d="M${f(a)} ${f(b)} L${f(l1)} ${f(l2)} L${f(c)} ${f(e2)} L${f(r1)} ${f(r2)}Z" fill="url(#brass)" stroke="#3a2710" stroke-width="1"/>`;
  }
  t += clockHub(R, lvl.noLimit, '', lvl.noFaceUp, lvl.perQuarter);
  if (state.active != null)
    t += `<path d="${wedge(g.R, ang(state.active), g.R * 0.6, g.R * 0.99)}" fill="rgba(243,220,154,.22)" stroke="#f3dc9a" stroke-width="1.5"/>`;
  svgTop.innerHTML = t;
  svg.innerHTML = s;
  svg.style.transform = `rotate(${state.turnDeg}deg)`;              // le plateau tourne, l'aiguille reste au nord
  parts.dock.style.width = Math.max(g.S, Math.min(320, $('#stageWrap').clientWidth)) + 'px'; parts.chat.hidden = !(isOnline() && (state.phase === 'discussion' || state.phase === 'result'));
  if (parts.chat.hidden) Chat.close(); else Chat.refreshDot();
  {
    const total = lvl.noFaceUp ? 0 : state.rappel + state.bonus, used = Math.min(total, state.faceUsed), res = Math.min(total - used, state.glow.size), tk = `${total}|${used}|${state.bonus}|${res}`;
    if (parts.tkey !== tk) {
      parts.tkey = tk;
      parts.minis.innerHTML = Array.from({ length: total }, (_, i) => miniGearSvg(i < total - used ? (i >= total - used - res ? 'on res' : 'on') : 'off', i >= state.rappel)).join('');
      parts.minis.title = lvl.noFaceUp ? 'Cartes visibles interdites' : `${total - used} indice${total - used > 1 ? 's' : ''} restant${total - used > 1 ? 's' : ''} sur ${total}`;
    }
  }
  {
    cones.setAttribute('width', g.S); cones.setAttribute('height', g.S); cones.setAttribute('viewBox', `0 0 ${g.S} ${g.S}`);
    const rOut = g.S * 0.75;
    let k = `<defs><radialGradient id="coneG" cx="${g.c}" cy="${g.c}" r="${rOut}" gradientUnits="userSpaceOnUse"><stop offset="${(g.R / rOut).toFixed(3)}" stop-color="#f3dc9a" stop-opacity="1"/><stop offset=".62" stop-color="#f3dc9a" stop-opacity=".35"/><stop offset=".68" stop-color="#f3dc9a" stop-opacity="0"/></radialGradient></defs>`;
    for (let i = 0; i < QUARTERS; i++) {
      const hasRule = !!((lvl.quarters[(i - state.needle + QUARTERS) % QUARTERS].rules || [])[0]);
      k += `<path d="${wedge(g.c, ang(i), g.R * 0.97, rOut)}" fill="url(#coneG)" fill-opacity="${hasRule ? 0.3 : (i % 2 ? 0.05 : 0.09)}" stroke="rgba(243,220,154,${hasRule ? 0.4 : 0.14})" stroke-width="1"/>`;
    }
    cones.innerHTML = k;
  }
  const gk = `${g.S}|${g.R}|${state.offset}`;
  if (parts.gkey !== gk) {
    parts.gkey = gk;
    const cx = g.c, cy = g.c;
    let o = GEAR_DEFS;
    for (let i = 0; i < QUARTERS; i++) {                          // 6 gros engrenages derrière le plateau, aux séparations des secteurs
      const d = ang(i) + 30;
      o += gear(cx + R * 1.0 * Math.sin(rad(d)), cy - R * 1.0 * Math.cos(rad(d)), R * 0.17, 12, { dur: 46, dir: i % 2 ? -1 : 1, phase: i * 13 });
    }
    gearOut.innerHTML = o;
    const Ri = R, c = R, fo = { op: 0.2 };
    gearIn.innerHTML = GEAR_DEFS + `<defs><clipPath id="faceIn"><circle cx="${c}" cy="${c}" r="${Ri * 0.73}"/></clipPath></defs><g clip-path="url(#faceIn)">`
      + gear(c - Ri * 0.3, c + Ri * 0.25, Ri * 0.34, 16, { ...fo, dur: 90, dir: 1 })
      + gear(c + Ri * 0.114, c - Ri * 0.097, Ri * 0.24, 11, { ...fo, dur: 62, dir: -1, phase: 12 })
      + gear(c + Ri * 0.32, c + Ri * 0.28, Ri * 0.22, 10, { ...fo, dur: 56, dir: 1, phase: 20 })
      + gear(c - Ri * 0.12, c - Ri * 0.38, Ri * 0.14, 8, { ...fo, dur: 30, dir: 1, phase: 5 }) + `</g>`;
  }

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
  const picked = state.selected && state.cards[state.selected];
  const open = (qi) => state.phase !== 'pose' || (picked ? canPlaceOn(lvl, state.needle, state.placements.length, picked.value, qi)
    : [null, qi].includes(forcedQuarter(lvl, state.needle, state.placements.length)));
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
    Q.hit.style.pointerEvents = canAct && open(qi) ? 'auto' : 'none';
    Q.slot.classList.toggle('locked', !open(qi));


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
      const c = state.phase === 'resolution' && state.active === qi ? fanCenter(g, qi, idx, n) : cardCenter(g, qi, idx, n);
      placeBox(e, c.x, c.y, g.cw, g.ch);
      e.style.zIndex = it.ghost ? 99 : idx + 1;
    });
  }
  for (const [k, e] of cardEls) if (!alive.has(k)) { e.remove(); cardEls.delete(k); }

  // règle du centre : pastille posée sur l'anneau de l'aiguille
  let mid = stage.querySelector('.centerRule');
  if (!mid) { mid = el('button', 'centerRule'); mid.type = 'button'; stage.append(mid); }
  const order = ORDERS[lvl.order], rule = lvl.bird && BIRD_RULE[lvl.bird.mode];
  const two = lvl.perQuarter;
  mid.hidden = !order && !rule && !two;
  if (order || rule || two) {
    const twoText = two ? `Exactement ${two} cartes devant chaque quartier` + (lvl.diff ? '. On compte la différence entre les deux : elle doit monter depuis l’aiguille (les autres défis gardent la somme)' : '') : '';
    mid.textContent = two ? `${two} 🂠` : order ? order.label : rule.icon; mid.title = two ? twoText : order ? order.text : rule.text;
    if (two) mid.innerHTML = lvl.diff ? '<i class="miniCard" aria-hidden="true"></i>−<i class="miniCard" aria-hidden="true"></i>' : `${two}<i class="miniPair" aria-hidden="true"></i>`;
    mid.onclick = () => (two ? showInfoPopup('Règle du centre', lvl.diff ? 'Soustraction' : `${two} cartes`, [`${twoText}.`, 'Jugé à la résolution.']) : order ? showCenterPopup(order) : birdPopup(lvl));
    mid.style.left = g.c + 'px'; mid.style.top = g.c + 'px'; mid.style.fontSize = Math.max(11, Math.min(17, g.S * 0.034)) + 'px';
  }

  // défis : dans le cône du quartier, derrière les cartes ; la rotation suit un arc de cercle
  const rb = g.R + g.gap / 2;
  for (let p = 0; p < QUARTERS; p++) {
    const badge = q[p].badge, pos = (p + state.rot) % QUARTERS, rules = lvl.quarters[pos].rules || [], move = lvl.quarters[pos].move;
    badge.hidden = !rules.length && !move;
    if (badge.hidden) continue;
    const qi = (state.needle + pos) % QUARTERS, a = ang(state.needle + p) + state.turnDeg;
    badge.innerHTML = move ? moveLabel(move) : rules.map(ruleLabel).join(' · ');
    badge.className = 'badge ' + (move ? (move > 0 ? 'move cw' : 'move ccw') : rules[0].color || ''); badge.title = 'Toucher pour voir l’explication';
    badge.onclick = move ? () => showInfoPopup(`Quartier n°${((qi - state.needle + QUARTERS) % QUARTERS) + 1}`, moveLabel(move), [`${describeMove(move)}.`]) : () => showRulePopup(qi, rules);
    badge.style.fontSize = Math.max(14, Math.min(18, g.S * 0.042)) + 'px';
    badge.style.left = g.c + 'px'; badge.style.top = g.c + 'px';
    badge.style.transform = `translate(-50%,-50%) rotate(${a}deg) translateY(${-rb}px) rotate(${-a}deg)`;
  }
  renderBird(g, lvl);
  stage.classList.toggle('canPlace', canAct && !state.pending);
}

/* =============================  PANNEAU  ============================= */
const stepsHtml = (cur) => {
  const L = [['discussion', '1 Discussion'], ['pose', '2 Pose'], ['resolution', '3 Résolution']];
  const idx = { discussion: 0, pose: 1, resolution: 2, result: 3 }[cur];
  return `<div class="steps">${L.map(([k, t], i) => `<span class="${i === idx ? 'on' : i < idx ? 'done' : ''}">${t}</span>`).join('')}</div>`;
};

function rulesBlock() {
  const lvl = state.level;
  const rows = lvl.quarters.map((qd, i) => (!qd.rules.length ? '' : `<li><span class="qn">${i + 1}</span>
    <span class="qt">${qd.rules.map((r) => `<span><b>${ruleLabel(r)}</b>${describeRule(r)}</span>`).join('')}</span></li>`)).join('');
  const moves = lvl.quarters.map((qd, i) => (!qd.move ? '' : `<li><span class="qn">${i + 1}</span><span class="qt"><span><b>${moveLabel(qd.move)}</b>${describeMove(qd.move)}</span></span></li>`)).join('');
  const bird = !lvl.bird ? '' : `<li><span class="qn mid">${BIRD_RULE[lvl.bird.mode].icon}</span><span class="qt"><span><b>Oiseau de Sable</b>${BIRD_RULE[lvl.bird.mode].text}. Il part du n°${lvl.bird.start + 1} et avance de ${lvl.bird.step} (sens horaire) quand une carte est jouée à sa place.</span>${lvl.renaissance ? '<span><b>Jeton Renaissance</b>Il se retourne à chaque carte jouée sur l’Oiseau. Côté Nuit (au départ) : aucune carte visible.</span>' : ''}</span></li>`;
  const center = lvl.order ? `<li><span class="qn mid">◎</span><span class="qt"><span><b>${ORDERS[lvl.order].label}</b>Au centre : ${ORDERS[lvl.order].text.toLowerCase()}</span></span></li>` : '';
  const minus = lvl.diff ? `<li><span class="qn mid">−</span><span class="qt"><span><b>Soustraction</b>Au centre : dans chaque quartier, plus grande carte − plus petite. Ce sont ces résultats qui doivent monter ; les autres défis gardent la somme.</span></span></li>` : '';
  const two = lvl.perQuarter ? `<li><span class="qn mid">◎</span><span class="qt"><span><b>${lvl.perQuarter} cartes</b>Au centre : exactement ${lvl.perQuarter} cartes devant chaque quartier (jugé à la résolution)</span></span></li>` : '';
  return `<div class="clockRules"><h3>Règles de l’horloge</h3>
    ${rows || center || bird || two ? `<ul class="qrules">${bird}${center}${two}${minus}${rows}${moves}</ul><p class="qlegend">Le chiffre rond est le n° du quartier, compté depuis l’aiguille.</p>` : ''}
    <ul class="common"><li>${lvl.perQuarter ? `Exactement ${lvl.perQuarter} cartes` : 'Au moins 1 carte'} par quartier</li><li>${lvl.diff ? 'Différences' : 'Sommes'} croissantes (≥) depuis l’aiguille</li>
    <li>${lvl.noLimit ? 'Pas de limite à 24' : '24 maximum par quartier'}</li>${lvl.noFaceUp ? '<li class="alert">Aucune carte face visible</li>' : ''}</ul></div>`;
}

/* boutons pour tourner le plateau (chapitres où les joueurs placent les défis) */
const turnHtml = () => !state.level.turnable ? '' : `<div class="turnBox"><button type="button" class="btn alt" data-a="turn" data-v="-1" aria-label="Tourner le plateau vers la gauche">⟲</button>
  <span><b>Tournez le plateau</b><small>pour placer les défis face à l’aiguille</small></span>
  <button type="button" class="btn alt" data-a="turn" data-v="1" aria-label="Tourner le plateau vers la droite">⟳</button></div>`;

function setRot(rot) {
  const next = ((rot % QUARTERS) + QUARTERS) % QUARTERS;
  const delta = ((next * 60 - state.turnDeg) % 360 + 540) % 360 - 180;   // chemin le plus court
  state.turnDeg += delta; state.rot = next;
  state.level = turned(levelOf(state.level.id, state.ren), next);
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

/* téléphone, pendant la pose : dos des cartes des autres (nombre et couleur) ; la réserve est estompée */
function othersStrip(myIdx) {
  return `<div class="others onlyM">${state.players.map((p, i) => {
    if (i === myIdx) return '';
    const back = (c, rsv) => `<img class="${c.color}${rsv ? ' rsv' : ''}" src="${backSrc(c.color)}" alt="${COLOR_NAME[c.color]}${rsv ? ' en réserve' : ''}">`;
    const imgs = p.hand.map((c) => back(c)).join('') + p.reserve.map((c) => back(c, true)).join('');
    return `<div class="other ${i === state.cur ? 'cur' : ''}"><span>${isOnline() ? pName(p, i) : 'J' + (i + 1)}</span>${imgs || '<em>plus de carte</em>'}</div>`;
  }).join('')}</div>`;
}

const blindLine = () => {
  if (state.level.noFaceUp) return '<p class="hint forced">Cartes visibles interdites sur cette horloge.</p>';
  return canFaceUp(state.level, state.needle, state.placements) ? '' : '<p class="hint forced">Jeton Renaissance côté Nuit : pas de carte visible.</p>';
};
/* où est l'oiseau */
function birdLine() {
  const t = birdTrace(state.level, state.needle, state.placements);
  if (!t) return '';
  return `<p class="hint forced">Oiseau de Sable au quartier n°${t.pos + 1}.</p>`;
}

const roomLine = () => isOnline() ? `<p class="dim" style="font-size:12px;margin:-6px 0 0">Salon « ${esc(state.net.lob.meta.name)} » · code ${esc(state.net.code)}</p>` : '';

function renderPanel() {
  $('#lvlTitle').textContent = state.level.title + (state.level.renaissance ? ' · Expert' : '');
  $('#btnReset').hidden = false;
  $('#btnReset').textContent = isOnline() ? 'Quitter' : 'Menu';
  const P = state.phase, online = isOnline();
  document.body.dataset.phase = P;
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
        ${state.level.chapterNo !== 'I' ? '' : `<div class="field"><span>Aiguille <small class="dim">(avant le n°)</small></span><span class="seg">${[0, 1, 2, 3, 4, 5].map((n) => `<button data-a="needle" data-v="${n}" class="${state.needle === n ? 'on' : ''}">${n + 1}</button>`).join('')}</span></div>`}
        ${state.level.ext ? '' : expertCard(state.ren, 'data-a="ren"')}
        <div class="field"><span>Décalage des quartiers</span><span class="row" style="flex-wrap:nowrap"><input type="range" id="offset" data-a="offset" min="-30" max="60" step="5" value="${state.offset}" style="width:120px;accent-color:var(--gold)"><b id="offVal" style="width:42px;text-align:right">${state.offset}°</b></span></div>
        <div class="field"><span>Écran de passage <small class="dim">(mains cachées entre amis)</small></span><label class="switch"><input type="checkbox" id="cover" ${state.cover ? 'checked' : ''} data-a="cover"></label></div>
      </div>
      ${rulesBlock()}
      <div class="row"><button class="btn" data-a="start">Commencer l’épreuve</button>${state.level.id === '1-1' ? '<button class="btn alt" data-a="demo">Voir l’exemple du livret</button>' : ''}</div>`;
  }

  if (P === 'discussion') {
    const myIdx = online ? state.me : state.peekHand;
    const faces = (i) => `<div class="myhand ro">${(state.players[i] ? state.players[i].hand : []).map((c) => `<span class="hc"><img src="${frontSrc(c)}" alt="${cardLabel(c)}"></span>`).join('')}</div>`;
    h = `${stepsHtml('discussion')}<h2>Discussion</h2><div class="hideM">${roomLine()}</div>${turnHtml()}${rulesBlock()}${blindLine()}
      <p>${online ? 'Regarde tes cartes (toi seul·e les vois) et discutez avec 💬 pour décider qui commence.' : 'Chacun regarde sa main à tour de rôle, puis décidez qui commence.'}</p>`;
    if (online) h += `<div><h3>Tes cartes</h3>${faces(state.me)}</div>`;
    else h += `<div><div class="field"><span>Voir la main de</span><span class="seg">${state.players.map((_, i) => `<button data-a="peekhand" data-v="${i}" class="${state.peekHand === i ? 'on' : ''}">J${i + 1}</button>`).join('')}</span></div>${myIdx != null ? faces(myIdx) : '<p class="dim">Touche un joueur pour afficher sa main (retouche pour la masquer).</p>'}</div>`;
    h += `<div><h3>Cartes de chacun (dos)</h3>${handsOverview()}</div>
      ${state.nPlayers === 2 ? '<p class="note">À 2 joueurs : lot de 4 cartes + réserve de 2 (translucide), ajoutée dès que tu as posé ta 2e carte.</p>' : ''}`;
    if (online) h += `<p class="note">Le premier qui clique devient le premier joueur, et la pose commence aussitôt.</p><button class="btn" data-a="claim">Je commence !</button>`;
    else h += `<div class="field"><span>Qui joue la 1<sup>re</sup> carte ?</span><span class="seg">${state.players.map((_, i) => `<button data-a="starter" data-v="${i}" class="${state.starter === i ? 'on' : ''}">J${i + 1}</button>`).join('')}</span></div>
      <button class="btn" data-a="toPose">Nous avons regardé nos cartes → Pose</button>`;
  }

  if (P === 'pose') {
    const left = state.rappel + state.bonus - state.faceUsed;
    const idx = online ? state.me : state.cur;
    const mine = state.players[idx] || { hand: [] };
    const turnTxt = state.cur < 0 ? '' : online ? (myTurn() ? 'À toi de jouer' : `Au tour de ${pName(state.players[state.cur], state.cur)}`) : `Au tour de Joueur ${state.cur + 1}`;
    h = `${stepsHtml('pose')}<h2>Pose <small class="dim" style="font:13px system-ui">${state.placements.length}/12 cartes</small></h2><div class="hideM">${roomLine()}</div>
      <div class="poseBar onlyM"><b>Pose ${state.placements.length}/12</b><span>${turnTxt}</span></div>`;
    if (state.cur < 0) {
      h += `<div class="cover"><div class="big">12 cartes posées</div><p class="dim">On passe à la Résolution…</p></div>`;
    } else if (!online && state.cover && !state.handShown) {
      h += `<div class="cover"><div class="big">Joueur ${state.cur + 1}</div><p class="dim">Passez l’appareil. Les autres détournent le regard.</p><button class="btn" data-a="show">Afficher ma main</button></div>`;
    } else {
      const can = myTurn(), free = left - [...state.glow].filter((id) => mine.hand.some((c) => c.id === id)).length;
      h += `${othersStrip(idx)}<div><h3>${online ? (can ? 'À toi de jouer' : `Au tour de ${pName(state.players[state.cur], state.cur)}`) : `Au tour de Joueur ${state.cur + 1}`}</h3>
        <div class="myhand">${mine.hand.map((c) => `<button class="hc ${state.selected === c.id ? 'sel' : ''} ${state.glow.has(c.id) && canFaceUp(state.level, state.needle, state.placements) ? 'vis' : ''} ${canPlay(state.level, mine.hand, c.id) ? '' : 'off'}" data-id="${c.id}" ${can && canPlay(state.level, mine.hand, c.id) ? `data-a="pick" data-v="${c.id}"` : ''} aria-label="${cardLabel(c)}"><img src="${frontSrc(c)}" alt="${cardLabel(c)}"></button>`).join('')}</div></div>
        ${forcedQuarter(state.level, state.needle, state.placements.length) !== null ? `<p class="hint forced">Cette carte doit aller sur le quartier n°${((forcedQuarter(state.level, state.needle, state.placements.length) - state.needle + QUARTERS) % QUARTERS) + 1}.</p>` : ''}
        ${state.level.order ? `<p class="hint forced">${ORDERS[state.level.order].text}.</p>` : ''}
        ${birdLine()}
        ${blindLine()}${Progress.isDone('1-1') || state.level.noFaceUp ? '' : `<p class="dim hint">${can ? (state.selected ? 'Touche le quartier où la poser.' : 'Touche une carte, puis un quartier.') : 'Tu peux préparer ta main en attendant ton tour.'} Appui long 1,5 s = carte visible (re-appui long : annuler) · ${free} indice${free > 1 ? 's' : ''} libre${free > 1 ? 's' : ''}.</p>`}`;
    }
    h += `<div class="hideM"><h3>Mains (dos)</h3>${handsOverview()}</div>`;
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
    else if (!r.success) h += `<p class="note">Défaite : <b>+1 indice</b> (carte face visible) à la prochaine partie, ${state.bonus}/3 indices bonus.</p>`;
    if (!online && !state.demo && r.success) h += `<p class="note">Partie locale : elle ne compte pas dans la progression.</p>`;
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
  if (panel.dataset.ph !== P) { panel.dataset.ph = P; panel.scrollTop = 0; Fade.into(panel); }     // nouvelle phase : panneau remis en haut
}

let turnShown = null;
function announceTurn() {
  if (state.phase !== 'pose' || state.net?.broken) { turnShown = null; return; }
  if (state.cur < 0 || !myTurn() || (!isOnline() && state.cover && !state.handShown)) return;
  const k = `${state.mode}|${state.attempts}|${state.placements.length}`;
  if (k === turnShown) return;
  turnShown = k; Sand.show('À ton tour');
}

let clockShown = null;
function renderAll() {
  if (state.level.ext) document.body.dataset.ext = state.level.ext; else delete document.body.dataset.ext;
  if (clockShown !== state.level.id) { if (clockShown) Fade.into(stage, 500); clockShown = state.level.id; }
  if (state.phase !== 'resolution') { Sfx.stop(); camera(null); } renderPanel(); renderStage(); announceTurn(); }

/* =============================  DÉROULEMENT  ============================= */
function resetBoard() {
  state.runId++;
  state.revealed = new Set(); state.sums.fill(null); state.qstat.fill(null);
  state.active = null; state.needleAngle = needleRest(); state.selected = state.pending = null; state.pendingFace = false; state.glow.clear();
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
  if (state.nPlayers === 2 && p.played === 2 && p.reserve.length) { p.hand.push(...p.reserve); p.reserve = []; }
  if (state.placements.length >= 12 || birdFailed(state.level, birdTrace(state.level, state.needle, state.placements))) {
    state.cur = -1; renderAll(); setTimeout(() => runResolution(false), 700); return;
  }
  let next = (state.cur + 1) % state.nPlayers, guard = 0;
  while (!state.players[next].hand.length && guard++ < state.nPlayers) next = (next + 1) % state.nPlayers;
  state.cur = next; state.handShown = !state.cover; renderAll();
}

/* Caméra de la révélation : zoom sur le quartier visé par l'aiguille, puis retour à la vue d'ensemble. */
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
function camera(qi) {
  if (qi == null || calm.matches) { stage.style.transform = ''; return; }
  const g = geom(), u = unit(qi), n = state.placements.filter((p) => p.quarter === qi).length;
  // zoom modéré, réduit encore si la rangée de cartes est longue
  const span = n * (g.cw * Math.abs(u.y) + g.ch * Math.abs(u.x) + 3) + g.cw;
  const k = Math.max(1.15, Math.min(g.mob ? 1.55 : 1.45, g.S / span));
  const r = g.r0 - g.ch * 0.3;                                      // entre la somme et les cartes
  const midY = g.S / 2 + Math.max(0, ($('#stageWrap').clientHeight - 74 - g.S) / 2);   // milieu de la zone libre
  stage.style.transform = `translate(${g.S / 2 - k * (g.c + u.x * r)}px, ${midY - k * (g.c + u.y * r)}px) scale(${k})`;
}

async function runResolution(demo) {
  const token = ++state.runId, alive = () => token === state.runId;
  state.phase = 'resolution'; state.demo = demo;
  Sfx.start();
  state.revealed = new Set(); state.sums.fill(null); state.qstat.fill(null); state.active = null; state.selected = state.pending = null;
  const ev = evaluate(curLevel(), state.placements);
  state.needleAngle = needleRest(); renderAll(); await sleep(600); if (!alive()) return;
  const line = (t) => { const l = $('#resLine'); if (l) l.textContent = t; };
  if (ev.stopped) return birdStop(ev, demo, alive, line);
  let prev = -Infinity;
  for (let k = 0; k < QUARTERS; k++) {
    const qi = ev.order[k];
    state.active = qi; state.needleAngle = ang(state.needle) + k * 60; renderStage(); camera(qi); line(`Quartier n°${k + 1}…`); await sleep(950); if (!alive()) return;
    const lv = curLevel(), seen = [];
    for (const p of ev.quarters[qi].cards) {
      state.revealed.add(p.card.id); seen.push(p.card.value);
      const sum = seen.reduce((a, b) => a + b, 0), hi = Math.max(...seen), lo = Math.min(...seen), alone = lv.diff && seen.length < 2;
      state.sums[qi] = alone ? null : quarterValue(lv, seen); renderStage();
      line(`Quartier n°${k + 1} : ${!lv.diff ? sum : alone ? sum : `${hi} − ${lo} = ${hi - lo} (somme ${sum})`}`); await sleep(800); if (!alive()) return;
    }
    const value = ev.quarters[qi].value; state.sums[qi] = value;
    state.qstat[qi] = value >= prev ? 'ok' : 'bad'; prev = value; renderStage(); await sleep(250); if (!alive()) return;
  }
  state.active = null; state.needleAngle = needleRest() + 360; renderStage(); camera(null); await sleep(2800); if (!alive()) return;      // toutes les cartes retournées, bien en vue
  Sfx.stop();
  showResult(ev);
  if (!isOnline() && !demo) state.bonus = ev.success ? 0 : Math.min(3, state.bonus + 1);
  renderAll();
}

/* L'oiseau heurte l'aiguille : elle vire au rouge et tremble, les cartes posées se dévoilent, échec. */
async function birdStop(ev, demo, alive, line) {
  line('L’Oiseau de Sable a franchi l’aiguille !');
  await sleep(500); if (!alive()) return;                      // fin de son vol
  stage.classList.add('birdStop'); if (navigator.vibrate) navigator.vibrate([60, 40, 120]);
  await sleep(900); if (!alive()) return;
  state.placements.forEach((p) => state.revealed.add(p.card.id)); renderStage();
  await sleep(1500); if (!alive()) return;
  Sfx.stop();
  showResult(ev);
  if (!isOnline() && !demo) state.bonus = Math.min(3, state.bonus + 1);
  renderAll();
}

function showResult(ev) {
  state.result = ev; state.badQuarters = new Set(ev.checks.filter((c) => !c.ok).flatMap((c) => c.quarters)); state.phase = 'result';
}

function runDemo() {
  state.ren = false; state.level = levelById(state.level.id);
  state.cards = {}; state.players = []; state.demo = true;
  state.placements = bookExample(); state.placements.forEach((p) => (state.cards[p.card.id] = p.card));
  runResolution(true);
}

/* ---------- Synchronisation en ligne (appelée par online.js à chaque mise à jour du salon) ---------- */
function syncGame(lob) {
  const g = lob.game, meta = lob.meta, N = state.net, pm = lob.players || {};
  N.lob = lob; Chat.onSync();
  const order = arr(g.order);
  N.broken = order.some((u) => !pm[u]);
  state.mode = 'online';
  const sameClock = state.level.id === g.levelId;
  state.ren = !!g.ren; state.level = levelOf(g.levelId, state.ren); state.needle = state.level.needle; state.offset = 30; state.cover = false;
  if (!sameClock) { state.rot = 0; state.turnDeg = 0; }
  setRot(g.rot || 0);
  N.levelIdx = Math.max(0, meta.levelsArr.indexOf(g.levelId));
  const key = g.levelId + '#' + g.attempt;
  if (state.key !== key) { state.key = key; state.animStarted = false; resetBoard(); }

  state.bonus = g.bonus || 0; state.faceUsed = g.faceUsed || 0; state.attempts = g.attempt; state.lotB = !!g.lotB;
  state.players = order.map((u) => ({
    uid: u, name: (pm[u] || {}).name || '?',
    hand: arr((g.hands || {})[u]).map(cardFromId), reserve: arr((g.reserve || {})[u]).map(cardFromId), played: ((g.played || {})[u]) || 0,
  }));
  state.nPlayers = order.length; state.me = order.indexOf(Net.uid);
  state.cur = g.turn ? order.indexOf(g.turn) : -1;
  // enregistré dès la réception : compte aussi chez un ami, même si l'hôte relance avant la fin de l'animation
  if (g.phase === 'resolution' && g.success && state.me >= 0) Progress.complete(g.levelId, !!g.ren);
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
  else if (a === 'turn') {
    if (state.phase !== 'discussion') return;
    if (isOnline()) Online.turnBoard(+v); else { setRot(state.rot + +v); renderAll(); }
  }
  else if (a === 'demo') runDemo();
  else if (a === 'starter') { state.starter = +v; renderPanel(); }
  else if (a === 'toPose') toPose();
  else if (a === 'show') { state.handShown = true; renderPanel(); announceTurn(); }
  else if (a === 'pick') { if (lp.fired) { lp.fired = false; return; } state.selected = state.selected === v ? null : v; state.pending = null; renderAll(); }
  else if (a === 'peekhand') { state.peekHand = state.peekHand === +v ? null : +v; renderPanel(); }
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
  if (a === 'ren') { state.ren = e.target.checked; state.level = levelOf(state.level.id, state.ren); renderAll(); }
  if (a === 'face') { state.pendingFace = e.target.checked; renderAll(); }
});
stage.addEventListener('click', (e) => {
  const h = e.target.closest('.hit'); if (!h || state.phase !== 'pose' || !state.selected || !myTurn()) return;
  if (!canPlaceOn(state.level, state.needle, state.placements.length, state.cards[state.selected].value, +h.dataset.q)) return;
  const hand = state.players[isOnline() ? state.me : state.cur]?.hand || [];
  if (!canPlay(state.level, hand, state.selected)) return;
  playNow(state.selected, +h.dataset.q);            // pose immédiate, sans validation
});
function playNow(cardId, quarter) {
  const faceUp = state.glow.has(cardId) && canFaceUp(state.level, state.needle, state.placements);
  state.glow.delete(cardId);
  state.pending = { cardId, quarter }; state.pendingFace = faceUp;
  return confirmPlay();
}

/* appui long 1,5 s sur une carte de la main : la rendre visible (surbrillance = jouée face visible) */
const lp = { t: null, fired: false };
function toggleGlow(id) {
  if (state.phase !== 'pose' || state.level.noFaceUp) return;
  if (!state.glow.has(id) && !canFaceUp(state.level, state.needle, state.placements)) return Sand.show('Nuit : cartes cachées');
  const idx = isOnline() ? state.me : state.cur, mine = state.players[idx];
  if (!mine || !mine.hand.some((c) => c.id === id)) return;
  if (state.glow.has(id)) state.glow.delete(id);
  else {
    const free = state.rappel + state.bonus - state.faceUsed - [...state.glow].filter((x) => mine.hand.some((c) => c.id === x)).length;
    if (free <= 0) { const m = parts && parts.minis; if (m) { m.classList.remove('nope'); void m.offsetWidth; m.classList.add('nope'); } return; }
    state.glow.add(id);
  }
  renderAll();
}
const lpCancel = () => { clearTimeout(lp.t); panel.querySelectorAll('.hc.holding').forEach((x) => x.classList.remove('holding')); };
panel.addEventListener('pointerdown', (e) => {
  const hc = e.target.closest('.hc[data-id]'); if (!hc) return;
  lp.fired = false; hc.classList.add('holding');
  lp.t = setTimeout(() => { lp.fired = true; lpCancel(); if (navigator.vibrate) navigator.vibrate(25); toggleGlow(hc.dataset.id); }, 1500);
});
['pointerup', 'pointercancel', 'pointerleave', 'pointermove'].forEach((t) => panel.addEventListener(t, (e) => { if (t === 'pointermove' && e.buttons === 0 && e.pointerType === 'mouse') return; if (t === 'pointermove') return; lpCancel(); }));
panel.addEventListener('contextmenu', (e) => { if (e.target.closest('.hc')) e.preventDefault(); });

function startLocal(levelId) {
  state.mode = 'local'; state.net = null; state.phase = 'setup'; state.placements = []; state.players = [];
  state.level = levelById(levelId); state.needle = state.level.needle; state.offset = 30; state.key = null;
  state.rot = 0; state.turnDeg = 0; state.ren = false;
  resetBoard(); document.body.dataset.view = 'game'; renderAll();
}
function goMenu() {
  Fade.go(() => { Sand.stop(); turnShown = null; Chat.reset(); state.runId++; return isOnline() ? Online.leave() : Online.showTitle(); });
}
$('#btnReset').addEventListener('click', goMenu);
new ResizeObserver(() => renderStage()).observe(stage);
buildBackground();
