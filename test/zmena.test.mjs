import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "zmena";
const SHOW = 40;              // skrátený čas ukazovania (v hre 3000–3500 ms)
const REVEAL = 900;           // pauza so zakrytým radom (z hry)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tap = el => el.dispatchEvent({ type: "pointerdown", preventDefault() {}, stopPropagation() {} });
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();
const rowItems = ctx => ctx.document.querySelectorAll("#row .it");
// Emoji v políčku radu (s popiskom alebo bez neho).
const emojiOf = it => { const l = it.querySelector(".labeled"); return (l ? l.children[0].textContent : it.textContent).trim(); };

// Načíta hru so skráteným časom a prepne na level.
function start(lv, seed) {
  const ctx = loadGame(GAME, { random: seeded(seed) });
  for (const k of Object.keys(ctx.CFG)) ctx.CFG[k].show = SHOW;
  setLevel(ctx, lv);
  return ctx;
}

test("rad má n obrázkov podľa CFG, bez opakovania, hláška odpočítava", () => {
  for (let lv = 1; lv <= 4; lv++) {
    const ctx = loadGame(GAME, { random: seeded(lv) });
    setLevel(ctx, lv);
    const items = rowItems(ctx).map(emojiOf);
    assert.equal(items.length, ctx.CFG[lv].n, `L${lv}: počet obrázkov`);
    assert.equal(new Set(items).size, items.length, `L${lv}: obrázky sa opakujú`);
    assert.ok(items.every(e => ctx.POOL.includes(e)), `L${lv}: obrázok mimo POOL`);
    assert.match(ctx.document.getElementById("hint").textContent, /Zakryje sa o \d/);
  }
});

test("L1–2 (replace): po zakrytí sa práve jeden obrázok vymení a ten je správny", async () => {
  for (const lv of [1, 2]) {
    const ctx = start(lv, 10 + lv);
    const before = rowItems(ctx).map(emojiOf);
    await sleep(SHOW + 20);
    assert.ok(rowItems(ctx).every(it => it.textContent.includes("❓")), "rad sa nezakryl");
    assert.equal(ctx.document.getElementById("hint").textContent, "");
    await sleep(REVEAL + 50);
    const after = rowItems(ctx).map(emojiOf);
    const changed = before.map((e, i) => e !== after[i] ? i : -1).filter(i => i >= 0);
    assert.equal(changed.length, 1, `L${lv}: zmenených ${changed.length}, čakal sa 1`);
    const idx = changed[0];
    assert.ok(!before.includes(after[idx]), "nový obrázok nesmie byť z pôvodného radu");
    assert.match(ctx.document.getElementById("prompt").textContent, /Ktorý obrázok sa zmenil/);
    const its = rowItems(ctx);
    tap(its[(idx + 1) % its.length]);
    assert.equal(ctx.Quiz.answered, false);
    tap(its[idx]);
    assert.equal(ctx.Quiz.answered, true);
    assert.ok(ctx.document.getElementById("hint").textContent.includes(`Predtým tam bolo ${before[idx]}`));
  }
});

test("L3–4 (missing): chýbajúci obrázok je v možnostiach práve raz a je správny", async () => {
  for (const lv of [3, 4]) {
    const ctx = start(lv, 20 + lv);
    const before = rowItems(ctx).map(emojiOf);
    await sleep(SHOW + REVEAL + 70);
    const remaining = rowItems(ctx).map(emojiOf);
    assert.equal(remaining.length, before.length - 1, `L${lv}: má chýbať jeden obrázok`);
    const missing = before.filter(e => !remaining.includes(e));
    assert.equal(missing.length, 1);
    const opts = ctx.document.querySelectorAll("#options .opt");
    assert.equal(opts.length, 3, `L${lv}: 3 možnosti`);
    const hits = opts.filter(o => o.textContent.includes(missing[0]));
    assert.equal(hits.length, 1, `L${lv}: chýbajúci obrázok má byť v možnostiach práve raz`);
    // ostatné možnosti nie sú z pôvodného radu
    for (const o of opts) if (o !== hits[0]) assert.ok(!before.some(e => o.textContent.includes(e)), "rušivá možnosť je z radu");
    tap(hits[0]);
    assert.equal(ctx.Quiz.answered, true);
    assert.equal(ctx.document.getElementById("score").textContent, "1");
  }
});

test("roundId: prepnutie levelu počas odpočtu – starý časovač nezasiahne nové kolo", async () => {
  const ctx = start(1, 33);
  const firstRound = ctx.roundId;
  // nové kolo s dlhým ukazovaním – starý časovač (L1, krátky) vyprší skôr
  ctx.CFG[2].show = 5000;
  setLevel(ctx, 2);
  assert.equal(ctx.roundId, firstRound + 1);
  const items = rowItems(ctx).map(emojiOf);
  await sleep(SHOW + REVEAL + 70);
  assert.deepEqual(rowItems(ctx).map(emojiOf), items, "nové kolo sa nesmie zakryť ani zmeniť starým časovačom");
  assert.match(ctx.document.getElementById("prompt").textContent, /Zapamätaj si rad/);
  assert.equal(ctx.Quiz.answered, false);
});
