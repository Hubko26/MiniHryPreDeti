import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "lodicky";
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Hodnoty z vm kontextu majú iné prototypy – deepEqual porovnávame cez JSON.
const plain = x => JSON.parse(JSON.stringify(x));
const eq = (a, b, m) => assert.deepEqual(plain(a), plain(b), m);

test("flotila: 10 lodí, 34 políčok, tvary podľa predlohy", () => {
  const ctx = loadGame(GAME);
  const f = ctx.newFleet();
  assert.equal(f.length, 10);
  assert.equal(f.reduce((s, p) => s + p.cells.length, 0), 34);
  const counts = {};
  for (const p of f) counts[p.shape] = (counts[p.shape] || 0) + 1;
  eq(counts, { s1: 3, s3: 3, t4: 2, l6: 1, b8: 1 });
  assert.ok(f.every(p => p.x === null && p.y === null), "na začiatku sú všetky v tray");
});

test("otočenie: 4× o 90° = pôvodný tvar, T sa otáča správne", () => {
  const ctx = loadGame(GAME);
  const t = ctx.SHAPES.t4;
  let c = t;
  for (let i = 0; i < 4; i++) c = ctx.rotateCells(c);
  eq(c, ctx.normalize(t));
  const r = ctx.rotateCells(t);
  eq(r, [[0, 0], [0, 1], [1, 1], [0, 2]]);
  eq(ctx.bounds(r), { w: 2, h: 3 });
  eq(ctx.bounds(ctx.SHAPES.b8), { w: 6, h: 2 });
});

test("canPlace: mimo mriežky, prekrytie a dotyk (aj šikmý) sú neplatné", () => {
  const ctx = loadGame(GAME);
  const f = ctx.newFleet();
  const big = f.find(p => p.shape === "b8");
  const one = f.find(p => p.shape === "s1");
  assert.ok(ctx.canPlace(f, big, 4, 8));
  assert.ok(!ctx.canPlace(f, big, 5, 8), "presahuje vpravo");
  assert.ok(!ctx.canPlace(f, big, 0, 9), "presahuje dole");
  assert.ok(!ctx.canPlace(f, big, -1, 0));
  big.x = 0; big.y = 0;
  assert.ok(!ctx.canPlace(f, one, 1, 0), "prekrytie s vrchným políčkom veľkej lode");
  assert.ok(!ctx.canPlace(f, one, 0, 0), "diera v tvare sa dotýka lode");
  assert.ok(!ctx.canPlace(f, one, 6, 2), "šikmý dotyk s rohom lode");
  assert.ok(!ctx.canPlace(f, one, 3, 2), "dotyk zospodu");
  assert.ok(ctx.canPlace(f, one, 7, 2), "o políčko ďalej je voda – v poriadku");
  assert.ok(ctx.canPlace(f, one, 0, 3), "o riadok nižšie je voda – v poriadku");
  assert.ok(ctx.canPlace(f, big, 0, 0), "loď sa nedotýka sama seba");
});

test("randomFleet: deterministické so seedom, všetko položené bez prekrytia", () => {
  const ctx = loadGame(GAME);
  for (const seed of [1, 2, 3, 42]) {
    const f = ctx.newFleet();
    assert.ok(ctx.randomFleet(f, seeded(seed)));
    assert.ok(ctx.allPlaced(f));
    const seen = new Set();
    for (const p of f) for (const [x, y] of ctx.absCells(p)) {
      assert.ok(x >= 0 && y >= 0 && x < 10 && y < 10);
      assert.ok(!seen.has(`${x},${y}`), "prekrytie");
      seen.add(`${x},${y}`);
    }
    assert.equal(seen.size, 34);
    // žiadne dve lode sa nedotýkajú ani šikmo
    for (const p of f) for (const q of f) if (p !== q) {
      for (const [ax, ay] of ctx.absCells(p)) for (const [bx, by] of ctx.absCells(q)) {
        assert.ok(Math.max(Math.abs(ax - bx), Math.abs(ay - by)) > 1, `lode ${p.id} a ${q.id} sa dotýkajú`);
      }
    }
    const g = ctx.newFleet();
    ctx.randomFleet(g, seeded(seed));
    eq(g.map(p => [p.x, p.y, p.cells]), f.map(p => [p.x, p.y, p.cells]), "rovnaký seed = rovnaké rozmiestnenie");
  }
});

