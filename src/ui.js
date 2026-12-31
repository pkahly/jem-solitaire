/** The home screen with its scene and album, entering a level, and saving progress. */
import { keepUpdated, wasUpdated } from '../offline.js';
import { seededRng } from './deck.js';
import { entryCost, SCENE_COINS } from './economy.js';
import { $, makeButton, showCost, showTabs } from './page.js';
import {
  canDoTask, canEnter, doTask, enter, giveUp, hasNextScene, isSceneDone, layoutOf, load, nextScene, readSave, record, save,
} from './progress.js';
import { initRewards, renderRewards } from './rewards.js';
import { ALBUMS, SCENES } from './scenes.js';
import { initSound, isWanted, playEffect, setMusicScreen, toggle } from './sound.js';
import { setPannable, showScene, showTask } from './stage.js';
import { closeTable, openTable } from './table.js';

const params = new URLSearchParams(location.search);
const rng = params.has('seed') ? seededRng(Number(params.get('seed'))) : Math.random;

const progress = load();
/** The save that `progress` comes from. */
let known = readSave();
const stakes = [...document.querySelectorAll('[data-multiplier]')];

/** Whether another tab has saved progress that this one does not have. */
const isStale = () => readSave() !== known;

/** Saves, or takes over what another tab has saved instead of overwriting it. */
function saveProgress() {
  if (isStale()) {
    location.reload();
    return;
  }
  save(progress);
  known = readSave();
}

/** What to know about the special cards of a level. */
const TIPS = {
  runner: 'Cards with an arrow go up or down one rank with every move.',
  locked: 'Uncover every key to open the padlocks.',
  thicket: 'Uncover every firefly jar to clear the thicket.',
  flower: 'Clear flowers before they wilt to earn coins.',
  magpie: 'The magpie blocks a card, then hops to the next open one.',
  mirror: 'Mirrors copy the current card, a moment later. Be quick!',
};

/** How many tasks are being shown on the scene. */
let restoring = 0;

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
  renderRewards();
}

function showHome() {
  closeTable();
  renderHome();
  showScreen('home');
  lookForUpdate();
}

/** Whether the player sees only the home screen, without a dialog or a scene of the album. */
const isHome = () => !$('home').hidden && !$('home').classList.contains('viewing') && !document.querySelector('dialog[open]');

/** Looks for a new version of the game. It loads when that does not interrupt anything. */
const lookForUpdate = keepUpdated({
  canReload: () => isHome() && restoring === 0,
});

function showLevel() {
  $('level-name').textContent = levelName();
  showScreen('level');
  openTable(progress.game, () => {
    record(progress);
    saveProgress();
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
    cost.textContent = done ? '✓' : String(task.cost);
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
  saveProgress();
  renderHome();
  playEffect('restore');
  restoring++;
  await showTask($('scene'), currentScene().tasks[task]);
  restoring--;
  // Something else may have been opened meanwhile.
  if (isSceneDone(progress) && isHome()) showSceneDone();
  else lookForUpdate();
}

function showSceneDone() {
  const more = hasNextScene(progress);
  $('scene-done-title').textContent = `${currentScene().name} is restored!`;
  const next = albumOf(more ? SCENES[progress.scene + 1] : currentScene());
  const opened = next !== albumOf(currentScene()) ? ` A new album opens: ${ALBUMS[next].name}.` : '';
  $('scene-done-text').textContent = more ? `You earned ${SCENE_COINS} coins.${opened}`
    : 'The whole woodland and all the lands beyond are back to life. Keep playing to collect coins and stickers.';
  $('next-scene').hidden = !more;
  playEffect('win');
  $('scene-done').showModal();
}

const albumOf = (scene) => ALBUMS.findIndex(({ scenes }) => scenes.includes(scene));

function renderAlbum(album) {
  $('album-title').textContent = ALBUMS[album].name;
  showTabs($('album-tabs'), ALBUMS.map((_, i) => `${i + 1}`), album, renderAlbum);
  ALBUMS.forEach(({ name }, i) => $('album-tabs').children[i].setAttribute('aria-label', name));
  $('album-list').replaceChildren(...ALBUMS[album].scenes.map((scene) => {
    const view = document.createElement('span');
    view.className = 'view';
    const number = SCENES.indexOf(scene);
    const reached = number <= progress.scene;
    const done = number < progress.scene ? [...scene.tasks.keys()] : progress.done;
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
}

function showAlbum() {
  renderAlbum(albumOf(currentScene()));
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
    lookForUpdate();
  }
  setPannable($('scene'), Boolean(scene));
}

for (const button of stakes) {
  button.addEventListener('click', () => {
    $('entry').close();
    if (!enter(progress, Number(button.dataset.multiplier), rng)) return;
    saveProgress();
    playEffect('deal');
    showLevel();
  });
}
$('play').addEventListener('click', () => (progress.game ? showLevel() : showEntry()));
$('tasks-button').addEventListener('click', showTasks);
$('next-scene').addEventListener('click', () => {
  $('scene-done').close();
  if (!nextScene(progress)) return;
  saveProgress();
  renderHome();
  drawScene();
});
$('album-button').addEventListener('click', showAlbum);
$('view-back').addEventListener('click', () => viewScene());
$('leave').addEventListener('click', showHome);
$('finish').addEventListener('click', showHome);
$('give-up').addEventListener('click', () => {
  giveUp(progress);
  saveProgress();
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
  if (/** @type {Element} */ (target).closest('button:not(.card, #undo, #take-back)')) playEffect('tap');
});
for (const id of ['rules-button', 'home-rules']) $(id).addEventListener('click', () => $('rules').showModal());

function takeOverSave() {
  if (!document.hidden && isStale()) location.reload();
}
window.addEventListener('storage', takeOverSave);
document.addEventListener('visibilitychange', takeOverSave);

initSound();
initRewards(progress, rng, () => {
  saveProgress();
  renderHome();
});
for (const kind of ['music', 'effects']) showSwitch(kind);
drawScene();
// Updates happen on the home screen, so they lead back there.
const updated = wasUpdated();
if (progress.game && !updated) {
  showLevel();
} else {
  showHome();
}

