/** Opens the page in a browser, for one test file. */
import { after, before } from 'node:test';
import { chromium } from 'playwright';
import { seededRng } from '../src/deck.js';
import { LEVELS } from '../src/levels.js';
import { dealWinnable } from '../src/solver.js';
import { serve } from './site.js';

export const SCREENS = {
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

/** Opens a level, and returns a game with the same deal. */
export async function open(t, { level = 1, seed = 1, viewport: [width, height] = SCREENS.phone, ...options } = {}) {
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
