import test from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../src/deck.js';
import { createGame, draw, isWon, play } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { dealWinnable, solve } from '../src/solver.js';

const LEVEL = { name: 'Test', stock: 2, cards: [{ x: 0.5, y: 0 }, { x: 0, y: 0.7 }, { x: 1, y: 0.7 }] };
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
