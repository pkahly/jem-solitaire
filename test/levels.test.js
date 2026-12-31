import test from 'node:test';
import assert from 'node:assert/strict';
import { itemOf } from '../src/game.js';
import { coveredBy, LEVELS, sizeOf } from '../src/levels.js';

test('a card is covered by the later cards that overlap it', () => {
  const covers = coveredBy([{ x: 0.5, y: 0 }, { x: 0, y: 0.7 }, { x: 1, y: 0.7 }]);
  assert.deepEqual(covers, [[1, 2], [], []]);
});

test('cards that only touch do not cover each other', () => {
  assert.deepEqual(coveredBy([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1.4 }]), [[], [], []]);
});

test('locked cards wait for every key, and cards in the thicket for every jar', () => {
  const cards = [{ x: 0, y: 0, key: true }, { x: 0, y: 0.5 }, { x: 2, y: 0, jar: true }, { x: 2, y: 0.5 },
    { x: 4, y: 0, locked: true }, { x: 6, y: 0, thicket: true }];
  assert.deepEqual(coveredBy(cards), [[1], [], [3], [], [0], [2]]);
});

test('a layout is as large as its cards reach', () => {
  assert.deepEqual(sizeOf([{ x: 0, y: 0 }, { x: 2.5, y: 0.6 }]), { width: 3.5, height: 2 });
});

test('special cards come one kind at a time, then together', () => {
  const uses = (mark) => LEVELS.flatMap(({ cards }, i) => (cards.some((card) => card[mark]) ? [i] : []));
  const marks = ['runner', 'locked', 'thicket', 'flower', 'magpie', 'mirror'];
  const firsts = marks.map((mark) => uses(mark)[0]);
  assert.ok(firsts[0] > 0);
  assert.deepEqual(firsts, [...new Set(firsts)].sort((a, b) => a - b));
  for (const mark of marks) assert.ok(uses(mark).length >= 2, mark);
  assert.ok(uses('runner').some((i) => uses('locked').includes(i) && uses('thicket').includes(i)));
  assert.ok(uses('flower').some((i) => uses('magpie').includes(i)));
  assert.ok(uses('mirror').some((i) => uses('magpie').includes(i) && uses('flower').includes(i)));
});

test('there are 24 layouts with different names', () => {
  assert.equal(LEVELS.length, 24);
  assert.equal(new Set(LEVELS.map(({ name }) => name)).size, 24);
});

for (const { name, cards, stock, streak } of LEVELS) {
  test(`${name} fits one deck and a phone's width`, () => {
    // The current card also comes from the deck. The solver stores the board in 30 bits.
    assert.ok(cards.filter((card) => !itemOf(card)).length + stock + 1 <= 52);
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

  test(`${name} hides its items under others and has a streak to fill`, () => {
    const covers = coveredBy(cards);
    const bonuses = cards.flatMap((card, i) => (itemOf(card) ? [i] : []));
    assert.ok(bonuses.length > 0);
    for (const i of bonuses) assert.ok(covers[i].length > 0);
    assert.ok(streak.length >= 3 && streak.rewards.length > 0);
    for (const reward of streak.rewards) assert.ok(['coins', 'card', 'wild'].includes(reward));
  });

  test(`${name} has flowers on plain cards, and at most one magpie, on an open card`, () => {
    const covers = coveredBy(cards);
    for (const card of cards.filter(({ flower }) => flower)) assert.ok(!itemOf(card) && !card.runner && !card.locked && !card.magpie);
    const perches = cards.flatMap((card, i) => (card.magpie ? [i] : []));
    assert.ok(perches.length <= 1);
    for (const i of perches) assert.ok(!itemOf(cards[i]) && covers[i].length === 0);
  });

  test(`${name} can be cleared card by card`, () => {
    const covers = coveredBy(cards);
    const left = new Set(cards.keys());
    let open;
    while ((open = [...left].filter((i) => covers[i].every((j) => !left.has(j)))).length > 0) open.forEach((i) => left.delete(i));
    assert.equal(left.size, 0);
    assert.equal(cards.some(({ locked }) => locked), cards.some(({ key }) => key));
    assert.equal(cards.some(({ thicket }) => thicket), cards.some(({ jar }) => jar));
  });
}

test('a saved board tells which layout it is from', () => {
  const boards = LEVELS.map(({ cards }) => cards.map((card) => itemOf(card) ?? '').join());
  assert.equal(new Set(boards).size, LEVELS.length);
});
