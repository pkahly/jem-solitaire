/** The daily gifts, in order. After the last they start over. */
export const GIFTS = [
  { coins: 100 }, { coins: 150 }, { coins: 100, packs: 1 }, { coins: 200 }, { coins: 250 }, { coins: 200, packs: 1 }, { coins: 400, packs: 2 },
];

/** The date on the player's clock, as year-month-day. */
export const dayOf = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  .map((part) => String(part).padStart(2, '0')).join('-');
