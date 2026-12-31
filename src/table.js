/** The screen of a level: its board, streak and hand. */
import { assetUrl } from './assets.js';
import { cardName, makeDeck } from './deck.js';
import { flowerCoins, payout, restockCost, streakCoins, undoCost, wildCost } from './economy.js';
import {
  bonusSize, canPlay, canPlayWild, canRestock, canUndo, draw, faceOf, isItem, isLost, isOpen, isStuck, isWon, MIRROR, nextReward,
  play, playWild, reflect, restock, undo, WILD,
} from './game.js';
import { sizeOf } from './levels.js';
import { $, fadeOut, flip, flyFrom, send, shake, showCost } from './page.js';
import { playEffect } from './sound.js';

/** What each streak reward looks like, how it is described, and where it goes. */
const REWARDS = {
  coins: {
    text: () => `+${streakCoins(game.multiplier)}`,
    name: () => `${streakCoins(game.multiplier)} coins`,
    target: 'coins',
  },
  card: { text: () => '+1', name: () => 'an extra card', target: 'stock' },
  wild: { text: () => '', name: () => 'a wild card', target: 'wild' },
};

/** How long mirrors take to catch up with the current card, in ms. */
const MIRROR_MS = 2500;

/**
 * The game shown. Only unset while the table is closed, when nothing but `openTable` uses it.
 * @type {import('./game.js').Game}
 */
let game;
/** Called after every move. */
let onChange;
/** The board's buttons, by position. */
let cards = [];
/** How many changes were made to games on this page. */
let moves = 0;
/** The timer for the mirrors to catch up. */
let reflection;

/** Shows a card, its back (`back`), or nothing (undefined). */
function paint(element, face) {
  const bonus = bonusSize(face);
  element.classList.toggle('wild', face === WILD);
  element.classList.toggle('bonus', bonus > 0);
  for (const item of ['key', 'jar']) element.classList.toggle(item, face === item);
  element.dataset.bonus = bonus ? `+${bonus}` : '';
  element.style.backgroundImage = face && face !== WILD && !isItem(face) ? `url("${assetUrl(`cards/${face}.svg`)}")` : '';
}

const currentName = () => (game.current === WILD ? 'wild card' : cardName(game.current));

function rewardContent(reward) {
  const icon = document.createElement('span');
  icon.className = `icon ${reward}-icon`;
  return [icon, REWARDS[reward].text()];
}

/** Sends a reward from a place to where it goes. */
function sendReward(reward, from, [icon, text] = rewardContent(reward)) {
  const element = document.createElement('span');
  element.style.fontWeight = '600';
  element.append(icon, text);
  send(element, from, $(REWARDS[reward].target));
}

/** Where a collected item goes. */
function targetOf(item) {
  if (bonusSize(item)) return $('stock');
  const waiting = item === 'key' ? cards.find((_, i) => game.level.cards[i].locked && game.board[i] !== null) : $('thicket');
  return waiting ?? $('board');
}

function sendItem(face, from) {
  const element = document.createElement('span');
  element.className = 'card';
  element.style.setProperty('--card', `${from.width}px`);
  paint(element, face);
  send(element, from, targetOf(face));
}

function statusText() {
  if (isWon(game)) return 'Level cleared!';
  if (!isStuck(game)) return '';
  return game.wilds > 0 ? 'Play your wild card.' : 'Out of cards.';
}

const countLeft = (item) => game.board.filter((card) => card === item).length;

/** Whether a position has a flower, in time or not. Practice has none. */
const hasFlower = (index) => Boolean(game.level.cards[index].flower) && game.multiplier > 0;

const countMoves = (count) => `${count} ${count === 1 ? 'move' : 'moves'}`;

function describeFlower(index) {
  if (!hasFlower(index)) return '';
  const left = game.flowers[index];
  return left > 0 ? `, flower wilts in ${countMoves(left)}` : ', wilted flower';
}

