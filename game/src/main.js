// Thornledger entrypoint: owns the run state, wires UI actions to the
// engine, handles keyboard play, and stages screenshot scenes when the URL
// asks for one (?shot=title|combat|map|boss).

import {
  newRun, enterNode, playCard, endTurn, usePotion, takeRewardCard, finishReward,
  restHeal, restUpgrade, shopBuyCard, shopBuyRelic, shopBuyPotion, shopRemoveCard,
  leaveShop, chooseEvent, eventRemoveCard, canPlay, cardDef, score,
} from './engine.js';
import { render, uiState } from './render.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

let state = newRun(Date.now() % 100000000, 'standard');
let potionTargeting = null;

function refresh() {
  render(state, actions);
  if (state.over) {
    const best = Number(localStorage.getItem('thornledger-best') || 0);
    if (score(state) > best) localStorage.setItem('thornledger-best', String(score(state)));
  }
}

function soundForFx() {
  for (const f of state.fx) {
    if (f.kind === 'damage') sfx.hit();
    else if (f.kind === 'block' || f.kind === 'blockGain') sfx.block();
    else if (f.kind === 'heal') sfx.heal();
    else if (f.kind === 'death') sfx.death();
    else if (f.kind === 'card') sfx.card();
    else if (f.kind === 'relic') sfx.coin();
  }
  if (state.over === 'victory') sfx.victory();
  if (state.over === 'defeat') sfx.defeat();
}

function startRun(difficulty) {
  state = newRun((Date.now() * 7919) % 1000000007, difficulty || uiState.difficulty);
  state.screen = 'map';
  uiState.targeting = null;
  uiState.overlay = null;
  uiState.toast = '';
  sfx.click();
  refresh();
}

const actions = {
  enterNode(nodeId) {
    const node = state.map.byId[nodeId];
    if (!node) return;
    enterNode(state, node);
    uiState.toast = '';
    soundForFx();
    refresh();
  },
  clickCard(handIdx) {
    const inst = state.hand[handIdx];
    if (!inst || !canPlay(state, inst)) { sfx.click(); return; }
    const def = cardDef(inst);
    if (def.target === 'enemy') {
      if (state.enemies.length === 1) {
        playCard(state, handIdx, state.enemies[0].uid);
        uiState.targeting = null;
      } else {
        uiState.targeting = uiState.targeting === handIdx ? null : handIdx;
      }
    } else {
      playCard(state, handIdx, null);
      uiState.targeting = null;
    }
    soundForFx();
    refresh();
  },
  clickEnemy(enemyUid) {
    if (potionTargeting !== null) {
      usePotion(state, potionTargeting, enemyUid);
      potionTargeting = null;
    } else if (uiState.targeting !== null) {
      playCard(state, uiState.targeting, enemyUid);
      uiState.targeting = null;
    }
    soundForFx();
    refresh();
  },
  clickPotion(idx) {
    const id = state.player.potions[idx];
    if (!id) return;
    if (id === 'fireSap' && state.enemies.length > 1) {
      potionTargeting = idx;
      uiState.toast = 'Choose a target for Fire Sap.';
    } else {
      usePotion(state, idx, state.enemies[0]?.uid ?? null);
    }
    soundForFx();
    refresh();
  },
  takeReward(idx) {
    takeRewardCard(state, idx);
    sfx.coin();
    refresh();
  },
  buyCard(idx) { if (shopBuyCard(state, idx)) sfx.coin(); refresh(); },
  buyPotion(idx) { if (shopBuyPotion(state, idx)) sfx.coin(); refresh(); },
  eventChoice(idx) {
    const choice = state.event?.choices[idx];
    if (!choice) return;
    const message = chooseEvent(state, choice.action);
    uiState.toast = message;
    if (state.eventPendingRemove) uiState.overlay = { kind: 'eventRemove' };
    soundForFx();
    refresh();
  },
  deckPick(deckUid) {
    if (!uiState.overlay) return;
    if (uiState.overlay.kind === 'upgrade') restUpgrade(state, deckUid);
    else if (uiState.overlay.kind === 'remove') shopRemoveCard(state, deckUid);
    else if (uiState.overlay.kind === 'eventRemove') eventRemoveCard(state, deckUid);
    uiState.overlay = null;
    sfx.buff();
    refresh();
  },
  ui(action) {
    if (action === 'startRun') startRun(uiState.difficulty);
    else if (action === 'newRunSame') startRun(state.difficultyKey);
    else if (action === 'toTitle' || action === 'quit') { state = newRun(Date.now() % 100000000, 'standard'); uiState.overlay = null; uiState.targeting = null; refresh(); }
    else if (action === 'endTurn') { uiState.targeting = null; endTurn(state); soundForFx(); refresh(); }
    else if (action === 'skipReward') { finishReward(state); refresh(); }
    else if (action === 'restHeal') { restHeal(state); sfx.heal(); refresh(); }
    else if (action === 'openUpgrade') { uiState.overlay = { kind: 'upgrade' }; refresh(); }
    else if (action === 'openRemove') { uiState.overlay = { kind: 'remove' }; refresh(); }
    else if (action === 'buyRelic') { if (shopBuyRelic(state)) sfx.coin(); refresh(); }
    else if (action === 'leaveShop') { leaveShop(state); refresh(); }
    else if (action === 'viewDeck') { uiState.overlay = { kind: 'deck' }; refresh(); }
    else if (action === 'closeOverlay') { uiState.overlay = null; refresh(); }
    else if (action === 'mute') { sfx.toggleMute(); refresh(); }
  },
};

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'm' || ev.key === 'M') { sfx.toggleMute(); refresh(); return; }
  if (ev.key === 'Escape') { uiState.targeting = null; uiState.overlay = null; potionTargeting = null; refresh(); return; }
  if (state.screen !== 'combat') return;
  if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
    ev.preventDefault();
    uiState.targeting = null;
    endTurn(state);
    soundForFx();
    refresh();
    return;
  }
  const n = Number(ev.key);
  if (n >= 1 && n <= 9 && state.hand[n - 1]) actions.clickCard(n - 1);
});

// Screenshot staging: ?shot=title|combat|map|boss&seed=7
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  state = stageShot(shot, Number(params.get('seed') || 7));
}
refresh();
