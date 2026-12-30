/**
 * Level layouts. Positions are in card widths, and later cards lie on top of earlier ones.
 * A streak of `length` cards earns the next of its rewards: `coins`, `card` for the draw pile, or `wild`.
 */
export const CARD_HEIGHT = 1.4;

const range = (count) => [...Array(count).keys()];

/** A row of cards side by side for each `[x, count]`. */
const row = (y, ...groups) => groups.flatMap(([x, count]) => range(count).map((i) => ({ x: x + i, y })));

/** A column of cards, each covering most of the one before. */
const column = (x, y, count) => range(count).map((i) => ({ x, y: y + i * 0.45 }));

/** Turns the cards at some positions into bonus cards, given how many cards each adds. */
const withBonuses = (bonuses, cards) => cards.map((card, i) => (bonuses[i] ? { ...card, bonus: bonuses[i] } : card));

export const LEVELS = [
  {
    name: 'Twin Hills',
    stock: 22,
    streak: { length: 4, rewards: ['coins', 'card', 'wild'] },
    cards: withBonuses({ 8: 3 }, [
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
    cards: withBonuses({ 3: 3 }, [
      ...row(0, [1.5, 2]),
      ...row(0.6, [1, 3]),
      ...row(1.2, [0.5, 4]),
      ...row(1.8, [0, 5]),
      ...row(3.25, [0, 5]),
    ]),
  },
  {
    name: 'Tall Pines',
    stock: 18,
    streak: { length: 5, rewards: ['card', 'wild', 'coins'] },
    cards: withBonuses({ 6: 2, 17: 2 }, [
      ...column(0, 0.45, 4),
      ...column(1.25, 0, 6),
      ...column(2.5, 0.45, 5),
      ...column(3.75, 0, 6),
      ...column(5, 0.45, 4),
    ]),
  },
];

const EPSILON = 1e-6;
const overlaps = (a, b) => Math.abs(a.x - b.x) < 1 - EPSILON && Math.abs(a.y - b.y) < CARD_HEIGHT - EPSILON;

/** Lists, for each card, the positions of the cards lying on it. */
export const coveredBy = (cards) => cards.map((card, i) =>
  cards.flatMap((other, j) => (j > i && overlaps(card, other) ? [j] : [])));

export const sizeOf = (cards) => ({
  width: Math.max(...cards.map(({ x }) => x)) + 1,
  height: Math.max(...cards.map(({ y }) => y)) + CARD_HEIGHT,
});