function describe(index, open, locked) {
  const card = game.board[index];
  const { runner } = game.level.cards[index];
  if (isItem(card) && !bonusSize(card)) return card === 'key' ? 'covered key' : 'covered firefly jar';
  if (locked) return 'locked card';
  if (game.magpie?.at === index) return `${cardName(faceOf(game, index))}, under the magpie`;
  const direction = runner ? `, goes ${runner > 0 ? 'up' : 'down'}` : '';
  const name = card === MIRROR ? `${open ? cardName(faceOf(game, index)) : 'face-down'}, mirror card` : open ? cardName(card) : 'face-down card';
  return name + direction + describeFlower(index);
}

function renderBoard() {
  cards.forEach((button, index) => {
    const card = game.board[index];
    const open = isOpen(game, index);
    const locked = Boolean(game.level.cards[index].locked) && countLeft('key') > 0;
    const before = button.dataset.shown;
    const shown = open || card === 'key' || card === 'jar' ? faceOf(game, index) : 'back';
    button.hidden = card === null;
    button.disabled = !open;
    if (card === null) return;
    paint(button, shown);
    button.dataset.shown = shown;
    button.classList.toggle('locked', locked);
    button.classList.toggle('mirror', card === MIRROR);
    if (hasFlower(index)) {
      button.dataset.flower = game.flowers[index] || '';
      button.classList.toggle('wilted', game.flowers[index] === 0);
    }
    button.setAttribute('aria-label', describe(index, open, locked));
    if (open && shown !== before) flip(button);
  });
}

/** Shows the thicket over its cards until every jar is collected. */
function renderThicket() {
  const jars = countLeft('jar');
  let thicket = $('thicket');
  if (jars === 0) {
    if (thicket) fadeOut(thicket);
    return;
  }
  if (!thicket) {
    const covered = game.level.cards.filter((card) => card.thicket);
    const [x, y] = ['x', 'y'].map((axis) => Math.min(...covered.map((card) => card[axis])));
    const { width, height } = sizeOf(covered);
    thicket = document.createElement('div');
    thicket.id = 'thicket';
    thicket.className = 'thicket';
    thicket.setAttribute('role', 'img');
    for (const [name, value] of Object.entries({ x, y, width: width - x, height: height - y })) thicket.style.setProperty(`--${name}`, value);
    const count = document.createElement('span');
    count.className = 'badge';
    thicket.append(count);
    $('board').append(thicket);
  }
  thicket.firstElementChild.textContent = jars;
  thicket.setAttribute('aria-label', `Thicket over some cards. Firefly jars to collect: ${jars}`);
}

/** Shows the magpie on its card, coming from where it was. */
function renderMagpie() {
  let magpie = $('magpie');
  if (!game.magpie) {
    if (magpie) fadeOut(magpie);
    return;
  }
  const { at, left } = game.magpie;
  const from = magpie?.getBoundingClientRect();
  if (!magpie) {
    magpie = document.createElement('div');
    magpie.id = 'magpie';
    magpie.className = 'magpie';
    magpie.setAttribute('role', 'img');
    const count = document.createElement('span');
    count.className = 'badge';
    magpie.append(count);
    $('board').append(magpie);
  }
  const { x, y } = game.level.cards[at];
  magpie.style.setProperty('--x', x);
  magpie.style.setProperty('--y', y);
  magpie.firstElementChild.textContent = left;
  magpie.setAttribute('aria-label', `Magpie on the ${cardName(faceOf(game, at))}. It hops in ${countMoves(left)}`);
  if (from && magpie.dataset.at !== String(at)) flyFrom(magpie, from);
  magpie.dataset.at = at;
}

function renderStreak() {
  const { length } = game.level.streak;
  const reward = nextReward(game);
  $('streak').setAttribute('aria-label', `Streak: ${game.streak} of ${length}. Reward: ${REWARDS[reward].name()}`);
  if ($('pips').childElementCount !== length) {
    $('pips').replaceChildren(...Array.from({ length }, () => {
      const pip = document.createElement('span');
      pip.className = 'pip';
      return pip;
    }));
  }
  [...$('pips').children].forEach((pip, i) => pip.classList.toggle('filled', i < game.streak));
  $('reward').replaceChildren(...rewardContent(reward));
}

