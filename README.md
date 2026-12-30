# Jem Solitaire

A TriPeaks-style solitaire adventure for desktop and phone browsers. No build step or runtime dependencies.

The design and milestones are in [docs/PLAN.md](docs/PLAN.md). Levels are playable with streaks and boosters; saved progress and scenes are next.

Play at <https://pkahly.github.io/jem-solitaire/>.

```sh
npm start   # serve on http://localhost:8000
npm test    # rules, solver and browser tests
```

The browser tests use Playwright. Set it up once with `npm install && npx playwright install chromium`.

After changing `style.css` or `src/`, run `npm run stamp`. It updates the version in the asset URLs so browsers never mix cached files from different releases.

- `src/deck.js`: cards, shuffling and seeded randomness
- `src/levels.js`: level layouts, and which cards cover which
- `src/economy.js`: what things cost and pay
- `src/game.js`: rules and state of one level
- `src/solver.js`: finds winning plays, so that every deal can be won without buying anything
- `src/ui.js`: browser interface

URL options for testing: `?seed=5` fixes the shuffles, `?level=2` opens a level.

Card art: Adrian Kennard, CC0. See [assets/cards/SOURCE.md](assets/cards/SOURCE.md). Scenes and icons: Tiny Speck's Glitch, CC0. See [assets/scenes/SOURCE.md](assets/scenes/SOURCE.md) and [assets/icons/SOURCE.md](assets/icons/SOURCE.md).
