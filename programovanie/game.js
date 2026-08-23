// Naprogramuj ježka – dieťa naskladá príkazy dopredu, ježko ich potom vykoná.

// ---------- Preklady ----------
const L = {
  pageTitle: { sk: "Naprogramuj ježka", cs: "Naprogramuj ježka", en: "Program the hedgehog" },
  title: { sk: "🤖 Naprogramuj ježka", cs: "🤖 Naprogramuj ježka", en: "🤖 Program the hedgehog" },
  newMap: { sk: "Nová mapa", cs: "Nová mapa", en: "New map" },
  undo: { sk: "⌫ Zmaž", cs: "⌫ Smazat", en: "⌫ Delete" },
  clear: { sk: "🗑 Všetko", cs: "🗑 Vše", en: "🗑 Clear all" },
  run: { sk: "▶ Štart", cs: "▶ Start", en: "▶ Run" },
  winMsg: { sk: "Program fungoval!", cs: "Program fungoval!", en: "The program worked!" },
  cmdLabel: { sk: "Príkazov:", cs: "Příkazů:", en: "Commands:" },
  nextMap: { sk: "Ďalšia mapa", cs: "Další mapa", en: "Next map" },
  hint: {
    sk: "Naskladaj šípky a stlač Štart.",
    cs: "Naskládej šipky a stiskni Start.",
    en: "Stack up the arrows and press Run.",
  },
  running: { sk: "Ježko beží…", cs: "Ježek běží…", en: "The hedgehog is running…" },
  stuck: {
    sk: "Ježko sa zastavil, ale smaragd nenašiel. Je späť na štarte – pridaj príkazy.",
    cs: "Ježek se zastavil, ale smaragd nenašel. Je zpátky na startu – přidej příkazy.",
    en: "The hedgehog stopped without finding the emerald. It's back at the start – add more commands.",
  },
  emptyProgram: {
    sk: "Tu sa zobrazia tvoje príkazy…",
    cs: "Tady se zobrazí tvoje příkazy…",
    en: "Your commands will show up here…",
  },
};

// n = poradové číslo príkazu, ktorý narazil do steny
function bumpMsg(n) {
  return t({
    sk: `Bum! Príkaz ${n} narazil do steny. Ježko je späť na štarte – oprav program.`,
    cs: `Bum! Příkaz ${n} narazil do zdi. Ježek je zpátky na startu – oprav program.`,
    en: `Bump! Command ${n} hit a wall. The hedgehog is back at the start – fix the program.`,
  });
}

function applyI18n() {
  document.title = t(L.pageTitle);
  document.getElementById("title").textContent = t(L.title);
  document.getElementById("diffLabel").textContent = T("difficulty");
  document.getElementById("newMaze").textContent = t(L.newMap);
  document.getElementById("undo").textContent = t(L.undo);
  document.getElementById("clear").textContent = t(L.clear);
  document.getElementById("run").textContent = t(L.run);
  document.getElementById("winTitle").textContent = "💎 " + T("wellDone");
  document.getElementById("winMsg").textContent = t(L.winMsg);
  document.getElementById("cmdLabel").textContent = t(L.cmdLabel);
  document.getElementById("winNext").textContent = t(L.nextMap);
  document.getElementById("backLink").textContent = T("backToGames");
}

// minPath/maxPath: dĺžka najkratšej cesty (aby program nebol pridlhý ani triviálny)
// minTurns: najmenší počet zmien smeru na najkratšej ceste – od levelu 2
//           nikdy nie rovná čiara, treba aspoň raz zabočiť.
const LEVELS = {
  1: { size: 3, branch: 0.2, braid: 0.1, minPath: 2, maxPath: 3, minTurns: 0 },
  2: { size: 4, branch: 0.3, braid: 0.3, minPath: 3, maxPath: 5, minTurns: 1 },
  3: { size: 5, branch: 0.4, braid: 0.2, minPath: 4, maxPath: 7, minTurns: 2 },
  4: { size: 6, branch: 0.5, braid: 0.2, minPath: 6, maxPath: 10, minTurns: 3 },
  5: { size: 7, branch: 0.6, braid: 0.1, minPath: 8, maxPath: 14, minTurns: 4 },
};
const ARROWS = { up: "▲", down: "▼", left: "◀", right: "▶" };
const PAD = 10, W = 480;
const DIRS = MazeGen.DIRS;

const svg = document.getElementById("maze");
const programEl = document.getElementById("program");
const msgEl = document.getElementById("msg");
const winEl = document.getElementById("win");
const levelBtns = document.querySelectorAll("#levels button");

let level = Number(localStorage.getItem("prog.level")) || 1;
let maze, cell, player, program = [], running = false;

function center(c) {
  return [PAD + c.x * cell + cell / 2, PAD + c.y * cell + cell / 2];
}

// Generuj, kým najkratšia cesta nie je primerane dlhá.
function countTurns(path) {
  let turns = 0;
  for (let i = 1; i < path.length; i++) if (path[i] !== path[i - 1]) turns++;
  return turns;
}

