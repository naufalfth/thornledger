// Thornledger engine: run state, map generation, combat rules, rewards,
// shops, rests and events. No DOM in here — render.js draws what this holds,
// and the balance autopilot drives the same functions headlessly.

import { CARDS, STARTER_DECK, REWARD_POOL, ENEMIES, ENCOUNTERS, RELICS, POTIONS, EVENTS, DIFFICULTIES } from './data.js';
import { makeRng } from './random.js';

let uidCounter = 1;
const uid = () => uidCounter++;

export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.upgraded || !base.up) return base;
  const merged = { ...base, ...base.up };
  if (base.up.blight !== undefined || base.up.withered !== undefined || base.up.exposed !== undefined || base.up.frail !== undefined) {
    merged.apply = { ...(base.apply || {}) };
    for (const k of ['blight', 'withered', 'exposed', 'frail']) if (base.up[k] !== undefined) merged.apply[k] = base.up[k];
  }
  if (base.up.thorns !== undefined || base.up.might !== undefined || base.up.regrowth !== undefined) {
    merged.selfStatus = { ...(base.selfStatus || {}) };
    for (const k of ['thorns', 'might', 'regrowth']) if (base.up[k] !== undefined) merged.selfStatus[k] = base.up[k];
  }
  return merged;
}

export function cardText(inst) {
  const d = cardDef(inst);
  const apply = d.apply || {};
  const self = d.selfStatus || {};
  return d.text
    .replace('{dmg}', String(d.dmg ?? ''))
    .replace('{hits}', String(d.hits ?? ''))
    .replace('{block}', String(d.block ?? ''))
    .replace('{draw}', String(d.draw ?? d.drawOnKill ?? ''))
    .replace('{energy}', String(d.energy ?? ''))
    .replace('{heal}', String(d.healOnHit ?? ''))
    .replace('{blight}', String(apply.blight ?? ''))
    .replace('{withered}', String(apply.withered ?? ''))
    .replace('{exposed}', String(apply.exposed ?? ''))
    .replace('{frail}', String(apply.frail ?? ''))
    .replace('{thorns}', String(self.thorns ?? ''))
    .replace('{might}', String(self.might ?? ''))
    .replace('{regrowth}', String(self.regrowth ?? ''));
}

function blankStatuses() {
  return { might: 0, withered: 0, exposed: 0, blight: 0, thorns: 0, regrowth: 0, frail: 0 };
}

export function newRun(seed, difficultyKey = 'standard') {
  const rng = makeRng(seed);
  const difficulty = DIFFICULTIES[difficultyKey] || DIFFICULTIES.standard;
  const state = {
    seed, difficultyKey, difficulty, rng,
    screen: 'title',
    floor: 0,
    player: {
      hp: 72, maxHp: 72, block: 0, energy: 3, maxEnergy: 3,
      gold: 60, statuses: blankStatuses(),
      relics: [], potions: ['mendingDraught'], potionSlots: 3,
      nextFightBuffs: {},
    },
    deck: STARTER_DECK.map((id) => ({ uid: uid(), id, upgraded: false })),
    drawPile: [], hand: [], discardPile: [], exhaustPile: [],
    enemies: [],
    map: generateMap(rng),
    currentNode: null,
    turn: 0,
    log: [],
    fx: [],
    reward: null,
    shop: null,
    event: null,
    stats: { battles: 0, elites: 0, kills: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, goldEarned: 0, turns: 0, startedAt: Date.now() },
    over: null,
  };
  return state;
}

