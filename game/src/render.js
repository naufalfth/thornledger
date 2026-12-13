// Thornledger renderer: builds the DOM for every screen from engine state.
// Cards are real DOM elements (crisp text, hover lift, fan layout); creatures
// and icons are inline SVG from art.js. Transient UI state (targeting,
// overlays) lives here; game truth lives in engine.js.

import { CARDS, RELICS, POTIONS, STATUS_INFO, DIFFICULTIES } from './data.js';
import { cardDef, cardText, enemyIntent, availableNodes, score } from './engine.js';
import { icon, cardArt, creatureArt, witchArt } from './art.js';
import { sfx } from './audio.js';

const ui = {
  targeting: null, // hand index awaiting an enemy click
  overlay: null, // {kind:'deck'|'upgrade'|'remove'|'eventRemove', ...}
  difficulty: 'standard',
  toast: '',
};

const RARITY_COLOR = { starter: '#9db38a', common: '#c8d6c0', uncommon: '#6fc3df', rare: '#ffd94d', curse: '#8a8a8a' };
const NODE_ICON = { battle: 'battle', elite: 'skull', boss: 'boss', rest: 'rest', shop: 'shop', treasure: 'chest', event: 'event' };
const NODE_LABEL = { battle: 'Battle', elite: 'Elite', boss: 'The Thornmother', rest: 'Rest Site', shop: 'Shop', treasure: 'Treasure', event: 'Event' };

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function statusChips(statuses) {
  const chips = [];
  for (const [key, value] of Object.entries(statuses)) {
    if (!value) continue;
    const info = STATUS_INFO[key];
    chips.push(`<span class="chip ${info.good ? 'good' : 'bad'}" title="${esc(info.name)}: ${esc(info.blurb)}">${icon(info.icon, 13)} ${value}</span>`);
  }
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

function hpBar(hp, maxHp, block) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><div class="hpfill" style="width:${pct}%"></div>
    <span class="hptext">${Math.max(0, hp)} / ${maxHp}${block ? ` <span class="blocktag">${icon('shield', 12)} ${block}</span>` : ''}</span></div>`;
}

export function cardHtml(inst, opts = {}) {
  const d = cardDef(inst);
  const playable = opts.playable !== false;
  const cost = d.type === 'curse' ? '–' : d.cost;
  return `<div class="card ${opts.small ? 'small' : ''} ${playable ? '' : 'unplayable'} ${opts.selected ? 'selected' : ''}"
      style="--rarity:${RARITY_COLOR[d.rarity]}" ${opts.handIdx !== undefined ? `data-hand="${opts.handIdx}"` : ''} ${opts.deckUid ? `data-deckuid="${opts.deckUid}"` : ''}
      role="button" aria-label="${esc(d.name)}">
    <div class="card-cost">${cost}</div>
    <div class="card-name">${esc(d.name)}${inst.upgraded ? '<span class="plus">+</span>' : ''}</div>
    <div class="card-art">${cardArt(d.glyph, d.hue)}</div>
    <div class="card-type">${d.type}${d.exhaust ? ' · Exhaust' : ''}</div>
    <div class="card-text">${esc(cardText(inst))}</div>
    ${opts.price !== undefined ? `<div class="card-price">${icon('coin', 14)} ${opts.price}</div>` : ''}
    ${opts.keyHint ? `<div class="keyhint">${opts.keyHint}</div>` : ''}
  </div>`;
}

function topBar(state, actions) {
  const p = state.player;
  const potions = p.potions.map((id, i) => `<button class="potion" data-potion="${i}" title="${esc(POTIONS[id].name)}: ${esc(POTIONS[id].blurb)}">${icon(POTIONS[id].icon, 18)}<span>${esc(POTIONS[id].name.split(' ')[0])}</span></button>`).join('');
  const emptySlots = Math.max(0, p.potionSlots - p.potions.length);
  const relics = p.relics.map((id) => `<span class="relic" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].blurb)}">${icon(RELICS[id].icon, 17)}</span>`).join('');
  return `<header class="topbar">
    <div class="tb-group">
      <span class="tb-hp">${icon('heart', 16)} ${Math.max(0, p.hp)}/${p.maxHp}</span>
      <span class="tb-gold">${icon('coin', 16)} ${p.gold}</span>
      <span class="tb-floor">Floor ${state.floor + 1} · ${esc(state.difficulty.name)}</span>
    </div>
    <div class="tb-group relics">${relics || '<span class="tb-dim">No relics yet</span>'}</div>
    <div class="tb-group">
      <div class="potions">${potions}${'<span class="potion empty">·</span>'.repeat(emptySlots)}</div>
      <button class="tb-btn" data-action="viewDeck">${icon('eye', 15)} Deck (${state.deck.length})</button>
      <button class="tb-btn" data-action="mute">${sfx.isMuted() ? 'Unmute' : 'Mute'} (M)</button>
      <button class="tb-btn" data-action="quit">Abandon Run</button>
    </div>
  </header>`;
}

