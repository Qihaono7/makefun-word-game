/* letters.js — the letter tray: what drops from the brass chutes.
   Single responsibility: generate tray letters and feed new ones.
   No DOM, no game rules — just letters. */
(function (global) {
  'use strict';

  var VOWELS = 'AEIOU';
  // English letter frequency weights (per 1000) for filler letters.
  var FREQ = [
    ['E', 120], ['T', 91], ['A', 82], ['O', 75], ['I', 70], ['N', 67],
    ['S', 63], ['H', 61], ['R', 60], ['D', 43], ['L', 40], ['U', 28],
    ['C', 28], ['M', 24], ['W', 24], ['F', 22], ['G', 20], ['Y', 20],
    ['P', 19], ['B', 15], ['V', 10], ['K', 8], ['J', 2], ['X', 2],
    ['Q', 1], ['Z', 1]
  ];
  var FREQ_BAG = [];
  FREQ.forEach(function (pair) {
    var i;
    for (i = 0; i < pair[1]; i++) FREQ_BAG.push(pair[0]);
  });

  // Deterministic RNG (mulberry32) so demo/screenshot states are reproducible.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rand) {
    var i, j, tmp;
    for (i = arr.length - 1; i > 0; i--) {
      j = Math.floor(rand() * (i + 1));
      tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function randomLetter(rand) {
    return FREQ_BAG[Math.floor(rand() * FREQ_BAG.length)];
  }

  function countVowels(letters) {
    var n = 0, i;
    for (i = 0; i < letters.length; i++) if (VOWELS.indexOf(letters[i]) >= 0) n++;
    return n;
  }

  function countConsonants(letters) {
    var n = 0, i;
    for (i = 0; i < letters.length; i++) {
      var l = letters[i];
      if (l >= 'A' && l <= 'Z' && VOWELS.indexOf(l) < 0) n++;
    }
    return n;
  }

  function randomConsonant(rand) {
    var l;
    do { l = randomLetter(rand); } while (VOWELS.indexOf(l) >= 0);
    return l;
  }

  // Deal a fresh tray: letters of two common seed words (so the tray always
  // contains real, findable words) + frequency-weighted filler letters.
  // Guarantees at least 3 vowels in the tray.
  function dealTray(size, rand) {
    var answers = global.TypesetterDict.ANSWERS;
    var w1 = answers[Math.floor(rand() * answers.length)];
    var w2 = answers[Math.floor(rand() * answers.length)];
    var letters = (w1 + w2).toUpperCase().split('');
    while (letters.length < size) letters.push(randomLetter(rand));
    letters = shuffle(letters.slice(0, size), rand);
    // Vowel guarantee: swap consonants for vowels until we have >= 3.
    var guard = 0;
    while (countVowels(letters) < 3 && guard < 20) {
      var idx = Math.floor(rand() * letters.length);
      if (VOWELS.indexOf(letters[idx]) < 0) {
        letters[idx] = VOWELS[Math.floor(rand() * VOWELS.length)];
      }
      guard++;
    }
    return letters;
  }

  // Draw n fresh letters for a tray that currently holds `trayLetters`.
  // Frequency-weighted, with two guarantees on the COMBINED tray: at least
  // 3 vowels AND at least 5 consonants, so the game can never starve the
  // player of either (word play consumes consonants faster than vowels,
  // and an earlier version of this helper flooded the tray with vowels).
  function drawFresh(trayLetters, n, rand) {
    var fresh = [], i;
    for (i = 0; i < n; i++) fresh.push(randomLetter(rand));
    var guard = 0;
    while (countVowels(trayLetters.concat(fresh)) < 3 && guard < 10) {
      var idx = -1;
      for (var j = 0; j < fresh.length; j++) {
        if (VOWELS.indexOf(fresh[j]) < 0) { idx = j; break; }
      }
      if (idx < 0) break;
      fresh[idx] = VOWELS[Math.floor(rand() * VOWELS.length)];
      guard++;
    }
    guard = 0;
    while (countConsonants(trayLetters.concat(fresh)) < 5 && guard < 10) {
      var k = -1;
      for (var j = 0; j < fresh.length; j++) {
        if (VOWELS.indexOf(fresh[j]) >= 0) { k = j; break; }
      }
      if (k < 0) break;
      fresh[k] = randomConsonant(rand);
      guard++;
    }
    return fresh;
  }

  global.TypesetterLetters = {
    rng: rng,
    dealTray: dealTray,
    drawFresh: drawFresh,
    shuffle: shuffle
  };
})(window);
