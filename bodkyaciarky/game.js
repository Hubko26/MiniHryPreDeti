// Bodky a čiarky (Dots and Boxes) pre dvoch – mriežka 6×6 bodiek = 5×5 štvorcov.
// Ťah = jedna čiarka. Kto uzavrie štvorec, získa ho a ťahá znova.
// Protokol: { type: "line", o: "h"|"v", r, c }
//   h: vodorovná čiarka medzi bodkami (r,c)–(r,c+1), r∈0..5, c∈0..4
//   v: zvislá čiarka medzi bodkami (r,c)–(r+1,c),  r∈0..4, c∈0..5

const L = {
  title: { sk: "🔲 Bodky a čiarky", cs: "🔲 Tečky a čárky", en: "🔲 Dots and Boxes" },
  intro: { sk: "Spájaj bodky čiarkami. Kto uzavrie štvorec, získa ho a ťahá znova.", cs: "Spojuj tečky čárkami. Kdo uzavře čtverec, získá ho a táhne znovu.", en: "Connect the dots with lines. Whoever closes a box owns it and moves again." },
  rules: { sk: "Vyhráva, kto má na konci viac štvorcov (25 dokopy). Pozor: tretia strana štvorca dáva súperovi šancu ho uzavrieť.", cs: "Vyhrává, kdo má na konci víc čtverců (25 celkem). Pozor: třetí strana čtverce dává soupeři šanci ho uzavřít.", en: "Whoever owns more boxes at the end wins (25 in total). Careful: the third side of a box lets the opponent close it." },
  me: { sk: "ty", cs: "ty", en: "you" },
  opp: { sk: "súper", cs: "soupeř", en: "opponent" },
  yourTurn: { sk: "Si na ťahu – ťukni na čiarku.", cs: "Jsi na tahu – ťukni na čárku.", en: "Your turn – tap a line." },
  again: { sk: "Štvorec je tvoj! Ťaháš znova.", cs: "Čtverec je tvůj! Táhneš znovu.", en: "Box closed! Move again." },
  oppTurn: { sk: "Ťahá súper…", cs: "Táhne soupeř…", en: "Opponent's turn…" },
  win: { sk: "Máš viac štvorcov! Vyhral si. 🏆", cs: "Máš víc čtverců! Vyhrál jsi. 🏆", en: "You own more boxes! You win. 🏆" },
  lose: { sk: "Súper má viac štvorcov.", cs: "Soupeř má víc čtverců.", en: "The opponent owns more boxes." },
  draw: { sk: "Rovnako štvorcov – remíza.", cs: "Stejně čtverců – remíza.", en: "Same number of boxes – a draw." },
};

// ---------- Engine ----------
const B = 5; // štvorce na stranu
function newState() {
  return {
    h: Array.from({ length: B + 1 }, () => Array(B).fill(null)),
    v: Array.from({ length: B }, () => Array(B + 1).fill(null)),
    boxes: Array.from({ length: B }, () => Array(B).fill(null)),
    score: { p1: 0, p2: 0 }, turn: "p1", winner: null, last: null, extra: false,
  };
}
function other(p) { return p === "p1" ? "p2" : "p1"; }
function lineOk(o, r, c) { return o === "h" ? r >= 0 && r <= B && c >= 0 && c < B : o === "v" && r >= 0 && r < B && c >= 0 && c <= B; }
function sides(state, r, c) {
  let n = 0;
  if (state.h[r][c]) n++;
  if (state.h[r + 1][c]) n++;
  if (state.v[r][c]) n++;
  if (state.v[r][c + 1]) n++;
  return n;
}
function boxesOf(o, r, c) {
  const out = [];
  if (o === "h") { if (r > 0) out.push([r - 1, c]); if (r < B) out.push([r, c]); }
  else { if (c > 0) out.push([r, c - 1]); if (c < B) out.push([r, c]); }
  return out;
}
function applyLine(state, p, o, r, c) {
  if (state.winner || state.turn !== p || !lineOk(o, r, c) || state[o][r][c]) return false;
  state[o][r][c] = p;
  state.last = { o, r, c };
  let closed = 0;
  for (const [br, bc] of boxesOf(o, r, c)) {
    if (state.boxes[br][bc] === null && sides(state, br, bc) === 4) { state.boxes[br][bc] = p; state.score[p]++; closed++; }
  }
  state.extra = closed > 0;
  if (!closed) state.turn = other(p);
  if (state.score.p1 + state.score.p2 === B * B) {
    state.winner = state.score.p1 > state.score.p2 ? "p1" : state.score.p2 > state.score.p1 ? "p2" : "draw";
  }
  return true;
}
function applyMsg(state, p, msg) {
  return !!msg && msg.type === "line" && applyLine(state, p, msg.o, Number(msg.r), Number(msg.c));
}
function freeLines(state) {
  const out = [];
  for (let r = 0; r <= B; r++) for (let c = 0; c < B; c++) if (!state.h[r][c]) out.push(["h", r, c]);
  for (let r = 0; r < B; r++) for (let c = 0; c <= B; c++) if (!state.v[r][c]) out.push(["v", r, c]);
  return out;
}

