import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { open, openHome } from './browser.js';

/** Makes the site have another version, and counts how often the page loads from then on. */
async function release(page) {
  const loads = { count: 0 };
  page.on('load', () => loads.count++);
  await page.route((url) => url.pathname.endsWith('/jem-solitaire/'), async (route) => {
    if (route.request().resourceType() !== 'fetch') return route.continue();
    const response = await route.fetch();
    return route.fulfill({ response, body: (await response.text()).replaceAll(/\?v=\w+/g, '?v=0123456789') });
  });
  return loads;
}
const returnToPage = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

describe('updates', { concurrency: 4 }, () => {
  test('returning to the home screen of an outdated game reloads it, but only once', async (t) => {
    const { page, errors } = await openHome(t);
    const loads = await release(page);
    await Promise.all([page.waitForEvent('load'), returnToPage(page)]);
    await page.waitForTimeout(500);
    await returnToPage(page);
    await page.waitForTimeout(500);
    assert.equal(loads.count, 1);
    assert.deepEqual(errors, []);
  });

  test('an outdated game waits for the end of a level', async (t) => {
    const { page } = await open(t);
    const loads = await release(page);
    await returnToPage(page);
    await page.click('#stock');
    await page.waitForTimeout(500);
    assert.equal(loads.count, 0);
    await Promise.all([page.waitForEvent('load'), page.click('#leave')]);
    await page.locator('#play').waitFor();
    assert.match(await page.innerText('#play'), /Continue/);
  });

  test('an outdated game waits for an open dialog', async (t) => {
    const { page } = await openHome(t);
    await page.click('#play');
    const loads = await release(page);
    await returnToPage(page);
    await page.waitForTimeout(500);
    assert.equal(loads.count, 0);
  });

  test('an error page from the server is not a new version', async (t) => {
    const { page } = await openHome(t);
    let loads = 0;
    page.on('load', () => loads++);
    await page.route((url) => url.pathname.endsWith('/jem-solitaire/'), (route) =>
      route.fulfill({ status: 503, body: '<script src="src/ui.js?v=0123456789"></script>' }));
    await Promise.all([page.waitForResponse((response) => response.status() === 503), returnToPage(page)]);
    await page.waitForTimeout(300);
    assert.equal(loads, 0);
  });

  test('an outdated game that cannot remember reloading does not reload', async (t) => {
    const { page, errors } = await openHome(t);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
    });
    await page.reload();
    const loads = await release(page);
    await returnToPage(page);
    await page.waitForTimeout(500);
    assert.equal(loads.count, 0);
    assert.ok(await page.isVisible('#play'));
    assert.deepEqual(errors, []);
  });

  test('a current game, or one without a connection, does not reload', async (t) => {
    const { page, errors } = await openHome(t);
    let loads = 0;
    page.on('load', () => loads++);
    await returnToPage(page);
    await page.waitForTimeout(300);
    await page.context().setOffline(true);
    await returnToPage(page);
    await page.waitForTimeout(300);
    assert.equal(loads, 0);
    assert.deepEqual(errors, []);
  });
});
