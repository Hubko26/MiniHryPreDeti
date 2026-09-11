// Spoj štyri pre dvoch – 7×6, žetón padá dole, štyri v rade vyhrávajú.
// Protokol: { type: "drop", c } – stĺpec 0..6. Obaja aplikujú rovnaký engine.
// p1 (červený) začína; obaja vidia rovnakú dosku.

const L = {
  title: { sk: "🔴 Spoj štyri", cs: "🔴 Spoj čtyři", en: "🔴 Connect Four" },
  intro: { sk: "Púšťaj žetóny do stĺpcov. Štyri v rade – vodorovne, zvislo alebo šikmo – vyhrávajú.", cs: "Pouštěj žetony do sloupců. Čtyři v řadě – vodorovně, svisle nebo šikmo – vyhrávají.", en: "Drop discs into columns. Four in a row – horizontally, vertically or diagonally – wins." },
  me: { sk: "ty", cs: "ty", en: "you" },
  opp: { sk: "súper", cs: "soupeř", en: "opponent" },
  yourTurn: { sk: "Si na ťahu – ťukni na stĺpec.", cs: "Jsi na tahu – ťukni na sloupec.", en: "Your turn – tap a column." },
  oppTurn: { sk: "Ťahá súper…", cs: "Táhne soupeř…", en: "Opponent's turn…" },
  win: { sk: "Štyri v rade! Vyhral si. 🏆", cs: "Čtyři v řadě! Vyhrál jsi. 🏆", en: "Four in a row! You win. 🏆" },
  lose: { sk: "Súper spojil štyri.", cs: "Soupeř spojil čtyři.", en: "The opponent connected four." },
  draw: { sk: "Doska je plná – remíza.", cs: "Deska je plná – remíza.", en: "The board is full – a draw." },
};

// ---------- Engine ----------
const COLS = 7, ROWS = 6;
function newState() {
  return { cells: Array.from({ length: ROWS }, () => Array(COLS).fill(null)), turn: "p1", winner: null, line: null, last: null, moves: 0 };
}
function other(p) { return p === "p1" ? "p2" : "p1"; }
function canDrop(state, c) { return c >= 0 && c < COLS && state.cells[0][c] === null; }
function dropRow(state, c) { for (let r = ROWS - 1; r >= 0; r--) if (state.cells[r][c] === null) return r; return -1; }
// Štvorica cez políčko (r,c) hráča p – vráti súradnice alebo null.
function lineThrough(cells, r, c, p) {
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const line = [[r, c]];
    for (const s of [1, -1]) {
      for (let k = 1; k < 4; k++) {
        const rr = r + dr * k * s, cc = c + dc * k * s;
        if (rr < 0 || cc < 0 || rr >= ROWS || cc >= COLS || cells[rr][cc] !== p) break;
        line.push([rr, cc]);
      }
    }
    if (line.length >= 4) return line;
  }
  return null;
}
function applyDrop(state, p, c) {
  if (state.winner || state.turn !== p || !canDrop(state, c)) return false;
  const r = dropRow(state, c);
  state.cells[r][c] = p;
  state.last = [r, c];
  state.moves++;
  const line = lineThrough(state.cells, r, c, p);
  if (line) { state.winner = p; state.line = line; }
  else if (state.moves === ROWS * COLS) state.winner = "draw";
  state.turn = other(p);
  return true;
}
function applyMsg(state, p, msg) {
  return !!msg && msg.type === "drop" && applyDrop(state, p, Number(msg.c));
}

