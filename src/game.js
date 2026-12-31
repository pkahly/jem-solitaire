/**
 * Rules and state of one level.
 *
 * `board` has a card, or null once it is gone, for each position of the level. Items are collected once
 * nothing covers them: `key`, `jar`, or for a bonus card `+` and the number of cards it adds. New cards for the draw pile come from the front of `spare`.
 */
import { makeDeck, RANKS, shuffle } from './deck.js';
import { flowerCoins, payout, restockCost, START_COINS, streakCoins, undoCost, wildCost } from './economy.js';
import { coveredBy } from './levels.js';

export const WILD = 'W';
/** On the board, a card that shows `mirror`: the current card, or until it catches up, the one before. */
export const MIRROR = 'mirror';
export const RESTOCK_SIZE = 5;

const isBonus = (card) => card?.[0] === '+';
export const bonusSize = (card) => (isBonus(card) ? Number(card.slice(1)) : 0);
export const isItem = (card) => isBonus(card) || card === 'key' || card === 'jar';

/** What a level puts at a position, or undefined for a card from the deck. */
export function itemOf({ bonus, key, jar, mirror }) {
  if (mirror) return MIRROR;
  if (bonus) return `+${bonus}`;
  if (key) return 'key';
  return jar ? 'jar' : undefined;
}

/** Where the magpie starts, and after how many moves it hops, or null without one. */
function placeMagpie({ cards }) {
  const at = cards.findIndex(({ magpie }) => magpie);
  return at === -1 ? null : { at, left: cards[at].magpie };
}

/** One deck for the deal, and two more for spare cards. */
const shuffledDecks = (rng) => [1, 2, 3].flatMap(() => shuffle(makeDeck(), rng));

/** @typedef {ReturnType<typeof createGame>} Game */

/** Deals a level from the top of a deck: the board, the current card, the draw pile, then the spare cards. */
export function createGame({
  level, rng = Math.random, deck = shuffledDecks(rng), coins = START_COINS, multiplier = 1,
}) {
  const rest = [...deck];
  const board = level.cards.map((card) => itemOf(card) ?? rest.shift());
  const current = rest.shift();
  return {
    level,
    covers: coveredBy(level.cards),
    multiplier,
    board,
    current,
    /** The card that was current before, or null. */
    previous: /** @type {string | null} */ (null),
    stock: rest.splice(0, level.stock),
    spare: rest,
    /** For each position, the moves left before its flower wilts, or 0. Practice earns no coins, so it has none. */
    flowers: level.cards.map(({ flower = 0 }) => (multiplier > 0 ? flower : 0)),
    magpie: placeMagpie(level),
    mirror: current,
    streak: 0,
    /** How many streaks were completed. */
    rewards: 0,
    wilds: 0,
    wildsBought: 0,
    restocks: 0,
    coins,
    undos: 0,
    /** The states before each move, for undo. */
    past: [],
  };
}

export const rankOf = (card) => RANKS.indexOf(card[0]);

/** Whether ranks are one apart, counting ace and king as neighbors. */
export function matches(a, b) {
  const distance = Math.abs(rankOf(a) - rankOf(b));
  return distance === 1 || distance === RANKS.length - 1;
}

/** The card that shows at a position once it is open. */
export const faceOf = ({ board, mirror }, index) => (board[index] === MIRROR ? mirror : board[index]);

export const isOpen = ({ board, covers }, index) => board[index] !== null
  && covers[index].every((cover) => board[cover] === null);

export const canPlay = (game, index) => isOpen(game, index) && game.magpie?.at !== index
  && (game.current === WILD || matches(faceOf(game, index), game.current));

export const hasMatch = (game) => game.board.some((_, index) => canPlay(game, index));

export const isWon = ({ board }) => board.every((card) => card === null);

/** Whether the cards have run out: none matches, and none is left to draw. */
export const isStuck = (game) => !isWon(game) && game.stock.length === 0 && !hasMatch(game);

/** Whether only buying something or taking back a move can help. */
export const isLost = (game) => isStuck(game) && game.wilds === 0;

/** What the current streak earns when it is full. Practice earns no coins. */
export function nextReward({ level, multiplier, rewards }) {
  const earned = level.streak.rewards.filter((reward) => multiplier > 0 || reward !== 'coins');
  return earned[rewards % earned.length];
}

/** Adds coins from outside the level. An undo keeps them. */
export function addCoins(game, coins) {
  for (const state of [game, ...game.past]) state.coins += coins;
}

/** Saves the state for undo. What stays the same, or survives an undo, is left out. */
function save(game) {
  const { level, covers, multiplier, undos, past, ...state } = game;
  past.push(state);
}

/** Changes the current card, and keeps the last to show beneath it, and in mirrors. They cannot show a wild card. */
function setCurrent(game, card) {
  if (game.current !== WILD) game.mirror = game.current;
  game.previous = game.current;
  game.current = card;
}

