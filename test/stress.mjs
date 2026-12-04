// Stress: play full games from several seeds with the same dumb strategy as
// test/play.mjs. A dead-end tray or an unwinnable edition fails the run.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHELL = '/home/hatch/.cache/hyperframes/chrome/chrome-headless-shell/linux-158.0.8127.88/chrome-headless-shell-linux64/chrome-headless-shell';
const GAME = 'file:///home/hatch/workspace/makefun-word-game/game/index.html';

const COMMON = fs.readFileSync(new URL('./common-words.txt', import.meta.url), 'utf8')
  .split(/\s+/).filter(Boolean).map(w => w.toUpperCase());

const browser = await chromium.launch({ executablePath: SHELL, args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto(GAME, { waitUntil: 'load' });
await page.waitForTimeout(300);

async function state() {
  return await page.evaluate(() => {
    const s = window.__jam.state();
    return {
      status: s.status, pressure: s.edition.pressure, rows: s.edition.rows.length,
      tray: s.edition.tray.map(t => t.letter).join(''), trayN: s.edition.tray.length,
      vents: s.edition.ventsUsed, score: s.edition.score, jams: s.jams,
      total: s.totalScore, words: s.wordsPrinted.length, stars: s.stars
    };
  });
}
async function findFormable() {
  return await page.evaluate((words) => {
    const tray = window.__jam.state().edition.tray.map(t => t.letter);
    const counts = {};
    tray.forEach(l => { counts[l] = (counts[l] || 0) + 1; });
    const canForm = (w) => {
      const c = {};
      for (const ch of w) { c[ch] = (c[ch] || 0) + 1; if (c[ch] > (counts[ch] || 0)) return false; }
      return true;
    };
    const byLen = words.filter(w => w.length >= 3 && w.length <= 8).sort((a, b) => b.length - a.length);
    for (const w of byLen) if (canForm(w) && window.TypesetterDict.isWord(w)) return w;
    return null;
  }, COMMON);
}
async function clickWord(word) {
  for (const ch of word) {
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

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
let failed = 0;
for (const seed of SEEDS) {
  await page.evaluate((s) => window.__jam.newRun(s), seed);
  let guard = 0, won = false, stuck = null;
  while (guard++ < 120) {
    const s = await state();
    if (s.status === 'won') { won = true; break; }
    if (s.status === 'jammed') { await page.locator('#overlay-card [data-action="replay"]').click(); await page.waitForTimeout(80); continue; }
    if (s.status === 'game-over') { stuck = 'game-over after ' + s.jams + ' jams'; break; }
    if (s.status === 'edition-complete') { await page.locator('#overlay-card [data-action="next"]').click(); await page.waitForTimeout(80); continue; }
    if (s.pressure > 70 && s.vents < 2 && s.score >= 15) {
      await page.locator('#btn-vent').click(); await page.waitForTimeout(60); continue;
    }
    const word = await findFormable();
    if (!word) {
      const feedable = await page.locator('#btn-feed').isEnabled();
      if (!feedable) { stuck = 'dead-end tray=[' + s.tray + '] rows=' + s.rows + ' pressure=' + s.pressure; break; }
      await page.locator('#btn-feed').click(); await page.waitForTimeout(60); continue;
    }
    const ok = await clickWord(word);
    if (!ok) { stuck = 'could not click ' + word; break; }
    const pv = await page.evaluate(() => window.__jam.preview());
    if (!pv.valid) { stuck = 'preview invalid for ' + word; break; }
    await page.locator('#btn-print').click();
    await page.waitForTimeout(60);
  }
  const fin = await state();
  if (won) {
    console.log(`seed ${seed}: WON total=${fin.total} words=${fin.words} stars=[${fin.stars}] jams=${fin.jams}`);
  } else {
    failed++;
    console.log(`seed ${seed}: FAIL ${stuck || 'guard exhausted'} status=${fin.status} words=${fin.words} stars=[${fin.stars}]`);
  }
}
console.log(errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no console/page errors');
console.log(failed === 0 ? 'STRESS: ALL SEEDS WON' : `STRESS: ${failed}/${SEEDS.length} SEEDS FAILED`);
await browser.close();
process.exit(failed === 0 && errors.length === 0 ? 0 : 1);