function intentHtml(state, enemy) {
  const move = enemyIntent(state, enemy);
  let inner = '';
  let cls = 'intent';
  if (move.kind === 'attack') {
    inner = `${icon('sword', 16)} <b>${move.dmg}</b>${move.hits > 1 ? ` ×${move.hits}` : ''}`;
    cls += ' attack';
  } else if (move.kind === 'block') inner = `${icon('shield', 16)} <b>${move.amount}</b>`;
  else if (move.kind === 'buff') inner = `${icon('arrowUp', 16)} ${esc(STATUS_INFO[move.status].name)}`;
  else if (move.kind === 'debuff') { inner = `${icon('curse', 16)} ${esc(STATUS_INFO[move.status].name)} ${move.amount}`; cls += ' debuff'; }
  else if (move.kind === 'summon') inner = `${icon('summon', 16)} Summon`;
  else inner = `${icon('heart', 16)} Heal`;
  return `<div class="${cls}" title="Intent: what this enemy will do next">${inner}</div>`;
}

function combatHtml(state) {
  const p = state.player;
  const targeting = ui.targeting !== null;
  const enemies = state.enemies.map((e) => `
    <div class="enemy ${targeting ? 'targetable' : ''} ${e.boss ? 'boss' : ''}" data-enemy="${e.uid}">
      ${intentHtml(state, e)}
      <div class="creature">${creatureArt(e.art, e.boss ? 190 : 150)}</div>
      <div class="enemy-name">${esc(e.name)}${e.elite ? ' <span class="elite-tag">ELITE</span>' : ''}${e.boss ? ' <span class="elite-tag boss-tag">BOSS</span>' : ''}</div>
      ${hpBar(e.hp, e.maxHp, e.block)}
      ${statusChips(e.statuses)}
      <div class="floaters" data-floaters="${e.uid}"></div>
    </div>`).join('');

  const hand = state.hand.map((inst, i) => {
    const d = cardDef(inst);
    const playable = d.type !== 'curse' && p.energy >= d.cost;
    const angle = (i - (state.hand.length - 1) / 2) * 4;
    return `<div class="hand-slot" style="--angle:${angle}deg;--lift:${Math.abs(i - (state.hand.length - 1) / 2) * 6}px">
      ${cardHtml(inst, { handIdx: i, playable, selected: ui.targeting === i, keyHint: i + 1 })}
    </div>`;
  }).join('');

  const orbs = Array.from({ length: Math.max(p.maxEnergy, p.energy) }, (_, i) =>
    `<span class="orb ${i < p.energy ? 'full' : ''}">${icon('bolt', 15)}</span>`).join('');

  const logLines = state.log.slice(-4).map((l) => `<div>${esc(l)}</div>`).join('');

  return `<div class="screen combat">
    <div class="battlefield">
      <div class="player-side">
        <div class="creature player-creature">${witchArt(160)}</div>
        <div class="enemy-name">You, the Hedge-Witch</div>
        ${hpBar(p.hp, p.maxHp, p.block)}
        ${statusChips(p.statuses)}
        <div class="floaters" data-floaters="player"></div>
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="combat-bottom">
      <div class="pile draw-pile" title="Draw pile">${icon('seeds', 22)}<b>${state.drawPile.length}</b><span>Draw</span></div>
      <div class="energy-box">
        <div class="energy-label">ENERGY ${p.energy}/${p.maxEnergy}</div>
        <div class="orbs">${orbs}</div>
        <div class="turn-label">Turn ${state.turn}</div>
      </div>
      <div class="hand">${hand || '<div class="hand-empty">No cards in hand</div>'}</div>
      <div class="combat-actions">
        <button class="end-turn" data-action="endTurn">End Turn <span class="keyhint-inline">E</span></button>
        <div class="pile discard-pile" title="Discard pile">${icon('roots', 22)}<b>${state.discardPile.length}</b><span>Discard</span></div>
      </div>
    </div>
    ${targeting ? '<div class="target-banner">Choose a target — click an enemy (Esc to cancel)</div>' : ''}
    <div class="logbox">${logLines}</div>
  </div>`;
}