// ---------- Bot: minimax s alfa-beta, hĺbka 5 ----------
const ORDER = [3, 2, 4, 1, 5, 0, 6];
function evalWindow(w, p) {
  const o = other(p);
  const mine = w.filter(x => x === p).length, his = w.filter(x => x === o).length;
  if (mine && his) return 0;
  const n = mine || his, sign = mine ? 1 : -1;
  return sign * [0, 1, 6, 40, 100000][n];
}
function evaluate(cells, p) {
  let s = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (c + 3 < COLS) s += evalWindow([cells[r][c], cells[r][c + 1], cells[r][c + 2], cells[r][c + 3]], p);
    if (r + 3 < ROWS) s += evalWindow([cells[r][c], cells[r + 1][c], cells[r + 2][c], cells[r + 3][c]], p);
    if (r + 3 < ROWS && c + 3 < COLS) s += evalWindow([cells[r][c], cells[r + 1][c + 1], cells[r + 2][c + 2], cells[r + 3][c + 3]], p);
    if (r + 3 < ROWS && c - 3 >= 0) s += evalWindow([cells[r][c], cells[r + 1][c - 1], cells[r + 2][c - 2], cells[r + 3][c - 3]], p);
  }
  for (let r = 0; r < ROWS; r++) if (cells[r][3] === p) s += 3;
  return s;
}
function minimax(state, p, depth, alpha, beta, maximizing) {
  if (state.winner === "draw") return 0;
  if (state.winner) return state.winner === p ? 1e6 : -1e6;
  if (depth === 0) return evaluate(state.cells, p);
  const mover = state.turn;
  let best = maximizing ? -Infinity : Infinity;
  for (const c of ORDER) {
    if (!canDrop(state, c)) continue;
    const r = dropRow(state, c);
    // ťah + späť (bez kopírovania)
    const saved = { winner: state.winner, line: state.line, last: state.last, moves: state.moves, turn: state.turn };
    applyDrop(state, mover, c);
    const v = minimax(state, p, depth - 1, alpha, beta, !maximizing) * (1 - depth * 1e-4); // skoršia výhra je lepšia
    state.cells[r][c] = null;
    Object.assign(state, saved);
    if (maximizing) { best = Math.max(best, v); alpha = Math.max(alpha, v); }
    else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (beta <= alpha) break;
  }
  return best;
}
function botAction(state, p, rng = Math.random, depth = 5) {
  let bestC = null, bestV = -Infinity;
  for (const c of ORDER) {
    if (!canDrop(state, c)) continue;
    const r = dropRow(state, c);
    const saved = { winner: state.winner, line: state.line, last: state.last, moves: state.moves, turn: state.turn };
    applyDrop(state, p, c);
    const v = minimax(state, p, depth - 1, -Infinity, Infinity, false) + rng() * 0.5;
    state.cells[r][c] = null;
    Object.assign(state, saved);
    if (v > bestV) { bestV = v; bestC = c; }
  }
  return bestC === null ? null : { type: "drop", c: bestC };
}

// ---------- UI ----------
let state = null, me = "p1";
const $ = id => document.getElementById(id);

function buildBoard() {
  const b = $("board");
  b.innerHTML = "";
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.c = String(c);
    cell.innerHTML = '<div class="disc"></div>';
    cell.addEventListener("click", () => onCol(c));
    b.appendChild(cell);
  }
}
function render() {
  const cells = $("board").children;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const d = cells[r * COLS + c].firstChild;
    const v = state.cells[r][c];
    d.className = "disc" + (v ? " " + v : "");
    if (state.last && state.last[0] === r && state.last[1] === c) d.classList.add("last");
    if (state.line && state.line.some(([lr, lc]) => lr === r && lc === c)) d.classList.add("win");
  }
  const mine = state.turn === me && !state.winner;
  $("board").classList.toggle("mine", mine);
  if (!state.winner) Duel.status(t(mine ? L.yourTurn : L.oppTurn), mine);
}
function onCol(c) {
  if (Duel.phase !== "play" || state.turn !== me) return;
  if (!applyDrop(state, me, c)) return;
  Duel.send({ type: "drop", c });
  render();
  if (!checkEnd() && Duel.mode === "bot") Duel.fromBot(botAction(state, other(me)));
}
function checkEnd() {
  if (!state.winner) return false;
  if (state.winner === "draw") Duel.finish(null, t(L.draw));
  else Duel.finish(state.winner === me, t(state.winner === me ? L.win : L.lose));
  return true;
}
function onRemote(msg) {
  if (!applyMsg(state, other(me), msg)) { console.warn("[spojstyri] neplatný ťah", msg); return; }
  render();
  checkEnd();
}

Duel.mount({
  game: "spojstyri",
  title: L.title, intro: L.intro,
  bot: true,
  onStart(mode, you) {
    me = you;
    state = newState();
    $("lblMe").textContent = t(me === "p1" ? L.me : L.opp);
    $("lblOpp").textContent = t(me === "p1" ? L.opp : L.me);
    buildBoard();
    render();
  },
  onRemote,
  onBot() {},
});
