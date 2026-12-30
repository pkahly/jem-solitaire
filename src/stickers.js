/** The stickers to collect. Rarity goes from 1, common, to 5. */
const RARITIES = [1, 1, 2, 3, 4, 5];
/** How likely each rarity is, in percent. */
const CHANCES = { 1: 42, 2: 26, 3: 17, 4: 10, 5: 5 };

export const PACK_SIZE = 2;
/** What completing a set pays. */
export const SET_COINS = 500;

const makeSet = (name, stickers) => ({
  name,
  stickers: Object.entries(stickers).map(([id, sticker], i) => ({ id, name: sticker, rarity: RARITIES[i] })),
});

export const SETS = [
  makeSet('Woodland', { chick: 'Chick', piggy: 'Piglet', frog: 'Frog', fox: 'Fox', butterfly: 'Butterfly', sloth: 'Sloth' }),
  makeSet('Village', { cook: 'Cook', gnome: 'Gnome', greeter: 'Greeter', scarecrow: 'Scarecrow', crafter: 'Crafter', butler: 'Butler' }),
  makeSet('Wild', { cactus: 'Cactus', crab: 'Crab', squid: 'Squid', bat: 'Winged boar', bear: 'Bear', firefly: 'Firefly' }),
  makeSet('Far Lands', { rock: 'Old rock', snow_bear: 'Snow bear', yeti: 'Yeti', ghost: 'Ghost', phantom: 'Phantom', dragon_flower: 'Dragon flower' }),
];

export const STICKERS = SETS.flatMap(({ stickers }) => stickers);

/** What a missing sticker costs in tokens. A duplicate is worth its rarity. */
export const priceOf = ({ rarity }) => 8 * rarity;

export function drawSticker(rng) {
  let roll = rng() * 100;
  const rarity = Number(Object.keys(CHANCES).find((key) => (roll -= CHANCES[key]) < 0));
  const candidates = STICKERS.filter((sticker) => sticker.rarity === rarity);
  return candidates[Math.floor(rng() * candidates.length)];
}
