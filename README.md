# TYPESETTER'S JAM

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) [![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Qihaono7/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) [![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Qihaono7/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A Victorian letterpress word game. Brass chutes drop letter tiles — set
them in the composing stick, spell real words, and pull the lever to print
the day's newspaper, *THE DAILY TYPE*. Every print raises the press
pressure: push too hard and the press jams.

## Play

Open `game/index.html` in a desktop browser (Chrome recommended). No build
step, no server, no network: everything is local in that one folder.

- **Spell:** click letter tiles to set them in the composing stick (3–8
  letters), or type letters on the keyboard. **Backspace** removes the last
  tile, **Escape** clears the stick.
- **Print:** click **PRINT** (or press **Enter**) to pull the lever and print
  the word on the newspaper.
- **Feed:** **FEED +3 LETTERS** draws three fresh tiles (raises pressure).
- **Cool down:** **COOL DOWN** vents the press (−30 pressure, −15 points,
  twice per edition).
- **Advance:** after an edition completes or the press jams, **Enter**
  continues.

**2× SHARED TYPE:** a letter that matches the row above in the same column
doubles the whole word's score — matching letters are highlighted in gold
in the stick and on the newspaper.

**Pressure:** every print raises the gauge (more for longer words). At 100%
the press **jams** — that edition's rows and score are void and the edition
restarts. Three jams and the day is over.

**A day is three editions:** Morning (5 rows, target 150), Midday (6 rows,
target 200), Evening (7 rows, target 280). Fill the front page of each
edition to complete it; finish all three to win the day (**DAY COMPLETE**).
Stars: reach the target for 3 stars, 70% of it for 2 stars, otherwise 1.
Completion bonus: 25 points + pressure headroom (100 − pressure).

Words score by Scrabble letter values × word length, plus a length bonus
(+10 for 6/7/8-letter words); a shared column doubles the total.

## What's inside

- `game/index.html` — the game shell; open it directly (`file://` works).
- `game/js/engine.js` — the game state machine (no DOM); `render.js` —
  rendering only; `input.js` — clicks and keyboard; `main.js` — startup
  plus the deterministic demo states used for the screenshots.
- `game/js/dictionary.js` — 148,745 words (3–8 letters) plus validation and
  scoring; `game/js/letters.js` — tile dealing; `game/js/gauge.js` —
  pressure model; `game/js/editions.js` — the three editions' configs.
- `game/data/words.txt` — the word list; `tools/build-dict.py` regenerates
  `dictionary.js` from it offline.
- `test/play.mjs` — headless-Chrome playthrough tests (29 checks) and the
  screenshot captures; `test/stress.mjs` — 10-seed stress playthroughs;
  `test/test.js` — engine unit tests.
- `screenshots/` — four captures of the game (see below).

## Screenshots

Deterministic states (`?demo=` parameter, fixed seed), played through the
real engine with real words:

- `game/index.html?demo=cover` — mid-game: PRESS and PRIDE (2×) printed,
  INKED in the stick, pressure 42%.
- `game/index.html?demo=combo` — the shared-type play: PRESS on the paper,
  PRIDE in the stick sharing the P and R columns, 2× SHARED TYPE, 80 points.
- `game/index.html?demo=evening` — the late challenge: Evening edition at
  88% pressure, one hard print from a jam.
- `game/index.html?demo=daycomplete` — the full day won: DAY COMPLETE
  settlement with the day's total, stars and best word.

![Cover — mid-game, PRESS and PRIDE printed](screenshots/shot-cover.png)
![Combo — PRIDE shares the P and R columns for 2× SHARED TYPE](screenshots/shot-combo.png)
![Evening — 88% pressure, one hard print from a jam](screenshots/shot-evening.png)
![Day complete — the full day won](screenshots/shot-daycomplete.png)

## Tests (local self-test, not a contest score)

```sh
node test/play.mjs     # 29/29 checks: playthrough, scoring, pressure, jams, full day win
node test/stress.mjs   # 10/10 seeds: a limited-vocabulary player wins all three editions
```

`node_modules` is a symlink to the Playwright install used by the tests and
is not part of the entry.

## License

MIT — see `LICENSE`.
