// Hry pre dvoch na kostre shared/duel.js: Spoj štyri, Hex, Bodky a čiarky,
// Obesenec, Wordle súboj. Testuje engine, bota a tok správ (bot aj sieť).
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const plain = x => JSON.parse(JSON.stringify(x));
const eq = (a, b, m) => assert.deepEqual(plain(a), plain(b), m);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function netGame(name, you, opts = {}) {
  const ctx = loadGame(name, opts);
  const sent = [];
  ctx.Net.send = m => sent.push(plain(m));
  ctx.Duel.start("net", you);
  return { ctx, sent };
}

// ---------- Duel kostra ----------
test("duel: lobby má bot aj sieť, tlačidlá vedú do hry a späť, preklady", () => {
  const ctx = loadGame("spojstyri");
  const doc = ctx.document;
  assert.ok(doc.getElementById("btnBot"));
  assert.ok(doc.getElementById("btnNet"));
  doc.getElementById("btnNet").click();
  assert.ok(!doc.getElementById("netBox").classList.contains("hidden"));
  assert.ok(!doc.getElementById("peerSetup").classList.contains("hidden"));
  doc.getElementById("btnBot").click();
  assert.equal(ctx.Duel.phase, "play");
  assert.equal(ctx.Duel.mode, "bot");
  assert.ok(doc.getElementById("lobby").classList.contains("hidden"));
  doc.getElementById("btnBack").click();
  assert.equal(ctx.Duel.phase, "lobby");
  assert.ok(!doc.getElementById("lobby").classList.contains("hidden"));
  for (const [k, v] of Object.entries(ctx.Duel.L)) for (const lang of ["sk", "cs", "en"]) assert.ok(v[lang], `Duel.${k}.${lang}`);
});

for (const g of ["spojstyri", "hex", "bodkyaciarky", "obesenec", "wordle"]) {
  test(`${g}: všetky texty majú sk, cs, en`, () => {
    const ctx = loadGame(g);
    for (const [k, v] of Object.entries(ctx.L)) for (const lang of ["sk", "cs", "en"]) assert.ok(v[lang], `${k}.${lang}`);
  });
}

// ---------- Spoj štyri ----------
test("spojstyri: žetón padá dole, štyri v rade vyhrávajú (vodorovne, šikmo), plná doska = remíza", () => {
  const ctx = loadGame("spojstyri");
  const s = ctx.newState();
  assert.ok(ctx.applyDrop(s, "p1", 3));
  assert.equal(s.cells[5][3], "p1");
  assert.ok(!ctx.applyDrop(s, "p1", 3), "p1 nie je na ťahu");
  assert.ok(ctx.applyDrop(s, "p2", 3));
  assert.equal(s.cells[4][3], "p2");
  // p1: 0,1,2 dole; p2 hore na 0,1,2 → p1 spojí štyri na 3? nie – (5,3) je p1: 0,1,2 + 3 = štyri
  for (const c of [0, 1, 2]) { ctx.applyDrop(s, "p1", c); ctx.applyDrop(s, "p2", c); }
  assert.equal(s.winner, "p1");
  assert.equal(s.line.length, 4);
  // šikmo
  const d = ctx.newState();
  const seq = [[0, "p1"], [1, "p2"], [1, "p1"], [2, "p2"], [2, "p1"], [3, "p2"], [2, "p1"], [3, "p2"], [3, "p1"], [6, "p2"], [3, "p1"]];
  for (const [c, p] of seq) assert.ok(ctx.applyDrop(d, p, c), `ťah ${p} ${c}`);
  assert.equal(d.winner, "p1");
  // plný stĺpec
  const f = ctx.newState();
  for (let i = 0; i < 6; i++) ctx.applyDrop(f, f.turn, 0);
  assert.ok(!ctx.canDrop(f, 0));
});

test("spojstyri: bot vyhrá, keď môže, a blokuje súperovu trojicu", () => {
  const ctx = loadGame("spojstyri");
  const s = ctx.newState();
  for (const c of [0, 6, 1, 6, 2, 5]) ctx.applyDrop(s, s.turn, c); // p1: 0,1,2; p2: 6,6,5; p1 na ťahu
  eq(ctx.botAction(s, "p1", seeded(1)), { type: "drop", c: 3 });
  const b = ctx.newState();
  for (const c of [0, 6, 1, 5, 2]) ctx.applyDrop(b, b.turn, c); // p1: 0,1,2 – p2 na ťahu musí blokovať
  eq(ctx.botAction(b, "p2", seeded(1)), { type: "drop", c: 3 });
});

