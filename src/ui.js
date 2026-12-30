import { cardName, makeDeck, seededRng } from './deck.js';
import { canPlay, draw, hasMatch, isLost, isOpen, isWon, play, undo } from './game.js';
import { LEVELS, sizeOf } from './levels.js';
import { dealWinnable } from './solver.js';

const MOVE_MS = 260;
const FLIP_MS = 200;

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const rng = params.has('seed') ? seededRng(Number(params.get('seed'))) : Math.random;
const stillness = matchMedia('(prefers-reduced-motion: reduce)');

let levelIndex = LEVELS[params.get('level') - 1] ? params.get('level') - 1 : 0;
let game;
/** The board's buttons, by position. */
let cards = [];

const paint = (element, face) => { element.style.backgroundImage = face ? `url("assets/cards/${face}.svg")` : ''; };

const animate = (element, frames, ms) => element.animate(frames, { duration: stillness.matches ? 0 : ms, easing: 'ease-out' });

/** Moves an element to its place from where another was. */
function flyFrom(element, from) {
  const to = element.getBoundingClientRect();
  const offset = `${from.x - to.x}px ${from.y - to.y}px`;
  return animate(element, { translate: [offset, '0 0'], scale: [from.width / to.width, 1], transformOrigin: ['0 0', '0 0'] }, MOVE_MS);
}

const flip = (element) => animate(element, { rotate: ['y 90deg', 'y 0deg'] }, FLIP_MS);
const shake = (element) => animate(element, { translate: ['0', '-6px', '6px', '-4px', '4px', '0'] }, 300);

function statusText() {
  if (isWon(game)) return 'Level cleared!';
  if (hasMatch(game)) return '';
  return game.stock.length > 0 ? 'No match. Draw a card.' : 'Out of cards.';
}

function render() {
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

  paint($('current'), game.current);
  $('current').setAttribute('aria-label', `Current card: ${cardName(game.current)}`);
  paint($('previous'), game.past.at(-1)?.current);
  $('previous').hidden = game.past.length === 0;

  $('stock').disabled = game.stock.length === 0;
  $('stock').setAttribute('aria-label', `Draw pile: ${game.stock.length} left`);
  $('stock-count').textContent = game.stock.length;
  $('undo').disabled = game.past.length === 0;
  $('status').textContent = statusText();
}

/** Shows the result once the last card has landed, unless the move was taken back meanwhile. */
async function showResult(landing) {
  const finished = game;
  const moves = game.past.length;
  await landing.finished;
  const won = isWon(game);
  if (game !== finished || game.past.length !== moves || $('result').open || !(won || isLost(game))) return;
  const left = game.board.filter(Boolean).length;
  $('result-title').textContent = won ? 'Level cleared!' : 'Out of cards';
  $('result-text').textContent = won ? `Cards left in the draw pile: ${game.stock.length}` : `Cards left on the board: ${left}`;
  $('next').hidden = !won;
  $('take-back').hidden = won;
  $('retry').hidden = won;
  $('result').showModal();
}

/** Shows a move whose card came from the place `from`. */
function land(from) {
  render();
  showResult(flyFrom($('current'), from));
}

function tapCard(index) {
  const button = cards[index];
  const from = button.getBoundingClientRect();
  if (!canPlay(game, index)) {
    shake(button);
    $('status').textContent = `The ${cardName(game.board[index])} does not match.`;
    return;
  }
  const focused = document.activeElement === button;
  play(game, index);
  land(from);
  if (focused) (cards.find((_, i) => canPlay(game, i)) ?? $('stock')).focus();
}

function deal(index = levelIndex) {
  levelIndex = index;
  const level = LEVELS[index];
  const { width, height } = sizeOf(level.cards);
  game = dealWinnable(level, rng);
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

function takeBack() {
  $('result').close();
  undo(game);
  render();
}

$('level').append(...LEVELS.map(({ name }, i) => new Option(`${i + 1}. ${name}`, i + 1)));
$('level').addEventListener('change', () => deal($('level').value - 1));
$('new-deal').addEventListener('click', () => deal());
$('retry').addEventListener('click', () => deal());
$('next').addEventListener('click', () => deal((levelIndex + 1) % LEVELS.length));
$('undo').addEventListener('click', takeBack);
$('take-back').addEventListener('click', takeBack);
$('rules-button').addEventListener('click', () => $('rules').showModal());
$('stock').addEventListener('click', () => {
  const from = $('stock').getBoundingClientRect();
  if (draw(game)) land(from);
});

paint($('stock'), 'back');
for (const card of makeDeck()) new Image().src = `assets/cards/${card}.svg`;
deal();
