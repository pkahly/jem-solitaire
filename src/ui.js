import { cardName, makeDeck, seededRng } from './deck.js';
import { payout, restockCost, STREAK_COINS, undoCost, wildCost } from './economy.js';
import {
  bonusSize, canPlay, canPlayWild, canRestock, canUndo, draw, hasMatch, isLost, isOpen, isWon, nextReward,
  play, playWild, restock, undo, WILD,
} from './game.js';
import { LEVELS, sizeOf } from './levels.js';
import { dealWinnable } from './solver.js';

const MOVE_MS = 260;
const FLIP_MS = 200;
const REWARD_MS = 600;

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const rng = params.has('seed') ? seededRng(Number(params.get('seed'))) : Math.random;
const stillness = matchMedia('(prefers-reduced-motion: reduce)');

/** What each streak reward looks like, how it is described, and where it goes. */
const REWARDS = {
  coins: { text: `+${STREAK_COINS}`, name: `${STREAK_COINS} coins`, target: 'coins' },
  card: { text: '+1', name: 'an extra card', target: 'stock' },
  wild: { text: '', name: 'a wild card', target: 'wild' },
};

let levelIndex = LEVELS[params.get('level') - 1] ? params.get('level') - 1 : 0;
let game;
/** The board's buttons, by position. */
let cards = [];

/** Shows a card, its back (`back`), or nothing (undefined). */
function paint(element, face) {
  const bonus = bonusSize(face);
  element.classList.toggle('wild', face === WILD);
  element.classList.toggle('bonus', bonus > 0);
  element.dataset.bonus = bonus ? `+${bonus}` : '';
  element.style.backgroundImage = face && face !== WILD && !bonus ? `url("assets/cards/${face}.svg")` : '';
}

const currentName = () => (game.current === WILD ? 'wild card' : cardName(game.current));

const animate = (element, frames, ms) => element.animate(frames, { duration: stillness.matches ? 0 : ms, easing: 'ease-out' });

/** Moves an element to its place from where another was. */
function flyFrom(element, from) {
  const to = element.getBoundingClientRect();
  const offset = `${from.x - to.x}px ${from.y - to.y}px`;
  return animate(element, { translate: [offset, '0 0'], scale: [from.width / to.width, 1], transformOrigin: ['0 0', '0 0'] }, MOVE_MS);
}

const flip = (element) => animate(element, { rotate: ['y 90deg', 'y 0deg'] }, FLIP_MS);
const shake = (element) => animate(element, { translate: ['0', '-6px', '6px', '-4px', '4px', '0'] }, 300);
const bump = (element) => animate(element, { scale: [1, 1.25, 1] }, 300);

/** Sends a temporary element from a place on the page to the middle of `target`. */
async function send(element, from, target) {
  const to = target.getBoundingClientRect();
  element.classList.add('flying');
  element.setAttribute('aria-hidden', 'true');
  Object.assign(element.style, { left: `${from.x}px`, top: `${from.y}px` });
  document.body.append(element);
  const own = element.getBoundingClientRect();
  const offset = [to.x + to.width / 2 - own.x - own.width / 2, to.y + to.height / 2 - own.y - own.height / 2];
  await animate(element, {
    translate: ['0 0', '0 0', `${offset[0]}px ${offset[1]}px`], scale: [1, 1.3, 0.6], offset: [0, 0.35, 1],
  }, REWARD_MS).finished;
  element.remove();
  bump(target);
}

function rewardContent(reward) {
  const icon = document.createElement('span');
  icon.className = `icon ${reward}-icon`;
  return [icon, REWARDS[reward].text];
}

function sendReward(reward) {
  const element = document.createElement('span');
  element.style.fontWeight = 600;
  element.append(...rewardContent(reward));
  send(element, $('reward').getBoundingClientRect(), $(REWARDS[reward].target));
}

function sendBonus(face, from) {
  const element = document.createElement('span');
  element.className = 'card';
  element.style.setProperty('--card', `${from.width}px`);
  paint(element, face);
  send(element, from, $('stock'));
}

function statusText() {
  if (isWon(game)) return 'Level cleared!';
  if (hasMatch(game) || game.stock.length > 0) return '';
  return game.wilds > 0 ? 'Play your wild card.' : 'Out of cards.';
}

/** Shows a price, or nothing if it is free. */
function showCost(element, cost) {
  element.textContent = cost;
  element.hidden = cost === 0;
}

function renderBoard() {
  cards.forEach((button, index) => {
    const card = game.board[index];
    const open = isOpen(game, index);
    const wasOpen = !button.disabled;
    button.hidden = card === null;
    button.disabled = !open;
    if (card === null) return;
    paint(button, open ? card : 'back');
    button.setAttribute('aria-label', open ? cardName(card) : 'face-down card');
    if (open && !wasOpen) flip(button);
  });
}