function renderHand() {
  paint($('current'), game.current);
  $('current').setAttribute('aria-label', `Current card: ${currentName()}`);
  paint($('previous'), game.previous);
  $('previous').hidden = !game.previous;

  const left = game.stock.length;
  $('stock').classList.toggle('empty', left === 0);
  $('stock').disabled = left === 0 && isWon(game);
  $('stock').setAttribute('aria-label', left > 0 ? `Draw pile: ${left} left` : 'Draw pile: empty. Get more cards');
  $('stock-count').textContent = left;

  const price = wildCost(game.wildsBought);
  $('wild').disabled = !canPlayWild(game);
  $('wild').setAttribute('aria-label', game.wilds > 0 ? `Play a wild card: ${game.wilds} left` : `Buy a wild card for ${price} coins`);
  $('wild-badge').textContent = game.wilds > 0 ? `×${game.wilds}` : price;
  $('wild-badge').classList.toggle('coins', game.wilds === 0);

  $('undo').disabled = !canUndo(game);
  showCost($('undo-cost'), undoCost(game.undos));
}

function render() {
  renderBoard();
  renderThicket();
  renderMagpie();
  renderStreak();
  renderHand();
  $('coins').textContent = game.coins;
  $('coins').setAttribute('aria-label', `Coins: ${game.coins}`);
  $('status').textContent = statusText();
}

/** Shows the win, or what can be done about an empty draw pile. */
function showResult() {
  if ($('result').open) return;
  const won = isWon(game);
  const stuck = isStuck(game);
  const lost = isLost(game);
  const { wilds } = game;
  if (won) {
    const { win, leftover, total } = payout(game.stock.length, game.multiplier);
    $('result-title').textContent = 'Level cleared!';
    $('result-text').textContent = game.multiplier === 0 ? `Coins earned: ${total}`
      : `Sticker pack: 1\nWin: ${win}\nCards left: ${game.stock.length} for ${leftover}\nCoins earned: ${total}`;
  } else {
    $('result-title').textContent = stuck ? 'Out of cards' : 'The draw pile is empty';
    const hint = wilds > 0 ? `You still have ${wilds === 1 ? 'a wild card' : `${wilds} wild cards`} to play!\n` : '';
    $('result-text').textContent = `${hint}Cards left on the board: ${game.board.filter(Boolean).length}\nYour coins: ${game.coins}`;
  }
  $('star').hidden = !won || game.multiplier === 0;
  $('finish').hidden = !won;
  for (const id of ['restock', 'take-back', 'give-up']) $(id).hidden = won;
  $('buy-wild').hidden = won || (!lost && wilds === 0);
  $('keep-playing').hidden = won || stuck;
  $('restock').disabled = !canRestock(game);
  $('buy-wild').disabled = !canPlayWild(game);
  $('take-back').disabled = !canUndo(game);
  showCost($('take-back-cost'), undoCost(game.undos));
  showCost($('restock-cost'), restockCost(game.restocks));
  $('buy-wild-action').textContent = wilds > 0 ? 'Play your wild card' : 'Wild card';
  showCost($('buy-wild-cost'), wilds > 0 ? 0 : wildCost(game.wildsBought));
  if (won || lost) playEffect(won ? 'win' : 'lose');
  $('result').showModal();
}

/** Plays the sound of a collected item. The last key or jar has its own. */
function playItemEffect(item) {
  const last = !bonusSize(item) && countLeft(item) === 0;
  if (last) playEffect(item === 'key' ? 'unlock' : 'thicket');
  else playEffect('collect');
}

/**
 * Lets open mirrors catch up after a while. A mirror that is not open needs no time: the next move changes it
 * anyway. The time starts over while a dialog or another page is in front.
 */
function startReflection() {
  clearTimeout(reflection);
  const late = cards.filter((_, i) => game.board[i] === MIRROR && isOpen(game, i));
  if (late.length === 0 || game.current === WILD || game.mirror === game.current) return;
  for (const card of late) {
    card.getAnimations({ subtree: true }).forEach((animation) => animation.id === 'time' && animation.cancel());
    card.animate({ '--time': [1, 0] }, { duration: MIRROR_MS, id: 'time' });
  }
  reflection = setTimeout(() => {
    if (document.hidden || document.querySelector('dialog[open]')) {
      startReflection();
      return;
    }
    if (!reflect(game)) return;
    onChange();
    render();
    if (isStuck(game)) showResult();
  }, MIRROR_MS);
}

