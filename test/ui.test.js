import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { cardName, seededRng } from '../src/deck.js';
import { entryCost, payout, PRACTICE_COINS, restockCost, SCENE_COINS, START_COINS, undoCost, wildCost } from '../src/economy.js';
import { canPlay, draw, hasMatch, isOpen, isStuck, isWon, play, playWild, undo } from '../src/game.js';
import { GIFTS } from '../src/gifts.js';
import { LEVELS } from '../src/levels.js';
import { ALBUMS, SCENES } from '../src/scenes.js';
import { dealWinnable, solve } from '../src/solver.js';
import { cardAt, move, open, openHome, SCREENS, seedLostByDrawing } from './browser.js';

const text = (page, selector) => page.innerText(selector);
const coins = async (page) => Number(await text(page, '#coins'));
const currentLabel = (page) => page.getAttribute('#current', 'aria-label');

/** Finds a deal of the third level whose solution completes a streak. */
function seedWithReward() {
  for (let seed = 1; ; seed++) {
    const game = dealWinnable(LEVELS[2], seededRng(seed));
    for (const index of solve(game)) {
      if (index === null) draw(game);
      else play(game, index);
    }
    if (game.rewards > 0) return seed;
  }
}

/** Finds a deal, and moves in it, that end with an empty draw pile in a state that is `wanted`. */
function findEmptyPile(level, wanted) {
  for (let seed = 1; ; seed++) {
    const solution = solve(dealWinnable(LEVELS[level - 1], seededRng(seed)));
    for (let count = 0; count < solution.length; count++) {
      const game = dealWinnable(LEVELS[level - 1], seededRng(seed));
      const moves = solution.slice(0, count);
      for (const index of moves) {
        if (index === null) draw(game);
        else play(game, index);
      }
      while (draw(game)) moves.push(null);
      if (wanted(game)) return { seed, moves };
    }
  }
}