function generateMap(rng) {
  const rows = [];
  const ROWS = 13;
  for (let r = 0; r < ROWS; r += 1) {
    const width = r === ROWS - 1 ? 1 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < width; i += 1) {
      let type;
      if (r === ROWS - 1) type = 'boss';
      else if (r === 0) type = 'battle';
      else if (r === ROWS - 2) type = rng.chance(0.6) ? 'rest' : 'shop';
      else if (r === 6 && i === 0) type = 'treasure';
      else {
        type = rng.weighted([
          ['battle', 46], ['event', 16], ['elite', r >= 3 ? 13 : 0],
          ['rest', 10], ['shop', 9], ['treasure', 4],
        ]);
      }
      row.push({ id: `n${r}-${i}`, row: r, col: i, type, next: [], visited: false });
    }
    rows.push(row);
  }
  for (let r = 0; r < ROWS - 1; r += 1) {
    const cur = rows[r]; const nxt = rows[r + 1];
    for (const node of cur) {
      const targets = nxt
        .map((n) => ({ n, d: Math.abs(n.col / Math.max(1, nxt.length - 1) - node.col / Math.max(1, cur.length - 1)) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(targets[0].n.id);
      if (targets[1] && rng.chance(0.45)) node.next.push(targets[1].n.id);
    }
    // every next-row node must be reachable from somewhere
    for (const n of nxt) {
      if (!cur.some((c) => c.next.includes(n.id))) {
        const from = cur.reduce((best, c) => (Math.abs(c.col - n.col) < Math.abs(best.col - n.col) ? c : best), cur[0]);
        from.next.push(n.id);
      }
    }
  }
  return { rows, byId: Object.fromEntries(rows.flat().map((n) => [n.id, n])) };
}

export function availableNodes(state) {
  if (!state.currentNode) return state.map.rows[0];
  return state.currentNode.next.map((id) => state.map.byId[id]).filter((n) => !n.visited);
}

export function hasRelic(state, id) {
  return state.player.relics.includes(id);
}

function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

function fx(state, kind, target, amount, label) {
  state.fx.push({ kind, target, amount, label, id: uid() });
}

// ---------- combat ----------

function makeEnemy(state, key) {
  const def = ENEMIES[key];
  const hp = Math.round(state.rng.int(def.hp[0], def.hp[1]) * state.difficulty.hpScale);
  return {
    uid: uid(), key, name: def.name, art: def.art,
    hp, maxHp: hp, block: 0, statuses: blankStatuses(),
    moveIdx: state.rng.int(0, def.moves.length - 1),
    boss: !!def.boss, elite: !!def.elite, phase2: false,
  };
}

export function enemyIntent(state, enemy) {
  const def = ENEMIES[enemy.key];
  const move = def.moves[enemy.moveIdx % def.moves.length];
  if (move.kind === 'attack') {
    const rawDmg = Math.round(move.dmg * state.difficulty.dmgScale);
    let dmg = rawDmg + enemy.statuses.might;
    if (enemy.statuses.withered > 0) dmg = Math.floor(dmg * 0.75);
    return { ...move, dmg, rawDmg, hits: move.hits || 1 };
  }
  return move;
}

export function startCombat(state, nodeType) {
  const rng = state.rng;
  let keys;
  if (nodeType === 'boss') keys = ['thornmother'];
  else if (nodeType === 'elite') keys = rng.pick(ENCOUNTERS.elite);
  else if (state.floor <= 3) keys = rng.pick(ENCOUNTERS.early);
  else if (state.floor <= 8) keys = rng.pick(ENCOUNTERS.mid);
  else keys = rng.pick(ENCOUNTERS.late);

  state.enemies = keys.map((k) => makeEnemy(state, k));
  if (hasRelic(state, 'blightVial')) for (const e of state.enemies) e.statuses.blight += 2;

  const p = state.player;
  p.block = hasRelic(state, 'deepRoots') ? 8 : 0;
  p.statuses = blankStatuses();
  if (hasRelic(state, 'thornCrown')) p.statuses.thorns += 3;
  for (const [k, v] of Object.entries(p.nextFightBuffs)) p.statuses[k] = (p.statuses[k] || 0) + v;
  p.nextFightBuffs = {};

  state.drawPile = rng.shuffle(state.deck.slice());
  state.hand = [];
  state.discardPile = [];
  state.exhaustPile = [];
  state.turn = 0;
  state.screen = 'combat';
  state.stats.battles += 1;
  if (nodeType === 'elite') state.stats.elites += 1;
  log(state, `Floor ${state.floor + 1}: ${state.enemies.map((e) => e.name).join(', ')} block the way.`);
  startPlayerTurn(state, true);
}

function drawCards(state, n) {
  for (let i = 0; i < n; i += 1) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) return;
      state.drawPile = state.rng.shuffle(state.discardPile);
      state.discardPile = [];
      log(state, 'Discard pile shuffled into the deck.');
    }
    if (state.hand.length >= 10) return;
    state.hand.push(state.drawPile.pop());
  }
}

