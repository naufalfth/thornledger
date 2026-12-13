// Inline SVG art: card glyphs, status icons and the creatures of the tower.
// All paths are hand-drawn for Thornledger — no external images anywhere.

const P = {
  thorn: 'M12 2 L15 12 L21 10 L14 16 L17 22 L12 17 L7 22 L10 16 L3 10 L9 12 Z',
  bark: 'M5 3 h14 v18 h-14 Z M9 6 v6 M15 10 v7 M9 15 v3',
  sprout: 'M12 22 V12 M12 12 C12 7 8 4 4 4 C4 9 7 12 12 12 M12 10 C12 5 15 2 20 2 C20 7 17 10 12 10',
  lash: 'M3 20 C8 8 14 6 21 3 M6 16 C10 10 14 9 19 8 M4 21 C9 13 15 11 20 10',
  branch: 'M4 20 L16 6 M16 6 L21 4 M16 6 L18 11 M10 13 L8 8 M13 9 L12 4',
  fan: 'M12 21 L4 5 M12 21 L8 3 M12 21 L12 2 M12 21 L16 3 M12 21 L20 5',
  roots: 'M12 3 V10 M12 10 C8 12 6 15 5 21 M12 10 C12 14 12 17 12 21 M12 10 C16 12 18 15 19 21 M8 14 C6 16 4 17 3 21 M16 14 C18 16 20 17 21 21',
  sap: 'M12 3 C12 3 5 11 5 16 a7 7 0 0 0 14 0 C19 11 12 3 12 3 Z',
  dart: 'M20 4 L9 15 M20 4 L14 5 M20 4 L19 10 M9 15 L4 20 M9 15 L5 14 M9 15 L10 19',
  wither: 'M12 22 V10 M12 10 C9 8 7 5 7 2 C10 4 12 6 12 10 M12 8 C15 6 17 4 17 1 C14 3 12 5 12 8 M5 21 h14',
  exposed: 'M2 12 C6 5 18 5 22 12 C18 19 6 19 2 12 Z M12 9 a3 3 0 1 0 0.01 0',
  thorns: 'M12 22 V6 M12 12 L6 7 M12 10 L18 5 M12 16 L5 13 M12 15 L19 12 M9 22 h6',
  vine: 'M6 21 C4 12 10 10 9 4 C14 8 18 8 20 4 C19 12 13 14 12 21 M6 21 h12',
  canopy: 'M12 21 V13 M12 13 C5 13 3 8 4 4 C8 5 11 7 12 10 C13 7 16 5 20 4 C21 8 19 13 12 13 Z',
  seeds: 'M7 7 a2 2 0 1 0 0.01 0 M17 6 a2 2 0 1 0 0.01 0 M12 12 a2 2 0 1 0 0.01 0 M6 17 a2 2 0 1 0 0.01 0 M18 16 a2 2 0 1 0 0.01 0',
  breath: 'M3 8 h9 a3 3 0 1 0 -3 -3 M2 12 h13 a3 3 0 1 1 -3 3 M4 16 h7',
  regrowth: 'M12 21 v-8 M12 13 C12 8 9 5 5 5 C5 10 8 13 12 13 M12 11 C12 6 15 3 19 3 C19 8 16 11 12 11 M4 21 h16',
  might: 'M6 21 V8 a3 3 0 0 1 6 0 V6 a3 3 0 0 1 6 0 v7 a7 7 0 0 1 -7 7 h-1 a4 4 0 0 1 -4 -4 Z',
  bloom: 'M12 12 a3 3 0 1 0 0.01 0 M12 3 a2.5 3.5 0 1 1 0.01 0 M20 8 a3.5 2.5 0 1 1 0.01 0 M18 18 a2.5 3.5 0 1 1 0.01 0 M6 18 a3.5 2.5 0 1 1 0.01 0 M4 8 a2.5 3.5 0 1 1 0.01 0',
  harvest: 'M5 21 C5 10 10 4 20 3 C19 13 13 19 5 21 M5 21 C9 14 13 9 18 6',
  spring: 'M12 3 C12 3 6 10 6 15 a6 6 0 0 0 12 0 C18 10 12 3 12 3 M8 21 c2 -1.5 6 -1.5 8 0',
  frail: 'M12 3 V9 M12 9 L7 13 M12 9 L17 13 M7 13 L5 21 M17 13 L19 21 M12 9 V21 M9 16 h6',
  worldtree: 'M12 22 V12 M12 12 C6 11 3 7 4 3 C8 4 11 6 12 9 C13 6 16 4 20 3 C21 7 18 11 12 12 M12 15 L7 19 M12 15 L17 19',
  heart: 'M12 20 C5 15 3 11 3 8 a4.5 4.5 0 0 1 9 -1 a4.5 4.5 0 0 1 9 1 c0 3 -2 7 -9 12 Z',
  nova: 'M12 2 L14 9 L21 7 L16 12 L22 15 L15 15 L18 22 L12 16 L6 22 L9 15 L2 15 L8 12 L3 7 L10 9 Z',
  splinter: 'M5 21 L19 3 M19 3 L16 9 M19 3 L13 6 M10 13 L7 15 M14 8 L11 10',
  blight: 'M12 3 v6 M8 6 l4 3 l4 -3 M6 21 c0 -6 3 -9 6 -9 s6 3 6 9 M9 17 h.01 M15 17 h.01',
  ember: 'M12 3 C9 7 6 9 6 14 a6 6 0 0 0 12 0 C18 9 15 7 12 3 M12 21 a3 3 0 0 1 -3 -3 c0 -2 1.5 -3 3 -5 c1.5 2 3 3 3 5 a3 3 0 0 1 -3 3 Z',
  crown: 'M3 18 L5 8 L10 13 L12 5 L14 13 L19 8 L21 18 Z M4 21 h16',
  shears: 'M6 4 a2.5 2.5 0 1 0 0.01 0 M6 20 a2.5 2.5 0 1 0 0.01 0 M8 6 L20 18 M8 18 L20 6',
  bee: 'M8 10 a5 6 0 1 0 8 0 a5 6 0 1 0 -8 0 M8 13 h8 M9 17 h6 M12 4 C10 2 7 2 5 3 M12 4 C14 2 17 2 19 3',
  sun: 'M12 17 a5 5 0 1 0 0.01 0 M12 2 v3 M12 19 v3 M2 12 h3 M19 12 h3 M4.5 4.5 l2 2 M17.5 17.5 l2 2 M19.5 4.5 l-2 2 M6.5 17.5 l-2 2',
  flask: 'M10 3 h4 M11 3 v5 L6 18 a2 2 0 0 0 2 3 h8 a2 2 0 0 0 2 -3 L13 8 V3 M8 15 h8',
  vial: 'M10 3 h4 M10 3 v4 c-2 1 -3 3 -3 5 v7 a2 2 0 0 0 2 2 h6 a2 2 0 0 0 2 -2 v-7 c0 -2 -1 -4 -3 -5 V3 M9 16 h6',
  coin: 'M12 21 a9 9 0 1 0 0.01 0 M12 7 v10 M9.5 9.5 c0 -1 5 -1 5 1 c0 2.5 -5 1.5 -5 4 c0 2 5 2 5 1',
  sword: 'M5 19 L17 7 M17 7 L20 4 M17 7 L14 6 M17 7 L18 10 M5 19 L3 21 M7 15 l2 2 M9 13 l2 2',
  shield: 'M12 3 L20 6 V12 C20 17 16 20 12 22 C8 20 4 17 4 12 V6 Z',
  arrowUp: 'M12 20 V5 M6 11 L12 5 L18 11',
  curse: 'M12 3 a6 6 0 1 0 0.01 0 M9 10 h.01 M15 10 h.01 M9 16 c1.5 -1.5 4.5 -1.5 6 0 M12 21 v-3',
  summon: 'M12 21 V12 M12 12 C12 8 9 5 5 5 C5 10 8 12 12 12 M12 10 C12 6 15 3 19 3 C19 8 16 10 12 10 M4 21 h16',
  bolt: 'M13 2 L5 13 H11 L9 22 L19 10 H13 Z',
  eye: 'M2 12 C6 5 18 5 22 12 C18 19 6 19 2 12 Z M12 9 a3 3 0 1 0 0.01 0',
  rest: 'M12 3 C10 7 7 9 7 13 a5 5 0 0 0 10 0 C17 9 14 7 12 3 M5 21 h14 M8 21 l2 -3 M16 21 l-2 -3',
  shop: 'M4 8 L6 4 h12 l2 4 M4 8 h16 v3 a3 3 0 0 1 -6 0 a3 3 0 0 1 -4 0 a3 3 0 0 1 -6 0 Z M6 14 v7 h12 v-7 M10 21 v-4 h4 v4',
  chest: 'M4 10 h16 v10 h-16 Z M4 10 c0 -3 3 -5 8 -5 s8 2 8 5 M4 14 h16 M12 13 v3',
  skull: 'M6 18 v-6 a6 6 0 1 1 12 0 v6 h-3 v3 h-6 v-3 Z M9.5 13 h.01 M14.5 13 h.01',
  boss: 'M5 21 C4 12 7 5 12 3 C17 5 20 12 19 21 M8 11 h.01 M16 11 h.01 M9 17 c2 -1.5 4 -1.5 6 0 M12 3 V1',
  event: 'M12 21 a9 9 0 1 0 0.01 0 M9.5 9 a2.5 2.5 0 1 1 2.5 2.5 V14 M12 17 h.01',
  battle: 'M5 19 L17 7 M17 7 L20 4 M17 7 L14 6 M17 7 L18 10 M4 5 L7 8 M20 19 L17 16',
};

