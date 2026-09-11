// Hex pre dvoch – kosoštvorec 11×11 zo šesťuholníkov. p1 (červený) spája
// horný a dolný okraj, p2 (modrý) ľavý a pravý. Kameň sa nikdy neodstraňuje,
// remíza je nemožná. Protokol: { type: "put", x, y }.

const L = {
  title: { sk: "⬡ Hex", cs: "⬡ Hex", en: "⬡ Hex" },
  intro: { sk: "Spoj svoje dva okraje reťazou kameňov skôr než súper.", cs: "Spoj své dva okraje řetězem kamenů dřív než soupeř.", en: "Connect your two edges with a chain of stones before your opponent." },
  rules: { sk: "Striedavo kladiete kamene na voľné políčka. Červený spája hore–dole, modrý vľavo–vpravo. Kamene sa neodstraňujú, remíza nie je možná.", cs: "Střídavě pokládáte kameny na volná políčka. Červený spojuje nahoře–dole, modrý vlevo–vpravo. Kameny se neodstraňují, remíza není možná.", en: "Take turns placing stones on empty cells. Red connects top–bottom, blue connects left–right. Stones are never removed; a draw is impossible." },
  red: { sk: "červený: hore ↔ dole", cs: "červený: nahoře ↔ dole", en: "red: top ↔ bottom" },
  blue: { sk: "modrý: vľavo ↔ vpravo", cs: "modrý: vlevo ↔ vpravo", en: "blue: left ↔ right" },
  you: { sk: "(ty)", cs: "(ty)", en: "(you)" },
  yourTurn: { sk: "Si na ťahu – ťukni na voľné políčko.", cs: "Jsi na tahu – ťukni na volné políčko.", en: "Your turn – tap an empty cell." },
  oppTurn: { sk: "Ťahá súper…", cs: "Táhne soupeř…", en: "Opponent's turn…" },
  win: { sk: "Spojil si okraje! Vyhral si. 🏆", cs: "Spojil jsi okraje! Vyhrál jsi. 🏆", en: "You connected your edges! You win. 🏆" },
  lose: { sk: "Súper spojil svoje okraje.", cs: "Soupeř spojil své okraje.", en: "The opponent connected their edges." },
};

// ---------- Engine ----------
const N = 11;
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
function newState() {
  return { cells: Array.from({ length: N }, () => Array(N).fill(null)), turn: "p1", winner: null, path: null, last: null };
}
function other(p) { return p === "p1" ? "p2" : "p1"; }
function inside(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }
// p1: y=0 → y=N-1; p2: x=0 → x=N-1. Vráti spojovaciu cestu alebo null.
function winPath(cells, p) {
  const prev = new Map();
  const start = [];
  for (let i = 0; i < N; i++) {
    const [x, y] = p === "p1" ? [i, 0] : [0, i];
    if (cells[y][x] === p) { start.push([x, y]); prev.set(`${x},${y}`, null); }
  }
  let front = start;
  while (front.length) {
    const next = [];
    for (const [x, y] of front) {
      if ((p === "p1" ? y : x) === N - 1) {
        const path = [];
        let k = `${x},${y}`;
        while (k) { path.push(k.split(",").map(Number)); k = prev.get(k); }
        return path;
      }
      for (const [dx, dy] of NB) {
        const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
        if (!inside(nx, ny) || cells[ny][nx] !== p || prev.has(k)) continue;
        prev.set(k, `${x},${y}`);
        next.push([nx, ny]);
      }
    }
    front = next;
  }
  return null;
}
function applyPut(state, p, x, y) {
  if (state.winner || state.turn !== p || !inside(x, y) || state.cells[y][x] !== null) return false;
  state.cells[y][x] = p;
  state.last = [x, y];
  const path = winPath(state.cells, p);
  if (path) { state.winner = p; state.path = path; }
  state.turn = other(p);
  return true;
}
function applyMsg(state, p, msg) {
  return !!msg && msg.type === "put" && applyPut(state, p, Number(msg.x), Number(msg.y));
}

// ---------- Bot: „odpor" – najkratšia cesta, kde vlastný kameň stojí 0, prázdne 1 ----------
function resistance(cells, p) {
  const dist = Array.from({ length: N }, () => Array(N).fill(Infinity));
  const cost = (x, y) => (cells[y][x] === p ? 0 : cells[y][x] === null ? 1 : Infinity);
  const heap = []; // jednoduchý zoznam – 121 uzlov, stačí
  for (let i = 0; i < N; i++) {
    const [x, y] = p === "p1" ? [i, 0] : [0, i];
    const c = cost(x, y);
    if (c < Infinity) { dist[y][x] = c; heap.push([c, x, y]); }
  }
  while (heap.length) {
    heap.sort((a, b) => a[0] - b[0]);
    const [d, x, y] = heap.shift();
    if (d > dist[y][x]) continue;
    if ((p === "p1" ? y : x) === N - 1) return d;
    for (const [dx, dy] of NB) {
      const nx = x + dx, ny = y + dy;
      if (!inside(nx, ny)) continue;
      const c = cost(nx, ny);
      if (c === Infinity) continue;
      if (d + c < dist[ny][nx]) { dist[ny][nx] = d + c; heap.push([d + c, nx, ny]); }
    }
  }
  return Infinity;
}
function botAction(state, p, rng = Math.random) {
  const o = other(p);
  let best = null, bestV = Infinity;
  const empty = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (state.cells[y][x] === null) empty.push([x, y]);
  if (!empty.length) return null;
  // prvý ťah: stred
  if (empty.length === N * N) return { type: "put", x: 5, y: 5 };
  for (const [x, y] of empty) {
    state.cells[y][x] = p;
    const my = resistance(state.cells, p);
    const v = my === 0 ? -1e6 : my - resistance(state.cells, o) + rng() * 0.3;
    state.cells[y][x] = null;
    if (v < bestV) { bestV = v; best = [x, y]; }
  }
  return { type: "put", x: best[0], y: best[1] };
}

