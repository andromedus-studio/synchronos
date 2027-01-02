/* Synchronos — cadran original « Désert de nuit » (SVG) : laiton, ciel étoilé, dunes, sablier.
   clockArt(R, theme, p) : fond du cadran, carré de côté 2R ; theme = nuit | mirage | tempete | boss | sapins | lac | sousbois | arbredor | marais | nenuphars | roseaux | libellule | lagon | corail | abysses | tortue | recif | polypes | gorgones | corailor | gouffre | meduses | ballet | meduseor
   clockHub(R, noLimit, p, noFaceUp, perQuarter) : médaillon central (dessiné au-dessus des séparateurs) */
const FOREST = ['sapins', 'lac', 'sousbois', 'arbredor'];
const MARSH = ['marais', 'nenuphars', 'roseaux', 'libellule'];
const SEA = ['lagon', 'corail', 'abysses', 'tortue'];
const REEF = ['recif', 'polypes', 'gorgones', 'corailor'];
const DEEP = ['gouffre', 'meduses', 'ballet', 'meduseor'];
const DESERT = ['tourbillon', 'perles', 'vitraux', 'oiseaudor'];
const THEMES = {
  gouffre:  { brass: ['#f1ecff', '#9a8fc4', '#d9d0f2', '#4d4474'], leather: ['#2a2358', '#0d0a24'], sky: ['#6a54b8', '#43308a', '#241a58'] },
  meduses:  { brass: ['#f1ecff', '#9a8fc4', '#d9d0f2', '#4d4474'], leather: ['#261f52', '#0b0820'], sky: ['#5c48ac', '#382880', '#1c144c'] },
  ballet:   { brass: ['#e8e2ff', '#8a7cc0', '#cabdf0', '#40356c'], leather: ['#1f1a48', '#08061a'], sky: ['#503c9c', '#2e2070', '#150e3e'] },
  meduseor: { brass: ['#fff6c9', '#e0a92c', '#ffe27a', '#8a5a08'], leather: ['#241a5c', '#0a0724'], sky: ['#4a3a9e', '#241866', '#100a34'] },
  recif:    { brass: ['#f2fbf7', '#8fb8b4', '#d5ece6', '#4a6e70'], leather: ['#2b6a78', '#0d2c38'], sky: ['#2fa6d6', '#1b6fb4', '#123f86'] },
  polypes:  { brass: ['#f2fbf7', '#8fb8b4', '#d5ece6', '#4a6e70'], leather: ['#245f7a', '#0b2638'], sky: ['#3aa0dc', '#2563ad', '#1b2f7a'] },
  gorgones: { brass: ['#ffe9dc', '#c98f7c', '#f6cdb8', '#7a4a40'], leather: ['#2a4f78', '#0d1e38'], sky: ['#4a8fd4', '#4456a8', '#3a2a78'] },
  corailor: { brass: ['#fff6c9', '#e0a92c', '#ffe27a', '#8a5a08'], leather: ['#123f66', '#051a2e'], sky: ['#2b78b8', '#36408f', '#55296e'] },
  tourbillon: { brass: ['#ffd59a', '#b8641c', '#e8993f', '#64300a'], leather: ['#7a3308', '#2e1202'], sky: ['#2a1030', '#6e2a14', '#b8540f'] },
  perles:     { brass: ['#ffd59a', '#b8641c', '#e8993f', '#64300a'], leather: ['#86390a', '#331502'], sky: ['#4a1c10', '#9a4310', '#d9721a'] },
  vitraux:    { brass: ['#ffd59a', '#b8641c', '#e8993f', '#64300a'], leather: ['#8f3f0b', '#381803'], sky: ['#5a220c', '#a84e10', '#e8861f'] },
  oiseaudor:  { brass: ['#ffe9a8', '#d9820f', '#ffc04a', '#7a3c05'], leather: ['#a14d05', '#451c01'], sky: ['#6e2a08', '#c2630c', '#f59a1f'] },
  lagon:   { brass: ['#f7e3b0', '#bd9048', '#ecd08a', '#70501f'], leather: ['#155a6b', '#06222c'], sky: ['#1aa6b7', '#127a98', '#0b4f75'] },
  corail:  { brass: ['#ffe0c2', '#c98a55', '#f4c296', '#7b4a24'], leather: ['#1d4f6e', '#0a1f31'], sky: ['#1f8fa8', '#155f86', '#0c3a63'] },
  abysses: { brass: ['#d8e8ff', '#6f8fbe', '#b7ccee', '#33486e'], leather: ['#101f45', '#040a1a'], sky: ['#0b2a55', '#071a3a', '#030a1c'] },
  tortue:  { brass: ['#fff6c9', '#e0a92c', '#ffe27a', '#8a5a08'], leather: ['#8a6414', '#3d2704'], sky: ['#0e6f86', '#0a4a6b', '#062a48'] },
  marais:    { brass: ['#f7dfa0', '#b8863a', '#e8c675', '#6e4a1c'], leather: ['#1d4a48', '#0a201f'], sky: ['#0b2f3c', '#17585c', '#2d7b66'] },
  nenuphars: { brass: ['#ffe7ae', '#c48d37', '#f2cd78', '#7a501a'], leather: ['#24504a', '#0d2421'], sky: ['#0d3a52', '#1f6c74', '#4b9a78'] },
  roseaux:   { brass: ['#fbdc92', '#a9752a', '#e0b45c', '#5e3b10'], leather: ['#3a4a2a', '#161e0e'], sky: ['#10302a', '#2c5c3c', '#6f8a3a'] },
  libellule: { brass: ['#fff6c9', '#e0a92c', '#ffe27a', '#8a5a08'], leather: ['#8a6414', '#3d2704'], sky: ['#06262e', '#0f4f50', '#1f7a62'] },
  sapins:   { brass: ['#f7dfa0', '#b8863a', '#e8c675', '#6e4a1c'], leather: ['#1f3a24', '#0c1a10'], sky: ['#04121a', '#0e3a40', '#2f7060'] },
  lac:      { brass: ['#ffe7ae', '#c48d37', '#f2cd78', '#7a501a'], leather: ['#24443a', '#0e201b'], sky: ['#23485a', '#6fa08a', '#e6d7a0'] },
  sousbois: { brass: ['#fbdc92', '#a9752a', '#e0b45c', '#5e3b10'], leather: ['#33421c', '#151d0a'], sky: ['#0a1408', '#1f3d18', '#46682a'] },
  arbredor: { brass: ['#fff6c9', '#e0a92c', '#ffe27a', '#8a5a08'], leather: ['#8a6414', '#3d2704'], sky: ['#101a06', '#4d5a10', '#d9b13a'] },
  nuit:    { brass: ['#f7dfa0', '#b8863a', '#e8c675', '#6e4a1c'], leather: ['#3b2418', '#1c100b'], sky: ['#050d1f', '#10365a', '#2a6e78'] },
  mirage:  { brass: ['#ffe7ae', '#c48d37', '#f2cd78', '#7a501a'], leather: ['#5a2a22', '#2a100e'], sky: ['#3a1c3f', '#b4533f', '#f4b35e'] },
  tempete: { brass: ['#fbdc92', '#a9752a', '#e0b45c', '#5e3b10'], leather: ['#4a3114', '#221506'], sky: ['#3b2408', '#9a6418', '#e2a83e'] },
  boss:    { brass: ['#fff6c9', '#e0a92c', '#ffe27a', '#8a5a08'], leather: ['#8a6414', '#3d2704'], sky: ['#2a1602', '#a56f0c', '#ffd45a'] },
};

