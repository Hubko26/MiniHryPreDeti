// Quoridor pre dvoch – doska 9×9, každý má 10 stien. Cieľ: dostať figúrku na
// protiľahlý rad. Ťah = krok figúrkou ALEBO postavenie steny (2 políčka dlhá),
// stena nesmie súperovi (ani tebe) úplne zablokovať cestu.
// Súperovu figúrku možno preskočiť; ak je za ňou stena, ide sa šikmo.
//
// Sieťový protokol (obaja aplikujú rovnaký deterministický engine):
//   { type: "move", x, y }            – krok figúrky na políčko
//   { type: "wall", o: "h"|"v", x, y } – stena; h = vodorovná pod políčkami
//                                        (x,y),(x+1,y); v = zvislá vpravo od (x,y),(x,y+1)
// Súradnice sú vždy v „absolútnej" doske (p1 štartuje dole y=8, ide na y=0;
// p2 hore y=0, ide na y=8). Hráč p2 vidí dosku otočenú, aby mal seba dole.

const L = {
  title: { sk: "🧱 Quoridor", cs: "🧱 Quoridor", en: "🧱 Quoridor" },
  intro: { sk: "Dostaň figúrku na druhú stranu skôr než súper.", cs: "Dostaň figurku na druhou stranu dřív než soupeř.", en: "Get your pawn to the other side before your opponent." },
  rules: {
    sk: "V ťahu buď posunieš figúrku o jedno políčko, alebo postavíš stenu (máš ich 10). Stena nesmie nikomu úplne zavrieť cestu. Súpera môžeš preskočiť.",
    cs: "V tahu buď posuneš figurku o jedno políčko, nebo postavíš zeď (máš jich 10). Zeď nesmí nikomu úplně zavřít cestu. Soupeře můžeš přeskočit.",
    en: "On your turn either move your pawn one square or place a wall (you have 10). A wall may never completely block anyone's path. You can jump over the opponent.",
  },
  yourTurn: { sk: "Si na ťahu: krok alebo stena.", cs: "Jsi na tahu: krok nebo zeď.", en: "Your turn: move or place a wall." },
  oppTurn: { sk: "Ťahá súper…", cs: "Táhne soupeř…", en: "Opponent's turn…" },
  hintMove: { sk: "Ťukni na zvýraznené políčko = krok. Ťukni do medzery medzi políčkami = stena (druhé ťuknutie potvrdí).", cs: "Ťukni na zvýrazněné políčko = krok. Ťukni do mezery mezi políčky = zeď (druhé ťuknutí potvrdí).", en: "Tap a highlighted square to move. Tap a gap between squares to place a wall (tap again to confirm)." },
  hintConfirm: { sk: "Ťukni ešte raz na stenu pre potvrdenie, alebo vyber iné miesto.", cs: "Ťukni ještě jednou na zeď pro potvrzení, nebo vyber jiné místo.", en: "Tap the wall again to confirm, or pick another spot." },
  wallBlocks: { sk: "Táto stena by úplne zavrela cestu – nedá sa.", cs: "Tato zeď by úplně zavřela cestu – nejde to.", en: "That wall would completely block a path – not allowed." },
  wallOverlap: { sk: "Tu už stena je.", cs: "Tady už zeď je.", en: "There is already a wall here." },
  noWalls: { sk: "Nemáš už žiadne steny.", cs: "Nemáš už žádné zdi.", en: "You have no walls left." },
  win: { sk: "Vyhral si! Došiel si na druhú stranu. 🏆", cs: "Vyhrál jsi! Došel jsi na druhou stranu. 🏆", en: "You win! You reached the other side. 🏆" },
  lose: { sk: "Súper došiel na druhú stranu prvý.", cs: "Soupeř došel na druhou stranu první.", en: "The opponent reached the other side first." },
};

// ---------- Engine (čistý, bez DOM) ----------
const N = 9;
const WALLS = 10;
const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];

function newState() {
  return { pawns: { p1: [4, 8], p2: [4, 0] }, walls: new Set(), left: { p1: WALLS, p2: WALLS }, turn: "p1", winner: null, last: null };
}
function goalRow(p) { return p === "p1" ? 0 : N - 1; }
function other(p) { return p === "p1" ? "p2" : "p1"; }
function inside(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }

