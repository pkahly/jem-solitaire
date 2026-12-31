/**
 * A player's progress: the level they are at, counting from 0, their unspent stars and coins, the
 * scene they are restoring with the numbers of its tasks that are done, the next daily gift and the
 * day of the last, unopened sticker packs, tokens, the stickers owned, and the game of the level
 * under way, or null.
 */
import { entryCost, SCENE_COINS, START_COINS } from './economy.js';
import { addCoins, isItem, isWon, itemOf, MIRROR } from './game.js';
import { GIFTS } from './gifts.js';
import { coveredBy, LEVELS } from './levels.js';
import { SCENES } from './scenes.js';
import { dealWinnable } from './solver.js';
import { drawSticker, PACK_SIZE, priceOf, SET_COINS, SETS, STICKERS } from './stickers.js';
import { browserStore } from './store.js';

const KEY = 'jem-solitaire';
const VERSION = 1;

export const newProgress = () => ({
  level: 0, stars: 0, coins: START_COINS, scene: 0, done: [], gift: { day: 0, last: null }, packs: 0, tokens: 0, stickers: [], game: null,
});

/** Adds coins from outside the level, whose game counts them too. */
function earn(progress, coins) {
  progress.coins += coins;
  if (progress.game) addCoins(progress.game, coins);
}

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
  progress.packs++;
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
  if (isSceneDone(progress)) earn(progress, SCENE_COINS);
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

export const canClaimGift = ({ gift }, today) => gift.last !== today;

/** Takes the next gift. Returns false if today's was taken. */
export function claimGift(progress, today) {
  if (!canClaimGift(progress, today)) return false;
  const { coins, packs = 0 } = GIFTS[progress.gift.day];
  earn(progress, coins);
  progress.packs += packs;
  progress.gift = { day: (progress.gift.day + 1) % GIFTS.length, last: today };
  return true;
}

/** Adds a sticker, or tokens if it is owned. Tells whether it was new, and which set it completed, if any. */
function receive(progress, sticker) {
  if (progress.stickers.includes(sticker.id)) {
    progress.tokens += sticker.rarity;
    return { sticker, isNew: false };
  }
  progress.stickers = [...progress.stickers, sticker.id];
  const set = SETS.find(({ stickers }) => stickers.includes(sticker));
  const completed = set?.stickers.every(({ id }) => progress.stickers.includes(id)) ? set : undefined;
  if (completed) earn(progress, SET_COINS);
  return { sticker, isNew: true, completed };
}

/** Opens a pack and lists what was received. Returns null if there is none. */
export function openPack(progress, rng) {
  if (progress.packs === 0) return null;
  progress.packs--;
  return Array.from({ length: PACK_SIZE }, () => receive(progress, drawSticker(rng)));
}

/** Buys a missing sticker with tokens. Returns null if that is not possible. */
export function buySticker(progress, sticker) {
  if (progress.stickers.includes(sticker.id) || progress.tokens < priceOf(sticker)) return null;
  progress.tokens -= priceOf(sticker);
  return receive(progress, sticker);
}

/** Returns the save as it is stored, or null. */
export function readSave(store = browserStore()) {
  try {
    return store?.getItem(KEY) ?? null;
  } catch {
    return null;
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
function restore(game, level) {
  // Older saves lack some of these. Their layouts have no flowers, magpie or mirrors.
  const saved = { previous: null, undos: 0, flowers: level.cards.map(() => 0), magpie: null, mirror: game?.current, ...game };
  saved.past = (saved.past ?? []).map((state) => ({ previous: null, ...state }));
  // The special cards of the deal tell layouts apart. Without past moves, some cards may be gone.
  const isComplete = Boolean(game?.past);
  const deal = saved.past[0]?.board ?? saved.board;
  const fits = [deal, saved.board].every((board) => board?.length === level.cards.length)
    && deal.every((card, i) => (card === null && !isComplete) || (isItem(card) || card === MIRROR ? card : undefined) === itemOf(level.cards[i]));
  return fits ? { ...saved, level, covers: coveredBy(level.cards) } : null;
}

const isCount = (value) => Number.isInteger(value) && value >= 0;

/** Whether the tasks done belong to an existing scene, each once. */
const isAlbum = (scene, done) => Boolean(SCENES[scene]) && new Set(done).size === done.length
  && done.every((task) => SCENES[scene].tasks[task]);

const isCollection = (stickers) => new Set(stickers).size === stickers.length
  && stickers.every((owned) => STICKERS.some(({ id }) => id === owned));

/**
 * Loads the saved progress, or starts anew if there is none that can be used.
 * Without sticker packs in the save, each level won gets one.
 * A game that does not fit its layout is dropped, and what entering it cost is returned.
 */
export function load(store = browserStore()) {
  try {
    const { version, game, ...saved } = JSON.parse(readSave(store) ?? 'null');
    const progress = { ...newProgress(), packs: saved.level, ...saved };
    const { level, stars, coins, scene, done, gift, packs, tokens, stickers } = progress;
    if (version !== VERSION || ![saved.level, saved.stars, saved.coins, packs, tokens, gift.day].every(isCount)
      || !GIFTS[gift.day] || !isAlbum(scene, done) || !isCollection(stickers)) return newProgress();
    const restored = restore(game, layoutOf(level));
    const refund = !restored && game?.multiplier ? entryCost(level, game.multiplier) : 0;
    return { level, stars, coins: coins + refund, scene, done, gift, packs, tokens, stickers, game: restored };
  } catch {
    return newProgress();
  }
}