function mapHtml(state) {
  const rows = state.map.rows;
  const avail = new Set(availableNodes(state).map((n) => n.id));
  const W = 920; const H = 560;
  const pos = (n) => {
    const rowNodes = rows[n.row];
    const x = rowNodes.length === 1 ? W / 2 : 90 + (n.col / (rowNodes.length - 1)) * (W - 180);
    const y = H - 40 - n.row * ((H - 90) / (rows.length - 1));
    return { x, y };
  };
  let lines = '';
  for (const row of rows) for (const n of row) {
    for (const nextId of n.next) {
      const a = pos(n); const b = pos(state.map.byId[nextId]);
      const walked = n.visited && state.map.byId[nextId].visited;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-line ${walked ? 'walked' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const row of rows) for (const n of row) {
    const { x, y } = pos(n);
    const isAvail = avail.has(n.id);
    const isCurrent = state.currentNode && state.currentNode.id === n.id;
    nodes += `<g class="map-node ${n.type} ${isAvail ? 'avail' : ''} ${n.visited ? 'visited' : ''} ${isCurrent ? 'current' : ''}"
      ${isAvail ? `data-node="${n.id}"` : ''} transform="translate(${x},${y})">
      <circle r="21"/><g transform="translate(-11,-11)">${icon(NODE_ICON[n.type], 22)}</g>
      <title>${NODE_LABEL[n.type]}${isAvail ? ' — click to enter' : ''}</title></g>`;
  }
  return `<div class="screen map-screen">
    <h2 class="screen-title">The Thorn Tower — choose your path</h2>
    <p class="screen-sub">Climb to the Thornmother at the top. Glowing rooms are within reach.</p>
    <svg class="map-svg" viewBox="0 0 ${W} ${H}">${lines}${nodes}</svg>
    <div class="map-legend">
      ${Object.entries(NODE_LABEL).map(([k, v]) => `<span>${icon(NODE_ICON[k], 14)} ${v}</span>`).join('')}
    </div>
  </div>`;
}

function rewardHtml(state) {
  const r = state.reward;
  const cards = r.cards.map((c, i) => `<div class="reward-card" data-reward="${i}">${cardHtml(c)}</div>`).join('');
  return `<div class="screen center-screen">
    <h2 class="screen-title">${r.treasure ? 'Treasure Found!' : 'Victory!'}</h2>
    <p class="screen-sub">+${r.gold} Gold${r.relic ? ` · Relic: <b>${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].blurb)}` : ''}${r.potion ? ` · Potion: <b>${esc(POTIONS[r.potion].name)}</b>` : ''}</p>
    ${r.cards.length ? `<p class="screen-sub">Add one card to your deck:</p><div class="reward-row">${cards}</div>
    <button class="big-btn ghost" data-action="skipReward">Skip card</button>` : '<button class="big-btn" data-action="skipReward">Continue</button>'}
  </div>`;
}

