import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { read, serve } from './site.js';

test('Chrome can install the game', async (t) => {
  const { url, close } = await serve();
  t.after(close);
  // Installing needs a regular profile and the full browser, not the headless shell.
  const context = await chromium.launchPersistentContext('', { channel: 'chromium' });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(url);
  const session = await context.newCDPSession(page);
  const { url: manifestUrl, data, errors } = await session.send('Page.getAppManifest');
  assert.equal(manifestUrl, `${url}manifest.webmanifest`);
  assert.deepEqual(errors, []);
  const manifest = JSON.parse(data);
  assert.equal(manifest.name, 'Jem Solitaire');
  assert.equal(manifest.display, 'standalone');
  assert.equal(new URL(manifest.start_url, manifestUrl).href, url);
  const { installabilityErrors } = await session.send('Page.getInstallabilityErrors');
  assert.deepEqual(installabilityErrors, []);
});

test('icons are PNGs of the declared sizes', () => {
  const { icons } = JSON.parse(read('manifest.webmanifest'));
  assert.deepEqual(icons.map(({ sizes }) => sizes), ['192x192', '512x512']);
  const [, appleIcon] = read('index.html').toString().match(/rel="apple-touch-icon" href="([^"]+)"/);
  for (const { src, sizes } of [...icons, { src: appleIcon, sizes: '180x180' }]) {
    const png = read(src);
    assert.equal(png.toString('latin1', 1, 4), 'PNG');
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  }
});