function clockArt(R, theme = 'nuit', p = '') {
  const T = THEMES[theme] || THEMES.nuit;
  const f = (n) => n.toFixed(1), pt = (r, d) => [R + r * Math.sin((d * Math.PI) / 180), R - r * Math.cos((d * Math.PI) / 180)];
  const circle = (r, attrs) => `<circle cx="${f(R)}" cy="${f(R)}" r="${f(R * r)}" ${attrs}/>`;
  const X = (k) => f(R + R * k), Y = X;
  let s = `<defs>
    <linearGradient id="${p}brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${T.brass[0]}"/><stop offset=".35" stop-color="${T.brass[1]}"/><stop offset=".65" stop-color="${T.brass[2]}"/><stop offset="1" stop-color="${T.brass[3]}"/></linearGradient>
    <linearGradient id="${p}leather" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.leather[0]}"/><stop offset="1" stop-color="${T.leather[1]}"/></linearGradient>
    <linearGradient id="${p}night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.sky[0]}"/><stop offset=".55" stop-color="${T.sky[1]}"/><stop offset="1" stop-color="${T.sky[2]}"/></linearGradient>
    <linearGradient id="${p}duneFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${theme === 'boss' ? '#ffd666' : '#b9774a'}"/><stop offset="1" stop-color="${theme === 'boss' ? '#b57a10' : '#6b3a2a'}"/></linearGradient>
    <linearGradient id="${p}duneMid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${theme === 'boss' ? '#e7a822' : '#8e5232'}"/><stop offset="1" stop-color="${theme === 'boss' ? '#7a4e06' : '#47241b'}"/></linearGradient>
    <linearGradient id="${p}duneNear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${theme === 'boss' ? '#b97d0c' : '#5a2f20'}"/><stop offset="1" stop-color="${theme === 'boss' ? '#3d2502' : '#1e0f0c'}"/></linearGradient>
    <clipPath id="${p}face"><circle cx="${f(R)}" cy="${f(R)}" r="${f(R * 0.73)}"/></clipPath>
    <filter id="${p}cs" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#000" flood-opacity=".55"/></filter></defs>`;
  // boîtier : laiton, couronne de cuir, graduations et rivets
  s += circle(0.985, `fill="url(#${p}brass)" filter="url(#${p}cs)"`);
  if (theme === 'boss' || theme === 'arbredor' || theme === 'libellule' || theme === 'tortue' || theme === 'corailor' || theme === 'meduseor' || theme === 'oiseaudor') for (let i = 0; i < 24; i++) {
    const [x1, y1] = pt(R * 0.97, i * 15 - 4), [x2, y2] = pt(R * 1.07, i * 15), [x3, y3] = pt(R * 0.97, i * 15 + 4);
    s += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}Z" fill="url(#${p}brass)"/>`;
  }
  s += circle(0.935, `fill="url(#${p}leather)" stroke="#3a2710" stroke-width="1.5"`);
  for (let i = 0; i < 72; i++) {
    const big = i % 6 === 0, [x1, y1] = pt(R * (big ? 0.79 : 0.815), i * 5), [x2, y2] = pt(R * 0.845, i * 5);
    s += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#e8c675" stroke-width="${big ? 1.8 : 0.8}" opacity="${big ? 0.95 : 0.55}"/>`;
  }
  for (let i = 0; i < 12; i++) { const [x, y] = pt(R * 0.96, i * 30 + 15); s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.016)}" fill="#fff0c4" stroke="#6e4a1c" stroke-width=".8"/>`; }
  s += circle(0.765, `fill="none" stroke="url(#${p}brass)" stroke-width="${f(R * 0.07)}"`);
  // paysage
  s += `<g clip-path="url(#${p}face)"><rect width="${f(2 * R)}" height="${f(2 * R)}" fill="url(#${p}night)"/>`;
  if (theme === 'nuit') {
  for (let i = 0; i < 55; i++) {
    const x = R * 0.3 + ((i * 97) % 140) * R * 0.01, y = R * 0.28 + ((i * 53) % 71) * R * 0.01;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${i % 9 ? 0.8 : 1.6}" fill="#fdf1cf" opacity="${(0.35 + (i % 5) * 0.13).toFixed(2)}"/>`;
  }
  // constellation
  const stars = [[-0.52, -0.2], [-0.4, -0.38], [-0.22, -0.33], [-0.1, -0.52], [0.06, -0.46]];
  s += `<polyline points="${stars.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="none" stroke="#bfe3e0" stroke-width=".8" opacity=".45"/>`;
  stars.forEach(([x, y]) => (s += `<circle cx="${X(x)}" cy="${Y(y)}" r="${f(Math.max(1.4, R * 0.013))}" fill="#fff6d8"/>`));
  // croissant de lune
  s += `<path d="M${X(0.36)} ${Y(-0.54)} A${f(R * 0.14)} ${f(R * 0.14)} 0 1 1 ${X(0.36)} ${Y(-0.26)} A${f(R * 0.18)} ${f(R * 0.18)} 0 0 0 ${X(0.36)} ${Y(-0.54)}Z" fill="#f6e6b4"/>`;
  } else if (theme === 'mirage') {
    s += `<circle cx="${X(-0.3)}" cy="${Y(-0.2)}" r="${f(R * 0.17)}" fill="#ffe3a1"/>`;
    [[0.3, -0.3, 0.36], [0.56, 0.0, 0.24], [0.06, 0.02, 0.2]].forEach(([x, y, w]) => {   // pyramides
      s += `<path d="M${X(x - w)} ${Y(0.35)}L${X(x)} ${Y(y)}L${X(x + w)} ${Y(0.35)}Z" fill="#c9823c"/><path d="M${X(x)} ${Y(y)}L${X(x + w)} ${Y(0.35)}H${X(x + w * 0.2)}Z" fill="#7d4526"/>`;
    });
  } else if (theme === 'tempete') {
    for (let i = 0; i < 240; i++) {                       // tourbillon de grains
      const a = i * 0.23, r = R * (0.08 + i * 0.0026);
      s += `<circle cx="${f(R + r * Math.cos(a) * 1.05)}" cy="${f(R - R * 0.12 + r * Math.sin(a) * 0.72)}" r="${f(Math.max(0.6, R * (0.004 + (i % 7) * 0.0016)))}" fill="${i % 4 ? '#ffe6a6' : '#fff6da'}" opacity="${(0.3 + (i % 6) * 0.11).toFixed(2)}"/>`;
    }
  } else if (theme === 'boss') {                          // boss : grand sablier d'or
    for (let i = 0; i < 90; i++) s += `<circle cx="${f(R * 0.3 + ((i * 97) % 140) * R * 0.01)}" cy="${f(R * 0.28 + ((i * 53) % 90) * R * 0.01)}" r="${i % 8 ? 0.9 : 2}" fill="#fff4c2" opacity="${(0.4 + (i % 5) * 0.14).toFixed(2)}"/>`;
    s += `<path d="M${X(-0.34)} ${Y(-0.56)}H${X(0.34)}C${X(0.34)} ${Y(-0.24)} ${X(0.05)} ${Y(-0.12)} ${X(0.05)} ${Y(0)}S${X(0.34)} ${Y(0.24)} ${X(0.34)} ${Y(0.56)}H${X(-0.34)}C${X(-0.34)} ${Y(0.24)} ${X(-0.05)} ${Y(0.12)} ${X(-0.05)} ${Y(0)}S${X(-0.34)} ${Y(-0.24)} ${X(-0.34)} ${Y(-0.56)}Z" fill="#fff0b0" fill-opacity=".22" stroke="#fff0b0" stroke-width="${f(Math.max(1.5, R * 0.022))}" stroke-linejoin="round"/>`;
  }
  if (DESERT.includes(theme)) s += desertArt(R, theme);
  else if (SEA.includes(theme)) s += seaArt(R, theme);
  else if (REEF.includes(theme)) s += reefArt(R, theme);
  else if (DEEP.includes(theme)) s += deepArt(R, theme);
  else if (MARSH.includes(theme)) s += marshArt(R, theme);
  else if (!FOREST.includes(theme)) {
  s += `<path d="M${X(-0.8)} ${Y(0.24)} Q${X(-0.35)} ${Y(-0.02)} ${X(0.08)} ${Y(0.22)} T${X(0.8)} ${Y(0.14)} V${Y(0.8)} H${X(-0.8)}Z" fill="url(#${p}duneFar)"/>`;
  s += `<path d="M${X(-0.8)} ${Y(0.46)} Q${X(-0.2)} ${Y(0.44)} ${X(0.2)} ${Y(0.3)} Q${X(0.5)} ${Y(0.2)} ${X(0.8)} ${Y(0.42)} V${Y(0.8)} H${X(-0.8)}Z" fill="url(#${p}duneMid)"/>`;
  s += `<path d="M${X(-0.8)} ${Y(0.42)} Q${X(-0.42)} ${Y(0.34)} ${X(-0.12)} ${Y(0.56)} T${X(0.8)} ${Y(0.62)} V${Y(0.8)} H${X(-0.8)}Z" fill="url(#${p}duneNear)"/>`;
  } else {
    const hill = (y, c) => `<path d="M${X(-0.8)} ${Y(y)} Q${X(-0.3)} ${Y(y - 0.14)} ${X(0.1)} ${Y(y)} T${X(0.8)} ${Y(y - 0.04)} V${Y(0.8)} H${X(-0.8)}Z" fill="${c}"/>`;
    const pine = (x, y, h, c) => [0, 1, 2].map((k) => `<path d="M${X(x)} ${Y(y - h + k * h * 0.24)}L${X(x + h * (0.17 + k * 0.06))} ${Y(y - h * 0.48 + k * h * 0.24)}H${X(x - h * (0.17 + k * 0.06))}Z" fill="${c}"/>`).join('');
    const dot = (x, y, r, c, o) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${f(R * r)}" fill="${c}" opacity="${o}"/>`;
    const fireflies = (n, c) => { for (let i = 0; i < n; i++) { const x = (((i * 89) % 130) - 65) / 100, y = (((i * 47) % 110) - 60) / 100; s += dot(x, y, 0.022, c, 0.18) + dot(x, y, 0.007, '#fff8c8', 0.95); } };
    if (theme === 'sapins') {                 // sapins sous la lune
      s += dot(0.32, -0.36, 0.13, '#eef6d8', 1);
      for (let i = 0; i < 11; i++) s += pine(-0.7 + i * 0.14, 0.26 + (i % 2) * 0.05, 0.34 + (i % 3) * 0.07, '#2f6b55');
      s += hill(0.34, '#1d4a38');
      for (let i = 0; i < 8; i++) s += pine(-0.66 + i * 0.19, 0.56 + (i % 2) * 0.07, 0.42 + (i % 3) * 0.08, '#0e2a1f');
      s += hill(0.6, '#081a12'); fireflies(14, '#e9ff9a');
    } else if (theme === 'lac') {             // lac au petit matin
      s += dot(-0.28, -0.22, 0.14, '#fff1bd', 1);
      for (let i = 0; i < 13; i++) s += pine(-0.72 + i * 0.12, 0.14, 0.2 + (i % 4) * 0.05, '#3e6b55');
      s += `<rect x="${X(-0.8)}" y="${Y(0.13)}" width="${f(1.6 * R)}" height="${f(0.67 * R)}" fill="#3d7d86"/>`;
      for (let i = 0; i < 14; i++) { const x = -0.55 + ((i * 41) % 100) / 100, y = 0.2 + ((i * 23) % 50) / 100; s += `<line x1="${X(x)}" y1="${Y(y)}" x2="${X(x + 0.16)}" y2="${Y(y)}" stroke="#d9f2df" stroke-width="${f(Math.max(0.8, R * 0.009))}" stroke-linecap="round" opacity=".55"/>`; }
      s += pine(-0.55, 0.7, 0.66, '#163a2b') + pine(0.58, 0.66, 0.56, '#1d4a36') + hill(0.66, '#102a1f');
    } else if (theme === 'sousbois') {        // champignons et lucioles
      for (const x of [-0.56, -0.3, 0.24, 0.5]) s += `<rect x="${X(x)}" y="${Y(-0.8)}" width="${f(R * 0.085)}" height="${f(R * 1.4)}" fill="#14260f" opacity=".75"/>`;
      s += hill(0.42, '#35561f');
      [[-0.36, 0.3, 0.24], [0.3, 0.38, 0.18], [0.02, 0.48, 0.11]].forEach(([x, y, w]) => {
        s += `<rect x="${X(x - w * 0.2)}" y="${Y(y)}" width="${f(R * w * 0.4)}" height="${f(R * w * 1.3)}" rx="${f(R * w * 0.15)}" fill="#e9dcb4"/><path d="M${X(x - w)} ${Y(y + 0.02)}C${X(x - w)} ${Y(y - w * 1.1)} ${X(x + w)} ${Y(y - w * 1.1)} ${X(x + w)} ${Y(y + 0.02)}Z" fill="#c8682c"/>` + dot(x - w * 0.4, y - w * 0.4, w * 0.13, '#ffeccb', 1) + dot(x + w * 0.28, y - w * 0.55, w * 0.1, '#ffeccb', 1);
      });
      s += hill(0.62, '#1a2e10'); fireflies(22, '#f4ffa0');
    } else {                                  // boss : le grand arbre d'or
      s += hill(0.46, '#8a6a10');
      s += `<path d="M${X(-0.1)} ${Y(0.56)}Q${X(-0.02)} ${Y(0.2)} ${X(-0.07)} ${Y(-0.08)}H${X(0.07)}Q${X(0.02)} ${Y(0.2)} ${X(0.1)} ${Y(0.56)}Z" fill="#ffe27a"/>`;
      [[0, -0.34, 0.24], [-0.27, -0.16, 0.19], [0.27, -0.16, 0.19], [-0.17, -0.42, 0.15], [0.17, -0.42, 0.15]].forEach(([x, y, r]) => (s += dot(x, y, r, '#e8ad1e', 0.9) + dot(x - r * 0.2, y - r * 0.2, r * 0.6, '#ffe58a', 0.75)));
      s += hill(0.6, '#4a3604'); fireflies(16, '#ffe27a');
    }
  }
  s += `</g>`;
  s += circle(0.73, `fill="none" stroke="#3a2710" stroke-width="${f(Math.max(1.5, R * 0.014))}"`);
  return s;
}