test("spojstyri: UI proti botovi – klik na stĺpec, bot odpovie; sieť ako p2", async () => {
  const ctx = loadGame("spojstyri", { random: seeded(2) });
  const doc = ctx.document;
  doc.getElementById("btnBot").click();
  doc.getElementById("board").children[3].click();
  assert.equal(ctx.state.cells[5][3], "p1");
  await sleep(700);
  assert.equal(ctx.state.turn, "p1", "bot zahral");
  assert.equal(ctx.state.moves, 2);
  const { ctx: n, sent } = netGame("spojstyri", "p2");
  n.document.getElementById("board").children[0].click();
  assert.equal(n.state.moves, 0, "p2 nie je na ťahu");
  n.onRemote({ type: "drop", c: 2 });
  n.document.getElementById("board").children[0].click();
  eq(sent, [{ type: "drop", c: 0 }]);
});

// ---------- Hex ----------
test("hex: spojenie okrajov, susednosť šesťuholníkov, cudzí okraj nevyhráva", () => {
  const ctx = loadGame("hex");
  const s = ctx.newState();
  // p1 zvislá čiara v stĺpci 3 (hore→dole) vyhrá; p2 vypĺňa stĺpec 8 (nespojí vľavo–vpravo)
  for (let y = 0; y < 11; y++) { ctx.applyPut(s, "p1", 3, y); if (y < 10) ctx.applyPut(s, "p2", 8, y); }
  assert.equal(s.winner, "p1");
  assert.equal(s.path.length, 11);
  // šikmá susednosť: (x+1,y-1) je sused, (x+1,y+1) nie
  const d = ctx.newState();
  const cells = d.cells;
  cells[0][5] = "p1"; cells[1][4] = "p1"; cells[2][3] = "p1"; // (5,0),(4,1),(3,2) – cik-cak nadol
  assert.ok(!ctx.winPath(cells, "p1"));
  for (let y = 3; y < 11; y++) cells[y][3] = "p1";
  assert.ok(ctx.winPath(cells, "p1"), "cesta cez šikmých susedov");
  const e = ctx.newState();
  e.cells[0][0] = "p1"; e.cells[1][1] = "p1"; // (0,0) a (1,1) NIE sú susedia
  for (let y = 2; y < 11; y++) e.cells[y][1] = "p1";
  assert.ok(!ctx.winPath(e.cells, "p1"));
});

test("hex: bot hrá legálne a dohrá partiu, blokuje priamu hrozbu", () => {
  const ctx = loadGame("hex");
  const s = ctx.newState();
  const rng = seeded(3);
  let n = 0;
  while (!s.winner && n < 121) { const a = ctx.botAction(s, s.turn, rng); assert.ok(ctx.applyMsg(s, s.turn, a)); n++; }
  assert.ok(s.winner);
  // p1 má stĺpec 5 od y=0..9, chýba (5,10) alebo (4,10): bot p2 musí to isté políčko nebrať?
  // jednoduchšie: p1 chýba jediné políčko (5,10) a (4,10) je obsadené p2 → bot p2 obsadí (5,10)
  const b = ctx.newState();
  for (let y = 0; y < 10; y++) b.cells[y][5] = "p1";
  b.cells[10][4] = "p2"; b.cells[10][6] = "p2";
  b.turn = "p2";
  const a = ctx.botAction(b, "p2", seeded(1));
  eq([a.x, a.y], [5, 10]);
});

// ---------- Bodky a čiarky ----------
test("bodkyaciarky: uzavretý štvorec = bod + ťah znova, koniec podľa skóre", () => {
  const ctx = loadGame("bodkyaciarky");
  const s = ctx.newState();
  assert.ok(ctx.applyLine(s, "p1", "h", 0, 0)); assert.equal(s.turn, "p2");
  assert.ok(ctx.applyLine(s, "p2", "v", 0, 0)); assert.equal(s.turn, "p1");
  assert.ok(ctx.applyLine(s, "p1", "v", 0, 1)); assert.equal(s.turn, "p2");
  assert.ok(!ctx.applyLine(s, "p2", "v", 0, 1), "čiarka už je");
  assert.ok(ctx.applyLine(s, "p2", "h", 1, 0), "p2 uzavrie štvorec");
  assert.equal(s.boxes[0][0], "p2");
  assert.equal(s.score.p2, 1);
  assert.equal(s.turn, "p2", "po štvorci ťahá znova");
  assert.ok(s.extra);
  assert.ok(!ctx.applyLine(s, "p2", "h", 6, 0), "mimo mriežky");
  // dohraj všetko: každá voľná čiarka na ťahu
  while (!s.winner) { const [o, r, c] = ctx.freeLines(s)[0]; assert.ok(ctx.applyLine(s, s.turn, o, r, c)); }
  assert.equal(s.score.p1 + s.score.p2, 25);
  assert.ok(["p1", "p2", "draw"].includes(s.winner));
});

