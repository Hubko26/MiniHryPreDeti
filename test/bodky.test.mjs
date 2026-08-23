import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "bodky";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dots = ctx => ctx.document.querySelectorAll("#dots .dot");
const tapDot = (ctx, i) => dots(ctx)[i].dispatchEvent({ type: "pointerdown", preventDefault() {} });

test("resample(pts, N) vráti presne N bodov pre N väčšie aj menšie než obrys", () => {
  const ctx = loadGame(GAME, { random: seeded(1) });
  for (const sh of ctx.SHAPES) {
    const len = sh.pts.length;
    for (const N of [3, 5, len - 1, len, len + 1, 12, 20, 40].filter(n => n >= 3)) {
      const out = ctx.resample(sh.pts, N);
      assert.equal(out.length, N, `${sh.name.sk}: resample(${len} bodov, ${N})`);
      for (const p of out) assert.ok(p.length === 2 && p.every(v => Number.isFinite(v)), "bod mimo súradníc");
    }
    // pri N >= počet bodov ostávajú pôvodné rohy zachované
    const more = ctx.resample(sh.pts, len + 3);
    for (const p of sh.pts) assert.ok(more.some(q => q[0] === p[0] && q[1] === p[1]), `${sh.name.sk}: roh sa stratil`);
    // prvý bod pri N < počet je začiatok obrysu
    assert.deepEqual(ctx.resample(sh.pts, 3)[0], sh.pts[0]);
  }
});

test("počet bodiek podľa COUNT[level], tvary sa nestriedajú dvakrát po sebe", () => {
  for (let lv = 1; lv <= 3; lv++) {
    const [lo, hi] = loadGame(GAME, { random: seeded(0) }).COUNT[lv];
    for (let i = 0; i < 10; i++) {
      const ctx = loadGame(GAME, { random: seeded(lv * 100 + i) });
      ctx.level = lv; ctx.newGame();
      assert.ok(ctx.points.length >= lo && ctx.points.length <= hi, `L${lv}: ${ctx.points.length} bodiek mimo ${lo}–${hi}`);
      assert.equal(dots(ctx).length, ctx.points.length);
      assert.ok(dots(ctx)[0].classList.contains("next"));
      assert.equal(ctx.next, 0);
      assert.ok(ctx.winEl.classList.contains("hidden"));
      const prev = ctx.lastShape;
      ctx.newGame();
      assert.notEqual(ctx.lastShape, prev);
    }
  }
});

test("ťukanie v poradí kreslí čiary a na konci je výhra s názvom tvaru", async () => {
  const ctx = loadGame(GAME, { random: seeded(4) });
  ctx.level = 2; ctx.newGame();
  const N = ctx.points.length;
  for (let i = 0; i < N; i++) {
    tapDot(ctx, i);
    assert.equal(ctx.next, i + 1);
    const d = ctx.linesEl.getAttribute("d");
    assert.ok(d.startsWith("M "), "cesta začína M");
    assert.equal(d.split(" L ").length, i + 1, `po ${i + 1} bodkách ${i + 1} segmentov`);
    assert.ok(dots(ctx)[i].classList.contains("done"));
    if (i + 1 < N) {
      assert.ok(dots(ctx)[i + 1].classList.contains("next"));
      assert.equal(ctx.statusEl.textContent, `Super! Teraz číslo ${i + 2}.`);
    }
  }
  assert.ok(ctx.linesEl.getAttribute("d").endsWith(" Z"), "obrys sa na konci uzavrie");
  assert.equal(ctx.statusEl.textContent, "Hotovo!");
  assert.equal(ctx.document.getElementById("winIco").textContent, ctx.shape.ico);
  assert.equal(ctx.document.getElementById("winTxt").textContent, `Je to ${ctx.shape.name.sk}!`);
  await sleep(550);
  assert.ok(!ctx.winEl.classList.contains("hidden"));
  // po dokončení ďalší ťuk nič nemení
  tapDot(ctx, 0);
  assert.equal(ctx.next, N);
});

test("zlé číslo nezvýši next, označí bodku a poradí správne číslo", () => {
  const ctx = loadGame(GAME, { random: seeded(9) });
  ctx.level = 1; ctx.newGame();
  tapDot(ctx, 2);
  assert.equal(ctx.next, 0);
  assert.ok(dots(ctx)[2].classList.contains("wrong"));
  assert.equal(ctx.statusEl.textContent, "Nie, hľadaj číslo 1.");
  assert.equal(ctx.linesEl.getAttribute("d"), "");
  tapDot(ctx, 0);
  tapDot(ctx, 0);
  assert.equal(ctx.next, 1, "opakovaný ťuk na hotovú bodku sa nepočíta");
  assert.equal(ctx.statusEl.textContent, "Nie, hľadaj číslo 2.");
});

test("lokalizácia: EN člen a/an, CZ hlášky", () => {
  const en = loadGame(GAME, { lang: "en", random: seeded(1) });
  assert.equal(en.TXT.itIs.en("arrow"), "It's an arrow!");
  assert.equal(en.TXT.itIs.en("house"), "It's a house!");
  assert.equal(en.statusEl.textContent, "Tap dot number 1.");
  const cs = loadGame(GAME, { lang: "cs", random: seeded(1) });
  assert.equal(cs.statusEl.textContent, "Klepni na tečku číslo 1.");
  assert.match(cs.document.getElementById("title").textContent, /Spoj tečky/);
});
