#!/usr/bin/env python3
"""Build game/js/dictionary.js from the word list.

Source: dwyl/english-words words_alpha.txt, filtered to 3-8 letters, a-z only
(148,736 words). game/data/words.txt is a local, gitignored build input — it
is NOT committed to the repo (the game at runtime reads the embedded list in
game/js/dictionary.js, not words.txt); this script just re-embeds it.

To regenerate: fetch words_alpha.txt, save it as game/data/words.txt, then
run this script.

Tray seed words come from data/answers.txt (2,315 common 5-letter words,
the Wordle answer list) — they guarantee the tray always contains real,
findable words.

Usage: python3 tools/build-dict.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORDS = ROOT / "game" / "data" / "words.txt"
ANSWERS = ROOT / "data" / "answers.txt"
OUT = ROOT / "game" / "js" / "dictionary.js"


def load(path, lo, hi):
    words = []
    for line in path.read_text().splitlines():
        w = line.strip().lower()
        if lo <= len(w) <= hi and w.isalpha():
            words.append(w)
    return sorted(set(words))


def main():
    words = load(WORDS, 3, 8)
    answers = load(ANSWERS, 5, 5)
    # A handful of Wordle answers are not in words_alpha; they are valid
    # common words by definition, so union them into the dictionary.
    words = sorted(set(words) | set(answers))

    assert len(words) > 100000, f"word list too small: {len(words)}"
    assert len(answers) == 2315, f"answers count {len(answers)} != 2315"
    assert all(a in set(words) for a in answers), "answers missing from dict"

    js = []
    js.append("/* dictionary.js — bundled English word list (no network).")
    js.append("   Source: dwyl/english-words words_alpha.txt, filtered to 3-8 letters,")
    js.append("   a-z only. Regenerate with: python3 tools/build-dict.py")
    js.append("   Tray seed words: data/answers.txt (2,315 common 5-letter words). */")
    js.append("(function (global) {")
    js.append("  'use strict';")
    js.append("  var WORDS = new Set(" + json.dumps(" ".join(words)).replace('"', "'") + ".split(' '));")
    js.append("  var ANSWERS = " + json.dumps(answers) + ";")
    js.append("  var LETTER_VALUES = {A:1,B:3,C:3,D:2,E:1,F:4,G:2,H:4,I:1,J:8,K:5,L:1,M:3,N:1,O:1,P:3,Q:10,R:1,S:1,T:1,U:1,V:4,W:4,X:8,Y:4,Z:10};")
    js.append("  function isWord(w) {")
    js.append("    if (!w || w.length < 3 || w.length > 8) return false;")
    js.append("    return WORDS.has(w.toLowerCase());")
    js.append("  }")
    js.append("  function letterValue(ch) { return LETTER_VALUES[ch.toUpperCase()] || 1; }")
    js.append("  // Word points: sum of letter values x word length, plus a length bonus.")
    js.append("  function wordPoints(word) {")
    js.append("    var w = word.toUpperCase(), sum = 0, i;")
    js.append("    for (i = 0; i < w.length; i++) sum += letterValue(w[i]);")
    js.append("    var pts = sum * w.length;")
    js.append("    if (w.length >= 6) pts += 10;")
    js.append("    if (w.length >= 7) pts += 10;")
    js.append("    if (w.length >= 8) pts += 10;")
    js.append("    return pts;")
    js.append("  }")
    js.append("  global.TypesetterDict = {")
    js.append("    isWord: isWord,")
    js.append("    wordPoints: wordPoints,")
    js.append("    letterValue: letterValue,")
    js.append("    ANSWERS: ANSWERS,")
    js.append("    count: WORDS.size")
    js.append("  };")
    js.append("})(window);")
    OUT.write_text("\n".join(js) + "\n")
    print(f"wrote {OUT}: {len(words)} words, {len(answers)} seed words, {OUT.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
