/**
 * Level layouts. Positions are in card widths, and later cards lie on top of earlier ones.
 * Special cards have one of these:
 * - `bonus`: adds this many cards to the draw pile once it is open
 * - `runner`: goes up (1) or down (-1) one rank with every move
 * - `key`: collected once it is open. `locked` cards wait for every key.
 * - `flower`: pays coins if it is cleared within this many moves of being open
 * - `magpie`: where the magpie starts, on an open card. It hops to another after this many moves, and the card under it cannot be played.
 * - `mirror`: shows the current card, but changes a moment after it, so a quick player can play it
 * - `jar`: collected once it is open. `thicket` cards wait for every jar.
 *
 * A streak of `length` cards earns the next of its rewards: `coins`, `card` for the draw pile, or `wild`.
 */
export const CARD_HEIGHT = 1.4;

const range = (count) => [...Array(count).keys()];

/** A row of cards side by side for each `[x, count]`. */
const row = (y, ...groups) => groups.flatMap(([x, count]) => range(count).map((i) => ({ x: x + i, y })));

/** A column of cards, each covering most of the one before. */
const column = (x, y, count) => range(count).map((i) => ({ x, y: y + i * 0.45 }));

/** Cards side by side from `x`, each covering part of the one before. A negative `step` goes left. */
const fan = (x, y, count, step) => range(count).map((i) => ({ x: x + i * step, y }));

/** Four cards in a square, with a fifth on top. */
const nest = (x, y) => [...row(y, [x, 2]), ...row(y + 0.8, [x, 2]), { x: x + 0.5, y: y + 0.4 }];

/** Makes the cards at some positions special. */
const mark = (marks, cards) => cards.map((card, i) => ({ ...card, ...marks[i] }));

const UP = { runner: 1 };
const DOWN = { runner: -1 };
const KEY = { key: true };
const LOCKED = { locked: true };
const JAR = { jar: true };
const MIRROR = { mirror: true };
const flower = (moves) => ({ flower: moves });
const magpie = (moves) => ({ magpie: moves });
const markAll = (special, cards) => cards.map((card) => ({ ...card, ...special }));

