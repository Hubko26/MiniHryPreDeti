import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "quoridor";
const plain = x => JSON.parse(JSON.stringify(x));
const eq = (a, b, m) => assert.deepEqual(plain(a), plain(b), m);
const sorted = a => plain(a).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

test("nový stav: figúrky na štarte, 10 stien, p1 začína", () => {
  const ctx = loadGame(GAME);
  const s = ctx.newState();
  eq(s.pawns, { p1: [4, 8], p2: [4, 0] });
  eq(s.left, { p1: 10, p2: 10 });
  assert.equal(s.turn, "p1");
  assert.equal(ctx.pathLen(s.walls, 4, 8, 0), 8);
});

test("kroky: zo štartu 3 smery, stena blokuje, preskok súpera, šikmo pri stene za súperom", () => {
  const ctx = loadGame(GAME);
  const s = ctx.newState();
  eq(sorted(ctx.pawnMoves(s, "p1")), [[3, 8], [4, 7], [5, 8]]);
  // vodorovná stena nad p1 (medzi riadkami 7 a 8, políčka x=4,5)
  s.walls.add("h:4,7");
  eq(sorted(ctx.pawnMoves(s, "p1")), [[3, 8], [5, 8]]);
  s.walls.delete("h:4,7");
  // súper priamo nad p1 → preskok
  s.pawns.p2 = [4, 7];
  eq(sorted(ctx.pawnMoves(s, "p1")), [[3, 8], [4, 6], [5, 8]]);
  // za súperom stena → šikmo vedľa súpera
  s.walls.add("h:4,6");
  eq(sorted(ctx.pawnMoves(s, "p1")), [[3, 7], [3, 8], [5, 7], [5, 8]]);
  // súper na okraji – preskok mimo dosky nejde, ide sa šikmo
  const s2 = ctx.newState();
  s2.pawns.p1 = [4, 1];
  eq(sorted(ctx.pawnMoves(s2, "p1")), [[3, 0], [3, 1], [5, 0], [5, 1], [4, 2]].sort((p, q) => p[0] - q[0] || p[1] - q[1]));
});

test("steny: prekrytie, kríženie, zablokovanie cesty, počet stien", () => {
  const ctx = loadGame(GAME);
  const s = ctx.newState();
  assert.equal(ctx.wallProblem(s, "p1", "h", 0, 0), null);
  assert.ok(ctx.applyWall(s, "p1", "h", 0, 0));
  assert.equal(s.left.p1, 9);
  assert.equal(s.turn, "p2");
  assert.equal(ctx.wallProblem(s, "p2", "h", 1, 0), "overlap", "prekrytie s h:0,0");
  assert.equal(ctx.wallProblem(s, "p2", "v", 0, 0), "overlap", "kríženie v strede steny");
  assert.equal(ctx.wallProblem(s, "p2", "h", 2, 0), null, "hneď vedľa je v poriadku");
  assert.equal(ctx.wallProblem(s, "p2", "h", 8, 0), "range");
  // zablokovanie: rad stien cez dosku, jediná cesta vedie cez (7,5)→(8,5)→(8,4)
  const b = ctx.newState();
  for (const x of [0, 2, 4, 6]) b.walls.add(`h:${x},4`); // stĺpce 0..7 zavreté medzi riadkami 4 a 5
  b.walls.add("h:7,5"); // (7,6)→(7,5) a (8,6)→(8,5) zavreté – do (7,5) sa dá už len z (6,5)
  assert.equal(ctx.pathLen(b.walls, 4, 8, 0), 12);
  assert.equal(ctx.wallProblem(b, "p1", "v", 6, 5), "blocks", "posledná medzera by zavrela cestu");
  assert.ok(!ctx.applyWall(b, "p1", "v", 6, 5));
  assert.equal(ctx.wallProblem(b, "p1", "v", 6, 6), null, "o riadok nižšie cesta ostáva");
  b.left.p1 = 0;
  assert.equal(ctx.wallProblem(b, "p1", "h", 0, 0), "none");
});

test("applyMove/applyMsg: len na ťahu, len legálne, výhra na cieľovom rade", () => {
  const ctx = loadGame(GAME);
  const s = ctx.newState();
  assert.ok(!ctx.applyMove(s, "p2", 4, 1), "p2 nie je na ťahu");
  assert.ok(!ctx.applyMove(s, "p1", 4, 6), "dva kroky naraz");
  assert.ok(ctx.applyMsg(s, "p1", { type: "move", x: "4", y: "7" }));
  assert.equal(s.turn, "p2");
  s.pawns.p2 = [0, 7]; s.turn = "p2";
  assert.ok(ctx.applyMsg(s, "p2", { type: "move", x: 0, y: 8 }));
  assert.equal(s.winner, "p2");
  assert.ok(!ctx.applyMove(s, "p1", 4, 6), "po výhre sa nehrá");
});

