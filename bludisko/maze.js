// Bludisko – hra. Generátor a kresby sú v ../shared/.

// ---------- Preklady ----------
const L = {
  pageTitle: { sk: "Bludisko", cs: "Bludiště", en: "Maze" },
  title: {
    sk: "🌀 Ježko hľadá zelený smaragd",
    cs: "🌀 Ježek hledá zelený smaragd",
    en: "🌀 The hedgehog hunts the emerald",
  },
  newMaze: { sk: "Nové bludisko", cs: "Nové bludiště", en: "New maze" },
  winMsg: {
    sk: "Ježko našiel smaragd!",
    cs: "Ježek našel smaragd!",
    en: "The hedgehog found the emerald!",
  },
  nextMaze: { sk: "Ďalšie bludisko", cs: "Další bludiště", en: "Next maze" },
  footNote: {
    sk: "Ovládanie: šípky na klávesnici alebo tlačidlá.",
    cs: "Ovládání: šipky na klávesnici nebo tlačítka.",
    en: "Controls: arrow keys or the buttons.",
  },
  up: { sk: "Hore", cs: "Nahoru", en: "Up" },
  down: { sk: "Dole", cs: "Dolů", en: "Down" },
  left: { sk: "Doľava", cs: "Doleva", en: "Left" },
  right: { sk: "Doprava", cs: "Doprava", en: "Right" },
};

function applyI18n() {
  document.title = t(L.pageTitle);
  document.getElementById("title").textContent = t(L.title);
  document.getElementById("diffLabel").textContent = T("difficulty");
  document.getElementById("newMaze").textContent = t(L.newMaze);
  document.getElementById("winTitle").textContent = "💎 " + T("wellDone");
  document.getElementById("winMsg").textContent = t(L.winMsg);
  document.getElementById("stepsLabel").textContent = T("steps");
  document.getElementById("winNext").textContent = t(L.nextMaze);
  document.getElementById("footNote").textContent = t(L.footNote);
  document.getElementById("backLink").textContent = T("backToGames");
  document.querySelectorAll(".dpad button").forEach(b => {
    b.setAttribute("aria-label", t(L[b.dataset.dir]));
  });
}

// size: rozmer mriežky
// branch: 0 = dlhé chodby (DFS), 1 = veľa križovatiek (Prim-like)
// braid: podiel slepých uličiek, ktoré sa otvoria do slučky (viac ciest k cieľu)
const LEVELS = {
  1: { size: 5, branch: 0.3, braid: 0 },
  2: { size: 8, branch: 0.5, braid: 0.1 },
  3: { size: 11, branch: 0.6, braid: 0.2 },
  4: { size: 15, branch: 0.7, braid: 0.25 },
  5: { size: 20, branch: 0.75, braid: 0.3 },
};
const PAD = 10;
const W = 600;
const DIRS = MazeGen.DIRS;

const svg = document.getElementById("maze");
const winEl = document.getElementById("win");
const stepsEl = document.getElementById("steps");

let level = Number(localStorage.getItem("maze.level")) || 1;
let maze, cell, player, steps, finished;

function center(c) {
  return [PAD + c.x * cell + cell / 2, PAD + c.y * cell + cell / 2];
}

function render() {
  svg.innerHTML = "";
  cell = (W - 2 * PAD) / maze.size;
  svg.setAttribute("viewBox", `0 0 ${W} ${W}`);
  svg.appendChild(Sprites.mazeWalls(maze, PAD, cell));
  const [gx, gy] = center(maze.goal);
  svg.appendChild(Sprites.emerald(gx, gy, cell * 0.38));
  const sonic = Sprites.sonic(cell * 0.4);
  sonic.setAttribute("id", "sonic");
  svg.appendChild(sonic);
  placePlayer(false);
}

function placePlayer(animate) {
  const s = document.getElementById("sonic");
  const [cx, cy] = center(player);
  s.style.transition = animate ? "transform .12s ease-out" : "none";
  s.style.transform = `translate(${cx}px, ${cy}px)`;
}

function newGame() {
  maze = MazeGen.generate(LEVELS[level]);
  player = maze.start;
  steps = 0;
  finished = false;
  winEl.classList.add("hidden");
  render();
}

function move(dir) {
  if (finished) return;
  if (player.walls[dir]) { bump(); return; }
  const d = DIRS[dir];
  const nb = maze.cellAt(player.x + d.dx, player.y + d.dy);
  if (!nb) return;
  player = nb;
  steps++;
  placePlayer(true);
  if (player === maze.goal) {
    finished = true;
    stepsEl.textContent = steps;
    setTimeout(() => winEl.classList.remove("hidden"), 250);
  }
}

function bump() {
  const s = document.getElementById("sonic");
  s.animate([{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }], { duration: 150 });
}

// ---------- UI ----------
const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
document.addEventListener("keydown", e => {
  const dir = KEYS[e.key];
  if (!dir) return;
  e.preventDefault();
  move(dir);
});

document.querySelectorAll(".dpad button").forEach(b => {
  b.addEventListener("pointerdown", e => { e.preventDefault(); move(b.dataset.dir); });
});

const levelBtns = document.querySelectorAll("#levels button");
function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("maze.level", level);
  syncLevelUI();
  newGame();
}));

document.getElementById("newMaze").addEventListener("click", newGame);
document.getElementById("winNext").addEventListener("click", newGame);
// Tlačidlo po kliknutí pustí fokus, aby ho Enter/medzerník nestlačili znova.
document.querySelectorAll("button").forEach(b => b.addEventListener("click", () => b.blur()));

applyI18n();
syncLevelUI();
newGame();
