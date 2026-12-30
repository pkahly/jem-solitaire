import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { seededRng } from '../src/deck.js';
import { dayOf } from '../src/gifts.js';
import { drawSticker, SETS, STICKERS } from '../src/stickers.js';

test('there are four sets of six stickers, each from common to rare', () => {
  assert.equal(SETS.length, 4);
  assert.equal(new Set(STICKERS.map(({ id }) => id)).size, 24);
  for (const { name, stickers } of SETS) {
    assert.ok(name);
    assert.deepEqual(stickers.map(({ rarity }) => rarity), [1, 1, 2, 3, 4, 5]);
    for (const { id, name: sticker } of stickers) {
      assert.ok(sticker);
      assert.ok(existsSync(new URL(`../assets/stickers/${id}.webp`, import.meta.url)), id);
    }
  }
});

test('every sticker can be drawn, and rarer ones less often', () => {
  const rng = seededRng(1);
  const drawn = Array.from({ length: 20_000 }, () => drawSticker(rng));
  const counts = [1, 2, 3, 4, 5].map((rarity) => drawn.filter((sticker) => sticker.rarity === rarity).length);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] < counts[i - 1], counts.join());
  assert.equal(new Set(drawn).size, STICKERS.length);
});

test("a day follows the player's own clock", () => {
  assert.equal(dayOf(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
  assert.equal(dayOf(new Date(2027, 0, 6, 0, 0)), '2027-01-06');
});