test("bot: vždy legálny ťah, dohrá partiu proti sebe do 200 ťahov", () => {
  const ctx = loadGame(GAME);
  for (const seed of [1, 2, 3]) {
    const rng = seeded(seed);
    const s = ctx.newState();
    let n = 0, walls = 0;
    while (!s.winner && n < 200) {
      const p = s.turn;
      const a = ctx.botAction(s, p, rng);
      assert.ok(a, "bot nemá ťah");
      if (a.type === "wall") walls++;
      assert.ok(ctx.applyMsg(s, p, a), `nelegálny ťah bota: ${JSON.stringify(a)}`);
      n++;
    }
    assert.ok(s.winner, `seed ${seed}: partia neskončila`);
    assert.ok(s.left.p1 >= 0 && s.left.p2 >= 0);
  }
});

test("bot ide cez cieľ, keď je o krok od neho", () => {
  const ctx = loadGame(GAME);
  const s = ctx.newState();
  s.pawns.p2 = [2, 7]; s.turn = "p2";
  eq(ctx.botAction(s, "p2"), { type: "move", x: 2, y: 8 });
});

test("UI proti počítaču: kliknutie na políčko = krok, stena na dva kliky, bot odpovie", async () => {
  const ctx = loadGame(GAME, { random: seeded(4) });
  const doc = ctx.document;
  doc.getElementById("btnBot").click();
  assert.equal(ctx.Duel.phase, "play");
  assert.equal(ctx.me, "p1");
  const cells = doc.getElementById("cells").children;
  assert.equal(cells.length, 81);
  assert.equal(cells.filter(c => c.classList.contains("can")).length, 3);
  // krok hore
  cells[7 * 9 + 4].click();
  eq(ctx.state.pawns.p1, [4, 7]);
  assert.equal(ctx.state.turn, "p2");
  await sleep(700);
  assert.equal(ctx.state.turn, "p1", "bot zahral");
  // stena: prvý klik = čakajúca, druhý = postavená
  const slot = doc.getElementById("slots").children.find(s => s.dataset.o === "h" && s.dataset.x === "0" && s.dataset.y === "0");
  slot.click();
  assert.ok(ctx.pending);
  assert.equal(ctx.state.walls.size <= 1, true);
  assert.equal(doc.getElementById("walls").querySelectorAll(".wall.pending").length, 1);
  slot.click();
  assert.equal(ctx.pending, null);
  assert.ok(ctx.state.walls.has("h:0,0"));
  assert.equal(doc.getElementById("myWalls").textContent, "9");
  assert.equal(ctx.state.turn, "p2");
  await sleep(700);
  assert.equal(ctx.state.turn, "p1");
  // neplatná stena – varovanie, nič sa nepostaví
  const bad = doc.getElementById("slots").children.find(s => s.dataset.o === "h" && s.dataset.x === "1" && s.dataset.y === "0");
  bad.click();
  assert.ok(doc.getElementById("hint").classList.contains("warn"));
  assert.equal(ctx.pending, null);
});

test("sieť ako p2: otočená doska, ťah súpera cez onRemote, vlastný ťah odíde v absolútnych súradniciach", () => {
  const ctx = loadGame(GAME, { random: seeded(5) });
  const sent = [];
  ctx.Net.send = m => sent.push(m);
  ctx.Duel.start("net", "p2");
  assert.equal(ctx.flip, true);
  const doc = ctx.document;
  const cells = doc.getElementById("cells").children;
  assert.equal(cells.filter(c => c.classList.contains("can")).length, 0, "p1 je na ťahu");
  ctx.onRemote({ type: "move", x: 4, y: 7 });
  eq(ctx.state.pawns.p1, [4, 7]);
  assert.equal(ctx.state.turn, "p2");
  // p2 je zobrazený dole (riadok 8), jeho krok „hore" = absolútne y=1
  cells[7 * 9 + 4].click();
  eq(ctx.state.pawns.p2, [4, 1]);
  eq(sent, [{ type: "move", x: 4, y: 1 }]);
  // neplatný ťah súpera sa ignoruje
  ctx.onRemote({ type: "move", x: 0, y: 0 });
  eq(ctx.state.pawns.p1, [4, 7]);
  // súper vyhrá
  ctx.state.pawns.p1 = [0, 1]; ctx.state.turn = "p1";
  ctx.onRemote({ type: "move", x: 0, y: 0 });
  assert.equal(ctx.Duel.phase, "over");
  assert.equal(doc.getElementById("winIco").textContent, "😅");
});

test("preklady: všetky texty majú sk, cs, en", () => {
  const ctx = loadGame(GAME);
  for (const [k, v] of Object.entries(ctx.L)) for (const lang of ["sk", "cs", "en"]) assert.ok(v[lang], `${k}.${lang}`);
  for (const [k, v] of Object.entries(ctx.Duel.L)) for (const lang of ["sk", "cs", "en"]) assert.ok(v[lang], `Duel.${k}.${lang}`);
});