/* Silhouette originale de l'Oiseau de Sable (ailes déployées, traîne de sable), en unités de dessin -20..20 */
const BIRD_PATH = 'M0-15C2-13 3-10 2.5-7C7-12 13-13 19-10C14-9 13-6 15-4C11-4 9-2 10 1C6-1 4 0 3 3C5 8 4 12 0 17C-4 12-5 8-3 3C-4 0-6-1-10 1C-9-2-11-4-15-4C-13-6-14-9-19-10C-13-13-7-12-2.5-7C-3-10-2-13 0-15Z';
const birdSvg = (step) => `<svg viewBox="-22 -22 44 44" aria-hidden="true"><circle r="19" fill="#5a2a12" opacity=".72" stroke="#ffd27a" stroke-width="1.6"/>
  <path d="${BIRD_PATH}" transform="translate(0 -3) scale(.82)" fill="#ffc35c" stroke="#7a3d10" stroke-width="1"/>
  <circle cy="11.5" r="7" fill="#2a1306" stroke="#ffd27a" stroke-width="1"/><text y="11.8" text-anchor="middle" dominant-baseline="central" fill="#fff" style="font:800 10px system-ui">${step}</text></svg>`;
/* grande ombre orange de l'oiseau, ailes qui battent (tête vers le haut du dessin) */
const WING = 'M-2-6C-6-13-13-15-21-12C-16-10-15-8-18-6C-13-6-12-4-14-1C-9-3-8-1-9 2C-5-1-3 0-2 2Z';
const birdShadowSvg = () => `<svg viewBox="-24 -24 48 48" aria-hidden="true"><g class="bob">
  <g class="wing"><path d="${WING}"/></g><g transform="scale(-1 1)"><g class="wing"><path d="${WING}"/></g></g>
  <path d="M0-16C2.4-15 3.2-12 2.6-9C4-5 3.4 0 2 4C4 9 6 12 5 19C2.5 15 1 13 0 10C-1 13-2.5 15-5 19C-6 12-4 9-2 4C-3.4 0-4-5-2.6-9C-3.2-12-2.4-15 0-16Z"/></g></svg>`;
