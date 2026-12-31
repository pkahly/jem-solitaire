/** Finds winning plays, so that every deal can be won without wild cards, restocks or streak rewards. */
import { RANKS } from './deck.js';
import { bonusSize, createGame, isItem, MIRROR, moveMagpie, rankOf, WILD } from './game.js';

/** Positions to examine before giving up on a deal. */
const LIMIT = 200_000;

const WILD_RANK = RANKS.length;
const MATCHING = [...RANKS, WILD].map((_, a) => RANKS.map((__, b) =>
  a === WILD_RANK || [1, RANKS.length - 1].includes(Math.abs(a - b))));

/**
 * Returns the moves that win: board positions to play, or null to draw.
 * Returns null if there are none, or if none were found within the limit.
 *
 * How far runners have moved follows from the cards played and drawn, so positions can be compared
 * without it. The same goes for when the magpie hops, but not for where it is.
 *
 * Mirrors are played before they catch up, so they show the card that was current before.
 *
 * Cards from streaks are not counted on. They join the end of the draw pile in the same order as
 * those from bonus cards, so earning them never spoils the solution.
 */
export function solve({ level, board, current, stock, spare, covers, magpie, mirror }) {
  const ranks = board.map((card) => card && rankOf(card));
  const runners = level.cards.map(({ runner = 0 }) => runner);
  const items = board.map(isItem);
  const mirrors = board.map((card) => card === MIRROR);
  const hasMirrors = mirrors.includes(true);
  const bonuses = board.map(bonusSize);
  const drawn = [...stock, ...spare].map(rankOf);
  const coverMasks = covers.map((list) => list.reduce((mask, i) => mask | (1 << i), 0));
  const failed = new Set();
  const moves = [];

  const isOpen = (left, i) => Boolean(left & (1 << i)) && !(left & coverMasks[i]);

  /** The rank of a card after the moves so far. */
  const rankNow = (i) => (ranks[i] + (runners[i] * moves.length) % RANKS.length + RANKS.length) % RANKS.length;

  /** The magpie after a move that leaves the cards in `left`. */
  const hop = (bird, left) => bird && moveMagpie(bird, level, [...board.keys()].filter((i) => isOpen(left, i)));

  /** Searches with a bit in `left` for each card on the board, and `available` cards drawn or left to draw. */
  function search(left, rank, draws, available, bird, shown) {
    if (left === 0) return true;
    const perch = bird ? bird.at : -1;
    const state = ((left * (drawn.length + 1) + draws) * MATCHING.length + rank) * (board.length + 1) + perch + 1;
    const key = hasMirrors ? state * RANKS.length + shown : state;
    const reflection = rank === WILD_RANK ? shown : rank;
    if (failed.has(key) || failed.size >= LIMIT) return false;
    for (let i = 0; i < ranks.length; i++) {
      if (items[i] || i === perch || !isOpen(left, i)) continue;
      const played = mirrors[i] ? shown : rankNow(i);
      if (!MATCHING[rank][played]) continue;
      let next = left & ~(1 << i);
      let total = available;
      let item;
      while ((item = items.findIndex((is, j) => is && isOpen(next, j))) !== -1) {
        next &= ~(1 << item);
        total += bonuses[item];
      }
      moves.push(i);
      if (search(next, played, draws, total, hop(bird, next), reflection)) return true;
      moves.pop();
    }
    if (draws < available) {
      moves.push(null);
      if (search(left, drawn[draws], draws + 1, available, hop(bird, left), reflection)) return true;
      moves.pop();
    }
    failed.add(key);
    return false;
  }

  const left = board.reduce((mask, card, i) => (card ? mask | (1 << i) : mask), 0);
  return search(left, current === WILD ? WILD_RANK : rankOf(current), 0, stock.length, magpie, rankOf(mirror)) ? moves : null;
}

/** Deals a level until the game can be won. Takes the other options of `createGame`. */
export function dealWinnable(level, rng, options) {
  let game;
  do game = createGame({ level, rng, ...options }); while (!solve(game));
  return game;
}
