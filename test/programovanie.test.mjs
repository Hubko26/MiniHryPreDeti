import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "programovanie";

function load(level, seed = 1) {
  const ctx = loadGame(GAME, { random: seeded(seed) });
  ctx.level = level; ctx.newGame();
  return ctx;
}
const solve = ctx => ctx.MazeGen.solve(ctx.maze, ctx.maze.start, ctx.maze.goal);
const pos = c => ({ x: c.x, y: c.y });

test("levely 1–5: mapa má správnu veľkosť, cesta dĺžku v minPath..maxPath a aspoň minTurns zákrut", () => {
  const LEVELS = loadGame(GAME, { random: seeded(0) }).LEVELS;
  for (let lv = 1; lv <= 5; lv++) {
    const cfg = LEVELS[lv];
    for (let i = 0; i < 30; i++) {
      const ctx = load(lv, lv * 1000 + i);
      assert.equal(ctx.maze.size, cfg.size, `L${lv}: veľkosť`);
      const path = solve(ctx);
      const turns = ctx.countTurns(path);
      assert.ok(path.length >= cfg.minPath && path.length <= cfg.maxPath,
        `L${lv} #${i}: dĺžka cesty ${path.length} mimo ${cfg.minPath}..${cfg.maxPath}`);
      if (lv >= 2) assert.ok(turns >= cfg.minTurns, `L${lv} #${i}: len ${turns} zákrut < ${cfg.minTurns}`);
    }
  }
});

test("nová hra: ježko na štarte, prázdny program, hláška s nápovedou", () => {
  const ctx = load(2, 11);
  assert.equal(ctx.player, ctx.maze.start);
  assert.equal(ctx.program.length, 0);
  assert.equal(ctx.running, false);
  assert.ok(ctx.winEl.classList.contains("hidden"));
  assert.match(ctx.msgEl.textContent, /Naskladaj šípky/);
  assert.ok(ctx.programEl.querySelector(".empty"), "prázdny program nemá placeholder");
});

test("skladanie programu: pad, klávesy, zmaž, všetko, limit 30", () => {
  const ctx = load(1, 12);
  const padBtn = dir => ctx.document.querySelector(`.pad button[data-dir="${dir}"]`);
  padBtn("up").dispatchEvent({ type: "pointerdown", preventDefault() {} });
  ctx.document.dispatchEvent({ type: "keydown", key: "ArrowRight", preventDefault() {} });
  assert.deepEqual([...ctx.program], ["up", "right"]);
  assert.equal(ctx.programEl.querySelectorAll(".cmd").length, 2);
  assert.equal(ctx.programEl.querySelectorAll(".cmd .n")[1].textContent, "2");
  ctx.document.getElementById("undo").click();
  assert.deepEqual([...ctx.program], ["up"]);
  ctx.document.dispatchEvent({ type: "keydown", key: "Backspace", preventDefault() {} });
  assert.equal(ctx.program.length, 0);
  for (let i = 0; i < 40; i++) padBtn("down").dispatchEvent({ type: "pointerdown", preventDefault() {} });
  assert.equal(ctx.program.length, 30, "program má byť obmedzený na 30 príkazov");
  ctx.document.getElementById("clear").click();
  assert.equal(ctx.program.length, 0);
});

test("beh: správny program dovedie ježka do cieľa a zobrazí výhru", async () => {
  const ctx = load(3, 13);
  const path = solve(ctx);
  ctx.program.push(...path);
  await ctx.run();
  assert.equal(ctx.player, ctx.maze.goal);
  assert.ok(!ctx.winEl.classList.contains("hidden"), "výhra sa nezobrazila");
  assert.equal(ctx.document.getElementById("cmdCount").textContent, String(path.length));
  assert.equal(ctx.msgEl.textContent, "Hotovo!");
  assert.equal(ctx.running, false);
  assert.equal(ctx.programEl.querySelectorAll(".cmd").length, path.length);
});

test("beh: náraz do steny → ježko späť na štarte, program ostane, hláška s číslom príkazu", async () => {
  const ctx = load(2, 14);
  const path = solve(ctx);
  // prvý krok správny, druhý do steny
  const first = path[0];
  const second = ctx.maze.cellAt(ctx.maze.start.x + ctx.DIRS[first].dx, ctx.maze.start.y + ctx.DIRS[first].dy);
  const wallDir = Object.keys(ctx.DIRS).find(d => second.walls[d]);
  assert.ok(wallDir);
  ctx.program.push(first, wallDir, "up");
  await ctx.run();
  assert.deepEqual(pos(ctx.player), pos(ctx.maze.start));
  assert.equal(ctx.program.length, 3, "program sa nemá zmazať");
  assert.match(ctx.msgEl.textContent, /Príkaz 2 narazil/);
  assert.ok(ctx.programEl.querySelectorAll(".cmd")[1].classList.contains("bad"));
  assert.ok(ctx.winEl.classList.contains("hidden"));
  assert.equal(ctx.running, false);
});

test("beh: program, ktorý skončí mimo cieľa → hláška a návrat na štart", async () => {
  const ctx = load(3, 15);
  const path = solve(ctx);
  ctx.program.push(...path.slice(0, path.length - 1));
  await ctx.run();
  assert.deepEqual(pos(ctx.player), pos(ctx.maze.start));
  assert.match(ctx.msgEl.textContent, /smaragd nenašiel/);
  assert.ok(ctx.winEl.classList.contains("hidden"));
  assert.equal(ctx.program.length, path.length - 1);
  assert.equal(ctx.running, false);
});

test("beh: prázdny program nič nespustí; počas behu sa nedá pridávať", async () => {
  const ctx = load(1, 16);
  await ctx.run();
  assert.equal(ctx.running, false);
  assert.match(ctx.msgEl.textContent, /Naskladaj/);
  ctx.program.push(...solve(ctx));
  const p = ctx.run();
  assert.equal(ctx.running, true);
  ctx.document.dispatchEvent({ type: "keydown", key: "ArrowUp", preventDefault() {} });
  assert.equal(ctx.program.length, solve(ctx).length, "počas behu sa pridal príkaz");
  await p;
  assert.equal(ctx.running, false);
});

test("lokalizácia: nadpis, tlačidlá a hlášky v CZ a EN", async () => {
  const cs = loadGame(GAME, { lang: "cs", random: seeded(17) });
  assert.equal(cs.document.getElementById("run").textContent, "▶ Start");
  assert.match(cs.msgEl.textContent, /Naskládej šipky/);
  const en = loadGame(GAME, { lang: "en", random: seeded(17) });
  assert.match(en.document.getElementById("title").textContent, /Program the hedgehog/);
  assert.equal(en.document.title, "Program the hedgehog");
  assert.match(en.msgEl.textContent, /Stack up the arrows/);
  const wallDir = Object.keys(en.DIRS).find(d => en.maze.start.walls[d]);
  en.program.push(wallDir);
  await en.run();
  assert.match(en.msgEl.textContent, /Command 1 hit a wall/);
});