function tickStartOfTurn(state, who) {
  const s = who.statuses;
  if (s.blight > 0) {
    who.hp -= s.blight;
    fx(state, 'blight', who === state.player ? 'player' : who.uid, s.blight, `Blight ${s.blight}`);
    log(state, `${who === state.player ? 'You take' : who.name + ' takes'} ${s.blight} Blight damage.`);
    s.blight -= 1;
  }
  if (s.regrowth > 0 && who.hp > 0) {
    who.hp = Math.min(who.maxHp, who.hp + s.regrowth);
    fx(state, 'heal', who === state.player ? 'player' : who.uid, s.regrowth, `+${s.regrowth}`);
  }
}

function decayEndOfTurn(who) {
  for (const k of ['withered', 'exposed', 'frail']) {
    if (who.statuses[k] > 0) who.statuses[k] -= 1;
  }
}

export function startPlayerTurn(state, first = false) {
  const p = state.player;
  state.turn += 1;
  state.stats.turns += 1;
  if (!first) {
    tickStartOfTurn(state, p);
    if (p.hp <= 0) return loseRun(state);
    p.block = 0;
  }
  p.energy = p.maxEnergy;
  if (first && hasRelic(state, 'emberSeed')) p.energy += 1;
  if (hasRelic(state, 'sunDial') && state.turn % 3 === 0) p.energy += 1;
  let draws = 5;
  if (first && hasRelic(state, 'firstLight')) draws += 1;
  drawCards(state, draws);
  log(state, `Turn ${state.turn}: draw ${draws}, ${p.energy} Energy.`);
}

