import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "rozdiel";
const tap = el => el.dispatchEvent({ type: "pointerdown", preventDefault() {}, stopPropagation() {} });
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();
const cells = ctx => ctx.document.querySelectorAll("#area .cell");

// Vráti index jedinej bunky, ktorá sa líši od ostatných.
function oddIndex(list) {
  const texts = list.map(c => c.textContent);
  const counts = new Map();
  texts.forEach(t => counts.set(t, (counts.get(t) || 0) + 1));
  const odd = [...counts.entries()].filter(([, n]) => n === 1);
  assert.equal(odd.length, 1, `čakal sa práve jeden odlišný obrázok, mriežka: ${texts.join("")}`);
  return texts.indexOf(odd[0][0]);
}

test("každý level: mriežka n×n podľa CFG, práve jedna bunka je iná a pochádza zo správnej sady", () => {
  for (let lv = 1; lv <= 4; lv++) {
    for (let i = 0; i < 10; i++) {
      const ctx = loadGame(GAME, { random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const { n, set } = ctx.CFG[lv];
      const list = cells(ctx);
      assert.equal(list.length, n * n, `L${lv}: počet buniek`);
      const idx = oddIndex(list);
      const common = list[(idx + 1) % list.length].textContent;
      const odd = list[idx].textContent;
      assert.ok(set.some(([a, b]) => (a === common && b === odd) || (a === odd && b === common)),
        `L${lv}: dvojica ${common}/${odd} nie je v sade`);
    }
  }
});

test("klik na odlišnú bunku = správne, skóre +1, kolo uzavreté", () => {
  const ctx = loadGame(GAME, { random: seeded(5) });
  const list = cells(ctx);
  const idx = oddIndex(list);
  tap(list[idx]);
  assert.equal(ctx.Quiz.answered, true);
  assert.ok(list[idx].classList.contains("right"));
  assert.equal(ctx.document.getElementById("score").textContent, "1");
  assert.match(ctx.document.getElementById("hint").textContent, /Správne/);
});

test("klik inam = nesprávne, bez bodu; správna odpoveď po chybe bod nedá", () => {
  const ctx = loadGame(GAME, { random: seeded(9) });
  setLevel(ctx, 3);
  const list = cells(ctx);
  const idx = oddIndex(list);
  const wrong = list[(idx + 1) % list.length];
  tap(wrong);
  assert.equal(ctx.Quiz.answered, false);
  assert.ok(wrong.classList.contains("wrong"));
  assert.equal(ctx.document.getElementById("score").textContent, "0");
  assert.match(ctx.document.getElementById("hint").textContent, /ešte raz/);
  tap(list[idx]);
  assert.equal(ctx.Quiz.answered, true);
  assert.equal(ctx.document.getElementById("score").textContent, "0", "po chybnom pokuse sa bod nedáva");
  // po uzavretí kola ďalší klik nič nemení (hláška ostáva „Správne“)
  tap(wrong);
  assert.match(ctx.document.getElementById("hint").textContent, /Správne/);
});

test("lokalizácia: nadpis a otázka v CZ a EN", () => {
  const cs = loadGame(GAME, { lang: "cs", random: seeded(1) });
  assert.match(cs.document.querySelector("h1").textContent, /Najdi rozdíl/);
  assert.match(cs.document.getElementById("prompt").textContent, /Který obrázek je jiný/);
  const en = loadGame(GAME, { lang: "en", random: seeded(1) });
  assert.match(en.document.querySelector("h1").textContent, /Spot the difference/);
  assert.match(en.document.getElementById("prompt").textContent, /Which picture is different/);
});
