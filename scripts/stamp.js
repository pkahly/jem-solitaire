import { createHash } from 'node:crypto';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

/** Sets the asset version in the page's HTML to a hash of the styles and scripts. */
export function stamp(html) {
  const hash = createHash('sha256');
  for (const file of globSync('{*.css,src/*.js}', { cwd: root }).sort()) hash.update(readFileSync(root + file));
  return html.replaceAll(/\?v=\w+/g, `?v=${hash.digest('hex').slice(0, 10)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(`${root}index.html`, stamp(readFileSync(`${root}index.html`, 'utf8')));
}
