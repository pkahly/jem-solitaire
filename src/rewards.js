/** The daily gift and the sticker book. */
import { assetUrl } from './assets.js';
import { dayOf, GIFTS } from './gifts.js';
import { $, animate, makeButton, showTabs } from './page.js';
import { buySticker, canClaimGift, claimGift, openPack } from './progress.js';
import { playEffect } from './sound.js';
import { priceOf, SET_COINS, SETS } from './stickers.js';

let progress;
let rng;
/** Called after every change. */
let onChange;
/** The number of the set shown. */
let shownSet = 0;
/** How many sets have their tabs shown at once. */
const HALF = SETS.length / 2;

const today = () => dayOf(new Date());
const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;
/** @param {{ coins: number, packs?: number }} gift */
const describeGift = ({ coins, packs }) => `${coins} coins${packs ? ` and ${plural(packs, 'sticker pack')}` : ''}`;

function makeElement(tag, className, ...content) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...content);
  return element;
}

function renderGift() {
  const { day } = progress.gift;
  const ready = canClaimGift(progress, today());
  $('gift-days').replaceChildren(...GIFTS.map((gift, i) => {
    const tile = makeElement('li', 'gift-day', makeElement('b', '', `${i + 1}`), makeElement('span', 'coins', `${gift.coins}`));
    if (gift.packs) tile.append(makeElement('span', 'packs', `${gift.packs}`));
    tile.classList.toggle('claimed', i < day);
    tile.classList.toggle('next', i === day);
    tile.setAttribute('aria-label', `Gift ${i + 1}: ${describeGift(gift)}${i < day ? ', claimed' : ''}`);
    return tile;
  }));
  $('gift-text').textContent = ready ? `Today: ${describeGift(GIFTS[day])}.` : 'Come back tomorrow for the next gift.';
  $('claim').hidden = !ready;
}

function makeSticker({ id, name }) {
  const image = new Image();
  image.src = assetUrl(`stickers/${id}.webp`);
  image.alt = '';
  return makeElement('span', 'sticker', image, name);
}

function makeRarity({ rarity }) {
  const stars = makeElement('span', 'rarity', '★'.repeat(rarity));
  stars.setAttribute('role', 'img');
  stars.setAttribute('aria-label', `Rarity ${rarity}`);
  return stars;
}

function renderStickers() {
  const isOwned = ({ id }) => progress.stickers.includes(id);
  $('tokens').textContent = progress.tokens;
  $('open-pack').disabled = progress.packs === 0;
  $('open-pack').textContent = progress.packs > 0 ? `Open a pack (${progress.packs})` : 'No packs';
  const first = shownSet < HALF ? 0 : HALF;
  $('more-sets').textContent = first === 0 ? 'More sets' : 'First sets';
  showTabs($('set-tabs'), SETS.slice(first, first + HALF).map(({ name, stickers }) => `${name}\n${stickers.filter(isOwned).length}/${stickers.length}`), shownSet - first, (i) => {
    shownSet = first + i;
    renderStickers();
  });
  $('sticker-list').replaceChildren(...SETS[shownSet].stickers.map((sticker) => {
    const picture = makeSticker(sticker);
    const rarity = makeRarity(sticker);
    if (isOwned(sticker)) return makeElement('div', 'owned', picture, rarity);
    const button = makeButton(picture, rarity, makeElement('span', 'tokens', `${priceOf(sticker)}`));
    button.classList.add('missing');
    button.disabled = progress.tokens < priceOf(sticker);
    button.setAttribute('aria-label', `Get ${sticker.name} for ${priceOf(sticker)} tokens`);
    button.addEventListener('click', () => {
      const bought = buySticker(progress, sticker);
      if (bought) $('sticker-news').textContent = takeOver([bought]);
    });
    return button;
  }));
}

/** Saves the change, and shows stickers just received in the book. Returns what to say about completed sets. */
function takeOver(news) {
  onChange();
  const first = news.find(({ isNew }) => isNew);
  if (first) shownSet = SETS.findIndex(({ stickers }) => stickers.includes(first.sticker));
  renderStickers();
  const completed = news.flatMap(({ completed: set }) => (set ? [`${set.name} set complete: ${SET_COINS} coins!`] : []));
  playEffect(completed.length > 0 ? 'win' : 'restore');
  return completed.join(' ');
}

/** Opens a pack, and shows in a dialog what was inside. */
function showPack() {
  const news = openPack(progress, rng);
  if (!news) return;
  $('sticker-news').textContent = '';
  $('pack-news').textContent = takeOver(news);
  $('opened').replaceChildren(...news.map(({ sticker, isNew }) => {
    const picture = makeSticker(sticker);
    picture.append(makeRarity(sticker), makeElement('b', isNew ? '' : 'tokens', isNew ? 'New!' : `+${sticker.rarity}`));
    return picture;
  }));
  $('open-next').hidden = progress.packs === 0;
  $('open-next').textContent = `Open another (${progress.packs})`;
  if (!$('pack').open) $('pack').showModal();
  for (const picture of $('opened').children) animate(picture, { scale: [0, 1.15, 1] }, 400);
}

/** Shows on the home screen what can be collected. */
export function renderRewards() {
  $('gift-button').classList.toggle('ready', canClaimGift(progress, today()));
  $('stickers-button').classList.toggle('ready', progress.packs > 0);
  $('stickers-button').textContent = progress.packs > 0 ? `Stickers (${progress.packs})` : 'Stickers';
}

export function initRewards(shown, random, changed) {
  progress = shown;
  rng = random;
  onChange = changed;
  $('gift-button').addEventListener('click', () => {
    renderGift();
    $('gift').showModal();
  });
  $('claim').addEventListener('click', () => {
    if (!claimGift(progress, today())) return;
    onChange();
    renderGift();
    playEffect('coins');
  });
  $('stickers-button').addEventListener('click', () => {
    $('sticker-news').textContent = '';
    renderStickers();
    $('stickers').showModal();
  });
  $('more-sets').addEventListener('click', () => {
    shownSet = shownSet < HALF ? HALF : 0;
    renderStickers();
  });
  for (const id of ['open-pack', 'open-next']) $(id).addEventListener('click', showPack);
  // A new day may have begun meanwhile.
  document.addEventListener('visibilitychange', renderRewards);
}
