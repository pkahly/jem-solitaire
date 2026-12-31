import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { draw, play } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { solve } from '../src/solver.js';
import { open, openHome } from './browser.js';

const levelWith = (mark) => LEVELS.findIndex(({ cards }) => cards.some((card) => card[mark])) + 1;
const card = (i) => `#board [data-index="${i}"]`;

/** Plays the solution on the page and in `game`, until `done`. */
async function playUntil(page, game, done) {
  for (const move of solve(game)) {
    if (done()) return;
    if (move === null) draw(game);
    else play(game, move);
    await page.click(move === null ? '#stock' : card(move));
  }
}

describe('special cards', { concurrency: 4 }, () => {
  test('the level card explains the special cards of a level', async (t) => {
    for (const [mark, words] of [['runner', /arrow/], ['locked', /key/], ['thicket', /jar/]]) {
      const { page } = await openHome(t, { level: levelWith(mark) });
      await page.click('#play');
      assert.match(await page.innerText('#entry-tips'), words);
    }
    const { page } = await openHome(t);
    await page.click('#play');
    assert.equal(await page.isVisible('#entry-tips'), false);
  });

  test('runners show their direction and their new rank', async (t) => {
    const { page, game, errors } = await open(t, { level: levelWith('runner') });
    const { cards } = game.level;
    const runners = cards.flatMap(({ runner }, i) => (runner ? [i] : []));
    for (const i of runners) assert.equal(await page.getAttribute(card(i), 'data-runner'), cards[i].runner > 0 ? '▲' : '▼');
    const isShown = (i) => game.board[i] !== null && game.covers[i].every((j) => game.board[j] === null);
    await playUntil(page, game, () => runners.some(isShown));
    const shown = runners.find(isShown);
    draw(game);
    await page.click('#stock');
    assert.match(await page.locator(card(shown)).evaluate((e) => e.style.backgroundImage), new RegExp(`/${game.board[shown]}\\.svg`));
    assert.match(await page.getAttribute(card(shown), 'aria-label'), /goes (up|down)/);
    assert.deepEqual(errors, []);
  });

  test('keys remove the padlocks', async (t) => {
    const { page, game, errors } = await open(t, { level: levelWith('locked') });
    const locked = game.level.cards.filter((c) => c.locked).length;
    assert.equal(await page.locator('#board .locked').count(), locked);
    await playUntil(page, game, () => !game.board.includes('key'));
    assert.equal(await page.locator('#board .locked').count(), 0);
    assert.deepEqual(errors, []);
  });

  test('jars clear the thicket', async (t) => {
    const { page, game, errors } = await open(t, { level: levelWith('thicket') });
    const jars = () => game.board.filter((c) => c === 'jar').length;
    assert.equal(await page.innerText('#thicket .badge'), String(jars()));
    const blocks = await page.evaluate(() => getComputedStyle(document.getElementById('thicket')).pointerEvents);
    assert.equal(blocks, 'none', 'cards beside the thicket can be tapped at their edges');
    await playUntil(page, game, () => jars() === 0);
    await page.locator('#thicket').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    await page.click('#undo');
    assert.equal(await page.innerText('#thicket .badge'), '1');
  });
});