test("shoot: vedľa / zásah / potopenie / koniec, opakovaný výstrel = null", () => {
  const ctx = loadGame(GAME);
  const f = ctx.newFleet();
  // len jedna 1×1 loď na [0,0] a jedna 1×3 na [5,5]–[7,5]; ostatné nepoložené sa ignorujú
  const one = f.find(p => p.shape === "s1"); one.x = 0; one.y = 0;
  const three = f.find(p => p.shape === "s3"); three.x = 5; three.y = 5;
  const b = ctx.makeBoard(f);
  assert.equal(b.ships.length, 2);
  eq(ctx.shoot(b, 3, 3), { hit: false, sunk: null, over: false });
  assert.equal(ctx.shoot(b, 3, 3), null);
  eq(ctx.shoot(b, 5, 5), { hit: true, sunk: null, over: false });
  eq(ctx.shoot(b, 6, 5), { hit: true, sunk: null, over: false });
  eq(ctx.shoot(b, 7, 5), { hit: true, sunk: [[5, 5], [6, 5], [7, 5]], over: false });
  eq(ctx.shoot(b, 0, 0), { hit: true, sunk: [[0, 0]], over: true });
});

test("bot: strieľa len na voľné políčka, po zásahu na susedov, potopí flotilu do 100 výstrelov", () => {
  const ctx = loadGame(GAME);
  const rng = seeded(7);
  const f = ctx.newFleet();
  ctx.randomFleet(f, rng);
  const board = ctx.makeBoard(f);
  const bot = { shots: new Set(), pending: [] };
  let shots = 0, over = false;
  while (!over && shots < 100) {
    const c = ctx.botPick(bot, rng);
    assert.ok(c, "bot nemá kam strieľať");
    assert.ok(!bot.shots.has(`${c[0]},${c[1]}`), "bot strieľal 2× na to isté");
    if (bot.pending.length) {
      const near = bot.pending.some(([x, y]) => Math.abs(x - c[0]) + Math.abs(y - c[1]) === 1 || x === c[0] || y === c[1]);
      assert.ok(near, "po zásahu má strieľať do okolia");
    }
    const res = ctx.shoot(board, c[0], c[1]);
    ctx.botLearn(bot, { x: c[0], y: c[1], ...res });
    shots++;
    over = res.over;
  }
  assert.ok(over, `flotila nepotopená po ${shots} výstreloch`);
  assert.equal(bot.pending.length, 0);
});

test("hra proti počítaču: rozmiestnenie, hotovo, streľba, striedanie ťahov, výhra", async () => {
  const ctx = loadGame(GAME, { random: seeded(3) });
  ctx.BOT_DELAY = 5; ctx.BOT_REPLY = 5; // v teste nečakáme na animácie
  const doc = ctx.document;
  doc.getElementById("btnBot").click();
  assert.equal(ctx.phase, "place");
  assert.equal(doc.querySelectorAll("#tray .piece").length, 10);
  assert.equal(doc.getElementById("btnReady").disabled, true);

  // ťuknutie bez pohybu = otočenie lode v tray
  const t4 = ctx.fleet.find(p => p.shape === "t4");
  const before = JSON.stringify(t4.cells);
  assert.ok(ctx.rotatePiece(t4));
  assert.notEqual(JSON.stringify(t4.cells), before);

  // pustenie lode mimo dosky → ostáva v tray; na dosku (mock rect 0..100, cell 10) → položená
  assert.equal(ctx.dropPiece(t4, 500, 500), false);
  assert.equal(t4.x, null);
  assert.equal(ctx.dropPiece(t4, 3, 12), true); // zaokrúhlenie na políčko [0,1]
  eq([t4.x, t4.y], [0, 1]);
  assert.equal(doc.querySelectorAll("#myShips .piece").length, 1);
  // druhá loď na to isté miesto → neplatné, späť do tray
  const t4b = ctx.fleet.find(p => p.shape === "t4" && p !== t4);
  assert.equal(ctx.dropPiece(t4b, 0, 10), false);
  assert.equal(t4b.x, null);

  doc.getElementById("btnRandom").click();
  assert.ok(ctx.allPlaced(ctx.fleet));
  assert.equal(doc.querySelectorAll("#tray .piece").length, 0);
  assert.equal(doc.querySelectorAll("#myShips .piece").length, 10);
  assert.equal(doc.getElementById("btnReady").disabled, false);

  doc.getElementById("btnReady").click();
  assert.equal(ctx.phase, "battle", "bot je hneď pripravený");
  assert.equal(ctx.turn, "p1");

  // strieľam na všetky políčka bota v poradí – bot medzitým strieľa na mňa
  const botCells = new Set(ctx.bot.board.ships.flat().map(([x, y]) => `${x},${y}`));
  let mine = 0, lost = false;
  for (let y = 0; y < 10 && ctx.phase === "battle"; y++) for (let x = 0; x < 10 && ctx.phase === "battle"; x++) {
    // počkaj, kým som na ťahu (bot má oneskorenia BOT_DELAY + BOT_REPLY)
    for (let i = 0; i < 200 && ctx.turn !== "p1" && ctx.phase === "battle"; i++) await sleep(5);
    if (ctx.phase !== "battle") break;
    const cell = doc.getElementById("oppGrid").children[y * 10 + x];
    cell.click();
    assert.equal(ctx.turn, null, "po výstrele sa čaká na odpoveď");
    cell.click(); // dvojklik sa ignoruje
    await sleep(20);
    assert.equal(ctx.myShots.get(`${x},${y}`), botCells.has(`${x},${y}`));
    mine++;
  }
  assert.equal(ctx.phase, "over");
  assert.ok(doc.getElementById("winTxt").textContent.length > 0);
  // spočítam, koľko mojich políčok bot trafil – ak hra skončila mojou výhrou, ešte nie sú všetky
  const myHits = [...ctx.myBoard.shots].filter(k => ctx.myBoard.ships.flat().some(([x, y]) => `${x},${y}` === k)).length;
  lost = myHits === 34;
  const won = [...ctx.myShots.values()].filter(Boolean).length === 34;
  assert.ok(won !== lost, "práve jeden vyhral");
  assert.equal(doc.getElementById("winIco").textContent, won ? "🏆" : "🌊");
});

