// Farebný ježko – bez stien, zato farebné políčka. Každý príkaz = smer + farba.
// Ježko vykoná krok len vtedy, keď políčko, na ktoré vstupuje, má farbu príkazu.
// Inak "narazí" a vráti sa na štart.

// ---------- Preklady ----------
const L = {
  pageTitle: { sk: "Ježko Robotanik", cs: "Ježek Robotanik", en: "Robotanik the Hedgehog" },
  title: { sk: "🎨 Ježko Robotanik", cs: "🎨 Ježek Robotanik", en: "🎨 Robotanik the Hedgehog" },
  newMap: { sk: "Nová mapa", cs: "Nová mapa", en: "New map" },
  undo: { sk: "⌫ Zmaž", cs: "⌫ Smazat", en: "⌫ Delete" },
  clear: { sk: "🗑 Všetko", cs: "🗑 Vše", en: "🗑 Clear all" },
  run: { sk: "▶ Štart", cs: "▶ Start", en: "▶ Run" },
  winMsg: { sk: "Program fungoval!", cs: "Program fungoval!", en: "The program worked!" },
  cmdLabel: { sk: "Príkazov:", cs: "Příkazů:", en: "Commands:" },
  nextMap: { sk: "Ďalšia mapa", cs: "Další mapa", en: "Next map" },
  hint: {
    sk: "Vyber farbu, potom šípku. Krok platí len na políčko tej farby.",
    cs: "Vyber barvu, potom šipku. Krok platí jen na políčko té barvy.",
    en: "Pick a colour, then an arrow. A step only works onto a square of that colour.",
  },
  legend: {
    sk: "Farba príkazu = farba políčka, na ktoré ježko vstúpi.",
    cs: "Barva příkazu = barva políčka, na které ježek vstoupí.",
    en: "Command colour = colour of the square the hedgehog steps onto.",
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
function wrongColorMsg(n, want, got) {
  return t({
    sk: `Príkaz ${n}: políčko je ${want}, ale príkaz bol ${got}. Ježko je späť na štarte.`,
    cs: `Příkaz ${n}: políčko je ${want}, ale příkaz byl ${got}. Ježek je zpátky na startu.`,
    en: `Command ${n}: the square is ${want}, but the command was ${got}. The hedgehog is back at the start.`,
  });
}
function edgeMsg(n) {
  return t({
    sk: `Príkaz ${n} vedie von z mapy. Ježko je späť na štarte.`,
    cs: `Příkaz ${n} vede ven z mapy. Ježek je zpátky na startu.`,
    en: `Command ${n} leads off the map. The hedgehog is back at the start.`,
  });
}

// ---------- Farby ----------
const COLORS = [
  { id: "green", hex: "#40c057", name: { sk: "zelená", cs: "zelená", en: "green" } },
  { id: "brown", hex: "#a5673f", name: { sk: "hnedá", cs: "hnědá", en: "brown" } },
  { id: "blue", hex: "#339af0", name: { sk: "modrá", cs: "modrá", en: "blue" } },
  { id: "yellow", hex: "#fcc419", name: { sk: "žltá", cs: "žlutá", en: "yellow" } },
];
const colorById = id => COLORS.find(c => c.id === id);

// size: mriežka, len: dĺžka cesty (min–max), colors: koľko farieb, turns: min zákrut,
// run: pravdepodobnosť, že ďalšie políčko cesty má rovnakú farbu (dlhšie farebné úseky)
const LEVELS = {
  1: { size: 4, len: [2, 3], colors: 2, turns: 0, run: 0.5 },
  2: { size: 5, len: [3, 5], colors: 2, turns: 1, run: 0.5 },
  3: { size: 5, len: [4, 6], colors: 3, turns: 1, run: 0.45 },
  4: { size: 6, len: [6, 8], colors: 3, turns: 2, run: 0.4 },
  5: { size: 7, len: [8, 11], colors: 4, turns: 3, run: 0.35 },
};
const DIRS = {
  up: { dx: 0, dy: -1 }, down: { dx: 0, dy: 1 }, left: { dx: -1, dy: 0 }, right: { dx: 1, dy: 0 },
};
const ARROWS = { up: "▲", down: "▼", left: "◀", right: "▶" };
const PAD = 10, W = 480;

const svg = document.getElementById("board");
const programEl = document.getElementById("program");
const colorsEl = document.getElementById("colors");
const msgEl = document.getElementById("msg");
const winEl = document.getElementById("win");
const levelBtns = document.querySelectorAll("#levels button");

let level = Number(localStorage.getItem("farebny.level")) || 1;
let size, grid, start, goal, palette, player, program = [], running = false, selectedColor = "green", cell;

const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];

// ---------- Generátor ----------
// Náhodná nepretínajúca sa cesta zo štartu s danou dĺžkou a počtom zákrut.
function randomPath(cfg) {
  const n = cfg.size;
  for (let attempt = 0; attempt < 500; attempt++) {
    const target = cfg.len[0] + rnd(cfg.len[1] - cfg.len[0] + 1);
    const s = { x: rnd(n), y: rnd(n) };
    const path = [s];
    const used = new Set([s.x + "," + s.y]);
    const dirs = [];
    let ok = true;
    for (let i = 0; i < target; i++) {
      const cur = path[path.length - 1];
      const opts = Object.entries(DIRS).filter(([, d]) => {
        const nx = cur.x + d.dx, ny = cur.y + d.dy;
        return nx >= 0 && ny >= 0 && nx < n && ny < n && !used.has(nx + "," + ny);
      });
      if (!opts.length) { ok = false; break; }
      // radšej pokračuj rovno (60 %), aby vznikali úseky, ale zákruty musia byť
      const last = dirs[dirs.length - 1];
      const straight = opts.find(([k]) => k === last);
      const [k, d] = (straight && Math.random() < 0.6) ? straight : pick(opts);
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      path.push({ x: nx, y: ny });
      used.add(nx + "," + ny);
      dirs.push(k);
    }
    if (!ok) continue;
    let turns = 0;
    for (let i = 1; i < dirs.length; i++) if (dirs[i] !== dirs[i - 1]) turns++;
    if (turns < cfg.turns) continue;
    return { path, dirs };
  }
  return null;
}

function newGame() {
  const cfg = LEVELS[level];
  size = cfg.size;
  palette = COLORS.slice(0, cfg.colors);
  let gen = randomPath(cfg);
  if (!gen) gen = randomPath({ ...cfg, turns: 0 });
  const { path } = gen;
  // mriežka náhodných farieb
  grid = Array.from({ length: size }, () => Array.from({ length: size }, () => pick(palette).id));
  // farby na ceste: úseky rovnakej farby, ale aspoň 2 rôzne farby na ceste
  let prev = pick(palette).id;
  for (let i = 1; i < path.length; i++) {
    const c = (Math.random() < cfg.run) ? prev : pick(palette.filter(p => p.id !== prev)).id;
    grid[path[i].y][path[i].x] = c;
    prev = c;
  }
  if (path.length > 2) {
    const colorsOnPath = new Set(path.slice(1).map(p => grid[p.y][p.x]));
    if (colorsOnPath.size < 2) {
      const p = path[1 + rnd(path.length - 1)];
      grid[p.y][p.x] = pick(palette.filter(c => c.id !== grid[p.y][p.x])).id;
    }
  }
  start = path[0];
  goal = path[path.length - 1];
  player = { ...start };
  program = [];
  running = false;
  if (!palette.some(c => c.id === selectedColor)) selectedColor = palette[0].id;
  winEl.classList.add("hidden");
  msgEl.textContent = t(L.hint);
  renderColors();
  render();
  renderProgram();
}

// ---------- Render ----------
function center(p) { return [PAD + p.x * cell + cell / 2, PAD + p.y * cell + cell / 2]; }

function render() {
  svg.innerHTML = "";
  cell = (W - 2 * PAD) / size;
  svg.setAttribute("viewBox", `0 0 ${W} ${W}`);
  const g = Sprites.el("g");
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    g.appendChild(Sprites.el("rect", {
      x: PAD + x * cell + 2, y: PAD + y * cell + 2, width: cell - 4, height: cell - 4,
      rx: cell * 0.12, fill: colorById(grid[y][x]).hex, id: `c${x}_${y}`,
    }));
  }
  svg.appendChild(g);
  // štart označený
  const [sx, sy] = center(start);
  svg.appendChild(Sprites.el("circle", { cx: sx, cy: sy, r: cell * 0.44, fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-dasharray": "6 4", opacity: 0.9 }));
  const [gx, gy] = center(goal);
  svg.appendChild(Sprites.emerald(gx, gy, cell * 0.34));
  const s = Sprites.sonic(cell * 0.36);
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

function renderColors() {
  colorsEl.innerHTML = "";
  for (const c of palette) {
    const b = document.createElement("button");
    b.style.background = c.hex;
    b.textContent = c.id === selectedColor ? "✓" : "";
    b.title = t(c.name);
    b.classList.toggle("active", c.id === selectedColor);
    b.addEventListener("pointerdown", e => { e.preventDefault(); selectedColor = c.id; renderColors(); });
    colorsEl.appendChild(b);
  }
  document.querySelectorAll(".pad button").forEach(b => b.style.background = colorById(selectedColor).hex);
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
  program.forEach((cmd, i) => {
    const d = document.createElement("div");
    d.className = "cmd" + (i === activeIdx ? " active" : "") + (i === badIdx ? " bad" : "");
    d.style.background = colorById(cmd.color).hex;
    d.innerHTML = `<span class="n">${i + 1}</span>${ARROWS[cmd.dir]}`;
    d.title = t(colorById(cmd.color).name);
    programEl.appendChild(d);
  });
}

function reset() { player = { ...start }; placePlayer(false); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

function flashCell(p) {
  const r = document.getElementById(`c${p.x}_${p.y}`);
  if (!r) return;
  r.animate([{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }], { duration: 700 });
}

// ---------- Beh ----------
async function run() {
  if (running || !program.length) return;
  running = true;
  winEl.classList.add("hidden");
  reset();
  msgEl.textContent = t(L.running);
  await sleep(300);
  for (let i = 0; i < program.length; i++) {
    const { dir, color } = program[i];
    renderProgram(i);
    const d = DIRS[dir];
    const nx = player.x + d.dx, ny = player.y + d.dy;
    let fail = null;
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) fail = edgeMsg(i + 1);
    else if (grid[ny][nx] !== color) {
      fail = wrongColorMsg(i + 1, t(colorById(grid[ny][nx]).name), t(colorById(color).name));
      flashCell({ x: nx, y: ny });
    }
    if (fail) {
      renderProgram(-1, i);
      document.getElementById("sonic").classList.add("shake");
      msgEl.textContent = fail;
      await sleep(900);
      document.getElementById("sonic").classList.remove("shake");
      reset();
      running = false;
      return;
    }
    player = { x: nx, y: ny };
    placePlayer(true);
    await sleep(420);
  }
  renderProgram();
  if (player.x === goal.x && player.y === goal.y) {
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
function addCmd(dir) {
  if (running || program.length >= 30) return;
  program.push({ dir, color: selectedColor });
  renderProgram();
}
document.querySelectorAll(".pad button").forEach(b => {
  b.addEventListener("pointerdown", e => { e.preventDefault(); addCmd(b.dataset.dir); });
});
document.addEventListener("keydown", e => {
  const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
  if (map[e.key]) { e.preventDefault(); addCmd(map[e.key]); }
  else if (e.key === "Backspace") { e.preventDefault(); if (!running) { program.pop(); renderProgram(); } }
  else if (e.key === "Enter") { e.preventDefault(); if (!winEl.classList.contains("hidden")) newGame(); else run(); }
  else if (/^[1-4]$/.test(e.key)) { const c = palette[Number(e.key) - 1]; if (c) { selectedColor = c.id; renderColors(); } }
});
document.querySelectorAll("button").forEach(b => b.addEventListener("click", () => b.blur()));
document.getElementById("undo").addEventListener("click", () => { if (!running) { program.pop(); renderProgram(); } });
document.getElementById("clear").addEventListener("click", () => { if (!running) { program = []; renderProgram(); reset(); } });
document.getElementById("run").addEventListener("click", run);
document.getElementById("newMap").addEventListener("click", newGame);
document.getElementById("winNext").addEventListener("click", newGame);

function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("farebny.level", level);
  syncLevelUI();
  newGame();
}));

function applyI18n() {
  document.title = t(L.pageTitle);
  document.getElementById("title").textContent = t(L.title);
  document.getElementById("diffLabel").textContent = T("difficulty");
  document.getElementById("newMap").textContent = t(L.newMap);
  document.getElementById("undo").textContent = t(L.undo);
  document.getElementById("clear").textContent = t(L.clear);
  document.getElementById("run").textContent = t(L.run);
  document.getElementById("winTitle").textContent = "💎 " + T("wellDone");
  document.getElementById("winMsg").textContent = t(L.winMsg);
  document.getElementById("cmdLabel").textContent = t(L.cmdLabel);
  document.getElementById("winNext").textContent = t(L.nextMap);
  document.getElementById("legend").textContent = t(L.legend);
  document.getElementById("backLink").textContent = T("backToGames");
}

applyI18n();
syncLevelUI();
newGame();
