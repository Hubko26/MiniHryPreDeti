import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "pary";

// Načíta hru a odchytí zoznam možností odovzdaný do Quiz.options().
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

test("každý level: OPTS[level] možností, práve jedna správna, distraktory ≠ správna", () => {
  for (let lv = 1; lv <= 3; lv++) {
    for (let i = 0; i < 40; i++) {
      const ctx = load({ random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const list = ctx.__opts;
      assert.equal(list.length, ctx.OPTS[lv], `L${lv} #${i}: počet možností`);
      const right = list.filter(o => o.correct);
      assert.equal(right.length, 1, `L${lv} #${i}: práve jedna správna`);
      assert.ok(right[0].why && right[0].why.sk, `L${lv} #${i}: správna má why`);
      for (const o of list.filter(o => !o.correct)) {
        assert.notEqual(o.html, right[0].html, `L${lv} #${i}: distraktor rovnaký ako správna`);
      }
      assert.equal(ctx.document.querySelectorAll("#options .opt").length, ctx.OPTS[lv]);
      // zadanie obsahuje prvý obrázok páru
      const pair = ctx.PAIRS.find(p => p[1] === right[0].html && ctx.document.getElementById("prompt").textContent.includes(p[0]));
      assert.ok(pair, `L${lv} #${i}: zadanie nezodpovedá správnej odpovedi`);
    }
  }
});

// CHYBA V HRE: `others` sa vyberá z PAIRS podľa celých dvojíc, ale zobrazuje sa p[1] –
// ten sa môže opakovať (☀️ je pár k 🧢 aj 🌻), takže vzniknú dve rovnaké možnosti.
test("možnosti sa neopakujú", () => {
  for (let lv = 1; lv <= 3; lv++) {
    for (let i = 0; i < 40; i++) {
      const ctx = load({ random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const list = ctx.__opts;
      assert.equal(new Set(list.map(o => o.html)).size, list.length, `L${lv} #${i}: duplicitné možnosti ${list.map(o => o.html).join("")}`);
    }
  }
});

test("why je preložené: cs/en sa líši od sk aspoň v niektorých pároch", () => {
  const ctx = load({});
  let csDiff = 0, enDiff = 0;
  for (const [, , why] of ctx.PAIRS) {
    assert.ok(why.sk && why.cs && why.en, "chýba preklad why");
    if (why.cs !== why.sk) csDiff++;
    if (why.en !== why.sk) enDiff++;
  }
  assert.ok(csDiff > ctx.PAIRS.length / 2, `len ${csDiff} cs prekladov sa líši`);
  assert.equal(enDiff, ctx.PAIRS.length);
  // správna odpoveď v CZ ukáže český text
  const cs = load({ lang: "cs", random: seeded(9) });
  const right = cs.__opts.findIndex(o => o.correct);
  tap(cs.document.querySelectorAll("#options .opt")[right]);
  assert.ok(cs.Quiz.answered);
  assert.ok(cs.document.getElementById("hint").textContent.includes(cs.__opts[right].why.cs));
  assert.equal(cs.document.getElementById("score").textContent, "1");
});

test("nesprávna odpoveď nedá bod, správna po nej áno bez bodu", () => {
  const ctx = load({ random: seeded(2) });
  const opts = ctx.document.querySelectorAll("#options .opt");
  const wrongIdx = ctx.__opts.findIndex(o => !o.correct);
  const rightIdx = ctx.__opts.findIndex(o => o.correct);
  tap(opts[wrongIdx]);
  assert.equal(ctx.Quiz.answered, false);
  assert.ok(opts[wrongIdx].classList.contains("wrong"));
  tap(opts[rightIdx]);
  assert.equal(ctx.Quiz.answered, true);
  assert.equal(ctx.document.getElementById("score").textContent, "0");
});