export function icon(name, size = 20, color = 'currentColor') {
  const path = P[name] || P.thorn;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
}

export function cardArt(glyph, hue) {
  return `<svg viewBox="0 0 120 84" class="card-art-svg" aria-hidden="true">
    <defs><linearGradient id="cg${hue}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue},55%,32%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},60%,16%)"/>
    </linearGradient></defs>
    <rect width="120" height="84" fill="url(#cg${hue})"/>
    <circle cx="96" cy="14" r="20" fill="hsl(${hue},70%,60%)" opacity="0.25"/>
    <circle cx="18" cy="72" r="16" fill="hsl(${(hue + 60) % 360},70%,55%)" opacity="0.2"/>
    <g transform="translate(36,18) scale(2)" fill="none" stroke="hsl(${hue},85%,82%)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="${P[glyph] || P.thorn}"/>
    </g>
  </svg>`;
}

// Creatures: simple layered shapes with big readable silhouettes.
export function creatureArt(kind, size = 150) {
  const body = {
    sprout: `<ellipse cx="60" cy="86" rx="30" ry="24" fill="#5da24a"/><path d="M60 64 C58 48 48 40 36 40 C38 54 47 62 60 64 M60 62 C62 46 72 38 84 38 C82 52 73 60 60 62" fill="#7cc463"/><circle cx="50" cy="84" r="4" fill="#14240f"/><circle cx="70" cy="84" r="4" fill="#14240f"/><path d="M52 96 q8 5 16 0" stroke="#14240f" stroke-width="3" fill="none"/>`,
    beetle: `<ellipse cx="60" cy="78" rx="36" ry="28" fill="#6b4a2b"/><path d="M60 52 V104 M34 66 q26 -10 52 0" stroke="#3d2a16" stroke-width="4" fill="none"/><circle cx="60" cy="46" r="13" fill="#7d5836"/><path d="M52 36 q-6 -10 -14 -12 M68 36 q6 -10 14 -12" stroke="#3d2a16" stroke-width="4" fill="none"/><circle cx="55" cy="45" r="3" fill="#ffe9a8"/><circle cx="65" cy="45" r="3" fill="#ffe9a8"/><path d="M26 82 l-12 8 M94 82 l12 8 M30 98 l-10 10 M90 98 l10 10" stroke="#3d2a16" stroke-width="4"/>`,
    spitter: `<path d="M60 108 C40 96 36 70 46 52 C52 40 68 40 74 52 C84 70 80 96 60 108Z" fill="#8a5fb0"/><ellipse cx="60" cy="66" rx="15" ry="11" fill="#c9a6e8"/><circle cx="60" cy="66" r="5" fill="#4a2a6b"/><circle cx="44" cy="50" r="6" fill="#a87fd0"/><circle cx="76" cy="50" r="6" fill="#a87fd0"/><path d="M48 88 q12 7 24 0" stroke="#4a2a6b" stroke-width="3" fill="none"/>`,
    bramble: `<path d="M30 106 C24 78 34 56 60 50 C86 56 96 78 90 106 Z" fill="#3f5a2e"/><path d="M38 70 l-14 -8 M48 58 l-8 -14 M72 58 l8 -14 M82 70 l14 -8 M60 52 V36" stroke="#2c421e" stroke-width="5"/><circle cx="48" cy="78" r="5" fill="#ffd94d"/><circle cx="72" cy="78" r="5" fill="#ffd94d"/><path d="M46 94 l6 5 l5 -6 l5 6 l6 -5" stroke="#e8f5d8" stroke-width="3" fill="none"/>`,
    wisp: `<path d="M60 20 C76 38 84 54 84 72 a24 24 0 0 1 -48 0 C36 54 44 38 60 20Z" fill="#7fd4e8" opacity="0.92"/><circle cx="50" cy="66" r="5" fill="#0e3a47"/><circle cx="70" cy="66" r="5" fill="#0e3a47"/><ellipse cx="60" cy="82" rx="7" ry="9" fill="#0e3a47"/><circle cx="34" cy="44" r="4" fill="#b8ecf7"/><circle cx="88" cy="40" r="3" fill="#b8ecf7"/>`,
    golem: `<rect x="34" y="48" width="52" height="56" rx="12" fill="#5c6e4e"/><rect x="44" y="26" width="36" height="28" rx="8" fill="#6c8159"/><circle cx="54" cy="40" r="4" fill="#d8ffb0"/><circle cx="70" cy="40" r="4" fill="#d8ffb0"/><path d="M34 58 L16 76 M86 58 L104 76 M44 104 L40 116 M76 104 L80 116" stroke="#4a5a3e" stroke-width="9"/><path d="M44 30 q6 -8 14 -6 M66 24 q8 -4 14 2" stroke="#7cc463" stroke-width="4" fill="none"/>`,
    matriarch: `<path d="M60 110 C36 98 30 66 44 46 C52 34 68 34 76 46 C90 66 84 98 60 110Z" fill="#7a3b5e"/><path d="M44 46 q-14 -16 -26 -16 M76 46 q14 -16 26 -16 M60 36 V18" stroke="#5c2a46" stroke-width="5" fill="none"/><circle cx="50" cy="62" r="5" fill="#ffd9ec"/><circle cx="70" cy="62" r="5" fill="#ffd9ec"/><path d="M48 80 q12 8 24 0 M50 92 l5 6 M60 94 v7 M70 92 l-5 6" stroke="#ffd9ec" stroke-width="3" fill="none"/><circle cx="30" cy="96" r="8" fill="#5da24a"/><circle cx="90" cy="96" r="8" fill="#5da24a"/>`,
    thornmother: `<path d="M60 114 C30 100 24 60 42 34 C50 22 70 22 78 34 C96 60 90 100 60 114Z" fill="#4a2c5e"/><path d="M42 34 q-18 -20 -34 -20 M78 34 q18 -20 34 -20 M60 24 V4 M50 26 q-8 -14 -20 -18 M70 26 q8 -14 20 -18" stroke="#331e42" stroke-width="6" fill="none"/><circle cx="47" cy="58" r="6" fill="#ff5e7a"/><circle cx="73" cy="58" r="6" fill="#ff5e7a"/><path d="M42 82 l7 8 l6 -9 l5 9 l6 -9 l7 8" stroke="#f3e8ff" stroke-width="4" fill="none"/><path d="M34 96 q-10 6 -16 16 M86 96 q10 6 16 16" stroke="#331e42" stroke-width="6" fill="none"/><circle cx="60" cy="40" r="5" fill="#ffd94d"/>`,
  };
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" class="creature-svg" aria-hidden="true">${body[kind] || body.sprout}</svg>`;
}

