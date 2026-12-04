/* render.js — draws the game state into the DOM. Single responsibility:
   DOM rendering only. Reads state, never mutates it. */
(function (global) {
  'use strict';

  var Dict = global.TypesetterDict;
  var Gauge = global.TypesetterGauge;

  var $ = function (id) { return document.getElementById(id); };

  // ---------- gauge (SVG semicircle) ----------
  var GX = 150, GY = 140, GR = 108;
  function polar(t, r) {
    var a = Math.PI * (1 - t);
    return [GX + r * Math.cos(a), GY - r * Math.sin(a)];
  }
  function arcPath(t0, t1, r) {
    var p0 = polar(t0, r), p1 = polar(t1, r);
    return 'M ' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) +
      ' A ' + r + ' ' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
  }

  function renderGauge(state) {
    var ed = state.edition, cfg = ed.cfg;
    var redT = cfg.redAt / 100;
    var p = Gauge.pct(ed.pressure) / 100;
    var needle = polar(p, GR - 22);
    var tick = function (t, label) {
      var p1 = polar(t, GR - 8), p2 = polar(t, GR + 8);
      var lp = polar(t, GR + 26);
      return '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) +
        '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" class="tick"/>' +
        '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 4).toFixed(1) +
        '" class="tick-lbl" text-anchor="middle">' + label + '</text>';
    };
    var svg = '';
    svg += '<path d="' + arcPath(0, 0.6, GR) + '" class="zone green"/>';
    svg += '<path d="' + arcPath(0.6, redT, GR) + '" class="zone amber"/>';
    svg += '<path d="' + arcPath(redT, 1, GR) + '" class="zone red"/>';
    svg += tick(0, '0') + tick(0.5, '50') + tick(1, '100');
    // Label sits outside the arc (GR + 26, the tick-label ring): the needle
    // sweeps out to GR - 22, so at GR - 30 it struck through the label.
    var rlp = polar((redT + 1) / 2, GR + 26);
    svg += '<text x="' + rlp[0].toFixed(1) + '" y="' + rlp[1].toFixed(1) +
      '" class="zone-lbl" text-anchor="middle">JAM</text>';
    svg += '<line x1="' + GX + '" y1="' + GY + '" x2="' + needle[0].toFixed(1) +
      '" y2="' + needle[1].toFixed(1) + '" class="needle"/>';
    svg += '<circle cx="' + GX + '" cy="' + GY + '" r="9" class="hub"/>';
    $('gauge').innerHTML = svg;
    $('gauge-read').textContent = Math.round(ed.pressure) + '%';
    $('gauge-read').className = 'gauge-read' +
      (Gauge.inRed(ed.pressure, cfg.redAt) ? ' danger' : '');
    var warn = $('gauge-warn');
    if (Gauge.jammed(ed.pressure)) {
      warn.textContent = '⛔ PRESS JAMMED';
      warn.className = 'gauge-warn jammed';
    } else if (Gauge.inRed(ed.pressure, cfg.redAt)) {
      warn.textContent = '⚠ JAM WARNING — one more hard print and she blows';
      warn.className = 'gauge-warn danger';
    } else {
      warn.textContent = 'Pressure steady. Keep printing.';
      warn.className = 'gauge-warn ok';
    }
  }

  // ---------- tray / stick ----------
  function renderTray(state) {
    var tray = $('tray');
    tray.innerHTML = '';
    state.edition.tray.forEach(function (tile) {
      var d = document.createElement('button');
      var inStick = state.edition.stick.indexOf(tile.id) >= 0;
      d.className = 'tile' + (inStick ? ' used' : '');
      d.dataset.tileId = tile.id;
      d.innerHTML = '<span class="tile-letter">' + tile.letter + '</span>' +
        '<span class="tile-val">' + Dict.letterValue(tile.letter) + '</span>';
      d.title = inStick ? 'In the stick — click to take back' : 'Click to set in the composing stick';
      tray.appendChild(d);
    });
  }

  function renderStick(state, preview) {
    var stick = $('stick');
    stick.innerHTML = '';
    var placed = state.edition.stick;
    var i, t;
    for (i = 0; i < 8; i++) {
      var slot = document.createElement('div');
      slot.className = 'slot';
      if (i < placed.length) {
        t = null;
        for (var j = 0; j < state.edition.tray.length; j++) {
          if (state.edition.tray[j].id === placed[i]) { t = state.edition.tray[j]; break; }
        }
        slot.classList.add('filled');
        if (preview && preview.combo && preview.sharedCols.indexOf(i) >= 0) {
          slot.classList.add('shared');
        }
        slot.dataset.tileId = placed[i];
        slot.innerHTML = '<span class="tile-letter">' + (t ? t.letter : '?') + '</span>' +
          '<span class="tile-val">' + (t ? Dict.letterValue(t.letter) : '') + '</span>';
        slot.title = 'Click to take it back out';
      } else {
        slot.innerHTML = '<span class="slot-num">' + (i + 1) + '</span>';
      }
      stick.appendChild(slot);
    }
  }

  function renderPreview(state, preview) {
    var el = $('preview');
    var ed = state.edition;
    if (!preview.word) {
      el.innerHTML = 'Set letters in the stick to spell a word — 3 to 8 letters.';
      el.className = 'preview idle';
      return;
    }
    var cls = preview.valid ? 'valid' : 'invalid';
    var txt = '<b>' + preview.word + '</b> — ' + (preview.valid ? 'VALID WORD' : 'NOT A WORD');
    if (preview.valid) {
      txt += ' · <b>' + preview.points + ' PTS</b>';
      if (preview.combo) txt += ' · <span class="combo-badge">2× SHARED TYPE!</span>';
      txt += ' · +' + preview.gain + ' pressure';
    }
    el.innerHTML = txt;
    el.className = 'preview ' + cls;
    var btn = $('btn-print');
    btn.disabled = !preview.valid || state.status !== 'playing';
    btn.classList.toggle('ready', !!preview.valid && state.status === 'playing');
    $('btn-vent').disabled = state.status !== 'playing' ||
      ed.ventsUsed >= Gauge.VENT_MAX_PER_EDITION || ed.score < Gauge.VENT_COST;
    $('btn-feed').disabled = state.status !== 'playing' ||
      ed.tray.length >= 14;
  }

  // ---------- newspaper ----------
  function renderPaper(state) {
    var ed = state.edition, cfg = ed.cfg;
    $('paper-edition').textContent = cfg.name;
    $('paper-rows').textContent = ed.rows.length + ' / ' + cfg.rows + ' rows';
    var box = $('paper-rows-list');
    box.innerHTML = '';
    ed.rows.forEach(function (row) {
      var div = document.createElement('div');
      div.className = 'paper-row' + (row.combo ? ' combo' : '');
      var letters = row.word.split('').map(function (ch, i) {
        var cls = row.sharedCols.indexOf(i) >= 0 ? ' class="shared"' : '';
        return '<span' + cls + '>' + ch + '</span>';
      }).join('');
      div.innerHTML = '<span class="row-word">' + letters + '</span>' +
        '<span class="row-pts">' + row.points + ' pts</span>' +
        (row.combo ? '<span class="row-badge">2× SHARED TYPE</span>' : '');
      box.appendChild(div);
    });
    for (var i = ed.rows.length; i < cfg.rows; i++) {
      var empty = document.createElement('div');
      empty.className = 'paper-row empty';
      empty.innerHTML = '<span class="row-word faint">— awaiting copy —</span>';
      box.appendChild(empty);
    }
  }

  // ---------- HUD / scorebook ----------
  function renderHUD(state) {
    var ed = state.edition, cfg = ed.cfg;
    $('hud-edition').textContent = cfg.name.replace(' EDITION', '');
    // Once the edition is complete (or the day is won) totalScore already
    // includes this edition's words + bonus — completeEdition folds them in —
    // so adding ed.score again would double-count. Show totalScore alone.
    $('hud-score').textContent = (state.status === 'edition-complete' || state.status === 'won')
      ? state.totalScore
      : state.totalScore + ed.score;
    $('hud-target').textContent = cfg.target;
    var pct = Math.min(100, Math.round(100 * ed.score / cfg.target));
    var fill = $('target-fill');
    fill.style.width = pct + '%';
    fill.classList.toggle('met', ed.targetMet);
    var jams = '';
    for (var i = 0; i < 3; i++) jams += i < state.jams ? '✖' : '○';
    $('hud-jams').textContent = jams;
    $('hud-jams').className = 'hud-val' + (state.jams > 0 ? ' danger' : '');
    $('btn-vent-label').textContent = 'COOL DOWN (' +
      (Gauge.VENT_MAX_PER_EDITION - ed.ventsUsed) + ' left)';
  }

  function renderScorebook(state) {
    var list = $('word-list');
    list.innerHTML = '';
    var words = state.wordsPrinted.slice(-8);
    words.forEach(function (w) {
      var li = document.createElement('li');
      li.innerHTML = '<b>' + w.word + '</b> <span>' + w.points + ' pts' +
        (w.combo ? ' · 2×' : '') + '</span>';
      list.appendChild(li);
    });
    $('word-list-empty').style.display = state.wordsPrinted.length ? 'none' : 'block';
    var best = state.bestWord;
    $('best-word').textContent = best ?
      'Best word: ' + best.word + ' — ' + best.points + ' pts' : '';
  }

  // ---------- overlays ----------
  function stars(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆';
    return s;
  }

  function showOverlay(html) {
    $('overlay-card').innerHTML = html;
    $('overlay').hidden = false;
  }
  function hideOverlay() { $('overlay').hidden = true; }

  function renderOverlay(state, result) {
    hideOverlay();
    if (state.status === 'edition-complete' && result && result.editionComplete) {
      var ed = state.edition;
      showOverlay(
        '<div class="ov-kicker">THE DAILY TYPE</div>' +
        '<h2>EDITION COMPLETE!</h2>' +
        '<div class="ov-stars">' + stars(result.stars) + '</div>' +
        '<p>Front page filled — ' + ed.rows.length + ' rows printed.</p>' +
        '<table class="ov-table">' +
        '<tr><td>Words this edition</td><td>' + ed.score + ' pts</td></tr>' +
        '<tr><td>Edition bonus</td><td>+' + 25 + ' pts</td></tr>' +
        '<tr><td>Pressure headroom (' + result.headroom + '%)</td><td>+' + result.headroom + ' pts</td></tr>' +
        '<tr class="total"><td>Total score</td><td>' + state.totalScore + ' pts</td></tr>' +
        '</table>' +
        (state.editionIndex + 1 < 3
          ? '<button class="ov-btn" data-action="next">NEXT EDITION →</button>'
          : '<button class="ov-btn" data-action="next">SEE THE FINAL FRONT PAGE →</button>')
      );
    } else if (state.status === 'jammed') {
      showOverlay(
        '<div class="ov-kicker">⚠ PRESS ROOM TROUBLE</div>' +
        '<h2>PRESS JAMMED!</h2>' +
        '<p>The pressure hit 100% and the old press seized up. ' +
        'This edition’s rows are spoiled — the ink ran and the page is ruined.</p>' +
        '<p>Jams this day: <b>' + state.jams + ' / 3</b> — three jams and the day is over.</p>' +
        '<button class="ov-btn" data-action="replay">CLEAR THE JAM — REPLAY EDITION</button>'
      );
    } else if (state.status === 'game-over') {
      showOverlay(
        '<div class="ov-kicker">END OF THE DAY</div>' +
        '<h2>THE PRESS IS BROKEN</h2>' +
        '<p>Three jams. The foreman shakes his head and sends everyone home.</p>' +
        '<table class="ov-table">' +
        '<tr><td>Final score</td><td>' + state.totalScore + ' pts</td></tr>' +
        '<tr><td>Words printed</td><td>' + state.wordsPrinted.length + '</td></tr>' +
        '<tr><td>Best word</td><td>' + (state.bestWord ? state.bestWord.word + ' (' + state.bestWord.points + ' pts)' : '—') + '</td></tr>' +
        '</table>' +
        '<button class="ov-btn" data-action="again">START A NEW DAY</button>'
      );
    } else if (state.status === 'won') {
      showOverlay(
        '<div class="ov-kicker">EXTRA! EXTRA!</div>' +
        '<h2>ALL THREE EDITIONS PRINTED!</h2>' +
        '<div class="ov-stars">' + state.stars.map(stars).join(' ') + '</div>' +
        '<table class="ov-table">' +
        '<tr class="total"><td>Final score</td><td>' + state.totalScore + ' pts</td></tr>' +
        '<tr><td>Words printed</td><td>' + state.wordsPrinted.length + '</td></tr>' +
        '<tr><td>Best word</td><td>' + (state.bestWord ? state.bestWord.word + ' (' + state.bestWord.points + ' pts)' : '—') + '</td></tr>' +
        '<tr><td>Jams</td><td>' + state.jams + '</td></tr>' +
        '</table>' +
        '<button class="ov-btn" data-action="again">PLAY AGAIN</button>'
      );
    }
  }

  function toast(msg, kind) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast show ' + (kind || '');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.className = 'toast'; }, 2600);
  }

  function renderAll(state, result) {
    var preview = global.TypesetterEngine.preview(state);
    renderHUD(state);
    renderTray(state);
    renderStick(state, preview);
    renderPreview(state, preview);
    renderGauge(state);
    renderPaper(state);
    renderScorebook(state);
    renderOverlay(state, result);
  }

  global.TypesetterRender = {
    renderAll: renderAll,
    toast: toast,
    hideOverlay: hideOverlay
  };
})(window);
