import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "sudoku";
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Overí riadky, stĺpce a boxy podľa BOX[n].
function assertValid(ctx, g, n, msg) {
  const { h, w } = ctx.BOX[n];
  const full = [...Array(n).keys()].map(i => i + 1).join(",");
  const check = (vals, what) => assert.equal(vals.slice().sort((a, b) => a - b).join(","), full, `${msg}: ${what}`);
  assert.equal(g.length, n);
  for (let i = 0; i < n; i++) {
    assert.equal(g[i].length, n);
    check(g[i], `riadok ${i}`);
    check(g.map(r => r[i]), `stĺpec ${i}`);
  }
  for (let br = 0; br < n; br += h) for (let bc = 0; bc < n; bc += w) {
    const box = [];
    for (let r = br; r < br + h; r++) for (let c = bc; c < bc + w; c++) box.push(g[r][c]);
    check(box, `box ${br},${bc}`);
  }
}

// Spustí novú hru a vráti riešenie (zachytené cez obalené makeSolution).
function start(ctx, level) {
  let sol;
  const orig = ctx.makeSolution;
  ctx.makeSolution = n => (sol = orig(n));
  ctx.level = level;
  ctx.newGame();
  ctx.makeSolution = orig;
  return sol;
}

test("makeSolution(4) a makeSolution(6) sú platné sudoku a líšia sa medzi behmi", () => {
  const ctx = loadGame(GAME, { random: seeded(1) });
  const seen = { 4: new Set(), 6: new Set() };
  for (const n of [4, 6]) for (let i = 0; i < 30; i++) {
    const g = ctx.makeSolution(n);
    assertValid(ctx, g, n, `makeSolution(${n}) #${i}`);
    seen[n].add(JSON.stringify(g));
  }
  assert.ok(seen[4].size > 10 && seen[6].size > 20, "riešenia sa takmer neobmieňajú");
});

test("newGame: presne `blanks` prázdnych, dané políčka sedia s riešením, symboly podľa n", () => {
  for (let lv = 1; lv <= 4; lv++) {
    const ctx = loadGame(GAME, { random: seeded(lv) });
    const sol = start(ctx, lv);
    const { n, blanks } = ctx.LEVELS[lv];
    assert.equal(ctx.n, n);
    assert.equal(ctx.grid.flat().filter(v => v === 0).length, blanks, `L${lv}: počet prázdnych`);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      assert.equal(ctx.given[r][c], ctx.grid[r][c] !== 0);
      if (ctx.grid[r][c]) assert.equal(ctx.grid[r][c], sol[r][c]);
    }
    assert.equal(ctx.symbols.length, n);
    assert.equal(new Set(ctx.symbols).size, n);
    assert.ok(ctx.SYMBOL_SETS.some(s => ctx.symbols.every(x => s.includes(x))));
    const cells = ctx.document.querySelectorAll("#board .cell");
    assert.equal(cells.length, n * n);
    assert.equal(cells.filter(c => c.classList.contains("given")).length, n * n - blanks);
    assert.equal(ctx.document.querySelectorAll("#palette button").length, n);
    assert.ok(ctx.winEl.classList.contains("hidden"));
  }
});

test("conflicts(): bez konfliktov na začiatku, duplicita v riadku/stĺpci/boxe sa nájde", () => {
  const ctx = loadGame(GAME, { random: seeded(3) });
  start(ctx, 3);
  assert.equal(ctx.conflicts().size, 0);
  // nájdi prázdne políčko a daj doň hodnotu, ktorá už je v jeho riadku
  const n = ctx.n;
  outer: for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (ctx.grid[r][c]) continue;
    const other = [...Array(n).keys()].find(cc => ctx.grid[r][cc]);
    ctx.grid[r][c] = ctx.grid[r][other];
    const bad = ctx.conflicts();
    assert.ok(bad.has(`${r},${c}`) && bad.has(`${r},${other}`), "konflikt má označiť obe políčka");
    ctx.render();
    assert.equal(ctx.document.querySelectorAll("#board .cell.conflict").length, bad.size);
    assert.equal(ctx.solved, false);
    ctx.grid[r][c] = 0;
    break outer;
  }
  assert.equal(ctx.conflicts().size, 0);
});

test("vyplnenie riešením cez tap() → solved a #win viditeľné; po výhre sa už nedá ťukať", async () => {
  const ctx = loadGame(GAME, { random: seeded(7) });
  const sol = start(ctx, 2);
  const n = ctx.n;
  const cells = () => ctx.document.querySelectorAll("#board .cell");
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (ctx.grid[r][c]) continue;
    ctx.selected = sol[r][c];
    cells()[r * n + c].dispatchEvent({ type: "pointerdown", preventDefault() {} });
  }
  assert.deepEqual(ctx.grid, sol);
  assert.equal(ctx.solved, true);
  await sleep(350);
  assert.ok(!ctx.winEl.classList.contains("hidden"), "výhra sa nezobrazila");
  const before = JSON.stringify(ctx.grid);
  ctx.tap(0, 0);
  assert.equal(JSON.stringify(ctx.grid), before);
});

test("tap(): rovnaký symbol znova políčko vymaže, iný ho prepíše; dané políčka nemajú poslucháča", () => {
  const ctx = loadGame(GAME, { random: seeded(5) });
  start(ctx, 4);
  const n = ctx.n;
  let r0 = -1, c0 = -1;
  for (let r = 0; r < n && r0 < 0; r++) for (let c = 0; c < n; c++) if (!ctx.grid[r][c]) { r0 = r; c0 = c; break; }
  ctx.selected = 2;
  ctx.tap(r0, c0);
  assert.equal(ctx.grid[r0][c0], 2);
  assert.equal(ctx.document.querySelectorAll("#board .cell")[r0 * n + c0].textContent, ctx.symbols[1]);
  ctx.selected = 3;
  ctx.tap(r0, c0);
  assert.equal(ctx.grid[r0][c0], 3);
  ctx.tap(r0, c0);
  assert.equal(ctx.grid[r0][c0], 0, "rovnaký symbol = zmazanie");
  // paleta mení selected
  ctx.document.querySelectorAll("#palette button")[4].dispatchEvent({ type: "pointerdown", preventDefault() {} });
  assert.equal(ctx.selected, 5);
  const given = ctx.document.querySelectorAll("#board .cell.given")[0];
  assert.ok(!given.listeners.pointerdown, "dané políčko sa nedá meniť");
});

test("lokalizácia: texty v CZ a EN", () => {
  const cs = loadGame(GAME, { lang: "cs", random: seeded(1) });
  assert.match(cs.document.getElementById("hint").textContent, /V každém řádku/);
  const en = loadGame(GAME, { lang: "en", random: seeded(1) });
  assert.match(en.document.getElementById("title").textContent, /Picture Sudoku/);
  assert.equal(en.document.title, "Picture Sudoku");
});
