// Thornledger content: cards, enemies, relics, potions and events.
// Everything is declarative data; engine.js interprets it. Card `up` holds the
// upgraded (+) version's changed fields. Glyphs are short SVG path keys the
// renderer turns into card art.

export const STATUS_INFO = {
  might: { name: 'Might', icon: 'might', good: true, blurb: 'Attacks deal +N damage.' },
  withered: { name: 'Withered', icon: 'wither', good: false, blurb: 'Attacks deal 25% less damage. Fades each turn.' },
  exposed: { name: 'Exposed', icon: 'exposed', good: false, blurb: 'Takes 50% more attack damage. Fades each turn.' },
  blight: { name: 'Blight', icon: 'blight', good: false, blurb: 'Loses N HP at the start of its turn, then Blight drops by 1.' },
  thorns: { name: 'Thorns', icon: 'thorns', good: true, blurb: 'Attackers take N damage back.' },
  regrowth: { name: 'Regrowth', icon: 'regrowth', good: true, blurb: 'Heals N HP at the start of each turn.' },
  frail: { name: 'Frail Roots', icon: 'frail', good: false, blurb: 'Gains 25% less Block. Fades each turn.' },
};

export const CARDS = {
  thornJab: { name: 'Thorn Jab', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', dmg: 6, glyph: 'thorn', hue: 96, text: 'Deal {dmg} damage.', up: { dmg: 9 } },
  barkSkin: { name: 'Bark Skin', type: 'skill', rarity: 'starter', cost: 1, target: 'self', block: 5, glyph: 'bark', hue: 32, text: 'Gain {block} Block.', up: { block: 8 } },
  seedlingSurge: { name: 'Seedling Surge', type: 'skill', rarity: 'starter', cost: 1, target: 'self', draw: 2, glyph: 'sprout', hue: 130, text: 'Draw {draw} cards.', up: { draw: 3 } },

  brambleLash: { name: 'Bramble Lash', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', dmg: 4, hits: 2, glyph: 'lash', hue: 100, text: 'Deal {dmg} damage {hits} times.', up: { dmg: 5 } },
  heavyBranch: { name: 'Heavy Branch', type: 'attack', rarity: 'common', cost: 2, target: 'enemy', dmg: 14, glyph: 'branch', hue: 28, text: 'Deal {dmg} damage.', up: { dmg: 19 } },
  thornFan: { name: 'Thorn Fan', type: 'attack', rarity: 'common', cost: 1, target: 'all', dmg: 5, glyph: 'fan', hue: 110, text: 'Deal {dmg} damage to ALL enemies.', up: { dmg: 7 } },
  rootWall: { name: 'Root Wall', type: 'skill', rarity: 'common', cost: 1, target: 'self', block: 9, glyph: 'roots', hue: 36, text: 'Gain {block} Block.', up: { block: 13 } },
  sapShield: { name: 'Sap Shield', type: 'skill', rarity: 'common', cost: 0, target: 'self', block: 4, glyph: 'sap', hue: 45, text: 'Gain {block} Block.', up: { block: 6 } },
  blightDart: { name: 'Blight Dart', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', dmg: 3, apply: { blight: 3 }, glyph: 'dart', hue: 280, text: 'Deal {dmg} damage. Apply {blight} Blight.', up: { blight: 5, dmg: 4 } },
  witheringTouch: { name: 'Withering Touch', type: 'skill', rarity: 'common', cost: 1, target: 'enemy', apply: { withered: 2 }, glyph: 'wither', hue: 260, text: 'Apply {withered} Withered.', up: { withered: 3, cost: 0 } },
  exposeRoots: { name: 'Expose Roots', type: 'skill', rarity: 'common', cost: 1, target: 'enemy', apply: { exposed: 2 }, glyph: 'exposed', hue: 20, text: 'Apply {exposed} Exposed.', up: { exposed: 3 } },
  quickSap: { name: 'Quick Sap', type: 'skill', rarity: 'common', cost: 0, target: 'self', draw: 1, exhaust: true, glyph: 'sap', hue: 50, text: 'Draw {draw} card. Exhaust.', up: { draw: 2 } },
  thornGuard: { name: 'Thorn Guard', type: 'skill', rarity: 'common', cost: 1, target: 'self', block: 6, selfStatus: { thorns: 2 }, glyph: 'thorns', hue: 90, text: 'Gain {block} Block and {thorns} Thorns.', up: { block: 8, thorns: 3 } },
  leechVine: { name: 'Leech Vine', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', dmg: 7, healOnHit: 3, glyph: 'vine', hue: 140, text: 'Deal {dmg} damage. Heal {heal} HP.', up: { dmg: 9, healOnHit: 4 } },

  canopiesWrath: { name: "Canopy's Wrath", type: 'attack', rarity: 'uncommon', cost: 2, target: 'all', dmg: 9, glyph: 'canopy', hue: 120, text: 'Deal {dmg} damage to ALL enemies.', up: { dmg: 12 } },
  piercingThorn: { name: 'Piercing Thorn', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', dmg: 8, pierce: true, glyph: 'thorn', hue: 80, text: 'Deal {dmg} damage. Ignores Block.', up: { dmg: 11 } },
  stormOfSeeds: { name: 'Storm of Seeds', type: 'attack', rarity: 'uncommon', cost: 1, target: 'random', dmg: 3, hits: 4, glyph: 'seeds', hue: 60, text: 'Deal {dmg} damage to a random enemy {hits} times.', up: { hits: 5 } },
  ironwood: { name: 'Ironwood', type: 'skill', rarity: 'uncommon', cost: 2, target: 'self', block: 16, glyph: 'bark', hue: 24, text: 'Gain {block} Block.', up: { block: 21 } },
  deepBreath: { name: 'Deep Breath', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', energy: 1, draw: 1, glyph: 'breath', hue: 190, text: 'Gain {energy} Energy. Draw {draw} card.', up: { draw: 2 } },
  regrowthRite: { name: 'Regrowth Rite', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', selfStatus: { regrowth: 2 }, glyph: 'regrowth', hue: 150, text: 'Gain {regrowth} Regrowth.', up: { regrowth: 3 } },
  mightOfOaks: { name: 'Might of Oaks', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', selfStatus: { might: 2 }, glyph: 'might', hue: 40, text: 'Gain {might} Might.', up: { might: 3 } },
  blightBloom: { name: 'Blight Bloom', type: 'skill', rarity: 'uncommon', cost: 1, target: 'all', apply: { blight: 4 }, glyph: 'bloom', hue: 290, text: 'Apply {blight} Blight to ALL enemies.', up: { blight: 6 } },
  harvest: { name: 'Harvest', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', dmg: 6, drawOnKill: 2, glyph: 'harvest', hue: 55, text: 'Deal {dmg} damage. If this kills, draw {draw} cards.', up: { dmg: 9 } },
  secondSpring: { name: 'Second Spring', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', special: 'discardDraw', glyph: 'spring', hue: 170, text: 'Discard your hand, then draw that many cards.', up: { special: 'discardDrawPlus' } },
  thornArmor: { name: 'Thorn Armor', type: 'power', rarity: 'uncommon', cost: 2, target: 'self', selfStatus: { thorns: 4 }, glyph: 'thorns', hue: 85, text: 'Gain {thorns} Thorns.', up: { thorns: 6, cost: 1 } },
  frailHex: { name: 'Frail Hex', type: 'skill', rarity: 'uncommon', cost: 1, target: 'all', apply: { frail: 2, withered: 1 }, glyph: 'frail', hue: 240, text: 'Apply {frail} Frail Roots and {withered} Withered to ALL enemies.', up: { frail: 3, withered: 2 } },

  worldtreeSlam: { name: 'Worldtree Slam', type: 'attack', rarity: 'rare', cost: 3, target: 'enemy', dmg: 28, glyph: 'worldtree', hue: 70, text: 'Deal {dmg} damage.', up: { dmg: 36 } },
  thousandThorns: { name: 'Thousand Thorns', type: 'attack', rarity: 'rare', cost: 2, target: 'all', dmg: 7, hits: 2, glyph: 'fan', hue: 95, text: 'Deal {dmg} damage to ALL enemies {hits} times.', up: { dmg: 9 } },
  ancientHeart: { name: 'Ancient Heart', type: 'power', rarity: 'rare', cost: 2, target: 'self', selfStatus: { might: 2, regrowth: 2 }, draw: 1, glyph: 'heart', hue: 350, text: 'Gain {might} Might and {regrowth} Regrowth. Draw {draw} card.', up: { might: 3, regrowth: 3 } },
  verdantNova: { name: 'Verdant Nova', type: 'attack', rarity: 'rare', cost: 2, target: 'all', dmg: 12, selfStatus: { might: 1 }, glyph: 'nova', hue: 160, text: 'Deal {dmg} damage to ALL enemies. Gain {might} Might.', up: { dmg: 15 } },
  timeSap: { name: 'Time Sap', type: 'skill', rarity: 'rare', cost: 0, target: 'self', energy: 2, draw: 2, exhaust: true, glyph: 'sap', hue: 200, text: 'Gain {energy} Energy. Draw {draw} cards. Exhaust.', up: { draw: 3 } },

  splinter: { name: 'Splinter', type: 'curse', rarity: 'curse', cost: -1, target: 'none', glyph: 'splinter', hue: 0, text: 'Unplayable. It just sits there, digging in.' },
};

export const STARTER_DECK = [
  'thornJab', 'thornJab', 'thornJab', 'thornJab', 'thornJab',
  'barkSkin', 'barkSkin', 'barkSkin', 'barkSkin',
  'seedlingSurge',
];

export const REWARD_POOL = Object.keys(CARDS).filter((id) => ['common', 'uncommon', 'rare'].includes(CARDS[id].rarity));

// Enemy moves: attack (dmg, hits), block, buff (self status), debuff (player
// status), summon (adds a sprout), heal. The intent shown is the next move.
export const ENEMIES = {
  sprout: { name: 'Feral Sprout', hp: [14, 18], art: 'sprout', moves: [
    { kind: 'attack', dmg: 5 }, { kind: 'attack', dmg: 6 }, { kind: 'buff', status: 'might', amount: 1 },
  ] },
  beetle: { name: 'Bark Beetle', hp: [22, 28], art: 'beetle', moves: [
    { kind: 'block', amount: 6 }, { kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 4, hits: 2 },
  ] },
  spitter: { name: 'Spore Spitter', hp: [18, 24], art: 'spitter', moves: [
    { kind: 'debuff', status: 'blight', amount: 2 }, { kind: 'attack', dmg: 6 }, { kind: 'debuff', status: 'withered', amount: 1 },
  ] },
  bramble: { name: 'Bramble Lurker', hp: [30, 38], art: 'bramble', moves: [
    { kind: 'attack', dmg: 8 }, { kind: 'buff', status: 'thorns', amount: 2 }, { kind: 'attack', dmg: 5, hits: 2 },
  ] },
  wisp: { name: 'Bog Wisp', hp: [16, 20], art: 'wisp', moves: [
    { kind: 'debuff', status: 'frail', amount: 1 }, { kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 9 },
  ] },
  golem: { name: 'Moss Golem', hp: [44, 54], art: 'golem', elite: true, moves: [
    { kind: 'attack', dmg: 11 }, { kind: 'block', amount: 12 }, { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'buff', status: 'might', amount: 2 },
  ] },
  matriarch: { name: 'Thorn Matriarch', hp: [62, 72], art: 'matriarch', elite: true, moves: [
    { kind: 'summon' }, { kind: 'attack', dmg: 9 }, { kind: 'debuff', status: 'exposed', amount: 1 }, { kind: 'attack', dmg: 6, hits: 2 },
  ] },
  thornmother: { name: 'The Thornmother', hp: [130, 140], art: 'thornmother', boss: true, moves: [
    { kind: 'attack', dmg: 12 }, { kind: 'summon' }, { kind: 'attack', dmg: 7, hits: 3 },
    { kind: 'buff', status: 'thorns', amount: 3 }, { kind: 'debuff', status: 'blight', amount: 3 }, { kind: 'attack', dmg: 16 },
  ] },
};

export const ENCOUNTERS = {
  early: [['sprout'], ['sprout', 'sprout'], ['beetle'], ['spitter'], ['sprout', 'beetle']],
  mid: [['bramble'], ['wisp', 'spitter'], ['beetle', 'beetle'], ['bramble', 'sprout'], ['wisp', 'wisp']],
  late: [['bramble', 'spitter'], ['wisp', 'bramble'], ['beetle', 'wisp', 'sprout'], ['bramble', 'bramble']],
  elite: [['golem'], ['matriarch'], ['golem', 'sprout']],
};

export const RELICS = {
  emberSeed: { name: 'Ember Seed', icon: 'ember', blurb: 'Start each combat with +1 Energy on turn 1.' },
  thornCrown: { name: 'Thorn Crown', icon: 'crown', blurb: 'Start each combat with 3 Thorns.' },
  mossHeart: { name: 'Moss Heart', icon: 'heart', blurb: 'Heal 3 HP after each battle.' },
  keenShears: { name: 'Keen Shears', icon: 'shears', blurb: 'Your attacks deal +1 damage.' },
  deepRoots: { name: 'Deep Roots', icon: 'roots', blurb: 'Start each combat with 8 Block.' },
  goldenBee: { name: 'Golden Bee', icon: 'bee', blurb: 'Gain 25% more Gold.' },
  firstLight: { name: 'First Light', icon: 'sun', blurb: 'Draw 1 extra card on turn 1 of each combat.' },
  sapFlask: { name: 'Sap Flask', icon: 'flask', blurb: 'Gain an extra potion slot.' },
  ironBark: { name: 'Iron Bark Charm', icon: 'bark', blurb: 'Max HP +12 (and heal 12) when picked up.' },
  blightVial: { name: 'Blight Vial', icon: 'vial', blurb: 'Enemies start each combat with 2 Blight.' },
  sunDial: { name: 'Sun Dial', icon: 'sun', blurb: 'Every 3rd turn, gain +1 Energy.' },
  merchantsCoin: { name: "Merchant's Coin", icon: 'coin', blurb: 'Shop prices are 20% lower.' },
  killBloom: { name: 'Killbloom', icon: 'bloom', blurb: 'Draw 1 card whenever an enemy dies.' },
};

export const POTIONS = {
  mendingDraught: { name: 'Mending Draught', icon: 'flask', blurb: 'Heal 16 HP.', kind: 'heal', amount: 16 },
  fireSap: { name: 'Fire Sap', icon: 'ember', blurb: 'Deal 14 damage to an enemy.', kind: 'damage', amount: 14, target: 'enemy' },
  stoneSkinTonic: { name: 'Stoneskin Tonic', icon: 'bark', blurb: 'Gain 14 Block.', kind: 'block', amount: 14 },
  surgeTonic: { name: 'Surge Tonic', icon: 'sun', blurb: 'Gain 2 Energy and draw 2 cards.', kind: 'surge', amount: 2 },
};

export const EVENTS = [
  {
    id: 'shrine', title: 'The Root Shrine',
    body: 'A shrine of woven roots hums with old sap. An offering bowl waits, empty.',
    choices: [
      { label: 'Offer 8 HP — gain a random Relic', action: 'hpForRelic' },
      { label: 'Drink from the bowl — heal 14 HP', action: 'heal14' },
      { label: 'Leave it be', action: 'leave' },
    ],
  },
  {
    id: 'sprout', title: 'A Trapped Sprout',
    body: 'A young sprout-thing is tangled in hunter\'s wire, squeaking. Freeing it will take time; taking its seed-pouch is quicker.',
    choices: [
      { label: 'Free it — it gifts you a card', action: 'freeSprout' },
      { label: 'Take the seed-pouch — gain 40 Gold, gain a Splinter', action: 'stealPouch' },
      { label: 'Walk on', action: 'leave' },
    ],
  },
  {
    id: 'well', title: 'The Listening Well',
    body: 'Whispers rise from a stone well. They offer to sharpen one of your cards — for a price in coin.',
    choices: [
      { label: 'Pay 35 Gold — upgrade a random card', action: 'payUpgrade' },
      { label: 'Drink deep — heal 10 HP, gain 2 Blight next fight', action: 'drinkWell' },
      { label: 'Leave', action: 'leave' },
    ],
  },
  {
    id: 'altar', title: 'Thorn Altar',
    body: 'A black altar bristles with thorns. It can burn away a card you no longer want — or a piece of you.',
    choices: [
      { label: 'Sacrifice a card — remove it from your deck', action: 'removeCard' },
      { label: 'Offer blood — lose 6 HP, gain 60 Gold', action: 'bloodGold' },
      { label: 'Leave', action: 'leave' },
    ],
  },
  {
    id: 'bees', title: 'The Bee Court',
    body: 'A parliament of bees debates your fate in gold and hum. Their queen respects a generous trader.',
    choices: [
      { label: 'Trade 30 Gold — gain a random Potion and 1 Might next fight', action: 'beeTrade' },
      { label: 'Offer a flower — heal 8 HP', action: 'heal8' },
      { label: 'Leave', action: 'leave' },
    ],
  },
];

export const DIFFICULTIES = {
  sprout: { name: 'Sprout', hpScale: 0.85, dmgScale: 0.85, blurb: 'A gentler climb. Enemies are softer.' },
  standard: { name: 'Standard', hpScale: 1, dmgScale: 1, blurb: 'The climb as the Thornmother intended.' },
  thornbound: { name: 'Thornbound', hpScale: 1.2, dmgScale: 1.15, blurb: 'For witches who like bleeding. Score ×1.5.' },
};
