import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { stampedFiles } from '../scripts/stamp.js';
import { read } from './site.js';

const root = new URL('../', import.meta.url);
const html = read('index.html').toString();

test('the page references the current versions', () => {
  for (const [file, content] of Object.entries(stampedFiles())) assert.ok(read(file).toString() === content, `${file} is outdated. Run: npm run stamp`);
});

test('every module the page loads is versioned', () => {
  for (const file of globSync('src/*.js', { cwd: root })) {
    assert.match(html, new RegExp(`"(\\./)?${file}\\?v=\\w{10}"`), file);
  }
  assert.match(html, /"style\.css\?v=\w{10}"/);
});

test('pictures and sounds are versioned', () => {
  const [, version] = html.match(/<meta name="assets-version" content="(\w{10})">/);
  const urls = [...read('style.css').toString().matchAll(/url\("([^"]+)"\)/g)].map(([, url]) => url);
  assert.ok(urls.length > 0);
  for (const url of urls) assert.ok(url.endsWith(`?v=${version}`), url);
  for (const file of globSync('src/*.js', { cwd: root })) {
    if (file !== 'src/assets.js') assert.doesNotMatch(read(file).toString(), /['"`(]assets\//, `${file} uses assetUrl`);
  }
});
