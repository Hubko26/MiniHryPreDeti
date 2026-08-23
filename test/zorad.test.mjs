import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "zorad";

function load(opts) {
  const ctx = loadGame(GAME, opts);
  ctx.setTimeout = () => 0;
  const orig = ctx.Quiz.order;
  ctx.Quiz.order = (items, order, why) => { ctx.__order = { items, order, why }; return orig(items, order, why); };
  ctx.Quiz.next(); // prvé kolo prebehlo pred odchytením – vygeneruj nové
  return ctx;
}
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();
const tap = el => el.dispatchEvent({ type: "pointerdown", preventDefault() {} });
const symbolOf = el => { const l = el.querySelector(".labeled"); return (l ? l.children[0].textContent : el.textContent).trim(); };
const poolOpts = ctx => ctx.document.querySelectorAll(".pool .opt");
const slots = ctx => ctx.document.querySelectorAll(".slots .slot");

test("každý level: COUNT[level] položiek, poradie zachované z SEQS, sloty a pool", () => {
  for (let lv = 1; lv <= 3; lv++) {
    for (let i = 0; i < 30; i++) {
      const ctx = load({ random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const { items, order } = ctx.__order;
      assert.equal(items.length, ctx.COUNT[lv], `L${lv} #${i}: počet položiek`);
      assert.deepEqual(order, items);
      assert.equal(new Set(items).size, items.length, `L${lv} #${i}: duplicity`);
      const seq = ctx.SEQS.find(s => items.every(x => s.items.includes(x)));
      assert.ok(seq, `L${lv} #${i}: položky nie sú z jednej sekvencie`);
      const idx = items.map(x => seq.items.indexOf(x));
      assert.ok(idx.every((x, k) => k === 0 || x > idx[k - 1]), `L${lv} #${i}: poradie nezodpovedá SEQS`);
      assert.equal(slots(ctx).length, items.length);
      assert.equal(poolOpts(ctx).length, items.length);
      assert.deepEqual(new Set(poolOpts(ctx).map(symbolOf)), new Set(items));
      assert.match(ctx.document.getElementById("prompt").textContent, new RegExp("Zoraď " + seq.q.sk));
    }
  }
});

test("ťukanie v správnom poradí plní sloty a nakoniec dá bod", () => {
  const ctx = load({ random: seeded(7) });
  setLevel(ctx, 3);
  const { order } = ctx.__order;
  const doc = ctx.document;
  order.forEach((sym, k) => {
    assert.equal(ctx.Quiz.answered, false);
    const el = poolOpts(ctx).find(o => symbolOf(o) === sym);
    tap(el);
    assert.ok(el.classList.contains("dim"), `položka ${k} sa nezasivila`);
    const s = slots(ctx)[k];
    assert.ok(s.classList.contains("filled"), `slot ${k} nie je naplnený`);
    assert.equal(symbolOf(s), sym);
  });
  assert.equal(ctx.Quiz.answered, true);
  assert.equal(doc.getElementById("score").textContent, "1");
  assert.equal(doc.getElementById("hint").textContent, ctx.T("correct"));
});

test("nesprávne poradie neplní slot; po chybe je bez bodu", () => {
  const ctx = load({ random: seeded(8) });
  setLevel(ctx, 2);
  const { order } = ctx.__order;
  const wrong = poolOpts(ctx).find(o => symbolOf(o) === order[order.length - 1]);
  tap(wrong);
  assert.ok(wrong.classList.contains("wrong"));
  assert.ok(!wrong.classList.contains("dim"));
  assert.equal(slots(ctx).filter(s => s.classList.contains("filled")).length, 0);
  assert.equal(ctx.document.getElementById("hint").textContent, ctx.T("tryAgain"));
  for (const sym of order) tap(poolOpts(ctx).find(o => symbolOf(o) === sym));
  assert.equal(ctx.Quiz.answered, true);
  assert.equal(ctx.document.getElementById("score").textContent, "0");
});

test("lokalizácia zadania v CZ a EN", () => {
  const cs = load({ lang: "cs", random: seeded(1) });
  assert.match(cs.document.getElementById("prompt").textContent, /^Seřaď /);
  const en = load({ lang: "en", random: seeded(1) });
  assert.match(en.document.getElementById("prompt").textContent, /^Put them in order /);
  assert.match(en.document.querySelector("h1").textContent, /Put in Order/);
});
