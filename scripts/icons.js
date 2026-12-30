import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serve } from '../test/site.js';

/** Renders the app icons from the game's art, in the PNG sizes that phones use. */
const icons = new URL('../assets/icons/', import.meta.url);
const [browser, { url, close }] = await Promise.all([chromium.launch(), serve()]);
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.goto(`${url}manifest.webmanifest`);
  // The background fills the square and the gem stays in the central 80% circle, so launchers can crop to any shape.
  await page.setContent(`<style>
    body { margin: 0; height: 100vh; background-position: 45% 100%; background-size: auto 100%;
      background-image: url(${url}assets/scenes/meadow/near.webp), url(${url}assets/scenes/meadow/far.webp), url(${url}assets/scenes/meadow/sky.webp) }
    img { position: absolute; left: 5%; top: 10%; width: 90%; filter: drop-shadow(0 1vh 2vh #0009) }
  </style><img src="${url}assets/icons/ruby.svg">`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: fileURLToPath(new URL(`icon-${size}.png`, icons)) });
}
await browser.close();
close();
