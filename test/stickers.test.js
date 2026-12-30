import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { seededRng } from '../src/deck.js';
import { dayOf } from '../src/gifts.js';
import { drawSticker, SETS, STICKERS } from '../src/stickers.js';

test('there are eight sets of six stickers, each from common to rare', () => {
  assert.equal(SETS.length, 8);
  assert.equal(new Set(STICKERS.map(({ id }) => id)).size, 48);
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

test('the chances of the rarities are 42, 26, 17, 10 and 5 percent', () => {
  for (const [roll, rarity] of [[0, 1], [0.419, 1], [0.42, 2], [0.679, 2], [0.681, 3], [0.849, 3], [0.851, 4], [0.949, 4], [0.951, 5], [0.999, 5]]) {
    assert.equal(drawSticker(() => roll).rarity, rarity, `${roll}`);
  }
});

test("a day follows the player's own clock", () => {
  assert.equal(dayOf(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
  assert.equal(dayOf(new Date(2027, 0, 6, 0, 0)), '2027-01-06');
});