export function attackDamage(state, attacker, base, defender) {
  let dmg = base + (attacker.statuses.might || 0);
  if (attacker === state.player && hasRelic(state, 'keenShears')) dmg += 1;
  if (attacker.statuses.withered > 0) dmg = Math.floor(dmg * 0.75);
  if (defender && defender.statuses.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function dealDamage(state, attacker, defender, base, pierce = false) {
  const dmg = attackDamage(state, attacker, base, defender);
  let remaining = dmg;
  if (!pierce && defender.block > 0) {
    const absorbed = Math.min(defender.block, remaining);
    defender.block -= absorbed;
    remaining -= absorbed;
    if (absorbed > 0) fx(state, 'block', defender === state.player ? 'player' : defender.uid, absorbed, `Blocked ${absorbed}`);
  }
  if (remaining > 0) {
    defender.hp -= remaining;
    fx(state, 'damage', defender === state.player ? 'player' : defender.uid, remaining, `-${remaining}`);
    if (defender === state.player) state.stats.damageTaken += remaining;
    else state.stats.damageDealt += remaining;
  }
  if (defender.statuses.thorns > 0 && dmg > 0 && attacker.hp > 0) {
    attacker.hp -= defender.statuses.thorns;
    fx(state, 'thorns', attacker === state.player ? 'player' : attacker.uid, defender.statuses.thorns, `Thorns ${defender.statuses.thorns}`);
    log(state, `Thorns bite back for ${defender.statuses.thorns}.`);
  }
  return remaining;
}

function checkDeaths(state) {
  const before = state.enemies.length;
  state.enemies = state.enemies.filter((e) => {
    if (e.hp > 0) return true;
    state.stats.kills += 1;
    log(state, `${e.name} withers away.`);
    fx(state, 'death', e.uid, 0, e.name);
    if (hasRelic(state, 'killBloom')) drawCards(state, 1);
    return false;
  });
  if (state.enemies.length < before && state.enemies.length === 0 && state.screen === 'combat') {
    winCombat(state);
    return true;
  }
  if (state.player.hp <= 0 && state.screen === 'combat') {
    loseRun(state);
    return true;
  }
  return false;
}

export function canPlay(state, inst) {
  const d = cardDef(inst);
  if (d.type === 'curse') return false;
  return state.player.energy >= d.cost;
}

export function playCard(state, handIdx, targetUid = null) {
  const inst = state.hand[handIdx];
  if (!inst || !canPlay(state, inst)) return false;
  const d = cardDef(inst);
  const p = state.player;
  p.energy -= d.cost;
  state.hand.splice(handIdx, 1);
  state.stats.cardsPlayed += 1;
  log(state, `Played ${d.name}${inst.upgraded ? '+' : ''}.`);
  fx(state, 'card', 'player', 0, d.name);

  const alive = () => state.enemies.filter((e) => e.hp > 0);
  const targets = () => {
    if (d.target === 'all') return alive();
    if (d.target === 'random') return alive();
    const t = state.enemies.find((e) => e.uid === targetUid) || alive()[0];
    return t ? [t] : [];
  };

  if (d.block) {
    let block = d.block;
    if (p.statuses.frail > 0) block = Math.floor(block * 0.75);
    p.block += block;
    fx(state, 'blockGain', 'player', block, `+${block} Block`);
  }
  if (d.energy) p.energy += d.energy;
  if (d.draw) drawCards(state, d.draw);
  if (d.selfStatus) {
    for (const [k, v] of Object.entries(d.selfStatus)) p.statuses[k] += v;
  }
  if (d.special === 'discardDraw' || d.special === 'discardDrawPlus') {
    const n = state.hand.length;
    state.discardPile.push(...state.hand);
    state.hand = [];
    drawCards(state, n + (d.special === 'discardDrawPlus' ? 1 : 0));
  }

  if (d.dmg || d.apply) {
    const hits = d.hits || 1;
    for (let h = 0; h < hits; h += 1) {
      const pool = targets();
      if (pool.length === 0) break;
      const chosen = d.target === 'random' ? [state.rng.pick(pool)] : pool;
      for (const enemy of chosen) {
        if (d.dmg) dealDamage(state, p, enemy, d.dmg, d.pierce);
        if (d.apply) for (const [k, v] of Object.entries(d.apply)) enemy.statuses[k] += v;
        if (d.healOnHit) {
          p.hp = Math.min(p.maxHp, p.hp + d.healOnHit);
          fx(state, 'heal', 'player', d.healOnHit, `+${d.healOnHit}`);
        }
        if (d.drawOnKill && enemy.hp <= 0) drawCards(state, d.drawOnKill);
      }
      if (checkDeaths(state)) break;
    }
  }

  if (d.exhaust || d.type === 'power') state.exhaustPile.push(inst);
  else state.discardPile.push(inst);
  checkDeaths(state);
  return true;
}

export function usePotion(state, idx, targetUid = null) {
  const id = state.player.potions[idx];
  if (!id) return false;
  const def = POTIONS[id];
  state.player.potions.splice(idx, 1);
  log(state, `Drank ${def.name}.`);
  if (def.kind === 'heal') {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + def.amount);
    fx(state, 'heal', 'player', def.amount, `+${def.amount}`);
  } else if (def.kind === 'block') {
    state.player.block += def.amount;
    fx(state, 'blockGain', 'player', def.amount, `+${def.amount} Block`);
  } else if (def.kind === 'surge') {
    state.player.energy += def.amount;
    drawCards(state, 2);
  } else if (def.kind === 'damage') {
    const t = state.enemies.find((e) => e.uid === targetUid) || state.enemies[0];
    if (t) {
      t.hp -= def.amount;
      fx(state, 'damage', t.uid, def.amount, `-${def.amount}`);
      state.stats.damageDealt += def.amount;
      checkDeaths(state);
    }
  }
  return true;
}

export function endTurn(state) {
  if (state.screen !== 'combat') return;
  state.discardPile.push(...state.hand);
  state.hand = [];
  decayEndOfTurn(state.player);
  // enemies act in order
  for (const enemy of [...state.enemies]) {
    if (enemy.hp <= 0 || state.screen !== 'combat') continue;
    tickStartOfTurn(state, enemy);
    if (enemy.hp <= 0) { checkDeaths(state); continue; }
    enemy.block = 0;
    const move = enemyIntent(state, enemy);
    enemy.moveIdx += 1;
    fx(state, 'enemyAct', enemy.uid, 0, enemy.name);
    if (move.kind === 'attack') {
      for (let h = 0; h < (move.hits || 1); h += 1) {
        // dealDamage adds Might / Withered / Exposed itself; pass the raw scaled hit.
        dealDamage(state, enemy, state.player, move.rawDmg, false);
        if (state.player.hp <= 0) break;
      }
      log(state, `${enemy.name} attacks for ${move.dmg}${move.hits > 1 ? '×' + move.hits : ''}.`);
    } else if (move.kind === 'block') {
      let block = move.amount;
      if (enemy.statuses.frail > 0) block = Math.floor(block * 0.75);
      enemy.block += block;
      fx(state, 'blockGain', enemy.uid, block, `+${block} Block`);
      log(state, `${enemy.name} hardens its bark (+${block} Block).`);
    } else if (move.kind === 'buff') {
      enemy.statuses[move.status] += move.amount;
      fx(state, 'buff', enemy.uid, move.amount, `+${move.amount}`);
      log(state, `${enemy.name} grows stronger.`);
    } else if (move.kind === 'debuff') {
      state.player.statuses[move.status] += move.amount;
      fx(state, 'debuff', 'player', move.amount, move.status);
      log(state, `${enemy.name} curses you with ${move.status}.`);
    } else if (move.kind === 'summon') {
      if (state.enemies.length < 3) {
        const sprout = makeEnemy(state, 'sprout');
        state.enemies.push(sprout);
        log(state, `${enemy.name} shakes loose a Feral Sprout!`);
        fx(state, 'summon', sprout.uid, 0, 'Summoned');
      } else {
        enemy.statuses.might += 1;
      }
    } else if (move.kind === 'heal') {
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.amount);
    }
    decayEndOfTurn(enemy);
    if (checkDeaths(state)) return;
    // boss phase 2
    if (enemy.boss && !enemy.phase2 && enemy.hp <= enemy.maxHp / 2) {
      enemy.phase2 = true;
      enemy.statuses.might += 2;
      enemy.statuses.thorns += 2;
      log(state, 'The Thornmother cracks open — thorns everywhere! (+2 Might, +2 Thorns)');
      fx(state, 'phase', enemy.uid, 0, 'Phase 2');
    }
  }
  if (state.screen === 'combat') startPlayerTurn(state);
}

