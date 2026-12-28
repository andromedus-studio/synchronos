/* Synchronos — cadran original « Désert de nuit » (SVG) : laiton, ciel étoilé, dunes, sablier.
   clockArt(R, theme, p) : fond du cadran, carré de côté 2R ; theme = nuit | mirage | tempete | boss
   clockHub(R, noLimit) : médaillon central (dessiné au-dessus des séparateurs) */
const THEMES = {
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
  if (theme === 'boss') for (let i = 0; i < 24; i++) {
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
  } else {                                                // boss : grand sablier d'or
    for (let i = 0; i < 90; i++) s += `<circle cx="${f(R * 0.3 + ((i * 97) % 140) * R * 0.01)}" cy="${f(R * 0.28 + ((i * 53) % 90) * R * 0.01)}" r="${i % 8 ? 0.9 : 2}" fill="#fff4c2" opacity="${(0.4 + (i % 5) * 0.14).toFixed(2)}"/>`;
    s += `<path d="M${X(-0.34)} ${Y(-0.56)}H${X(0.34)}C${X(0.34)} ${Y(-0.24)} ${X(0.05)} ${Y(-0.12)} ${X(0.05)} ${Y(0)}S${X(0.34)} ${Y(0.24)} ${X(0.34)} ${Y(0.56)}H${X(-0.34)}C${X(-0.34)} ${Y(0.24)} ${X(-0.05)} ${Y(0.12)} ${X(-0.05)} ${Y(0)}S${X(-0.34)} ${Y(-0.24)} ${X(-0.34)} ${Y(-0.56)}Z" fill="#fff0b0" fill-opacity=".22" stroke="#fff0b0" stroke-width="${f(Math.max(1.5, R * 0.022))}" stroke-linejoin="round"/>`;
  }
  s += `<path d="M${X(-0.8)} ${Y(0.24)} Q${X(-0.35)} ${Y(-0.02)} ${X(0.08)} ${Y(0.22)} T${X(0.8)} ${Y(0.14)} V${Y(0.8)} H${X(-0.8)}Z" fill="url(#${p}duneFar)"/>`;
  s += `<path d="M${X(-0.8)} ${Y(0.46)} Q${X(-0.2)} ${Y(0.44)} ${X(0.2)} ${Y(0.3)} Q${X(0.5)} ${Y(0.2)} ${X(0.8)} ${Y(0.42)} V${Y(0.8)} H${X(-0.8)}Z" fill="url(#${p}duneMid)"/>`;
  s += `<path d="M${X(-0.8)} ${Y(0.42)} Q${X(-0.42)} ${Y(0.34)} ${X(-0.12)} ${Y(0.56)} T${X(0.8)} ${Y(0.62)} V${Y(0.8)} H${X(-0.8)}Z" fill="url(#${p}duneNear)"/>`;
  s += `</g>`;
  s += circle(0.73, `fill="none" stroke="#3a2710" stroke-width="${f(Math.max(1.5, R * 0.014))}"`);
  return s;
}

function clockHub(R, noLimit, p = '') {
  const f = (n) => n.toFixed(1);
  let s = `<circle cx="${f(R)}" cy="${f(R)}" r="${f(R * 0.135)}" fill="url(#${p}brass)" stroke="#3a2710" stroke-width="2"/><circle cx="${f(R)}" cy="${f(R)}" r="${f(R * 0.102)}" fill="#1c100b" stroke="#fff0c4" stroke-width=".8"/>`;
  if (noLimit) return s + `<text x="${f(R)}" y="${f(R)}" text-anchor="middle" dominant-baseline="central" fill="#f7dfa0" font-family="Georgia,serif" font-weight="700" font-size="${f(R * 0.15)}">∞</text>`;
  const w = R * 0.045, h = R * 0.065;
  return s + `<path d="M${f(R - w)} ${f(R - h)}H${f(R + w)}L${f(R - w)} ${f(R + h)}H${f(R + w)}Z" fill="none" stroke="#f7dfa0" stroke-width="1.4" stroke-linejoin="round"/>`;
}
