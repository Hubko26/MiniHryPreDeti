// Obrázkové sudoku – 4×4 (boxy 2×2) a 6×6 (boxy 2×3).

// Texty tejto hry (spoločné reťazce sú v shared/i18n.js cez T()).
const TXT = {
  title: { sk: "Obrázkové sudoku", cs: "Obrázkové sudoku", en: "Picture Sudoku" },
  h1: { sk: "🧩 Obrázkové sudoku", cs: "🧩 Obrázkové sudoku", en: "🧩 Picture Sudoku" },
  hint: {
    sk: "V každom riadku, stĺpci a rámčeku musí byť každý obrázok len raz.",
    cs: "V každém řádku, sloupci a rámečku musí být každý obrázek jen jednou.",
    en: "Each picture appears once in every row, column and box.",
  },
  winMsg: { sk: "Sudoku vyriešené!", cs: "Sudoku vyřešeno!", en: "Sudoku solved!" },
  winNext: { sk: "Ďalšie", cs: "Další", en: "Next" },
  foot: {
    sk: "Vyber obrázok dole, potom ťukni do políčka.",
    cs: "Vyber obrázek dole, pak klepni do políčka.",
    en: "Pick a picture below, then tap a cell.",
  },
};

function applyTexts() {
  document.title = t(TXT.title);
  document.getElementById("title").textContent = t(TXT.h1);
  document.getElementById("lblDifficulty").textContent = T("difficulty");
  document.getElementById("newGame").textContent = T("newGame");
  document.getElementById("hint").textContent = t(TXT.hint);
  document.getElementById("winBig").textContent = "🎉 " + T("wellDone");
  document.getElementById("winMsg").textContent = t(TXT.winMsg);
  document.getElementById("winNext").textContent = t(TXT.winNext);
  document.getElementById("footTxt").textContent = t(TXT.foot);
  document.getElementById("backLink").textContent = T("backToGames");
}

const LEVELS = {
  1: { n: 4, blanks: 5 },
  2: { n: 4, blanks: 8 },
  3: { n: 6, blanks: 12 },
  4: { n: 6, blanks: 20 },
};
const SYMBOL_SETS = [
  ["🍎", "🍌", "🍇", "🍓", "🥝", "🍊"],
  ["🐶", "🐱", "🐸", "🐥", "🐼", "🦊"],
  ["🚗", "🚲", "✈️", "🚀", "⛵", "🚂"],
  ["⭐", "❤️", "🔷", "🟢", "🟣", "🟠"],
];
// Boxy: 4×4 = 2×2, 6×6 = 2 riadky × 3 stĺpce.
const BOX = { 4: { h: 2, w: 2 }, 6: { h: 2, w: 3 } };
const BASE = {
  4: [[1, 2, 3, 4], [3, 4, 1, 2], [2, 3, 4, 1], [4, 1, 2, 3]],
  6: [[1, 2, 3, 4, 5, 6], [4, 5, 6, 1, 2, 3], [2, 3, 1, 5, 6, 4],
      [5, 6, 4, 2, 3, 1], [3, 1, 2, 6, 4, 5], [6, 4, 5, 3, 1, 2]],
};

const boardEl = document.getElementById("board");
const paletteEl = document.getElementById("palette");
const winEl = document.getElementById("win");
const levelBtns = document.querySelectorAll("#levels button");

let level = Number(localStorage.getItem("sudoku.level")) || 1;
let n, grid, given, symbols, selected = 1, solved = false;

const shuffle = a => a.slice().sort(() => Math.random() - 0.5);
const pick = a => a[Math.floor(Math.random() * a.length)];