function shopHtml(state) {
  const shop = state.shop;
  const cards = shop.cards.map((item, i) => item.sold
    ? '<div class="shop-slot sold">Sold</div>'
    : `<div class="shop-slot" data-shopcard="${i}">${cardHtml(item.card, { price: item.price, playable: state.player.gold >= item.price })}</div>`).join('');
  const relic = shop.relic ? (shop.relic.sold ? '<div class="shop-slot sold">Sold</div>' : `
    <button class="shop-item" data-action="buyRelic" ${state.player.gold < shop.relic.price ? 'disabled' : ''}>
      ${icon(RELICS[shop.relic.id].icon, 26)}<b>${esc(RELICS[shop.relic.id].name)}</b><span>${esc(RELICS[shop.relic.id].blurb)}</span><span class="price">${icon('coin', 14)} ${shop.relic.price}</span></button>`) : '';
  const potions = shop.potions.map((item, i) => item.sold ? '<div class="shop-slot sold">Sold</div>' : `
    <button class="shop-item" data-shoppotion="${i}" ${state.player.gold < item.price ? 'disabled' : ''}>
      ${icon(POTIONS[item.id].icon, 24)}<b>${esc(POTIONS[item.id].name)}</b><span>${esc(POTIONS[item.id].blurb)}</span><span class="price">${icon('coin', 14)} ${item.price}</span></button>`).join('');
  return `<div class="screen center-screen">
    <h2 class="screen-title">${icon('shop', 26)} The Wandering Shop</h2>
    <p class="screen-sub">You carry ${icon('coin', 14)} ${state.player.gold} Gold.</p>
    <div class="reward-row">${cards}</div>
    <div class="shop-row">${relic}${potions}
      <button class="shop-item" data-action="openRemove" ${state.player.gold < shop.removalPrice ? 'disabled' : ''}>
        ${icon('shears', 24)}<b>Card Removal</b><span>Remove one card from your deck.</span><span class="price">${icon('coin', 14)} ${shop.removalPrice}</span></button>
    </div>
    <button class="big-btn" data-action="leaveShop">Leave Shop</button>
  </div>`;
}

function restHtml(state) {
  const heal = Math.round(state.player.maxHp * 0.3);
  return `<div class="screen center-screen">
    <h2 class="screen-title">${icon('rest', 26)} Rest Site</h2>
    <p class="screen-sub">A hollow in the thorns, warm with sap-light. HP ${state.player.hp}/${state.player.maxHp}.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="restHeal">${icon('heart', 30)}<b>Rest</b><span>Heal ${heal} HP</span></button>
      <button class="choice-card" data-action="openUpgrade">${icon('arrowUp', 30)}<b>Sharpen</b><span>Upgrade a card</span></button>
    </div>
  </div>`;
}

function eventHtml(state) {
  const ev = state.event;
  if (!ev) return '';
  return `<div class="screen center-screen">
    <h2 class="screen-title">${icon('event', 26)} ${esc(ev.title)}</h2>
    <p class="event-body">${esc(ev.body)}</p>
    <div class="choice-col">
      ${ev.choices.map((c, i) => `<button class="choice-btn" data-event="${i}">${esc(c.label)}</button>`).join('')}
    </div>
    ${ui.toast ? `<p class="toast">${esc(ui.toast)}</p>` : ''}
  </div>`;
}

