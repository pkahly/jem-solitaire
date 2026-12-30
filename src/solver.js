/** Finds winning plays, so that every deal can be won without wild cards, restocks or streak rewards. */
import { RANKS } from './deck.js';
import { bonusSize, createGame, rankOf, WILD } from './game.js';

/** Positions to examine before giving up on a deal. */
const LIMIT = 200_000;

const WILD_RANK = RANKS.length;
const MATCHING = [...RANKS, WILD].map((_, a) => RANKS.map((__, b) =>
  a === WILD_RANK || [1, RANKS.length - 1].includes(Math.abs(a - b))));

/**
 * Returns the moves that win: board positions to play, or null to draw.
 * Returns null if there are none, or if none were found within the limit.
 *
 * Cards from streaks are not counted on. They join the end of the draw pile in the same order as
 * those from bonus cards, so earning them never spoils the solution.
 */
export function solve({ board, current, stock, spare, covers }) {
  const ranks = board.map((card) => card && rankOf(card));
  const bonuses = board.map(bonusSize);
  const drawn = [...stock, ...spare].map(rankOf);
  const coverMasks = covers.map((list) => list.reduce((mask, i) => mask | (1 << i), 0));
  const failed = new Set();
  const moves = [];

  const isOpen = (left, i) => Boolean(left & (1 << i)) && !(left & coverMasks[i]);

  /** Searches with a bit in `left` for each card on the board, and `available` cards drawn or left to draw. */
  function search(left, rank, draws, available) {
    if (left === 0) return true;
    const key = (left * (drawn.length + 1) + draws) * MATCHING.length + rank;
    if (failed.has(key) || failed.size >= LIMIT) return false;
    for (let i = 0; i < ranks.length; i++) {
      if (bonuses[i] || !isOpen(left, i) || !MATCHING[rank][ranks[i]]) continue;
      let next = left & ~(1 << i);
      let total = available;
      let bonus;
      while ((bonus = bonuses.findIndex((size, j) => size && isOpen(next, j))) !== -1) {
        next &= ~(1 << bonus);
        total += bonuses[bonus];
      }
      moves.push(i);
      if (search(next, ranks[i], draws, total)) return true;
      moves.pop();
    }
    if (draws < available) {
      moves.push(null);
      if (search(left, drawn[draws], draws + 1, available)) return true;
      moves.pop();
    }
    failed.add(key);
    return false;
  }

  const left = board.reduce((mask, card, i) => (card ? mask | (1 << i) : mask), 0);
  return search(left, current === WILD ? WILD_RANK : rankOf(current), 0, stock.length) ? moves : null;
}

/** Deals a level until the game can be won. Takes the other options of `createGame`. */
export function dealWinnable(level, rng, options) {
  let game;
  do game = createGame({ level, rng, ...options }); while (!solve(game));
  return game;
}
