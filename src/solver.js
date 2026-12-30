/** Finds winning plays, so that every deal can be won. */
import { RANKS } from './deck.js';
import { createGame, rankOf } from './game.js';

/** Positions to examine before giving up on a deal. */
const LIMIT = 200_000;

/**
 * Returns the moves that win: board positions to play, or null to draw.
 * Returns null if there are none, or if none were found within the limit.
 */
export function solve({ board, current, stock, covers }) {
  const ranks = board.map((card) => card && rankOf(card));
  const drawn = stock.map(rankOf);
  const coverMasks = covers.map((list) => list.reduce((mask, i) => mask | (1 << i), 0));
  const matching = RANKS.map((_, a) => RANKS.map((__, b) => [1, RANKS.length - 1].includes(Math.abs(a - b))));
  const failed = new Set();
  const moves = [];

  /** `left` has a bit for each card on the board. */
  function search(left, rank, draws) {
    if (left === 0) return true;
    const key = (left * (drawn.length + 1) + draws) * RANKS.length + rank;
    if (failed.has(key) || failed.size >= LIMIT) return false;
    for (let i = 0; i < ranks.length; i++) {
      if (!(left & (1 << i)) || (left & coverMasks[i]) || !matching[rank][ranks[i]]) continue;
      moves.push(i);
      if (search(left & ~(1 << i), ranks[i], draws)) return true;
      moves.pop();
    }
    if (draws < drawn.length) {
      moves.push(null);
      if (search(left, drawn[draws], draws + 1)) return true;
      moves.pop();
    }
    failed.add(key);
    return false;
  }

  const left = board.reduce((mask, card, i) => (card ? mask | (1 << i) : mask), 0);
  return search(left, rankOf(current), 0) ? moves : null;
}

/** Deals a level until the game can be won. */
export function dealWinnable(level, rng) {
  let game;
  do game = createGame({ level, rng }); while (!solve(game));
  return game;
}
