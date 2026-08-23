import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "tiene";
const tap = el => el.dispatchEvent({ type: "pointerdown", preventDefault() {}, stopPropagation() {} });
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();
const target = ctx => ctx.document.querySelector("#prompt span").textContent;
const opts = ctx => ctx.document.querySelectorAll("#options .opt");

test("každý level: počet možností podľa CFG, všetky sú .silhouette z jednej skupiny a práve jedna je hľadaný obrázok", () => {
  for (let lv = 1; lv <= 3; lv++) {
    for (let i = 0; i < 10; i++) {
      const ctx = loadGame(GAME, { random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const list = opts(ctx);
      assert.equal(list.length, ctx.CFG[lv].opts, `L${lv}: počet možností`);
      const sil = ctx.document.querySelectorAll("#options .silhouette");
      assert.equal(sil.length, list.length, `L${lv}: každá možnosť má byť tieň`);
      const emojis = sil.map(s => s.textContent.trim());
      assert.equal(new Set(emojis).size, emojis.length, `L${lv}: tiene sa opakujú`);
      assert.ok(ctx.GROUPS.some(g => emojis.every(e => g.includes(e))), `L${lv}: tiene nie sú z jednej skupiny`);
      assert.equal(emojis.filter(e => e === target(ctx)).length, 1, `L${lv}: práve jeden správny tieň`);
    }
  }
});

test("L3 má tiene otočené/zrkadlené, L1–2 nie", () => {
  const styleOf = ctx => ctx.document.querySelectorAll("#options .silhouette").map(s => s.getAttribute("style"));
  const ctx3 = loadGame(GAME, { random: seeded(3) });
  setLevel(ctx3, 3);
  for (const st of styleOf(ctx3)) assert.match(st, /rotate\((-?\d+)deg\) scaleX\((1|-1)\)/);
  const ctx1 = loadGame(GAME, { random: seeded(3) });
  setLevel(ctx1, 1);
  for (const st of styleOf(ctx1)) assert.ok(!/rotate/.test(st), "L1 nemá rotáciu");
});

test("správny tieň dá bod, nesprávny nie", () => {
  const ctx = loadGame(GAME, { random: seeded(7) });
  setLevel(ctx, 2);
  const list = opts(ctx);
  const right = list.find(o => o.textContent.trim() === target(ctx));
  const wrong = list.find(o => o !== right);
  tap(wrong);
  assert.equal(ctx.Quiz.answered, false);
  assert.ok(wrong.classList.contains("wrong"));
  tap(right);
  assert.equal(ctx.Quiz.answered, true);
  assert.equal(ctx.document.getElementById("score").textContent, "0", "po chybe bez bodu");

  const ctx2 = loadGame(GAME, { random: seeded(8) });
  const list2 = opts(ctx2);
  tap(list2.find(o => o.textContent.trim() === target(ctx2)));
  assert.equal(ctx2.document.getElementById("score").textContent, "1");
});

test("otázka obsahuje názov obrázka v zvolenom jazyku", () => {
  const en = loadGame(GAME, { lang: "en", random: seeded(2) });
  const nm = en.NAMES[target(en)];
  if (nm) assert.ok(en.document.getElementById("prompt").textContent.includes(`${nm.en} – which shadow`));
  assert.match(en.document.querySelector("h1").textContent, /Shadows/);
  const cs = loadGame(GAME, { lang: "cs", random: seeded(2) });
  assert.match(cs.document.querySelector("h1").textContent, /Stíny/);
});
