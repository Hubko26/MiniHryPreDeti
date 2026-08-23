import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { loadGame, seeded, ROOT } from "./harness.mjs";
import { makeDocument } from "./dom.mjs";

// Vlastný kontext len so shared/ skriptmi (rovnaký princíp ako harness.loadGame,
// ale bez hlavného skriptu hry a s voliteľne prázdnym localStorage).
function toVar(src) {
  return src
    .replace(/^(?:const|let) (\w+)(?= *[=,;])/gm, "var $1")
    .replace(/^function (\w+)\(/gm, "var $1 = function(");
}
function loadShared(files, { lang = null, navLang = "sk", random = null, html = "<body><header></header></body>" } = {}) {
  const store = new Map(lang ? [["lang", lang]] : []);
  const ctx = {
    console, setTimeout, clearTimeout, Promise, JSON, Object, Array, String, Number, Set, Map, Date, RegExp, Error,
    Math: random ? Object.create(Math, { random: { value: random } }) : Math,
    document: makeDocument(html),
    navigator: { language: navLang },
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
    },
    location: { reload() { ctx.__reloaded = true; } },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(toVar(fs.readFileSync(path.join(ROOT, "shared", f), "utf8")), ctx, { filename: f });
  return ctx;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- maze-gen ----------
function reachable(maze) {
  const { DIRS } = maze._gen;
  const seen = new Set([maze.start]);
  const q = [maze.start];
  while (q.length) {
    const c = q.shift();
    for (const [dir, d] of Object.entries(DIRS)) {
      if (c.walls[dir]) continue;
      const nb = maze.cellAt(c.x + d.dx, c.y + d.dy);
      if (nb && !seen.has(nb)) { seen.add(nb); q.push(nb); }
    }
  }
  return seen.size;
}
function deadEnds(maze) {
  return maze.grid.flat().filter(c => Object.values(c.walls).filter(Boolean).length === 3).length;
}
function turns(path) { let n = 0; for (let i = 1; i < path.length; i++) if (path[i] !== path[i - 1]) n++; return n; }

test("maze-gen: generate vracia mriežku správnej veľkosti a každá bunka je dosiahnuteľná", () => {
  const ctx = loadGame("bludisko", { random: seeded(1) });
  for (const size of [3, 5, 8, 12]) {
    const m = ctx.MazeGen.generate({ size, branch: 0.5 });
    m._gen = ctx.MazeGen;
    assert.equal(m.size, size);
    assert.equal(m.grid.length, size);
    m.grid.forEach(row => assert.equal(row.length, size));
    assert.equal(m.start, m.grid[0][0]);
    assert.equal(reachable(m), size * size, `size ${size}: nie všetky bunky dosiahnuteľné`);
    assert.notEqual(m.goal, m.start);
  }
});

test("maze-gen: solve vráti cestu zo štartu do cieľa, ktorá neprechádza stenami", () => {
  const ctx = loadGame("bludisko", { random: seeded(2) });
  const { MazeGen } = ctx;
  for (let i = 0; i < 20; i++) {
    const m = MazeGen.generate({ size: 7, branch: 0.5, braid: 0.2 });
    const path = MazeGen.solve(m, m.start, m.goal);
    assert.ok(path.length > 0);
    let c = m.start;
    for (const dir of path) {
      assert.equal(c.walls[dir], false, "cesta prechádza stenou");
      c = m.cellAt(c.x + MazeGen.DIRS[dir].dx, c.y + MazeGen.DIRS[dir].dy);
    }
    assert.equal(c, m.goal);
  }
  // solve medzi rovnakými bunkami = prázdna cesta
  const m = MazeGen.generate({ size: 4 });
  assert.equal(MazeGen.solve(m, m.start, m.start).length, 0);
});

test("maze-gen: braid otvára slepé uličky", () => {
  const ctx = loadGame("bludisko", { random: seeded(3) });
  let plain = 0, braided = 0;
  for (let i = 0; i < 15; i++) {
    plain += deadEnds(ctx.MazeGen.generate({ size: 10, branch: 0.5, braid: 0 }));
    braided += deadEnds(ctx.MazeGen.generate({ size: 10, branch: 0.5, braid: 1 }));
  }
  assert.ok(plain > 0, "bez braid by mali existovať slepé uličky");
  assert.ok(braided < plain / 2, `braid=1 má ${braided} slepých uličiek vs ${plain} bez braid`);
});

test("maze-gen: branch 0 (dlhé chodby) vs 1 (veľa križovatiek) mení počet zákrut na ceste", () => {
  const ctx = loadGame("bludisko", { random: seeded(4) });
  const { MazeGen } = ctx;
  let len0 = 0, len1 = 0, de0 = 0, de1 = 0;
  for (let i = 0; i < 15; i++) {
    const a = MazeGen.generate({ size: 12, branch: 0 });
    const b = MazeGen.generate({ size: 12, branch: 1 });
    len0 += MazeGen.solve(a, a.start, a.goal).length;
    len1 += MazeGen.solve(b, b.start, b.goal).length;
    de0 += deadEnds(a); de1 += deadEnds(b);
  }
  // DFS = dlhé kľukaté chodby (dlhá cesta k cieľu, málo slepých uličiek),
  // Prim = krátke vetvy (krátka cesta, veľa slepých uličiek)
  assert.ok(len0 > len1, `cesta branch=0 (${len0}) má byť dlhšia než branch=1 (${len1})`);
  assert.ok(de1 > de0, `branch=1 (${de1}) má mať viac slepých uličiek než branch=0 (${de0})`);
  // obidva režimy produkujú zákruty
  const p = MazeGen.generate({ size: 12, branch: 0 });
  assert.ok(turns(MazeGen.solve(p, p.start, p.goal)) > 0);
});

// ---------- i18n ----------
test("i18n: t() prekladá podľa jazyka, fallback na sk, reťazce nechá", () => {
  const o = { sk: "Ahoj", cs: "Ahoj!", en: "Hi" };
  assert.equal(loadShared(["i18n.js"], { lang: "sk" }).t(o), "Ahoj");
  assert.equal(loadShared(["i18n.js"], { lang: "cs" }).t(o), "Ahoj!");
  const en = loadShared(["i18n.js"], { lang: "en" });
  assert.equal(en.t(o), "Hi");
  assert.equal(en.t({ sk: "len slovensky" }), "len slovensky");
  assert.equal(en.t({ cs: "jen česky" }), "jen česky");
  assert.equal(en.t("text"), "text");
  assert.equal(en.t(null), "");
  assert.equal(en.t(undefined), "");
  assert.equal(en.I18N.lang, "en");
  assert.equal(en.document.documentElement.lang, "en");
});

test("i18n: všetky kľúče UI majú sk/cs/en a T() ich prekladá", () => {
  const ctx = loadShared(["i18n.js"], { lang: "cs" });
  const keys = Object.keys(ctx.UI);
  assert.ok(keys.length >= 10);
  for (const k of keys) {
    for (const l of ["sk", "cs", "en"]) {
      assert.equal(typeof ctx.UI[k][l], "string", `UI.${k}.${l} chýba`);
      assert.ok(ctx.UI[k][l].length > 0, `UI.${k}.${l} je prázdny`);
    }
    assert.equal(ctx.T(k), ctx.UI[k].cs);
  }
  assert.equal(ctx.T("difficulty"), "Obtížnost:");
});

test("i18n: detekcia jazyka z localStorage má prednosť pred navigator, inak navigator, inak sk", () => {
  assert.equal(loadShared(["i18n.js"], { lang: "en", navLang: "cs-CZ" }).I18N.lang, "en");
  assert.equal(loadShared(["i18n.js"], { navLang: "cs-CZ" }).I18N.lang, "cs");
  assert.equal(loadShared(["i18n.js"], { navLang: "en-US" }).I18N.lang, "en");
  assert.equal(loadShared(["i18n.js"], { navLang: "sk-SK" }).I18N.lang, "sk");
  assert.equal(loadShared(["i18n.js"], { navLang: "de-DE" }).I18N.lang, "sk");
  // neplatná hodnota v localStorage sa ignoruje
  assert.equal(loadShared(["i18n.js"], { lang: "xx", navLang: "en" }).I18N.lang, "en");
});

test("i18n: set() uloží jazyk a znovu načíta stránku; attach pridá prepínač", () => {
  const ctx = loadShared(["i18n.js"], { lang: "sk" });
  ctx.I18N.attach();
  const sw = ctx.document.querySelector("header .langsw");
  assert.ok(sw, "prepínač sa nepridal");
  assert.equal(sw.children.length, 3);
  assert.ok(sw.children[0].classList.contains("active"));
  ctx.I18N.attach();
  assert.equal(ctx.document.querySelectorAll(".langsw").length, 1, "attach nemá pridávať prepínač dvakrát");
  ctx.I18N.set("sk");
  assert.ok(!ctx.__reloaded, "rovnaký jazyk nemá reloadnúť");
  sw.children[2].click();
  assert.equal(ctx.localStorage.getItem("lang"), "en");
  assert.ok(ctx.__reloaded);
});

// ---------- names ----------
test("names: každý záznam má neprázdne sk/cs/en", () => {
  const ctx = loadShared(["i18n.js", "names.js"], { lang: "sk" });
  const entries = Object.entries(ctx.NAMES);
  assert.ok(entries.length > 100);
  for (const [emoji, n] of entries) {
    for (const l of ["sk", "cs", "en"]) {
      assert.equal(typeof n[l], "string", `${emoji}.${l} chýba`);
      assert.ok(n[l].trim().length > 0, `${emoji}.${l} je prázdny`);
    }
  }
});

test("names: nameOf a withLabel podľa jazyka, neznáme emoji bez popisku", () => {
  const en = loadShared(["i18n.js", "names.js"], { lang: "en" });
  assert.equal(en.nameOf("⭐"), "star");
  assert.equal(en.nameOf("🦄🦄"), "");
  assert.equal(en.withLabel("🦄🦄"), "🦄🦄");
  assert.equal(en.withLabel("⭐"), `<div class="labeled"><div>⭐</div><div class="lbl">star</div></div>`);
  assert.match(en.withLabel("⭐", "big"), /class="big">star</);
  const cs = loadShared(["i18n.js", "names.js"], { lang: "cs" });
  assert.equal(cs.nameOf("⭐"), "hvězda");
});

// ---------- quiz ----------
const QUIZ_FILES = ["i18n.js", "names.js", "quiz.js"];
function pointer(el) { el.dispatchEvent({ type: "pointerdown", bubbles: true, preventDefault() {} }); }

function mountQuiz(ctx, onRound, extra = {}) {
  ctx.Quiz.mount({
    key: "test", levels: 3,
    title: { sk: "Kvíz", cs: "Kvíz", en: "Quiz" },
    onRound,
    ...extra,
  });
}

test("quiz: mount vykreslí nadpis, levely a zavolá onRound s aktuálnym levelom", () => {
  const ctx = loadShared(QUIZ_FILES, { lang: "en", random: seeded(5) });
  const calls = [];
  mountQuiz(ctx, lv => { calls.push(lv); return "k" + calls.length; });
  const doc = ctx.document;
  assert.equal(doc.querySelector("h1").textContent, "Quiz");
  const btns = doc.querySelectorAll("#levels button");
  assert.equal(btns.length, 3);
  assert.ok(btns[0].classList.contains("active"));
  assert.equal(ctx.Quiz.level, 1);
  assert.deepEqual(calls, [1]);
  assert.equal(doc.getElementById("score").textContent, "0");
  assert.ok(doc.querySelector("header .langsw"), "prepínač jazyka chýba");
  // prepnutie levelu uloží a spustí nové kolo
  btns[2].click();
  assert.equal(ctx.Quiz.level, 3);
  assert.equal(ctx.localStorage.getItem("test.level"), "3");
  assert.deepEqual(calls, [1, 3]);
  assert.ok(btns[2].classList.contains("active") && !btns[0].classList.contains("active"));
});

test("quiz: uložený level sa obnoví z localStorage (mimo rozsahu → 1)", () => {
  const a = loadShared(QUIZ_FILES, { lang: "sk" });
  a.localStorage.setItem("test.level", "2");
  mountQuiz(a, () => "x");
  assert.equal(a.Quiz.level, 2);
  const b = loadShared(QUIZ_FILES, { lang: "sk" });
  b.localStorage.setItem("test.level", "9");
  mountQuiz(b, () => "x");
  assert.equal(b.Quiz.level, 1);
});

test("quiz: options – nesprávna odpoveď dá hint, správna zvýši skóre len na 1. pokus", async () => {
  const ctx = loadShared(QUIZ_FILES, { lang: "sk", random: seeded(6) });
  let round = 0;
  mountQuiz(ctx, () => {
    round++;
    ctx.Quiz.prompt({ sk: "Čo je to?", cs: "Co je to?", en: "What is it?" });
    ctx.Quiz.options([{ html: "⭐", correct: true, why: { sk: "Je to hviezda." } }, { html: "🍎", correct: false }]);
    return "r" + round;
  });
  const doc = ctx.document;
  assert.equal(doc.getElementById("prompt").textContent, "Čo je to?");
  const opts = doc.querySelectorAll("#options .opt");
  assert.equal(opts.length, 2);
  assert.match(opts[0].innerHTML, /hviezda/, "withLabel popisok chýba");

  // nesprávna
  pointer(opts[1]);
  assert.equal(doc.getElementById("hint").textContent, "Skús ešte raz.");
  assert.ok(opts[1].classList.contains("wrong"));
  assert.equal(doc.getElementById("score").textContent, "0");
  assert.equal(ctx.Quiz.answered, false);
  // správna po chybe – bez bodu
  pointer(opts[0]);
  assert.equal(ctx.Quiz.answered, true);
  assert.ok(opts[0].classList.contains("right"));
  assert.ok(opts[1].classList.contains("dim"));
  assert.match(doc.getElementById("hint").textContent, /^✅ Správne! Je to hviezda\./);
  assert.equal(doc.getElementById("score").textContent, "0");
  // ďalšie ťuknutie po zodpovedaní nič nerobí
  pointer(opts[1]);
  assert.equal(doc.getElementById("score").textContent, "0");

  // nové kolo (why → 2000 ms)
  await sleep(2100);
  assert.equal(round, 2);
  assert.equal(ctx.Quiz.answered, false);
  assert.equal(doc.getElementById("hint").textContent, "");
  // správna na 1. pokus → bod
  pointer(doc.querySelectorAll("#options .opt")[0]);
  assert.equal(doc.getElementById("score").textContent, "1");
  await sleep(2100);
  assert.equal(round, 3);
});

test("quiz: options s noLabel a onCorrect", () => {
  const ctx = loadShared(QUIZ_FILES, { lang: "en", random: seeded(7) });
  let correctCalls = 0;
  mountQuiz(ctx, () => {
    ctx.Quiz.options([{ html: "⭐", correct: true }], { noLabel: true, cls: "grid", onCorrect: () => correctCalls++ });
    return "x";
  });
  const optsEl = ctx.document.getElementById("options");
  assert.ok(optsEl.classList.contains("grid"));
  const o = optsEl.querySelector(".opt");
  assert.equal(o.innerHTML, "⭐");
  pointer(o);
  assert.equal(correctCalls, 1);
  assert.equal(ctx.document.getElementById("hint").textContent, "✅ Correct!");
});

test("quiz: order prijíma položky len v správnom poradí", () => {
  const ctx = loadShared(QUIZ_FILES, { lang: "sk", random: seeded(8) });
  const items = ["1️⃣", "2️⃣", "3️⃣"];
  mountQuiz(ctx, () => { ctx.Quiz.order(items, items, { sk: "Hotovo." }); return "x"; });
  const doc = ctx.document;
  const pool = doc.querySelectorAll("#area .pool .opt");
  assert.equal(pool.length, 3);
  const slots = doc.querySelectorAll("#area .slot");
  assert.equal(slots.length, 3);
  const byItem = s => pool.find(p => p.innerHTML.includes(s));

  // nesprávne poradie
  pointer(byItem("3️⃣"));
  assert.ok(byItem("3️⃣").classList.contains("wrong"));
  assert.equal(doc.getElementById("hint").textContent, "Skús ešte raz.");
  assert.ok(!slots[0].classList.contains("filled"));
  assert.equal(ctx.Quiz.answered, false);

  // správne poradie
  pointer(byItem("1️⃣"));
  assert.ok(slots[0].classList.contains("filled"));
  assert.ok(byItem("1️⃣").classList.contains("dim"));
  assert.match(slots[0].innerHTML, /1️⃣/);
  pointer(byItem("1️⃣")); // už použité – ignoruje sa
  assert.ok(!slots[1].classList.contains("filled"));
  pointer(byItem("2️⃣"));
  pointer(byItem("3️⃣"));
  assert.ok(slots[2].classList.contains("filled"));
  assert.equal(ctx.Quiz.answered, true);
  assert.match(doc.getElementById("hint").textContent, /Správne! Hotovo\./);
  // bod sa nedáva, lebo bol pokus s chybou
  assert.equal(doc.getElementById("score").textContent, "0");
});

test("quiz: markCorrect / markWrong mimo klasických možností", () => {
  const ctx = loadShared(QUIZ_FILES, { lang: "cs", random: seeded(9) });
  mountQuiz(ctx, () => "x");
  const doc = ctx.document;
  ctx.Quiz.markWrong(null, { cs: "Špatně." });
  assert.equal(doc.getElementById("hint").textContent, "Špatně.");
  ctx.Quiz.markWrong(null);
  assert.equal(doc.getElementById("hint").textContent, "Zkus to znovu.");
  ctx.Quiz.markCorrect();
  assert.equal(doc.getElementById("score").textContent, "0", "po chybe bez bodu");
  assert.equal(doc.getElementById("hint").textContent, "✅ Správně!");
  assert.equal(ctx.Quiz.answered, true);
});

test("quiz: pick / shuffle / sample sú deterministické so seeded a zachovávajú prvky", () => {
  const ctx = loadShared(QUIZ_FILES, { lang: "sk", random: seeded(10) });
  const arr = [1, 2, 3, 4, 5, 6];
  const sh = ctx.Quiz.shuffle(arr);
  assert.deepEqual([...sh].sort(), arr);
  assert.deepEqual(arr, [1, 2, 3, 4, 5, 6], "shuffle nemá meniť pôvodné pole");
  assert.ok(arr.includes(ctx.Quiz.pick(arr)));
  const s = ctx.Quiz.sample(arr, 3, [1, 2]);
  assert.equal(s.length, 3);
  assert.ok(s.every(x => x >= 3));
});
