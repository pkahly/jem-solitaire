import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels.js';
import { open, openHome, SCREENS } from './browser.js';

/** Lists the visible parts of the page, checking that they are on screen and that the page does not scroll. */
async function partsOnScreen(page) {
  const { boxes, width, height, scrolls } = await page.evaluate(() => ({
    boxes: [...document.querySelectorAll('.card, button, h1, h2, #status, #streak, .coins, .stars')]
      .filter((e) => e.checkVisibility() && !e.closest('[aria-hidden]') && (!document.querySelector('dialog[open]') || e.closest('dialog') === [...document.querySelectorAll('dialog[open]')].at(-1)))
      .map((e) => ({
        ...e.getBoundingClientRect().toJSON(),
        name: e.id || e.dataset.index || e.textContent,
        board: Boolean(e.closest('#board')),
        inside: Boolean(e.parentElement.closest('button')),
        cut: e.scrollWidth > e.clientWidth + 1 && !e.matches('.card'),
      })),
    width: innerWidth,
    height: innerHeight,
    scrolls: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth,
  }));
  assert.ok(!scrolls);
  for (const { x, y, right, bottom, name, cut } of boxes) {
    assert.ok(x >= -0.5 && y >= -0.5 && right <= width + 0.5 && bottom <= height + 0.5, `${name} on screen`);
    assert.ok(!cut, `${name} is shown in full`);
  }
  const others = boxes.filter(({ board, inside }) => !board && !inside);
  for (const a of boxes.filter(({ inside }) => !inside)) for (const b of others) {
    if (a === b) continue;
    assert.ok(a.right <= b.x + 0.5 || b.right <= a.x + 0.5 || a.bottom <= b.y + 0.5 || b.bottom <= a.y + 0.5, `${a.name} overlaps ${b.name}`);
  }
  return boxes;
}

describe('layout', { concurrency: 4 }, () => {
  for (const [screen, viewport] of Object.entries(SCREENS)) {
    test(`the home screen and level card fit a ${screen}`, async (t) => {
      const { page } = await openHome(t, { viewport, level: 100, coins: 99999, saved: { packs: 99, tokens: 999 } });
      await partsOnScreen(page);
      for (const [button, dialog] of [['#play', '#entry'], ['#tasks-button', '#tasks'], ['#album-button', '#album'],
        ['#gift-button', '#gift'], ['#stickers-button', '#stickers']]) {
        await page.click(button);
        await partsOnScreen(page);
        if (dialog === '#stickers') {
          await page.click('#open-pack');
          await partsOnScreen(page);
          await page.click('#pack .close');
        }
        await page.click(`${dialog} .close`);
      }
    });

    test(`the level card with the most tips fits a ${screen}`, async (t) => {
      const kinds = LEVELS.map(({ cards }) => ['runner', 'locked', 'thicket', 'flower', 'magpie', 'mirror'].filter((mark) => cards.some((card) => card[mark])).length);
      const { page } = await openHome(t, { viewport, level: 1 + LEVELS.length * 4 + kinds.indexOf(Math.max(...kinds)), coins: 99999 });
      await page.click('#play');
      await partsOnScreen(page);
    });

    for (const [i, { name }] of LEVELS.entries()) {
      test(`${name} fits a ${screen}`, async (t) => {
        const { page } = await open(t, { viewport, level: 100 - (99 % LEVELS.length) + i, coins: 99999, multiplier: 4 });
        const cards = (await partsOnScreen(page)).filter(({ board }) => board);
        assert.ok(cards[0].width >= 40, `cards are ${cards[0].width}px wide`);

        const { badges, header, above, below, hand } = await page.evaluate(() => {
          const box = (element) => element.getBoundingClientRect();
          const [board, main] = ['#board', '#table'].map((e) => box(document.querySelector(e)));
          return {
            badges: [...document.querySelectorAll('.card > .badge')].filter((badge) => {
              const [inner, outer] = [box(badge), box(badge.parentElement)];
              return inner.x < outer.x || inner.right > outer.right || inner.bottom > outer.bottom;
            }).map(({ id }) => id),
            header: box(document.querySelector('#level header')).top,
            above: board.top - main.top,
            below: main.bottom - board.bottom,
            hand: document.getElementById('current').offsetWidth / Math.min(innerWidth, innerHeight),
          };
        });
        assert.deepEqual(badges, [], 'badges stay on their cards');
        assert.equal(header, 0, 'the header is on top');
        assert.ok(Math.abs(above - below) < 2, 'the board is centered');
        assert.ok(hand >= 0.115, 'the current card is easy to see');
      });
    }
  }
});
