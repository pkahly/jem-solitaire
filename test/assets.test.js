import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { read } from './site.js';

test('modules get pictures and sounds with their version, from assetUrl', () => {
  for (const file of globSync('src/*.js', { cwd: new URL('../', import.meta.url) })) {
    if (file !== 'src/assets.js') assert.doesNotMatch(read(file).toString(), /['"`(]assets\//, `${file} uses assetUrl`);
  }
});
