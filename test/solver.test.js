import test from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../src/deck.js';
import { createGame, draw, isWon, play, playWild } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { dealWinnable, solve } from '../src/solver.js';

const LEVEL = { stock: 2, streak: { length: 9, rewards: ['coins'] }, cards: [{ x: 0.5, y: 0 }, { x: 0, y: 0.7 }, { x: 1, y: 0.7 }] };
const gameWith = (deck) => createGame({ level: LEVEL, deck });

/** Applies a solution: board positions to play, or null to draw. */
function follow(game, moves) {
  for (const move of moves) assert.ok(move === null ? draw(game) : play(game, move));
}

test('finds the plays and draws that win', () => {
  const game = gameWith(['7H', '5D', '6D', '3C', '2H', '4H']);
  const moves = solve(game);
  assert.deepEqual(moves, [null, null, 1, 2, 0]);
  follow(game, moves);
  assert.ok(isWon(game));
});

test('chooses the order of plays that wins', () => {
  // Playing the 6 first strands the 7.
  assert.deepEqual(solve(gameWith(['7H', '6D', '4D', '5C', '5H', '9H'])), [2, null, 1, 0]);
});

test('recognizes a deal that cannot be won', () => {
  assert.equal(solve(gameWith(['9H', '9S', '9D', '5C', '2H', '3H'])), null);
});

test('counts on the cards from bonus cards', () => {
  const cards = [{ x: 0, y: 0 }, { x: 0, y: 0.5, bonus: 1 }, { x: 0, y: 1 }];
  const deal = (spare) => createGame({ level: { ...LEVEL, stock: 0, cards }, deck: ['9H', '6H', '5C', spare] });
  assert.deepEqual(solve(deal('8S')), [2, null, 0]);
  assert.equal(solve(deal('2S')), null);
});

test('counts on runners changing with every move', () => {
  const cards = [{ x: 0, y: 0, runner: 1 }, { x: 2, y: 0 }];
  const deal = (runner) => createGame({ level: { ...LEVEL, stock: 0, cards }, deck: [runner, '6H', '5C'] });
  assert.deepEqual(solve(deal('4S')), [1, 0]);
  assert.equal(solve(deal('9S')), null);
});

test('counts on keys and jars to open cards', () => {
  const cards = [{ x: 0, y: 0, key: true }, { x: 0, y: 0.5 }, { x: 2, y: 0, locked: true }];
  assert.deepEqual(solve(createGame({ level: { ...LEVEL, stock: 0, cards }, deck: ['6H', '7S', '5C'] })), [1, 2]);
});

test('counts on the magpie to hop on or fly away', () => {
  const cards = [{ x: 0, y: 0, magpie: 1 }, { x: 2, y: 0 }, { x: 4, y: 0 }];
  const deal = (...board) => createGame({ level: { ...LEVEL, stock: 0, cards }, deck: [...board, '5C'] });
  assert.deepEqual(solve(deal('7H', '6H', '8S')), [1, 0, 2]);
  assert.equal(solve(deal('6H', '7H', '8S')), null, 'the only match is under the magpie');
});

test('counts on a quick player for mirrors', () => {
  const cards = [{ x: 0, y: 0, mirror: true }, { x: 0, y: 0.5 }, { x: 2, y: 0 }];
  const deal = (...board) => createGame({ level: { ...LEVEL, stock: 0, cards }, deck: [...board, '5C'] });
  assert.deepEqual(solve(deal('6H', '4S')), [1, 0, 2]);
  assert.equal(solve(deal('6H', '9S')), null);
});

test('solves on from a wild card', () => {
  const game = gameWith(['9H', '9S', '8D', '5C', '2H', '3H']);
  playWild(game);
  assert.deepEqual(solve(game), [1, 2, 0]);
});

test('solving leaves the game as it was', () => {
  const game = gameWith(['7H', '5D', '6D', '3C', '2H', '4H']);
  const before = structuredClone(game);
  solve(game);
  assert.deepEqual(game, before);
});

for (const level of LEVELS) {
  test(`${level.name} always deals a game that can be won`, () => {
    for (let seed = 1; seed <= 25; seed++) {
      const game = dealWinnable(level, seededRng(seed));
      follow(game, solve(game));
      assert.ok(isWon(game), `seed ${seed}`);
    }
  });
}
