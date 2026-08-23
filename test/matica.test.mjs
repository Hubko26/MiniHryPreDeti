import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "matica";

function load(opts) {
  const ctx = loadGame(GAME, opts);
  ctx.setTimeout = () => 0;
  const orig = ctx.Quiz.options;
  ctx.Quiz.options = (list, o) => { ctx.__opts = list; return orig(list, o); };
  ctx.Quiz.next(); // prvé kolo prebehlo pred odchytením – vygeneruj nové
  return ctx;
}
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();

// Vykreslená mriežka 3×3 s doplnenou správnou odpoveďou na mieste otáznika.
function grid(ctx) {
  const cells = ctx.document.querySelectorAll(".matrix .mcell");
  assert.equal(cells.length, 9);
  const qs = cells.filter(c => c.classList.contains("q"));
  assert.equal(qs.length, 1, "práve jeden otáznik");
  assert.equal(qs[0].textContent, "?");
  const answer = ctx.__opts.find(o => o.correct).html;
  const g = cells.map(c => (c === qs[0] ? answer : c.textContent));
  return { rows: [0, 1, 2].map(r => g.slice(r * 3, r * 3 + 3)), q: cells.indexOf(qs[0]), answer };
}
const shapeOf = (ctx, s) => ctx.SHAPES.findIndex(row => row.includes(s));
const colorOf = (ctx, s) => ctx.SHAPES[shapeOf(ctx, s)].indexOf(s);

function checkOptions(ctx, lv, i) {
  const list = ctx.__opts;
  const right = list.filter(o => o.correct);
  assert.equal(right.length, 1, `L${lv} #${i}: práve jedna správna`);
  assert.ok(list.length >= 3 && list.length <= 4, `L${lv} #${i}: ${list.length} možností`);
  for (const o of list) if (!o.correct) assert.notEqual(o.html, right[0].html, `L${lv} #${i}: distraktor = správna`);
  assert.equal(new Set(list.map(o => o.html)).size, list.length, `L${lv} #${i}: duplicitné možnosti`);
  const why = right[0].why;
  assert.match(why.sk, new RegExp(ctx.SHAPE_NAMES[shapeOf(ctx, right[0].html)].sk));
  assert.match(why.en, new RegExp(ctx.COLOR_NAMES[colorOf(ctx, right[0].html)].en));
}

test("L1: každý riadok je jeden symbol, otáznik vpravo dole", () => {
  for (let i = 0; i < 30; i++) {
    const ctx = load({ random: seeded(100 + i) });
    setLevel(ctx, 1);
    const { rows, q } = grid(ctx);
    assert.equal(q, 8);
    for (const r of rows) assert.ok(r.every(s => s === r[0]), `#${i}: riadok ${r.join("")} nie je jednotný`);
    checkOptions(ctx, 1, i);
  }
});

test("L2: riadok = tvar, stĺpec = farba; správna odpoveď zodpovedá pravidlu", () => {
  for (let i = 0; i < 40; i++) {
    const ctx = load({ random: seeded(200 + i) });
    setLevel(ctx, 2);
    const { rows } = grid(ctx);
    for (let r = 0; r < 3; r++) {
      const sh = rows[r].map(s => shapeOf(ctx, s));
      assert.ok(sh.every(x => x === sh[0]), `#${i}: riadok ${r} má rôzne tvary: ${rows[r].join("")}`);
    }
    for (let c = 0; c < 3; c++) {
      const col = rows.map(r => colorOf(ctx, r[c]));
      assert.ok(col.every(x => x === col[0]), `#${i}: stĺpec ${c} má rôzne farby`);
    }
    assert.equal(new Set(rows.map(r => shapeOf(ctx, r[0]))).size, 3, `#${i}: tvary sa opakujú`);
    assert.equal(new Set(rows[0].map(s => colorOf(ctx, s))).size, 3, `#${i}: farby sa opakujú`);
    checkOptions(ctx, 2, i);
  }
});

test("L3: riadok = tvar, farba sa posúva (latinský štvorec)", () => {
  for (let i = 0; i < 40; i++) {
    const ctx = load({ random: seeded(300 + i) });
    setLevel(ctx, 3);
    const { rows } = grid(ctx);
    for (let r = 0; r < 3; r++) {
      const sh = rows[r].map(s => shapeOf(ctx, s));
      assert.ok(sh.every(x => x === sh[0]), `#${i}: riadok ${r} má rôzne tvary`);
      assert.equal(new Set(rows[r].map(s => colorOf(ctx, s))).size, 3, `#${i}: riadok ${r} nemá 3 farby`);
    }
    const colors = rows.map(r => r.map(s => colorOf(ctx, s)));
    for (let c = 0; c < 3; c++) {
      assert.equal(new Set(colors.map(r => r[c])).size, 3, `#${i}: stĺpec ${c} nemá 3 farby`);
      // posun: riadok r, stĺpec c má tú istú farbu ako riadok r+1, stĺpec c-1
      for (let r = 0; r < 2; r++) assert.equal(colors[r][c], colors[r + 1][(c + 2) % 3], `#${i}: farba sa neposúva`);
    }
    checkOptions(ctx, 3, i);
  }
});

test("lokalizácia why v CZ a EN", () => {
  const cs = load({ lang: "cs", random: seeded(1) });
  setLevel(cs, 2);
  assert.match(cs.__opts.find(o => o.correct).why.cs, /barva\.$/);
  const en = load({ lang: "en", random: seeded(1) });
  assert.match(en.document.getElementById("prompt").textContent, /question mark/);
  assert.match(en.__opts.find(o => o.correct).why.en, /colour\.$/);
});