test("bodkyaciarky: bot uzatvára štvorce a nedáva tretiu stranu, kým má bezpečnú čiarku", () => {
  const ctx = loadGame("bodkyaciarky");
  const s = ctx.newState();
  ctx.applyLine(s, "p1", "h", 0, 0); ctx.applyLine(s, "p2", "v", 0, 0); ctx.applyLine(s, "p1", "v", 0, 1);
  const a = ctx.botAction(s, "p2", seeded(1));
  eq(a, { type: "line", o: "h", r: 1, c: 0 }, "uzavrie štvorec");
  const b = ctx.newState();
  ctx.applyLine(b, "p1", "h", 0, 0); ctx.applyLine(b, "p2", "h", 5, 4); ctx.applyLine(b, "p1", "v", 0, 0);
  for (let i = 0; i < 20; i++) {
    const m = ctx.botAction(b, "p2", seeded(i));
    const before = ctx.sides(b, 0, 0);
    assert.ok(!(m.o === "v" && m.r === 0 && m.c === 1) && !(m.o === "h" && m.r === 1 && m.c === 0), "nedá tretiu stranu");
    assert.equal(before, 2);
  }
  // celá partia bot vs bot
  const g = ctx.newState();
  const rng = seeded(7);
  let n = 0;
  while (!g.winner && n < 100) { const m = ctx.botAction(g, g.turn, rng); assert.ok(ctx.applyMsg(g, g.turn, m)); n++; }
  assert.ok(g.winner);
});

test("bodkyaciarky: bot proti človeku ťahá viackrát, keď uzatvára", async () => {
  const ctx = loadGame("bodkyaciarky", { random: seeded(5) });
  ctx.document.getElementById("btnBot").click();
  // človek daruje štvorec: 3 strany, bot uzavrie a potom ťahá ešte raz
  ctx.state.h[0][0] = "p1"; ctx.state.v[0][0] = "p1";
  ctx.onLine("v", 0, 1);
  assert.equal(ctx.state.turn, "p2");
  await sleep(700);
  assert.equal(ctx.state.boxes[0][0], "p2");
  assert.equal(ctx.state.turn, "p2", "po uzavretí bot ťahá znova (čaká na ďalší ťah)");
  await sleep(700);
  assert.equal(ctx.state.turn, "p1", "bot dohral svoj druhý ťah");
});

// ---------- Obesenec ----------
test("obesenec: kolo – odhalenie písmen, chyby, výhra a prehra, validácia slova", () => {
  const ctx = loadGame("obesenec");
  assert.ok(ctx.validWord("STROM"));
  assert.ok(ctx.validWord("ŽELEZNIČIAR"));
  assert.ok(!ctx.validWord("AB"));
  assert.ok(!ctx.validWord("SLOVO 1"));
  const r = ctx.newRound(0, "p1");
  assert.equal(r.setter, "p2");
  assert.equal(r.iSet, false);
  r.n = 5; r.shown = Array(5).fill(null);
  assert.ok(ctx.applyReveal(r, "O", [2, 4]));
  eq(r.shown, [null, null, "O", null, "O"]);
  assert.ok(!ctx.applyReveal(r, "O", [2, 4]), "opakované písmeno");
  assert.ok(ctx.applyReveal(r, "X", []));
  eq(r.wrong, ["X"]);
  for (const ch of "QWYZKL") ctx.applyReveal(r, ch, []);
  assert.ok(ctx.roundLost(r));
  const w = ctx.newRound(1, "p1");
  assert.equal(w.setter, "p1"); assert.equal(w.iSet, true);
  eq(ctx.positions("MAMA", "M"), [0, 2]);
});

test("obesenec: proti botovi – bot zadá slovo, človek háda, potom človek zadá a bot uhádne", async () => {
  const ctx = loadGame("obesenec", { random: seeded(3) });
  const doc = ctx.document;
  doc.getElementById("btnBot").click();
  await sleep(700);
  assert.ok(ctx.r.n >= 4, "bot poslal dĺžku slova");
  assert.ok(!doc.getElementById("kbd").classList.contains("hidden"));
  const word = ctx.botMem.word;
  // hádaj správne písmená slova → výhra kola
  for (const ch of new Set([...word])) { ctx.guess(ch); await sleep(400); }
  await sleep(500);
  assert.ok(ctx.r.over);
  assert.equal(ctx.r.won, true);
  assert.equal(ctx.score.p1, 1);
  await sleep(2600); // ďalšie kolo
  assert.equal(ctx.r.round, 1);
  assert.ok(ctx.r.iSet, "teraz zadávam ja");
  doc.getElementById("wordInput").value = "xy";
  ctx.setWord();
  assert.ok(doc.getElementById("hint").classList.contains("warn"));
  doc.getElementById("wordInput").value = "pes";
  ctx.setWord();
  assert.equal(ctx.r.word, "PES");
  // bot háda (900 ms na písmeno); do 30 pokusov musí skončiť
  for (let i = 0; i < 40 && !ctx.r.over; i++) await sleep(1000);
  assert.ok(ctx.r.over, "kolo skončilo");
  assert.ok(ctx.r.won === true || ctx.r.wrong.length >= 7);
});

