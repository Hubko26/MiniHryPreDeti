import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadGame, seeded, ROOT } from "./harness.mjs";
import { generateAll, W, H, PER_LEVEL } from "../tools/gen-rozdiely.mjs";

const GAME = "5rozdielov";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readImg = name => fs.readFileSync(path.join(ROOT, GAME, "obrazky", name), "utf8").replace(/\r/g, "");

function load(level = 1, seed = 1) {
  const ctx = loadGame(GAME, { random: seeded(seed) });
  if (level !== 1) ctx.document.querySelectorAll("#levels button")[level - 1].click();
  return ctx;
}

test("dáta: 3 obtiažnosti po " + PER_LEVEL + " obrázkov, každý má 5 rozdielov v rámci obrázka", () => {
  const ctx = load();
  const all = ctx.OBRAZKY;
  assert.equal(all.length, 3 * PER_LEVEL);
  for (let lv = 1; lv <= 3; lv++) assert.equal(all.filter(s => s.level === lv).length, PER_LEVEL);
  assert.equal(new Set(all.map(s => s.id)).size, all.length);
  for (const s of all) {
    assert.equal(s.diffs.length, 5, `obrázok ${s.id}`);
    for (const d of s.diffs) {
      assert.ok(d.x >= 0 && d.x <= W && d.y >= 0 && d.y <= H && d.r >= 20, `obrázok ${s.id}: zlý rozdiel`);
    }
    // stred žiadneho rozdielu neleží v oblasti iného – klik je jednoznačný
    for (const a of s.diffs) for (const b of s.diffs) {
      if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= Math.max(a.r, b.r), `obrázok ${s.id}: rozdiely sa prekrývajú`);
    }
  }
});

test("obrázky: pre každý existuje predloha aj kópia a líšia sa", () => {
  const ctx = load();
  for (const s of ctx.OBRAZKY) {
    const a = readImg(`${s.id}-a.svg`), b = readImg(`${s.id}-b.svg`);
    assert.match(a, /^<svg [^>]*viewBox="0 0 400 300"/);
    assert.notEqual(a, b, `obrázok ${s.id}: kópia je rovnaká`);
  }
});

test("generátor: súbory v repozitári zodpovedajú výstupu tools/gen-rozdiely.mjs", () => {
  const { scenes, data } = generateAll();
  assert.equal(fs.readFileSync(path.join(ROOT, GAME, "obrazky.js"), "utf8").replace(/\r/g, ""), data,
    "obrazky.js je zastaraný – spusti node tools/gen-rozdiely.mjs");
  for (const s of scenes) {
    assert.equal(readImg(`${s.id}-a.svg`), s.a, `${s.id}-a.svg je zastaraný`);
    assert.equal(readImg(`${s.id}-b.svg`), s.b, `${s.id}-b.svg je zastaraný`);
  }
});

test("generátor: každý rozdiel je naozaj zmena (pridanie, odobratie, farba…)", () => {
  const { scenes } = generateAll();
  const types = new Set();
  for (const s of scenes) for (const d of s.diffs) types.add(d.type);
  for (const t of ["color", "remove", "add", "toggle", "flip"]) assert.ok(types.has(t), `chýba typ ${t}`);
  // ľahká obtiažnosť nemá jemné zmeny
  for (const s of scenes.filter(s => s.level === 1)) {
    for (const d of s.diffs) assert.ok(["color", "remove", "add"].includes(d.type), `L1 ${s.id}: ${d.type}`);
  }
});

test("hra načíta obrázok zvolenej obtiažnosti", () => {
  const ctx = load(2);
  assert.equal(ctx.scene.level, 2);
  assert.equal(ctx.document.getElementById("imgA").getAttribute("src"), `obrazky/${ctx.scene.id}-a.svg`);
  assert.equal(ctx.document.getElementById("imgB").getAttribute("src"), `obrazky/${ctx.scene.id}-b.svg`);
  assert.equal(ctx.localStorage.getItem("rozdiely5.level"), "2");
  assert.equal(ctx.document.getElementById("found").children.length, 5);
});

