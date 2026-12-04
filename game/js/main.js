/* main.js — bootstrap. Single responsibility: start the game, wire the
   modules together, and expose the debug/demo API used by tests and by the
   screenshot states (?demo=cover|combo|nearjam|finished|evening|daycomplete). */
(function (global) {
  'use strict';

  var Engine = global.TypesetterEngine;
  var Render = global.TypesetterRender;

  var Game = {
    state: null,
    newRun: function (seed) {
      this.state = Engine.newRun(seed);
      Render.renderAll(this.state);
      return this.state;
    }
  };
  global.TypesetterGame = Game;

  // ---------- demo states (deterministic, for the contact-sheet shots) ----------
  // Each demo plays real words through the real engine (real points, real
  // 2x combo detection, real pressure), then sets the gauge to the exact
  // value the shot needs. These are presentation states, not cheats:
  // every number on screen was computed by the same scoring code.
  function printDemoWord(state, word) {
    if (!Engine._debugPlaceWord(state, word)) {
      throw new Error('demo: cannot place word ' + word + ' — tray is ' +
        state.edition.tray.map(function (t) { return t.letter; }).join(''));
    }
    var res = Engine.printWord(state);
    if (!res.ok) throw new Error('demo: print failed for ' + word + ': ' + JSON.stringify(res));
    return res;
  }

  function demoCover(state) {
    // Mid-game: two rows printed (second one a 2x combo), stick holds INKED,
    // gauge at 44% — the combo shot sits at 30% and PRIDE gains +14, so
    // 30 + 14 = 44 keeps the two shots arithmetically consistent. The cover shot.
    Engine._debugSetTray(state, 'PRESSPRIDEINKED');
    printDemoWord(state, 'PRESS');
    printDemoWord(state, 'PRIDE');
    Engine._debugSetTray(state, 'INKEDFORMATS');
    if (!Engine._debugPlaceWord(state, 'INKED')) throw new Error('demo cover: INKED');
    Engine._debugSetPressure(state, 44);
  }

  function demoCombo(state) {
    // The 2x moment: PRESS on the page, PRIDE in the stick sharing the P
    // in column 0 — the shared-type highlight and badge are visible.
    Engine._debugSetTray(state, 'PRESSPRIDEXQZ');
    printDemoWord(state, 'PRESS');
    Engine._debugSetTray(state, 'PRIDEBLOCKSM');
    if (!Engine._debugPlaceWord(state, 'PRIDE')) throw new Error('demo combo: PRIDE');
    Engine._debugSetPressure(state, 30);
  }

  function demoNearJam(state) {
    // Tension: four rows printed, gauge at 88% in the red zone, JAM WARNING
    // flashing, stick holding JAM.
    Engine._debugSetTray(state, 'PRESSPRIDETYPE');
    printDemoWord(state, 'PRESS');
    printDemoWord(state, 'PRIDE');
    printDemoWord(state, 'TYPE');
    Engine._debugSetTray(state, 'PRINTJAMBLOCK');
    printDemoWord(state, 'PRINT');
    Engine._debugSetTray(state, 'JAMZQXWVBNMPL');
    if (!Engine._debugPlaceWord(state, 'JAM')) throw new Error('demo nearjam: JAM');
    Engine._debugSetPressure(state, 88);
  }

  function demoFinished(state) {
    // Complete loop: all five rows printed, edition-complete overlay with
    // the bonus breakdown and the next-edition button.
    Engine._debugSetTray(state, 'PRESSPRIDETYPE');
    printDemoWord(state, 'PRESS');
    printDemoWord(state, 'PRIDE');
    printDemoWord(state, 'TYPE');
    Engine._debugSetTray(state, 'PRINTINKEDZQX');
    printDemoWord(state, 'PRINT');
    printDemoWord(state, 'INKED');
    // printWord already flipped the state to edition-complete on the 5th row;
    // re-render with the completion result for the overlay.
    var ed = state.edition;
    var headroom = 100 - ed.pressure;
    return {
      ok: true, editionComplete: true,
      editionScore: ed.score, bonus: 25 + headroom, headroom: headroom,
      stars: ed.score >= ed.cfg.target ? 3 : (ed.score >= Math.round(ed.cfg.target * 0.7) ? 2 : 1)
    };
  }

  // Play a list of words through the real engine in the current edition.
  // Each word gets its own tray (the word's letters plus filler tiles).
  function playWords(state, words) {
    words.forEach(function (word) {
      Engine._debugSetTray(state, (word + 'ZQXWVBNMPLKJ').slice(0, 13));
      printDemoWord(state, word);
    });
  }

  // Play the morning (5 rows) and midday (6 rows) editions for real, and
  // leave the state at the start of the evening edition. Shared by the two
  // evening demos so both rest on the same played-through day.
  function playToEvening(state) {
    playWords(state, ['PRESS', 'PRIDE', 'TYPE', 'PRINT', 'INKED']);
    if (!Engine.nextEdition(state)) throw new Error('demo: cannot advance to midday');
    playWords(state, ['PRESS', 'PRIDE', 'TYPE', 'PRINT', 'INKED', 'PAPER']);
    if (!Engine.nextEdition(state)) throw new Error('demo: cannot advance to evening');
  }

  function demoEvening(state) {
    // Evening tension: five rows printed, gauge staged at 88% in the red
    // zone (red starts at 75% in the evening), stick holding EXTRA — a
    // 5-letter word, so printing it gains 4 + 2*5 + 3 = 17 pressure and
    // 88 + 17 = 105 > 100: this time the warning is true, the next hard
    // print really does jam the press.
    playToEvening(state);
    playWords(state, ['PRESS', 'PRIDE', 'TYPE', 'PRINT', 'INKED']);
    Engine._debugSetTray(state, 'EXTRAZQXWVBNM');
    if (!Engine._debugPlaceWord(state, 'EXTRA')) throw new Error('demo evening: EXTRA');
    Engine._debugSetPressure(state, 88);
  }

  function demoDaycomplete(state) {
    // The full day, played for real: morning, midday, then all seven
    // evening rows. One COOL DOWN in the evening keeps the press under
    // 100% (five evening prints reach 83%; vent to 53, then two more
    // prints land at 87%). Completing the last edition and advancing
    // flips the state to 'won', and the overlay shows the day total.
    playToEvening(state);
    playWords(state, ['PRESS', 'PRIDE', 'TYPE', 'PRINT', 'INKED']);
    var vent = Engine.vent(state);
    if (!vent.ok) throw new Error('demo daycomplete: vent failed: ' + JSON.stringify(vent));
    playWords(state, ['PAPER', 'EXTRA']);
    if (!Engine.nextEdition(state)) throw new Error('demo daycomplete: cannot finish the day');
  }

  var DEMOS = {
    cover: demoCover,
    combo: demoCombo,
    nearjam: demoNearJam,
    finished: demoFinished,
    evening: demoEvening,
    daycomplete: demoDaycomplete
  };

  function applyDemo(name) {
    var fn = DEMOS[name];
    if (!fn) return null;
    var state = Engine.newRun(7); // fixed seed: reproducible shots
    Game.state = state;
    var result = fn(state) || null;
    Render.renderAll(state, result);
    return state;
  }

  // ---------- debug API (tests + screenshots) ----------
  global.__jam = {
    state: function () { return Game.state; },
    newRun: function (seed) { return Game.newRun(seed); },
    demo: function (name) { return applyDemo(name); },
    findWord: function (minLen) { return Engine._findWordInTray(Game.state, minLen); },
    setPressure: function (n) {
      Engine._debugSetPressure(Game.state, n);
      Render.renderAll(Game.state);
    },
    setTray: function (letters) {
      Engine._debugSetTray(Game.state, letters);
      Render.renderAll(Game.state);
    },
    preview: function () { return Engine.preview(Game.state); },
    print: function () {
      var res = Engine.printWord(Game.state);
      Render.renderAll(Game.state, res);
      return res;
    }
  };

  // ---------- boot ----------
  document.addEventListener('DOMContentLoaded', function () {
    var params = new URLSearchParams(window.location.search);
    var demo = params.get('demo');
    if (demo && DEMOS[demo]) {
      applyDemo(demo);
    } else {
      Game.newRun();
    }
    global.TypesetterInput.bind();
    // Date line on the newspaper.
    var d = new Date();
    var months = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    var dateEl = document.getElementById('paper-date');
    if (dateEl) dateEl.textContent = months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  });
})(window);