// ---------- after combat / map flow ----------

function gainGold(state, amount) {
  let gold = amount;
  if (hasRelic(state, 'goldenBee')) gold = Math.round(gold * 1.25);
  state.player.gold += gold;
  state.stats.goldEarned += gold;
  return gold;
}

export function rollCardRewards(state, count = 3) {
  const picks = [];
  const seen = new Set();
  let guard = 0;
  while (picks.length < count && guard < 60) {
    guard += 1;
    const rarity = state.rng.weighted([['common', 60], ['uncommon', 30], ['rare', 10]]);
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !seen.has(id));
    if (!pool.length) continue;
    const id = state.rng.pick(pool);
    seen.add(id);
    picks.push({ uid: uid(), id, upgraded: state.rng.chance(0.12) });
  }
  return picks;
}

export function rollRelic(state) {
  const pool = Object.keys(RELICS).filter((id) => !state.player.relics.includes(id));
  return pool.length ? state.rng.pick(pool) : null;
}

export function gainRelic(state, id) {
  if (!id || state.player.relics.includes(id)) return;
  state.player.relics.push(id);
  if (id === 'ironBark') {
    state.player.maxHp += 12;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 12);
  }
  if (id === 'sapFlask') state.player.potionSlots += 1;
  log(state, `Relic gained: ${RELICS[id].name}.`);
  fx(state, 'relic', 'player', 0, RELICS[id].name);
}

function winCombat(state) {
  const node = state.currentNode;
  const isBoss = node && node.type === 'boss';
  const isElite = node && node.type === 'elite';
  if (hasRelic(state, 'mossHeart')) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 3);
  }
  if (isBoss) {
    state.over = 'victory';
    state.screen = 'victory';
    log(state, 'The Thornmother falls. The Reliquary is yours.');
    return;
  }
  const gold = gainGold(state, state.rng.int(12, 22) + (isElite ? 25 : 0) + state.floor * 2);
  const reward = { gold, cards: rollCardRewards(state), relic: null, potion: null, picked: false };
  if (isElite) reward.relic = rollRelic(state);
  if (state.rng.chance(0.3) && state.player.potions.length < state.player.potionSlots) {
    reward.potion = state.rng.pick(Object.keys(POTIONS));
  }
  state.reward = reward;
  state.screen = 'reward';
  log(state, `Victory! +${gold} Gold. Choose a card.`);
}

