/* engine.js — the game state machine. Single responsibility: rules and state.
   No DOM here; render.js reads state and draws it. */
(function (global) {
  'use strict';

  var Dict = global.TypesetterDict;
  var Letters = global.TypesetterLetters;
  var Gauge = global.TypesetterGauge;
  var Editions = global.TypesetterEditions;

  var TRAY_SIZE = 13;
  var TRAY_MAX = 14;
  var STICK_MAX = 8;
  var MIN_WORD = 3;
  var JAMS_TO_END_DAY = 3;

  function freshState(seed) {
    return {
      seed: seed || (Date.now() % 100000),
      rand: Letters.rng(seed || (Date.now() % 100000)),
      status: 'playing', // playing | edition-complete | jammed | game-over | won
      editionIndex: 0,
      totalScore: 0,
      stars: [],          // per-edition 1-3 stars
      wordsPrinted: [],   // {word, points, combo} across the run
      bestWord: null,     // {word, points}
      jams: 0,
      edition: null,      // per-edition state, set by startEdition()
      message: null
    };
  }

  function startEdition(state, idx) {
    var cfg = Editions.EDITIONS[idx];
    state.edition = {
      cfg: cfg,
      score: 0,
      rows: [],           // {word, points, combo, sharedCols}
      pressure: 0,
      ventsUsed: 0,
      tray: [],
      stick: [],          // tile ids in order
      nextTileId: 1,
      targetMet: false
    };
    dealTray(state);
    state.status = 'playing';
  }

  function makeTiles(state, letters) {
    var tiles = [], i;
    for (i = 0; i < letters.length; i++) {
      tiles.push({ id: state.edition.nextTileId++, letter: letters[i] });
    }
    return tiles;
  }

  function dealTray(state) {
    var letters = Letters.dealTray(TRAY_SIZE, state.rand);
    state.edition.tray = makeTiles(state, letters);
    state.edition.stick = [];
  }

  function tileById(state, id) {
    var tray = state.edition.tray, i;
    for (i = 0; i < tray.length; i++) if (tray[i].id === id) return tray[i];
    return null;
  }

  function stickWord(state) {
    var word = '', i, t;
    for (i = 0; i < state.edition.stick.length; i++) {
      t = tileById(state, state.edition.stick[i]);
      if (t) word += t.letter;
    }
    return word;
  }

  // Columns (positions) where `word` shares a letter with the last printed row.
  function sharedCols(state, word) {
    var rows = state.edition.rows;
    var shared = [];
    if (!rows.length) return shared;
    var above = rows[rows.length - 1].word;
    var n = Math.min(word.length, above.length), i;
    for (i = 0; i < n; i++) if (word[i] === above[i]) shared.push(i);
    return shared;
  }

  // Preview of what printing the current stick would do.
  function preview(state) {
    var word = stickWord(state);
    var valid = Dict.isWord(word);
    var base = valid ? Dict.wordPoints(word) : 0;
    var shared = valid ? sharedCols(state, word) : [];
    var combo = shared.length > 0;
    var points = combo ? base * 2 : base;
    var gain = Gauge.gainFor(word.length, state.edition.cfg.gainBonus);
    return {
      word: word, valid: valid, base: base, combo: combo,
      sharedCols: shared, points: points, gain: gain
    };
  }

  function placeTile(state, id) {
    if (state.status !== 'playing') return false;
    if (state.edition.stick.length >= STICK_MAX) return false;
    if (state.edition.stick.indexOf(id) >= 0) return false;
    if (!tileById(state, id)) return false;
    state.edition.stick.push(id);
    return true;
  }

  function removeTile(state, id) {
    var i = state.edition.stick.indexOf(id);
    if (i >= 0) { state.edition.stick.splice(i, 1); return true; }
    return false;
  }

  function clearStick(state) {
    state.edition.stick = [];
  }

  function recordWord(state, word, points, combo) {
    state.wordsPrinted.push({ word: word, points: points, combo: combo });
    if (!state.bestWord || points > state.bestWord.points) {
      state.bestWord = { word: word, points: points };
    }
  }

  function printWord(state) {
    if (state.status !== 'playing') return { ok: false, reason: 'not-playing' };
    var pv = preview(state);
    if (!pv.valid) return { ok: false, reason: 'not-a-word' };
    var ed = state.edition;
    ed.rows.push({ word: pv.word, points: pv.points, combo: pv.combo, sharedCols: pv.sharedCols });
    ed.score += pv.points;
    if (ed.score >= ed.cfg.target) ed.targetMet = true;
    recordWord(state, pv.word, pv.points, pv.combo);
    // Consume the used tiles, then fresh letters drop from the chutes.
    var used = {};
    ed.stick.forEach(function (id) { used[id] = true; });
    ed.tray = ed.tray.filter(function (t) { return !used[t.id]; });
    ed.stick = [];
    var trayLetters = ed.tray.map(function (t) { return t.letter; });
    ed.tray = ed.tray.concat(makeTiles(state, Letters.drawFresh(trayLetters, 3, state.rand)));
    // Trim tray to max (feedLetters returns fresh letters; keep the newest).
    if (ed.tray.length > TRAY_MAX) ed.tray = ed.tray.slice(ed.tray.length - TRAY_MAX);
    ed.pressure += pv.gain;
    if (Gauge.jammed(ed.pressure)) return jam(state);
    if (ed.rows.length >= ed.cfg.rows) return completeEdition(state);
    return { ok: true, printed: pv };
  }

  function feed(state) {
    if (state.status !== 'playing') return { ok: false, reason: 'not-playing' };
    var ed = state.edition;
    if (ed.tray.length >= TRAY_MAX) return { ok: false, reason: 'tray-full' };
    var trayLetters = ed.tray.map(function (t) { return t.letter; });
    ed.tray = ed.tray.concat(makeTiles(state, Letters.drawFresh(trayLetters, 3, state.rand)));
    if (ed.tray.length > TRAY_MAX) ed.tray = ed.tray.slice(ed.tray.length - TRAY_MAX);
    ed.pressure += Gauge.FEED_GAIN;
    if (Gauge.jammed(ed.pressure)) return jam(state);
    return { ok: true };
  }

  function vent(state) {
    if (state.status !== 'playing') return { ok: false, reason: 'not-playing' };
    var ed = state.edition;
    if (ed.ventsUsed >= Gauge.VENT_MAX_PER_EDITION) return { ok: false, reason: 'no-vents' };
    if (ed.score < Gauge.VENT_COST) return { ok: false, reason: 'too-poor' };
    ed.ventsUsed++;
    ed.score -= Gauge.VENT_COST;
    ed.pressure = Math.max(0, ed.pressure - Gauge.VENT_RELIEF);
    return { ok: true };
  }

  function editionStars(ed) {
    if (ed.score >= ed.cfg.target) return 3;
    if (ed.score >= Math.round(ed.cfg.target * 0.7)) return 2;
    return 1;
  }

  function completeEdition(state) {
    var ed = state.edition;
    var headroom = Gauge.MAX - ed.pressure;
    var bonus = Editions.EDITION_BONUS + headroom;
    var stars = editionStars(ed);
    state.stars.push(stars);
    state.totalScore += ed.score + bonus;
    state.status = 'edition-complete';
    return {
      ok: true, editionComplete: true,
      editionScore: ed.score, bonus: bonus, headroom: headroom, stars: stars
    };
  }

  function jam(state) {
    var ed = state.edition;
    state.jams++;
    // The spoiled edition's rows and score are lost; earlier editions stand.
    state.status = state.jams >= JAMS_TO_END_DAY ? 'game-over' : 'jammed';
    return { ok: false, jammed: true, jams: state.jams, gameOver: state.status === 'game-over' };
  }

  function replayEdition(state) {
    if (state.status !== 'jammed') return false;
    startEdition(state, state.editionIndex);
    return true;
  }

  function nextEdition(state) {
    if (state.status !== 'edition-complete') return false;
    state.editionIndex++;
    if (state.editionIndex >= Editions.count) {
      state.status = 'won';
      return true;
    }
    startEdition(state, state.editionIndex);
    return true;
  }

  function newRun(seed) {
    var state = freshState(seed);
    startEdition(state, 0);
    return state;
  }

  // --- Debug / demo hooks (used by tests and the screenshot states) ---
  function debugSetTray(state, letters) {
    state.edition.tray = makeTiles(state, letters.toUpperCase().split(''));
    state.edition.stick = [];
  }
  function debugSetPressure(state, n) {
    state.edition.pressure = n;
  }
  function debugPlaceWord(state, word) {
    // Place tiles spelling `word` from the tray, in order. Returns false if
    // any letter is missing.
    var i, j, placed = [];
    for (i = 0; i < word.length; i++) {
      var ch = word[i].toUpperCase(), found = null;
      for (j = 0; j < state.edition.tray.length; j++) {
        var t = state.edition.tray[j];
        if (t.letter === ch && state.edition.stick.indexOf(t.id) < 0 && placed.indexOf(t.id) < 0) {
          found = t; break;
        }
      }
      if (!found) return false;
      placed.push(found.id);
    }
    state.edition.stick = placed;
    return true;
  }
  function findWordInTray(state, minLen) {
    // Find any valid word (minLen..8 letters) formable from the tray letters.
    // Tries the longest lengths first so the demo/test plays strong words.
    var letters = state.edition.tray.map(function (t) { return t.letter; });
    var counts = {};
    letters.forEach(function (l) { counts[l] = (counts[l] || 0) + 1; });
    function canForm(w) {
      var c = {}, i;
      for (i = 0; i < w.length; i++) {
        c[w[i]] = (c[w[i]] || 0) + 1;
        if (c[w[i]] > (counts[w[i]] || 0)) return false;
      }
      return true;
    }
    // Candidate source: seed answers + a small common-word probe list.
    var probe = global.TypesetterDict.ANSWERS.slice();
    var i, w;
    for (var len = 8; len >= (minLen || 3); len--) {
      for (i = 0; i < probe.length; i++) {
        w = probe[i];
        if (w.length === len && canForm(w.toUpperCase())) return w.toUpperCase();
      }
    }
    return null;
  }

  global.TypesetterEngine = {
    newRun: newRun,
    startEdition: startEdition,
    placeTile: placeTile,
    removeTile: removeTile,
    clearStick: clearStick,
    stickWord: stickWord,
    preview: preview,
    printWord: printWord,
    feed: feed,
    vent: vent,
    replayEdition: replayEdition,
    nextEdition: nextEdition,
    sharedCols: sharedCols,
    TRAY_MAX: TRAY_MAX,
    STICK_MAX: STICK_MAX,
    MIN_WORD: MIN_WORD,
    JAMS_TO_END_DAY: JAMS_TO_END_DAY,
    _debugSetTray: debugSetTray,
    _debugSetPressure: debugSetPressure,
    _debugPlaceWord: debugPlaceWord,
    _findWordInTray: findWordInTray
  };
})(window);