function makeSolution(n) {
  const { h, w } = BOX[n];
  let g = BASE[n].map(r => r.slice());
  // permutácia symbolov
  const perm = shuffle([...Array(n).keys()].map(i => i + 1));
  g = g.map(r => r.map(v => perm[v - 1]));
  // riadky vnútri pásov + pásy
  const bands = [];
  for (let b = 0; b < n / h; b++) bands.push(shuffle(g.slice(b * h, b * h + h)));
  g = shuffle(bands).flat();
  // stĺpce vnútri stackov + stacky
  const stacks = [];
  for (let s = 0; s < n / w; s++) stacks.push(shuffle([...Array(w).keys()].map(i => s * w + i)));
  const colOrder = shuffle(stacks).flat();
  g = g.map(r => colOrder.map(c => r[c]));
  if (n === 4 && Math.random() < 0.5) g = g[0].map((_, c) => g.map(r => r[c])); // transpozícia
  return g;
}

function newGame() {
  const cfg = LEVELS[level];
  n = cfg.n;
  const sol = makeSolution(n);
  symbols = shuffle(pick(SYMBOL_SETS)).slice(0, n);
  grid = sol.map(r => r.slice());
  const cells = shuffle([...Array(n * n).keys()]).slice(0, cfg.blanks);
  for (const i of cells) grid[Math.floor(i / n)][i % n] = 0;
  given = grid.map(r => r.map(v => v !== 0));
  solved = false;
  winEl.classList.add("hidden");
  renderPalette();
  render();
}

function conflicts() {
  const { h, w } = BOX[n];
  const bad = new Set();
  const check = cells => {
    const seen = {};
    for (const [r, c] of cells) {
      const v = grid[r][c];
      if (!v) continue;
      if (seen[v]) { bad.add(r + "," + c); bad.add(seen[v]); }
      else seen[v] = r + "," + c;
    }
  };
  for (let i = 0; i < n; i++) {
    check([...Array(n).keys()].map(c => [i, c]));
    check([...Array(n).keys()].map(r => [r, i]));
  }
  for (let br = 0; br < n; br += h) for (let bc = 0; bc < n; bc += w) {
    const cells = [];
    for (let r = br; r < br + h; r++) for (let c = bc; c < bc + w; c++) cells.push([r, c]);
    check(cells);
  }
  return bad;
}

function render() {
  const { h, w } = BOX[n];
  const bad = conflicts();
  boardEl.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  boardEl.innerHTML = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const d = document.createElement("div");
    d.className = "cell";
    if (given[r][c]) d.classList.add("given");
    if (bad.has(r + "," + c)) d.classList.add("conflict");
    if ((c + 1) % w === 0 && c < n - 1) d.classList.add("bR");
    if ((r + 1) % h === 0 && r < n - 1) d.classList.add("bB");
    d.textContent = grid[r][c] ? symbols[grid[r][c] - 1] : "";
    if (!given[r][c]) d.addEventListener("pointerdown", e => { e.preventDefault(); tap(r, c); });
    boardEl.appendChild(d);
  }
  const full = grid.every(row => row.every(v => v));
  if (full && bad.size === 0 && !solved) {
    solved = true;
    setTimeout(() => winEl.classList.remove("hidden"), 300);
  }
}

function tap(r, c) {
  if (solved) return;
  grid[r][c] = grid[r][c] === selected ? 0 : selected; // rovnaký symbol znova = zmazať
  render();
}

function renderPalette() {
  paletteEl.innerHTML = "";
  symbols.forEach((s, i) => {
    const b = document.createElement("button");
    b.textContent = s;
    b.classList.toggle("active", i + 1 === selected);
    b.addEventListener("pointerdown", e => {
      e.preventDefault();
      selected = i + 1;
      [...paletteEl.children].forEach((x, j) => x.classList.toggle("active", j === i));
    });
    paletteEl.appendChild(b);
  });
  if (selected > n) selected = 1;
  paletteEl.children[selected - 1].classList.add("active");
}

function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("sudoku.level", level);
  syncLevelUI();
  newGame();
}));
document.getElementById("newGame").addEventListener("click", newGame);
document.getElementById("winNext").addEventListener("click", newGame);
document.querySelectorAll("header button, #winNext").forEach(b => b.addEventListener("click", () => b.blur()));

applyTexts();
syncLevelUI();
newGame();
