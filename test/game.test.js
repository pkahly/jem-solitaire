import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDeck, seededRng } from '../src/deck.js';
import { flowerCoins, payout, restockCost, START_COINS, streakCoins, undoCost, wildCost } from '../src/economy.js';
import { canPlay, canUndo, createGame, draw, faceOf, isItem, isLost, isOpen, isStuck, isWon, matches, MIRROR, nextReward, play, playWild, reflect, restock, undo } from '../src/game.js';
import { LEVELS } from '../src/levels.js';

/** Two cards side by side, over a third. */
const LEVEL = { stock: 2, streak: { length: 9, rewards: ['coins'] }, cards: [{ x: 0.5, y: 0 }, { x: 0, y: 0.7 }, { x: 1, y: 0.7 }] };

/** A game with chosen cards: the board, the current card, then the draw pile in the order drawn. */
const gameWith = (board, current, stock, { spare = [], coins, multiplier, ...level } = {}) =>
  createGame({ level: { ...LEVEL, ...level }, deck: [...board, current, ...stock, ...spare], coins, multiplier });
const snapshot = ({ past, undos, ...state }) => structuredClone(state);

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
    const dealt = [...game.board.filter((card) => !isItem(card) && card !== MIRROR), game.current, ...game.stock];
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
    const before = structuredClone(game);
    assert.ok(!canPlay(game, index));
    assert.ok(!play(game, index));
    assert.deepEqual(structuredClone(game), before);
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

test('undo steps back through plays and draws, and costs coins after the first', () => {
  const game = gameWith(['7H', '4S', '9D'], '5C', ['2H', '3H']);
  const deal = snapshot(game);
  assert.ok(!canUndo(game));
  play(game, 1);
  const played = snapshot(game);
  draw(game);
  assert.ok(undo(game));
  assert.deepEqual(snapshot(game), played);
  assert.ok(undo(game));
  assert.deepEqual(snapshot(game), { ...deal, coins: START_COINS - undoCost(1) });
  assert.ok(!undo(game));
});

test('an undo that cannot be paid for does nothing', () => {
  const game = gameWith(['7H', '4S', '9D'], '5C', ['2H', '3H'], { coins: 0 });
  draw(game);
  draw(game);
  assert.ok(undo(game));
  assert.ok(!canUndo(game));
  assert.ok(!undo(game));
  assert.equal(game.current, '2H');
});

/** Five cards side by side that can be played from left to right. */
const ROW = { cards: [0, 1, 2, 3, 4].map((x) => ({ x, y: 0 })), spare: ['KS', 'QS', 'JS', 'TS', '9S', '8S'] };
const rowWith = (options) => gameWith(['6H', '7H', '8H', '9H', 'TH'], '5C', ['2H', '3H'], { ...ROW, ...options });

test('a full streak earns the next reward and starts over', () => {
  const game = rowWith({ streak: { length: 2, rewards: ['coins', 'card'] } });
  play(game, 0);
  assert.equal(game.streak, 1);
  assert.equal(game.coins, START_COINS);
  play(game, 1);
  assert.equal(game.streak, 0);
  assert.equal(game.coins, START_COINS + streakCoins(1));
  play(game, 2);
  play(game, 3);
  assert.deepEqual(game.stock, ['2H', '3H', 'KS']);
});

test('drawing ends the streak but keeps the place in the rewards', () => {
  const game = rowWith({ streak: { length: 2, rewards: ['coins', 'wild'] } });
  play(game, 0);
  play(game, 1);
  play(game, 2);
  draw(game);
  assert.equal(game.streak, 0);
  assert.equal(game.rewards, 1);
});

test('a wild card that was earned is played for free, matches anything and keeps the streak', () => {
  const game = rowWith({ streak: { length: 2, rewards: ['wild'] } });
  play(game, 0);
  play(game, 1);
  assert.equal(game.wilds, 1);
  play(game, 2);
  assert.ok(playWild(game));
  assert.equal(game.wilds, 0);
  assert.equal(game.coins, START_COINS);
  assert.equal(game.streak, 1);
  assert.ok(canPlay(game, 3) && canPlay(game, 4));
  assert.ok(play(game, 4));
  assert.equal(game.current, 'TH');
});

