/** Returns the address of a picture or sound. It has a version, so that browsers never use an outdated copy. */
export const assetUrl = (path) => `assets/${path}?v=${document.querySelector('meta[name="assets-version"]').content}`;
