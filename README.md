# Snuffleupagus Songs

Five modes:

- **Guess the Rarest Song**: name a song by the given artist.
- **Guess as Many Songs as You Can by the Singer**: choose a singer or let the game pick one. You have 10 seconds to name a song; each correct new song is 1 point and resets the timer. The game ends when time runs out. Best runs are saved per singer.
- **Guess as Many Singers as Possible**: name any singer or band. You have 15 seconds per answer; each new one is 1 point and resets the timer. Answers come from the singer list, `js/data/bands.js` (about 340 bands) and the song-mode artists.
- **Guess as Many Songs as Possible**: name any song by any artist in the game. 15 seconds per answer, 1 point each. The singer is optional ("Hello", "Hello by Adele", "Adele - Hello", "Hello (Adele)"). A shared title without a singer counts as the best-known version first, then the next one.
- **Guess the Rarest Singer**: name a singer that fits a category, e.g. "pop singer", "female pop singer", "male singer".

Open `index.html` in any browser (mobile or desktop). No backend.

`dist/snuffleupagus-songs.html` is a single self-contained copy (styles and scripts inlined) for hosting or sharing. Rebuild it after changes with `node tools/build.js`. The game avoids browser pop-ups and real form submission so it also works inside sandboxed hosts.

## How a round works
- 7 questions per round (random artists or random singer categories).
- 25 seconds per question. Enter submits.
- Unrecognised answers don't count. The player can keep trying until time runs out.
- After a scored answer the background sinks and darkens in proportion to the points, then resets to light blue for the next question.
- The results screen lists every answer, its tier and points, plus the total out of 700.
- Unlimited rounds per day. Progress, an in-progress round and stats are saved in the browser (`localStorage`).

## Rarity tiers (worst → best)
In both modes, answers are ranked by popularity and split: top 19% Elmo, 19% Monster, 18% Noodle, 18% Grouchy, 14% Abby, last 12% Snuffy (easiest to hardest, each tier no bigger than the one before) (`TIER_CUTS` in `js/scoring.js`).

| Tier | Points |
|---|---|
| Elmo: Awful | 10 |
| Monster: Meh | 15 |
| Noodle: Normal | 30 |
| Grouchy: Great | 60 |
| Abby: Awesome | 85 |
| Snuffy: Spectacular | 100 |

Tiers in `js/data/artists.js` are hand-estimated from relative Spotify popularity, and every artist spans all six tiers. They can be replaced with real Spotify data without touching other code.

## Playlists
Artists and songs from shared Spotify playlists are added to the question pool.

| Playlist | Added |
|---|---|
| Elmoooo | 35 new artists, songs merged into 10 existing ones |

To add a playlist: export it as CSV with exportify.net, add it to the data files, then run:

```
node tools/check-playlist.js data/playlists/<name>.csv
```

This confirms every playlist song is accepted and lists artists that are not question artists. Only `Track Name`, `Artist Name(s)` and `Popularity` are kept from the export.

## Before each game
Every game opens a "Get ready" screen with that game's rules, your high score for it, and a Start button. High scores are kept per game (and per singer in the one-singer songs game). Resuming a saved 7-question round skips this screen.

## Singer mode
`js/data/singers.js` lists about 560 singers with gender, genres, country and a 0-100 popularity estimate. Band lead singers count as singers; band names don't. Categories are singer, male singer, female singer, pop singer, male pop singer and female pop singer (4 of 7 questions per round are pop) are built from those fields. Within each category, singers are ranked by popularity and split into tiers using the shared shares below. A known singer who doesn't fit the category gets a "doesn't count as..." message.

## Hosting (GitHub Pages)
`node tools/build.js` also writes the hosted site to `docs/`. In the repository's Settings, open Pages, choose "Deploy from a branch", then pick this branch and the `/docs` folder. Rebuild and push after changes to update the site.

## Icon
`assets/icon.svg` (sunset sky, rising sun, glowing sound wave) plus PNG sizes 32, 180, 192 and 512. `tools/build.js` embeds them in the single-file build.

## Structure
| File | Responsibility |
|---|---|
| `js/data/artists.js` | Built-in artists: songs by tier, aliases |
| `js/data/artists-playlists.js` | Artists added from playlists |
| `js/data/playlists.js` | Playlist registry |
| `js/data/singers.js` | Singer database |
| `js/singers.js` | Singer categories and per-category tiers |
| `js/data/bands.js` | Band list for the singers-and-bands mode |
| `js/names.js` | Combined singer/band name matching |
| `js/sprint.js` | "As many songs as you can" mode state |
| `js/modes.js` | Per-mode questions, prompts and answer checks |
| `js/validation.js` | Is this a song by the artist? (case, punctuation, aliases, typos, partial names) |
| `js/scoring.js` | Tier → points, sink depth |
| `js/engine.js` | Round state machine (no DOM) |
| `js/storage.js` | Player stats and saved round |
| `js/ui.js` | Screens, timer, animations |

## Typos
Answers are matched ignoring case, accents and punctuation. Typos are allowed by length: none up to 3 letters, 1 up to 6, 2 up to 10, 3 beyond. A missing, extra or wrong letter, or two swapped letters, each count as one ("Coldpaly", "Rhianna", "Bohemain Rhapsody"). Words of 6+ letters in partial names may have one typo ("Micheal").

## Partial answers
A first name, surname or the start of a name counts as the most famous match: "Michael" is Michael Jackson, "Swift" is Taylor Swift, "Bohemian" is Bohemian Rhapsody. That singer is then checked against the category, so a one-word guess can't land a rare answer by accident.

## Known limits
- Only songs and singers in the database are accepted. A real but unlisted answer is rejected.
- Singer popularity values are estimates, not live Spotify data.