function endHtml(state, victory) {
  const s = state.stats;
  const mins = Math.max(0, Math.round((Date.now() - s.startedAt) / 60000));
  const best = Number(localStorage.getItem('thornledger-best') || 0);
  return `<div class="screen center-screen end-screen">
    <h2 class="screen-title huge">${victory ? 'The Reliquary Is Yours!' : 'The Thorns Close Over You'}</h2>
    <p class="screen-sub">${victory ? 'The Thornmother withers. Dawn breaks over the tower.' : `You fell on floor ${state.floor + 1}, ${s.kills} foes withered behind you.`}</p>
    <div class="stats-grid">
      <div><b>${score(state)}</b><span>Score</span></div>
      <div><b>${best}</b><span>Best Score</span></div>
      <div><b>${state.floor + 1}</b><span>Floor Reached</span></div>
      <div><b>${s.kills}</b><span>Enemies Felled</span></div>
      <div><b>${s.elites}</b><span>Elites Beaten</span></div>
      <div><b>${s.cardsPlayed}</b><span>Cards Played</span></div>
      <div><b>${state.deck.length}</b><span>Deck Size</span></div>
      <div><b>${mins} min</b><span>Run Time</span></div>
    </div>
    <div class="choice-row">
      <button class="big-btn" data-action="newRunSame">New Run</button>
      <button class="big-btn ghost" data-action="toTitle">Title Screen</button>
    </div>
  </div>`;
}

function titleHtml(state) {
  const best = Number(localStorage.getItem('thornledger-best') || 0);
  const diffs = Object.entries(DIFFICULTIES).map(([key, d]) => `
    <button class="diff-btn ${ui.difficulty === key ? 'active' : ''}" data-diff="${key}"><b>${d.name}</b><span>${esc(d.blurb)}</span></button>`).join('');
  return `<div class="screen title-screen">
    <div class="title-art">${witchArt(170)}<div class="title-enemies">${creatureArt('thornmother', 150)}</div></div>
    <h1 class="game-title">THORNLEDGER</h1>
    <p class="tagline">A hedge-witch. A tower of thorns. A deck of seeds and storms.</p>
    <p class="title-blurb">Climb 13 floors of branching rooms, build your deck card by card, read every enemy's intent, and cut down the Thornmother to reclaim the Verdant Reliquary. Every run is a fresh climb — death is permanent, the ledger remembers.</p>
    ${best ? `<p class="best-score">Best score: ${best}</p>` : ''}
    <div class="diff-row">${diffs}</div>
    <button class="big-btn start-btn" data-action="startRun">Begin the Climb</button>
    <div class="howto">
      <div>${icon('bolt', 16)} <b>Energy:</b> 3 per turn. Cards cost 0–3. Unspent energy is lost.</div>
      <div>${icon('sword', 16)} <b>Intents:</b> the bubble over each enemy shows exactly what it will do. Plan around it.</div>
      <div>${icon('seeds', 16)} <b>Deckbuilding:</b> win cards, relics and gold; rest to heal or upgrade; thin your deck at shops.</div>
      <div>${icon('eye', 16)} <b>Controls:</b> click a card, then click a target. Keys 1–9 play cards, E ends turn, M mutes.</div>
    </div>
  </div>`;
}

function overlayHtml(state) {
  if (!ui.overlay) return '';
  const kind = ui.overlay.kind;
  let title = 'Your Deck';
  let cards = state.deck;
  let hint = 'Every card in your deck, upgraded ones marked +. Click outside to close.';
  if (kind === 'upgrade') { title = 'Choose a card to upgrade'; cards = state.deck.filter((c) => !c.upgraded && CARDS[c.id].up); hint = 'Upgraded cards hit harder, block more, or cost less — forever.'; }
  if (kind === 'remove') { title = 'Choose a card to remove'; hint = `Removal costs ${state.shop ? state.shop.removalPrice : 0} Gold.`; }
  if (kind === 'eventRemove') { title = 'Choose a card to sacrifice'; hint = 'The altar takes it, and the thorns loosen their grip.'; }
  const grid = cards.slice().sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name))
    .map((c) => `<div class="overlay-card" data-deckpick="${c.uid}">${cardHtml(c, { small: true })}</div>`).join('');
  return `<div class="overlay" data-action="closeOverlay">
    <div class="overlay-panel" >
      <h3>${title} <span class="overlay-count">(${cards.length})</span></h3>
      <p class="screen-sub">${hint}</p>
      <div class="overlay-grid">${grid || '<p>No eligible cards.</p>'}</div>
      <button class="big-btn ghost" data-action="closeOverlay">Close</button>
    </div>
  </div>`;
}

