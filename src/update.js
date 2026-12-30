/** Loads new versions of the game. */
const RELOADED = 'jem-solitaire-reloaded';
const UPDATING = 'jem-solitaire-updating';
/** How long to wait before loading the same version again. Servers may send the old page for some minutes. */
const RETRY_MS = 10 * 60_000;

const versionIn = (text) => text.match(/ui\.js\?v=(\w+)/)?.[1];
const current = versionIn(document.querySelector('script[src]').src);

/** The version on the server, if it is another one and the last check reached the server. */
let latest = null;

/** Asks the server for its version. Without a connection the game goes on as it is. */
export async function checkForUpdate() {
  latest = null;
  try {
    // This also replaces the browser's copy of the page, which the reload uses.
    const response = await fetch(location.href, { cache: 'reload' });
    const version = response.ok ? versionIn(await response.text()) : undefined;
    if (version && version !== current) latest = version;
  } catch { /* Check again next time. */ }
}

/** Loads the new version, if there is one. Call it right after a check, as a reload without a connection ends the game. */
export function applyUpdate() {
  try {
    if (!latest) return;
    const [version, time] = (sessionStorage.getItem(RELOADED) ?? '').split(' ');
    if (version === latest && Date.now() - time < RETRY_MS) return;
    sessionStorage.setItem(RELOADED, `${latest} ${Date.now()}`);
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
