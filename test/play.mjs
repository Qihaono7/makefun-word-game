/* test/play.mjs — plays Typesetter's Jam for real in headless Chrome and
   captures the 4 contact-sheet screenshots.
   Run: node test/play.mjs [--shots-only]
   Exit code 0 = all play assertions passed. */
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME = 'file://' + path.join(ROOT, 'game', 'index.html');
const SHOTS = path.join(ROOT, 'screenshots');
const SHELL = '/home/hatch/.cache/hyperframes/chrome/chrome-headless-shell/linux-158.0.8127.88/chrome-headless-shell-linux64/chrome-headless-shell';

// Common English words (3-6 letters) the test uses to find playable words
// in whatever the tray holds. Validation still goes through the game's own
// dictionary (isWord) — this list is only a candidate source.
const COMMON = ('the and for are but not you all any can had her was one our out day get has him his how man new now old see two way who boy did its let put say she too use dad mom cat dog sun run fun top bed big red hot cold warm fast slow jump play game word type news ink pen paper press print story book read page line time hand work life love home book shop tree fish bird cake milk star moon fire wind rain snow book').split(' ')
  .concat(['press', 'print', 'paper', 'story', 'extra', 'inked', 'types', 'pride', 'price', 'prime', 'print', 'plant', 'plane', 'place', 'plate', 'point', 'power', 'house', 'water', 'world', 'light', 'night', 'right', 'sound', 'music', 'heart', 'earth', 'stone', 'bread', 'table', 'chair', 'green', 'black', 'white', 'quick', 'brown', 'jumps', 'lazy', 'fresh', 'great', 'small', 'large', 'young', 'happy', 'funny', 'smart', 'brave', 'quiet', 'loud', 'soft', 'hard', 'easy', 'open', 'close', 'start', 'stop', 'goes', 'went', 'gone', 'come', 'came', 'take', 'took', 'give', 'gave', 'find', 'found', 'keep', 'kept', 'made', 'make', 'told', 'tell', 'said', 'says', 'knew', 'know', 'seem', 'felt', 'feel', 'left', 'leave', 'bring', 'bought', 'buy', 'sell', 'sold', 'pay', 'paid', 'cost', 'spend', 'spent', 'send', 'sent', 'meet', 'met', 'heard', 'hear', 'saw', 'see', 'read', 'write', 'wrote', 'draw', 'drew', 'sing', 'sang', 'dance', 'jump', 'run', 'ran', 'walk', 'talk', 'speak', 'spoke', 'ask', 'answer', 'call', 'called', 'try', 'tried', 'need', 'want', 'like', 'love', 'hate', 'hope', 'wish', 'think', 'thought', 'dream', 'sleep', 'wake', 'eat', 'ate', 'drink', 'drank', 'cook', 'clean', 'wash', 'dress', 'wear', 'wore', 'sit', 'sat', 'stand', 'stood', 'lie', 'lay', 'fall', 'fell', 'rise', 'rose', 'grow', 'grew', 'cut', 'hit', 'hurt', 'pull', 'push', 'turn', 'move', 'carry', 'catch', 'throw', 'threw', 'kick', 'climb', 'swim', 'swam', 'fly', 'flew', 'drive', 'drove', 'ride', 'rode', 'sail', 'row', 'dig', 'dug', 'build', 'built', 'break', 'broke', 'fix', 'mend', 'save', 'waste', 'lose', 'lost', 'win', 'won', 'beat', 'lead', 'led', 'follow', 'lead', 'show', 'showed', 'watch', 'look', 'listen', 'wait', 'stay', 'live', 'die', 'died', 'born', 'grow', 'change', 'become', 'became', 'begin', 'began', 'end', 'finish', 'start', 'open', 'close', 'shut', 'lock', 'unlock', 'key', 'door', 'window', 'room', 'floor', 'wall', 'roof', 'stairs', 'kitchen', 'bath', 'bed', 'desk', 'lamp', 'clock', 'watch', 'phone', 'radio', 'tv', 'car', 'bus', 'train', 'plane', 'boat', 'ship', 'bike', 'road', 'street', 'bridge', 'park', 'shop', 'store', 'bank', 'school', 'church', 'farm', 'field', 'forest', 'river', 'lake', 'sea', 'ocean', 'beach', 'sand', 'rock', 'hill', 'mountain', 'valley', 'sky', 'cloud', 'rain', 'snow', 'wind', 'storm', 'sun', 'moon', 'star', 'fire', 'smoke', 'ash', 'gold', 'silver', 'iron', 'wood', 'glass', 'paper', 'cloth', 'silk', 'wool', 'cotton', 'leather', 'plastic', 'metal', 'stone', 'brick', 'paint', 'ink', 'pen', 'pencil', 'book', 'page', 'letter', 'word', 'name', 'song', 'music', 'dance', 'game', 'ball', 'toy', 'doll', 'kite', 'ring', 'hat', 'coat', 'shoe', 'sock', 'shirt', 'dress', 'pants', 'glove', 'scarf', 'bell', 'drum', 'horn', 'flute', 'piano', 'violin', 'guitar', 'king', 'queen', 'prince', 'knight', 'soldier', 'farmer', 'teacher', 'doctor', 'baker', 'cook', 'driver', 'pilot', 'sailor', 'artist', 'writer', 'singer', 'actor', 'baby', 'child', 'boy', 'girl', 'man', 'woman', 'friend', 'family', 'mother', 'father', 'sister', 'brother', 'uncle', 'aunt', 'cousin', 'people', 'person', 'human', 'body', 'head', 'face', 'eye', 'ear', 'nose', 'mouth', 'tooth', 'tongue', 'neck', 'shoulder', 'arm', 'hand', 'finger', 'leg', 'knee', 'foot', 'toe', 'hair', 'skin', 'bone', 'blood', 'brain', 'heart', 'lung', 'stomach', 'food', 'bread', 'rice', 'meat', 'fish', 'egg', 'milk', 'cheese', 'butter', 'sugar', 'salt', 'fruit', 'apple', 'banana', 'orange', 'grape', 'lemon', 'peach', 'pear', 'plum', 'berry', 'melon', 'corn', 'bean', 'pea', 'potato', 'carrot', 'onion', 'tomato', 'salad', 'soup', 'cake', 'pie', 'candy', 'coffee', 'tea', 'juice', 'water', 'beer', 'wine']);

