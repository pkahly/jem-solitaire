/** The home screen with its scene and album, entering a level, and saving progress. */
import { seededRng } from './deck.js';
import { entryCost, SCENE_COINS } from './economy.js';
import { $, showCost } from './page.js';
import {
  canDoTask, canEnter, doTask, enter, giveUp, hasNextScene, isSceneDone, layoutOf, load, nextScene, record, save,
} from './progress.js';
import { SCENES } from './scenes.js';
import { initSound, isWanted, playEffect, setMusicScreen, toggle } from './sound.js';
import { showScene, showTask } from './stage.js';
import { closeTable, openTable } from './table.js';

const params = new URLSearchParams(location.search);
const rng = params.has('seed') ? seededRng(Number(params.get('seed'))) : Math.random;

const progress = load();
const stakes = [...document.querySelectorAll('[data-multiplier]')];

/** What to know about the special cards of a level. */
const TIPS = {
  runner: 'Cards with an arrow go up or down one rank with every move.',
  locked: 'Uncover every key to open the padlocks.',
  thicket: 'Uncover every firefly jar to clear the thicket.',
};

const levelName = () => `Level ${progress.level + 1}`;

function showScreen(id) {
  for (const screen of ['home', 'level']) $(screen).hidden = screen !== id;
  setMusicScreen(id);
}

const currentScene = () => SCENES[progress.scene];
const drawScene = () => showScene($('scene'), currentScene(), progress.done);
const canRestore = () => currentScene().tasks.some((_, task) => canDoTask(progress, task));

function renderHome() {
  $('stars').textContent = progress.stars;
  $('stars').setAttribute('aria-label', `Stars: ${progress.stars}`);
  $('home-coins').textContent = progress.coins;
  $('home-coins').setAttribute('aria-label', `Coins: ${progress.coins}`);
  $('play-action').textContent = progress.game ? 'Continue' : 'Play';
  $('play-level').textContent = levelName();
  $('tasks-button').classList.toggle('ready', canRestore() || (isSceneDone(progress) && hasNextScene(progress)));
}

function showHome() {
  closeTable();
  renderHome();
  showScreen('home');
}

function showLevel() {
  $('level-name').textContent = levelName();
  showScreen('level');
  openTable(progress.game, () => {
    record(progress);
    save(progress);
  });
}

function showEntry() {
  $('entry-title').textContent = `${levelName()}: ${layoutOf(progress.level).name}`;
  for (const button of stakes) {
    const multiplier = Number(button.dataset.multiplier);
    button.disabled = !canEnter(progress, multiplier);
    if (multiplier === 0) button.hidden = button.disabled;
    else showCost(button.querySelector('.coins'), entryCost(progress.level, multiplier));
  }
  $('entry-text').textContent = canEnter(progress, 0)
    ? 'Not enough coins. Practice is free, and winning it pays for a level.'
    : 'A higher stake costs more, and multiplies the coins you earn.';
  const { cards } = layoutOf(progress.level);
  const tips = Object.keys(TIPS).filter((mark) => cards.some((card) => card[mark])).map((mark) => TIPS[mark]);
  $('entry-tips').textContent = tips.join('\n');
  $('entry-tips').hidden = tips.length === 0;
  $('entry').showModal();
}

function makeButton(...content) {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(...content);
  return button;
}

function showTasks() {
  if (isSceneDone(progress)) {
    showSceneDone();
    return;
  }
  const { name, tasks } = currentScene();
  $('tasks-title').textContent = name;
  $('task-list').replaceChildren(...tasks.map((task, i) => {
    const done = progress.done.includes(i);
    const cost = document.createElement('span');
    cost.className = done ? '' : 'stars';
    cost.textContent = done ? '✓' : task.cost;
    const button = makeButton(task.name, ' ', cost);
    button.disabled = !canDoTask(progress, i);
    button.classList.toggle('done', done);
    button.addEventListener('click', () => restoreTask(i));
    return button;
  }));
  $('tasks').showModal();
}

async function restoreTask(task) {
  $('tasks').close();
  if (!doTask(progress, task)) return;
  save(progress);
  renderHome();
  playEffect('restore');
  await showTask($('scene'), currentScene().tasks[task]);
  // Something else may have been opened meanwhile.
  if (isSceneDone(progress) && !$('home').hidden && !document.querySelector('dialog[open]')) showSceneDone();
}

function showSceneDone() {
  const more = hasNextScene(progress);
  $('scene-done-title').textContent = `${currentScene().name} is restored!`;
  $('scene-done-text').textContent = more ? `You earned ${SCENE_COINS} coins.`
    : 'The whole woodland is back to life. Keep playing to collect stars and coins.';
  $('next-scene').hidden = !more;
  playEffect('win');
  $('scene-done').showModal();
}

function showAlbum() {
  $('album-list').replaceChildren(...SCENES.map((scene, i) => {
    const view = document.createElement('span');
    view.className = 'view';
    const reached = i <= progress.scene;
    const done = i < progress.scene ? [...scene.tasks.keys()] : progress.done;
    if (reached) showScene(view, scene, done);
    else view.textContent = '?';
    const button = makeButton(view, reached ? scene.name : 'Not reached yet');
    button.disabled = !reached;
    button.addEventListener('click', () => {
      $('album').close();
      viewScene(scene, done);
    });
    return button;
  }));
  $('album').showModal();
}

/** Shows a scene by itself, or the current one with the home screen (`scene` undefined). */
function viewScene(scene, done) {
  $('home').classList.toggle('viewing', Boolean(scene));
  $('view-back').hidden = !scene;
  if (scene) {
    showScene($('scene'), scene, done);
    $('view-back').focus();
  } else {
    drawScene();
  }
}

for (const button of stakes) {
  button.addEventListener('click', () => {
    $('entry').close();
    if (!enter(progress, Number(button.dataset.multiplier), rng)) return;
    save(progress);
    playEffect('deal');
    showLevel();
  });
}
$('play').addEventListener('click', () => (progress.game ? showLevel() : showEntry()));
$('tasks-button').addEventListener('click', showTasks);
$('next-scene').addEventListener('click', () => {
  $('scene-done').close();
  if (!nextScene(progress)) return;
  save(progress);
  renderHome();
  drawScene();
});
$('album-button').addEventListener('click', showAlbum);
$('view-back').addEventListener('click', () => viewScene());
$('leave').addEventListener('click', showHome);
$('finish').addEventListener('click', showHome);
$('give-up').addEventListener('click', () => {
  giveUp(progress);
  save(progress);
  showHome();
});
// Closing the win with Escape also leads on.
$('result').addEventListener('close', () => { if (!$('level').hidden && !progress.game) showHome(); });
const showSwitch = (kind) => $(`${kind}-switch`).setAttribute('aria-checked', isWanted(kind));
for (const kind of ['music', 'effects']) {
  $(`${kind}-switch`).addEventListener('click', () => {
    toggle(kind);
    showSwitch(kind);
  });
}
document.addEventListener('click', ({ target }) => {
  if (target.closest('button:not(.card, #undo, #take-back)')) playEffect('tap');
});
for (const id of ['rules-button', 'home-rules']) $(id).addEventListener('click', () => $('rules').showModal());

initSound();
for (const kind of ['music', 'effects']) showSwitch(kind);
drawScene();
if (progress.game) showLevel();
else showHome();
