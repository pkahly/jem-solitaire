/** Returns the browser's local storage, or undefined where it is blocked. */
export function browserStore() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
