import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { START_COINS } from '../src/economy.js';
import { GIFTS } from '../src/gifts.js';
import { PACK_SIZE, priceOf, SETS, STICKERS } from '../src/stickers.js';
import { openHome } from './browser.js';

const [SET] = SETS;
const isReady = (page, id) => page.locator(id).evaluate((element) => element.classList.contains('ready'));

describe('rewards', { concurrency: 4 }, () => {
  test('the daily gift is claimed once, and again the next day', async (t) => {
    const { page, errors } = await openHome(t);
    await page.clock.setFixedTime(new Date(2027, 0, 5, 12));
    await page.reload();
    assert.ok(await isReady(page, '#gift-button'));
    await page.click('#gift-button');
    assert.equal(await page.locator('#gift-days > *').count(), GIFTS.length);
    await page.click('#claim');
    assert.equal(await page.innerText('#home-coins'), String(START_COINS + GIFTS[0].coins));
    assert.equal(await page.isVisible('#claim'), false);
    await page.reload();
    assert.ok(!await isReady(page, '#gift-button'));
    await page.click('#gift-button');
    assert.equal(await page.isVisible('#claim'), false);
    await page.clock.setFixedTime(new Date(2027, 0, 6, 0, 1));
    await page.reload();
    await page.click('#gift-button');
    await page.click('#claim');
    assert.equal(await page.innerText('#home-coins'), String(START_COINS + GIFTS[0].coins + GIFTS[1].coins));
    assert.deepEqual(errors, []);
  });

  test('the gift is offered again when the player returns on a new day', async (t) => {
    const { page } = await openHome(t, { saved: { gift: { day: 2, last: '2027-01-05' } } });
    const returnOn = async (day) => {
      await page.clock.setFixedTime(new Date(2027, 0, day, 12));
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    };
    await returnOn(5);
    assert.ok(!await isReady(page, '#gift-button'));
    await returnOn(6);
    assert.ok(await isReady(page, '#gift-button'));
    await page.click('#gift-button');
    await page.click('#claim');
    assert.equal(await page.innerText('#stickers-button'), `Stickers (${GIFTS[2].packs})`);
    assert.ok(await isReady(page, '#stickers-button'));
  });

  test('duplicates become tokens', async (t) => {
    const { page } = await openHome(t, { saved: { packs: 1, stickers: STICKERS.map(({ id }) => id) } });
    await page.click('#stickers-button');
    await page.click('#open-pack');
    await page.locator('#pack[open]').waitFor();
    const earned = await page.locator('#opened .tokens').allInnerTexts();
    assert.equal(earned.length, PACK_SIZE);
    assert.equal(Number(await page.innerText('#tokens')), earned.reduce((sum, value) => sum + Number(value), 0));
  });

  test('opening a pack shows what was inside in its own dialog', async (t) => {
    const { page, errors } = await openHome(t, { saved: { packs: 2 } });
    await page.click('#stickers-button');
    assert.equal(await page.isVisible('#pack'), false);
    await page.click('#open-pack');
    await page.locator('#pack[open]').waitFor();
    const owned = await page.evaluate(() => JSON.parse(localStorage.getItem('jem-solitaire')).stickers);
    const shown = await page.locator('#opened .sticker').allInnerTexts();
    assert.equal(shown.length, PACK_SIZE);
    for (const { id, name } of STICKERS.filter((sticker) => owned.includes(sticker.id))) {
      assert.ok(shown.some((words) => words.includes(name) && words.includes('New!')), id);
    }
    assert.equal(await page.locator('#opened .rarity').count(), PACK_SIZE);
    await page.click('#open-next');
    assert.equal(await page.locator('#opened .sticker').count(), PACK_SIZE);
    assert.equal(await page.isVisible('#open-next'), false, 'no packs are left');
    await page.click('#pack .close');
    assert.ok(await page.isVisible('#stickers'));
    assert.equal(await page.isEnabled('#open-pack'), false);
    assert.deepEqual(errors, []);
  });

  test('a pack that completes a set says so', async (t) => {
    const missing = STICKERS.filter(({ rarity }) => rarity === 1);
    const { page } = await openHome(t, {
      saved: { packs: 60, stickers: STICKERS.filter((sticker) => !missing.includes(sticker)).map(({ id }) => id) },
    });
    await page.click('#stickers-button');
    await page.click('#open-pack');
    while (!await page.innerText('#pack-news')) await page.click('#open-next');
    assert.match(await page.innerText('#pack-news'), /set complete/i);
  });

  test('packs are opened into the sticker book', async (t) => {
    const { page, errors } = await openHome(t, { saved: { packs: 1 } });
    assert.ok(await isReady(page, '#stickers-button'));
    await page.click('#stickers-button');
    await page.click('#open-pack');
    assert.equal(await page.locator('#opened .sticker').count(), PACK_SIZE);
    assert.equal(await page.isEnabled('#open-pack'), false);
    const owned = () => page.evaluate(() => JSON.parse(localStorage.getItem('jem-solitaire')).stickers);
    const stickers = await owned();
    assert.ok(stickers.length > 0);
    await page.reload();
    assert.deepEqual(await owned(), stickers);
    assert.ok(!await isReady(page, '#stickers-button'));
    assert.deepEqual(errors, []);
  });

  test('tokens buy missing stickers', async (t) => {
    const missing = SET.stickers[3];
    const stickers = SET.stickers.filter((sticker) => sticker !== missing).map(({ id }) => id);
    const { page } = await openHome(t, { saved: { stickers, tokens: priceOf(missing) } });
    await page.click('#stickers-button');
    assert.equal(await page.locator('#sticker-list .missing').count(), 1);
    await page.click('#sticker-list .missing');
    assert.equal(await page.locator('#sticker-list .missing').count(), 0);
    assert.equal(await page.innerText('#tokens'), '0');
    assert.match(await page.innerText('#sticker-news'), /complete/i);
    await page.click('#set-tabs button >> nth=1');
    assert.equal(await page.locator('#sticker-list .missing').count(), 6);
    assert.equal(await page.locator('#sticker-list .missing:enabled').count(), 0);
  });

  test('the sticker book turns between two halves of its sets', async (t) => {
    const { page, errors } = await openHome(t, { saved: { stickers: [SETS[8].stickers[0].id] } });
    await page.click('#stickers-button');
    const tabs = () => page.locator('#set-tabs button').allInnerTexts();
    assert.deepEqual((await tabs()).map((text) => text.split('\n')[0]), SETS.slice(0, 8).map(({ name }) => name));
    await page.click('#more-sets');
    assert.deepEqual((await tabs()).map((text) => text.split('\n')[0]), SETS.slice(8).map(({ name }) => name));
    assert.ok((await page.innerText('#sticker-list')).includes(SETS[8].stickers[0].name));
    await page.click('#set-tabs button >> nth=2');
    assert.ok((await page.getAttribute('#sticker-list .missing >> nth=0', 'aria-label')).includes(SETS[10].stickers[0].name));
    await page.click('#more-sets');
    assert.ok((await tabs())[0].startsWith(SETS[0].name));
    assert.deepEqual(errors, []);
  });
});