function spawnFloaters(state) {
  for (const f of state.fx) {
    const host = document.querySelector(`[data-floaters="${f.target}"]`);
    if (!host) continue;
    const el = document.createElement('div');
    el.className = `floater ${f.kind}`;
    el.textContent = f.label;
    el.style.left = `${30 + Math.random() * 40}%`;
    host.appendChild(el);
    setTimeout(() => el.remove(), 1400);
    const creature = host.closest('.enemy, .player-side')?.querySelector('.creature');
    if (creature && (f.kind === 'damage' || f.kind === 'blight' || f.kind === 'thorns')) {
      creature.classList.remove('shake');
      void creature.offsetWidth;
      creature.classList.add('shake');
    }
  }
  state.fx = [];
}

export function render(state, actions) {
  const root = document.getElementById('app');
  let body = '';
  if (state.screen === 'title') body = titleHtml(state);
  else {
    body = topBar(state, actions);
    if (state.screen === 'combat') body += combatHtml(state);
    else if (state.screen === 'map') body += mapHtml(state);
    else if (state.screen === 'reward') body += rewardHtml(state);
    else if (state.screen === 'shop') body += shopHtml(state);
    else if (state.screen === 'rest') body += restHtml(state);
    else if (state.screen === 'event') body += eventHtml(state);
    else if (state.screen === 'victory') body += endHtml(state, true);
    else if (state.screen === 'defeat') body += endHtml(state, false);
  }
  root.innerHTML = body + overlayHtml(state);
  bind(state, actions);
  spawnFloaters(state);
}

function bind(state, actions) {
  const root = document.getElementById('app');
  root.querySelectorAll('[data-diff]').forEach((el) => el.addEventListener('click', () => { ui.difficulty = el.dataset.diff; sfx.click(); render(state, actions); }));
  root.querySelectorAll('[data-node]').forEach((el) => el.addEventListener('click', () => { sfx.click(); actions.enterNode(el.dataset.node); }));
  root.querySelectorAll('[data-hand]').forEach((el) => el.addEventListener('click', () => actions.clickCard(Number(el.dataset.hand))));
  root.querySelectorAll('[data-enemy]').forEach((el) => el.addEventListener('click', () => actions.clickEnemy(Number(el.dataset.enemy))));
  root.querySelectorAll('[data-potion]').forEach((el) => el.addEventListener('click', () => actions.clickPotion(Number(el.dataset.potion))));
  root.querySelectorAll('[data-reward]').forEach((el) => el.addEventListener('click', () => actions.takeReward(Number(el.dataset.reward))));
  root.querySelectorAll('[data-shopcard]').forEach((el) => el.addEventListener('click', () => actions.buyCard(Number(el.dataset.shopcard))));
  root.querySelectorAll('[data-shoppotion]').forEach((el) => el.addEventListener('click', () => actions.buyPotion(Number(el.dataset.shoppotion))));
  root.querySelectorAll('[data-event]').forEach((el) => el.addEventListener('click', () => actions.eventChoice(Number(el.dataset.event))));
  root.querySelectorAll('[data-deckpick]').forEach((el) => el.addEventListener('click', (ev) => { ev.stopPropagation(); actions.deckPick(Number(el.dataset.deckpick)); }));
  root.querySelectorAll('[data-action]').forEach((el) => el.addEventListener('click', (ev) => {
    const action = el.dataset.action;
    if (action === 'closeOverlay' && ev.target !== el && !el.classList.contains('big-btn')) return;
    actions.ui(action);
  }));
}

export const uiState = ui;
