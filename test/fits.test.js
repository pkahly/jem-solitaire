import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels.js';
import { open, SCREENS } from './browser.js';

describe('layout', { concurrency: 4 }, () => {
  for (const [screen, viewport] of Object.entries(SCREENS)) {
    test(`every level fits a ${screen}`, async (t) => {
      const { page } = await open(t, { viewport });
      for (const level of LEVELS.keys()) {
        await page.selectOption('#level', String(level + 1));
        const { boxes, scrolls } = await page.evaluate(() => ({
          boxes: [...document.querySelectorAll('.card, button, select, #status, #streak, #coins')].filter((e) => e.checkVisibility() && !e.closest('#played > [aria-hidden]'))
            .map((e) => ({ ...e.getBoundingClientRect().toJSON(), name: e.id || e.dataset.index, board: Boolean(e.closest('#board')) })),
          scrolls: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth,
        }));
        assert.ok(!scrolls);
        for (const { x, y, right, bottom, name } of boxes) {
          assert.ok(x >= 0 && y >= 0 && right <= viewport[0] + 0.5 && bottom <= viewport[1] + 0.5, `${name} on screen`);
        }
        const others = boxes.filter(({ board }) => !board);
        for (const a of boxes) for (const b of others) {
          if (a === b) continue;
          assert.ok(a.right <= b.x + 0.5 || b.right <= a.x + 0.5 || a.bottom <= b.y + 0.5 || b.bottom <= a.y + 0.5, `${a.name} overlaps ${b.name}`);
        }
        assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.badge')].filter((badge) => {
          const [inner, outer] = [badge, badge.parentElement].map((e) => e.getBoundingClientRect());
          return inner.x < outer.x || inner.right > outer.right || inner.bottom > outer.bottom;
        }).map(({ id }) => id)), [], 'badges stay on their cards');
        assert.ok(await page.evaluate(() => document.querySelector('header').getBoundingClientRect().top === 0), 'the header is on top');

        const cards = boxes.filter(({ board }) => board);
        assert.ok(cards[0].width >= 40, `cards are ${cards[0].width}px wide`);

        const { title, above, below, hand } = await page.evaluate(() => {
          const [board, main] = ['#board', 'main'].map((e) => document.querySelector(e).getBoundingClientRect());
          const h1 = document.querySelector('h1');
          return {
            title: h1.scrollWidth <= h1.clientWidth,
            above: board.top - main.top,
            below: main.bottom - board.bottom,
            hand: document.getElementById('current').offsetWidth / Math.min(innerWidth, innerHeight),
          };
        });
        assert.ok(title, 'the title is shown in full or not at all');
        assert.ok(Math.abs(above - below) < 2, 'the board is centered');
        assert.ok(hand >= 0.115, 'the current card is easy to see');
      }
    });
  }
});