/** Makes a move whose card comes from the place `from`, and shows what it earned. */
async function move(change, from, effect) {
  const before = { ...game };
  if (!change()) return;
  onChange();
  // A streak raises the pitch.
  playEffect(effect, 1 + before.streak * 0.06);
  const items = before.board.flatMap((card, i) =>
    (isItem(card) && game.board[i] === null ? [[card, cards[i].getBoundingClientRect()]] : []));
  const bloom = before.board.findIndex((card, i) => before.flowers[i] > 0 && card !== null && game.board[i] === null);
  const bloomPlace = cards[bloom]?.getBoundingClientRect();
  render();
  startReflection();
  if (bloomPlace) {
    sendReward('coins', bloomPlace, [rewardContent('coins')[0], `+${flowerCoins(game.multiplier)}`]);
    playEffect('coins');
  }
  for (const [face, place] of items) {
    sendItem(face, place);
    playItemEffect(face);
  }
  if (game.rewards > before.rewards) {
    const reward = nextReward(before);
    sendReward(reward, $('reward').getBoundingClientRect());
    playEffect(reward === 'coins' ? 'coins' : 'reward');
  }

  // The result waits for the card to land, unless something else happened meanwhile.
  const moved = game;
  const count = ++moves;
  await flyFrom($('current'), from).finished;
  if (game === moved && moves === count && (isWon(game) || isStuck(game))) showResult();
}

function tapCard(index) {
  const button = cards[index];
  if (!canPlay(game, index)) {
    shake(button);
    playEffect('wrong');
    $('status').textContent = game.magpie?.at === index ? 'The magpie is sitting on that card.'
      : `The ${cardName(faceOf(game, index))} does not match.`;
    return;
  }
  const focused = document.activeElement === button;
  move(() => play(game, index), button.getBoundingClientRect(), 'play');
  if (focused) (cards.find((_, i) => canPlay(game, i)) ?? $('stock')).focus();
}

function tapStock() {
  if (game.stock.length === 0) showResult();
  else move(() => draw(game), $('stock').getBoundingClientRect(), 'draw');
}

/** Shows a game, and calls `changed` after every move. */
export function openTable(shown, changed) {
  game = shown;
  onChange = changed;
  const { width, height } = sizeOf(game.level.cards);
  cards = game.level.cards.map(({ x, y, runner }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.dataset.index = i;
    if (runner) button.dataset.runner = runner > 0 ? '▲' : '▼';
    button.disabled = true;
    button.style.setProperty('--x', x);
    button.style.setProperty('--y', y);
    button.addEventListener('click', () => tapCard(i));
    return button;
  });
  $('board').style.setProperty('--columns', width);
  $('board').style.setProperty('--rows', height);
  $('board').replaceChildren(...cards);
  $('stake').textContent = game.multiplier === 0 ? 'Practice' : `×${game.multiplier}`;
  $('stake').hidden = game.multiplier === 1;
  render();
  startReflection();
  if (isStuck(game)) showResult();
}

export function closeTable() {
  clearTimeout(reflection);
  $('result').close();
  game = /** @type {any} */ (null);
}

/** Closes the result, then changes the game. */
function closeAnd(change) {
  $('result').close();
  if (!change?.(game)) return;
  moves++;
  onChange();
  render();
  startReflection();
}

const tapWild = () => move(() => playWild(game), $('wild').getBoundingClientRect(), 'wild');

for (const id of ['undo', 'take-back']) {
  $(id).addEventListener('click', () => {
    playEffect('undo');
    closeAnd(undo);
  });
}
$('restock').addEventListener('click', () => closeAnd(restock));
$('keep-playing').addEventListener('click', () => closeAnd());
$('buy-wild').addEventListener('click', () => {
  closeAnd();
  tapWild();
});
$('wild').addEventListener('click', tapWild);
$('stock').addEventListener('click', tapStock);

paint($('stock'), 'back');
for (const card of makeDeck()) new Image().src = assetUrl(`cards/${card}.svg`);