const tokenSvg = (night) => {
  const teeth = `<circle r="17" fill="none" stroke="${night ? '#d9b45b' : '#8a5a08'}" stroke-width="5" stroke-dasharray="6 4.9"/><circle r="15.5" fill="${night ? '#1c2458' : '#e8bd52'}" stroke="${night ? '#d9b45b' : '#8a5a08'}" stroke-width="2"/>`;
  return `<svg viewBox="-22 -22 44 44" aria-hidden="true">${teeth}` + (night
    ? '<path d="M3-10A10.5 10.5 0 1 0 3 10A8 8 0 1 1 3-10Z" fill="#dfe6ff"/><path d="M5-2l5 5m0-5l-5 5" stroke="#ff7a6a" stroke-width="2.2" stroke-linecap="round"/>'
    : '<circle r="5.5" fill="#fff6c9"/><path d="M0-12V-8M0 8V12M-12 0H-8M8 0H12M-8.5-8.5L-6-6M6 6L8.5 8.5M-8.5 8.5L-6 6M6-6L8.5-8.5" stroke="#fff6c9" stroke-width="2" stroke-linecap="round"/>') + '</svg>';
};

/* Désert céleste (dessin original) : spirales de sable, étoiles, perles et rosaces. Unités de rayon, centre en (0,0). */
function desertArt(R, theme) {
  const rad = (d) => (d * Math.PI) / 180, n = (v) => +v.toFixed(3);
  const at = (r, d) => [n(r * Math.sin(rad(d))), n(-r * Math.cos(rad(d)))];
  const spiral = (from, turnDeg, r0, r1, w, c, o) => {
    let p = '';
    for (let k = 0; k <= 24; k++) { const t = k / 24, [x, y] = at(r0 + (r1 - r0) * t, from + turnDeg * t); p += `${k ? 'L' : 'M'}${x} ${y}`; }
    return `<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
  };
  const pearl = (r, d, s) => { const [x, y] = at(r, d); return `<circle cx="${x}" cy="${y}" r="${s}" fill="#c98a4b" stroke="#ffe7b8" stroke-width=".012"/><circle cx="${n(x - s * 0.3)}" cy="${n(y - s * 0.3)}" r="${n(s * 0.3)}" fill="#fff4dc"/>`; };
  const rose = (r, d, s) => {
    const [x, y] = at(r, d);
    let p = `<circle r="${s}" fill="#dceff2" stroke="#8a4a2a" stroke-width=".025"/>`;
    for (let k = 0; k < 8; k++) { const [a, b] = at(s * 0.9, k * 45), [c, e] = at(s * 0.55, k * 45 + 22); p += `<path d="M0 0Q${c} ${e} ${a} ${b}" fill="none" stroke="#4f8fa0" stroke-width=".013"/>`; }
    return `<g transform="translate(${x} ${y})">${p}<circle r="${n(s * 0.18)}" fill="#c98a4b"/></g>`;
  };
  const gold = theme === 'oiseaudor';
  let s = '';
  for (let i = 0; i < 5; i++) s += spiral(i * 72, gold ? -230 : 230, 0.12, 0.78, 0.09 - i * 0.008, i % 2 ? '#e9b07a' : '#f6d3a4', theme === 'tourbillon' ? 0.42 + (i % 2) * 0.2 : 0.3);
  for (let i = 0; i < 46; i++) { const [x, y] = at(0.14 + ((i * 41) % 60) / 100, i * 137); s += `<circle cx="${x}" cy="${y}" r="${i % 8 ? 0.006 : 0.015}" fill="#fff3d6" opacity=".7"/>`; }
  if (theme === 'tourbillon') s += spiral(200, 300, 0.1, 0.7, 0.025, '#b5563a', 0.9) + pearl(0.6, 110, 0.035) + rose(0.55, 165, 0.085);
  else if (theme === 'perles') { [30, 100, 150, 195, 250, 320].forEach((d, i) => (s += pearl(0.42 + (i % 3) * 0.1, d, 0.03 + (i % 2) * 0.022))); s += spiral(20, 150, 0.45, 0.6, 0.014, '#ffe0a0', 1) + rose(0.56, 260, 0.1) + rose(0.55, 112, 0.075); }
  else if (theme === 'vitraux') { s += rose(0.45, 290, 0.14) + rose(0.56, 250, 0.11) + rose(0.56, 115, 0.11) + rose(0.55, 335, 0.075) + rose(0.6, 215, 0.06); [45, 160, 200, 320].forEach((d) => (s += pearl(0.45, d, 0.035))); }
  else {
    for (let i = 0; i < 24; i++) { const [a, b] = at(0.56, i * 15), [c, e] = at(i % 2 ? 0.66 : 0.72, i * 15); s += `<path d="M${a} ${b}L${c} ${e}" stroke="#ffe27a" stroke-width=".016" stroke-linecap="round"/>`; }
    s += rose(0.5, 300, 0.11) + rose(0.54, 120, 0.09) + pearl(0.48, 45, 0.05) + pearl(0.46, 210, 0.04)
      + `<g transform="translate(0 .38) scale(.021)"><path d="${BIRD_PATH}" fill="#ffd45a" stroke="#8a4a08" stroke-width=".8"/></g>`;
  }
  return `<g transform="translate(${R} ${R}) scale(${R})">${s}</g>`;
}

/* La mer vue d'en haut (dessin original). Dessin en unités de rayon, centre en (0,0). */
function seaArt(R, theme) {
  const rad = (d) => (d * Math.PI) / 180;
  const at = (r, d) => [+(r * Math.sin(rad(d))).toFixed(3), +(-r * Math.cos(rad(d))).toFixed(3)];
  const put = (r, d, a, body, size = 1) => { const [x, y] = at(r, d); return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${size})">${body}</g>`; };
  const dot = (r, d, size, c, o = 1) => put(r, d, 0, `<circle r="${size}" fill="${c}" opacity="${o}"/>`);
  const fish = (r, d, size, c) => put(r, d, d + 90, `<path d="M-.1 0Q0-.07 .1 0Q0 .07-.1 0ZM-.08 0L-.17-.06V.06Z" fill="${c}"/><circle cx=".055" cy="-.012" r=".012" fill="#08202e"/>`, size);
  const star = (r, d, size, c) => {
    let p = '';
    for (let k = 0; k < 10; k++) { const [x, y] = at(k % 2 ? 0.04 : 0.11, k * 36); p += `${k ? 'L' : 'M'}${x} ${y}`; }
    return put(r, d, d, `<path d="${p}Z" fill="${c}" stroke="${c}" stroke-width=".025" stroke-linejoin="round"/><circle r=".015" fill="#fff0d0"/>`, size);
  };
  const shell = (r, d, size) => {
    let ribs = '';
    for (let k = -50; k <= 50; k += 25) { const [x, y] = at(0.11, k); ribs += `<path d="M0 .03L${x} ${y}" stroke="#b9765a" stroke-width=".009"/>`; }
    return put(r, d, d, `<path d="M0 .04L-.1-.04Q-.08-.13 0-.12Q.08-.13 .1-.04Z" fill="#f6d9c0"/>${ribs}`, size);
  };
  const coral = (r, d, size, c) => put(r, d, d + 180, `<path d="M0 0V-.22M0-.08L-.08-.16V-.22M0-.12L.08-.2V-.27M-.08-.16L-.13-.18M.08-.2L.12-.2" fill="none" stroke="${c}" stroke-width=".032" stroke-linecap="round" stroke-linejoin="round"/>`, size);
  const weed = (r, d, len, c) => put(r, d, d + 180, `<path d="M0 0Q.08 ${-len * 0.3} 0 ${-len * 0.55}T0 ${-len}" fill="none" stroke="${c}" stroke-width=".026" stroke-linecap="round"/>`);
  let waves = '';
  for (let i = 1; i <= 6; i++) waves += `<circle r="${0.1 + i * 0.11}" fill="none" stroke="#c8f4ff" stroke-opacity=".14" stroke-width=".011" stroke-dasharray=".11 .05"/>`;
  let s = waves;
  for (let i = 0; i < 30; i++) s += dot(0.14 + ((i * 41) % 58) / 100, i * 137, i % 6 ? 0.006 : 0.014, '#dff8ff', 0.4);
  if (theme === 'lagon') {                  // eau claire, sable, étoile de mer
    s += put(0.62, 210, 0, '<ellipse rx=".3" ry=".17" fill="#e5cf93" opacity=".85"/>') + put(0.64, 40, 40, '<ellipse rx=".22" ry=".13" fill="#e5cf93" opacity=".7"/>');
    for (let i = 0; i < 5; i++) s += fish(0.42, 285 + i * 17, 0.85 - (i % 2) * 0.2, '#ffd166');
    s += star(0.52, 205, 1.2, '#ff8a5c') + shell(0.55, 160, 1) + shell(0.52, 40, 0.8) + weed(0.74, 110, 0.32, '#3fae86') + weed(0.74, 122, 0.24, '#2f8f74') + fish(0.45, 80, 1.1, '#f6f2e0');
  } else if (theme === 'corail') {          // barrière de corail
    const tones = ['#ff7f73', '#ffb35c', '#e86fa0', '#f6d365'];
    for (let i = 0; i < 14; i++) if (i < 10 || i % 2) s += coral(0.73, i * 26 + 8, 0.8 + (i % 3) * 0.28, tones[i % 4]);
    s += fish(0.4, 30, 1, '#ffd166') + fish(0.38, 55, 0.8, '#ffd166') + fish(0.42, 215, 1.15, '#ff9f68') + star(0.45, 310, 0.8, '#ff8a5c') + shell(0.42, 140, 1);
  } else if (theme === 'abysses') {         // profondeurs : méduses lumineuses
    const jelly = (r, d, size) => put(r, d, 0, '<circle r=".17" fill="#8fd8ff" opacity=".13"/><path d="M-.11 0Q-.11-.13 0-.13T.11 0Q.055.035 0 0Q-.055.035-.11 0Z" fill="#b9a6ff" fill-opacity=".8"/><path d="M-.07.02Q-.11.1-.06.18M0 .02Q.04.11-.01.22M.07.02Q.11.1.06.17" fill="none" stroke="#cbb9ff" stroke-width=".012" stroke-linecap="round"/>', size);
    s += jelly(0.46, 320, 1.15) + jelly(0.48, 75, 0.85) + jelly(0.44, 190, 1) + jelly(0.3, 30, 0.5);
    for (let i = 0; i < 18; i++) s += dot(0.3 + ((i * 29) % 44) / 100, i * 83, 0.011, '#7ff7e0', 0.8);
    s += weed(0.76, 232, 0.34, '#1d5a6a') + weed(0.76, 244, 0.25, '#1d5a6a') + weed(0.76, 128, 0.3, '#1d5a6a') + fish(0.56, 260, 0.9, '#5f86c9');
  } else {                                  // boss : la tortue d'or
    for (let i = 0; i < 8; i++) s += fish(0.57, i * 45 + 10, 0.8, '#ffe27a') + dot(0.48, i * 45 + 32, 0.018, '#fff3b8', 0.8);
    const fin = (sx, y, a, len) => `<g transform="scale(${sx} 1)"><ellipse cx="${0.13 + len * 0.7}" cy="${y}" rx="${len}" ry="${len * 0.36}" transform="rotate(${a} .13 ${y})" fill="#d9a62e" stroke="#fff0b0" stroke-width=".012"/></g>`;
    let plates = '<path d="M0-.17L.1-.08V.07L0 .16L-.1.07V-.08Z" fill="none" stroke="#fff0b0" stroke-width=".014"/>';
    [[0, -0.17], [0.1, -0.08], [0.1, 0.07], [0, 0.16], [-0.1, 0.07], [-0.1, -0.08]].forEach(([x, y]) => { plates += `<path d="M${x} ${y}L${+(x * 1.75).toFixed(3)} ${+(y * 1.5).toFixed(3)}" stroke="#fff0b0" stroke-width=".014"/>`; });
    const turtle = [1, -1].map((k) => fin(k, -0.14, -30, 0.19) + fin(k, 0.17, 42, 0.11)).join('')
      + '<ellipse cy="-.33" rx=".08" ry=".1" fill="#e8b93e" stroke="#fff0b0" stroke-width=".012"/><circle cx="-.035" cy="-.355" r=".014" fill="#3a2704"/><circle cx=".035" cy="-.355" r=".014" fill="#3a2704"/><path d="M-.03.27L0 .36L.03.27Z" fill="#d9a62e"/>'
      + '<ellipse rx=".2" ry=".26" fill="#a9751a" stroke="#ffe27a" stroke-width=".025"/>' + plates;
    s += `<g transform="scale(1.3)">${turtle}</g>`;
  }
  return `<g transform="translate(${R} ${R}) scale(${R})">${s}</g>`;
}

