import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDeck, seededRng } from '../src/deck.js';
import { canPlay, createGame, draw, isLost, isOpen, isWon, matches, play, undo } from '../src/game.js';
import { LEVELS } from '../src/levels.js';

/** Two cards side by side, over a third. */
const LEVEL = { name: 'Test', stock: 2, cards: [{ x: 0.5, y: 0 }, { x: 0, y: 0.7 }, { x: 1, y: 0.7 }] };

/** A game with chosen cards: the board, the current card, then the draw pile in the order drawn. */
const gameWith = (board, current, stock) => createGame({ level: LEVEL, deck: [...board, current, ...stock] });
const snapshot = ({ past, ...state }) => structuredClone(state);

test('cards match one rank apart in any suit, and aces match kings', () => {
  for (const pair of [['5H', '6H'], ['6S', '5D'], ['AS', '2C'], ['KD', 'AH'], ['AC', 'KS'], ['TC', 'JC']]) {
    assert.ok(matches(...pair), pair.join());
  }
  for (const pair of [['5H', '5S'], ['5H', '7H'], ['KD', '2D'], ['QD', 'AD']]) {
    assert.ok(!matches(...pair), pair.join());
  }
});

test('a deal uses each card once and leaves the rest out', () => {
  for (const level of LEVELS) {
    const game = createGame({ level, rng: seededRng(1) });
    assert.equal(game.board.length, level.cards.length);
    assert.equal(game.stock.length, level.stock);
    const dealt = [...game.board, game.current, ...game.stock];
    assert.equal(new Set(dealt).size, dealt.length);
    assert.ok(dealt.every((card) => makeDeck().includes(card)));
  }
});

test('a seed fixes the deal', () => {
  const deal = (seed) => createGame({ level: LEVELS[0], rng: seededRng(seed) });
  assert.deepEqual(deal(3), deal(3));
  assert.notDeepEqual(deal(3), deal(4));
});

test('playing an open, matching card makes it the current card', () => {
  const game = gameWith(['9H', '4S', '6D'], '5C', ['2H', '3H']);
  assert.ok(play(game, 1));
  assert.equal(game.current, '4S');
  assert.equal(game.board[1], null);
});

test('covered, unmatched and removed cards cannot be played', () => {
  const game = gameWith(['4H', '4S', '9D'], '5C', ['2H', '3H']);
  assert.ok(!isOpen(game, 0));
  for (const index of [0, 2]) {
    const before = snapshot(game);
    assert.ok(!canPlay(game, index));
    assert.ok(!play(game, index));
    assert.deepEqual(snapshot(game), before);
  }
  play(game, 1);
  assert.ok(!isOpen(game, 1));
  assert.ok(!play(game, 1));
});

test('a card opens once everything over it is gone', () => {
  const game = gameWith(['7H', '4S', '5D'], '5C', ['2H', '3H']);
  play(game, 1);
  assert.ok(!isOpen(game, 0));
  play(game, 2);
  assert.ok(isOpen(game, 0));
});

test('drawing replaces the current card until the draw pile is empty', () => {
  const game = gameWith(['9H', '9S', '9D'], '5C', ['2H', '3H']);
  assert.ok(draw(game));
  assert.equal(game.current, '2H');
  assert.ok(draw(game));
  assert.equal(game.current, '3H');
  assert.ok(!draw(game));
  assert.equal(game.current, '3H');
});

test('clearing the board wins, even with an empty draw pile', () => {
  const game = gameWith(['7H', '5D', '6D'], '3C', ['2H', '4H']);
  draw(game);
  draw(game);
  for (const index of [1, 2]) assert.ok(play(game, index));
  assert.ok(!isWon(game));
  assert.ok(play(game, 0));
  assert.ok(isWon(game));
  assert.ok(!isLost(game));
});

test('the game is lost with an empty draw pile and no match', () => {
  const game = gameWith(['4D', '9S', '9D'], '5C', ['2H', '3H']);
  assert.ok(!isLost(game));
  draw(game);
  assert.ok(!isLost(game));
  draw(game);
  assert.ok(isLost(game), 'the covered 4 does not count as a match');
});

test('nothing can be drawn after winning', () => {
  const game = gameWith(['7H', '5D', '6D'], '4C', ['2H', '4H']);
  for (const index of [1, 2, 0]) play(game, index);
  assert.ok(!draw(game));
});

test('undo steps back through plays and draws to the deal', () => {
  const game = gameWith(['7H', '4S', '9D'], '5C', ['2H', '3H']);
  const states = [snapshot(game)];
  play(game, 1);
  states.push(snapshot(game));
  draw(game);
  assert.ok(undo(game));
  assert.deepEqual(snapshot(game), states[1]);
  assert.ok(undo(game));
  assert.deepEqual(snapshot(game), states[0]);
  assert.ok(!undo(game));
});