export function witchArt(size = 150) {
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" class="creature-svg" aria-hidden="true">
    <path d="M60 8 L78 44 H42 Z" fill="#3b2a5e"/><ellipse cx="60" cy="46" rx="26" ry="6" fill="#2c1f47"/>
    <circle cx="60" cy="58" r="14" fill="#f2c9a0"/>
    <path d="M46 54 q-4 16 2 26 M74 54 q4 16 -2 26" stroke="#8a4b2a" stroke-width="6" fill="none"/>
    <circle cx="55" cy="57" r="2.4" fill="#241832"/><circle cx="65" cy="57" r="2.4" fill="#241832"/>
    <path d="M55 65 q5 3 10 0" stroke="#241832" stroke-width="2.4" fill="none"/>
    <path d="M44 112 C46 88 52 76 60 76 C68 76 74 88 76 112 Z" fill="#4f7a3a"/>
    <path d="M74 84 L96 60" stroke="#6b4a2b" stroke-width="4"/><circle cx="98" cy="57" r="6" fill="#a8e063"/>
    <path d="M46 86 L30 100" stroke="#f2c9a0" stroke-width="6"/>
    <path d="M52 92 q8 5 16 0" stroke="#ffd94d" stroke-width="3" fill="none"/>
  </svg>`;
}