/* Récifs du chapitre V, vus d'en haut (dessin original) : eau calme en anneaux, coraux en éventail
   tout autour, sans haut ni bas pour que le plateau puisse tourner. */
function reefArt(R, theme) {
  const k = REEF.indexOf(theme), rad = (d) => (d * Math.PI) / 180;
  const at = (r, d) => [+(r * Math.sin(rad(d))).toFixed(3), +(-r * Math.cos(rad(d))).toFixed(3)];
  const put = (r, d, body, a = d + 180) => { const [x, y] = at(r, d); return `<g transform="translate(${x} ${y}) rotate(${a})">${body}</g>`; };
  /* contour ondulé : un anneau d'eau */
  const ring = (r, amp, waves, phase, attrs) => {
    let p = '';
    for (let d = 0; d <= 360; d += 6) { const [x, y] = at(r + amp * Math.sin(rad(d * waves + phase)), d); p += `${d ? 'L' : 'M'}${x} ${y}`; }
    return `<path d="${p}Z" ${attrs}/>`;
  };
  const fan = (size, c) => {               // éventail de corail, ouvert vers le centre
    let s = '';
    for (let a = -64; a <= 64; a += 16) {
      const len = size * (1 - Math.abs(a) / 190), [x, y] = at(len, a), [mx, my] = at(len * 0.55, a * 0.55);
      const [bx, by] = at(len * 0.82, a + 17);
      s += `<path d="M0 0Q${mx} ${my} ${x} ${y}M${mx} ${my}L${bx} ${by}" fill="none" stroke="${c}" stroke-width="${(size * 0.075).toFixed(3)}" stroke-linecap="round"/>`;
    }
    return s;
  };
  const fish = (r, d, size, c) => put(r, d, `<path d="M-.06 0Q0-.035 .06 0Q0 .035-.06 0ZM-.05 0L-.11-.035V.035Z" fill="${c}" transform="scale(${size})"/>`, d);
  let s = ring(0.62, 0.03, 7, 0, 'fill="#0f3a86" opacity=".32"') + ring(0.47, 0.035, 5, 90, 'fill="#102a6e" opacity=".42"') + ring(0.31, 0.03, 6, 200, 'fill="#0a1c52" opacity=".5"');
  [0.69, 0.55, 0.39, 0.24].forEach((r, i) => (s += ring(r, 0.022, 5 + i, i * 70, `fill="none" stroke="${k ? '#9fdcff' : '#f2fbff'}" stroke-opacity="${k ? 0.25 : 0.65}" stroke-width="${k ? 0.012 : 0.02}" stroke-dasharray="${k ? '.2 .07' : '.34 .05'}"`)));
  for (let i = 0; i < (k ? 22 : 60); i++) { const [x, y] = at(0.2 + ((i * 37) % 52) / 100, i * 137); s += `<circle cx="${x}" cy="${y}" r="${(0.006 + (i % 4) * 0.004).toFixed(3)}" fill="#eafaff" opacity="${k ? 0.4 : 0.7}"/>`; }
  if (k) {                                // plus le chapitre avance, plus le récif est fourni
    const tones = [['#ff8f7a', '#ffb49a', '#e8697c'], ['#ff7f73', '#f59ab0', '#ffb35c'], ['#ffd36a', '#ff8f7a', '#ffe9a8']][k - 1];
    const n = [6, 10, 12][k - 1];
    for (let i = 0; i < n; i++) s += put(0.76, (i * 360) / n + k * 11, fan(0.2 + (i % 3) * 0.04 + k * 0.012, tones[i % 3]));
    for (let i = 0; i < n; i++) { const [x, y] = at(0.68, (i * 360) / n + k * 11 + 180 / n); for (let j = 0; j < 5; j++) s += `<circle cx="${+(x + Math.sin(j * 2.5) * 0.035).toFixed(3)}" cy="${+(y + Math.cos(j * 2.5) * 0.035).toFixed(3)}" r=".016" fill="${tones[(i + 1) % 3]}" opacity=".75"/>`; }
    for (let i = 0; i < 2 + k * 3; i++) s += fish(0.27 + (i % 3) * 0.07, i * 97 + 20, 0.75 + (i % 2) * 0.25, k === 3 ? '#ffe27a' : '#ffb08a');
  }
  return `<g transform="translate(${R} ${R}) scale(${R})">${s}</g>`;
}

