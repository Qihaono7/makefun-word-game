# Typesetter's Jam — judge-screenshot review (researcher first pass)
Date: 2026-12-03 14:15 SGT. Reviewer: Muse (research stage, not the ChatGPT+Gemini round).
Deadline: Round 1 closes 2026-12-04 11:46 SGT. Judge sees only the 4 screenshots + source outline, never plays the game.
Files reviewed (read directly): `screenshots/shot-cover.png` (SHA f6e8e630…),
`shot-combo.png` (d8338cf3…), `shot-nearjam.png` (531944c7…), `shot-finished.png` (0f7f980c…);
code: `game/js/engine.js`, `game/js/render.js`, `game/js/editions.js`.

## Verdict
3 of 4 shots are judge-ready. 1 real bug, visible in the settlement shot, must be fixed
before submission — it is a score double-count, not a cosmetic nit. Plus the already-known
needle/JAM overlap to fix in the same round.

## BUG (P0) — HUD score double-counts the finished edition
- In `shot-finished.png` the header says **SCORE 529** while the modal says **Total score 293 pts**.
- Words printed this edition: PRESS 35 + PRIDE 80 + TYPE 36 + PRINT 35 + INKED 50 = **236**.
  Modal math is right: 236 + edition bonus 25 + pressure headroom 32 = **293**.
- Header 529 = 293 + 236 — the edition's word points counted twice.
- Root cause, verified in code:
  - `engine.js:190` `completeEdition`: `state.totalScore += ed.score + bonus` — after this,
    totalScore already includes this edition's words (236 + 57 = 293). Correct.
  - `render.js:165` `renderHUD`: `$('hud-score').textContent = state.totalScore + ed.score` —
    still adds the current edition's score on top. Correct *during* play (before completion
    totalScore holds only finished editions: cover 0+115=115 ✓, combo 0+35=35 ✓,
    near-jam 0+186=186 ✓), wrong *after* completion (293+236=529 ✗).
  - The modal (`render.js:221`) prints `state.totalScore` = 293, so the two numbers on the
    same screenshot contradict each other — a skimming judge sees a scoring bug.
- Fix (one line, in `renderHUD`): once `state.status === 'edition-complete'`, show
  `state.totalScore` alone; keep `state.totalScore + ed.score` only while playing.
  Do NOT change `engine.js` — the engine value (293) is right, and `test/play.mjs`
  asserts on `s.totalScore`, which is why the 27/27 suite never caught this: no test
  covers `renderHUD`. Add a render-level check (complete an edition, assert HUD == modal).
- After the fix, re-shoot `shot-finished.png` only; the other three shots are unaffected.

## Fix (P1, already known) — needle covers "JAM" on the gauge
- Confirmed in `shot-nearjam.png`: at 88% the needle lies across the red-zone "JAM" label
  (the J is struck through). Fix by moving the JAM label outside the needle sweep
  (e.g. below the arc, or to the right of the red segment) and re-shoot that shot.
  Note the shot is otherwise good: "⚠ JAM WARNING — one more hard print and she blows"
  reads clearly, and the word in the stick is JAM itself (nice touch).

## What is good (no change needed)
- `shot-cover.png`: Victorian newspaper identity is unmistakable at a glance — distinct
  from any Wordle clone. Rules bar, 2× SHARED TYPE badge on PRIDE (80 pts), gauge at 42%.
- `shot-combo.png`: the 2× mechanic is visible without reading the rules — PRIDE in the
  newspaper has P and R underlined in gold, matching PRESS above in the same columns,
  with the "2× SHARED TYPE!" badge under the stick.
- `shot-finished.png` (apart from the score bug): "EDITION COMPLETE! ★★★", 5/5 rows,
  "NEXT EDITION →" — the arc of a full edition reads in one look.

## Minor nits (judge-visible, fix only if the round allows)
- Top-right "PRESS JAMS ●●●": three filled dots read as "3 jams used" as easily as
  "3 jams allowed". After one jam, the render uses ✖ for used (`render.js` jams loop) —
  make sure a jammed-state screenshot shows that difference, or the dots stay ambiguous.
- In `shot-cover.png` the stick shows INKED being set while the newspaper shows PRESS/PRIDE
  already printed — fine once understood, but a first-glance judge may briefly wonder
  why the stick word isn't on the page. Not worth changing.

## For the ChatGPT+Gemini review round
- Hand them this note first: the two fixes above are the only screenshot defects found.
- Ask them specifically: (1) does any other screenshot state contradict itself the way
  529 vs 293 does; (2) is the 3-edition day arc (morning→noon→evening) legible from
  these 4 shots alone, given all four show MORNING.
