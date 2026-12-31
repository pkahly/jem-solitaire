import test from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../src/deck.js';
import { entryCost, payout, PRACTICE_COINS, SCENE_COINS, START_COINS } from '../src/economy.js';
import { draw, isWon, itemOf, play, undo } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import {
  buySticker, canClaimGift, canDoTask, canEnter, claimGift, openPack, doTask, enter, giveUp, hasNextScene, isSceneDone, layoutOf, load, newProgress, nextScene, record, save,
} from '../src/progress.js';
import { GIFTS } from '../src/gifts.js';
import { SCENES } from '../src/scenes.js';
import { PACK_SIZE, priceOf, SET_COINS, SETS, STICKERS } from '../src/stickers.js';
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
  assert.deepEqual(newProgress(), {
    level: 0, stars: 0, coins: START_COINS, scene: 0, done: [], gift: { day: 0, last: null }, packs: 0, tokens: 0, stickers: [], game: null,
  });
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

test('exactly enough coins enter a level, so practice is not offered', () => {
  const progress = { ...newProgress(), coins: entryCost(0, 1) };
  assert.ok(!canEnter(progress, 0));
  assert.ok(enter(progress, 1, rng()));
  assert.equal(progress.coins, 0);
});

test('winning earns a star, a sticker pack, the coins and the next level', () => {
  const progress = newProgress();
  enter(progress, 1, rng());
  const game = win(progress);
  assert.deepEqual(progress, { ...newProgress(), level: 1, stars: 1, packs: 1, coins: game.coins });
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
  const progress = { ...newProgress(), level: 40, stars: 40, coins: 0 };
  enter(progress, 0, rng());
  win(progress);
  assert.deepEqual(progress, { ...newProgress(), level: 40, stars: 40, coins: PRACTICE_COINS });
  assert.ok(canEnter(progress, 1));
});

test('giving up keeps the level and loses what it cost', () => {
  const progress = newProgress();
  enter(progress, 1, rng());
  giveUp(progress);
  assert.deepEqual(progress, { ...newProgress(), coins: START_COINS - entryCost(0, 1) });
});

test('progress and a level under way are saved and loaded', () => {
  const store = memoryStore();
  const progress = {
    level: 4, stars: 3, coins: 700, scene: 2, done: [1, 0], gift: { day: 3, last: '2026-12-30' }, packs: 2, tokens: 5, stickers: ['fox'], game: null,
  };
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
    '{"version":1,"level":-1,"stars":0,"coins":5}', '{"version":1,"level":1,"stars":0,"coins":"5"}',
    '{"version":1,"level":1,"stars":0,"coins":5,"scene":99,"done":[]}', '{"version":1,"level":1,"stars":0,"coins":5,"scene":0,"done":[9]}',
    '{"version":1,"level":1,"stars":0,"coins":5,"packs":-1}', '{"version":1,"level":1,"stars":0,"coins":5,"stickers":["nobody"]}',
    '{"version":1,"level":1,"stars":0,"coins":5,"stickers":["fox","fox"]}', '{"version":1,"level":1,"stars":0,"coins":5,"gift":{"day":"1","last":null}}',
    `{"version":1,"level":1,"stars":0,"coins":5,"gift":{"day":${GIFTS.length},"last":null}}`,
    '{"version":1,"level":1,"stars":0,"coins":5,"tokens":-1}', '{"version":1,"level":1,"stars":0,"coins":5,"scene":0,"done":[0,0]}']) {
    assert.deepEqual(load(memoryStore(content)), newProgress(), content);
  }
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.deepEqual(load(blocked), newProgress());
  save(newProgress(), blocked);
  assert.deepEqual(load(undefined), newProgress());
  save(newProgress(), undefined);
});

test('progress saved before there were scenes keeps its stars, and gets a sticker pack for each level won', () => {
  assert.deepEqual(load(memoryStore('{"version":1,"level":7,"stars":7,"coins":50,"game":null}')),
    { ...newProgress(), level: 7, stars: 7, coins: 50, packs: 7 });
});

test('a task costs stars and is done once', () => {
  const { cost } = SCENES[0].tasks[2];
  const progress = { ...newProgress(), stars: cost };
  assert.ok(doTask(progress, 2));
  assert.equal(progress.stars, 0);
  assert.deepEqual(progress.done, [2]);
  progress.stars = 10;
  assert.ok(!canDoTask(progress, 2));
  assert.ok(!doTask(progress, 2));
  assert.equal(progress.stars, 10);
});

test('a task needs enough stars', () => {
  const progress = { ...newProgress(), stars: SCENES[0].tasks[2].cost - 1 };
  assert.ok(!doTask(progress, 2));
  assert.deepEqual(progress.done, []);
});

test('the last task of a scene pays coins and opens the next scene', () => {
  const progress = { ...newProgress(), stars: 30 };
  assert.ok(!nextScene(progress));
  for (const i of SCENES[0].tasks.keys()) {
    assert.equal(progress.coins, START_COINS);
    assert.ok(!isSceneDone(progress));
    doTask(progress, i);
  }
  assert.ok(isSceneDone(progress));
  assert.equal(progress.coins, START_COINS + SCENE_COINS);
  assert.ok(nextScene(progress));
  assert.equal(progress.scene, 1);
  assert.deepEqual(progress.done, []);
});

test('the last scene stays restored', () => {
  const progress = { ...newProgress(), scene: SCENES.length - 1, stars: 30 };
  for (const i of SCENES.at(-1).tasks.keys()) doTask(progress, i);
  assert.ok(isSceneDone(progress) && !hasNextScene(progress));
  assert.ok(!nextScene(progress));
  assert.ok(isSceneDone(progress));
});