/* Grands fonds du chapitre VI (dessin original) : tourbillon violet et méduses lumineuses en ronde,
   sans haut ni bas pour que le plateau puisse tourner. */
function deepArt(R, theme) {
  const k = DEEP.indexOf(theme), rad = (d) => (d * Math.PI) / 180;
  const at = (r, d) => [+(r * Math.sin(rad(d))).toFixed(3), +(-r * Math.cos(rad(d))).toFixed(3)];
  /* filaments en spirale : le tourbillon */
  const swirl = (start, r0, r1, turn, attrs) => {
    let p = '';
    for (let i = 0; i <= 20; i++) { const t = i / 20, [x, y] = at(r0 + (r1 - r0) * t, start + turn * t); p += `${i ? 'L' : 'M'}${x} ${y}`; }
    return `<path d="${p}" fill="none" stroke-linecap="round" ${attrs}/>`;
  };
  let s = [0.6, 0.44, 0.28].map((r, i) => `<circle r="${r}" fill="#0c0630" opacity="${0.18 + i * 0.1}"/>`).join('');
  for (let i = 0; i < 9; i++) s += swirl(i * 40, 0.76, 0.18, 150, `stroke="${i % 2 ? '#8f7be0' : '#1a1050'}" stroke-width="${i % 2 ? 0.035 : 0.06}" opacity="${i % 2 ? 0.35 : 0.45}"`);
  for (let i = 0; i < 16 + k * 14; i++) { const [x, y] = at(0.2 + ((i * 31) % 52) / 100, i * 137); s += `<circle cx="${x}" cy="${y}" r="${(0.005 + (i % 3) * 0.004).toFixed(3)}" fill="${i % 5 ? '#cfe9ff' : '#ff9fd8'}" opacity=".8"/>`; }
  /* une méduse, cloche vers l'avant de la ronde et filaments à la traîne */
  const jelly = (r, d, size, c) => {
    const [x, y] = at(r, d);
    const tails = [-0.07, -0.025, 0.025, 0.07].map((dx, i) => `<path d="M${dx} .02Q${dx + (i % 2 ? 0.06 : -0.06)} .13 ${dx} .22T${dx * 0.5} ${0.36 + (i % 2) * 0.07}" fill="none" stroke="${c}" stroke-width=".011" stroke-linecap="round" opacity=".75"/>`).join('');
    return `<g transform="translate(${x} ${y}) rotate(${d + 90}) scale(${size})"><circle cy="-.04" r=".19" fill="${c}" opacity=".14"/>${tails}<path d="M-.11 .02Q-.12-.15 0-.15T.11 .02Q.055.055 0 .02Q-.055.055-.11 .02Z" fill="${c}" fill-opacity=".82"/><g fill="#fff" opacity=".85"><circle cx="-.03" cy="-.06" r=".017"/><circle cx=".03" cy="-.06" r=".017"/><circle cy="-.095" r=".013"/></g></g>`;
  };
  const gold = k === 3, tones = gold ? ['#ffd977', '#a9e4ff', '#ffb9e0'] : ['#9fd8ff', '#c9b4ff', '#ff9fd8'];
  const n = [0, 3, 6, 9][k];
  for (let i = 0; i < n; i++) s += jelly(0.44 + (i % 3) * 0.075, (i * 360) / n + 25, 0.72 + ((i * 2) % 3) * 0.2, tones[i % 3]);
  return `<g transform="translate(${R} ${R}) scale(${R})">${s}</g>`;
}

