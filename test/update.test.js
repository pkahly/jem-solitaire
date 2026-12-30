import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { serve, stampGame } from 'web-game-kit';
import { open, openHome } from './browser.js';

const PUBLISHED = ['index.html', 'style.css', 'package.json', 'manifest.webmanifest', 'offline.js', 'sw.js', 'src', 'assets'];

/** Serves a copy of the game that is saved for offline play, and can get a new version. */
async function copySite(t) {
  const folder = mkdtempSync(join(tmpdir(), 'jem-solitaire-'));
  for (const path of PUBLISHED) cpSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), join(folder, path), { recursive: true });
  const root = pathToFileURL(`${folder}/`);
  const site = await serve(root);
  t.after(() => {
    site.close();
    rmSync(folder, { recursive: true });
  });
  /** Publishes a new version, and waits until the page has it ready. */
  async function release(page) {
    await isSaved(page);
    const file = join(folder, 'index.html');
    writeFileSync(file, readFileSync(file, 'utf8').replace('<title>', '<title>New '));
    stampGame(root);
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    for (let i = 0; i < 300 && !await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting)); i++) {
      await page.waitForTimeout(100);
    }
  }
  return { url: site.url, release };
}
/** Waits until the whole game is saved, which takes a while on a busy computer. */
const isSaved = (page) => page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30_000 });
const returnToPage = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const isUpdated = (page) => page.waitForFunction(() => document.title.startsWith('New'));
async function staysOld(page) {
  await returnToPage(page);
  await page.waitForTimeout(500);
  assert.doesNotMatch(await page.title(), /^New/);
}

describe('updates', { concurrency: 4 }, () => {
  test('an outdated game waits for the end of a level, then shows the home screen', async (t) => {
    const { url, release } = await copySite(t);
    const { page, errors } = await open(t, { url });
    await release(page);
    await staysOld(page);
    await page.click('#stock');
    await staysOld(page);
    await page.click('#leave');
    await isUpdated(page);
    await page.locator('#play').waitFor();
    assert.match(await page.innerText('#play'), /Continue/);
    assert.deepEqual(errors, []);
  });

  test('an outdated game waits for an open dialog', async (t) => {
    const { url, release } = await copySite(t);
    const { page } = await openHome(t, { url });
    await page.click('#play');
    await release(page);
    await staysOld(page);
  });

  test('an outdated game waits while a scene of the album is viewed', async (t) => {
    const { url, release } = await copySite(t);
    const { page } = await openHome(t, { url, level: 10, scene: 1 });
    await page.click('#album-button');
    await page.click('#album-list button >> nth=0');
    await release(page);
    await staysOld(page);
    await page.click('#view-back');
    await isUpdated(page);
  });

  test('an outdated game waits until a task is shown', async (t) => {
    const { url, release } = await copySite(t);
    const { page } = await openHome(t, { url, level: 10, reducedMotion: 'no-preference' });
    await page.click('#tasks-button');
    await release(page);
    await page.click('#task-list button >> nth=0');
    await staysOld(page);
    await isUpdated(page);
  });

  test('a level can be played offline, with its music', async (t) => {
    const site = await copySite(t);
    const { page, errors } = await openHome(t, { url: site.url, autoplay: true });
    await isSaved(page);
    await page.context().setOffline(true);
    await page.reload();
    await page.click('#play');
    await page.click('[data-multiplier="1"]');
    await page.locator('#board .card').first().waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll('audio')].some((audio) => audio.currentTime > 0.2));
    assert.deepEqual(errors, []);
  });
});
