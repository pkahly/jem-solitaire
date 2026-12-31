/** Browser helpers shared by the screens. */
const MOVE_MS = 260;
const FLIP_MS = 200;
const REWARD_MS = 600;

const stillness = matchMedia('(prefers-reduced-motion: reduce)');

export const $ = (id) => document.getElementById(id);

export function makeButton(...content) {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(...content);
  return button;
}

/** Fills `element` with a button for each name, and calls `choose` with the number of the one tapped. */
export function showTabs(element, names, current, choose) {
  element.replaceChildren(...names.map((name, i) => {
    const button = makeButton(name);
    button.setAttribute('aria-pressed', String(i === current));
    button.addEventListener('click', () => {
      choose(i);
      element.children[i].focus();
    });
    return button;
  }));
}

/** Shows a price, or nothing if it is free. */
export function showCost(element, cost) {
  element.textContent = cost;
  element.hidden = cost === 0;
}

export const animate = (element, frames, ms) => element.animate(frames, { duration: stillness.matches ? 0 : ms, easing: 'ease-out' });

/** Moves an element to its place from where another was. */
export function flyFrom(element, from) {
  const to = element.getBoundingClientRect();
  const offset = `${from.x - to.x}px ${from.y - to.y}px`;
  return animate(element, { translate: [offset, '0 0'], scale: [from.width / to.width, 1], transformOrigin: ['0 0', '0 0'] }, MOVE_MS);
}

export const flip = (element) => animate(element, { rotate: ['y 90deg', 'y 0deg'] }, FLIP_MS);
export const shake = (element) => animate(element, { translate: ['0', '-6px', '6px', '-4px', '4px', '0'] }, 300);
const bump = (element) => animate(element, { scale: [1, 1.25, 1] }, 300);

/** Removes an element, letting it fade first. Its id is free for a new one at once. */
export async function fadeOut(element) {
  element.removeAttribute('id');
  await animate(element, { opacity: [1, 0], scale: [1, 1.15] }, REWARD_MS).finished;
  element.remove();
}

/** Sends a temporary element from a place on the page to the middle of `target`. */
export async function send(element, from, target) {
  const to = target.getBoundingClientRect();
  element.classList.add('flying');
  element.setAttribute('aria-hidden', 'true');
  Object.assign(element.style, { left: `${from.x}px`, top: `${from.y}px` });
  document.body.append(element);
  const own = element.getBoundingClientRect();
  const offset = [to.x + to.width / 2 - own.x - own.width / 2, to.y + to.height / 2 - own.y - own.height / 2];
  await animate(element, {
    translate: ['0 0', '0 0', `${offset[0]}px ${offset[1]}px`], scale: [1, 1.3, 0.6], offset: [0, 0.35, 1],
  }, REWARD_MS).finished;
  element.remove();
  bump(target);
}
