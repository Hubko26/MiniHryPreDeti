import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "kruhove-bludisko";
const sleep = ms => new Promise(r => setTimeout(r, ms));

function load(level, seed = 1) {
  const ctx = loadGame(GAME, { random: seeded(seed) });
  ctx.level = level; ctx.newGame();
  return ctx;
}

// Najkratšia postupnosť šípok zo štartu do cieľa (BFS nad stavmi = bunkami, kde
// veverička zastane). Používa skutočné priradenie šípok a skĺznutie z hry.
function solveKeys(ctx) {
  const prev = new Map([[ctx.maze.start, null]]);
  const q = [ctx.maze.start];
  while (q.length) {
    const c = q.shift();
    if (c === ctx.maze.goal) break;
    const { map } = ctx.assignKeys(c);
    for (const [k, nb] of Object.entries(map)) {
      const path = ctx.slide(c, nb);
      const end = path[path.length - 1];
      if (!prev.has(end)) { prev.set(end, [c, k]); q.push(end); }
    }
  }
  const keys = [];
  for (let c = ctx.maze.goal; prev.get(c); c = prev.get(c)[0]) keys.unshift(prev.get(c)[1]);
  return keys;
}

test("levely 1–5: každá bunka je prepojená, stred má jediný vchod, štart je na vonkajšom kruhu", () => {
  for (let lv = 1; lv <= 5; lv++) {
    for (let seed = 1; seed <= 5; seed++) {
      const ctx = load(lv, lv * 10 + seed);
      const m = ctx.maze;
      assert.equal(m.R, ctx.LEVELS[lv].rings);
      const dist = ctx.CircMaze.distances(m.center);
      for (const c of m.cells) assert.ok(dist.has(c), `L${lv}: bunka ${c.r}/${c.i} je odrezaná`);
      assert.equal(m.center.links.size, 1);
      assert.equal(m.start.r, m.R);
      assert.equal(ctx.player, m.start);
      // prepojenia sú symetrické a len medzi susedmi
      for (const c of m.cells) for (const nb of c.links) {
        assert.ok(nb.links.has(c));
        assert.ok(nb === m.center || ctx.CircMaze.neighbors(c).includes(nb));
      }
    }
  }
});

test("bunka má najviac 4 východy a najviac jeden smerom von", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const ctx = load(5, seed);
    for (const c of ctx.maze.cells) {
      assert.ok(c.links.size <= 4, `bunka ${c.r}/${c.i} má ${c.links.size} východov`);
      assert.ok(c.outward.filter(o => c.links.has(o)).length <= 1);
    }
  }
});

test("počty buniek: kruh nikdy neubudne, rastie len zdvojnásobením", () => {
  const counts = (load(5, 1)).maze.counts;
  assert.equal(counts[0], 1);
  for (let r = 2; r < counts.length; r++) assert.ok([counts[r - 1], counts[r - 1] * 2].includes(counts[r]));
});

test("assignKeys: každý východ má vlastnú šípku", () => {
  for (let seed = 1; seed <= 10; seed++) {
    const ctx = load(4, seed);
    for (const c of ctx.maze.cells) {
      const { map, hint } = ctx.assignKeys(c);
      assert.equal(hint.size, c.links.size);
      assert.equal(new Set(hint.values()).size, c.links.size, "dva východy na jednej šípke");
      for (const [exit, key] of hint) assert.equal(map[key], exit);
      for (const nb of Object.values(map)) assert.ok(c.links.has(nb));
    }
  }
});

test("assignKeys: na vrchu kruhu doprava = v smere hodín, dole = dnu", () => {
  const ctx = load(3, 3);
  const top = ctx.maze.rings[2][0]; // prvá bunka druhého kruhu je tesne vpravo od vrchu
  const saved = new Set(top.links);
  top.links.clear();
  top.links.add(top.cw); top.links.add(top.ccw); top.links.add(top.inward);
  const { hint } = ctx.assignKeys(top);
  assert.equal(hint.get(top.cw), "right");
  assert.equal(hint.get(top.ccw), "left");
  assert.equal(hint.get(top.inward), "down");
  top.links.clear(); saved.forEach(x => top.links.add(x));
});