test("obesenec: sieť – zadávajúci odpovedá reveal/end, hádajúci ich aplikuje", () => {
  const { ctx, sent } = netGame("obesenec", "p2"); // kolo 0: zadáva p2 = ja
  assert.ok(ctx.r.iSet);
  ctx.document.getElementById("wordInput").value = "DOM";
  ctx.setWord();
  eq(sent, [{ type: "word", n: 3 }]);
  ctx.onRemote({ type: "guess", ch: "o" });
  eq(sent[1], { type: "reveal", ch: "O", pos: [1] });
  ctx.onRemote({ type: "guess", ch: "D" });
  ctx.onRemote({ type: "guess", ch: "M" });
  eq(sent[sent.length - 1], { type: "end", won: true, word: "DOM" });
  assert.equal(ctx.score.p1, 1, "bod pre hádajúceho p1");
  // hádajúci
  const { ctx: g, sent: gs } = netGame("obesenec", "p1");
  g.onRemote({ type: "word", n: 4 });
  assert.equal(g.r.n, 4);
  g.guess("A");
  eq(gs, [{ type: "guess", ch: "A" }]);
  g.onRemote({ type: "reveal", ch: "A", pos: [1, 3] });
  eq(g.r.shown, [null, "A", null, "A"]);
  g.onRemote({ type: "end", won: false, word: "MAMA" });
  assert.equal(g.score.p2, 1);
  assert.equal(g.r.word, "MAMA");
});

// ---------- Wordle ----------
test("wordle: farby s opakovanými písmenami, konzistencia, zoznamy slov", () => {
  const ctx = loadGame("wordle");
  assert.equal(ctx.colorsOf("STROM", "STROM"), "ggggg");
  assert.equal(ctx.colorsOf("AAAAB", "ABCDE"), "gbbby");
  assert.equal(ctx.colorsOf("BANAN", "NABAB"), "ygygb");
  assert.ok(ctx.consistent("STROM", [{ word: "SALAT", colors: "gbbby" }]));
  assert.ok(!ctx.consistent("STROM", [{ word: "SALAT", colors: "gbbbb" }]));
  for (const lang of ["sk", "cs", "en"]) {
    assert.ok(ctx.WORDS[lang].length >= 70, lang);
    for (const w of ctx.WORDS[lang]) assert.match(w, /^[A-Z]{5}$/, w);
    assert.equal(new Set(ctx.WORDS[lang]).size, ctx.WORDS[lang].length, `${lang}: duplicity`);
  }
});

test("wordle: proti botovi – hostiteľ losuje, ja uhádnem na 1., bot dohrá, vyhodnotenie", async () => {
  const ctx = loadGame("wordle", { random: seeded(4) });
  const doc = ctx.document;
  doc.getElementById("btnBot").click();
  assert.ok(ctx.secret);
  for (const ch of "ABCD") ctx.onKey(ch);
  ctx.onKey("Enter");
  assert.ok(doc.getElementById("hint").textContent.length > 0, "krátke slovo");
  ctx.my.cur = "";
  for (const ch of ctx.secret) ctx.onKey(ch);
  ctx.onKey("Enter");
  assert.equal(ctx.my.done, 1);
  assert.equal(doc.getElementById("gridMe").children[0].children[0].className, "tile g");
  for (let i = 0; i < 20 && ctx.opp.done === null; i++) await sleep(1000);
  assert.ok(ctx.opp.done !== null, "bot skončil");
  assert.equal(ctx.Duel.phase, "over");
  assert.ok(ctx.opp.rows.length >= 1);
});

test("wordle: sieť ako p2 – slovo od hostiteľa, riadky súpera, remíza", () => {
  const { ctx, sent } = netGame("wordle", "p2");
  assert.equal(ctx.secret, null);
  ctx.onRemote({ type: "secret", w: "strom" });
  assert.equal(ctx.secret, "STROM");
  ctx.onRemote({ type: "row", c: "bbbyg" });
  assert.equal(ctx.opp.rows.length, 1);
  ctx.onRemote({ type: "row", c: "xxxxx" });
  assert.equal(ctx.opp.rows.length, 1, "neplatné farby sa ignorujú");
  for (const ch of "STROM") ctx.onKey(ch);
  ctx.onKey("Enter");
  eq(sent, [{ type: "row", c: "ggggg" }, { type: "done", n: 1 }]);
  ctx.onRemote({ type: "done", n: 1 });
  assert.equal(ctx.Duel.phase, "over");
  assert.equal(ctx.document.getElementById("winIco").textContent, "🤝");
});