// ---------- UI (SVG) ----------
let state = null, me = "p1";
const $ = id => document.getElementById(id);
const R = 1; // polomer šesťuholníka
const W = Math.sqrt(3) * R, H = 1.5 * R;
const SVG = "http://www.w3.org/2000/svg";
function center(x, y) { return [(x + y / 2) * W + W, y * H + R + 0.6]; }
function hexPoints(cx, cy) {
  const pts = [];
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; pts.push(`${(cx + R * Math.cos(a)).toFixed(3)},${(cy + R * Math.sin(a)).toFixed(3)}`); }
  return pts.join(" ");
}
function buildBoard() {
  const svg = $("board");
  svg.innerHTML = "";
  const width = (N + N / 2) * W + 2 * W, height = (N - 1) * H + 2 * R + 1.2;
  svg.setAttribute("viewBox", `0 0 ${width.toFixed(2)} ${height.toFixed(2)}`);
  // okraje: červené hore/dole, modré vľavo/vpravo
  const edge = (cls, pts) => { const e = document.createElementNS(SVG, "polyline"); e.setAttribute("class", "edge " + cls); e.setAttribute("points", pts); svg.appendChild(e); };
  const c00 = center(0, 0), cN0 = center(N - 1, 0), c0N = center(0, N - 1), cNN = center(N - 1, N - 1);
  edge("p1", `${c00[0] - W / 2},${c00[1] - R - 0.25} ${cN0[0] + W / 2},${cN0[1] - R - 0.25}`);
  edge("p1", `${c0N[0] - W / 2},${c0N[1] + R + 0.25} ${cNN[0] + W / 2},${cNN[1] + R + 0.25}`);
  edge("p2", `${c00[0] - W / 2 - 0.25},${c00[1] - R / 2} ${c0N[0] - W / 2 - 0.25},${c0N[1] + R / 2}`);
  edge("p2", `${cN0[0] + W / 2 + 0.25},${cN0[1] - R / 2} ${cNN[0] + W / 2 + 0.25},${cNN[1] + R / 2}`);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [cx, cy] = center(x, y);
    const h = document.createElementNS(SVG, "polygon");
    h.setAttribute("class", "hex");
    h.setAttribute("points", hexPoints(cx, cy));
    h.dataset.x = String(x); h.dataset.y = String(y);
    h.addEventListener("click", () => onCell(x, y));
    svg.appendChild(h);
  }
}
function render() {
  for (const h of $("board").querySelectorAll(".hex")) {
    const x = Number(h.dataset.x), y = Number(h.dataset.y);
    const v = state.cells[y][x];
    let cls = "hex" + (v ? " " + v : "");
    if (state.last && state.last[0] === x && state.last[1] === y) cls += " last";
    if (state.path && state.path.some(([px, py]) => px === x && py === y)) cls += " win";
    h.setAttribute("class", cls);
  }
  const mine = state.turn === me && !state.winner;
  $("board").classList.toggle("mine", mine);
  if (!state.winner) Duel.status(t(mine ? L.yourTurn : L.oppTurn), mine);
}
function onCell(x, y) {
  if (Duel.phase !== "play" || state.turn !== me) return;
  if (!applyPut(state, me, x, y)) return;
  Duel.send({ type: "put", x, y });
  render();
  if (state.winner) { Duel.finish(true, t(L.win)); return; }
  if (Duel.mode === "bot") Duel.fromBot(botAction(state, other(me)));
}
function onRemote(msg) {
  if (!applyMsg(state, other(me), msg)) { console.warn("[hex] neplatný ťah", msg); return; }
  render();
  if (state.winner) Duel.finish(false, t(L.lose));
}

Duel.mount({
  game: "hex",
  title: L.title, intro: L.intro, rules: L.rules,
  bot: true,
  onStart(mode, you) {
    me = you;
    state = newState();
    $("lblP1").textContent = t(L.red) + (me === "p1" ? " " + t(L.you) : "");
    $("lblP2").textContent = t(L.blue) + (me === "p2" ? " " + t(L.you) : "");
    buildBoard();
    render();
  },
  onRemote,
  onBot() {},
});
