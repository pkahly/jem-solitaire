import test from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../src/deck.js';
import { entryCost, payout, PRACTICE_COINS, START_COINS } from '../src/economy.js';
import { draw, isWon, play } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { canEnter, enter, giveUp, layoutOf, load, newProgress, record, save } from '../src/progress.js';
import { solve } from '../src/solver.js';

const rng = () => seededRng(1);

function memoryStore(content) {
  const items = new Map(content === undefined ? [] : [['jem-solitaire', content]]);
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
}

function win(progress) {
  const { game } = progress;
  for (const index of solve(game)) {
    if (index === null) draw(game);
    else play(game, index);
  }
  assert.ok(isWon(game));
  record(progress);
  return game;
}

test('a new player starts at the first level with coins and no stars', () => {
  assert.deepEqual(newProgress(), { level: 0, stars: 0, coins: START_COINS, game: null });
});

test('layouts repeat after the last', () => {
  assert.equal(layoutOf(0), LEVELS[0]);
  assert.equal(layoutOf(LEVELS.length + 1), LEVELS[1]);
});

test('entering a level costs coins, in proportion to the multiplier', () => {
  const progress = newProgress();
  assert.ok(enter(progress, 2, rng()));
  const left = START_COINS - entryCost(0, 2);
  assert.equal(progress.coins, left);
  assert.equal(progress.game.coins, left);
  assert.equal(progress.game.multiplier, 2);
  assert.equal(progress.game.level, LEVELS[0]);
});

test('a level that costs too much cannot be entered', () => {
  const progress = { ...newProgress(), coins: entryCost(0, 2) - 1 };
  assert.ok(canEnter(progress, 1) && !canEnter(progress, 2));
  assert.ok(!enter(progress, 2, rng()));
  assert.equal(progress.game, null);
  assert.equal(progress.coins, entryCost(0, 2) - 1);
});

test('winning earns a star, the coins and the next level', () => {
  const progress = newProgress();
  enter(progress, 1, rng());
  const game = win(progress);
  assert.deepEqual(progress, { level: 1, stars: 1, coins: game.coins, game: null });
  assert.ok(game.coins >= START_COINS - entryCost(0, 1) + payout(0, 1).total);
});

test('practice is only for players who cannot pay, and is free', () => {
  assert.ok(!canEnter(newProgress(), 0));
  const progress = { ...newProgress(), coins: 10 };
  assert.ok(canEnter(progress, 0));
  assert.ok(enter(progress, 0, rng()));
  assert.equal(progress.coins, 10);
});

test('winning in practice earns enough to enter the level, but no star', () => {
  const progress = { level: 40, stars: 40, coins: 0, game: null };
  enter(progress, 0, rng());
  win(progress);
  assert.deepEqual(progress, { level: 40, stars: 40, coins: PRACTICE_COINS, game: null });
  assert.ok(canEnter(progress, 1));
});

test('giving up keeps the level and loses what it cost', () => {
  const progress = newProgress();
  enter(progress, 1, rng());
  giveUp(progress);
  assert.deepEqual(progress, { level: 0, stars: 0, coins: START_COINS - entryCost(0, 1), game: null });
});

test('progress and a level under way are saved and loaded', () => {
  const store = memoryStore();
  const progress = { level: 4, stars: 3, coins: 700, game: null };
  save(progress, store);
  assert.deepEqual(load(store), progress);
  enter(progress, 1, rng());
  draw(progress.game);
  record(progress);
  save(progress, store);
  assert.deepEqual(load(store), progress);
});

test('missing, broken or unusable saves start a new game', () => {
  for (const content of [undefined, '', '{', 'null', '[]', '{"version":1}', '{"version":99,"level":1,"stars":1,"coins":5}',
    '{"version":1,"level":-1,"stars":0,"coins":5}', '{"version":1,"level":1,"stars":0,"coins":"5"}']) {
    assert.deepEqual(load(memoryStore(content)), newProgress(), content);
  }
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.deepEqual(load(blocked), newProgress());
  save(newProgress(), blocked);
  assert.deepEqual(load(undefined), newProgress());
  save(newProgress(), undefined);
});

test('a level under way that no longer fits its layout is dropped, but not the progress', () => {
  const store = memoryStore();
  const progress = newProgress();
  enter(progress, 1, rng());
  save({ ...progress, level: 1 }, store);
  assert.deepEqual(load(store), { ...progress, level: 1, game: null });
});
