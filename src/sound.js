/**
 * Music and sound effects, and whether the player wants them. Most browsers allow them only after the first
 * tap or key. Some allow music at once, for example in an installed game.
 */
import { assetUrl } from './assets.js';
import { browserStore } from './store.js';

export const EFFECTS = [
  'coins', 'collect', 'deal', 'draw', 'lose', 'play', 'restore', 'reward', 'tap', 'thicket', 'undo', 'unlock', 'wild', 'win', 'wrong',
];
/** The track of each screen. */
export const MUSIC = { home: 'music-home', level: 'music-level' };

const KEY = 'jem-solitaire-sound';
const urlOf = (name) => assetUrl(`sounds/${name}.mp3`);

const wanted = { music: true, effects: true };
const buffers = {};
const tracks = {};
/**
 * Plays the effects. Null until the first tap or key.
 * @type {AudioContext | null}
 */
let context = null;
let screen = 'home';

async function loadEffect(name) {
  try {
    const response = await fetch(urlOf(name));
    if (response.ok && context) buffers[name] = await context.decodeAudioData(await response.arrayBuffer());
  } catch { /* Play on without this sound. */ }
}

function makeTrack(name) {
  const audio = new Audio(urlOf(name));
  audio.loop = true;
  document.body.append(audio);
  return audio;
}

/** Plays the track of the current screen, if any, and pauses the others. */
function updateMusic() {
  const current = wanted.music && !document.hidden ? MUSIC[screen] : null;
  for (const [name, audio] of Object.entries(tracks)) if (name !== current) audio.pause();
  if (!current) return;
  tracks[current] ??= makeTrack(current);
  tracks[current].play().catch(() => { /* The first tap or key tries again. */ });
}

/** Starts sound on the first tap or key, and continues it after an interruption. */
function allowSound() {
  if (!context) {
    if (!globalThis.AudioContext) return;
    context = new AudioContext();
    EFFECTS.forEach(loadEffect);
  }
  if (context.state !== 'running') context.resume().catch(() => {});
  updateMusic();
}

/** Plays a sound effect. A higher `rate` raises its pitch. */
export function playEffect(name, rate = 1) {
  if (!context || !wanted.effects || !buffers[name] || document.hidden) return;
  const source = context.createBufferSource();
  source.buffer = buffers[name];
  source.playbackRate.value = rate;
  source.connect(context.destination);
  source.start();
}

export function setMusicScreen(name) {
  screen = name;
  updateMusic();
}

export const isWanted = (kind) => wanted[kind];

/** Turns `music` or `effects` on or off. */
export function toggle(kind) {
  wanted[kind] = !wanted[kind];
  try {
    browserStore()?.setItem(KEY, JSON.stringify(wanted));
  } catch { /* The choice lasts until the page closes. */ }
  updateMusic();
}

export function initSound() {
  try {
    const saved = JSON.parse(browserStore()?.getItem(KEY) ?? '{}');
    for (const kind of Object.keys(wanted)) wanted[kind] = saved[kind] !== false;
  } catch { /* Keep the defaults. */ }
  // What counts as a tap differs between browsers.
  for (const event of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(event, allowSound, { capture: true });
  document.addEventListener('visibilitychange', updateMusic);
}
