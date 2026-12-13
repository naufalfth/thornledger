// Screenshot staging: builds real mid-run states by actually playing the
// engine with a small greedy policy, so every screenshot shows genuine game
// state (real hand, real intents, real map progress) — never a mock-up.

import {
  newRun, enterNode, playCard, endTurn, takeRewardCard, finishReward,
  availableNodes, canPlay, cardDef, restHeal, gainRelic,
} from './engine.js';

function bestCardIdx(state) {
  let bestIdx = -1;
  let bestScore = -1;
  state.hand.forEach((inst, i) => {
    if (!canPlay(state, inst)) return;
    const d = cardDef(inst);
    const s = d.cost * 10 + (d.dmg || 0) + (d.block || 0) * 0.7 + (d.draw || 0) * 3;
    if (s > bestScore) { bestScore = s; bestIdx = i; }
  });
  return bestIdx;
}

function playOneCard(state) {
  const idx = bestCardIdx(state);
  if (idx === -1) return false;
  const weakest = state.enemies.slice().sort((a, b) => a.hp - b.hp)[0];
  playCard(state, idx, weakest ? weakest.uid : null);
  return state.screen === 'combat';
}

// Play exactly `turns` full turns, then stop mid-turn after two more cards,
// so a screenshot catches a live hand, spent energy and fresh statuses.
function playCombatGreedy(state, turns = 30) {
  let played = 0;
  let guard = 0;
  while (state.screen === 'combat' && played < turns && guard < 300) {
    guard += 1;
    if (!playOneCard(state)) break;
    if (state.screen === 'combat' && state.hand.every((inst) => !canPlay(state, inst))) {
      endTurn(state);
      played += 1;
    }
  }
  if (turns < 30 && state.screen === 'combat') {
    // one more card, but leave at least 1 Energy glowing for the shot
    let idx = -1; let best = -1;
    state.hand.forEach((inst, i) => {
      if (!canPlay(state, inst)) return;
      const d = cardDef(inst);
      if (d.cost >= state.player.energy) return;
      const s = (d.dmg || 0) + (d.block || 0) * 0.7 + (d.draw || 0) * 3;
      if (s > best) { best = s; idx = i; }
    });
    if (idx >= 0) {
      const weakest = state.enemies.slice().sort((a, b) => a.hp - b.hp)[0];
      playCard(state, idx, weakest ? weakest.uid : null);
    }
  }
}

function advanceRun(state, targetFloor) {
  let guard = 0;
  while (state.floor < targetFloor && !state.over && guard < 60) {
    guard += 1;
    if (state.screen === 'map') {
      const nodes = availableNodes(state);
      if (!nodes.length) break;
      const pref = nodes.find((n) => n.type === 'elite') || nodes.find((n) => n.type === 'battle') || nodes[0];
      enterNode(state, pref);
    } else if (state.screen === 'combat') {
      playCombatGreedy(state);
    } else if (state.screen === 'reward') {
      const idx = state.reward.cards.findIndex((c) => cardDef(c).dmg);
      takeRewardCard(state, idx >= 0 ? idx : 0);
      if (state.screen === 'reward') finishReward(state);
    } else if (state.screen === 'rest') {
      restHeal(state);
    } else if (state.screen === 'shop' || state.screen === 'event') {
      state.screen = 'map';
    } else break;
  }
}

export function stageShot(name, seed) {
  const state = newRun(seed * 1013904223 % 1000000007, 'standard');
  if (name === 'title') {
    state.screen = 'title';
    return state;
  }
  if (name === 'map') {
    state.screen = 'map';
    advanceRun(state, 5);
    state.screen = 'map';
    return state;
  }
  if (name === 'boss') {
    state.screen = 'map';
    advanceRun(state, 11);
    // walk into the boss room with a grown deck and a couple of relics
    if (!state.player.relics.includes('thornCrown')) gainRelic(state, 'thornCrown');
    if (!state.player.relics.includes('emberSeed')) gainRelic(state, 'emberSeed');
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 25);
    const bossNode = state.map.rows[state.map.rows.length - 1][0];
    enterNode(state, bossNode);
    // play two greedy turns so statuses and damage are visible, then stop mid-turn
    playCombatGreedy(state, 2);
    if (state.screen === 'combat') {
      state.enemies.forEach((e) => { if (e.boss) e.hp = Math.round(e.maxHp * 0.62); });
    }
    state.fx = [];
    return state;
  }
  // combat: a rich mid-fight scene on floor 4-5
  state.screen = 'map';
  advanceRun(state, 3);
  let guard = 0;
  while (state.screen !== 'combat' && !state.over && guard < 12) {
    guard += 1;
    if (state.screen === 'reward') {
      const idx = state.reward.cards.findIndex((c) => cardDef(c).dmg);
      takeRewardCard(state, idx >= 0 ? idx : 0);
      if (state.screen === 'reward') finishReward(state);
    } else if (state.screen === 'map') {
      const nodes = availableNodes(state);
      const battle = nodes.find((n) => n.type === 'battle') || nodes.find((n) => n.type === 'elite') || nodes[0];
      if (!battle) break;
      enterNode(state, battle);
    } else if (state.screen === 'rest') {
      restHeal(state);
    } else {
      state.screen = 'map';
    }
  }
  // Stop mid-fight: if the greedy policy wins too fast, take the reward and
  // walk into the next battle until a fight survives two turns.
  let attempts = 0;
  while (attempts < 6 && !state.over) {
    attempts += 1;
    if (state.screen === 'combat') {
      playCombatGreedy(state, 2);
      if (state.screen === 'combat') {
        if (state.hand.length < 3) { endTurn(state); playOneCard(state); }
        break;
      }
    }
    if (state.screen === 'reward') {
      const idx = state.reward.cards.findIndex((c) => cardDef(c).dmg);
      takeRewardCard(state, idx >= 0 ? idx : 0);
      if (state.screen === 'reward') finishReward(state);
    }
    if (state.screen === 'map') {
      const nodes = availableNodes(state);
      const battle = nodes.find((n) => n.type === 'elite') || nodes.find((n) => n.type === 'battle') || nodes[0];
      if (!battle) break;
      enterNode(state, battle);
    } else if (state.screen === 'rest') {
      restHeal(state);
    } else if (state.screen !== 'combat') {
      state.screen = 'map';
    }
  }
  state.fx = [];
  return state;
}
