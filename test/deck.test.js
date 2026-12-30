import test from 'node:test';
import assert from 'node:assert/strict';
import { cardName, makeDeck, seededRng, shuffle } from '../src/deck.js';

test('deck has 52 unique cards', () => {
  assert.equal(new Set(makeDeck()).size, 52);
});

test('shuffling keeps every card, and a seed fixes the order', () => {
  const shuffled = (seed) => shuffle(makeDeck(), seededRng(seed));
  assert.deepEqual(shuffled(1).sort(), makeDeck().sort());
  assert.deepEqual(shuffled(1), shuffled(1));
  assert.notDeepEqual(shuffled(1), shuffled(2));
});

test('cards have spoken names', () => {
  assert.deepEqual(['AS', 'TH', '7D', 'KC'].map(cardName),
    ['ace of spades', '10 of hearts', '7 of diamonds', 'king of clubs']);
});
