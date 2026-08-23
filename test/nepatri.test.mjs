import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "nepatri";

function load(opts) {
  const ctx = loadGame(GAME, opts);
  ctx.setTimeout = () => 0; // bez automatického ďalšieho kola
  return ctx;
}

const catOf = (ctx, item) => ctx.CATEGORIES.filter(c => c.items.includes(item)).map(c => c.id);
const colorOf = (ctx, item) => ctx.COLOR_SETS.filter(c => c.items.includes(item)).map(c => c.name.sk);

test("L1–L2: 4 položky, 3 z jednej kategórie a odd z inej, why bez undefined", () => {
  for (const lv of [1, 2]) {
    for (let i = 0; i < 60; i++) {
      const ctx = load({ random: seeded(lv * 100 + i) });
      ctx.level = lv;
      const r = ctx.makeRound();
      assert.equal(r.items.length, 4, `L${lv} #${i}: počet položiek`);
      assert.equal(new Set(r.items).size, 4, `L${lv} #${i}: duplicitné položky`);
      assert.ok(r.items.includes(r.odd), `L${lv} #${i}: odd nie je medzi položkami`);
      const rest = r.items.filter(x => x !== r.odd);
      const common = rest.map(x => catOf(ctx, x)).reduce((a, b) => a.filter(c => b.includes(c)));
      assert.ok(common.length >= 1, `L${lv} #${i}: ostatné ${rest.join("")} nemajú spoločnú kategóriu`);
      // odd nesmie patriť do hlavnej kategórie (ostatné môžu byť aj vo viacerých, napr. hmyz ⊂ zvieratá)
      assert.ok(common.some(c => !catOf(ctx, r.odd).includes(c)), `L${lv} #${i}: odd ${r.odd} patrí do kategórie ostatných (${common})`);
      assert.doesNotMatch(r.why, /undefined/);
      assert.ok(r.why.length > 5);
    }
  }
});

test("L3: 3 položky rovnakej farby, odd inej farby", () => {
  for (let i = 0; i < 60; i++) {
    const ctx = load({ random: seeded(300 + i) });
    ctx.level = 3;
    const r = ctx.makeRound();
    assert.equal(r.items.length, 4);
    assert.ok(r.items.includes(r.odd));
    const rest = r.items.filter(x => x !== r.odd);
    const common = rest.map(x => colorOf(ctx, x)).reduce((a, b) => a.filter(c => b.includes(c)));
    assert.ok(common.length >= 1, `#${i}: ostatné nemajú spoločnú farbu`);
    assert.ok(common.every(c => !colorOf(ctx, r.odd).includes(c)), `#${i}: odd má farbu ostatných`);
    assert.doesNotMatch(r.why, /undefined/);
    assert.match(r.why, new RegExp(common[0]));
  }
});

test("klik: správna karta dá bod a zobrazí why, nesprávna nie", () => {
  const ctx = load({ random: seeded(5) });
  const doc = ctx.document;
  const cards = doc.querySelectorAll("#cards .card");
  assert.equal(cards.length, 4);
  const odd = ctx.round.odd;
  const wrong = cards.find(c => !c.textContent.includes(odd));
  const right = cards.find(c => c.textContent.includes(odd));
  wrong.dispatchEvent({ type: "pointerdown", preventDefault() {} });
  assert.equal(doc.getElementById("score").textContent, "0");
  assert.equal(ctx.answered, false);
  assert.ok(wrong.classList.contains("wrong"));
  right.dispatchEvent({ type: "pointerdown", preventDefault() {} });
  assert.equal(doc.getElementById("score").textContent, "1");
  assert.equal(ctx.answered, true);
  assert.ok(right.classList.contains("right"));
  assert.ok(doc.getElementById("hint").textContent.includes(ctx.round.why));
  assert.equal(doc.getElementById("next").hidden, false);
  // ďalší klik už nič nemení
  right.dispatchEvent({ type: "pointerdown", preventDefault() {} });
  assert.equal(doc.getElementById("score").textContent, "1");
});

test("lokalizácia: nadpis, otázka a why v CZ a EN", () => {
  const cs = load({ lang: "cs", random: seeded(1) });
  assert.match(cs.document.getElementById("title").textContent, /Co nepatří/);
  assert.match(cs.document.getElementById("question").textContent, /Který obrázek/);
  cs.level = 2;
  assert.match(cs.makeRound().why, /Tohle je .*, ostatní jsou/);
  cs.level = 3;
  assert.match(cs.makeRound().why, /Všechno je .* barva/);

  const en = load({ lang: "en", random: seeded(1) });
  assert.match(en.document.getElementById("title").textContent, /What doesn't belong/);
  assert.match(en.document.getElementById("question").textContent, /Which picture/);
  en.level = 1;
  assert.match(en.makeRound().why, /This is .*, the others are/);
  en.level = 3;
  assert.match(en.makeRound().why, /Everything is .*, only this one isn't/);
});
