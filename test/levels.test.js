import test from 'node:test';
import assert from 'node:assert/strict';
import { coveredBy, LEVELS, sizeOf } from '../src/levels.js';

test('a card is covered by the later cards that overlap it', () => {
  const covers = coveredBy([{ x: 0.5, y: 0 }, { x: 0, y: 0.7 }, { x: 1, y: 0.7 }]);
  assert.deepEqual(covers, [[1, 2], [], []]);
});

test('cards that only touch do not cover each other', () => {
  assert.deepEqual(coveredBy([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1.4 }]), [[], [], []]);
});

test('a layout is as large as its cards reach', () => {
  assert.deepEqual(sizeOf([{ x: 0, y: 0 }, { x: 2.5, y: 0.6 }]), { width: 3.5, height: 2 });
});

test('there are ten layouts with different names', () => {
  assert.equal(LEVELS.length, 10);
  assert.equal(new Set(LEVELS.map(({ name }) => name)).size, 10);
});

for (const { name, cards, stock, streak } of LEVELS) {
  test(`${name} fits one deck and a phone's width`, () => {
    // The current card also comes from the deck. The solver stores the board in 30 bits.
    assert.ok(cards.filter(({ bonus }) => !bonus).length + stock + 1 <= 52);
    assert.ok(cards.length <= 30);
    assert.ok(sizeOf(cards).width <= 6.5);
    assert.ok(sizeOf(cards).height <= 4.7);
  });

  test(`${name} starts at the top left with some cards open and some covered`, () => {
    assert.equal(Math.min(...cards.map(({ x }) => x)), 0);
    assert.equal(Math.min(...cards.map(({ y }) => y)), 0);
    const open = coveredBy(cards).filter((covers) => covers.length === 0);
    assert.ok(open.length >= 3 && open.length < cards.length);
  });

  test(`${name} hides bonus cards under others and has a streak to fill`, () => {
    const covers = coveredBy(cards);
    const bonuses = cards.flatMap(({ bonus }, i) => (bonus ? [i] : []));
    assert.ok(bonuses.length > 0);
    for (const i of bonuses) assert.ok(covers[i].length > 0);
    assert.ok(streak.length >= 3 && streak.rewards.length > 0);
    for (const reward of streak.rewards) assert.ok(['coins', 'card', 'wild'].includes(reward));
  });
}
