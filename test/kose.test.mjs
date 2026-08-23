import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "kose";

function load(opts) {
  const ctx = loadGame(GAME, opts);
  ctx.setTimeout = () => 0;
  return ctx;
}
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();
const ev = () => ({ type: "pointerdown", preventDefault() {}, clientX: 0, clientY: 0, pointerId: 1 });
const items = ctx => ctx.document.querySelectorAll("#pool .opt");
const basket = (ctx, k) => ctx.document.querySelector(`.basket[data-k="${k}"]`);
// Sada, ktorej zodpovedajú všetky vykreslené položky (aj s ich košíkom).
function findSet(ctx) {
  const its = items(ctx);
  return ctx.SETS.find(s => its.every(x => s[x.dataset.k][2].includes(x.dataset.e)));
}

// Ťuknutie na položku (bez pohybu = výber) a potom na košík → drop(item, basket).
function dropTo(ctx, itemEl, basketEl) {
  itemEl.dispatchEvent(ev());
  assert.equal(ctx.selectedItem, itemEl, "položka sa nevybrala");
  basketEl.dispatchEvent(ev());
}

test("L1–L3: COUNT položiek, polovica z každej kategórie, košíky podľa SETS", () => {
  for (let lv = 1; lv <= 3; lv++) {
    for (let i = 0; i < 30; i++) {
      const ctx = load({ random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const n = ctx.COUNT[lv];
      const its = items(ctx);
      assert.equal(its.length, n, `L${lv} #${i}: počet položiek`);
      const a = its.filter(x => x.dataset.k === "a"), b = its.filter(x => x.dataset.k === "b");
      assert.equal(a.length, n / 2, `L${lv} #${i}: polovica v A`);
      assert.equal(b.length, n / 2, `L${lv} #${i}: polovica v B`);
      assert.equal(new Set(its.map(x => x.dataset.e)).size, n, `L${lv} #${i}: duplicity`);
      // všetky položky z jednej sady a správne označené
      const set = findSet(ctx);
      assert.ok(set, `L${lv} #${i}: položky nesedia so žiadnou sadou`);
      assert.ok(basket(ctx, "a").textContent.includes(set.a[0].sk));
      assert.ok(basket(ctx, "b").textContent.includes(set.b[0].sk));
    }
  }
});

test("drop do správneho košíka presunie položku, do zlého nie; po všetkých je answered", () => {
  const ctx = load({ random: seeded(3) });
  setLevel(ctx, 2);
  const doc = ctx.document;
  const first = items(ctx)[0];
  const wrongK = first.dataset.k === "a" ? "b" : "a";
  dropTo(ctx, first, basket(ctx, wrongK));
  assert.equal(items(ctx).length, 6, "zlý košík nesmie položku zobrať");
  assert.ok(first.classList.contains("wrong"));
  assert.equal(basket(ctx, wrongK).querySelector(".content").children.length, 0);
  assert.equal(doc.getElementById("hint").textContent, ctx.WRONG_BASKET.sk);
  assert.equal(ctx.Quiz.answered, false);

  dropTo(ctx, first, basket(ctx, first.dataset.k));
  assert.equal(items(ctx).length, 5);
  assert.equal(ctx.selectedItem, null);
  const content = basket(ctx, first.dataset.k).querySelector(".content");
  assert.equal(content.children.length, 1);
  assert.equal(content.textContent, first.dataset.e);

  for (const it of items(ctx)) {
    assert.equal(ctx.Quiz.answered, false);
    dropTo(ctx, it, basket(ctx, it.dataset.k));
  }
  assert.equal(items(ctx).length, 0);
  assert.equal(ctx.Quiz.answered, true);
  assert.equal(doc.getElementById("score").textContent, "0", "po chybe bez bodu");
});

test("bez chyby dáva bod; ťuknutie na košík bez výberu nič nerobí", () => {
  const ctx = load({ random: seeded(4) });
  setLevel(ctx, 1);
  basket(ctx, "a").dispatchEvent(ev());
  assert.equal(items(ctx).length, 4);
  for (const it of items(ctx)) dropTo(ctx, it, basket(ctx, it.dataset.k));
  assert.equal(ctx.Quiz.answered, true);
  assert.equal(ctx.document.getElementById("score").textContent, "1");
});

test("lokalizácia košíkov a hlášky v CZ a EN", () => {
  const cs = load({ lang: "cs", random: seeded(2) });
  const set = findSet(cs);
  assert.ok(basket(cs, "a").textContent.includes(set.a[0].cs));
  const en = load({ lang: "en", random: seeded(2) });
  assert.match(en.document.getElementById("prompt").textContent, /Where does each picture belong/);
  const it = items(en)[0];
  dropTo(en, it, basket(en, it.dataset.k === "a" ? "b" : "a"));
  assert.equal(en.document.getElementById("hint").textContent, en.WRONG_BASKET.en);
});
