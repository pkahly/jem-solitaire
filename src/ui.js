/** The home screen, entering a level, and saving progress. */
import { seededRng } from './deck.js';
import { entryCost } from './economy.js';
import { $, showCost } from './page.js';
import { canEnter, enter, giveUp, layoutOf, load, record, save } from './progress.js';
import { closeTable, openTable } from './table.js';

const params = new URLSearchParams(location.search);
const rng = params.has('seed') ? seededRng(Number(params.get('seed'))) : Math.random;

const progress = load();
const stakes = [...document.querySelectorAll('[data-multiplier]')];

const levelName = () => `Level ${progress.level + 1}`;

function showScreen(id) {
  for (const screen of ['home', 'level']) $(screen).hidden = screen !== id;
}

function showHome() {
  closeTable();
  $('stars').textContent = progress.stars;
  $('stars').setAttribute('aria-label', `Stars: ${progress.stars}`);
  $('home-coins').textContent = progress.coins;
  $('home-coins').setAttribute('aria-label', `Coins: ${progress.coins}`);
  $('play-action').textContent = progress.game ? 'Continue' : 'Play';
  $('play-level').textContent = levelName();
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
  $('entry').showModal();
}

for (const button of stakes) {
  button.addEventListener('click', () => {
    $('entry').close();
    if (!enter(progress, Number(button.dataset.multiplier), rng)) return;
    save(progress);
    showLevel();
  });
}
$('play').addEventListener('click', () => (progress.game ? showLevel() : showEntry()));
$('leave').addEventListener('click', showHome);
$('finish').addEventListener('click', showHome);
$('give-up').addEventListener('click', () => {
  giveUp(progress);
  save(progress);
  showHome();
});
// Closing the win with Escape also leads on.
$('result').addEventListener('close', () => { if (!$('level').hidden && !progress.game) showHome(); });
for (const id of ['rules-button', 'home-rules']) $(id).addEventListener('click', () => $('rules').showModal());

if (progress.game) showLevel();
else showHome();