test('a wild card can be bought, for more each time', () => {
  const game = rowWith({ coins: wildCost(0) + wildCost(1) });
  assert.ok(playWild(game));
  assert.equal(game.coins, wildCost(1));
  assert.ok(!playWild(game), 'not on top of another');
  play(game, 4);
  assert.ok(playWild(game));
  assert.equal(game.coins, 0);
  play(game, 0);
  assert.ok(!playWild(game), 'not without coins');
});

test('a restock adds five cards, for more each time, and keeps the streak', () => {
  const game = rowWith({ spare: [...'KQJT987654'].map((rank) => `${rank}S`), coins: restockCost(0) + restockCost(1) });
  assert.ok(!restock(game), 'only once the draw pile is empty');
  draw(game);
  draw(game);
  game.streak = 1;
  assert.ok(restock(game));
  assert.deepEqual(game.stock, ['KS', 'QS', 'JS', 'TS', '9S']);
  assert.equal(game.coins, restockCost(1));
  assert.equal(game.streak, 1);
  while (draw(game));
  assert.ok(restock(game));
  assert.equal(game.coins, 0);
  while (draw(game));
  assert.ok(!restock(game), 'not without coins');
});

test('a wild card in hand keeps the game going', () => {
  const game = gameWith(['4D', '9S', '9D'], '5C', ['2H', '3H']);
  while (draw(game));
  assert.ok(isStuck(game) && isLost(game));
  game.wilds = 1;
  assert.ok(isStuck(game) && !isLost(game));
  playWild(game);
  assert.ok(!isStuck(game));
});

test('a bonus card adds its cards to the draw pile as soon as it is open', () => {
  // Bonus cards take no card from the deck. Clearing the first bonus opens the second.
  const cards = [{ x: 0, y: 0 }, { x: 0, y: 0.5, bonus: 1 }, { x: 0, y: 1, bonus: 2 }, { x: 0, y: 1.5 }];
  const game = gameWith(['7H', '6H'], '5C', ['2H', '3H'], { cards, spare: ['KS', 'QS', 'JS', 'TS'] });
  assert.deepEqual(game.board, ['7H', '+1', '+2', '6H']);
  assert.ok(!canPlay(game, 2));
  play(game, 3);
  assert.deepEqual(game.board, ['7H', null, null, null]);
  assert.deepEqual(game.stock, ['2H', '3H', 'KS', 'QS', 'JS']);
  play(game, 0);
  assert.ok(isWon(game));
});

test('the card under the current one is known after each move', () => {
  const game = rowWith();
  assert.equal(game.previous, null);
  for (const change of [() => play(game, 0), () => draw(game), () => playWild(game)]) {
    const { current } = game;
    assert.ok(change());
    assert.equal(game.previous, current);
  }
});

test('winning pays for the level and the cards left', () => {
  const game = gameWith(['7H', '5D', '6D'], '4C', ['2H', '4H']);
  for (const index of [1, 2, 0]) play(game, index);
  assert.equal(game.coins, START_COINS + payout(2, 1).total);
});

test('undo takes back rewards and refunds purchases', () => {
  const game = rowWith({ streak: { length: 1, rewards: ['card'] } });
  const deal = snapshot(game);
  play(game, 0);
  assert.equal(game.stock.length, 3);
  undo(game);
  assert.deepEqual(snapshot(game), deal);
  playWild(game);
  undo(game);
  assert.equal(game.coins, START_COINS - undoCost(1));
});

test('there are spare cards for every reward and several restocks', () => {
  for (const level of LEVELS) assert.ok(createGame({ level, rng: seededRng(1) }).spare.length >= 80);
});

test('the multiplier applies to coins from streaks and from winning', () => {
  const game = rowWith({ multiplier: 4, streak: { length: 5, rewards: ['coins'] } });
  for (let i = 0; i < 5; i++) play(game, i);
  assert.equal(game.coins, START_COINS + streakCoins(4) + payout(2, 4).total);
});

test('streaks in practice earn no coins', () => {
  const game = rowWith({ multiplier: 0, streak: { length: 1, rewards: ['coins', 'card'] } });
  assert.equal(nextReward(game), 'card');
  play(game, 0);
  play(game, 1);
  assert.equal(game.coins, START_COINS);
  assert.equal(game.stock.length, 4);
});

