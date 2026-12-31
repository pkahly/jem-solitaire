# Jem Solitaire

A TriPeaks-style solitaire adventure for desktop and phone browsers. No build step or runtime dependencies.

The design and milestones are in [docs/PLAN.md](docs/PLAN.md). Eight albums of scenes are playable, on 24 layouts, with daily gifts and a sticker book.

Play at <https://pkahly.github.io/jem-solitaire/>. Phones and desktop browsers can install it as an app from their menu.

```sh
npm start   # serve on http://localhost:8000
npm test    # rules, solver and browser tests
```

The browser tests use Playwright. Set it up once with `npm install && npx playwright install chromium`.

After changing `index.html`, `style.css`, `src/` or `assets/`, run `npm run stamp`. It updates the versions in the URLs, so browsers never mix cached files from different releases. The tests fail if it was forgotten. It also writes `offline.js` and `sw.js`, which save the game for offline play and load new versions, from the home screen. Both come from [web-game-kit](https://github.com/pkahly/web-game-kit).

- `src/deck.js`: cards, shuffling and seeded randomness
- `src/levels.js`: level layouts, and which cards cover which
- `src/economy.js`: what things cost and pay
- `src/game.js`: rules and state of one level
- `src/solver.js`: finds winning plays, so that every deal can be won without buying anything
- `src/progress.js`: level, stars, coins, gifts and stickers, saved in the browser's local storage
- `src/scenes.js`: the scenes of the albums and their tasks
- `src/sound.js`: music and sound effects, and their switches
- `src/assets.js`: versioned addresses of pictures and sounds
- `src/store.js`: the browser's local storage
- `src/stage.js`: draws a scene as far as it is restored
- `src/gifts.js`: the daily gifts
- `src/stickers.js`: the sticker sets, and drawing from packs
- `src/rewards.js`: the daily gift, sticker and pack dialogs
- `src/table.js`: the screen of a level
- `src/ui.js`: home screen, tasks, album, and entering a level
- `src/page.js`: browser helpers shared by the screens

`node scripts/simulate.js` plays every layout many times and prints win rates and coins, to help set draw piles and prices.

For testing, `?seed=5` in the URL fixes the shuffles. To start over, clear the site's data in the browser.

Card art: Adrian Kennard, CC0. See [assets/cards/SOURCE.md](assets/cards/SOURCE.md). Scenes of the first two albums, creatures, stickers, special cards and icons: Tiny Speck's Glitch, CC0. Magpie: j4p4n on Openclipart, CC0. Scenes of the other albums: [CraftPix.net](https://craftpix.net), [OGA-BY 3.0](https://opengameart.org/content/oga-by-30-faq), and one by Nashki, CC0. See `SOURCE.md` in [assets/scenes](assets/scenes/SOURCE.md), [assets/creatures](assets/creatures/SOURCE.md), [assets/stickers](assets/stickers/SOURCE.md), [assets/specials](assets/specials/SOURCE.md) and [assets/icons](assets/icons/SOURCE.md).

Music: "Enchanted Valley" and "Fireflies and Stardust" by Kevin MacLeod (incompetech.com), licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Sound effects: Kenney, CC0. See [assets/sounds/SOURCE.md](assets/sounds/SOURCE.md).
