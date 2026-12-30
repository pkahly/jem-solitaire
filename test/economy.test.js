import test from 'node:test';
import assert from 'node:assert/strict';
import { payout, restockCost, undoCost, wildCost } from '../src/economy.js';

test('the first undo is free', () => {
  assert.equal(undoCost(0), 0);
  assert.ok(undoCost(1) > 0);
  assert.equal(undoCost(5), undoCost(1));
});

test('wild cards and restocks cost more each time', () => {
  for (const cost of [wildCost, restockCost]) {
    assert.ok(cost(0) > 0);
    assert.ok(cost(1) > cost(0));
    assert.ok(cost(2) > cost(1));
  }
});

test('each card left in the draw pile adds to the payout', () => {
  const { win, leftover, total } = payout(4);
  assert.ok(win > 0 && leftover > 0);
  assert.equal(total, win + leftover);
  assert.equal(leftover, 4 * payout(1).leftover);
  assert.equal(payout(0).leftover, 0);
});
