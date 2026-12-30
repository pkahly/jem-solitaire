/**
 * A player's progress: the level they are at, counting from 0, their stars and coins, and the game
 * of the level under way, or null.
 */
import { entryCost, START_COINS } from './economy.js';
import { bonusSize, isWon } from './game.js';
import { coveredBy, LEVELS } from './levels.js';
import { dealWinnable } from './solver.js';

const KEY = 'jem-solitaire';
const VERSION = 1;

export const newProgress = () => ({ level: 0, stars: 0, coins: START_COINS, game: null });

export const layoutOf = (level) => LEVELS[level % LEVELS.length];

/** Whether a level can be entered. A multiplier of 0 is practice, for players who cannot pay. */
export const canEnter = ({ level, coins }, multiplier) =>
  (multiplier === 0 ? coins < entryCost(level, 1) : coins >= entryCost(level, multiplier));

/** Pays for the current level and deals it. Returns false if that is not possible. */
export function enter(progress, multiplier, rng) {
  if (!canEnter(progress, multiplier)) return false;
  progress.coins -= entryCost(progress.level, multiplier);
  progress.game = dealWinnable(layoutOf(progress.level), rng, { coins: progress.coins, multiplier });
  return true;
}

/** Takes over the coins of the game after a move, and what a win earns. */
export function record(progress) {
  const { game } = progress;
  progress.coins = game.coins;
  if (!isWon(game)) return;
  progress.game = null;
  if (game.multiplier === 0) return;
  progress.level++;
  progress.stars++;
}

export function giveUp(progress) {
  progress.game = null;
}

/** Returns undefined where the browser blocks storage. */
function browserStore() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** Saves what is possible: a full or blocked store only loses progress when the page closes. */
export function save({ game, ...progress }, store = browserStore()) {
  const { level, covers, ...saved } = game ?? {};
  try {
    store?.setItem(KEY, JSON.stringify({ version: VERSION, ...progress, game: game && saved }));
  } catch { /* Play on without saving. */ }
}

/** Restores a saved game, or returns null if its cards do not fit the layout. */
function restore(saved, level) {
  const fits = saved?.board?.length === level.cards.length
    && saved.board.every((card, i) => card === null || bonusSize(card) === (level.cards[i].bonus ?? 0));
  return fits ? { ...saved, level, covers: coveredBy(level.cards) } : null;
}

const isCount = (value) => Number.isInteger(value) && value >= 0;

/** Loads the saved progress, or starts anew if there is none that can be used. */
export function load(store = browserStore()) {
  try {
    const { version, level, stars, coins, game } = JSON.parse(store.getItem(KEY));
    if (version !== VERSION || ![level, stars, coins].every(isCount)) return newProgress();
    return { level, stars, coins, game: restore(game, layoutOf(level)) };
  } catch {
    return newProgress();
  }
}