test("move(): šípka pošle veveričku až na križovatku / slepú uličku / cieľ", () => {
  for (let seed = 1; seed <= 10; seed++) {
    const ctx = load(3, seed);
    const from = ctx.player;
    const [key, nb] = Object.entries(ctx.keyMap)[0];
    const path = ctx.slide(from, nb);
    ctx.move(key);
    assert.equal(ctx.player, path[path.length - 1]);
    assert.equal(ctx.moves, 1);
    // všetky medzibunky sú len chodba (2 východy)
    for (const c of path.slice(0, -1)) assert.equal(c.links.size, 2);
    const end = ctx.player;
    assert.ok(end === ctx.maze.goal || end.links.size !== 2, "zastala uprostred chodby");
    // susedné bunky na ceste sú naozaj prepojené
    let a = from;
    for (const c of path) { assert.ok(a.links.has(c)); a = c; }
  }
});

test("move(): šípka bez východu nepohne a nepočíta ťah", () => {
  const ctx = load(2, 4);
  const free = ["up", "down", "left", "right"].find(k => !ctx.keyMap[k]);
  assert.ok(free, "štart má všetky štyri šípky obsadené");
  const p = ctx.player;
  ctx.move(free);
  assert.equal(ctx.player, p);
  assert.equal(ctx.moves, 0);
  const btn = ctx.document.querySelector(`.dpad button[data-dir="${free}"]`);
  assert.ok(btn.classList.contains("off"));
});

test("dosiahnutie žaluďa: finished, počet ťahov, #win; potom sa nedá hýbať", async () => {
  for (const lv of [1, 3, 5]) {
    const ctx = load(lv, lv + 40);
    const keys = solveKeys(ctx);
    assert.ok(keys.length > 0, `L${lv}: cieľ sa šípkami nedá dosiahnuť`);
    const winEl = ctx.document.getElementById("win");
    for (const k of keys) ctx.move(k);
    assert.equal(ctx.player, ctx.maze.goal);
    assert.equal(ctx.finished, true);
    assert.equal(ctx.moves, keys.length);
    assert.equal(ctx.document.getElementById("moves").textContent, String(keys.length));
    // šípkami sa ide oveľa rýchlejšie než po jednom políčku
    const cellSteps = ctx.CircMaze.distances(ctx.maze.goal).get(ctx.maze.start);
    assert.ok(keys.length < cellSteps || cellSteps <= 2, `L${lv}: ${keys.length} ťahov vs ${cellSteps} políčok`);
    for (let i = 0; i < 100 && ctx.animating; i++) await sleep(50);
    assert.ok(!winEl.classList.contains("hidden"), "#win sa nezobrazil");
    ctx.move("up"); ctx.move("down");
    assert.equal(ctx.moves, keys.length);
  }
});

// Pointer udalosť na SVG v súradniciach viewBoxu (mock DOM: SVG má 100×100 px).
function pointer(ctx, type, x, y) {
  const svg = ctx.document.getElementById("maze");
  const k = 100 / ctx.W;
  svg.dispatchEvent({ type, clientX: x * k, clientY: y * k, pointerId: 1, bubbles: false, preventDefault() {} });
}

// Bunková cesta zo štartu do cieľa (BFS po otvorených chodbách).
function cellPath(ctx) {
  const prev = new Map([[ctx.maze.start, null]]);
  const q = [ctx.maze.start];
  while (q.length) {
    const c = q.shift();
    for (const nb of c.links) if (!prev.has(nb)) { prev.set(nb, c); q.push(nb); }
  }
  const out = [];
  for (let c = ctx.maze.goal; c !== ctx.maze.start; c = prev.get(c)) out.unshift(c);
  return out;
}

test("ťahanie prstom: veverička ide za prstom po chodbách až k žaluďu, jedno potiahnutie = jeden ťah", async () => {
  for (const lv of [1, 3, 5]) {
    const ctx = load(lv, lv + 70);
    pointer(ctx, "pointerdown", ...ctx.center(ctx.player));
    assert.equal(ctx.dragging, true);
    for (const c of cellPath(ctx)) pointer(ctx, "pointermove", ...ctx.center(c));
    pointer(ctx, "pointerup", 0, 0);
    assert.equal(ctx.player, ctx.maze.goal, `L${lv}: nedošla do cieľa`);
    assert.equal(ctx.finished, true);
    assert.equal(ctx.moves, 1);
    for (let i = 0; i < 100 && ctx.animating; i++) await sleep(50);
    assert.ok(!ctx.document.getElementById("win").classList.contains("hidden"));
  }
});