// Generuje, kým cesta nespĺňa dĺžku aj počet zákrut. Pri neúspechu vráti
// najlepší pokus (najviac zákrut), nikdy nie horší než rovná čiara, ak sa dá.
function makeMaze(cfg) {
  let best = null, bestTurns = -1;
  for (let i = 0; i < 300; i++) {
    const m = MazeGen.generate(cfg);
    const path = MazeGen.solve(m, m.start, m.goal);
    const len = path.length, turns = countTurns(path);
    if (len >= cfg.minPath && len <= cfg.maxPath && turns >= cfg.minTurns) return m;
    if (len >= 2 && len <= cfg.maxPath && turns > bestTurns) { best = m; bestTurns = turns; }
  }
  return best || MazeGen.generate(cfg);
}

function render() {
  svg.innerHTML = "";
  cell = (W - 2 * PAD) / maze.size;
  svg.setAttribute("viewBox", `0 0 ${W} ${W}`);
  svg.appendChild(Sprites.mazeWalls(maze, PAD, cell));
  const [gx, gy] = center(maze.goal);
  svg.appendChild(Sprites.emerald(gx, gy, cell * 0.36));
  const s = Sprites.sonic(cell * 0.38);
  s.setAttribute("id", "sonic");
  svg.appendChild(s);
  placePlayer(false);
}

function placePlayer(animate) {
  const s = document.getElementById("sonic");
  const [cx, cy] = center(player);
  s.style.transition = animate ? "transform .3s ease-in-out" : "none";
  s.style.transform = `translate(${cx}px, ${cy}px)`;
}

function renderProgram(activeIdx = -1, badIdx = -1) {
  programEl.innerHTML = "";
  if (!program.length) {
    const e = document.createElement("span");
    e.className = "empty";
    e.textContent = t(L.emptyProgram);
    programEl.appendChild(e);
    return;
  }
  program.forEach((dir, i) => {
    const d = document.createElement("div");
    d.className = "cmd" + (i === activeIdx ? " active" : "") + (i === badIdx ? " bad" : "");
    d.innerHTML = `<span class="n">${i + 1}</span>${ARROWS[dir]}`;
    programEl.appendChild(d);
  });
}

function newGame() {
  maze = makeMaze(LEVELS[level]);
  player = maze.start;
  program = [];
  running = false;
  winEl.classList.add("hidden");
  msgEl.textContent = t(L.hint);
  render();
  renderProgram();
}

function reset() {
  player = maze.start;
  placePlayer(false);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  if (running || !program.length) return;
  running = true;
  winEl.classList.add("hidden");
  reset();
  msgEl.textContent = t(L.running);
  await sleep(300);
  for (let i = 0; i < program.length; i++) {
    const dir = program[i];
    renderProgram(i);
    if (player.walls[dir]) {
      renderProgram(-1, i);
      document.getElementById("sonic").classList.add("shake");
      msgEl.textContent = bumpMsg(i + 1);
      await sleep(600);
      document.getElementById("sonic").classList.remove("shake");
      // Po náraze späť na štart – program vždy začína od začiatku.
      await sleep(300);
      reset();
      running = false;
      return;
    }
    const d = DIRS[dir];
    player = maze.cellAt(player.x + d.dx, player.y + d.dy);
    placePlayer(true);
    await sleep(420);
  }
  renderProgram();
  if (player === maze.goal) {
    document.getElementById("cmdCount").textContent = program.length;
    msgEl.textContent = T("done");
    await sleep(200);
    winEl.classList.remove("hidden");
  } else {
    msgEl.textContent = t(L.stuck);
    await sleep(900);
    reset();
  }
  running = false;
}

// ---------- UI ----------
document.querySelectorAll(".pad button").forEach(b => {
  b.addEventListener("pointerdown", e => {
    e.preventDefault();
    if (running) return;
    if (program.length >= 30) return;
    program.push(b.dataset.dir);
    renderProgram();
  });
});
document.addEventListener("keydown", e => {
  const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
  if (map[e.key]) {
    e.preventDefault();
    if (!running && program.length < 30) { program.push(map[e.key]); renderProgram(); }
  } else if (e.key === "Backspace") {
    e.preventDefault();
    if (!running) { program.pop(); renderProgram(); }
  } else if (e.key === "Enter") {
    // Enter = Štart. preventDefault, aby nestlačil tlačidlo, ktoré má náhodou fokus.
    e.preventDefault();
    if (!winEl.classList.contains("hidden")) newGame();
    else run();
  }
});
// Po kliknutí tlačidlo pustí fokus – inak by ho Enter/medzerník stlačili znova.
document.querySelectorAll("button").forEach(b => b.addEventListener("click", () => b.blur()));
document.getElementById("undo").addEventListener("click", () => { if (!running) { program.pop(); renderProgram(); } });
document.getElementById("clear").addEventListener("click", () => { if (!running) { program = []; renderProgram(); reset(); } });
document.getElementById("run").addEventListener("click", run);
document.getElementById("newMaze").addEventListener("click", newGame);
document.getElementById("winNext").addEventListener("click", newGame);

function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("prog.level", level);
  syncLevelUI();
  newGame();
}));

applyI18n();
syncLevelUI();
newGame();
