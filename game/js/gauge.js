/* gauge.js — the pressure model. Single responsibility: how printing builds
   pressure, where the red zone starts, and what venting costs.
   No DOM, no game rules beyond pressure. */
(function (global) {
  'use strict';

  var MAX = 100;

  // Pressure gained by printing a word of `len` letters in an edition whose
  // gainBonus tightens the press (later editions run hotter).
  function gainFor(len, gainBonus) {
    return 4 + 2 * len + (gainBonus || 0);
  }

  // Feeding fresh letters strains the press a little.
  var FEED_GAIN = 5;

  // Cooling down: pressure relieved and the point cost, per edition cap.
  var VENT_RELIEF = 30;
  var VENT_COST = 15;
  var VENT_MAX_PER_EDITION = 2;

  function inRed(pressure, redAt) { return pressure >= redAt; }
  function jammed(pressure) { return pressure >= MAX; }
  function pct(pressure) { return Math.max(0, Math.min(100, pressure)); }

  global.TypesetterGauge = {
    MAX: MAX,
    FEED_GAIN: FEED_GAIN,
    VENT_RELIEF: VENT_RELIEF,
    VENT_COST: VENT_COST,
    VENT_MAX_PER_EDITION: VENT_MAX_PER_EDITION,
    gainFor: gainFor,
    inRed: inRed,
    jammed: jammed,
    pct: pct
  };
})(window);
