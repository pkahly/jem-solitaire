/** Loads new versions of the game. */
const RELOADED = 'jem-solitaire-reloaded';
const UPDATING = 'jem-solitaire-updating';

const versionIn = (text) => text.match(/ui\.js\?v=(\w+)/)?.[1];
const current = versionIn(document.querySelector('script[src]').src);

/** The version on the server, if it is another one. */
let latest = null;

/** Asks the server for its version. Without a connection the game goes on as it is. */
export async function checkForUpdate() {
  try {
    // This also replaces the browser's copy of the page, which the reload uses.
    const response = await fetch(location.href, { cache: 'reload' });
    const version = response.ok ? versionIn(await response.text()) : undefined;
    latest = version && version !== current ? version : null;
  } catch { /* Check again next time. */ }
}

/** Loads the new version, if there is one. It tries each version once, in case the server still sends the old page. */
export function applyUpdate() {
  try {
    if (!latest || sessionStorage.getItem(RELOADED) === latest) return;
    sessionStorage.setItem(RELOADED, latest);
    sessionStorage.setItem(UPDATING, 'yes');
  } catch {
    return;
  }
  location.reload();
}

/** Tells, once, whether the page was just loaded by an update. */
export function wasUpdated() {
  try {
    const updated = sessionStorage.getItem(UPDATING) !== null;
    sessionStorage.removeItem(UPDATING);
    return updated;
  } catch {
    return false;
  }
}