// ---------- Bot ----------
// 1. uzavri štvorec, ak sa dá; 2. inak čiarka, ktorá nedá žiadnemu štvorcu tretiu
// stranu; 3. inak čiarka, ktorá otvorí najkratšiu reťaz (najmenej darovaných štvorcov).
function botAction(state, p, rng = Math.random) {
  const free = freeLines(state);
  if (!free.length) return null;
  const pick = a => a[Math.floor(rng() * a.length)];
  const closing = free.filter(([o, r, c]) => boxesOf(o, r, c).some(([br, bc]) => sides(state, br, bc) === 3));
  if (closing.length) { const [o, r, c] = pick(closing); return { type: "line", o, r, c }; }
  const safe = free.filter(([o, r, c]) => boxesOf(o, r, c).every(([br, bc]) => sides(state, br, bc) < 2));
  if (safe.length) { const [o, r, c] = pick(safe); return { type: "line", o, r, c }; }
  // musíš darovať: simuluj, koľko štvorcov súper po tejto čiarke chamtivo pozbiera
  let best = null, bestCost = Infinity;
  for (const [o, r, c] of free) {
    const s = cloneState(state);
    s.turn = p;
    applyLine(s, p, o, r, c);
    let gained = 0;
    for (;;) {
      const cl = freeLines(s).find(([lo, lr, lc]) => boxesOf(lo, lr, lc).some(([br, bc]) => sides(s, br, bc) === 3));
      if (!cl) break;
      const before = s.score.p1 + s.score.p2;
      s.turn = other(p);
      applyLine(s, other(p), ...cl);
      gained += s.score.p1 + s.score.p2 - before;
    }
    const cost = gained + rng() * 0.1;
    if (cost < bestCost) { bestCost = cost; best = [o, r, c]; }
  }
  return { type: "line", o: best[0], r: best[1], c: best[2] };
}
function cloneState(s) {
  return { h: s.h.map(r => r.slice()), v: s.v.map(r => r.slice()), boxes: s.boxes.map(r => r.slice()), score: { ...s.score }, turn: s.turn, winner: s.winner, last: s.last, extra: s.extra };
}

// ---------- UI (SVG) ----------
let state = null, me = "p1";
const $ = id => document.getElementById(id);
const SVG = "http://www.w3.org/2000/svg";
const U = 1, PAD = 0.5;
function el(tag, attrs) { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; }