// Je medzi políčkom (x,y) a susedom (x+dx, y+dy) stena?
function blocked(walls, x, y, dx, dy) {
  if (dy === 1) return walls.has(`h:${x},${y}`) || walls.has(`h:${x - 1},${y}`);
  if (dy === -1) return walls.has(`h:${x},${y - 1}`) || walls.has(`h:${x - 1},${y - 1}`);
  if (dx === 1) return walls.has(`v:${x},${y}`) || walls.has(`v:${x},${y - 1}`);
  if (dx === -1) return walls.has(`v:${x - 1},${y}`) || walls.has(`v:${x - 1},${y - 1}`);
  return true;
}

// Legálne kroky figúrky hráča p (vrátane preskoku súpera).
function pawnMoves(state, p) {
  const [x, y] = state.pawns[p];
  const [ox, oy] = state.pawns[other(p)];
  const out = [];
  for (const [dx, dy] of DIRS) {
    const nx = x + dx, ny = y + dy;
    if (!inside(nx, ny) || blocked(state.walls, x, y, dx, dy)) continue;
    if (nx !== ox || ny !== oy) { out.push([nx, ny]); continue; }
    // súper stojí vedľa – skús preskočiť rovno
    const jx = nx + dx, jy = ny + dy;
    if (inside(jx, jy) && !blocked(state.walls, nx, ny, dx, dy)) { out.push([jx, jy]); continue; }
    // za súperom je stena alebo okraj – šikmo vedľa súpera
    for (const [sx, sy] of DIRS) {
      if (sx === dx && sy === dy) continue;
      if (sx === -dx && sy === -dy) continue;
      const kx = nx + sx, ky = ny + sy;
      if (inside(kx, ky) && !blocked(state.walls, nx, ny, sx, sy)) out.push([kx, ky]);
    }
  }
  return out;
}

// Dĺžka najkratšej cesty figúrky z (x,y) na rad goal (figúrky sa ignorujú);
// -1 = cesta neexistuje.
function pathLen(walls, x, y, goal) {
  const seen = new Uint8Array(N * N);
  let front = [[x, y]];
  seen[y * N + x] = 1;
  for (let d = 0; front.length; d++) {
    const next = [];
    for (const [cx, cy] of front) {
      if (cy === goal) return d;
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx, ny = cy + dy;
        if (!inside(nx, ny) || seen[ny * N + nx] || blocked(walls, cx, cy, dx, dy)) continue;
        seen[ny * N + nx] = 1;
        next.push([nx, ny]);
      }
    }
    front = next;
  }
  return -1;
}

// Prekrýva/kríži sa stena s existujúcou?
function wallOverlaps(walls, o, x, y) {
  if (o === "h") return walls.has(`h:${x},${y}`) || walls.has(`h:${x - 1},${y}`) || walls.has(`h:${x + 1},${y}`) || walls.has(`v:${x},${y}`);
  return walls.has(`v:${x},${y}`) || walls.has(`v:${x},${y - 1}`) || walls.has(`v:${x},${y + 1}`) || walls.has(`h:${x},${y}`);
}
// Prečo sa stena nedá postaviť: null = dá sa, "overlap", "blocks", "range", "none".
function wallProblem(state, p, o, x, y) {
  if (state.left[p] <= 0) return "none";
  if (x < 0 || y < 0 || x > N - 2 || y > N - 2 || (o !== "h" && o !== "v")) return "range";
  if (wallOverlaps(state.walls, o, x, y)) return "overlap";
  const k = `${o}:${x},${y}`;
  state.walls.add(k);
  const ok = pathLen(state.walls, ...state.pawns.p1, goalRow("p1")) >= 0 && pathLen(state.walls, ...state.pawns.p2, goalRow("p2")) >= 0;
  state.walls.delete(k);
  return ok ? null : "blocks";
}

