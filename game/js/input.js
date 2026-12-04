/* input.js — player input. Single responsibility: clicks and keyboard.
   Calls the engine, then asks render to redraw. No rules live here. */
(function (global) {
  'use strict';

  var Engine = global.TypesetterEngine;
  var Render = global.TypesetterRender;

  function currentState() { return global.TypesetterGame.state; }

  function refresh(result) {
    Render.renderAll(currentState(), result);
  }

  function bind() {
    var state = currentState;

    // Tray tile -> composing stick. A tile already in the stick comes back out.
    document.getElementById('tray').addEventListener('click', function (e) {
      var tile = e.target.closest('[data-tile-id]');
      if (!tile) return;
      var id = parseInt(tile.dataset.tileId, 10);
      if (state().edition.stick.indexOf(id) >= 0) {
        Engine.removeTile(state(), id);
      } else {
        Engine.placeTile(state(), id);
      }
      refresh();
    });

    // Stick slot -> back to the tray.
    document.getElementById('stick').addEventListener('click', function (e) {
      var slot = e.target.closest('[data-tile-id]');
      if (!slot) return;
      Engine.removeTile(state(), parseInt(slot.dataset.tileId, 10));
      refresh();
    });

    document.getElementById('btn-print').addEventListener('click', function () {
      var res = Engine.printWord(state());
      if (!res.ok && res.reason === 'not-a-word') {
        Render.toast('Not a word — the type won’t set. Try another spelling.', 'bad');
        refresh();
        return;
      }
      if (res.ok && res.printed) {
        var p = res.printed;
        Render.toast(p.combo
          ? '📰 ' + p.word + ' printed — 2× SHARED TYPE! +' + p.points + ' pts'
          : '📰 ' + p.word + ' printed — +' + p.points + ' pts', 'good');
      }
      if (res.jammed) {
        Render.toast('⛔ PRESS JAMMED at 100%!', 'bad');
      }
      refresh(res);
    });

    document.getElementById('btn-clear').addEventListener('click', function () {
      Engine.clearStick(state());
      refresh();
    });

    document.getElementById('btn-feed').addEventListener('click', function () {
      var res = Engine.feed(state());
      if (!res.ok && res.reason === 'tray-full') {
        Render.toast('The tray is full — print a word first.', 'bad');
      } else if (res.ok) {
        Render.toast('Fresh letters drop from the chutes (+5 pressure).', '');
      }
      refresh(res);
    });

    document.getElementById('btn-vent').addEventListener('click', function () {
      var res = Engine.vent(state());
      if (!res.ok && res.reason === 'no-vents') {
        Render.toast('No cool-downs left this edition.', 'bad');
      } else if (!res.ok && res.reason === 'too-poor') {
        Render.toast('Cool-down costs 15 pts — you don’t have them yet.', 'bad');
      } else if (res.ok) {
        Render.toast('Steam released — pressure −30, −15 pts.', 'good');
      }
      refresh(res);
    });

    // Overlay buttons (next edition / replay / play again).
    document.getElementById('overlay-card').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var action = btn.dataset.action;
      if (action === 'next') Engine.nextEdition(state());
      if (action === 'replay') Engine.replayEdition(state());
      if (action === 'again') global.TypesetterGame.newRun();
      refresh();
    });

    // Keyboard: type letters to set them, Backspace to remove, Enter to print.
    document.addEventListener('keydown', function (e) {
      var s = state();
      if (s.status !== 'playing') {
        if (e.key === 'Enter') {
          var btn = document.querySelector('#overlay-card [data-action]');
          if (btn) btn.click();
        }
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key)) {
        var ch = e.key.toUpperCase();
        for (var i = 0; i < s.edition.tray.length; i++) {
          var t = s.edition.tray[i];
          if (t.letter === ch && s.edition.stick.indexOf(t.id) < 0) {
            Engine.placeTile(s, t.id);
            break;
          }
        }
        refresh();
      } else if (e.key === 'Backspace') {
        var stick = s.edition.stick;
        if (stick.length) Engine.removeTile(s, stick[stick.length - 1]);
        refresh();
      } else if (e.key === 'Enter') {
        document.getElementById('btn-print').click();
      } else if (e.key === 'Escape') {
        Engine.clearStick(s);
        refresh();
      }
    });
  }

  global.TypesetterInput = { bind: bind };
})(window);