export function takeRewardCard(state, idx) {
  if (!state.reward || state.reward.picked) return;
  if (idx >= 0 && state.reward.cards[idx]) {
    state.deck.push(state.reward.cards[idx]);
    log(state, `Added ${CARDS[state.reward.cards[idx].id].name} to the deck.`);
  }
  finishReward(state);
}

export function finishReward(state) {
  if (!state.reward) return;
  if (state.reward.relic) gainRelic(state, state.reward.relic);
  if (state.reward.potion && state.player.potions.length < state.player.potionSlots) {
    state.player.potions.push(state.reward.potion);
    log(state, `Potion gained: ${POTIONS[state.reward.potion].name}.`);
  }
  state.reward = null;
  state.screen = 'map';
}

function loseRun(state) {
  state.over = 'defeat';
  state.screen = 'defeat';
  log(state, 'The thorns close over you.');
}

export function score(state) {
  const s = state.stats;
  let total = state.floor * 100 + s.elites * 150 + s.kills * 25 + state.player.gold + state.player.hp * 5;
  if (state.over === 'victory') total += 1000;
  if (state.difficultyKey === 'thornbound') total = Math.round(total * 1.5);
  return total;
}

// ---------- node entry ----------

export function enterNode(state, node) {
  state.currentNode = node;
  node.visited = true;
  state.floor = node.row;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(state, node.type);
  } else if (node.type === 'rest') {
    state.screen = 'rest';
  } else if (node.type === 'shop') {
    openShop(state);
  } else if (node.type === 'treasure') {
    const relic = rollRelic(state);
    const gold = gainGold(state, state.rng.int(20, 40));
    state.reward = { gold, cards: [], relic, potion: null, picked: false, treasure: true };
    state.screen = 'reward';
    log(state, `Treasure! +${gold} Gold${relic ? ' and a relic' : ''}.`);
  } else if (node.type === 'event') {
    state.event = state.rng.pick(EVENTS);
    state.screen = 'event';
  }
}

export function restHeal(state) {
  const amount = Math.round(state.player.maxHp * 0.3);
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + amount);
  fx(state, 'heal', 'player', amount, `+${amount}`);
  log(state, `Rested. Healed ${amount} HP.`);
  state.screen = 'map';
}

export function restUpgrade(state, deckUid) {
  const card = state.deck.find((c) => c.uid === deckUid);
  if (card && !card.upgraded && CARDS[card.id].up) {
    card.upgraded = true;
    log(state, `Upgraded ${CARDS[card.id].name} to ${CARDS[card.id].name}+.`);
  }
  state.screen = 'map';
}

export function openShop(state) {
  const discount = hasRelic(state, 'merchantsCoin') ? 0.8 : 1;
  const price = (base) => Math.round(base * discount);
  state.shop = {
    cards: rollCardRewards(state, 4).map((c) => ({ card: c, price: price(CARDS[c.id].rarity === 'rare' ? 90 : CARDS[c.id].rarity === 'uncommon' ? 60 : 40), sold: false })),
    relic: (() => { const id = rollRelic(state); return id ? { id, price: price(110), sold: false } : null; })(),
    potions: [state.rng.pick(Object.keys(POTIONS)), state.rng.pick(Object.keys(POTIONS))].map((id) => ({ id, price: price(30), sold: false })),
    removalPrice: price(50),
  };
  state.screen = 'shop';
}

export function shopBuyCard(state, idx) {
  const item = state.shop.cards[idx];
  if (!item || item.sold || state.player.gold < item.price) return false;
  state.player.gold -= item.price;
  item.sold = true;
  state.deck.push(item.card);
  log(state, `Bought ${CARDS[item.card.id].name}.`);
  return true;
}