function applyMove(state, p, x, y) {
  if (state.winner || state.turn !== p) return false;
  if (!pawnMoves(state, p).some(([mx, my]) => mx === x && my === y)) return false;
  state.pawns[p] = [x, y];
  state.last = { type: "move", p, x, y };
  if (y === goalRow(p)) state.winner = p;
  state.turn = other(p);
  return true;
}
function applyWall(state, p, o, x, y) {
  if (state.winner || state.turn !== p) return false;
  if (wallProblem(state, p, o, x, y)) return false;
  state.walls.add(`${o}:${x},${y}`);
  state.left[p]--;
  state.last = { type: "wall", p, o, x, y };
  state.turn = other(p);
  return true;
}
function applyMsg(state, p, msg) {
  if (!msg) return false;
  if (msg.type === "move") return applyMove(state, p, Number(msg.x), Number(msg.y));
  if (msg.type === "wall") return applyWall(state, p, msg.o, Number(msg.x), Number(msg.y));
  return false;
}

// ---------- Bot ----------
// Krok po najkratšej ceste; stenu postaví, keď súperovi predĺži cestu
// výrazne viac než jemu (a súper je blízko cieľa alebo pred ním).
function botAction(state, p, rng = Math.random) {
  const o = other(p);
  const myD = pathLen(state.walls, ...state.pawns[p], goalRow(p));
  const opD = pathLen(state.walls, ...state.pawns[o], goalRow(o));
  // najlepší krok
  let bestMove = null, bestMoveD = Infinity;
  for (const [x, y] of pawnMoves(state, p)) {
    const d = y === goalRow(p) ? 0 : pathLen(state.walls, x, y, goalRow(p));
    if (d < 0) continue;
    if (d < bestMoveD || (d === bestMoveD && rng() < 0.5)) { bestMoveD = d; bestMove = [x, y]; }
  }
  if (bestMove && bestMoveD === 0) return { type: "move", x: bestMove[0], y: bestMove[1] };
  // najlepšia stena
  let bestWall = null, bestGain = 0;
  if (state.left[p] > 0 && (opD <= myD || opD <= 4)) {
    for (const wo of ["h", "v"]) for (let x = 0; x < N - 1; x++) for (let y = 0; y < N - 1; y++) {
      if (wallProblem(state, p, wo, x, y)) continue;
      const k = `${wo}:${x},${y}`;
      state.walls.add(k);
      const nOp = pathLen(state.walls, ...state.pawns[o], goalRow(o));
      const nMy = pathLen(state.walls, ...state.pawns[p], goalRow(p));
      state.walls.delete(k);
      const gain = (nOp - opD) - (nMy - myD);
      if (gain > bestGain || (gain === bestGain && gain > 0 && rng() < 0.3)) { bestGain = gain; bestWall = { type: "wall", o: wo, x, y }; }
    }
  }
  const need = opD <= 2 ? 1 : 2;
  if (bestWall && bestGain >= need) return bestWall;
  if (bestMove) return { type: "move", x: bestMove[0], y: bestMove[1] };
  return bestWall;
}

// ---------- UI ----------
let state = null;
let me = "p1";
let flip = false;   // p2 vidí dosku otočenú
let pending = null; // { o, x, y } – stena čakajúca na potvrdenie

const $ = id => document.getElementById(id);
const dy = y => (flip ? N - 1 - y : y);      // políčko → zobrazený riadok
const dw = y => (flip ? N - 2 - y : y);      // stena → zobrazený riadok

function buildBoard() {
  const cells = $("cells"), slots = $("slots");
  cells.innerHTML = ""; slots.innerHTML = "";
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = document.createElement("div");
    c.className = "cell";
    c.style.setProperty("--x", x); c.style.setProperty("--y", y);
    c.dataset.x = String(x); c.dataset.y = String(y); // zobrazené súradnice
    c.addEventListener("click", () => onCell(x, y));
    cells.appendChild(c);
  }
  for (const o of ["h", "v"]) for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) {
    const s = document.createElement("div");
    s.className = "wslot " + o;
    s.style.setProperty("--x", x); s.style.setProperty("--y", y);
    s.dataset.o = o; s.dataset.x = String(x); s.dataset.y = String(y);
    s.addEventListener("click", () => onSlot(o, x, y));
    s.addEventListener("mouseenter", () => preview(o, x, y));
    s.addEventListener("mouseleave", () => preview(null));
    slots.appendChild(s);
  }
}