function renderStreak() {
  const { length } = game.level.streak;
  const reward = nextReward(game);
  $('streak').setAttribute('aria-label', `Streak: ${game.streak} of ${length}. Reward: ${REWARDS[reward].name}`);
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
  paint($('previous'), game.past.at(-1)?.current);
  $('previous').hidden = game.past.length === 0;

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
  const lost = isLost(game);
  if (won) {
    const { win, leftover, total } = payout(game.stock.length);
    $('result-title').textContent = 'Level cleared!';
    $('result-text').textContent = `Win: ${win}\nCards left: ${game.stock.length} for ${leftover}\nCoins earned: ${total}`;
  } else {
    $('result-title').textContent = lost ? 'Out of cards' : 'The draw pile is empty';
    $('result-text').textContent = `Cards left on the board: ${game.board.filter(Boolean).length}\nYour coins: ${game.coins}`;
  }
  $('next').hidden = !won;
  for (const id of ['restock', 'take-back', 'retry']) $(id).hidden = won;
  $('buy-wild').hidden = !lost;
  $('keep-playing').hidden = won || lost;
  $('restock').disabled = !canRestock(game);
  $('buy-wild').disabled = !canPlayWild(game);
  $('take-back').disabled = !canUndo(game);
  showCost($('restock-cost'), restockCost(game.restocks));
  showCost($('buy-wild-cost'), wildCost(game.wildsBought));
  showCost($('take-back-cost'), undoCost(game.undos));
  $('result').showModal();
}

/** Makes a move whose card comes from the place `from`, and shows what it earned. */
async function move(change, from) {
  const before = { ...game };
  if (!change()) return;
  const bonuses = before.board.flatMap((card, i) =>
    (bonusSize(card) > 0 && game.board[i] === null ? [[card, cards[i].getBoundingClientRect()]] : []));
  render();
  for (const [face, place] of bonuses) sendBonus(face, place);
  if (game.rewards > before.rewards) sendReward(nextReward(before));

  // The result waits for the card to land, unless something else happened meanwhile.
  const moved = game;
  const moves = game.past.length;
  await flyFrom($('current'), from).finished;
  if (game === moved && game.past.length === moves && (isWon(game) || isLost(game))) showResult();
}

function tapCard(index) {
  const button = cards[index];
  if (!canPlay(game, index)) {
    shake(button);
    $('status').textContent = `The ${cardName(game.board[index])} does not match.`;
    return;
  }
  const focused = document.activeElement === button;
  move(() => play(game, index), button.getBoundingClientRect());
  if (focused) (cards.find((_, i) => canPlay(game, i)) ?? $('stock')).focus();
}

function tapStock() {
  if (game.stock.length === 0) showResult();
  else move(() => draw(game), $('stock').getBoundingClientRect());
}

function deal(index = levelIndex) {
  levelIndex = index;
  const level = LEVELS[index];
  const { width, height } = sizeOf(level.cards);
  game = dealWinnable(level, rng, game?.coins);
  cards = level.cards.map(({ x, y }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.dataset.index = i;
    button.disabled = true;
    button.style.setProperty('--x', x);
    button.style.setProperty('--y', y);
    button.addEventListener('click', () => tapCard(i));
    return button;
  });
  $('board').style.setProperty('--columns', width);
  $('board').style.setProperty('--rows', height);
  $('board').replaceChildren(...cards);
  $('level').value = index + 1;
  $('result').close();
  render();
}

/** Closes the result, then changes the game. */
function closeAnd(change) {
  $('result').close();
  if (change?.(game)) render();
}

const tapWild = () => move(() => playWild(game), $('wild').getBoundingClientRect());

$('level').append(...LEVELS.map(({ name }, i) => new Option(`${i + 1}. ${name}`, i + 1)));
$('level').addEventListener('change', () => deal($('level').value - 1));
$('new-deal').addEventListener('click', () => deal());
$('retry').addEventListener('click', () => deal());
$('next').addEventListener('click', () => deal((levelIndex + 1) % LEVELS.length));
$('undo').addEventListener('click', () => closeAnd(undo));
$('take-back').addEventListener('click', () => closeAnd(undo));
$('restock').addEventListener('click', () => closeAnd(restock));
$('keep-playing').addEventListener('click', () => closeAnd());
$('buy-wild').addEventListener('click', () => {
  closeAnd();
  tapWild();
});
$('wild').addEventListener('click', tapWild);
$('rules-button').addEventListener('click', () => $('rules').showModal());
$('stock').addEventListener('click', tapStock);

paint($('stock'), 'back');
for (const card of makeDeck()) new Image().src = `assets/cards/${card}.svg`;
deal();
