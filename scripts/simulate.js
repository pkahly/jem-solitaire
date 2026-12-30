/**
 * Plays every layout many times without buying anything, to help set the draw piles and prices.
 * Usage: node scripts/simulate.js [seconds]
 */
import { seededRng } from '../src/deck.js';
import { entryCost } from '../src/economy.js';
import { canPlay, createGame, draw, isWon, play, playWild } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { solve } from '../src/solver.js';

/** How many cards ahead the careful player looks. */
const FORESIGHT = 4;
const seconds = Number(process.argv[2] ?? 20);
const rng = seededRng(1);

const playable = (game) => game.board.flatMap((_, i) => (canPlay(game, i) ? [i] : []));

/** The game after playing a card. */
function after(game, index) {
  const next = { ...game, past: [] };
  play(next, index);
  return next;
}

/** The length of the longest run of plays without drawing. */
function longestRun(game, depth) {
  if (depth === 0) return 0;
  return playable(game).reduce((best, i) => Math.max(best, 1 + longestRun(after(game, i), depth - 1)), 0);
}

const PLAYERS = {
  random: (game, options) => options[Math.floor(rng() * options.length)],
  careful(game, options) {
    const runs = options.map((i) => longestRun(after(game, i), FORESIGHT));
    return options[runs.indexOf(Math.max(...runs))];
  },
};

function playOut(game, choose) {
  while (!isWon(game)) {
    const options = playable(game);
    if (options.length > 0) play(game, choose(game, options));
    else if (game.stock.length === 0 && game.wilds > 0) playWild(game);
    else if (!draw(game)) return;
  }
}

const rows = LEVELS.map((level) => {
  const total = { deals: 0, solvable: 0, random: 0, careful: 0, left: 0, coins: 0 };
  const end = Date.now() + (seconds * 1000) / LEVELS.length;
  while (Date.now() < end) {
    const seed = Math.floor(rng() * 2 ** 32);
    const deal = () => createGame({ level, rng: seededRng(seed), coins: 0 });
    total.deals++;
    if (!solve(deal())) continue;
    total.solvable++;
    for (const [name, choose] of Object.entries(PLAYERS)) {
      const game = deal();
      playOut(game, choose);
      if (isWon(game)) total[name]++;
      if (name !== 'careful') continue;
      total.coins += game.coins;
      if (isWon(game)) total.left += game.stock.length;
    }
  }
  const percent = (part, whole) => `${Math.round((100 * part) / whole)}%`;
  return {
    layout: level.name,
    'draw pile': level.stock,
    deals: total.deals,
    solvable: percent(total.solvable, total.deals),
    'random wins': percent(total.random, total.solvable),
    'careful wins': percent(total.careful, total.solvable),
    'cards left': (total.left / total.careful).toFixed(1),
    'coins per game': Math.round(total.coins / total.solvable),
  };
});

console.table(rows);
console.log(`Entry costs ${entryCost(0, 1)} at first, and ${entryCost(29, 1)} at level 30.`);
