/** Opens the page in a browser, for one test file. */
import { after, before } from 'node:test';
import { chromium } from 'playwright';
import { seededRng } from '../src/deck.js';
import { entryCost, START_COINS } from '../src/economy.js';
import { draw, isLost, play } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { layoutOf } from '../src/progress.js';
import { dealWinnable } from '../src/solver.js';
import { serve } from './site.js';

export const SCREENS = {
  'small phone': [320, 568], phone: [390, 844], 'phone on its side': [844, 390], 'small phone on its side': [568, 320],
  tablet: [768, 1024], desktop: [1440, 900], '4K': [3840, 2160],
};

/**
 * Keeps the browsers away from the sound and message services of the desktop. Otherwise each page with music
 * shows up there as a player, which can overload the desktop and freeze the pages.
 */
const env = {
  ...process.env, PULSE_SERVER: 'unix:/nonexistent', PIPEWIRE_REMOTE: 'nonexistent', ALSA_CONFIG_PATH: '/dev/null', DBUS_SESSION_BUS_ADDRESS: 'unix:path=/nonexistent',
};

let browser;
/** Lets pages play sound before the first tap. */
let autoplayBrowser;
let site;
before(async () => { 
  [browser, autoplayBrowser, site] = await Promise.all([
    ...['user-gesture-required', 'no-user-gesture-required'].map((policy) => chromium.launch({
      env, ignoreDefaultArgs: ['--autoplay-policy=user-gesture-required'], args: [`--autoplay-policy=${policy}`],
    })),
    serve(),
  ]);
 });
after(async () => {
  await Promise.all([browser?.close(), autoplayBrowser?.close()]);
  site?.close();
});

/** Opens the home screen of a player with some progress. Options are the progress, with rewards in `saved`, and those of a browser page. */
export async function openHome(t, {
  level = 1, stars = level - 1, coins = START_COINS, scene = 0, done = [], saved = {}, seed = 1, autoplay = false, viewport: [width, height] = SCREENS.phone, ...options
} = {}) {
  const page = await (autoplay ? autoplayBrowser : browser).newPage({ viewport: { width, height }, reducedMotion: 'reduce', ...options });
  t.after(() => page.close());
  const errors = [];
  page.on('pageerror', (error) => errors.push(error));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(response.url()); });
  page.setDefaultTimeout(5000);
  // Records the sounds that start, by file name, in `window.played`.
  await page.addInitScript(() => {
    window.played = [];
    const names = new WeakMap();
    const { decodeAudioData } = BaseAudioContext.prototype;
    const { arrayBuffer } = Response.prototype;
    Response.prototype.arrayBuffer = async function named() {
      const data = await arrayBuffer.call(this);
      names.set(data, this.url.match(/([\w-]+)\.mp3/)[1]);
      return data;
    };
    BaseAudioContext.prototype.decodeAudioData = async function named(data) {
      const name = names.get(data);
      const buffer = await decodeAudioData.call(this, data);
      names.set(buffer, name);
      return buffer;
    };
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function named(...options) {
      window.played.push(names.get(this.buffer));
      return start.apply(this, options);
    };
  });
  await page.addInitScript((progress) => {
    if (!localStorage.getItem('jem-solitaire')) localStorage.setItem('jem-solitaire', progress);
  }, JSON.stringify({ version: 1, level: level - 1, stars, coins, scene, done, packs: 0, ...saved, game: null }));
  await page.goto(`${site.url}?seed=${seed}`);
  await page.locator('#play').waitFor();
  return { page, errors };
}

/** Enters a level from the home screen. Its game has the same deal, with `coins` left after entering. */
export async function open(t, { level = 1, seed = 1, coins = START_COINS, multiplier = 1, ...options } = {}) {
  const before = coins + entryCost(level - 1, multiplier);
  const { page, errors } = await openHome(t, { level, seed, coins: before, ...options });
  await page.click('#play');
  await page.click(`[data-multiplier="${multiplier}"]`);
  await page.locator('#board .card').first().waitFor();
  return { page, errors, game: dealWinnable(layoutOf(level - 1), seededRng(seed), { coins, multiplier }) };
}

export const cardAt = (index) => `#board [data-index="${index}"]`;

/** Makes a move on the page and in the matching game. */
export async function move(page, game, index) {
  if (index === null) {
    await page.click('#stock');
    draw(game);
  } else {
    await page.click(cardAt(index));
    play(game, index);
  }
}

/** Finds a deal that is lost by drawing every card. */
export function seedLostByDrawing() {
  for (let seed = 1; ; seed++) {
    const game = dealWinnable(LEVELS[0], seededRng(seed));
    while (draw(game));
    if (isLost(game)) return seed;
  }
}
