import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ALBUMS, LAYERS, SCENES } from '../src/scenes.js';

const asset = (path) => existsSync(new URL(`../assets/${path}`, import.meta.url));

test('each album has five scenes, which cost more stars in the later albums', () => {
  assert.equal(ALBUMS.length, 8);
  assert.deepEqual(ALBUMS.flatMap(({ scenes }) => scenes), SCENES);
  assert.equal(new Set(SCENES.map(({ id }) => id)).size, 40);
  const costs = SCENES.map(({ tasks }) => tasks.reduce((sum, { cost }) => sum + cost, 0));
  assert.deepEqual(costs, [6, 6, 6, 6, 10, 14, 17, 20].flatMap((cost) => Array(5).fill(cost)));
  for (const { name, scenes } of ALBUMS) {
    assert.ok(name);
    assert.equal(scenes.length, 5);
  }
});

for (const { id, name, tasks } of SCENES) {
  test(`${name} is restored completely, by tasks that all show something`, () => {
    assert.deepEqual(tasks.flatMap(({ layers }) => layers ?? []).sort(), [...LAYERS].sort());
    for (const { name: task, cost, layers = [], objects = [] } of tasks) {
      assert.ok(task && cost > 0);
      assert.ok(layers.length + objects.length > 0, task);
    }
  });

  test(`${name} has all its pictures`, () => {
    for (const layer of LAYERS) assert.ok(asset(`scenes/${id}/${layer}.webp`), layer);
    for (const { image } of tasks.flatMap(({ objects }) => objects ?? [])) assert.ok(asset(`creatures/${image}.webp`), image);
  });

  test(`everything in ${name} can be seen on a tall phone`, () => {
    // A 9:20 screen shows the middle 28% of a scene.
    for (const { image, x, y, width } of tasks.flatMap(({ objects }) => objects ?? [])) {
      assert.ok(x - width / 2 >= 36 && x + width / 2 <= 64, image);
      assert.ok(y > 0 && y <= 88, `${image} is above the buttons`);
    }
  });
}
