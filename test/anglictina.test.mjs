import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "anglictina";
const tap = el => el.dispatchEvent({ type: "pointerdown", preventDefault() {}, stopPropagation() {} });
const setLevel = (ctx, lv) => ctx.document.querySelector(`#levels button[data-level="${lv}"]`).click();
const opts = ctx => ctx.document.querySelectorAll("#options .opt");
const shownWord = ctx => ctx.document.querySelector("#prompt .enword").textContent.replace("🔊", "").trim();

test("word(): anglické slovo z COLOR_WORDS alebo NAMES, každá téma má všetky položky so slovom", () => {
  const ctx = loadGame(GAME, { random: seeded(1) });
  assert.equal(ctx.word("🐶"), ctx.NAMES["🐶"].en);
  assert.equal(ctx.word("🔴"), "red");
  assert.equal(ctx.word("🟥"), "red square");
  assert.equal(ctx.word("🔎🔎"), "");
  for (const topic of ctx.TOPICS) {
    for (const e of topic.items) assert.ok(ctx.word(e), `téma ${topic.name.en}: ${e} nemá anglické slovo`);
    assert.equal(new Set(topic.items).size, topic.items.length, `téma ${topic.name.en}: položky sa opakujú`);
    assert.ok(topic.items.length >= 4, "téma musí mať aspoň 4 položky (L2–4 majú 4 možnosti)");
  }
});

test("L1/L2 (hear): zobrazené slovo, práve jeden správny obrázok z 3/4, všetky z jednej témy", () => {
  for (const lv of [1, 2]) {
    for (let i = 0; i < 10; i++) {
      const ctx = loadGame(GAME, { random: seeded(lv * 100 + i) });
      setLevel(ctx, lv);
      const w = shownWord(ctx);
      const list = opts(ctx);
      assert.equal(list.length, ctx.CFG[lv].opts, `L${lv}: počet možností`);
      const emojis = list.map(o => o.textContent.trim());
      assert.equal(new Set(emojis).size, emojis.length, "obrázky sa opakujú");
      assert.ok(ctx.TOPICS.some(tp => emojis.every(e => tp.items.includes(e))), "obrázky nie sú z jednej témy");
      const right = list.filter(o => ctx.word(o.textContent.trim()) === w);
      assert.equal(right.length, 1, `L${lv}: slovo "${w}" má práve jeden obrázok medzi ${emojis}`);
      tap(list.find(o => o !== right[0]));
      assert.equal(ctx.Quiz.answered, false);
      tap(right[0]);
      assert.equal(ctx.Quiz.answered, true);
    }
  }
});

test("L3 (read): obrázok v zadaní, možnosti sú anglické slová, správne = word(obrázok)", () => {
  for (let i = 0; i < 10; i++) {
    const ctx = loadGame(GAME, { random: seeded(300 + i) });
    setLevel(ctx, 3);
    const target = ctx.document.querySelector("#prompt .enword.big").textContent.trim();
    const list = opts(ctx);
    assert.equal(list.length, 4);
    const words = list.map(o => o.textContent.trim());
    assert.ok(words.every(w => /^[a-z][a-z -]*$/.test(w)), `možnosti majú byť slová: ${words}`);
    assert.equal(new Set(words).size, 4, "slová sa opakujú");
    const right = list.filter(o => o.textContent.trim() === ctx.word(target));
    assert.equal(right.length, 1);
    tap(right[0]);
    assert.equal(ctx.Quiz.answered, true);
    assert.equal(ctx.document.getElementById("score").textContent, "1");
  }
});

test("L4 (listenOnly): slovo sa nezobrazí, správna možnosť ukáže slovo v hláške", () => {
  const ctx = loadGame(GAME, { random: seeded(4) });
  setLevel(ctx, 4);
  assert.equal(shownWord(ctx), "");
  const list = opts(ctx);
  assert.equal(list.length, 4);
  let hits = 0;
  for (const o of list) { const was = ctx.Quiz.answered; tap(o); if (!was && ctx.Quiz.answered) hits++; }
  assert.equal(hits, 1, "práve jedna možnosť uzavrie kolo");
  const hint = ctx.document.getElementById("hint").textContent;
  assert.ok(list.some(o => hint.endsWith(ctx.word(o.textContent.trim()))), `hláška "${hint}" má obsahovať anglické slovo`);
});

test("say() neháže – so stubom speechSynthesis aj bez neho; 🔊 tlačidlo volá speak", () => {
  const ctx = loadGame(GAME, { random: seeded(2) });
  let spoken = [];
  ctx.speechSynthesis.speak = u => spoken.push(u);
  assert.doesNotThrow(() => ctx.say("dog"));
  assert.equal(spoken.length, 1);
  assert.equal(spoken[0].lang, "en-US");
  tap(ctx.document.getElementById("speak"));
  assert.equal(spoken.length, 2);
  delete ctx.speechSynthesis;
  assert.doesNotThrow(() => ctx.say("cat"));
  assert.equal(spoken.length, 2);
});

test("témy sa nestriedajú dvakrát po sebe; lokalizácia nadpisu", () => {
  const ctx = loadGame(GAME, { random: seeded(6) });
  let prev = ctx.lastTopic;
  for (let i = 0; i < 8; i++) { ctx.Quiz.next(); assert.notEqual(ctx.lastTopic, prev); prev = ctx.lastTopic; }
  const en = loadGame(GAME, { lang: "en", random: seeded(1) });
  assert.match(en.document.querySelector("h1").textContent, /First English words/);
  const cs = loadGame(GAME, { lang: "cs", random: seeded(1) });
  assert.match(cs.document.querySelector("#prompt .sub").textContent, /Který obrázek to je/);
});
