/** What things cost and pay, in coins. The multiplier is 0 in practice. */
export const START_COINS = 1000;
/** What a win in practice pays: enough to enter any level. */
export const PRACTICE_COINS = 240;
/** What completing a scene pays. */
export const SCENE_COINS = 300;
const STREAK_COINS = 50;
const FLOWER_COINS = 50;
const WIN_COINS = 200;
const LEFTOVER_COINS = 25;

/** Entering costs more in later levels, up to a limit. Levels count from 0. */
export const entryCost = (level, multiplier) => Math.min(150 + 3 * level, 240) * multiplier;

/** Costs depend on how many were already bought or used in the level. */
export const undoCost = (used) => (used === 0 ? 0 : 25);
export const wildCost = (bought) => 300 + 200 * bought;
export const restockCost = (bought) => 400 * 2 ** bought;

export const streakCoins = (multiplier) => STREAK_COINS * multiplier;

/** What clearing a flower before it wilts pays. */
export const flowerCoins = (multiplier) => FLOWER_COINS * multiplier;

/** What winning pays, with a number of cards left in the draw pile. */
export function payout(cardsLeft, multiplier) {
  if (multiplier === 0) return { win: PRACTICE_COINS, leftover: 0, total: PRACTICE_COINS };
  const win = WIN_COINS * multiplier;
  const leftover = cardsLeft * LEFTOVER_COINS * multiplier;
  return { win, leftover, total: win + leftover };
}