function buildBoard() {
  const svg = $("board");
  svg.innerHTML = "";
  svg.setAttribute("viewBox", `0 0 ${B + 2 * PAD} ${B + 2 * PAD}`);
  // štvorce
  for (let r = 0; r < B; r++) for (let c = 0; c < B; c++) {
    const g = el("rect", { class: "box", x: PAD + c * U + 0.06, y: PAD + r * U + 0.06, width: U - 0.12, height: U - 0.12, rx: 0.1 });
    g.dataset.r = String(r); g.dataset.c = String(c);
    svg.appendChild(g);
  }
  // čiarky: viditeľná + neviditeľná široká na klikanie
  const addLine = (o, r, c) => {
    const x1 = PAD + c * U, y1 = PAD + r * U;
    const x2 = o === "h" ? x1 + U : x1, y2 = o === "h" ? y1 : y1 + U;
    const hit = el("line", { class: "line hit", x1, y1, x2, y2 });
    const vis = el("line", { class: "line", x1: x1 + (o === "h" ? 0.1 : 0), y1: y1 + (o === "v" ? 0.1 : 0), x2: x2 - (o === "h" ? 0.1 : 0), y2: y2 - (o === "v" ? 0.1 : 0) });
    vis.dataset.o = o; vis.dataset.r = String(r); vis.dataset.c = String(c);
    hit.addEventListener("click", () => onLine(o, r, c));
    svg.appendChild(hit);
    svg.appendChild(vis);
  };
  for (let r = 0; r <= B; r++) for (let c = 0; c < B; c++) addLine("h", r, c);
  for (let r = 0; r < B; r++) for (let c = 0; c <= B; c++) addLine("v", r, c);
  // bodky navrch
  for (let r = 0; r <= B; r++) for (let c = 0; c <= B; c++) svg.appendChild(el("circle", { class: "dot", cx: PAD + c * U, cy: PAD + r * U, r: 0.11 }));
}
function render() {
  const svg = $("board");
  for (const ln of svg.querySelectorAll(".line")) {
    if (!ln.dataset.o) continue;
    const o = ln.dataset.o, r = Number(ln.dataset.r), c = Number(ln.dataset.c);
    const v = state[o][r][c];
    let cls = "line" + (v ? " " + v : "");
    if (state.last && state.last.o === o && state.last.r === r && state.last.c === c) cls += " last";
    ln.setAttribute("class", cls);
  }
  for (const bx of svg.querySelectorAll(".box")) {
    const v = state.boxes[Number(bx.dataset.r)][Number(bx.dataset.c)];
    bx.setAttribute("class", "box" + (v ? " " + v : ""));
  }
  $("scP1").textContent = state.score.p1;
  $("scP2").textContent = state.score.p2;
  const mine = state.turn === me && !state.winner;
  svg.classList.toggle("mine", mine);
  if (!state.winner) Duel.status(t(mine ? (state.extra && state.last && state[state.last.o][state.last.r][state.last.c] === me ? L.again : L.yourTurn) : L.oppTurn), mine);
}
function onLine(o, r, c) {
  if (Duel.phase !== "play" || state.turn !== me) return;
  if (!applyLine(state, me, o, r, c)) return;
  Duel.send({ type: "line", o, r, c });
  render();
  if (checkEnd()) return;
  if (Duel.mode === "bot" && state.turn !== me) botTurn();
}
function botTurn() {
  // bot môže ťahať viackrát za sebou (uzatvára štvorce) – každý ťah zvlášť s oneskorením
  Duel.fromBot(botAction(state, other(me)));
}
function checkEnd() {
  if (!state.winner) return false;
  if (state.winner === "draw") Duel.finish(null, t(L.draw));
  else Duel.finish(state.winner === me, t(state.winner === me ? L.win : L.lose));
  return true;
}
function onRemote(msg) {
  if (!applyMsg(state, other(me), msg)) { console.warn("[bodkyaciarky] neplatný ťah", msg); return; }
  render();
  if (checkEnd()) return;
  if (Duel.mode === "bot" && state.turn !== me) botTurn();
}

Duel.mount({
  game: "bodkyaciarky",
  title: L.title, intro: L.intro, rules: L.rules,
  bot: true,
  onStart(mode, you) {
    me = you;
    state = newState();
    $("lblP1").textContent = t(me === "p1" ? L.me : L.opp);
    $("lblP2").textContent = t(me === "p2" ? L.me : L.opp);
    buildBoard();
    render();
  },
  onRemote,
  onBot() {},
});
