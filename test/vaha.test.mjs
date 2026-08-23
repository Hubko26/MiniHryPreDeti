import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "vaha";
const tap = el => el.dispatchEvent({ type: "pointerdown", preventDefault() {}, stopPropagation() {} });
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();
const score = ctx => ctx.document.getElementById("score").textContent;
// Emoji na miskách: [[ľavé...], [pravé...]]
const pansOf = ctx => ctx.document.querySelectorAll("#area .pan").map(p => p.querySelectorAll(".items span").map(s => s.textContent));
const weightOf = (ctx, items) => items.reduce((s, e) => s + ctx.WEIGHTS.find(w => w[0] === e)[1], 0);
const count = (str, emoji) => str.split(emoji).length - 1;

test("L1: dve rôzne zvieratá, ťažšie podľa WEIGHTS dá bod, ľahšie nie", () => {
  for (let i = 0; i < 10; i++) {
    const ctx = loadGame(GAME, { random: seeded(100 + i) });
    setLevel(ctx, 1);
    const [L, R] = pansOf(ctx);
    assert.equal(L.length, 1); assert.equal(R.length, 1);
    assert.notEqual(L[0], R[0]);
    const wl = weightOf(ctx, L), wr = weightOf(ctx, R);
    assert.notEqual(wl, wr);
    const pans = ctx.document.querySelectorAll("#area .pan");
    const heavy = wl > wr ? 0 : 1;
    tap(pans[1 - heavy]);
    assert.equal(ctx.Quiz.answered, false);
    assert.ok(pans[1 - heavy].classList.contains("wrong"));
    tap(pans[heavy]);
    assert.equal(ctx.Quiz.answered, true);
    assert.ok(pans[heavy].classList.contains("right"));
    assert.equal(score(ctx), "0", "po chybe bez bodu");
  }
  const ctx = loadGame(GAME, { random: seeded(1) });
  const [L, R] = pansOf(ctx);
  tap(ctx.document.querySelectorAll("#area .pan")[weightOf(ctx, L) > weightOf(ctx, R) ? 0 : 1]);
  assert.equal(score(ctx), "1");
  assert.match(ctx.document.getElementById("hint").textContent, /Správne/);
});

test("L2: súčet váh, strany nikdy nie sú rovnako ťažké; klik na ťažšiu stranu = bod", () => {
  for (let i = 0; i < 15; i++) {
    const ctx = loadGame(GAME, { random: seeded(200 + i) });
    setLevel(ctx, 2);
    const [L, R] = pansOf(ctx);
    // k (1–4) menších rovnakých zvierat vs jedno väčšie
    assert.ok(L.length === 1 || R.length === 1, `jedna strana má jedno zviera: ${L}/${R}`);
    assert.equal(new Set(L).size, 1); assert.equal(new Set(R).size, 1);
    const many = L.length > 1 ? L : R.length > 1 ? R : null;
    if (many) {
      assert.ok(many.length <= 4);
      assert.ok(weightOf(ctx, [many[0]]) < weightOf(ctx, many === L ? R : L), "menšie zviera je ľahšie než väčšie");
    }
    const wl = weightOf(ctx, L), wr = weightOf(ctx, R);
    assert.notEqual(wl, wr, `rovnováha ${L} vs ${R}`);
    const pans = ctx.document.querySelectorAll("#area .pan");
    tap(pans[wl > wr ? 0 : 1]);
    assert.equal(ctx.Quiz.answered, true);
    assert.equal(score(ctx), "1");
    assert.match(ctx.document.getElementById("hint").textContent, /(viac|menej) ako/);
  }
});

test("L3: rovnica – správna odpoveď je k·m, rušivé možnosti ≥ 1 a rôzne", () => {
  for (let i = 0; i < 15; i++) {
    const ctx = loadGame(GAME, { random: seeded(300 + i) });
    setLevel(ctx, 3);
    const eq = ctx.document.querySelector("#area .eq").textContent;
    const [left, big] = eq.split("=").map(s => s.trim());
    const small = [...left][0];
    const k = count(left, small);
    assert.ok(k === 2 || k === 3, `k=${k}`);
    const prompt = ctx.document.getElementById("prompt").textContent;
    const m = count(prompt, big);
    assert.ok(m === 1 || m === 2, `m=${m}`);
    assert.ok(prompt.includes(small));
    // na váhe je k malých vs 1 veľký
    const [L, R] = pansOf(ctx);
    assert.deepEqual(L, Array(k).fill(small)); assert.deepEqual(R, [big]);
    const opts = ctx.document.querySelectorAll("#options .opt");
    assert.equal(opts.length, 3);
    const nums = opts.map(o => Number(o.textContent));
    assert.equal(new Set(nums).size, 3);
    assert.ok(nums.every(x => x >= 1));
    const right = opts.find(o => Number(o.textContent) === k * m);
    assert.ok(right, `chýba možnosť ${k * m} medzi ${nums}`);
    tap(opts.find(o => o !== right));
    assert.equal(ctx.Quiz.answered, false);
    tap(right);
    assert.equal(ctx.Quiz.answered, true);
    assert.ok(ctx.document.getElementById("hint").textContent.includes(`${m} ${big} = ${k * m} ${small}`));
  }
});

test("lokalizácia: nadpis a otázka v EN", () => {
  const en = loadGame(GAME, { lang: "en", random: seeded(4) });
  assert.match(en.document.querySelector("h1").textContent, /Balance scale/);
  assert.match(en.document.getElementById("prompt").textContent, /Which side is heavier/);
});
