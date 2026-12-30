export const RANKS = [...'A23456789TJQK'];
export const SUITS = [...'SHDC'];
const RANK_NAMES = { A: 'ace', T: '10', J: 'jack', Q: 'queen', K: 'king' };
export const SUIT_NAMES = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };

export const makeDeck = () => SUITS.flatMap((suit) => RANKS.map((rank) => rank + suit));
export const rankName = (rank) => RANK_NAMES[rank] ?? rank;
export const cardName = ([rank, suit]) => `${rankName(rank)} of ${SUIT_NAMES[suit]}`;

/** Deterministic random source (mulberry32) for reproducible games. */
export function seededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Shuffles in place. */
export function shuffle(cards, rng) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