function render() {
  const mine = state.turn === me && !state.winner;
  // políčka: legálne kroky + cieľový rad
  const moves = mine ? pawnMoves(state, me) : [];
  for (const c of $("cells").children) {
    const x = Number(c.dataset.x), y = dy(Number(c.dataset.y));
    c.classList.toggle("can", moves.some(([mx, my]) => mx === x && my === y));
    c.classList.toggle("goal-me", y === goalRow(me));
  }
  // steny
  const w = $("walls");
  w.innerHTML = "";
  for (const k of state.walls) {
    const [o, xy] = k.split(":");
    const [x, y] = xy.split(",").map(Number);
    const el = document.createElement("div");
    el.className = "wall " + o;
    el.style.setProperty("--x", x); el.style.setProperty("--y", dw(y));
    if (state.last && state.last.type === "wall" && state.last.o === o && state.last.x === x && state.last.y === y) el.classList.add("last");
    w.appendChild(el);
  }
  if (pending) {
    const el = document.createElement("div");
    el.className = "wall pending " + pending.o;
    el.style.setProperty("--x", pending.x); el.style.setProperty("--y", dw(pending.y));
    w.appendChild(el);
  }
  // figúrky
  const pw = $("pawns");
  pw.innerHTML = "";
  for (const p of ["p1", "p2"]) {
    const el = document.createElement("div");
    el.className = "pawn " + p;
    el.style.setProperty("--x", state.pawns[p][0]); el.style.setProperty("--y", dy(state.pawns[p][1]));
    pw.appendChild(el);
  }
  $("myWalls").textContent = state.left[me];
  $("oppWalls").textContent = state.left[other(me)];
  $("board").classList.toggle("mine", mine);
  if (!state.winner) {
    Duel.status(t(mine ? L.yourTurn : L.oppTurn), mine);
    setHint(pending ? t(L.hintConfirm) : (mine ? t(L.hintMove) : ""));
  }
}
function setHint(txt, warn) {
  $("hint").textContent = txt;
  $("hint").classList.toggle("warn", !!warn);
}

function preview(o, x, y) {
  for (const el of $("walls").querySelectorAll(".wall.preview")) el.remove();
  if (!o || pending || state.turn !== me || state.winner) return;
  if (wallProblem(state, me, o, x, dw(y))) return;
  const el = document.createElement("div");
  el.className = "wall preview " + o;
  el.style.setProperty("--x", x); el.style.setProperty("--y", y);
  $("walls").appendChild(el);
}

function onCell(x, yDisp) {
  if (Duel.phase !== "play" || state.turn !== me) return;
  const y = dy(yDisp);
  pending = null;
  if (applyMove(state, me, x, y)) { Duel.send({ type: "move", x, y }); afterMyTurn(); }
  else render();
}
function onSlot(o, x, yDisp) {
  if (Duel.phase !== "play" || state.turn !== me) return;
  const y = dw(yDisp);
  const problem = wallProblem(state, me, o, x, y);
  if (problem) {
    pending = null;
    render();
    setHint(t(problem === "none" ? L.noWalls : problem === "overlap" ? L.wallOverlap : L.wallBlocks), true);
    return;
  }
  if (pending && pending.o === o && pending.x === x && pending.y === y) {
    pending = null;
    applyWall(state, me, o, x, y);
    Duel.send({ type: "wall", o, x, y });
    afterMyTurn();
    return;
  }
  pending = { o, x, y };
  render();
}
function afterMyTurn() {
  render();
  if (state.winner === me) { Duel.finish(true, t(L.win)); return; }
  if (Duel.mode === "bot") Duel.fromBot(botAction(state, other(me)));
}

function onRemote(msg) {
  const opp = other(me);
  if (!applyMsg(state, opp, msg)) { console.warn("[quoridor] neplatný ťah súpera", msg); return; }
  pending = null;
  render();
  if (state.winner === opp) Duel.finish(false, t(L.lose));
}

Duel.mount({
  game: "quoridor",
  title: L.title, intro: L.intro, rules: L.rules,
  bot: true,
  onStart(mode, you) {
    me = you; flip = me === "p2";
    state = newState();
    pending = null;
    buildBoard();
    render();
  },
  onRemote,
  // bot je vždy p2 a odpovedá na ťah človeka (afterMyTurn) – tu netreba nič
  onBot() {},
});
