import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "pixel";
const DIM = { 1: 8, 2: 10, 3: 12 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cellAt = (ctx, x, y) => ctx.gridEl.children[y * ctx.art.rows.length + x];

test("ARTS: štvorcové riadky s rozmerom podľa levelu, každá číslica má farbu, každá farba sa použije", () => {
  const ctx = loadGame(GAME, { random: seeded(1) });
  for (const a of ctx.ARTS) {
    const n = DIM[a.level];
    assert.ok(n, `${a.name.sk}: neznámy level ${a.level}`);
    assert.equal(a.rows.length, n, `${a.name.sk}: počet riadkov`);
    const used = new Set();
    for (const r of a.rows) {
      assert.equal(r.length, n, `${a.name.sk}: dĺžka riadku "${r}"`);
      for (const ch of r) {
        assert.match(ch, /^[0-9]$/);
        if (ch !== "0") { assert.ok(a.colors[ch], `${a.name.sk}: číslica ${ch} nemá farbu`); used.add(ch); }
      }
    }
    for (const k of Object.keys(a.colors)) assert.ok(used.has(k), `${a.name.sk}: farba ${k} sa nepoužíva`);
    for (const c of Object.values(a.colors)) assert.match(c, /^#[0-9a-f]{6}$/i);
    assert.ok(a.ico && a.name.sk && a.name.cs && a.name.en);
  }
  for (const lv of [1, 2, 3]) assert.ok(ctx.ARTS.filter(a => a.level === lv).length >= 2, `L${lv}: aspoň 2 obrázky (striedanie)`);
});

test("newGame: mriežka n×n, remaining podľa číslic, obrázok podľa levelu a nie ten istý dvakrát", () => {
  for (const lv of [1, 2, 3]) {
    const ctx = loadGame(GAME, { random: seeded(lv) });
    ctx.level = lv; ctx.newGame();
    const n = DIM[lv];
    assert.equal(ctx.art.level, lv);
    assert.equal(ctx.gridEl.children.length, n * n);
    const expected = {};
    for (const r of ctx.art.rows) for (const ch of r) if (ch !== "0") expected[ch] = (expected[ch] || 0) + 1;
    assert.deepEqual({ ...ctx.remaining }, expected);
    assert.equal(ctx.gridEl.querySelectorAll(".px.blank").length, n * n - Object.values(expected).reduce((a, b) => a + b, 0));
    assert.equal(ctx.selected, Object.keys(ctx.art.colors)[0]);
    assert.equal(ctx.document.querySelectorAll("#palette button").length, Object.keys(ctx.art.colors).length);
    const prev = ctx.art;
    ctx.newGame();
    assert.notEqual(ctx.art, prev);
  }
});

test("paint(): správna farba vyplní a zníži remaining, nesprávna nie, prázdne a vyplnené sa ignorujú", () => {
  const ctx = loadGame(GAME, { random: seeded(2) });
  ctx.level = 2; ctx.newGame();
  const rows = ctx.art.rows;
  const keys = Object.keys(ctx.art.colors);
  // políčko s číslicou, ktorá NIE je prvá zvolená
  let x, y;
  outer: for (y = 0; y < rows.length; y++) for (x = 0; x < rows.length; x++) if (rows[y][x] !== "0" && rows[y][x] !== keys[0]) break outer;
  const ch = rows[y][x];
  const cell = cellAt(ctx, x, y);
  const before = { ...ctx.remaining };
  ctx.paint(cell);
  assert.equal(ctx.filled[y][x], false);
  assert.ok(cell.classList.contains("shake"));
  assert.ok(!cell.classList.contains("filled"));
  assert.deepEqual({ ...ctx.remaining }, before);

  ctx.selected = ch;
  ctx.paint(cell);
  assert.equal(ctx.filled[y][x], true);
  assert.ok(cell.classList.contains("filled"));
  assert.equal(cell.style.background, ctx.art.colors[ch]);
  assert.equal(ctx.remaining[ch], before[ch] - 1);
  ctx.paint(cell);
  assert.equal(ctx.remaining[ch], before[ch] - 1, "už vyplnené políčko sa nepočíta znova");

  const blank = ctx.gridEl.querySelector(".px.blank");
  if (blank) { ctx.paint(blank); assert.ok(!blank.classList.contains("filled")); }
  ctx.paint(null);
  assert.match(ctx.statusEl.textContent, /^Ešte \d+ políč/);
});

test("vyplnenie všetkých políčok → výhra, remaining na nule, paleta označí hotové farby", async () => {
  const ctx = loadGame(GAME, { random: seeded(3) });
  ctx.level = 1; ctx.newGame();
  const rows = ctx.art.rows;
  const total = Object.values(ctx.remaining).reduce((a, b) => a + b, 0);
  let painted = 0;
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows.length; x++) {
    const ch = rows[y][x];
    if (ch === "0") continue;
    ctx.selected = ch;
    ctx.paint(cellAt(ctx, x, y));
    painted++;
    const left = Object.values(ctx.remaining).reduce((a, b) => a + b, 0);
    assert.equal(left, total - painted);
  }
  assert.ok(Object.values(ctx.remaining).every(v => v === 0));
  assert.ok(ctx.gridEl.classList.contains("done"));
  assert.equal(ctx.statusEl.textContent, "Hotovo!");
  assert.equal(ctx.document.getElementById("winIco").textContent, ctx.art.ico);
  assert.equal(ctx.document.getElementById("winTxt").textContent, `Je to ${ctx.art.name.sk}!`);
  assert.ok(ctx.document.querySelectorAll("#palette button").every(b => b.classList.contains("finished")));
  await sleep(650);
  assert.ok(!ctx.winEl.classList.contains("hidden"));
});

test("ťuk na mriežku maľuje cez e.target; tlačidlo palety mení selected", () => {
  const ctx = loadGame(GAME, { random: seeded(5) });
  const rows = ctx.art.rows;
  let x, y;
  outer: for (y = 0; y < rows.length; y++) for (x = 0; x < rows.length; x++) if (rows[y][x] === ctx.selected) break outer;
  const cell = cellAt(ctx, x, y);
  cell.dispatchEvent({ type: "pointerdown", preventDefault() {}, target: cell });
  assert.equal(ctx.filled[y][x], true);
  assert.equal(ctx.painting, true);
  ctx.document.dispatchEvent({ type: "pointerup" });
  assert.equal(ctx.painting, false);
  const btns = ctx.document.querySelectorAll("#palette button");
  btns[btns.length - 1].dispatchEvent({ type: "pointerdown", preventDefault() {} });
  assert.equal(ctx.selected, Object.keys(ctx.art.colors).at(-1));
});

test("lokalizácia: remainingText tvary a EN člen a/an", () => {
  const sk = loadGame(GAME, { random: seeded(1) });
  assert.equal(sk.remainingText(1), "Ešte 1 políčko.");
  assert.equal(sk.remainingText(3), "Ešte 3 políčka.");
  assert.equal(sk.remainingText(7), "Ešte 7 políčok.");
  const cs = loadGame(GAME, { lang: "cs", random: seeded(1) });
  assert.equal(cs.remainingText(5), "Ještě 5 políček.");
  const en = loadGame(GAME, { lang: "en", random: seeded(1) });
  assert.equal(en.remainingText(1), "1 square left.");
  assert.equal(en.itIsText({ en: "apple" }), "It's an apple!");
  assert.equal(en.itIsText({ en: "heart" }), "It's a heart!");
  assert.match(en.document.getElementById("title").textContent, /Pixel colouring/);
});
