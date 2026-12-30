import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { stamp } from '../scripts/stamp.js';
import { read } from './site.js';

const html = read('index.html').toString();

test('the page references the current asset version', () => {
  assert.equal(html, stamp(html), 'Run: npm run stamp');
});

test('every module the page loads is versioned', () => {
  for (const file of globSync('src/*.js', { cwd: new URL('../', import.meta.url) })) {
    assert.match(html, new RegExp(`"(\\./)?${file}\\?v=\\w{10}"`), file);
  }
  assert.match(html, /"style\.css\?v=\w{10}"/);
});
