/** What things cost and pay, in coins. */
export const START_COINS = 500;
export const STREAK_COINS = 50;
const WIN_COINS = 200;
const LEFTOVER_COINS = 25;

/** Costs depend on how many were already bought or used in the level. */
export const undoCost = (used) => (used === 0 ? 0 : 25);
export const wildCost = (bought) => 150 + 100 * bought;
export const restockCost = (bought) => 200 * 2 ** bought;

/** What winning pays, with a number of cards left in the draw pile. */
export function payout(cardsLeft) {
  const leftover = cardsLeft * LEFTOVER_COINS;
  return { win: WIN_COINS, leftover, total: WIN_COINS + leftover };
}
