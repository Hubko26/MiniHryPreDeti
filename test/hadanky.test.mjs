import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "hadanky";

function load(opts) {
  const ctx = loadGame(GAME, opts);
  ctx.setTimeout = () => 0;
  const orig = ctx.Quiz.options;
  ctx.Quiz.options = (list, o) => { ctx.__opts = list; return orig(list, o); };
  ctx.Quiz.next(); // prvé kolo prebehlo pred odchytením – vygeneruj nové
  return ctx;
}
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();
const tap = el => el.dispatchEvent({ type: "pointerdown", preventDefault() {} });

test("počty hádaniek: 18 / 20 / 20", () => {
  const ctx = load({});
  assert.equal(ctx.RIDDLES[1].length, 18);
  assert.equal(ctx.RIDDLES[2].length, 20);
  assert.equal(ctx.RIDDLES[3].length, 20);
});

test("každá hádanka: q v sk/cs/en, a + 2 d, názvy v 3 jazykoch, názvy možností sa nezhodujú", () => {
  const ctxs = { sk: load({ lang: "sk" }), cs: load({ lang: "cs" }), en: load({ lang: "en" }) };
  for (const lv of [1, 2, 3]) {
    ctxs.sk.RIDDLES[lv].forEach((r, i) => {
      const id = `L${lv} #${i} (${r.a})`;
      for (const l of ["sk", "cs", "en"]) assert.ok(typeof r.q[l] === "string" && r.q[l].trim(), `${id}: chýba q.${l}`);
      assert.ok(r.a, `${id}: chýba a`);
      assert.equal(r.d.length, 2, `${id}: počet distraktorov`);
      assert.ok(!r.d.includes(r.a), `${id}: distraktor = odpoveď`);
      assert.notEqual(r.d[0], r.d[1], `${id}: rovnaké distraktory`);
      for (const l of ["sk", "cs", "en"]) {
        const names = [r.a, ...r.d].map(e => ctxs[l].nameOf(e));
        names.forEach((n, k) => assert.ok(n, `${id}: ${[r.a, ...r.d][k]} nemá názov v ${l}`));
        assert.equal(new Set(names.map(n => n.toLowerCase())).size, 3, `${id}: zhodné názvy v ${l}: ${names.join(", ")}`);
      }
    });
  }
});

test("kolo: 3 .opt s práve jednou správnou, hádanka z daného levelu", () => {
  for (let lv = 1; lv <= 3; lv++) {
    for (let i = 0; i < 20; i++) {
      const ctx = load({ random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const list = ctx.__opts;
      assert.equal(list.length, 3);
      assert.equal(list.filter(o => o.correct).length, 1, `L${lv} #${i}: práve jedna správna`);
      assert.equal(ctx.document.querySelectorAll("#options .opt").length, 3);
      const prompt = ctx.document.getElementById("prompt").textContent;
      const r = ctx.RIDDLES[lv].find(x => prompt.includes(x.q.sk));
      assert.ok(r, `L${lv} #${i}: hádanka nie je z levelu ${lv}`);
      assert.ok(list.find(o => o.correct).html.includes(r.a));
      assert.ok(prompt.includes(ctx.AGE[lv].sk));
    }
  }
});

test("správna odpoveď dá bod, nesprávna nie; lokalizácia zadania", () => {
  const ctx = load({ random: seeded(1) });
  const opts = ctx.document.querySelectorAll("#options .opt");
  const wrong = ctx.__opts.findIndex(o => !o.correct), right = ctx.__opts.findIndex(o => o.correct);
  tap(opts[wrong]);
  assert.equal(ctx.Quiz.answered, false);
  assert.equal(ctx.document.getElementById("score").textContent, "0");
  tap(opts[right]);
  assert.equal(ctx.Quiz.answered, true);
  assert.equal(ctx.document.getElementById("score").textContent, "0", "po chybe bez bodu");

  const en = load({ lang: "en", random: seeded(1) });
  const p = en.document.getElementById("prompt").textContent;
  assert.ok(en.RIDDLES[1].some(r => p.includes(r.q.en)), "EN zadanie");
  assert.match(p, /ages 3–4/);
  const cs = load({ lang: "cs", random: seeded(1) });
  assert.ok(cs.RIDDLES[1].some(r => cs.document.getElementById("prompt").textContent.includes(r.q.cs)), "CZ zadanie");
});