/* Marais vus d'en haut (dessin original) : sans haut ni bas, pour que le plateau puisse tourner. */
function marshArt(R, theme) {
  const f = (n) => n.toFixed(1), X = (k) => f(R + R * k), rad = (d) => (d * Math.PI) / 180;
  const at = (r, d) => [r * Math.sin(rad(d)), -r * Math.cos(rad(d))];
  const dot = (x, y, r, c, o = 1) => `<circle cx="${X(x)}" cy="${X(y)}" r="${f(R * r)}" fill="${c}" opacity="${o}"/>`;
  const turn = (x, y, a, body) => `<g transform="translate(${X(x)} ${X(y)}) rotate(${f(a)}) scale(${f(R)})">${body}</g>`;   // dessin en unités de rayon
  const pad = (r, d, size, a, c) => {                               // feuille de nénuphar, encoche et nervures
    const [x, y] = at(r, d);
    let veins = '';
    for (let k = 40; k < 340; k += 40) { const [vx, vy] = at(size * 0.82, k); veins += `<path d="M0 0L${vx.toFixed(3)} ${vy.toFixed(3)}" stroke="#d6f0b8" stroke-opacity=".3" stroke-width=".008"/>`; }
    const [ax, ay] = at(size, 16), [bx, by] = at(size, -16);
    return turn(x, y, a, `<path d="M0 0L${ax.toFixed(3)} ${ay.toFixed(3)}A${size} ${size} 0 1 1 ${bx.toFixed(3)} ${by.toFixed(3)}Z" fill="${c}" stroke="#0c2a22" stroke-width=".012"/>${veins}`);
  };
  const leaf = (r, d, len, a, c) => { const [x, y] = at(r, d); return turn(x, y, a, `<path d="M0 ${-len}Q${len * 0.22} 0 0 ${len}Q${-len * 0.22} 0 0 ${-len}Z" fill="${c}"/><path d="M0 ${-len * 0.85}V${len * 0.85}" stroke="#e8f6c8" stroke-opacity=".3" stroke-width=".006"/>`); };
  const drop = (r, d, size) => { const [x, y] = at(r, d); return dot(x, y, size, '#7fd6c8', 0.85) + dot(x - size * 0.3, y - size * 0.3, size * 0.3, '#f4fffb'); };
  const flower = (r, d, size) => {
    const [x, y] = at(r, d);
    let p = '';
    for (let k = 0; k < 8; k++) p += `<ellipse cx="0" cy="${-size * 0.6}" rx="${size * 0.26}" ry="${size * 0.6}" fill="${k % 2 ? '#ffe9f0' : '#f3b9cd'}" transform="rotate(${k * 45})"/>`;
    return turn(x, y, d, p + `<circle r="${size * 0.3}" fill="#ffd45a"/>`);
  };
  const reed = (r, d, len) => { const [x, y] = at(r, d); return turn(x, y, d + 180, `<path d="M0 0Q.05 ${-len / 2} 0 ${-len}" fill="none" stroke="#9ec46a" stroke-width=".018" stroke-linecap="round"/><rect x="-.028" y="${-len * 1.02}" width=".056" height="${len * 0.3}" rx=".028" fill="#8a5a2a"/>`); };
  const bug = (r, d, size, c) => { const [x, y] = at(r, d); return turn(x, y, d + 90, `<g transform="scale(${size})"><path d="M-.7-.5L-1.2-.9M-.8 0H-1.3M-.7.5L-1.2.9M.7-.5L1.2-.9M.8 0H1.3M.7.5L1.2.9" stroke="#3a2710" stroke-width=".14" fill="none"/><ellipse rx=".75" ry="1" fill="${c}" stroke="#3a2710" stroke-width=".12"/><path d="M0-.55V1" stroke="#3a2710" stroke-width=".12"/><circle cy="-1.05" r=".36" fill="#3a2710"/></g>`); };
  const dragonfly = (size, gold) => {
    const wing = (sx, sy, a, l) => `<g transform="scale(${sx} ${sy})"><ellipse cx="${l}" cy="0" rx="${l}" ry="${l * 0.22}" transform="rotate(${a})" fill="${gold ? '#ffe9a0' : '#bdf3ea'}" fill-opacity=".42" stroke="#ffd978" stroke-width=".009"/><path d="M0 0L${l * 1.8} 0M${l * 0.5} 0L${l * 0.9} ${-l * 0.16}M${l} 0L${l * 1.45} ${l * 0.14}" transform="rotate(${a})" stroke="#ffd978" stroke-width=".006" fill="none"/></g>`;
    let body = '';
    for (let k = 0; k < 7; k++) body += `<ellipse cx="0" cy="${0.1 + k * 0.062}" rx="${0.042 - k * 0.0035}" ry=".034" fill="${k % 2 ? '#2f8f86' : '#e0a92c'}"/>`;
    return turn(0, 0, 0, `<g transform="scale(${size})">${[1, -1].map((sx) => wing(sx, 1, -20, 0.3) + wing(sx, 1, 22, 0.24)).join('')}${body}<ellipse rx=".075" ry=".12" fill="#2f8f86" stroke="#ffd978" stroke-width=".01"/><circle cx="-.045" cy="-.13" r=".04" fill="#e0a92c"/><circle cx=".045" cy="-.13" r=".04" fill="#e0a92c"/></g>`);
  };
  let s = '';
  for (let i = 1; i <= 6; i++) s += `<circle cx="${X((i % 3 - 1) * 0.22)}" cy="${X((i % 2 ? 1 : -1) * 0.14)}" r="${f(R * (0.14 + i * 0.1))}" fill="none" stroke="#bfeee0" stroke-opacity=".12" stroke-width="${f(Math.max(0.8, R * 0.008))}" stroke-dasharray="${f(R * 0.22)} ${f(R * 0.09)}"/>`;
  for (let i = 0; i < 40; i++) { const [x, y] = at(0.12 + ((i * 37) % 60) / 100, i * 137); s += dot(x, y, i % 7 ? 0.006 : 0.012, '#d8ffd0', 0.45); }
  if (theme === 'marais') {                 // grandes feuilles et scarabée
    s += pad(0.46, 300, 0.27, 40, '#3f7f4a') + pad(0.5, 130, 0.3, 200, '#2f6b45') + pad(0.55, 40, 0.18, 110, '#5a9a52');
    for (let k = 0; k < 6; k++) s += leaf(0.56, 215 + k * 12, 0.17, k * 26 - 60, k % 2 ? '#1f5a40' : '#3d8a5a');
    s += drop(0.42, 60, 0.085) + drop(0.52, 175, 0.05) + drop(0.34, 255, 0.03) + bug(0.4, 345, 0.09, '#e59a3a');
  } else if (theme === 'nenuphars') {       // nénuphars en fleur
    s += pad(0.47, 20, 0.24, 160, '#3f7f4a') + pad(0.46, 140, 0.29, 20, '#4e9457') + pad(0.48, 262, 0.26, 290, '#336f48') + pad(0.56, 80, 0.13, 40, '#6aa85c') + pad(0.54, 205, 0.11, 100, '#6aa85c');
    s += flower(0.42, 130, 0.13) + flower(0.5, 285, 0.1) + flower(0.55, 30, 0.07) + drop(0.4, 75, 0.045) + drop(0.34, 215, 0.035) + bug(0.33, 340, 0.06, '#ffd45a');
  } else if (theme === 'roseaux') {         // couronne de roseaux
    for (let i = 0; i < 24; i++) s += leaf(0.64 - (i % 3) * 0.04, i * 15, 0.14 + (i % 4) * 0.025, i * 15 + (i % 2 ? 22 : -18), ['#2c6a3c', '#4f8c3f', '#79a94a'][i % 3]);
    for (let i = 0; i < 9; i++) s += reed(0.74, i * 40 + 12, 0.3 + (i % 3) * 0.07);
    s += pad(0.3, 300, 0.15, 60, '#3f7f4a') + pad(0.34, 120, 0.13, 220, '#4e9457') + drop(0.3, 45, 0.05) + bug(0.36, 200, 0.065, '#e59a3a');
    s += turn(0.24, -0.26, 35, `<g transform="scale(.42)">${[1, -1].map((k) => `<ellipse cx="${0.18 * k}" cy="-.03" rx=".2" ry=".055" fill="#bdf3ea" fill-opacity=".5" transform="rotate(${k * -16})"/>`).join('')}<rect x="-.022" y="-.1" width=".044" height=".42" rx=".022" fill="#2f8f86"/></g>`);
  } else {                                  // boss : la libellule d'or
    for (let i = 0; i < 12; i++) s += leaf(0.56, i * 30, 0.2, i * 30 + 38, i % 2 ? '#1f5a40' : '#4a8c48');
    for (let i = 0; i < 6; i++) { const [x, y] = at(0.5, i * 60 + 30); s += dot(x, y, 0.035, '#ffe27a', 0.25) + dot(x, y, 0.012, '#fff8c8'); }
    s += pad(0.44, 180, 0.2, 0, '#2f6b45') + drop(0.5, 100, 0.04) + drop(0.48, 250, 0.03) + dragonfly(1.2, true);
  }
  return s;
}