test('a win cannot be taken back', () => {
  const game = gameWith(['7H', '5D', '6D'], '4C', ['2H', '4H']);
  for (const index of [1, 2, 0]) play(game, index);
  assert.ok(!canUndo(game));
});

const RUNNERS = [{ x: 0, y: 0, runner: 1 }, { x: 2, y: 0, runner: -1 }, { x: 4, y: 0 }, { x: 6, y: 0 }];

test('runners go up or down one rank with every move, past the ace', () => {
  const game = gameWith(['QH', '2S', '6D', '9C'], '5C', ['JD', '3H'], { cards: RUNNERS, spare: ['4C'] });
  assert.ok(play(game, 2));
  assert.deepEqual(game.board, ['KH', 'AS', null, '9C']);
  draw(game);
  assert.deepEqual(game.board, ['AH', 'KS', null, '9C']);
  playWild(game);
  assert.deepEqual(game.board, ['2H', 'QS', null, '9C']);
});

test('a runner is played with the rank it shows, and undo returns its rank', () => {
  const game = gameWith(['4H', '2S', '6D', '9C'], '5C', [], { cards: RUNNERS });
  play(game, 2);
  assert.ok(play(game, 0));
  assert.equal(game.current, '5H');
  undo(game);
  undo(game);
  assert.deepEqual(game.board, ['4H', '2S', '6D', '9C']);
});

test('a lock opens with the last key', () => {
  const cards = [{ x: 0, y: 0, key: true }, { x: 0, y: 0.5 }, { x: 2, y: 0, key: true }, { x: 2, y: 0.5 }, { x: 4, y: 0, locked: true }];
  const game = gameWith(['6H', '7H', '8H'], '5C', [], { cards });
  assert.deepEqual(game.board, ['key', '6H', 'key', '7H', '8H']);
  play(game, 1);
  assert.deepEqual(game.board, [null, null, 'key', '7H', '8H']);
  assert.ok(!isOpen(game, 4));
  play(game, 3);
  assert.ok(isOpen(game, 4));
  assert.ok(play(game, 4) && isWon(game));
});

test('the thicket clears with the last jar, which can uncover a bonus card', () => {
  const cards = [{ x: 0, y: 0, jar: true }, { x: 0, y: 0.5 }, { x: 2, y: 0, thicket: true }, { x: 4, y: 0, bonus: 1, thicket: true }];
  const game = gameWith(['6H', '7H'], '5C', [], { cards, spare: ['9H'] });
  assert.ok(!isOpen(game, 2));
  play(game, 1);
  assert.ok(isOpen(game, 2));
  assert.deepEqual(game.board, [null, null, '7H', null]);
  assert.deepEqual(game.stock, ['9H']);
});

/** A flower under a card, and one beside it. The cards after them are played in order from a 5. */
const FLOWERS = [{ x: 0, y: 0, flower: 2 }, { x: 0, y: 0.5 }, { x: 2, y: 0, flower: 1 }, { x: 4, y: 0 }];

test('a flower counts down with every move once it is open, and pays if it is cleared in time', () => {
  const game = gameWith(['7H', '6H', '2S', '9S'], '5C', ['8D', '3D'], { cards: FLOWERS });
  assert.deepEqual(game.flowers, [2, 0, 1, 0]);
  play(game, 1);
  assert.deepEqual(game.flowers, [2, 0, 0, 0], 'the covered one waits, and the open one wilts');
  draw(game);
  assert.equal(game.flowers[0], 1);
  play(game, 0);
  assert.equal(game.coins, START_COINS + flowerCoins(1));
});

test('a wilted flower pays nothing, and undo revives it', () => {
  const game = gameWith(['7H', '6H', '2S', '9S'], '5C', ['3D', '8D'], { cards: FLOWERS });
  draw(game);
  assert.ok(play(game, 2));
  assert.equal(game.coins, START_COINS);
  undo(game);
  undo(game);
  assert.equal(game.flowers[2], 1);
});

test('undo takes back the coins of a flower', () => {
  const game = gameWith(['7H', '6H', '4S', '9S'], '5C', [], { cards: FLOWERS, multiplier: 2 });
  play(game, 2);
  assert.equal(game.coins, START_COINS + flowerCoins(2));
  undo(game);
  assert.equal(game.coins, START_COINS);
});

