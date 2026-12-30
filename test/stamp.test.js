import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, globSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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

test('stamping gives changed code and changed pictures new versions of their own', (t) => {
  const copy = mkdtempSync(join(tmpdir(), 'jem-solitaire-'));
  t.after(() => rmSync(copy, { recursive: true }));
  for (const path of ['index.html', 'style.css', 'package.json', 'src', 'scripts', 'assets']) {
    cpSync(fileURLToPath(new URL(path, root)), join(copy, path), { recursive: true });
  }
  const stamp = () => {
    execFileSync(process.execPath, [join(copy, 'scripts/stamp.js')]);
    const page = readFileSync(join(copy, 'index.html'), 'utf8');
    return { code: page.match(/ui\.js\?v=(\w+)/)[1], assets: page.match(/"assets-version" content="(\w+)"/)[1] };
  };
  const first = stamp();
  assert.deepEqual(stamp(), first, 'nothing changed');
  appendFileSync(join(copy, 'src/deck.js'), '\n');
  const second = stamp();
  assert.notEqual(second.code, first.code);
  assert.equal(second.assets, first.assets);
  appendFileSync(join(copy, globSync('assets/**/*.webp', { cwd: copy })[0]), ' ');
  const third = stamp();
  assert.notEqual(third.assets, second.assets);
  assert.notEqual(third.code, second.code, 'the page and styles name the pictures');
});
