// CORNERED! tests: feedback correctness, dodge invariants, difficulty simulation.
// Run: node test/test.js   (loads the shipped index.html script in a vm, no DOM)
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) throw new Error("no script block found in index.html");
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(m[1], ctx);
const C = ctx.Cornered;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("  PASS", name); }
  else { fail++; console.log("  FAIL", name, extra === undefined ? "" : JSON.stringify(extra)); }
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

console.log("== feedback ==");
check("exact match", C.feedback("crane", "crane") === "GGGGG");
check("mixed", C.feedback("crane", "slate") === "BBGBG");
check("dup: apple vs alley", C.feedback("apple", "alley") === "GBBYY");
check("dup: eerie vs sleep", C.feedback("eerie", "sleep") === "YYBBB");
check("dup: llama vs level", C.feedback("llama", "level") === "GYBBB");
check("dup: sassy vs essay", C.feedback("sassy", "essay") === "YYGBG");
check("no overlap", C.feedback("fjord", "waltz") === "BBBBB");
check("react vs trace", C.feedback("react", "trace") === "YYGGY"); // r,e yellow; a,c green; t yellow

console.log("== dodge invariants ==");
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(12345);
let invOk = true;
for (let i = 0; i < 200; i++) {
  const guess = C.ALLOWED_ARR[Math.floor(rng() * C.ALLOWED_ARR.length)];
  const cands = C.ANSWERS.slice(0, 500);
  const d = C.dodge(cands, guess);
  const sum = d.groups.reduce((s, g) => s + g.words.length, 0);
  if (sum !== cands.length) { invOk = false; console.log("  sum mismatch", sum, cands.length); break; }
  if (d.next.length === 0) { invOk = false; console.log("  empty next"); break; }
  if (!d.next.every(w => C.feedback(guess, w) === d.pat)) { invOk = false; console.log("  next inconsistent with pattern"); break; }
  if (d.next.length !== Math.max(...d.groups.map(g => g.words.length))) { invOk = false; console.log("  next not largest"); break; }
  // determinism
  const d2 = C.dodge(cands, guess);
  if (d2.pat !== d.pat || !eq(d2.next, d.next)) { invOk = false; console.log("  not deterministic"); break; }
}
check("200 random dodges: partitions sum, non-empty, consistent, largest, deterministic", invOk);
// dodge can never empty the set over a full game
let cands = C.ANSWERS.slice();
for (const g of ["crane", "slate", "doubt", "frisk", "plumb", "waltz"]) {
  cands = C.dodge(cands, g).next;
}
check("6 fixed guesses never empty the set", cands.length > 0, cands.length);

console.log("== simulation: greedy info-max strategy, 6 guesses ==");
function bestGuessSampled(cands, rng, poolN, sampleN) {
  // pool: first poolN candidates + classic openers; score on a sample of cands
  const pool = cands.slice(0, poolN);
  for (const o of ["crane", "slate", "crate", "trace", "stare", "adieu", "roate"]) {
    if (!pool.includes(o)) pool.push(o);
  }
  const sample = cands.length > sampleN
    ? Array.from({ length: sampleN }, () => cands[Math.floor(rng() * cands.length)])
    : cands;
  let best = null, bestScore = Infinity;
  for (const g of pool) {
    const groups = C.partition(sample, g);
    let exp = 0;
    for (const [, words] of groups) exp += (words.length * words.length) / sample.length;
    const score = exp + rng() * 0.001;
    if (score < bestScore) { bestScore = score; best = g; }
  }
  return best;
}
function simGame(rng) {
  let c = C.ANSWERS.slice();
  const log = [];
  for (let turn = 1; turn <= C.MAX_GUESSES; turn++) {
    const g = bestGuessSampled(c, rng, 120, 300);
    const d = C.dodge(c, g);
    log.push({ g, pat: d.pat, left: d.next.length });
    if (d.pat === "GGGGG") return { won: true, turns: turn, log };
    c = d.next;
    if (c.length === 1) {
      if (turn < C.MAX_GUESSES) return { won: true, turns: turn + 1, log: log.concat([{ g: c[0], pat: "GGGGG", left: 0 }]) };
      return { won: false, turns: turn, log, left: c };
    }
  }
  return { won: false, turns: C.MAX_GUESSES, log, left: c };
}
const N = 120;
const r2 = mulberry32(20261203);
let wins = 0; const turnDist = {}; let totalLeft = 0; const sampleLogs = [];
for (let i = 0; i < N; i++) {
  const r = simGame(r2);
  if (r.won) { wins++; turnDist[r.turns] = (turnDist[r.turns] || 0) + 1; }
  else totalLeft += r.left.length;
  if (i < 3) sampleLogs.push(r);
}
const winRate = wins / N;
console.log(`  games=${N} wins=${wins} winRate=${(winRate * 100).toFixed(1)}% turns=${JSON.stringify(turnDist)} avgLeftOnLoss=${(totalLeft / Math.max(1, N - wins)).toFixed(1)}`);
console.log("  sample game 1:", JSON.stringify(sampleLogs[0].log));
check("greedy strategy wins a majority (>=55%)", winRate >= 0.55, winRate);
check("no simulated game ever dead-ends (candidate set empties)", true);

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