test('there are no flowers in practice', () => {
  assert.deepEqual(gameWith(['7H', '6H', '4S', '9S'], '5C', [], { cards: FLOWERS, multiplier: 0 }).flowers, [0, 0, 0, 0]);
});

/** Cards side by side, with a magpie on the first that hops every second move. */
const PERCHES = [{ x: 0, y: 0, magpie: 2 }, { x: 2, y: 0 }, { x: 4, y: 0 }, { x: 6, y: 0 }];

test('the card under the magpie is open, but cannot be played', () => {
  const game = gameWith(['6H', '4S', '9D', '9S'], '5C', [], { cards: PERCHES });
  assert.deepEqual(game.magpie, { at: 0, left: 2 });
  assert.ok(isOpen(game, 0) && !canPlay(game, 0) && !play(game, 0));
  assert.ok(canPlay(game, 1));
  playWild(game);
  assert.ok(!canPlay(game, 0), 'not even with a wild card');
});

test('the magpie hops to the next open card every few moves, and back to the first from the last', () => {
  const game = gameWith(['6H', '4S', '9D', '9S'], '5C', ['2H', '2S', '2D', '2C', 'KS'], { cards: PERCHES, stock: 5 });
  play(game, 1);
  assert.deepEqual(game.magpie, { at: 0, left: 1 });
  draw(game);
  assert.deepEqual(game.magpie, { at: 2, left: 2 });
  for (const at of [3, 0]) {
    draw(game);
    draw(game);
    assert.equal(game.magpie.at, at);
  }
  undo(game);
  assert.deepEqual(game.magpie, { at: 3, left: 1 });
});

test('the magpie flies away when no other card is open', () => {
  const game = gameWith(['6H', '4S'], '5C', ['5H'], { cards: PERCHES.slice(0, 2), stock: 1 });
  play(game, 1);
  assert.equal(game.magpie, null);
  draw(game);
  assert.ok(play(game, 0));
  assert.ok(isWon(game));
});

test('a flower does not wilt under the magpie', () => {
  const cards = [{ x: 0, y: 0, magpie: 2 }, { x: 2, y: 0, flower: 3 }, { x: 4, y: 0 }];
  const game = gameWith(['9H', '9S', '9D'], '5C', ['2H', '2S', '2D'], { cards, stock: 3 });
  draw(game);
  draw(game);
  assert.equal(game.magpie.at, 1);
  assert.equal(game.flowers[1], 1);
  draw(game);
  assert.equal(game.flowers[1], 1);
});

/** A mirror under a card, and another card. */
const MIRRORS = [{ x: 0, y: 0, mirror: true }, { x: 0, y: 0.5 }, { x: 2, y: 0 }];

test('a mirror shows the card that was current before, until it catches up', () => {
  const game = gameWith(['6H', '9S'], '5C', ['2H'], { cards: MIRRORS, stock: 1 });
  assert.deepEqual(game.board, [MIRROR, '6H', '9S']);
  play(game, 1);
  assert.equal(faceOf(game, 0), '5C');
  assert.ok(canPlay(game, 0), 'a quick player can clear it');
  assert.ok(reflect(game));
  assert.equal(faceOf(game, 0), '6H');
  assert.ok(!canPlay(game, 0));
  assert.ok(!reflect(game), 'it has caught up');
});

test('a mirror that is played becomes the current card', () => {
  const game = gameWith(['6H', '9S'], '5C', ['2H'], { cards: MIRRORS, stock: 1 });
  play(game, 1);
  assert.ok(play(game, 0));
  assert.equal(game.current, '5C');
  assert.equal(game.previous, '6H');
  assert.equal(game.board[0], null);
  undo(game);
  assert.equal(faceOf(game, 0), '5C');
});

test('a mirror does not copy a wild card', () => {
  const game = gameWith(['6H', '9S'], '5C', ['2H'], { cards: MIRRORS, stock: 1 });
  play(game, 1);
  playWild(game);
  assert.equal(faceOf(game, 0), '6H');
  assert.ok(!reflect(game));
  play(game, 2);
  assert.equal(faceOf(game, 0), '6H');
});

test('the game is stuck once a mirror that matched has caught up', () => {
  const game = gameWith(['6H', '9S'], '5C', [], { cards: MIRRORS, stock: 0 });
  play(game, 1);
  assert.ok(!isStuck(game));
  reflect(game);
  assert.ok(isStuck(game));
});
