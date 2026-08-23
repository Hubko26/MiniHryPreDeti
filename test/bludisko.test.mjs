import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "bludisko";
const sleep = ms => new Promise(r => setTimeout(r, ms));

function load(level, seed = 1) {
  const ctx = loadGame(GAME, { random: seeded(seed) });
  ctx.level = level; ctx.newGame();
  return ctx;
}

test("levely 1–5 generujú mriežku správnej veľkosti a cieľ je dosiahnuteľný", () => {
  for (let lv = 1; lv <= 5; lv++) {
    const ctx = load(lv, lv);
    const cfg = ctx.LEVELS[lv];
    assert.equal(ctx.maze.size, cfg.size, `L${lv}: veľkosť`);
    assert.equal(ctx.maze.grid.length, cfg.size);
    assert.ok(ctx.maze.grid.every(r => r.length === cfg.size));
    assert.equal(ctx.player, ctx.maze.start);
    assert.equal(ctx.steps, 0);
    assert.equal(ctx.finished, false);
    assert.ok(ctx.MazeGen.solve(ctx.maze, ctx.maze.start, ctx.maze.goal).length > 0, `L${lv}: cieľ nedosiahnuteľný`);
    assert.ok(ctx.document.getElementById("sonic"), "ježko nie je v SVG");
  }
});

test("prepnutie levelu tlačidlom uloží level a vygeneruje nové bludisko", () => {
  const ctx = loadGame(GAME, { random: seeded(2) });
  assert.equal(ctx.level, 1);
  const btns = ctx.document.querySelectorAll("#levels button");
  btns[3].click();
  assert.equal(ctx.level, 4);
  assert.equal(ctx.localStorage.getItem("maze.level"), "4");
  assert.equal(ctx.maze.size, ctx.LEVELS[4].size);
  assert.ok(btns[3].classList.contains("active") && !btns[0].classList.contains("active"));
});

test("move(): náraz do steny nepohne hráčom ani nepočíta krok", () => {
  const ctx = load(3, 3);
  const start = ctx.player;
  const wallDir = Object.keys(ctx.DIRS).find(d => start.walls[d]);
  assert.ok(wallDir, "štart nemá žiadnu stenu");
  ctx.move(wallDir);
  assert.equal(ctx.player, start);
  assert.equal(ctx.steps, 0);
  // voľný smer pohne hráča
  const openDir = Object.keys(ctx.DIRS).find(d => !start.walls[d]);
  ctx.move(openDir);
  assert.notEqual(ctx.player, start);
  assert.equal(ctx.player.x, start.x + ctx.DIRS[openDir].dx);
  assert.equal(ctx.player.y, start.y + ctx.DIRS[openDir].dy);
  assert.equal(ctx.steps, 1);
});

test("move(): hráč nikdy neprejde cez stenu ani von z mriežky (náhodná prechádzka)", () => {
  const ctx = load(2, 4);
  const rnd = seeded(99);
  const dirs = Object.keys(ctx.DIRS);
  for (let i = 0; i < 300 && !ctx.finished; i++) {
    const before = ctx.player;
    const dir = dirs[Math.floor(rnd() * 4)];
    ctx.move(dir);
    if (before.walls[dir]) assert.equal(ctx.player, before, "prešiel cez stenu");
    else assert.equal(ctx.player, ctx.maze.cellAt(before.x + ctx.DIRS[dir].dx, before.y + ctx.DIRS[dir].dy));
    assert.ok(ctx.player.x >= 0 && ctx.player.y >= 0 && ctx.player.x < ctx.maze.size && ctx.player.y < ctx.maze.size);
  }
});

test("dosiahnutie cieľa: finished, počet krokov a zobrazenie #win", async () => {
  const ctx = load(2, 5);
  const path = ctx.MazeGen.solve(ctx.maze, ctx.maze.start, ctx.maze.goal);
  const winEl = ctx.document.getElementById("win");
  assert.ok(winEl.classList.contains("hidden"));
  for (const d of path) ctx.move(d);
  assert.equal(ctx.player, ctx.maze.goal);
  assert.equal(ctx.finished, true);
  assert.equal(ctx.steps, path.length);
  assert.equal(ctx.document.getElementById("steps").textContent, String(path.length));
  await sleep(300);
  assert.ok(!winEl.classList.contains("hidden"), "#win sa nezobrazil");
  // po výhre sa už nedá hýbať
  const p = ctx.player;
  const openDir = Object.keys(ctx.DIRS).find(d => !p.walls[d]);
  ctx.move(openDir);
  assert.equal(ctx.player, p);
  assert.equal(ctx.steps, path.length);
});

test("ovládanie: klávesy a dpad volajú move()", () => {
  const ctx = load(1, 6);
  const start = ctx.player;
  const openDir = Object.keys(ctx.DIRS).find(d => !start.walls[d]);
  const key = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" }[openDir];
  ctx.document.dispatchEvent({ type: "keydown", key, preventDefault() {} });
  assert.equal(ctx.steps, 1);
  // späť dpadom
  const opp = ctx.DIRS[openDir].opp;
  const btn = ctx.document.querySelector(`.dpad button[data-dir="${opp}"]`);
  btn.dispatchEvent({ type: "pointerdown", preventDefault() {} });
  assert.equal(ctx.player, start);
  assert.equal(ctx.steps, 2);
  // neznámy kláves nič nerobí
  ctx.document.dispatchEvent({ type: "keydown", key: "a", preventDefault() {} });
  assert.equal(ctx.steps, 2);
});

test("newGame() resetne hráča, kroky, finished aj #win", async () => {
  const ctx = load(1, 7);
  const path = ctx.MazeGen.solve(ctx.maze, ctx.maze.start, ctx.maze.goal);
  for (const d of path) ctx.move(d);
  await sleep(300);
  assert.ok(ctx.finished);
  const oldMaze = ctx.maze;
  ctx.document.getElementById("winNext").click();
  assert.notEqual(ctx.maze, oldMaze);
  assert.equal(ctx.player, ctx.maze.start);
  assert.equal(ctx.steps, 0);
  assert.equal(ctx.finished, false);
  assert.ok(ctx.document.getElementById("win").classList.contains("hidden"));
  // aj tlačidlo "Nové bludisko"
  const m2 = ctx.maze;
  ctx.document.getElementById("newMaze").click();
  assert.notEqual(ctx.maze, m2);
});

test("lokalizácia: nadpis a texty v SK, CZ a EN", () => {
  const sk = loadGame(GAME, { lang: "sk" });
  assert.match(sk.document.getElementById("title").textContent, /Ježko hľadá zelený smaragd/);
  assert.equal(sk.document.title, "Bludisko");
  const cs = loadGame(GAME, { lang: "cs" });
  assert.match(cs.document.getElementById("title").textContent, /Ježek hledá zelený smaragd/);
  assert.equal(cs.document.getElementById("newMaze").textContent, "Nové bludiště");
  assert.equal(cs.document.title, "Bludiště");
  const en = loadGame(GAME, { lang: "en" });
  assert.match(en.document.getElementById("title").textContent, /The hedgehog hunts the emerald/);
  assert.equal(en.document.getElementById("winMsg").textContent, "The hedgehog found the emerald!");
  assert.equal(en.document.getElementById("stepsLabel").textContent, "Steps:");
  assert.equal(en.document.querySelector('.dpad button[data-dir="up"]').getAttribute("aria-label"), "Up");
  assert.equal(en.document.title, "Maze");
});
