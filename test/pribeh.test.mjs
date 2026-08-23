import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "pribeh";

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

test("každý level: COUNT[level] položiek v poradí príbehu, why s prekladmi", () => {
  for (let lv = 1; lv <= 3; lv++) {
    for (let i = 0; i < 30; i++) {
      const ctx = load({ random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const { items, order, why } = ctx.__order;
      assert.equal(items.length, ctx.COUNT[lv], `L${lv} #${i}: počet položiek`);
      assert.deepEqual(order, items);
      const story = ctx.STORIES.find(s => s.why === why);
      assert.ok(story, `L${lv} #${i}: why nepatrí žiadnemu príbehu`);
      assert.ok(items.every(x => story.items.includes(x)));
      const idx = items.map(x => story.items.indexOf(x));
      assert.ok(idx.every((x, k) => k === 0 || x > idx[k - 1]), `L${lv} #${i}: poradie nezodpovedá príbehu`);
      assert.ok(why.sk && why.cs && why.en, `L${lv} #${i}: chýba preklad why`);
      assert.equal(slots(ctx).length, items.length);
      assert.equal(poolOpts(ctx).length, items.length);
    }
  }
});

test("všetky príbehy majú why v sk/cs/en a en sa líši od sk", () => {
  const ctx = load({});
  for (const s of ctx.STORIES) {
    assert.ok(s.why.sk && s.why.cs && s.why.en, s.items.join(""));
    assert.notEqual(s.why.en, s.why.sk);
    assert.ok(s.items.length >= 2);
  }
});

test("správne poradie plní sloty, na konci bod a preložené why v hinte", () => {
  for (const lang of ["sk", "cs", "en"]) {
    const ctx = load({ lang, random: seeded(5) });
    setLevel(ctx, 3);
    const { order, why } = ctx.__order;
    order.forEach((sym, k) => {
      tap(poolOpts(ctx).find(o => symbolOf(o) === sym));
      assert.ok(slots(ctx)[k].classList.contains("filled"), `${lang}: slot ${k}`);
      assert.equal(symbolOf(slots(ctx)[k]), sym);
    });
    assert.equal(ctx.Quiz.answered, true);
    assert.equal(ctx.document.getElementById("score").textContent, "1");
    const hint = ctx.document.getElementById("hint").textContent;
    assert.ok(hint.includes(why[lang]), `${lang}: hint "${hint}" neobsahuje why`);
    assert.ok(hint.startsWith(ctx.T("correct")));
  }
});

test("nesprávne poradie neplní slot", () => {
  const ctx = load({ random: seeded(6) });
  setLevel(ctx, 2);
  const { order } = ctx.__order;
  const wrong = poolOpts(ctx).find(o => symbolOf(o) === order[1]);
  tap(wrong);
  assert.ok(wrong.classList.contains("wrong"));
  assert.ok(!wrong.classList.contains("dim"));
  assert.ok(!slots(ctx)[0].classList.contains("filled"));
  assert.equal(ctx.Quiz.answered, false);
  for (const sym of order) tap(poolOpts(ctx).find(o => symbolOf(o) === sym));
  assert.equal(ctx.Quiz.answered, true);
  assert.equal(ctx.document.getElementById("score").textContent, "0", "po chybe bez bodu");
});