export const LEVELS = [
  {
    name: 'Twin Hills',
    stock: 25,
    streak: { length: 4, rewards: ['coins', 'card', 'wild'] },
    cards: mark({ 8: { bonus: 3 } }, [
      ...row(0, [1, 1], [4, 1]),
      ...row(0.65, [0.5, 2], [3.5, 2]),
      ...row(1.3, [0, 6]),
      ...row(1.95, [0.5, 5]),
      ...row(2.6, [1, 4]),
    ]),
  },
  {
    name: 'Dewdrop',
    stock: 16,
    streak: { length: 4, rewards: ['card', 'coins', 'wild'] },
    cards: mark({ 3: { bonus: 3 } }, [
      ...row(0, [1.5, 2]),
      ...row(0.6, [1, 3]),
      ...row(1.2, [0.5, 4]),
      ...row(1.8, [0, 5]),
      ...row(3.25, [0, 5]),
    ]),
  },
  {
    name: 'Tall Pines',
    stock: 19,
    streak: { length: 5, rewards: ['card', 'wild', 'coins'] },
    cards: mark({ 6: { bonus: 2 }, 17: { bonus: 2 } }, [
      ...column(0, 0.45, 4),
      ...column(1.25, 0, 6),
      ...column(2.5, 0.45, 5),
      ...column(3.75, 0, 6),
      ...column(5, 0.45, 4),
    ]),
  },
  {
    name: 'Leaping Hares',
    stock: 25,
    streak: { length: 4, rewards: ['card', 'coins', 'wild'] },
    cards: mark({ 1: UP, 5: { bonus: 2 }, 10: UP, 12: DOWN }, [
      ...row(0, [0.5, 1], [2.5, 1], [4.5, 1]),
      ...row(0.6, [0, 6]),
      ...row(1.2, [0.5, 5]),
      ...row(1.8, [0, 6]),
    ]),
  },
  {
    name: 'Stepping Stones',
    stock: 12,
    streak: { length: 4, rewards: ['coins', 'card', 'wild'] },
    cards: mark({ 1: { bonus: 3 } }, [
      ...row(0, [0.5, 1], [2.75, 1], [5, 1]),
      ...row(0.7, [0, 2], [2.25, 2], [4.5, 2]),
      ...row(2.35, [0, 2], [2.25, 2], [4.5, 2]),
      ...row(3.05, [0.5, 1], [2.75, 1], [5, 1]),
    ]),
  },
  {
    name: 'Fern Fans',
    stock: 14,
    streak: { length: 5, rewards: ['wild', 'card', 'coins'] },
    cards: mark({ 1: { bonus: 2 }, 13: { bonus: 3 } }, [0, 1.5, 3].flatMap((y) => [...fan(0, y, 4, 0.7), ...fan(5.2, y, 4, -0.7)])),
  },
  {
    name: 'Garden Gate',
    stock: 23,
    streak: { length: 4, rewards: ['wild', 'card', 'coins'] },
    cards: mark({ 0: KEY, 3: KEY, 7: { bonus: 3 } }, [
      ...column(0, 0, 3),
      ...column(5, 0, 3),
      ...row(0, [1.5, 3]),
      ...row(0.6, [1, 4]),
      ...row(1.2, [1.5, 3]),
      ...markAll(LOCKED, row(1.8, [1, 4])),
      ...row(3.25, [0, 6]),
    ]),
  },
  {
    name: 'Stone Arch',
    stock: 22,
    streak: { length: 4, rewards: ['card', 'coins', 'wild'] },
    cards: mark({ 2: { bonus: 3 } }, [
      ...row(0, [1, 4]),
      ...row(0.6, [0.5, 5]),
      ...row(1.2, [0, 2], [4, 2]),
      ...row(1.8, [0.5, 1], [4.5, 1]),
      ...row(2.4, [0, 2], [4, 2]),
    ]),
  },
  {
    name: 'Two Rivers',
    stock: 11,
    streak: { length: 5, rewards: ['card', 'coins', 'wild'] },
    cards: mark({ 2: { bonus: 2 }, 13: { bonus: 3 } }, [
      ...row(0, [0.5, 5]),
      ...row(0.7, [0, 6]),
      ...row(2.4, [0.5, 5]),
      ...row(3.1, [0, 6]),
    ]),
  },
  {
    name: 'Firefly Thicket',
    stock: 20,
    streak: { length: 4, rewards: ['coins', 'card', 'wild'] },
    cards: mark({ 0: JAR, 3: JAR, 7: { bonus: 3 }, 16: JAR }, [
      ...column(0, 0, 3),
      ...column(5, 0, 3),
      ...markAll({ thicket: true }, [...row(0, [1.5, 3]), ...row(0.6, [1, 4]), ...row(1.2, [1.5, 3])]),
      { x: 2.5, y: 2.85 },
      ...row(3.25, [0, 6]),
    ]),
  },
  {
    name: 'The Big Spruce',
    stock: 22,
    streak: { length: 4, rewards: ['wild', 'coins', 'card'] },
    cards: mark({ 4: { bonus: 3 } }, range(6).flatMap((i) => row(i * 0.6, [2.5 - i / 2, i + 1]))),
  },
  {
    name: 'Beehive',
    stock: 24,
    streak: { length: 4, rewards: ['card', 'wild', 'coins'] },
    cards: mark({ 6: { bonus: 2 }, 11: { bonus: 2 } }, [
      ...row(0, [1, 4]),
      ...row(0.6, [0.5, 5]),
      ...row(1.2, [0, 6]),
      ...row(1.8, [0.5, 5]),
      ...row(2.4, [1, 4]),
    ]),
  },
  {
    name: 'Six Nests',
    stock: 12,
    streak: { length: 5, rewards: ['coins', 'wild', 'card'] },
    cards: mark({ 5: { bonus: 3 }, 20: { bonus: 3 } }, [0, 2.4].flatMap((y) => [0, 2.25, 4.5].flatMap((x) => nest(x, y)))),
  },
  {
    name: 'Hare Crossing',
    stock: 16,
    streak: { length: 5, rewards: ['card', 'wild', 'coins'] },
    cards: mark({ 1: UP, 2: DOWN, 5: { bonus: 3 }, 8: UP, 11: DOWN }, [
      ...row(0, [0, 2], [4, 2]),
      ...row(0.6, [0.5, 1], [2.5, 1], [4.5, 1]),
      ...row(1.2, [0, 6]),
      ...row(2.65, [0.5, 5]),
      ...row(3.25, [0, 6]),
    ]),
  },
  {
    name: 'Locked Orchard',
    stock: 14,
    streak: { length: 5, rewards: ['wild', 'coins', 'card'] },
    cards: mark({ 0: KEY, 9: LOCKED, 11: { bonus: 3 }, 15: KEY, 24: LOCKED }, [0, 2.4].flatMap((y) => [0, 2.25, 4.5].flatMap((x) => nest(x, y)))),
  },
  {
    name: 'The Old Thicket',
    stock: 22,
    streak: { length: 4, rewards: ['card', 'wild', 'coins'] },
    cards: mark({ 1: { bonus: 3 }, 10: JAR, 11: LOCKED, 12: JAR, 13: JAR, 14: LOCKED, 17: KEY, 20: UP, 25: DOWN }, [
      ...markAll({ thicket: true }, [...row(0, [1, 4]), ...row(0.6, [0.5, 5])]),
      ...row(2.2, [0, 6]),
      ...row(2.75, [0.5, 5]),
      ...row(3.25, [0, 6]),
    ]),
  },
  {
    name: 'Wildflower Hollow',
    stock: 15,
    streak: { length: 4, rewards: ['coins', 'card', 'wild'] },
    cards: mark({ 2: { bonus: 3 }, 8: flower(4), 11: flower(3), 14: flower(5), 16: flower(4), 21: flower(3) }, [
      ...row(0, [0, 6]),
      ...row(0.6, [0.5, 5]),
      ...row(1.2, [1, 4]),
      ...row(2.65, [1, 4]),
      ...row(3.25, [0.5, 5]),
    ]),
  },
  {
    name: 'Magpie Peaks',
    stock: 20,
    streak: { length: 4, rewards: ['card', 'wild', 'coins'] },
    cards: mark({ 1: { bonus: 3 }, 17: magpie(3) }, [
      ...[0, 3.25].flatMap((x) => [...row(0, [x + 1, 1]), ...row(0.6, [x + 0.5, 2]), ...row(1.2, [x, 3])]),
      ...row(2.7, [0.6, 5]),
      ...row(3.3, [0.1, 6]),
    ]),
  },
  {
    name: 'Flower Beds',
    stock: 18,
    streak: { length: 5, rewards: ['wild', 'coins', 'card'] },
    cards: mark({ 1: { bonus: 2 }, 3: flower(4), 6: UP, 9: { bonus: 2 }, 11: flower(3), 14: DOWN, 19: flower(5), 23: flower(3) }, [
      ...[0, 1.6, 3.2].flatMap((y) => [...fan(0, y, 4, 0.55), ...fan(5.2, y, 4, -0.55)]),
    ]),
  },
  {
    name: 'The Magpie’s Garden',
    stock: 22,
    streak: { length: 4, rewards: ['card', 'coins', 'wild'] },
    cards: mark({ 0: { bonus: 3 }, 3: flower(4), 9: magpie(3), 12: flower(4), 16: flower(4), 21: { bonus: 2 }, 25: flower(3) }, [
      ...[0, 2.4].flatMap((y) => [0, 4.5].flatMap((x) => nest(x, y))),
      ...column(2.75, 0.6, 6),
    ]),
  },
  {
    name: 'Mirror Pond',
    stock: 14,
    streak: { length: 4, rewards: ['coins', 'wild', 'card'] },
    cards: mark({ 2: MIRROR, 5: { bonus: 3 }, 7: MIRROR, 17: MIRROR }, [
      ...row(0, [1, 4]),
      ...row(0.6, [0.5, 5]),
      ...row(1.2, [0, 6]),
      ...row(2.65, [0.5, 5]),
      ...row(3.25, [1, 4]),
    ]),
  },
  {
    name: 'Hall of Mirrors',
    stock: 18,
    streak: { length: 5, rewards: ['card', 'coins', 'wild'] },
    cards: mark({ 1: { bonus: 2 }, 3: MIRROR, 8: MIRROR, 14: DOWN, 18: MIRROR, 21: UP, 22: { bonus: 2 }, 23: MIRROR }, [
      ...column(0, 0, 5),
      ...column(1.1, 1.1, 5),
      ...column(2.2, 0, 5),
      ...column(3.3, 1.1, 5),
      ...column(4.4, 0, 5),
      ...column(5.5, 1.1, 5),
    ]),
  },
  {
    name: 'Frosted Windows',
    stock: 13,
    streak: { length: 4, rewards: ['wild', 'card', 'coins'] },
    cards: mark({ 1: KEY, 6: MIRROR, 11: { bonus: 3 }, 13: LOCKED, 16: MIRROR, 20: LOCKED }, [
      ...[0, 2.4].flatMap((y) => [0, 3.5].flatMap((x) => [...row(y, [x, 3]), ...row(y + 0.8, [x + 0.5, 2])])),
      { x: 2.75, y: 1.6 },
    ]),
  },
  {
    name: 'The Enchanted Mirror',
    stock: 17,
    streak: { length: 4, rewards: ['card', 'wild', 'coins'] },
    cards: mark({ 1: MIRROR, 4: { bonus: 3 }, 6: flower(4), 12: flower(3), 16: MIRROR, 20: flower(4), 22: magpie(3) }, [
      ...row(0, [0, 2], [2.5, 1], [4, 2]),
      ...row(0.6, [0.5, 1], [2, 2], [4.5, 1]),
      ...row(1.2, [0, 2], [2.5, 1], [4, 2]),
      ...row(2.7, [0.5, 5]),
      ...row(3.3, [0, 6]),
    ]),
  },
];

const EPSILON = 1e-6;
const overlaps = (a, b) => Math.abs(a.x - b.x) < 1 - EPSILON && Math.abs(a.y - b.y) < CARD_HEIGHT - EPSILON;

/** What some cards wait for, besides the cards lying on them. */
const WAITS = { locked: 'key', thicket: 'jar' };

/** Lists, for each card, the positions of the cards to clear before it opens. */
export const coveredBy = (cards) => cards.map((card, i) => cards.flatMap((other, j) => {
  const waits = Object.entries(WAITS).some(([waiting, item]) => card[waiting] && other[item]);
  return waits || (j > i && overlaps(card, other)) ? [j] : [];
}));

export const sizeOf = (cards) => ({
  width: Math.max(...cards.map(({ x }) => x)) + 1,
  height: Math.max(...cards.map(({ y }) => y)) + CARD_HEIGHT,
});
