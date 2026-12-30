import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { canPlay, hasMatch, isOpen } from '../src/game.js';
import { solve } from '../src/solver.js';
import { cardAt, move, open, openHome, seedLostByDrawing } from './browser.js';
import { EFFECTS, MUSIC } from '../src/sound.js';
import { read } from './site.js';

const sizeOf = (name) => statSync(new URL(`../assets/sounds/${name}.mp3`, import.meta.url)).size;
const music = (page) => page.evaluate(() => [...document.querySelectorAll('audio')]
  .filter((audio) => !audio.paused).map((audio) => audio.src.match(/([\w-]+)\.mp3/)[1]));
const waitForMusic = (page, name) => page.waitForFunction((wanted) =>
  [...document.querySelectorAll('audio')].filter((audio) => !audio.paused).map((audio) => audio.src.match(/([\w-]+)\.mp3/)[1]).join() === wanted, name);
const waitForSound = (page, name) => page.waitForFunction((wanted) => window.played.includes(wanted), name);

test('every sound exists and is small enough for phones', () => {
  for (const name of EFFECTS) assert.ok(sizeOf(name) < 40_000, name);
  for (const name of Object.values(MUSIC)) assert.ok(sizeOf(name) < 3_500_000, name);
});

test('the music is credited in the game and in the source list', () => {
  for (const title of ['Enchanted Valley', 'Fireflies and Stardust']) {
    for (const file of ['index.html', 'assets/sounds/SOURCE.md']) {
      const text = read(file).toString();
      assert.ok(text.includes(title) && text.includes('Kevin MacLeod') && text.includes('incompetech.com'), file);
      assert.ok(text.includes('creativecommons.org/licenses/by/4.0'), file);
    }
  }
});

describe('sound', { concurrency: 4 }, () => {
  test('music starts at once where the browser allows it, and changes with the screen', async (t) => {
    const { page, errors } = await openHome(t, { autoplay: true });
    await waitForMusic(page, MUSIC.home);
    await page.click('#play');
    await page.click('[data-multiplier="1"]');
    await waitForMusic(page, MUSIC.level);
    await page.click('#leave');
    await waitForMusic(page, MUSIC.home);
    assert.deepEqual(errors, []);
  });

  for (const [name, start] of Object.entries({
    'a tap on the scene': (page) => page.touchscreen.tap(195, 400),
    'a click on the scene': (page) => page.mouse.click(195, 400),
    'a key': (page) => page.keyboard.press('Tab'),
  })) {
    test(`otherwise music starts with ${name}`, async (t) => {
      const { page, errors } = await openHome(t, { hasTouch: true });
      await page.waitForTimeout(200);
      assert.deepEqual(await music(page), []);
      await start(page);
      await waitForMusic(page, MUSIC.home);
      assert.deepEqual(errors, []);
    });
  }

  test('moves can be heard', async (t) => {
    const { page, game } = await open(t);
    await page.waitForFunction(() => window.played.length > 0);
    const first = solve(game)[0];
    await page.click('#stock');
    await waitForSound(page, 'draw');
    await page.click('#undo');
    await waitForSound(page, 'undo');
    assert.ok(first === null || hasMatch(game));
    if (first === null) return;
    await page.click(`#board [data-index="${first}"]`);
    await waitForSound(page, 'play');
  });

  test('mismatches, losing and winning can be heard', async (t) => {
    const lost = await open(t, { seed: seedLostByDrawing() });
    await lost.page.waitForFunction(() => window.played.length > 0);
    await lost.page.click(cardAt(lost.game.board.findIndex((_, i) => isOpen(lost.game, i) && !canPlay(lost.game, i))));
    await waitForSound(lost.page, 'wrong');
    while (lost.game.stock.length > 0) await move(lost.page, lost.game, null);
    await waitForSound(lost.page, 'lose');

    const { page, game } = await open(t);
    await page.waitForFunction(() => window.played.length > 0);
    for (const index of solve(game)) await move(page, game, index);
    await waitForSound(page, 'win');
    assert.ok(!await page.evaluate(() => window.played.includes('lose')));
  });

  test('a broken save of the switches leaves sound on', async (t) => {
    const { page, errors } = await openHome(t);
    await page.evaluate(() => localStorage.setItem('jem-solitaire-sound', '{'));
    await page.reload();
    await page.click('#home-rules');
    for (const id of ['#music-switch', '#effects-switch']) assert.equal(await page.getAttribute(id, 'aria-checked'), 'true');
    assert.deepEqual(errors, []);
  });

  test('music and sound effects can be turned off, and stay off', async (t) => {
    const { page } = await openHome(t);
    await page.click('#home-rules');
    await waitForMusic(page, MUSIC.home);
    await page.click('#music-switch');
    await waitForMusic(page, '');
    await page.click('#effects-switch');
    assert.equal(await page.getAttribute('#music-switch', 'aria-checked'), 'false');
    await page.reload();
    await page.click('#home-rules');
    assert.equal(await page.getAttribute('#music-switch', 'aria-checked'), 'false');
    assert.equal(await page.getAttribute('#effects-switch', 'aria-checked'), 'false');
    await page.click('#rules .close');
    await page.click('#play');
    await page.click('[data-multiplier="1"]');
    await page.click('#stock');
    await page.waitForTimeout(300);
    assert.deepEqual(await music(page), []);
    assert.deepEqual(await page.evaluate(() => window.played), []);
    await page.click('#rules-button');
    await page.click('#music-switch');
    await waitForMusic(page, MUSIC.level);
  });

  test('music pauses while the page is hidden', async (t) => {
    const { page } = await openHome(t);
    const setHidden = (hidden) => page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await page.click('#play');
    await waitForMusic(page, MUSIC.home);
    await setHidden(true);
    await waitForMusic(page, '');
    await setHidden(false);
    await waitForMusic(page, MUSIC.home);
  });
});
