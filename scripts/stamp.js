import { createHash } from 'node:crypto';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => readFileSync(root + file, 'utf8');

/** Hashes the names and contents of files, given as pairs. */
function hash(files) {
  const sum = createHash('sha256');
  for (const [name, content] of files) sum.update(`${name}\n`).update(content);
  return sum.digest('hex').slice(0, 10);
}

/**
 * Returns the contents of the page and the styles with current versions in their URLs.
 * Pictures and sounds have their own version, so changing the code does not download them again.
 */
export function stampedFiles() {
  const assets = globSync('assets/**/*.{svg,webp,mp3}', { cwd: root }).sort();
  const assetsVersion = hash(assets.map((file) => [file, readFileSync(root + file)]));
  const css = read('style.css').replaceAll(/url\("(assets\/[^"?]+)(\?v=\w+)?"\)/g, `url("$1?v=${assetsVersion}")`);
  const page = read('index.html').replace(/(name="assets-version" content=")\w*/, `$1${assetsVersion}`);
  // The page counts too, so that a change to it alone is noticed as a new version.
  const code = globSync('src/*.js', { cwd: root }).sort().map((file) => [file, read(file)]);
  const version = hash([['style.css', css], ['index.html', page.replaceAll(/\?v=\w+/g, '')], ...code]);
  return { 'style.css': css, 'index.html': page.replaceAll(/\?v=\w+/g, `?v=${version}`) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [file, content] of Object.entries(stampedFiles())) writeFileSync(root + file, content);
}
