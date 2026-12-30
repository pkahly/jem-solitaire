import { readFileSync } from 'node:fs';
import * as kit from 'web-game-kit';

const root = new URL('../', import.meta.url);

export const read = (path) => readFileSync(new URL(path, root));
export const serve = () => kit.serve(root);
