/** Rules and state of one level. `board` has a card, or null once played, for each position of the level. */
import { makeDeck, RANKS, shuffle } from './deck.js';
import { coveredBy } from './levels.js';

/** Deals a level from the top of a deck: the board, the current card, then the draw pile. */
export function createGame({ level, rng = Math.random, deck = shuffle(makeDeck(), rng) }) {
  const size = level.cards.length;
  return {
    board: deck.slice(0, size),
    current: deck[size],
    stock: deck.slice(size + 1, size + 1 + level.stock),
    covers: coveredBy(level.cards),
    past: [],
  };
}

export const rankOf = (card) => RANKS.indexOf(card[0]);

/** Whether ranks are one apart, counting ace and king as neighbors. */
export function matches(a, b) {
  const distance = Math.abs(rankOf(a) - rankOf(b));
  return distance === 1 || distance === RANKS.length - 1;
}

export const isOpen = ({ board, covers }, index) => board[index] !== null
  && covers[index].every((cover) => board[cover] === null);

export const canPlay = (game, index) => isOpen(game, index) && matches(game.board[index], game.current);

export const hasMatch = (game) => game.board.some((_, index) => canPlay(game, index));

export const isWon = ({ board }) => board.every((card) => card === null);

export const isLost = (game) => !isWon(game) && game.stock.length === 0 && !hasMatch(game);

/** Makes a change that `undo` can take back. */
function change(game, changes) {
  const { board, current, stock } = game;
  game.past.push({ board, current, stock });
  Object.assign(game, changes);
}

/** Moves a card from the board to the current card. Returns false if it cannot be played. */
export function play(game, index) {
  if (!canPlay(game, index)) return false;
  change(game, { board: game.board.with(index, null), current: game.board[index] });
  return true;
}

/** Turns over the next card of the draw pile. Returns false if there is none, or no use for it. */
export function draw(game) {
  if (game.stock.length === 0 || isWon(game)) return false;
  change(game, { current: game.stock[0], stock: game.stock.slice(1) });
  return true;
}

/** Returns to the state before the last play or draw. Returns false if there is none. */
export function undo(game) {
  if (game.past.length === 0) return false;
  Object.assign(game, game.past.pop());
  return true;
}