test('a saved game whose level has another layout by now returns what entering it cost', () => {
  const progress = { ...newProgress(), level: 3, coins: 5000 };
  enter(progress, 2, rng());
  const store = memoryStore(JSON.stringify({ version: 1, ...progress, game: { ...progress.game, board: ['5H'] } }));
  assert.deepEqual(load(store), { ...newProgress(), level: 3, coins: 5000 });
});

test('a saved game must have the special cards of its layout', () => {
  const level = LEVELS.findIndex(({ cards }) => cards.some(({ key }) => key));
  const progress = { ...newProgress(), level };
  enter(progress, 1, rng());
  const store = memoryStore();
  save(progress, store);
  assert.ok(load(store).game);
  progress.game.board = progress.game.board.map((card) => (card === 'key' ? '5H' : card));
  save(progress, store);
  assert.equal(load(store).game, null);
});

test('a level under way is not continued on another layout, however far it was played', () => {
  const layoutAt = (name) => LEVELS.findIndex((level) => level.name === name);
  // Both have 26 cards.
  const [from, to] = ['The Magpie’s Garden', 'The Old Thicket'].map(layoutAt);
  assert.equal(LEVELS[from].cards.length, LEVELS[to].cards.length);
  const progress = { ...newProgress(), level: from, coins: 5000 };
  enter(progress, 1, rng());
  const { game } = progress;
  for (const index of [undefined, ...solve(game)]) {
    if (index === null) draw(game);
    else if (index !== undefined) play(game, index);
    if (isWon(game)) break;
    const store = memoryStore();
    save({ ...progress, level: to }, store);
    assert.equal(load(store).game, null, `${game.past.length} moves`);
    save(progress, store);
    assert.ok(load(store).game, `${game.past.length} moves on its own layout`);
  }
});

test('layouts differ in where their special cards start, which tells saved games apart', () => {
  const starts = LEVELS.map(({ cards }) => JSON.stringify(cards.map((card) => itemOf(card) ?? null)));
  assert.equal(new Set(starts).size, LEVELS.length);
});

test('a level saved without moves to take back, flowers, a magpie or mirrors can be continued', () => {
  const progress = newProgress();
  enter(progress, 1, rng());
  const { past, undos, flowers, magpie, mirror, ...game } = progress.game;
  const store = memoryStore(JSON.stringify({ version: 1, ...progress, game }));
  assert.deepEqual(load(store), progress);
});

test('moves saved without the card beneath the current one can be taken back', () => {
  const progress = newProgress();
  enter(progress, 1, rng());
  draw(progress.game);
  const { previous, past: [{ previous: _, ...state }], ...game } = progress.game;
  const store = memoryStore(JSON.stringify({ version: 1, ...progress, game: { ...game, past: [state] } }));
  const loaded = load(store).game;
  assert.ok(undo(loaded));
  assert.equal(loaded.previous, null);
  assert.equal(loaded.current, state.current);
});

test('coins earned outside a level under way last, even after an undo', () => {
  const progress = { ...newProgress(), stars: 30 };
  enter(progress, 1, rng());
  draw(progress.game);
  record(progress);
  const before = progress.coins;
  for (const i of SCENES[0].tasks.keys()) doTask(progress, i);
  assert.equal(progress.coins, before + SCENE_COINS);
  undo(progress.game);
  record(progress);
  assert.equal(progress.coins, before + SCENE_COINS);
});

test('a gift can be claimed once a day, and a missed day does not matter', () => {
  const progress = newProgress();
  assert.ok(claimGift(progress, '2026-12-30'));
  assert.equal(progress.coins, START_COINS + GIFTS[0].coins);
  assert.ok(!canClaimGift(progress, '2026-12-30'));
  assert.ok(!claimGift(progress, '2026-12-30'));
  assert.ok(claimGift(progress, '2027-01-05'));
  assert.equal(progress.coins, START_COINS + GIFTS[0].coins + GIFTS[1].coins);
  assert.deepEqual(progress.gift, { day: 2, last: '2027-01-05' });
});

test('gifts start over after the last, and include sticker packs', () => {
  const progress = newProgress();
  const sum = (key) => GIFTS.reduce((total, gift) => total + (gift[key] ?? 0), 0);
  GIFTS.forEach((_, i) => claimGift(progress, `2027-01-0${i + 1}`));
  assert.equal(progress.gift.day, 0);
  assert.equal(progress.packs, sum('packs'));
  assert.equal(progress.coins, START_COINS + sum('coins'));
});

test('a pack has new stickers, or duplicates that become tokens', () => {
  const progress = { ...newProgress(), packs: 2 };
  const first = openPack(progress, rng());
  assert.equal(first.length, PACK_SIZE);
  assert.equal(progress.packs, 1);
  assert.deepEqual(progress.stickers, [...new Set(first.map(({ sticker }) => sticker.id))]);
  progress.stickers = STICKERS.map(({ id }) => id);
  const { tokens, coins } = progress;
  const second = openPack(progress, rng());
  assert.ok(second.every(({ isNew }) => !isNew));
  assert.equal(progress.tokens, tokens + second.reduce((sum, { sticker }) => sum + sticker.rarity, 0));
  assert.equal(progress.coins, coins);
  assert.equal(openPack(progress, rng()), null);
});

test('tokens buy a missing sticker, and completing a set pays coins', () => {
  const [last, ...others] = SETS[0].stickers;
  const progress = { ...newProgress(), stickers: others.map(({ id }) => id), tokens: priceOf(last) };
  assert.ok(!buySticker(progress, others[0]));
  assert.ok(buySticker(progress, last));
  assert.equal(progress.tokens, 0);
  assert.equal(progress.coins, START_COINS + SET_COINS);
  assert.ok(!buySticker({ ...newProgress(), tokens: priceOf(last) - 1 }, last));
});