export function shopBuyRelic(state) {
  const item = state.shop.relic;
  if (!item || item.sold || state.player.gold < item.price) return false;
  state.player.gold -= item.price;
  item.sold = true;
  gainRelic(state, item.id);
  return true;
}

export function shopBuyPotion(state, idx) {
  const item = state.shop.potions[idx];
  if (!item || item.sold || state.player.gold < item.price) return false;
  if (state.player.potions.length >= state.player.potionSlots) return false;
  state.player.gold -= item.price;
  item.sold = true;
  state.player.potions.push(item.id);
  return true;
}

export function shopRemoveCard(state, deckUid) {
  if (state.player.gold < state.shop.removalPrice) return false;
  const idx = state.deck.findIndex((c) => c.uid === deckUid);
  if (idx < 0) return false;
  state.player.gold -= state.shop.removalPrice;
  const [removed] = state.deck.splice(idx, 1);
  state.shop.removalPrice = Math.round(state.shop.removalPrice * 1.4);
  log(state, `Removed ${CARDS[removed.id].name} from the deck.`);
  return true;
}

export function leaveShop(state) {
  state.shop = null;
  state.screen = 'map';
}

export function chooseEvent(state, action) {
  const p = state.player;
  let message = '';
  if (action === 'hpForRelic') {
    p.hp = Math.max(1, p.hp - 8);
    const relic = rollRelic(state);
    gainRelic(state, relic);
    message = relic ? `The roots drink deep. You gain ${RELICS[relic].name}.` : 'The roots drink, but give nothing new.';
  } else if (action === 'heal14') {
    p.hp = Math.min(p.maxHp, p.hp + 14); message = 'Sweet sap. +14 HP.';
  } else if (action === 'heal8') {
    p.hp = Math.min(p.maxHp, p.hp + 8); message = 'Honeyed kindness. +8 HP.';
  } else if (action === 'freeSprout') {
    const card = rollCardRewards(state, 1)[0];
    state.deck.push(card);
    message = `The sprout bows and presses ${CARDS[card.id].name} into your hand.`;
  } else if (action === 'stealPouch') {
    gainGold(state, 40);
    state.deck.push({ uid: uid(), id: 'splinter', upgraded: false });
    message = '+40 Gold. A Splinter works into your deck.';
  } else if (action === 'payUpgrade') {
    if (p.gold >= 35) {
      p.gold -= 35;
      const pool = state.deck.filter((c) => !c.upgraded && CARDS[c.id].up);
      if (pool.length) {
        const card = state.rng.pick(pool);
        card.upgraded = true;
        message = `The whispers sharpen ${CARDS[card.id].name} into ${CARDS[card.id].name}+.`;
      } else message = 'Nothing left to sharpen.';
    } else message = 'The whispers laugh at your empty purse.';
  } else if (action === 'drinkWell') {
    p.hp = Math.min(p.maxHp, p.hp + 10);
    p.nextFightBuffs.blight = 2;
    message = '+10 HP. Something dark will bloom next fight (2 Blight on you).';
  } else if (action === 'removeCard') {
    message = 'Choose a card to sacrifice.';
    state.eventPendingRemove = true;
    return message;
  } else if (action === 'bloodGold') {
    p.hp = Math.max(1, p.hp - 6);
    gainGold(state, 60);
    message = 'Blood for coin. -6 HP, +60 Gold.';
  } else if (action === 'beeTrade') {
    if (p.gold >= 30) {
      p.gold -= 30;
      if (p.potions.length < p.potionSlots) p.potions.push(state.rng.pick(Object.keys(POTIONS)));
      p.nextFightBuffs.might = 1;
      message = 'The court approves: a potion, and +1 Might next fight.';
    } else message = 'The bees hum disapproval at your empty purse.';
  } else {
    message = 'You move on.';
  }
  log(state, message);
  state.event = null;
  state.screen = 'map';
  return message;
}

export function eventRemoveCard(state, deckUid) {
  const idx = state.deck.findIndex((c) => c.uid === deckUid);
  if (idx >= 0) {
    const [removed] = state.deck.splice(idx, 1);
    log(state, `Sacrificed ${CARDS[removed.id].name}.`);
  }
  state.eventPendingRemove = false;
  state.event = null;
  state.screen = 'map';
}