test("sieťový protokol: ready, fire, result cez onRemote", () => {
  const ctx = loadGame(GAME, { random: seeded(5) });
  const sent = [];
  ctx.Net.send = m => sent.push(m);
  ctx.startGame("net", "p2");
  assert.equal(ctx.phase, "place");
  ctx.randomFleet(ctx.fleet, seeded(9));
  ctx.renderFleet();
  ctx.ready();
  eq(sent, [{ type: "ready" }]);
  assert.equal(ctx.phase, "place", "súper ešte nie je pripravený");
  ctx.onRemote({ type: "ready" });
  assert.equal(ctx.phase, "battle");
  assert.equal(ctx.turn, "p1", "začína p1 – teda súper");
  assert.equal(ctx.fire(0, 0), false, "nie som na ťahu");

  // súper strieľa na moju loď
  const [sx, sy] = ctx.myBoard.ships[0][0];
  ctx.onRemote({ type: "fire", x: sx, y: sy });
  const res = sent[sent.length - 1];
  assert.equal(res.type, "result");
  assert.equal(res.hit, true);
  if (res.sunk) assert.equal(ctx.document.querySelectorAll("#myShips .piece.sunk").length, 1, "potopená vlastná loď zošedne");
  assert.equal(ctx.turn, "p1", "po zásahu strieľa súper znova");
  // súper minie
  let mx = 0, my = 0;
  while (ctx.myBoard.ships.flat().some(([x, y]) => x === mx && y === my)) mx++;
  ctx.onRemote({ type: "fire", x: mx, y: my });
  assert.equal(sent[sent.length - 1].hit, false);
  assert.equal(ctx.turn, "p2", "po minutí som na ťahu ja");
  assert.equal(ctx.document.querySelectorAll("#myMarks .mark").length, 2);

  // môj výstrel + odpoveď
  assert.ok(ctx.fire(4, 4));
  eq(sent[sent.length - 1], { type: "fire", x: 4, y: 4 });
  assert.equal(ctx.fire(5, 5), false, "čakám na odpoveď");
  ctx.onRemote({ type: "result", x: 4, y: 4, hit: true, sunk: [[4, 4]], over: false });
  assert.equal(ctx.turn, "p2");
  assert.equal(ctx.document.querySelectorAll("#oppShips .piece.sunk").length, 1);
  ctx.onRemote({ type: "result", x: 4, y: 5, hit: false, sunk: null, over: false });
  assert.equal(ctx.turn, "p1");
  // výhra
  ctx.turn = "p2";
  ctx.fire(6, 6);
  ctx.onRemote({ type: "result", x: 6, y: 6, hit: true, sunk: null, over: true });
  assert.equal(ctx.phase, "over");
  assert.equal(ctx.document.getElementById("winIco").textContent, "🏆");
});

test("preklady: všetky texty majú sk, cs, en", () => {
  const ctx = loadGame(GAME);
  for (const [k, v] of Object.entries(ctx.L)) {
    for (const lang of ["sk", "cs", "en"]) assert.ok(typeof v[lang] === "string" && v[lang], `${k}.${lang}`);
  }
  const en = loadGame(GAME, { lang: "en" });
  assert.equal(en.document.getElementById("tMine").textContent, "My ships");
});
