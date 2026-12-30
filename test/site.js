import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const BASE = '/jem-solitaire/';
const TYPES = {
  html: 'text/html', js: 'text/javascript', css: 'text/css', webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', mp3: 'audio/mpeg',
};

export const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

/** Serves the project under a subdirectory, as GitHub Pages does. */
export async function serve() {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const file = pathname.slice(BASE.length).replace(/(^|\/)$/, '$1index.html');
    try {
      if (!pathname.startsWith(BASE)) throw new Error('outside the site');
      const body = read(file);
      response.writeHead(200, { 'Content-Type': TYPES[file.split('.').at(-1)] }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const close = () => {
    server.closeAllConnections();
    server.close();
  };
  return { url: `http://localhost:${server.address().port}${BASE}`, close };
}
