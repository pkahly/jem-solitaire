# Plan

Recreate the flow and mechanics of Disney Solitaire (SuperPlay, 2025) as a free web game on GitHub Pages, with an original name, theme, art, sound and level layouts. No Disney or SuperPlay names, characters, logos, assets or text.

## 1. What the target game has

Confidence: **A** = SuperPlay's help center, **B** = independent guides or analysis, **C** = conflicting or weak sources.

### Card play

| Feature | Behavior | |
|---|---|---|
| Matching | Tap an open card one rank above or below the current card. Suit is ignored. | A |
| Wrap-around | The order is listed as A, 2 … K, A, so an ace goes with a 2 or a king | A |
| Layouts | Overlapping cards, some face down. Clearing cards opens those beneath. | B |
| Draw pile | Draw a new current card when stuck | B |
| Win / lose | Win by clearing the board. Fail with an empty draw pile and no move. | B |
| Streak meter | Fills with each card cleared without drawing. Pays coins and other items. | B |
| Streak reset | Drawing resets it. Buying a wild card doesn't. | B / A |
| Streak length | "4/5 cards in a row, depending on your level" | C |
| Bonus cards | On the board; when uncovered they add cards to the draw pile | B |
| Runner cards | Have an up or down arrow and shift rank: on every move, or just once | C |
| Leftover cards | Pay coins at the end of a level | C |
| Covered object | A "carriage" sits on cards until 3 wands are collected | C |

### Boosters and coins

| Feature | Behavior | |
|---|---|---|
| Wild card | Matches anything | A |
| Restock | Offers 5 random cards when the draw pile runs out | A |
| Undo | Takes back the last card. The first is free, then costs coins (B). | A |
| Free entry | Skips or reduces the entry cost | A |
| Entry cost | Every level costs coins. Costs grow with progress. | B |
| Multipliers | x1, x2, x4: entry cost and rewards both scale | A |
| Practice mode | Play without coins, for no rewards | B |

### Around the levels

| Feature | Behavior | |
|---|---|---|
| Stars | One per level won | B |
| Scenes | Spend stars to complete parts of a story scene. Parts have different costs. | B |
| Albums | Each story is a set of scenes. Finishing one opens the next and allows a replay. | B |
| Free coins | Daily gift, hourly bonus, watching ads | B |
| Stickers | Packs, sets, five rarities, duplicates become tokens | A |
| Events | Tournaments, cooking sets, puzzle pieces, all time-limited | A |

### Flow

1. Home shows the current scene, star and coin counts, and a large Play button.
2. Play opens the level card: entry cost and multiplier.
3. The level deals, and the player builds streaks.
4. Win: leftover cards are counted into coins, and a star is awarded. Fail: buy 5 cards, or give up and lose the entry cost.
5. Back home, stars complete a part of the scene, which animates in.
6. A finished scene pays a reward and the next one opens.

The exact home and level-card layouts are inferred, not sourced.

### Not found

Streak rewards, booster prices, payouts, draw pile sizes, levels per scene, unlock levels and animation timing. The only prices found were one example: entry 2,100 coins at x1 for a "350 coin reward". Our numbers will be our own, tuned by simulation. Screenshots or a recording from the app would settle most of this.

## 2. What we build

| Target | Ours |
|---|---|
| Core play, bonus cards, wild, undo, restock | Same mechanics |
| Streak meter | Same. Each level defines its length and rewards (coins, extra card, wild). |
| Runner cards | Shift on every move |
| Carriage | An obstacle removed by collecting 3 tokens |
| Extra obstacles | Lock and key, common in the genre. A magpie that keeps the card under it from being played, and hops on every few moves. Mirrors that copy the current card after 2.5 seconds, so only a quick player can clear them. |
| Extra rewards | Flowers that pay coins if their card is cleared before they wilt |
| Entry cost and multipliers | Same. A win pays more than it costs to enter, but losses matter. |
| Practice mode | Only for players who cannot pay. A win pays enough to enter a level, so nobody is ever stuck. |
| Stars, scenes, albums | Same loop, original stories. A scene costs 6 stars in the first four albums, then 10, 14, 17 and 20. |
| Daily gift | Same, using the device's clock |
| Purchases, ads, accounts | None. Coins are only earned. |
| Stickers | A pack for each win. Duplicates become tokens, which buy missing stickers. |
| Tournaments, limited-time events | Not planned: they need a server or fake rivals |