function clockHub(R, noLimit, p = '', noFaceUp = false, perQuarter = 0) {
  const f = (n) => n.toFixed(1);
  let s = `<circle cx="${f(R)}" cy="${f(R)}" r="${f(R * 0.135)}" fill="url(#${p}brass)" stroke="#3a2710" stroke-width="2"/><circle cx="${f(R)}" cy="${f(R)}" r="${f(R * 0.102)}" fill="#1c100b" stroke="#fff0c4" stroke-width=".8"/>`;
  if (perQuarter) {                     // deux cartes : autant devant chaque quartier
    const card = (dx, dy, a) => `<rect x="${f(R - R * 0.034 + dx)}" y="${f(R - R * 0.05 + dy)}" width="${f(R * 0.068)}" height="${f(R * 0.1)}" rx="${f(R * 0.012)}" fill="#1c100b" stroke="#f7dfa0" stroke-width="1.3" transform="rotate(${a} ${f(R + dx)} ${f(R + dy)})"/>`;
    return s + card(-R * 0.018, -R * 0.006, -14) + card(R * 0.022, R * 0.01, 10);
  }
  if (noFaceUp) {                       // œil barré : aucune carte visible
    const w = R * 0.085, h = R * 0.055;
    return s + `<path d="M${f(R - w)} ${f(R)}Q${f(R)} ${f(R - h * 1.6)} ${f(R + w)} ${f(R)}Q${f(R)} ${f(R + h * 1.6)} ${f(R - w)} ${f(R)}Z" fill="none" stroke="#f7dfa0" stroke-width="1.3"/><path d="M${f(R - w * 0.4)} ${f(R - w * 0.4)}l${f(w * 0.8)} ${f(w * 0.8)}m0 ${f(-w * 0.8)}l${f(-w * 0.8)} ${f(w * 0.8)}" stroke="#ff6a55" stroke-width="2" stroke-linecap="round"/>`;
  }
  if (noLimit) return s + `<text x="${f(R)}" y="${f(R)}" text-anchor="middle" dominant-baseline="central" fill="#f7dfa0" font-family="Georgia,serif" font-weight="700" font-size="${f(R * 0.15)}">∞</text>`;
  const w = R * 0.045, h = R * 0.065;
  return s + `<path d="M${f(R - w)} ${f(R - h)}H${f(R + w)}L${f(R - w)} ${f(R + h)}H${f(R + w)}Z" fill="none" stroke="#f7dfa0" stroke-width="1.4" stroke-linejoin="round"/>`;
}
