/** Shows a scene of the album, as far as it is restored. */
import { assetUrl } from './assets.js';
import { animate } from './page.js';
import { LAYERS } from './scenes.js';

function makeLayer({ id }, layer) {
  const image = new Image();
  image.className = 'layer';
  image.dataset.layer = layer;
  image.src = assetUrl(`scenes/${id}/${layer}.webp`);
  image.alt = '';
  return image;
}

function makeObject({ image: name, x, y, width }) {
  const image = new Image();
  image.className = 'object';
  image.src = assetUrl(`creatures/${name}.webp`);
  image.alt = '';
  Object.assign(image.style, { left: `${x - width / 2}%`, bottom: `${100 - y}%`, width: `${width}%` });
  return image;
}

/** Draws a scene in `view`, given the numbers of the tasks that are done. */
export function showScene(view, scene, done) {
  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.append(...LAYERS.map((layer) => makeLayer(scene, layer)));
  view.replaceChildren(stage);
  for (const [i, { layers = [] }] of scene.tasks.entries()) {
    for (const layer of layers) stage.querySelector(`[data-layer="${layer}"]`).classList.toggle('faded', !done.includes(i));
  }
  stage.append(...done.flatMap((i) => scene.tasks[i].objects ?? []).map(makeObject));
}

/** Lets the player pan around the scene in `view`, or not. Either way it shows the bottom and the middle at first. */
export function setPannable(view, pannable) {
  view.classList.toggle('pannable', pannable);
  if (pannable) view.scrollTo((view.scrollWidth - view.clientWidth) / 2, view.scrollHeight);
  else view.scrollTo(0, 0);
}

/**
 * Shows a task being done, and waits until it is.
 * @param {any} view
 * @param {{ layers?: string[], objects?: any[] }} task
 */
export async function showTask(view, { layers = [], objects = [] }) {
  const stage = view.firstElementChild;
  for (const layer of layers) stage.querySelector(`[data-layer="${layer}"]`).classList.remove('faded');
  const added = objects.map(makeObject);
  stage.append(...added);
  await Promise.all([
    animate(stage, { opacity: [1, 1] }, layers.length > 0 ? 1200 : 0).finished,
    ...added.map((image) => animate(image, { scale: [0, 1.15, 1], transformOrigin: ['50% 100%', '50% 100%', '50% 100%'] }, 700).finished),
  ]);
}