## 3. Technical approach

As in `cards` and `golf-web`: plain ES modules, no build step, no runtime dependencies, `node --test` plus Playwright, and version-stamped asset URLs.

- `src/deck.js`: ranks, seeded random numbers and shuffling, taken from `cards`
- `src/game.js`: rules and state of one level, without any DOM access
- `src/levels.js`: layouts as data: card positions, special cards, draw pile size, streak rewards. What covers what is computed from positions.
- `src/economy.js`: costs, payouts and multipliers
- `src/progress.js`: coins, stars, scenes and saving to local storage, with a version number for migrations
- `src/ui/`: home, level card, level, result and album screens
- `scripts/simulate.js`: plays each level thousands of times with a simple computer player, and reports win rate, leftover cards and coin balance

Details that matter:

- **Fair deals.** Each deal comes from a seed. A solver rejects deals that cannot be won.
- **Screens.** Portrait and landscape. The board scales to the space available, with touch targets checked at phone sizes.
- **Animation.** Based on elapsed time (CSS and the Web Animations API), never frame counts. Input stays responsive during animations, and reduced motion is respected.
- **Interrupted levels.** The level in progress is saved, so a reload doesn't cost the entry fee.
- **Accessibility.** Keyboard play and labelled cards.

## 4. Assets

Nothing is generated; everything is found online with a license that allows use here, and recorded in a `SOURCE.md`.

### Glitch

