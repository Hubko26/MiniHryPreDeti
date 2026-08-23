import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "pocitaj";
const tap = el => el.dispatchEvent({ type: "pointerdown", preventDefault() {}, stopPropagation() {} });
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();
const opts = ctx => ctx.document.querySelectorAll("#options .opt");

test("L1/L2/L4 (count): počet .it = správna možnosť, možnosti ≥ 1 a blízko správneho čísla", () => {
  for (const lv of [1, 2, 4]) {
    for (let i = 0; i < 10; i++) {
      const ctx = loadGame(GAME, { random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const cfg = ctx.CFG[lv];
      const items = ctx.document.querySelectorAll("#area .row-emoji .it");
      const k = items.length;
      assert.ok(k >= (cfg.min || 1) && k <= cfg.max, `L${lv}: počet ${k} mimo rozsahu`);
      assert.equal(new Set(items.map(x => x.textContent)).size, 1, "všetky obrázky sú rovnaké");
      const list = opts(ctx);
      assert.equal(list.length, 3, `L${lv}: 3 možnosti`);
      const nums = list.map(o => Number(o.textContent));
      assert.equal(new Set(nums).size, 3, "možnosti sa opakujú");
      assert.equal(nums.filter(x => x === k).length, 1, `L${lv}: správne číslo ${k} má byť raz medzi ${nums}`);
      for (const x of nums) {
        assert.ok(x >= 1 && x <= cfg.max, `možnosť ${x} mimo rozsahu`);
        assert.ok(Math.abs(x - k) <= 3, `možnosť ${x} je od ${k} ďalej než 3`);
      }
      // správna je práve tá s počtom
      const right = list.find(o => Number(o.textContent) === k);
      tap(list.find(o => o !== right));
      assert.equal(ctx.Quiz.answered, false);
      tap(right);
      assert.equal(ctx.Quiz.answered, true);
    }
  }
});

test("L3 (compare): správna je skupina s väčším počtom, počty sú rôzne", () => {
  for (let i = 0; i < 10; i++) {
    const ctx = loadGame(GAME, { random: seeded(300 + i) });
    setLevel(ctx, 3);
    const list = opts(ctx);
    assert.equal(list.length, 2);
    assert.ok(list.every(o => o.classList.contains("grp")));
    const counts = list.map(o => o.querySelectorAll(".it").length);
    assert.notEqual(counts[0], counts[1], "skupiny musia mať rôzny počet");
    assert.ok(counts.every(c => c >= 1 && c <= ctx.CFG[3].max));
    const more = counts[0] > counts[1] ? 0 : 1;
    tap(list[1 - more]);
    assert.equal(ctx.Quiz.answered, false, "menšia skupina nie je správna");
    tap(list[more]);
    assert.equal(ctx.Quiz.answered, true, "väčšia skupina je správna");
  }
});

test("správna odpoveď na prvý pokus dá bod; otázka je lokalizovaná", () => {
  const ctx = loadGame(GAME, { random: seeded(1) });
  const k = ctx.document.querySelectorAll("#area .it").length;
  tap(opts(ctx).find(o => Number(o.textContent) === k));
  assert.equal(ctx.document.getElementById("score").textContent, "1");
  assert.match(ctx.document.getElementById("prompt").textContent, /Koľko je tu/);
  const en = loadGame(GAME, { lang: "en", random: seeded(1) });
  assert.match(en.document.getElementById("prompt").textContent, /How many .* are there\?/);
});