test("ťuknutie: trafený rozdiel sa označí na oboch obrázkoch, vedľa sa nič nenájde", () => {
  const ctx = load(1, 3);
  const d = ctx.scene.diffs[2];
  assert.equal(ctx.tap(d.x + 3, d.y - 3), 2);
  assert.ok(ctx.found[2]);
  for (const m of ctx.marks) assert.equal(m.querySelectorAll(".ok").length, 1);
  // znovu ten istý = nič nové, ani chyba
  assert.equal(ctx.tap(d.x, d.y), -1);
  for (const m of ctx.marks) assert.equal(m.querySelectorAll(".miss").length, 0);
  // bod ďaleko od všetkých rozdielov
  let far = null;
  for (let x = 5; x < 400 && !far; x += 10) for (let y = 5; y < 300 && !far; y += 10) {
    if (ctx.scene.diffs.every(q => Math.hypot(q.x - x, q.y - y) > q.r + 20)) far = [x, y];
  }
  assert.equal(ctx.tap(...far), -1);
  assert.equal(ctx.found.filter(Boolean).length, 1);
  for (const m of ctx.marks) assert.equal(m.querySelectorAll(".miss").length, 1);
});

test("ťuknutie cez pointerdown na pravom obrázku prepočíta súradnice", () => {
  const ctx = load(1, 4);
  const d = ctx.scene.diffs[0];
  // mock DOM: obdĺžnik 100×100 px → x * 100/400, y * 100/300
  ctx.marks[1].dispatchEvent({ type: "pointerdown", clientX: d.x / 4, clientY: d.y / 3, preventDefault() {} });
  assert.ok(ctx.found[0]);
});

test("všetkých 5 = výhra, potom ďalší obrázok", async () => {
  const ctx = load(3, 5);
  const first = ctx.scene;
  for (const d of ctx.scene.diffs) ctx.tap(d.x, d.y);
  assert.equal(ctx.finished, true);
  await sleep(800);
  assert.ok(!ctx.document.getElementById("win").classList.contains("hidden"));
  ctx.document.getElementById("winNext").click();
  assert.notEqual(ctx.scene, first);
  assert.equal(ctx.scene.level, 3);
  assert.equal(ctx.finished, false);
  assert.ok(ctx.found.every(f => !f));
  assert.ok(ctx.document.getElementById("win").classList.contains("hidden"));
});

test("obrázky sa neopakujú, kým sa neprejdú všetky z obtiažnosti", () => {
  const ctx = load(1, 6);
  const seen = new Set([ctx.scene.id]);
  for (let i = 1; i < PER_LEVEL; i++) {
    ctx.document.getElementById("next").click();
    seen.add(ctx.scene.id);
  }
  assert.equal(seen.size, PER_LEVEL);
  const last = ctx.scene;
  ctx.document.getElementById("next").click();
  assert.notEqual(ctx.scene, last);
});

test("nápoveda ukáže nenájdený rozdiel", () => {
  const ctx = load(1, 7);
  ctx.tap(ctx.scene.diffs[0].x, ctx.scene.diffs[0].y);
  const i = ctx.hint();
  assert.equal(i, 1);
  for (const m of ctx.marks) assert.equal(m.querySelectorAll(".tip").length, 1);
});

test("lokalizácia SK, CZ, EN", () => {
  const sk = loadGame(GAME, { lang: "sk" });
  assert.equal(sk.document.title, "Nájdi 5 rozdielov");
  const cs = loadGame(GAME, { lang: "cs" });
  assert.equal(cs.document.getElementById("next").textContent, "Další obrázek");
  const en = loadGame(GAME, { lang: "en" });
  assert.match(en.document.getElementById("title").textContent, /Spot 5 differences/);
  assert.equal(en.document.getElementById("winMsg").textContent, "You found all 5 differences!");
});
