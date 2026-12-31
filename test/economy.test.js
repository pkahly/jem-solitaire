import test from 'node:test';
import assert from 'node:assert/strict';
import { entryCost, flowerCoins, payout, PRACTICE_COINS, restockCost, START_COINS, streakCoins, undoCost, wildCost } from '../src/economy.js';

test('the first undo is free', () => {
  assert.equal(undoCost(0), 0);
  assert.ok(undoCost(1) > 0);
  assert.equal(undoCost(5), undoCost(1));
});

test('a flower pays by the multiplier, and nothing in practice', () => {
  assert.ok(flowerCoins(1) > 0);
  assert.equal(flowerCoins(4), 4 * flowerCoins(1));
  assert.equal(flowerCoins(0), 0);
});

test('wild cards and restocks cost more each time', () => {
  for (const cost of [wildCost, restockCost]) {
    assert.ok(cost(0) > 0);
    assert.ok(cost(1) > cost(0));
    assert.ok(cost(2) > cost(1));
  }
});

test('buying a way out costs more than winning a level pays', () => {
  for (const cost of [wildCost, restockCost]) assert.ok(cost(0) > payout(0, 1).total);
  assert.ok(START_COINS >= entryCost(0, 1) + restockCost(0), 'a new player can try either');
});

test('each card left in the draw pile adds to the payout', () => {
  const { win, leftover, total } = payout(4, 1);
  assert.ok(win > 0 && leftover > 0);
  assert.equal(total, win + leftover);
  assert.equal(leftover, 4 * payout(1, 1).leftover);
  assert.equal(payout(0, 1).leftover, 0);
});

test('the multiplier scales the entry cost and the rewards', () => {
  for (const multiplier of [2, 4]) {
    assert.equal(entryCost(3, multiplier), multiplier * entryCost(3, 1));
    assert.equal(streakCoins(multiplier), multiplier * streakCoins(1));
    assert.equal(payout(3, multiplier).total, multiplier * payout(3, 1).total);
  }
});

test('entry costs grow, but stay below what practice or a win with a few cards left pays', () => {
  assert.ok(entryCost(10, 1) > entryCost(0, 1));
  for (const level of [0, 10, 100, 1000]) assert.ok(entryCost(level, 1) <= Math.min(PRACTICE_COINS, payout(2, 1).total));
  assert.ok(START_COINS >= 4 * entryCost(0, 1), 'a new player can try every multiplier');
  assert.equal(entryCost(0, 1), 150);
  assert.equal(entryCost(1000, 1), 240);
});

test('a win in practice pays a fixed amount', () => {
  assert.deepEqual(payout(7, 0), { win: PRACTICE_COINS, leftover: 0, total: PRACTICE_COINS });
});
