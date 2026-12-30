import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { cardName, seededRng } from '../src/deck.js';
import { entryCost, payout, PRACTICE_COINS, restockCost, START_COINS, undoCost, wildCost } from '../src/economy.js';
import { canPlay, draw, hasMatch, isLost, isOpen, isWon, play, playWild, undo } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { dealWinnable, solve } from '../src/solver.js';
import { open, openHome } from './browser.js';

const cardAt = (index) => `#board [data-index="${index}"]`;
const text = (page, selector) => page.innerText(selector);
const coins = async (page) => Number(await text(page, '#coins'));
const currentLabel = (page) => page.getAttribute('#current', 'aria-label');

/** Makes a move on the page and in the matching game. */
async function move(page, game, index) {
  if (index === null) {
    await page.click('#stock');
    draw(game);
  } else {
    await page.click(cardAt(index));
    play(game, index);
  }
}

/** Finds a deal that is lost by drawing every card. */
function seedLostByDrawing() {
  for (let seed = 1; ; seed++) {
    const game = dealWinnable(LEVELS[0], seededRng(seed));
    while (draw(game));
    if (isLost(game)) return seed;
  }
}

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

  test('losing offers to undo or to give up', async (t) => {
    const { page } = await open(t, { seed: seedLostByDrawing() });
    for (let i = 0; i < LEVELS[0].stock; i++) await page.click('#stock');
    await page.locator('#result[open]').waitFor();
    assert.match(await page.innerText('#result-title'), /out of cards/i);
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
    await page.click('#entry-cancel');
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

  test('a reload cannot undo a loss or repeat a win', async (t) => {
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