test("ťahanie prstom: dotyk ďaleko od veveričky nič nerobí, pustenie ukončí ťahanie", () => {
  const ctx = load(4, 9);
  // dotyk v strede bludiska (ďaleko od štartu na okraji)
  pointer(ctx, "pointerdown", ctx.W / 2, ctx.W / 2);
  assert.equal(ctx.dragging, false);
  pointer(ctx, "pointermove", ctx.W / 2, ctx.W / 2);
  assert.equal(ctx.player, ctx.maze.start);
  assert.equal(ctx.moves, 0);
  pointer(ctx, "pointerdown", ...ctx.center(ctx.player));
  pointer(ctx, "pointerup", 0, 0);
  assert.equal(ctx.dragging, false);
  pointer(ctx, "pointermove", ctx.W / 2, ctx.W / 2);
  assert.equal(ctx.player, ctx.maze.start);
});

test("ťahanie prstom: stepsToward ide len cez prepojené bunky", () => {
  const ctx = load(5, 12);
  const rnd = seeded(8);
  for (let i = 0; i < 200; i++) {
    const path = ctx.stepsToward(rnd() * ctx.W, rnd() * ctx.W);
    let a = ctx.player;
    for (const c of path) { assert.ok(a.links.has(c), "prešla cez stenu"); a = c; }
    if (path.length && path[path.length - 1] !== ctx.maze.goal) ctx.player = path[path.length - 1];
  }
});

test("ovládanie: klávesy a dpad volajú move()", () => {
  const ctx = load(2, 6);
  const key = Object.keys(ctx.keyMap)[0];
  const name = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" }[key];
  ctx.document.dispatchEvent({ type: "keydown", key: name, preventDefault() {} });
  assert.equal(ctx.moves, 1);
  const key2 = Object.keys(ctx.keyMap)[0];
  ctx.document.querySelector(`.dpad button[data-dir="${key2}"]`).dispatchEvent({ type: "pointerdown", preventDefault() {} });
  assert.equal(ctx.moves, 2);
  // podržaný kláves (autorepeat) sa ignoruje
  ctx.document.dispatchEvent({ type: "keydown", key: "ArrowUp", repeat: true, preventDefault() {} });
  assert.equal(ctx.moves, 2);
});

test("prepnutie levelu uloží level a nové bludisko resetne stav", () => {
  const ctx = loadGame(GAME, { random: seeded(2) });
  assert.equal(ctx.level, 1);
  const btns = ctx.document.querySelectorAll("#levels button");
  btns[4].click();
  assert.equal(ctx.level, 5);
  assert.equal(ctx.localStorage.getItem("circmaze.level"), "5");
  assert.equal(ctx.maze.R, ctx.LEVELS[5].rings);
  ctx.move(Object.keys(ctx.keyMap)[0]);
  const old = ctx.maze;
  ctx.document.getElementById("newMaze").click();
  assert.notEqual(ctx.maze, old);
  assert.equal(ctx.player, ctx.maze.start);
  assert.equal(ctx.moves, 0);
  assert.equal(ctx.finished, false);
});

test("lokalizácia SK, CZ, EN", () => {
  const sk = loadGame(GAME, { lang: "sk" });
  assert.match(sk.document.getElementById("title").textContent, /Veverička hľadá žaluď/);
  assert.equal(sk.document.title, "Kruhové bludisko");
  const cs = loadGame(GAME, { lang: "cs" });
  assert.equal(cs.document.title, "Kruhové bludiště");
  assert.equal(cs.document.getElementById("movesLabel").textContent, "Tahy:");
  const en = loadGame(GAME, { lang: "en" });
  assert.equal(en.document.title, "Round maze");
  assert.equal(en.document.getElementById("winMsg").textContent, "The squirrel found the acorn!");
  assert.equal(en.document.querySelector('.dpad button[data-dir="left"]').getAttribute("aria-label"), "Left");
});
