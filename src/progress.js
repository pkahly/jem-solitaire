/**
 * A player's progress: the level they are at, counting from 0, their unspent stars and coins, the
 * scene they are restoring with the numbers of its tasks that are done, and the game of the level
 * under way, or null.
 */
import { entryCost, SCENE_COINS, START_COINS } from './economy.js';
import { isItem, isWon, itemOf } from './game.js';
import { coveredBy, LEVELS } from './levels.js';
import { SCENES } from './scenes.js';
import { dealWinnable } from './solver.js';
import { browserStore } from './store.js';

const KEY = 'jem-solitaire';
const VERSION = 1;

export const newProgress = () => ({ level: 0, stars: 0, coins: START_COINS, scene: 0, done: [], game: null });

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

export const canDoTask = ({ scene, stars, done }, task) => !done.includes(task) && stars >= SCENES[scene].tasks[task].cost;

export const isSceneDone = ({ scene, done }) => done.length === SCENES[scene].tasks.length;

/** Spends stars on a task of the current scene. Returns false if that is not possible. */
export function doTask(progress, task) {
  if (!canDoTask(progress, task)) return false;
  progress.stars -= SCENES[progress.scene].tasks[task].cost;
  progress.done = [...progress.done, task];
  if (isSceneDone(progress)) progress.coins += SCENE_COINS;
  return true;
}

export const hasNextScene = ({ scene }) => scene < SCENES.length - 1;

/** Moves on from a finished scene. Returns false if it is not finished, or the last. */
export function nextScene(progress) {
  if (!isSceneDone(progress) || !hasNextScene(progress)) return false;
  progress.scene++;
  progress.done = [];
  return true;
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
    && saved.board.every((card, i) => card === null || (isItem(card) ? card : undefined) === itemOf(level.cards[i]));
  return fits ? { ...saved, level, covers: coveredBy(level.cards) } : null;
}

const isCount = (value) => Number.isInteger(value) && value >= 0;

/** Whether the tasks done belong to an existing scene, each once. */
const isAlbum = (scene, done) => Boolean(SCENES[scene]) && new Set(done).size === done.length
  && done.every((task) => SCENES[scene].tasks[task]);

/**
 * Loads the saved progress, or starts anew if there is none that can be used.
 * A game that does not fit its layout is dropped, and what entering it cost is returned.
 */
export function load(store = browserStore()) {
  try {
    const { version, level, stars, coins, scene = 0, done = [], game } = JSON.parse(store.getItem(KEY));
    if (version !== VERSION || ![level, stars, coins].every(isCount) || !isAlbum(scene, done)) return newProgress();
    const restored = restore(game, layoutOf(level));
    const refund = !restored && game?.multiplier ? entryCost(level, game.multiplier) : 0;
    return { level, stars, coins: coins + refund, scene, done, game: restored };
  } catch {
    return newProgress();
  }
}
