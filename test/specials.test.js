import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { canPlay, draw, faceOf, isOpen, MIRROR, play } from '../src/game.js';
import { flowerCoins } from '../src/economy.js';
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
    for (const [mark, words] of [['runner', /arrow/], ['locked', /key/], ['thicket', /jar/], ['flower', /wilt/], ['magpie', /magpie/i], ['mirror', /mirror/i]]) {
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

  test('the thicket is back at once when the last jar is taken back', async (t) => {
    const { page, game, errors } = await open(t, { level: levelWith('thicket'), reducedMotion: 'no-preference' });
    const jars = () => game.board.filter((c) => c === 'jar').length;
    await playUntil(page, game, () => jars() === 0);
    // The old one is still fading, and looks as before.
    assert.notEqual(await page.locator('#board .thicket').evaluate((e) => getComputedStyle(e).backgroundImage), 'none');
    await page.evaluate(() => document.getElementById('undo').click());
    await page.waitForFunction(() => document.querySelectorAll('#board .thicket').length === 1);
    await page.waitForFunction(() => document.getAnimations().length === 0);
    assert.equal(await page.innerText('#thicket .badge'), '1');
    assert.deepEqual(errors, []);
  });

  test('flowers count down, wilt, and pay when cleared in time', async (t) => {
    const { page, game, errors } = await open(t, { level: levelWith('flower') });
    const first = game.flowers.findIndex((left, i) => left > 0 && isOpen(game, i));
    assert.equal(await page.getAttribute(card(first), 'data-flower'), String(game.flowers[first]));
    for (let left = game.flowers[first]; left > 0; left--) {
      assert.match(await page.getAttribute(card(first), 'aria-label'), new RegExp(`flower wilts in ${left} move`));
      await page.click('#stock');
    }
    assert.match(await page.getAttribute(card(first), 'aria-label'), /wilted flower/);
    assert.equal(await page.locator(`${card(first)}.wilted`).count(), 1);
    await page.click('#leave');

    // With a wild card, any open flower can be cleared.
    const fresh = await open(t, { level: levelWith('flower') });
    await fresh.page.click('#wild');
    const before = Number(await fresh.page.innerText('#coins'));
    await fresh.page.click(card(first));
    assert.equal(Number(await fresh.page.innerText('#coins')), before + flowerCoins(1));
    assert.deepEqual([...errors, ...fresh.errors], []);
  });

  test('the magpie keeps a card from being played, and hops on', async (t) => {
    const { page, game, errors } = await open(t, { level: levelWith('magpie') });
    const { at, left } = game.magpie;
    const isOn = async (i) => {
      const [bird, place] = await Promise.all(['#magpie', card(i)].map((s) => page.locator(s).boundingBox()));
      const middle = bird.x + bird.width / 2;
      return middle > place.x && middle < place.x + place.width && bird.y >= place.y - 1 && bird.y < place.y + place.height;
    };
    assert.ok(await isOn(at));
    assert.equal(await page.innerText('#magpie .badge'), String(left));
    await page.click(card(at));
    assert.match(await page.innerText('#status'), /magpie/i);
    assert.match(await page.getAttribute(card(at), 'aria-label'), /under the magpie/);
    for (let i = 0; i < left; i++) {
      draw(game);
      await page.click('#stock');
    }
    assert.notEqual(game.magpie.at, at);
    assert.ok(await isOn(game.magpie.at));
    await page.click('#undo');
    assert.ok(await isOn(at));
    assert.deepEqual(errors, []);
  });

  test('the magpie leaves in the end', async (t) => {
    const { page, game, errors } = await open(t, { level: levelWith('magpie') });
    await playUntil(page, game, () => game.magpie === null);
    await page.locator('#magpie').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
  });

  test('a mirror can be cleared at once, or copies the current card a moment later', async (t) => {
    const { page, game, errors } = await open(t, { level: levelWith('mirror') });
    const mirrors = game.board.flatMap((c, i) => (c === MIRROR ? [i] : []));
    const ready = () => mirrors.find((i) => canPlay(game, i));
    await playUntil(page, game, () => ready() !== undefined);
    const mirror = ready();
    const shows = (face) => page.waitForFunction(([selector, name]) =>
      document.querySelector(selector).style.backgroundImage.includes(`/${name}.svg`), [card(mirror), face]);
    await shows(faceOf(game, mirror));
    assert.match(await page.getAttribute(card(mirror), 'aria-label'), /mirror/);
    await shows(game.current);
    await page.click(card(mirror));
    assert.match(await page.innerText('#status'), /does not match/);
    // Taking back the move and making it again gives another chance.
    await page.click('#undo');
    const { past } = game;
    const cleared = past.at(-1).board.findIndex((c, i) => c !== null && game.board[i] === null);
    await page.click(cleared === -1 ? '#stock' : card(cleared));
    await page.click(card(mirror));
    assert.equal(await page.isVisible(card(mirror)), false);
    assert.deepEqual(errors, []);
  });

  test('special cards have their own background colors', async (t) => {
    const colors = new Set();
    for (const [mark, selector] of [['runner', '[data-runner]'], ['locked', '.locked'], ['flower', '[data-flower]'], ['mirror', '.mirror']]) {
      const { page } = await open(t, { level: levelWith(mark) });
      colors.add(await page.locator(`#board ${selector}`).first().evaluate((element) => {
        element.dataset.shown = '7H';
        return getComputedStyle(element).backgroundColor;
      }));
    }
    assert.equal(colors.size, 4);
    assert.ok(!colors.has('rgba(0, 0, 0, 0)'));
  });
});