const COMMON_SET = [...new Set(COMMON.map(w => w.toUpperCase()))];

let failures = [];
function check(name, cond, extra = '') {
  console.log((cond ? '  PASS ' : '  FAIL ') + name + (extra ? ' — ' + extra : ''));
  if (!cond) failures.push(name);
}

async function main() {
  const shotsOnly = process.argv.includes('--shots-only');
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({
    executablePath: SHELL,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const consoleErrors = [];
  const badRequests = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => consoleErrors.push('pageerror: ' + e.message));
  page.on('request', r => { if (!r.url().startsWith('file://') && !r.url().startsWith('data:')) badRequests.push(r.url()); });

  // ---------- load ----------
  await page.goto(GAME, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  check('game boots (title present)', await page.locator('h1').innerText().then(t => t.includes('TYPESETTER')));
  check('tray dealt 13 tiles', await page.locator('#tray .tile').count() === 13);
  check('stick has 8 empty slots', await page.locator('#stick .slot').count() === 8);
  check('newspaper shows 5 empty rows', await page.locator('#paper-rows-list .paper-row.empty').count() === 5);
  check('gauge reads 0%', (await page.locator('#gauge-read').innerText()) === '0%');
  check('no console errors on load', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('no network requests', badRequests.length === 0, badRequests.join(' | '));

  // Helper: find a formable valid word from the current tray (in page context).
  async function findFormable(minLen = 3) {
    return await page.evaluate(([words, min]) => {
      const tray = window.__jam.state().edition.tray.map(t => t.letter);
      const counts = {};
      tray.forEach(l => { counts[l] = (counts[l] || 0) + 1; });
      const canForm = (w) => {
        const c = {};
        for (const ch of w) { c[ch] = (c[ch] || 0) + 1; if (c[ch] > (counts[ch] || 0)) return false; }
        return true;
      };
      const byLen = words.filter(w => w.length >= min && w.length <= 8).sort((a, b) => b.length - a.length);
      for (const w of byLen) if (canForm(w) && window.TypesetterDict.isWord(w)) return w;
      return null;
    }, [COMMON_SET, minLen]);
  }

  async function clickWord(word) {
    // Click tray tiles spelling `word`, in order, through real DOM clicks.
    for (const ch of word) {
      // find an unplaced tile with that letter: use evaluate to get its id
      const id = await page.evaluate((letter) => {
        const s = window.__jam.state();
        const t = s.edition.tray.find(t => t.letter === letter && !s.edition.stick.includes(t.id));
        return t ? t.id : null;
      }, ch);
      if (id === null) return false;
      await page.locator(`#tray .tile[data-tile-id="${id}"]`).click();
    }
    return true;
  }

  async function playOneWord(minLen = 3) {
    const word = await findFormable(minLen);
    if (!word) return null;
    const ok = await clickWord(word);
    if (!ok) return null;
    const preview = await page.evaluate(() => window.__jam.preview());
    if (!preview.valid) return null;
    await page.locator('#btn-print').click();
    await page.waitForTimeout(120);
    return { word, preview };
  }

  if (!shotsOnly) {
    // ---------- play a real word ----------
    const played = await playOneWord(4);
    check('found + played a valid word by clicking tiles', !!played, played ? played.word : 'none found');
    if (played) {
      const st = await page.evaluate(() => {
        const s = window.__jam.state();
        return { rows: s.edition.rows.length, score: s.edition.score, pressure: s.edition.pressure };
      });
      check('newspaper gained a row', st.rows === 1, JSON.stringify(st));
      check('score increased', st.score > 0, 'score=' + st.score);
      check('pressure rose after printing', st.pressure > 0 && st.pressure < 100, 'pressure=' + st.pressure);
      check('printed word appears in scorebook', (await page.locator('#word-list li').count()) === 1);
    }

    // ---------- invalid word rejected ----------
    await page.evaluate(() => {
      window.__jam.setTray('ZXQWVBNMPLKJH');
    });
    await page.waitForTimeout(100);
    await clickWord('ZXQ');
    const printDisabled = await page.locator('#btn-print').isDisabled();
    const pv = await page.evaluate(() => window.__jam.preview());
    check('gibberish word rejected (print disabled, invalid preview)', printDisabled && !pv.valid, JSON.stringify(pv));
    await page.locator('#btn-clear').click();

    // ---------- 2x combo ----------
    await page.goto(GAME + '?demo=combo', { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const comboState = await page.evaluate(() => {
      const s = window.__jam.state();
      return { rows: s.edition.rows.length, stick: window.TypesetterEngine.stickWord(s) };
    });
    check('combo demo: PRESS on page, PRIDE in stick', comboState.rows === 1 && comboState.stick === 'PRIDE', JSON.stringify(comboState));
    const comboPreview = await page.evaluate(() => window.__jam.preview());
    check('combo preview detects shared P in column 0', comboPreview.combo && comboPreview.sharedCols.includes(0) && comboPreview.points === comboPreview.base * 2, JSON.stringify(comboPreview));
    await page.locator('#btn-print').click();
    await page.waitForTimeout(150);
    const afterCombo = await page.evaluate(() => {
      const s = window.__jam.state();
      return { row: s.edition.rows[1], score: s.edition.score };
    });
    check('combo row printed with 2x points', afterCombo.row && afterCombo.row.combo && afterCombo.row.points === 80, JSON.stringify(afterCombo));

    // ---------- jam ----------
    await page.goto(GAME, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__jam.setPressure(95));
    const w2 = await playOneWord(3);
    const jammed = await page.evaluate(() => window.__jam.state().status);
    check('printing at 95% pressure jams the press', jammed === 'jammed', 'status=' + jammed + ' word=' + (w2 && w2.word));
    check('jam overlay visible', await page.locator('#overlay:not([hidden])').count() === 1);
    check('jam count is 1', (await page.evaluate(() => window.__jam.state().jams)) === 1);
    // replay the edition
    await page.locator('#overlay-card [data-action="replay"]').click();
    await page.waitForTimeout(150);
    const afterReplay = await page.evaluate(() => {
      const s = window.__jam.state();
      return { status: s.status, rows: s.edition.rows.length, pressure: s.edition.pressure };
    });
    check('replay after jam restarts the edition clean', afterReplay.status === 'playing' && afterReplay.rows === 0 && afterReplay.pressure === 0, JSON.stringify(afterReplay));

    // ---------- full playthrough: win all three editions ----------
    await page.goto(GAME, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    let won = false;
    for (let guard = 0; guard < 40; guard++) {
      const s = await page.evaluate(() => {
        const st = window.__jam.state();
        return { status: st.status, ed: st.editionIndex, rows: st.edition.rows.length, rowsTotal: st.edition.cfg.rows, pressure: st.edition.pressure, score: st.edition.score };
      });
      if (s.status === 'won') { won = true; break; }
      if (s.status === 'edition-complete') { await page.locator('#overlay-card [data-action="next"]').click(); await page.waitForTimeout(150); continue; }
      if (s.status === 'jammed') { await page.locator('#overlay-card [data-action="replay"]').click(); await page.waitForTimeout(150); continue; }
      if (s.status === 'game-over') break;
      // vent before printing if the next print would jam
      const pv2 = await page.evaluate(() => window.__jam.preview());
      const st2 = await page.evaluate(() => {
        const st = window.__jam.state();
        return { pressure: st.edition.pressure, vents: st.edition.ventsUsed, score: st.edition.score };
      });
      if (st2.pressure > 70 && st2.vents < 2 && st2.score >= 15) {
        await page.locator('#btn-vent').click();
        await page.waitForTimeout(100);
        continue;
      }
      const played2 = await playOneWord(3);
      if (!played2) {
        // Stuck for a word: feed fresh letters — but if the tray is already
        // full and no word is formable, that is a real game failure, not a
        // test artifact. Fail loudly instead of feeding forever.
        const feedable = await page.locator('#btn-feed').isEnabled();
        if (!feedable) {
          const trayLetters = await page.evaluate(() => window.__jam.state().edition.tray.map(t => t.letter).join(''));
          check('tray never dead-ends (a word is always formable)', false, 'tray=[' + trayLetters + ']');
          break;
        }
        await page.locator('#btn-feed').click();
        await page.waitForTimeout(100);
      }
    }
    const final = await page.evaluate(() => {
      const s = window.__jam.state();
      return { status: s.status, total: s.totalScore, words: s.wordsPrinted.length, stars: s.stars, jams: s.jams };
    });
    check('full playthrough wins all 3 editions', won && final.status === 'won', JSON.stringify(final));
    check('win overlay visible with final score', await page.locator('#overlay:not([hidden])').count() === 1 && final.total > 0);

    // ---------- game over after 3 jams ----------
    await page.goto(GAME, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    for (let j = 0; j < 3; j++) {
      await page.evaluate(() => window.__jam.setPressure(95));
      const w = await playOneWord(3);
      if (!w) { // tray may lack a word after debug; reseed via fresh run
        await page.evaluate(() => window.__jam.newRun(100 + j));
        await page.evaluate(() => window.__jam.setPressure(95));
        await playOneWord(3);
      }
      await page.waitForTimeout(120);
      const st = await page.evaluate(() => window.__jam.state().status);
      if (st === 'jammed') {
        await page.locator('#overlay-card [data-action="replay"]').click();
        await page.waitForTimeout(120);
      }
    }
    const goStatus = await page.evaluate(() => window.__jam.state().status);
    check('3 jams ends the day (game over)', goStatus === 'game-over', 'status=' + goStatus);
  }

  // ---------- HUD score == modal total after an edition completes ----------
  // Render-level check: the engine's totalScore is asserted elsewhere, but
  // nothing covered renderHUD — the header used to add ed.score on top of a
  // totalScore that already included it (529 vs 293 in the finished shot).
  await page.goto(GAME + '?demo=finished', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const hudModal = await page.evaluate(() => {
    const s = window.__jam.state();
    const hud = document.getElementById('hud-score').textContent.trim();
    const cell = document.querySelector('#overlay-card .ov-table tr.total td:last-child');
    return { status: s.status, hud, modal: cell ? cell.textContent.trim() : null };
  });
  check('finished demo: HUD score equals modal Total score', hudModal.status === 'edition-complete' && hudModal.modal !== null && parseInt(hudModal.hud, 10) === parseInt(hudModal.modal, 10) && hudModal.hud === '293', JSON.stringify(hudModal));
  // ...and while playing, the HUD must still show totalScore + edition score.
  await page.goto(GAME + '?demo=cover', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const hudCover = await page.evaluate(() => {
    const s = window.__jam.state();
    return { status: s.status, hud: document.getElementById('hud-score').textContent.trim(), total: s.totalScore, ed: s.edition.score };
  });
  check('cover demo: HUD still shows totalScore + edition score while playing', hudCover.status === 'playing' && parseInt(hudCover.hud, 10) === hudCover.total + hudCover.ed && hudCover.hud === '115', JSON.stringify(hudCover));

  // ---------- new demos: evening tension + full-day win ----------
  await page.goto(GAME + '?demo=evening', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const evening = await page.evaluate(() => {
    const s = window.__jam.state();
    const pv = window.__jam.preview();
    return { status: s.status, ed: s.edition.cfg.name, rows: s.edition.rows.length, rowsTotal: s.edition.cfg.rows, pressure: s.edition.pressure, stick: window.TypesetterEngine.stickWord(s), gain: pv.gain };
  });
  check('evening demo: EVENING edition, 5/7 rows, 88% in the red', evening.status === 'playing' && evening.ed === 'EVENING EDITION' && evening.rows === 5 && evening.rowsTotal === 7 && evening.pressure === 88, JSON.stringify(evening));
  check('evening demo: stick word would jam the press (88 + gain > 100)', evening.gain > 0 && evening.pressure + evening.gain > 100, JSON.stringify(evening));

  await page.goto(GAME + '?demo=daycomplete', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const day = await page.evaluate(() => {
    const s = window.__jam.state();
    const hud = document.getElementById('hud-score').textContent.trim();
    const cell = document.querySelector('#overlay-card .ov-table tr.total td:last-child');
    return { status: s.status, hud, final: cell ? cell.textContent.trim() : null, words: s.wordsPrinted.length, stars: s.stars };
  });
  check('daycomplete demo: day won, overlay final score equals HUD', day.status === 'won' && day.final !== null && parseInt(day.hud, 10) === parseInt(day.final, 10) && day.words === 18 && day.stars.length === 3, JSON.stringify(day));

  // ---------- screenshots ----------
  for (const demo of ['cover', 'combo', 'evening', 'daycomplete']) {
    await page.goto(GAME + '?demo=' + demo, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const file = path.join(SHOTS, 'shot-' + demo + '.png');
    await page.screenshot({ path: file });
    console.log('  SHOT ' + file + ' (' + fs.statSync(file).size + ' bytes)');
  }
  await page.goto(GAME, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const startShot = path.join(SHOTS, 'shot-start.png');
  await page.screenshot({ path: startShot });
  console.log('  SHOT ' + startShot + ' (' + fs.statSync(startShot).size + ' bytes)');

  check('no console errors during whole session', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('no network requests during whole session', badRequests.length === 0, badRequests.join(' | '));

  await browser.close();
  console.log(failures.length === 0 ? '\nALL CHECKS PASSED' : '\nFAILURES: ' + failures.join(', '));
  process.exit(failures.length === 0 ? 0 : 1);
}

main().catch(e => { console.error('FATAL', e); process.exit(2); });