function addToStock(game, count) {
  game.stock = [...game.stock, ...game.spare.slice(0, count)];
  game.spare = game.spare.slice(count);
}

function collectItems(game) {
  let index;
  while ((index = game.board.findIndex((card, i) => isItem(card) && isOpen(game, i))) !== -1) {
    addToStock(game, bonusSize(game.board[index]));
    game.board = game.board.with(index, null);
  }
}

/** Moves the ranks of the runners on. */
function shiftRunners(game) {
  game.board = game.board.map((card, i) => {
    const { runner } = game.level.cards[i];
    return card && runner ? RANKS.at((rankOf(card) + runner) % RANKS.length) + card[1] : card;
  });
}

/** Counts a move for the flowers that are open, except one under the magpie. */
function wiltFlowers(game) {
  game.flowers = game.flowers.map((left, i) => (left > 0 && isOpen(game, i) && game.magpie?.at !== i ? left - 1 : left));
}

/**
 * The magpie after a move, given the open positions in order. It hops to the next one, or from the last to the
 * first. It flies away (null) when no card is open but its own, so there is always another to play or wait for.
 */
export function moveMagpie({ at, left }, { cards }, open) {
  const others = open.filter((i) => i !== at);
  if (others.length === 0) return null;
  if (left > 1) return { at, left: left - 1 };
  return { at: others.find((i) => i > at) ?? others[0], left: cards.find(({ magpie }) => magpie).magpie };
}

/** Moves on what changes with every move. */
function endMove(game) {
  shiftRunners(game);
  if (game.magpie) game.magpie = moveMagpie(game.magpie, game.level, [...game.board.keys()].filter((i) => isOpen(game, i)));
}

function extendStreak(game) {
  game.streak++;
  if (game.streak < game.level.streak.length) return;
  const reward = nextReward(game);
  if (reward === 'coins') game.coins += streakCoins(game.multiplier);
  if (reward === 'card') addToStock(game, 1);
  if (reward === 'wild') game.wilds++;
  game.streak = 0;
  game.rewards++;
}

/** Moves a card from the board to the current card. Returns false if it cannot be played. */
export function play(game, index) {
  if (!canPlay(game, index)) return false;
  save(game);
  if (game.flowers[index] > 0) game.coins += flowerCoins(game.multiplier);
  wiltFlowers(game);
  setCurrent(game, faceOf(game, index));
  game.board = game.board.with(index, null);
  collectItems(game);
  endMove(game);
  extendStreak(game);
  if (isWon(game)) game.coins += payout(game.stock.length, game.multiplier).total;
  return true;
}

/** Turns over the next card of the draw pile. Returns false if there is none, or no use for it. */
export function draw(game) {
  if (game.stock.length === 0 || isWon(game)) return false;
  save(game);
  wiltFlowers(game);
  setCurrent(game, game.stock[0]);
  game.stock = game.stock.slice(1);
  endMove(game);
  game.streak = 0;
  return true;
}

export const canPlayWild = (game) => !isWon(game) && game.current !== WILD
  && (game.wilds > 0 || game.coins >= wildCost(game.wildsBought));

/** Makes a wild card the current card, buying one if there is none. Returns false if that is not possible. */
export function playWild(game) {
  if (!canPlayWild(game)) return false;
  save(game);
  wiltFlowers(game);
  if (game.wilds > 0) {
    game.wilds--;
  } else {
    game.coins -= wildCost(game.wildsBought);
    game.wildsBought++;
  }
  setCurrent(game, WILD);
  endMove(game);
  return true;
}

/** Lets the mirrors catch up with the current card. Returns false if they have, or if it is wild. */
export function reflect(game) {
  if (game.current === WILD || game.mirror === game.current) return false;
  game.mirror = game.current;
  return true;
}

export const canRestock = (game) => !isWon(game) && game.stock.length === 0
  && game.spare.length >= RESTOCK_SIZE && game.coins >= restockCost(game.restocks);

/** Buys more cards for an empty draw pile. Returns false if that is not possible. */
export function restock(game) {
  if (!canRestock(game)) return false;
  save(game);
  game.coins -= restockCost(game.restocks);
  game.restocks++;
  addToStock(game, RESTOCK_SIZE);
  return true;
}

/** Whether there is a move to take back, and enough coins once its own are returned. A win is final. */
export const canUndo = (game) => !isWon(game) && game.past.length > 0
  && game.past.at(-1).coins >= undoCost(game.undos);

/** Returns to the state before the last move, and pays for the undo. Returns false if that is not possible. */
export function undo(game) {
  if (!canUndo(game)) return false;
  Object.assign(game, game.past.pop());
  game.coins -= undoCost(game.undos);
  game.undos++;
  return true;
}