[Glitch](https://en.wikipedia.org/wiki/Glitch_(video_game)) was a whimsical online game by Tiny Speck, which released its art under CC0. The license is stated in its [items](https://github.com/tinyspeck/glitch-items), [locations](https://github.com/tinyspeck/glitch-locations) and [avatars](https://github.com/tinyspeck/glitch-avatars) repositories. It excludes the Glitch logo and trademark. The originals are Flash files; these conversions are listed as CC0 too:

| Need | Pack |
|---|---|
| Characters | [Inhabitants and cubimals](https://opengameart.org/content/glitch-inhabitants-and-cubimals-svg) (SVG): animals, creatures, robots, a street vendor |
| Items | [Food and drink](https://opengameart.org/content/glitch-food-drink-items-svg), [furniture](https://opengameart.org/content/glitch-furniture-svg), [misc](https://opengameart.org/content/glitch-misc-assets-svg), [achievement badges](https://opengameart.org/content/glitch-achievements-svg) (SVG), [100 icons](https://opengameart.org/content/100-glitch-icons) |
| Scenery pieces | [Forest and meadow](https://opengameart.org/content/glitch-groddle-forestmeadow-terrain-svg), [alpine](https://opengameart.org/content/glitch-alpine-landscape-svg), [cave](https://opengameart.org/content/glitch-ilmenskie-undergroundcave-terrain-svg), [desert](https://opengameart.org/content/glitch-ix-desert-terrain-svg) (SVG) |
| Finished backgrounds | [Layered samples](https://opengameart.org/content/hd-multi-layer-parallex-background-samples-of-glitch-game-assets) (43 MB), [all environments](https://opengameart.org/content/glitch-background-assets) (PNG, 107 MB) |

Limits:

- Ready-made characters are creatures. People exist only as avatar parts (faces, hair, clothes) to assemble, and some parts converted badly.
- Its music and sounds are not used. Only a third-party [upload](https://archive.org/details/glitch-mmo-tiny-speck-music) lists them as CC0, while the composer's [album](https://danielsimmons.bandcamp.com/album/glitch-soundtrack-vol-1-soundscapes-of-ur) says "all rights reserved".
- Only the files a scene uses go in this repository, resized for the web.

### Other packs

- CraftPix [beach](https://opengameart.org/content/beach-2d-backgrounds), [underwater](https://opengameart.org/content/underwater-world-parallax-backgrounds), [winter](https://opengameart.org/content/winter-holiday-2d-backgrounds) and [parallax](https://opengameart.org/content/parallax-2d-backgrounds) backgrounds, for the last four albums. OGA-BY 3.0.
- CraftPix [desert](https://opengameart.org/content/scrolling-desert-backgrounds) and [horizontal](https://opengameart.org/content/horizontal-2d-backgrounds) backgrounds: layered like the fairy-tale ones, and used with them for the third and fourth album. OGA-BY 3.0.
- CraftPix [fairy-tale](https://opengameart.org/content/fairy-tale-2d-backgrounds) and [cartoon](https://opengameart.org/content/fantasy-cartoon-game-backgrounds) backgrounds: brighter and closest to the target's look, four each. OGA-BY 3.0, so credit is required. No matching characters or items found.
- Kenney's packs: CC0, simple and flat. Useful for buttons and panels.

### Sound

Music by Kevin MacLeod ([Incompetech](https://incompetech.com)), CC BY 4.0, credited in the game. Sound effects by Kenney, CC0.

### Cards

CC0 faces by Adrian Kennard, already in `cards`.

### Scenes

Each star task restores part of a scene. The scenes are split into sky, far and near layers, which regain their color one by one, and tasks also add objects and creatures.

## 5. Milestones

Each is written test first and ends playable.

1. **Core level (done).** Matching, drawing, winning, failing, undo, three layouts, phone and desktop.
2. **Streaks and boosters (done).** Meter and rewards, wild, restock, bonus cards, leftover payout, animations.
3. **Progress (done).** Coins, entry cost, multipliers, practice mode, stars, saving, the full home-to-result flow.
4. **Scenes (done).** The first album with 5 scenes, paid for by 30 levels on 10 layouts, tuned with the simulator.
5. **Variety (done).** Runner cards, locks, the token obstacle (a thicket cleared by collecting firefly jars), flowers, a magpie, mirrors, 24 layouts, sound and music.
6. **Extras (done).** Daily gift, 96 stickers in 16 sets, eight albums with 40 scenes, installing to the home screen.

## 6. Decisions

- **Hosting:** GitHub Pages, making this repository public when we deploy.
- **Scene art:** restore color region by region.
- **Playwright:** approved as a development-only dependency.
- **Art and theme:** Glitch, with a story about restoring a faded woodland and its creatures.
- **Scene tasks:** add objects and characters as well as color.

## Sources

- SuperPlay help center: [how to play](https://superplay.helpshift.com/hc/en/6-disney-solitaire/faq/84-how-to-play-disney-solitaire/), [boosters](https://superplay.helpshift.com/hc/en/6-disney-solitaire/faq/85-special-cards-in-disney-solitaire/), [multipliers](https://superplay.helpshift.com/hc/en/6-disney-solitaire/faq/86-disney-solitaire-level-multipliers/), [stickers](https://superplay.helpshift.com/hc/en/6-disney-solitaire/faq/173-albums-stickers/), [tournament](https://superplay.helpshift.com/hc/en/6-disney-solitaire/faq/116-archers-tournament/), [cooking event](https://superplay.helpshift.com/hc/en/6-disney-solitaire/faq/171-chef-s-kitchen/)
- Naavik: [Disney Solitaire](https://naavik.co/digest/disney-solitaire-the-hype-around-solitaire-demystified/), [Solitaire Grand Harvest](https://naavik.co/deep-dives/solitaire-grand-harvest-deconstruction/), a similar game
- Guides: BlueStacks [basics](https://www.bluestacks.com/blog/game-guides/disney-solitaire/ds-beginners-guide-en.html) and [tips](https://www.bluestacks.com/blog/game-guides/disney-solitaire/ds-tips-tricks-en.html), [GamingonPhone](https://gamingonphone.com/guides/disney-solitaire-beginners-guide-and-tips/), [The Game Reward](https://thegamereward.com/disney-solitaire/)
- [Fan wiki](https://disneysolitaire.fandom.com/wiki/Levels), seen only as a search summary
