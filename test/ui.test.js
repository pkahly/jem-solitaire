import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { cardName, seededRng } from '../src/deck.js';
import { canPlay, createGame, draw, isLost, isOpen, play } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { dealWinnable, solve } from '../src/solver.js';
import { serve } from './site.js';

const SCREENS = {
  'small phone': [320, 568], phone: [390, 844], 'phone on its side': [844, 390], 'small phone on its side': [568, 320],
  tablet: [768, 1024], desktop: [1440, 900], '4K': [3840, 2160],
};

let browser;
let site;
before(async () => { [browser, site] = await Promise.all([chromium.launch(), serve()]); });
after(async () => {
  await browser?.close();
  site?.close();
});

/** Opens a level, with the same deal as `dealt`. */
async function open(t, { level = 1, seed = 1, viewport: [width, height] = SCREENS.phone, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', ...options });
  t.after(() => page.close());
  const errors = [];
  page.on('pageerror', (error) => errors.push(error));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(response.url()); });
  page.setDefaultTimeout(5000);
  await page.goto(`${site.url}?level=${level}&seed=${seed}`);
  await page.locator('#board .card').first().waitFor();
  return { page, errors, game: dealWinnable(LEVELS[level - 1], seededRng(seed)) };
}

const cardAt = (index) => `#board [data-index="${index}"]`;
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
  assert.deepEqual(errors, []);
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
    assert.match(await page.innerText('#result-title'), /cleared/i);
    await page.click('#next');
    const next = LEVELS[(i + 1) % LEVELS.length];
    assert.equal(await page.locator('#board .card:visible').count(), next.cards.length);
    assert.equal(await page.isVisible('#result'), false);
    assert.deepEqual(errors, []);
  });
}

test('losing offers to undo or to try again', async (t) => {
  const { page } = await open(t, { seed: seedLostByDrawing() });
  for (let i = 0; i < LEVELS[0].stock; i++) await page.click('#stock');
  await page.locator('#result[open]').waitFor();
  assert.match(await page.innerText('#result-title'), /out of cards/i);
  await page.click('#take-back');
  assert.equal(await page.isVisible('#result'), false);
  assert.equal(await page.innerText('#stock-count'), '1');
  await page.click('#stock');
  await page.click('#retry');
  assert.equal(await page.innerText('#stock-count'), String(LEVELS[0].stock));
});

test('a level can be chosen, and dealt again', async (t) => {
  const { page } = await open(t);
  await page.selectOption('#level', '3');
  assert.equal(await page.locator('#board .card:visible').count(), LEVELS[2].cards.length);
  await page.click('#stock');
  await page.click('#new-deal');
  assert.equal(await page.innerText('#stock-count'), String(LEVELS[2].stock));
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

test('fast taps during animations are all counted', async (t) => {
  const { page } = await open(t, { reducedMotion: 'no-preference' });
  await page.evaluate(() => { for (let i = 0; i < 3; i++) document.getElementById('stock').click(); });
  assert.equal(await page.innerText('#stock-count'), String(LEVELS[0].stock - 3));
});

test('a mistyped level opens the first', async (t) => {
  const page = await browser.newPage();
  t.after(() => page.close());
  await page.goto(`${site.url}?level=99`);
  assert.equal(await page.inputValue('#level'), '1');
});

for (const [screen, viewport] of Object.entries(SCREENS)) {
  test(`every level fits a ${screen}`, async (t) => {
    const { page } = await open(t, { viewport });
    for (const level of LEVELS.keys()) {
      await page.selectOption('#level', String(level + 1));
      const { boxes, scrolls } = await page.evaluate(() => ({
        boxes: [...document.querySelectorAll('.card, button, select, #status')].filter((e) => e.checkVisibility())
          .map((e) => ({ ...e.getBoundingClientRect().toJSON(), name: e.id || e.dataset.index, board: Boolean(e.closest('#board')) })),
        scrolls: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth,
      }));
      assert.ok(!scrolls);
      for (const { x, y, right, bottom, name } of boxes) {
        assert.ok(x >= 0 && y >= 0 && right <= viewport[0] + 0.5 && bottom <= viewport[1] + 0.5, `${name} on screen`);
      }
      const others = boxes.filter(({ board }) => !board);
      for (const a of boxes) for (const b of others) {
        if (a === b) continue;
        assert.ok(a.right <= b.x + 0.5 || b.right <= a.x + 0.5 || a.bottom <= b.y + 0.5 || b.bottom <= a.y + 0.5, `${a.name} overlaps ${b.name}`);
      }
      const cards = boxes.filter(({ board }) => board);
      assert.ok(cards[0].width >= 40, `cards are ${cards[0].width}px wide`);

      const { title, above, below, hand } = await page.evaluate(() => {
        const [board, main] = ['#board', 'main'].map((e) => document.querySelector(e).getBoundingClientRect());
        const h1 = document.querySelector('h1');
        return {
          title: h1.scrollWidth <= h1.clientWidth,
          above: board.top - main.top,
          below: main.bottom - board.bottom,
          hand: document.getElementById('current').offsetWidth / Math.min(innerWidth, innerHeight),
        };
      });
      assert.ok(title, 'the title is shown in full or not at all');
      assert.ok(Math.abs(above - below) < 2, 'the board is centered');
      assert.ok(hand >= 0.115, 'the current card is easy to see');
    }
  });
}
