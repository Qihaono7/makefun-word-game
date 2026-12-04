/* editions.js — the three editions of one working day.
   Single responsibility: edition configs and escalation.
   Later editions: more rows to fill, a higher score target, a hotter press
   (more pressure per print) and an earlier red zone. */
(function (global) {
  'use strict';

  var EDITIONS = [
    {
      name: 'MORNING EDITION',
      rows: 5,
      target: 150,
      gainBonus: 0,
      redAt: 80,
      blurb: 'The presses are cold. Warm them up — fill the front page.'
    },
    {
      name: 'MIDDAY EDITION',
      rows: 6,
      target: 200,
      gainBonus: 2,
      redAt: 78,
      blurb: 'The noon rush. The press runs hotter — mind the gauge.'
    },
    {
      name: 'EVENING EDITION',
      rows: 7,
      target: 280,
      gainBonus: 3,
      redAt: 75,
      blurb: 'Last edition of the day. The old press is running hot.'
    }
  ];

  // Bonus for finishing an edition: flat edition bonus + 1 pt per point of
  // pressure headroom left on the gauge (reward for not running it red).
  var EDITION_BONUS = 25;

  global.TypesetterEditions = {
    EDITIONS: EDITIONS,
    EDITION_BONUS: EDITION_BONUS,
    count: EDITIONS.length
  };
})(window);
