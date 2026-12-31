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
  makeSet('Travelers', { dust_bunny: 'Dust bunny', explorer: 'Explorer', bandit: 'Bandit', ranger: 'Ranger', smuggler: 'Smuggler', rook: 'Rook' }),
  makeSet('Spirits', { root_spirit: 'Root spirit', stone_face: 'Stone face', horned_cook: 'Horned cook', mushroom_spirit: 'Mushroom spirit', old_lady: 'Old lady', ember_spirit: 'Ember spirit' }),
  makeSet('Picnic', { apples: 'Apples', cheese: 'Cheese', waffle: 'Waffle', popcorn: 'Popcorn', pi: 'Pi pie', rainbow_ice: 'Rainbow ice' }),
  makeSet('Treasures', { conch: 'Conch', chocolate_hare: 'Chocolate hare', carved_cube: 'Carved cube', crown: 'Crown', sun_trophy: 'Sun trophy', gem_trophy: 'Gem trophy' }),
  makeSet('Orchard', { cherry: 'Cherry', lemon: 'Lemon', strawberry: 'Strawberry', plums: 'Plums', grapes: 'Grapes', pineapple: 'Pineapples' }),
  makeSet('Vegetables', { carrot: 'Carrot', tomato: 'Tomato', corn: 'Corn', pickle: 'Pickle', mushroom: 'Mushroom', pumpkin: 'Pumpkin' }),
  makeSet('Breakfast', { fried_eggs: 'Fried eggs', coffee: 'Coffee', pancakes: 'Pancakes', honey: 'Honey', crepes: 'Crêpes', berry_bowl: 'Berry bowl' }),
  makeSet('Spring Eggs', { blue_egg: 'Blue egg', mint_egg: 'Mint egg', red_egg: 'Red egg', violet_egg: 'Violet egg', striped_egg: 'Striped egg', gift_egg: 'Gift egg' }),
  makeSet('Winter', { ornament: 'Ornament', cracker: 'Cracker', ice_rock: 'Ice rock', present: 'Present', fir_tree: 'Fir tree', winter_yeti: 'Winter yeti' }),
  makeSet('Toy Box', { letter_block: 'Letter block', dice: 'Dice', toy_star: 'Star', big_die: 'Big die', golden_chick: 'Golden chick', play_cube: 'Play cube' }),
  makeSet('Clockwork', { tin_robot: 'Tin robot', wooden_cube: 'Wooden cube', clerk: 'Clerk', tool_seller: 'Tool seller', bartender: 'Bartender', spiky_beast: 'Spiky beast' }),
  makeSet('Jewels', { amber: 'Amber', sapphire: 'Sapphire', ruby: 'Ruby', moonstone: 'Moonstone', diamond: 'Diamond', pendant: 'Magic pendant' }),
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