describe('the page', { concurrency: 4 }, () => {
  test('shows the deal: open cards by name, covered cards face down', async (t) => {
    const { page, errors, game } = await open(t);
    for (const [index, card] of game.board.entries()) {
      const button = page.locator(cardAt(index));
      assert.equal(await button.isEnabled(), isOpen(game, index));
      assert.equal(await button.getAttribute('aria-label'), isOpen(game, index) ? cardName(card) : 'face-down card');
    }
    assert.equal(await currentLabel(page), `Current card: ${cardName(game.current)}`);
    assert.equal(await page.innerText('#stock-count'), String(LEVELS[0].stock));
    assert.equal(await page.isEnabled('#undo'), false);
    assert.equal(await coins(page), START_COINS);
    assert.deepEqual(errors, []);
  });

  test('says nothing when no card matches but some are left to draw', async (t) => {
    const { page, game } = await open(t);
    while (hasMatch(game)) await move(page, game, null);
    assert.equal(await text(page, '#status'), '');
  });

  test('a card that does not match stays', async (t) => {
    const { page, game } = await open(t);
    const index = game.board.findIndex((_, i) => isOpen(game, i) && !canPlay(game, i));
    await page.click(cardAt(index));
    assert.ok(await page.isVisible(cardAt(index)));
    assert.equal(await currentLabel(page), `Current card: ${cardName(game.current)}`);
    assert.match(await page.innerText('#status'), /does not match/);
  });

  test('undo takes back a play and a draw', async (t) => {
    const { page, game } = await open(t);
    const start = await currentLabel(page);
    const [first] = solve(game);
    await move(page, game, first);
    await move(page, game, null);
    assert.equal(await currentLabel(page), `Current card: ${cardName(game.current)}`);
    await page.click('#undo');
    await page.click('#undo');
    assert.equal(await currentLabel(page), start);
    assert.equal(await page.locator('#board .card:visible').count(), LEVELS[0].cards.length);
    assert.equal(await page.isEnabled('#undo'), false);
  });

  for (const [i, { name }] of LEVELS.entries()) {
    test(`${name} can be played to a win, which leads on`, async (t) => {
      const { page, errors, game } = await open(t, { level: i + 1, hasTouch: true, isMobile: true });
      for (const index of solve(game)) await move(page, game, index);
      await page.locator('#result[open]').waitFor();
      assert.match(await text(page, '#result-title'), /cleared/i);
      assert.ok(isWon(game));
      assert.equal(await coins(page), game.coins);
      assert.match(await text(page, '#result-text'), new RegExp(`${payout(game.stock.length, 1).total}$`));
      await page.click('#finish');
      assert.equal(await text(page, '#home-coins'), String(game.coins));
      assert.equal(await text(page, '#stars'), String(i + 1));
      assert.match(await text(page, '#play'), new RegExp(`Level ${i + 2}$`));
      assert.deepEqual(errors, []);
    });
  }

  test('losing offers to buy a way out, to undo or to give up', async (t) => {
    const { page } = await open(t, { seed: seedLostByDrawing() });
    for (let i = 0; i < LEVELS[0].stock; i++) await page.click('#stock');
    await page.locator('#result[open]').waitFor();
    assert.match(await text(page, '#result-title'), /out of cards/i);
    assert.doesNotMatch(await text(page, '#result-text'), /wild/i);
    assert.equal(await page.isVisible('#keep-playing'), false);
    await page.click('#take-back');
    assert.equal(await page.isVisible('#result'), false);
    assert.equal(await page.innerText('#stock-count'), '1');
    await page.click('#stock');
    await page.locator('#result[open]').waitFor();
    assert.match(await text(page, '#take-back'), new RegExp(`${undoCost(1)}$`));
    await page.click('#give-up');
    assert.match(await text(page, '#play'), /^Play\s+Level 1$/);
    assert.equal(await text(page, '#home-coins'), String(START_COINS));
    assert.equal(await text(page, '#stars'), '0');
  });

  test('a player without coins can still take back a loss', async (t) => {
    const { page, game } = await open(t, { seed: seedLostByDrawing(), coins: 0 });
    while (game.stock.length > 0) await move(page, game, null);
    await page.locator('#result[open]').waitFor();
    for (const id of ['#restock', '#buy-wild']) assert.equal(await page.isEnabled(id), false, id);
    assert.ok(await page.isEnabled('#give-up'));
    await page.click('#take-back');
    assert.equal(await text(page, '#stock-count'), '1');
    assert.equal(await coins(page), 0);
  });

  test('running out of cards with a wild card in hand says so, and offers to play it', async (t) => {
    const { seed, moves } = findEmptyPile(6, (game) => game.wilds > 0 && isStuck(game));
    const { page, game } = await open(t, { level: 6, seed, coins: 0 });
    for (const index of moves) await move(page, game, index);
    await page.locator('#result[open]').waitFor();
    assert.match(await text(page, '#result-title'), /out of cards/i);
    assert.match(await text(page, '#result-text'), /you still have .*wild card/i);
    assert.match(await text(page, '#buy-wild'), /^play .*wild card$/i, 'without a price');
    await page.reload();
    await page.locator('#result[open]').waitFor();
    assert.equal(await page.isVisible('#keep-playing'), false);
    await page.keyboard.press('Escape');
    assert.match(await text(page, '#status'), /play your wild card/i);
    assert.equal(await page.getAttribute('#wild', 'aria-label'), `Play a wild card: ${game.wilds} left`);
    await page.click('#stock');
    await page.click('#buy-wild');
    assert.equal(await page.isVisible('#result'), false);
    assert.equal(await currentLabel(page), 'Current card: wild card');
    assert.equal(await coins(page), game.coins);
  });

  test('five more cards can be bought after running out', async (t) => {
    const { page } = await open(t, { seed: seedLostByDrawing() });
    for (let i = 0; i < LEVELS[0].stock; i++) await page.click('#stock');
    assert.match(await text(page, '#restock'), new RegExp(`${restockCost(0)}$`));
    await page.click('#restock');
    assert.equal(await page.isVisible('#result'), false);
    assert.equal(await text(page, '#stock-count'), '5');
    assert.equal(await coins(page), START_COINS - restockCost(0));
  });

  test('the empty draw pile offers more cards without spending coins', async (t) => {
    const { page } = await open(t, { seed: seedLostByDrawing() });
    for (let i = 0; i < LEVELS[0].stock; i++) await page.click('#stock');
    await page.locator('#result[open]').waitFor();
    await page.keyboard.press('Escape');
    await page.click('#stock');
    assert.ok(await page.isVisible('#restock'));
    assert.equal(await coins(page), START_COINS);
  });

  test('a wild card can be bought after running out', async (t) => {
    const { page, game } = await open(t, { seed: seedLostByDrawing() });
    while (game.stock.length > 0) await move(page, game, null);
    await page.locator('#result[open]').waitFor();
    assert.match(await text(page, '#buy-wild'), new RegExp(`${wildCost(0)}$`));
    await page.click('#buy-wild');
    assert.equal(await page.isVisible('#result'), false);
    assert.equal(await currentLabel(page), 'Current card: wild card');
    assert.equal(await coins(page), START_COINS - wildCost(0));
  });

  test('play goes on from an empty draw pile while a card matches', async (t) => {
    const { seed, moves } = findEmptyPile(1, hasMatch);
    const { page, game } = await open(t, { seed });
    for (const index of moves) await move(page, game, index);
    assert.equal(await page.isVisible('#result'), false);
    await page.click('#stock');
    assert.match(await text(page, '#result-title'), /draw pile is empty/i);
    assert.equal(await page.isVisible('#buy-wild'), false);
    await page.click('#keep-playing');
    assert.equal(await page.isVisible('#result'), false);
    assert.equal(await coins(page), game.coins);
    await move(page, game, game.board.findIndex((_, i) => canPlay(game, i)));
    assert.equal(await currentLabel(page), `Current card: ${cardName(game.current)}`);
  });

  test('closing a win with Escape leads home', async (t) => {
    const { page, game } = await open(t);
    for (const index of solve(game)) await move(page, game, index);
    await page.locator('#result[open]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#play').waitFor();
    assert.equal(await text(page, '#stars'), '1');
    assert.match(await text(page, '#play'), /^Play\s+Level 2$/);
  });

  test('a wild card can be bought and played on anything', async (t) => {
    const { page, game } = await open(t);
    assert.match(await page.getAttribute('#wild', 'aria-label'), new RegExp(`Buy a wild card for ${wildCost(0)} coins`));
    await page.click('#wild');
    playWild(game);
    assert.equal(await currentLabel(page), 'Current card: wild card');
    assert.equal(await coins(page), START_COINS - wildCost(0));
    assert.equal(await page.isEnabled('#wild'), false);
    await move(page, game, game.board.findIndex((_, i) => isOpen(game, i)));
    assert.equal(await currentLabel(page), `Current card: ${cardName(game.current)}`);
  });

  test('the streak meter follows the game', async (t) => {
    const { page, game } = await open(t, { level: 3, seed: seedWithReward() });
    const { length } = LEVELS[2].streak;
    for (const index of solve(game)) {
      await move(page, game, index);
      if (isWon(game)) break;
      assert.equal(await page.locator('#streak .filled').count(), game.streak);
      assert.match(await page.getAttribute('#streak', 'aria-label'), new RegExp(`^Streak: ${game.streak} of ${length}\\. Reward: `));
      assert.equal(await text(page, '#stock-count'), String(game.stock.length));
      assert.equal(await coins(page), game.coins);
    }
    assert.ok(game.rewards > 0);
  });

  test('the level card shows what each multiplier costs, and only offers what can be paid', async (t) => {
    const { page } = await openHome(t, { level: 2, coins: entryCost(1, 2) });
    await page.click('#play');
    assert.match(await text(page, '#entry-title'), /Level 2/);
    for (const multiplier of [1, 2, 4]) {
      const button = page.locator(`[data-multiplier="${multiplier}"]`);
      assert.match(await button.innerText(), new RegExp(`${entryCost(1, multiplier)}$`));
      assert.equal(await button.isEnabled(), multiplier < 4);
    }
    assert.equal(await page.isVisible('[data-multiplier="0"]'), false);
    await page.click('#entry .close');
    assert.ok(await page.isVisible('#play'));
  });

  test('a multiplier raises the rewards', async (t) => {
    const { page, game } = await open(t, { multiplier: 4 });
    assert.match(await text(page, '#stake'), /×4/);
    for (const index of solve(game)) await move(page, game, index);
    await page.locator('#result[open]').waitFor();
    assert.equal(await coins(page), game.coins);
    assert.match(await text(page, '#result-text'), new RegExp(`${payout(game.stock.length, 4).total}$`));
  });

  test('a player who cannot pay can practice to earn coins', async (t) => {
    const { page } = await openHome(t, { coins: 5 });
    await page.click('#play');
    await page.click('[data-multiplier="0"]');
    const game = dealWinnable(LEVELS[0], seededRng(1), { coins: 5, multiplier: 0 });
    assert.match(await text(page, '#stake'), /practice/i);
    for (const index of solve(game)) await move(page, game, index);
    await page.click('#finish');
    assert.equal(await text(page, '#home-coins'), String(5 + PRACTICE_COINS));
    assert.equal(await text(page, '#stars'), '0');
    assert.match(await text(page, '#play'), /Level 1$/);
  });

  test('a level under way survives a reload', async (t) => {
    const { page, game } = await open(t);
    for (const index of solve(game).slice(0, 5)) await move(page, game, index);
    await page.reload();
    assert.equal(await currentLabel(page), `Current card: ${cardName(game.current)}`);
    assert.equal(await text(page, '#stock-count'), String(game.stock.length));
    assert.equal(await page.locator('#board .card:visible').count(), game.board.filter(Boolean).length);
    assert.equal(await coins(page), START_COINS);
    await page.click('#undo');
    undo(game);
    assert.equal(await currentLabel(page), `Current card: ${cardName(game.current)}`);
  });

  test('a level can be left and continued without paying again', async (t) => {
    const { page } = await open(t);
    await page.click('#stock');
    const card = await currentLabel(page);
    await page.click('#leave');
    assert.equal(await text(page, '#home-coins'), String(START_COINS));
    assert.match(await text(page, '#play'), /^Continue\s+Level 1$/);
    await page.click('#play');
    assert.equal(await currentLabel(page), card);
    assert.equal(await coins(page), START_COINS);
  });

  test('a reload cannot take back a loss or repeat a win', async (t) => {
    const lost = await open(t, { seed: seedLostByDrawing() });
    for (let i = 0; i < LEVELS[0].stock; i++) await lost.page.click('#stock');
    await lost.page.reload();
    await lost.page.locator('#result[open]').waitFor();
    assert.match(await text(lost.page, '#result-title'), /out of cards/i);

    const { page, game } = await open(t);
    for (const index of solve(game)) await move(page, game, index);
    await page.reload();
    assert.equal(await text(page, '#stars'), '1');
    assert.equal(await text(page, '#home-coins'), String(game.coins));
  });

  /** Opens the game in a second tab of the same browser. */
  async function openTab(page) {
    const other = await page.context().newPage();
    await other.goto(page.url());
    await other.locator('#play').waitFor();
    return other;
  }

  test('another tab takes over progress made in this one', async (t) => {
    const { page } = await openHome(t);
    const other = await openTab(page);
    await page.click('#gift-button');
    await page.click('#claim');
    const total = String(START_COINS + GIFTS[0].coins);
    await other.waitForFunction((coins) => document.getElementById('home-coins').textContent === coins, total);
    await other.click('#play');
    await other.click('[data-multiplier="1"]');
    await other.locator('#board .card').first().waitFor();
    // The first tab continues the level, with the gift.
    await page.locator('#board .card').first().waitFor();
    assert.equal(await coins(page), START_COINS + GIFTS[0].coins - entryCost(0, 1));
  });

  test('a tab that missed progress made in another does not overwrite it', async (t) => {
    const { page } = await openHome(t);
    const other = await openTab(page);
    // Like a tab that was frozen, this one is not told.
    await other.addInitScript(() => addEventListener('storage', (event) => event.stopImmediatePropagation()));
    await other.reload();
    await page.click('#gift-button');
    await page.click('#claim');
    await page.click('#gift .close');
    const saved = () => page.evaluate(() => localStorage.getItem('jem-solitaire'));
    const before = await saved();
    await other.click('#play');
    await other.click('[data-multiplier="1"]');
    await other.waitForFunction((total) => document.getElementById('home-coins').textContent === total, String(START_COINS + GIFTS[0].coins));
    assert.equal(await saved(), before);
  });

  test('the game works when the browser stores nothing', async (t) => {
    const { page, errors } = await openHome(t);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
    });
    errors.length = 0;
    await page.reload();
    await page.click('#play');
    await page.click('[data-multiplier="1"]');
    await page.click('#stock');
    assert.equal(await text(page, '#stock-count'), String(LEVELS[0].stock - 1));
    // The test's own setup script is blocked too.
    assert.ok(errors.length <= 1, errors.join());
  });

  const TASKS = SCENES[0].tasks;
  const task = (i) => `#task-list button >> nth=${i}`;

  test('stars restore part of the scene', async (t) => {
    const { page, errors } = await openHome(t, { level: 3 });
    assert.equal(await page.locator('#scene .faded').count(), 3);
    assert.equal(await page.locator('#scene .object').count(), 0);
    await page.click('#tasks-button');
    assert.equal(await text(page, '#tasks-title'), SCENES[0].name);
    for (const [i, { name, cost }] of TASKS.entries()) {
      assert.match(await text(page, task(i)), new RegExp(`^${name}\\s+${cost}$`));
    }
    await page.click(task(0));
    assert.equal(await page.isVisible('#tasks'), false);
    assert.equal(await page.locator('#scene .faded').count(), 2);
    assert.equal(await text(page, '#stars'), String(2 - TASKS[0].cost));
    await page.reload();
    assert.equal(await page.locator('#scene .faded').count(), 2);
    await page.click('#tasks-button');
    assert.equal(await page.isEnabled(task(0)), false);
    assert.deepEqual(errors, []);
  });

  test('tasks that cost too many stars wait', async (t) => {
    const { page } = await openHome(t);
    await page.click('#tasks-button');
    for (const i of TASKS.keys()) assert.equal(await page.isEnabled(task(i)), false);
  });

  test('finishing a scene pays coins and leads to the next', async (t) => {
    const last = TASKS.length - 1;
    const { page, errors } = await openHome(t, { level: 10, done: [...TASKS.keys()].slice(0, last) });
    await page.click('#tasks-button');
    await page.click(task(last));
    await page.locator('#scene-done[open]').waitFor();
    assert.equal(await page.locator('#scene .faded').count(), 0);
    assert.equal(await page.locator('#scene .object').count(), TASKS.flatMap(({ objects = [] }) => objects).length);
    assert.equal(await text(page, '#home-coins'), String(START_COINS + SCENE_COINS));
    await page.click('#next-scene');
    assert.equal(await page.locator('#scene .faded').count(), 3);
    await page.click('#tasks-button');
    assert.equal(await text(page, '#tasks-title'), SCENES[1].name);
    assert.deepEqual(errors, []);
  });

  test('finishing a scene does not interrupt viewing the album', async (t) => {
    const last = TASKS.length - 1;
    const { page, errors } = await openHome(t, { level: 10, done: [...TASKS.keys()].slice(0, last), reducedMotion: 'no-preference' });
    await page.click('#tasks-button');
    await page.evaluate((i) => {
      document.querySelectorAll('#task-list button')[i].click();
      document.getElementById('album-button').click();
      document.querySelector('#album-list button').click();
    }, last);
    await page.waitForTimeout(1600);
    assert.equal(await page.isVisible('#scene-done'), false);
    await page.click('#view-back');
    await page.click('#tasks-button');
    await page.click('#next-scene');
    assert.ok(await page.isVisible('#play'));
    assert.deepEqual(errors, []);
  });

  test('a finished scene can be left later', async (t) => {
    const { page } = await openHome(t, { level: 10, done: [...TASKS.keys()] });
    await page.click('#tasks-button');
    await page.click('#next-scene');
    assert.equal(await page.locator('#scene .faded').count(), 3);
  });

  test('after the last scene there is nothing left to restore', async (t) => {
    const { page } = await openHome(t, { level: 40, scene: SCENES.length - 1, done: [...SCENES.at(-1).tasks.keys()] });
    await page.click('#tasks-button');
    assert.equal(await page.isVisible('#next-scene'), false);
    assert.match(await text(page, '#scene-done'), /whole woodland/i);
    await page.click('#scene-done .close');
    assert.ok(await page.isEnabled('#play'));
  });

  test('finishing the first album opens the second', async (t) => {
    const { page } = await openHome(t, { level: 31, scene: 4, done: [...SCENES[4].tasks.keys()] });
    await page.click('#tasks-button');
    assert.ok((await text(page, '#scene-done')).includes(ALBUMS[1].name));
    await page.click('#next-scene');
    await page.click('#album-button');
    assert.ok((await text(page, '#album-list button')).includes(SCENES[5].name));
    assert.equal(await text(page, '#album-title'), ALBUMS[1].name);
    assert.equal(await page.getAttribute('#album-tabs button >> nth=3', 'aria-label'), ALBUMS[3].name);
    await page.click('#album-tabs button >> nth=0');
    assert.equal(await text(page, '#album-title'), ALBUMS[0].name);
    assert.ok((await text(page, '#album-list button')).includes(SCENES[0].name));
  });

  test('the album shows the scenes reached, and opens them', async (t) => {
    const { page } = await openHome(t, { level: 10, scene: 1, done: [0] });
    await page.click('#album-button');
    const tiles = page.locator('#album-list button');
    assert.equal(await tiles.count(), ALBUMS[0].scenes.length);
    assert.deepEqual(await tiles.evaluateAll((all) => all.map((tile) => !tile.disabled)), [true, true, false, false, false]);
    await tiles.nth(0).click();
    assert.equal(await page.locator('#scene .faded').count(), 0);
    assert.equal(await page.isVisible('#play'), false);
    await page.click('#view-back');
    assert.equal(await page.locator('#scene .faded').count(), 2);
    assert.ok(await page.isVisible('#play'));
  });

  for (const screen of ['phone', 'phone on its side']) {
    test(`swiping shows all of a scene from the album on a ${screen}`, async (t) => {
      const [width, height] = SCREENS[screen];
      const { page, errors } = await openHome(t, { level: 10, scene: 1, viewport: SCREENS[screen], hasTouch: true, isMobile: true });
      const stage = () => page.locator('#scene .stage').evaluate((e) => {
        const { x, y, right, bottom } = e.getBoundingClientRect();
        return [x, y, right, bottom].map(Math.round);
      });
      const client = await page.context().newCDPSession(page);
      const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
      /** Swipes from the middle nearly to the edge, several times. */
      const swipe = async (right, down) => {
        const [x, y] = [width / 2, height / 2];
        for (let i = 0; i < 6; i++) {
          await touch('touchStart', { x, y });
          for (let step = 1; step <= 5; step++) await touch('touchMove', { x: x + right * x * step * 0.18, y: y + down * y * step * 0.18 });
          await touch('touchEnd');
        }
      };
      /** Waits until the sides given are within a pixel of where they should be. */
      const isAt = async (wanted, message) => {
        let sides;
        for (let i = 0; i < 40; i++) {
          sides = await stage();
          if (wanted.every((side, j) => side === null || Math.abs(sides[j] - side) <= 1)) return;
          await page.waitForTimeout(50);
        }
        assert.fail(`${message}: ${sides} instead of ${wanted}`);
      };
      const before = await stage();
      await swipe(1, 0);
      await isAt(before, 'the home screen stays');
      await page.click('#album-button');
      await page.click('#album-list button >> nth=0');
      await isAt(before, 'it starts with the same part');
      await swipe(1, 0);
      await swipe(0, 1);
      await isAt([0, 0, null, null], 'the top left corner');
      await swipe(-1, 0);
      await swipe(0, -1);
      await isAt([null, null, width, height], 'the bottom right corner');
      await page.click('#view-back');
      await isAt(before, 'back home');
      assert.deepEqual(errors, []);
    });
  }

  test('can be played with the keyboard', async (t) => {
    const { page, game } = await open(t);
    for (const index of solve(game)) {
      await page.focus(index === null ? '#stock' : cardAt(index));
      await page.keyboard.press('Enter');
      if (index !== null) assert.notEqual(await page.evaluate(() => document.activeElement.tagName), 'BODY');
    }
    await page.locator('#result[open]').waitFor();
  });

  test('nothing is left behind once the animations end', async (t) => {
    const { page, game } = await open(t, { level: 3, reducedMotion: 'no-preference' });
    for (const index of solve(game)) await move(page, game, index);
    await page.locator('#result[open]').waitFor();
    await page.waitForFunction(() => document.getAnimations().length === 0);
    assert.equal(await page.locator('.flying').count(), 0);
  });

  test('fast taps during animations are all counted', async (t) => {
    const { page } = await open(t, { reducedMotion: 'no-preference' });
    await page.evaluate(() => { for (let i = 0; i < 3; i++) document.getElementById('stock').click(); });
    assert.equal(await page.innerText('#stock-count'), String(LEVELS[0].stock - 3));
  });
});
