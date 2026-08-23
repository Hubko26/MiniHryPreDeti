// Ježko Robotanik – farebné políčka, skaly, smaragdy. Každý príkaz = smer + farba.
// Farba je PODMIENKA: príkaz "dole, zelená" = "ak stojíš na zelenom políčku, choď dole".
// Ak ježko stojí na inej farbe, príkaz zlyhá a ježko sa vráti na štart.
// Skaly a okraj mapy sa nedajú prejsť. Treba pozbierať všetky smaragdy.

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
    sk: "Vyber farbu, potom šípku. Príkaz platí, len keď ježko stojí na políčku tej farby.",
    cs: "Vyber barvu, potom šipku. Příkaz platí, jen když ježek stojí na políčku té barvy.",
    en: "Pick a colour, then an arrow. The command only works while the hedgehog stands on that colour.",
  },
  legend: {
    sk: "Farba príkazu = farba políčka, na ktorom ježko práve stojí.",
    cs: "Barva příkazu = barva políčka, na kterém ježek právě stojí.",
    en: "Command colour = colour of the square the hedgehog is standing on.",
  },
  running: { sk: "Ježko beží…", cs: "Ježek běží…", en: "The hedgehog is running…" },
  stuck: {
    sk: "Ježko sa zastavil, ale všetky smaragdy nenašiel. Je späť na štarte – pridaj príkazy.",
    cs: "Ježek se zastavil, ale všechny smaragdy nenašel. Je zpátky na startu – přidej příkazy.",
    en: "The hedgehog stopped without finding all the emeralds. It's back at the start – add more commands.",
  },
  legendWalls: {
    sk: "Tmavé políčka sú skaly – cez ne sa nedá prejsť.",
    cs: "Tmavá políčka jsou skály – přes ně se nedá projít.",
    en: "Dark squares are rocks – you can't walk through them.",
  },
  emptyProgram: {
    sk: "Tu sa zobrazia tvoje príkazy…",
    cs: "Tady se zobrazí tvoje příkazy…",
    en: "Your commands will show up here…",
  },
};
function wrongColorMsg(n, standing, got) {
  return t({
    sk: `Príkaz ${n}: ježko stojí na ${standing}, ale príkaz bol ${got}. Je späť na štarte.`,
    cs: `Příkaz ${n}: ježek stojí na ${standing}, ale příkaz byl ${got}. Je zpátky na startu.`,
    en: `Command ${n}: the hedgehog is standing on ${standing}, but the command was ${got}. It's back at the start.`,
  });
}
function wallMsg(n) {
  return t({
    sk: `Príkaz ${n} narazil do skaly. Ježko je späť na štarte.`,
    cs: `Příkaz ${n} narazil do skály. Ježek je zpátky na startu.`,
    en: `Command ${n} hit a rock. The hedgehog is back at the start.`,
  });
}
function gemsMsg(have, total) {
  return t({
    sk: `Smaragdy: ${have} / ${total}`,
    cs: `Smaragdy: ${have} / ${total}`,
    en: `Emeralds: ${have} / ${total}`,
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
  { id: "green", hex: "#40c057", name: { sk: "zelená", cs: "zelená", en: "green" }, loc: { sk: "zelenej", cs: "zelené", en: "green" } },
  { id: "brown", hex: "#a5673f", name: { sk: "hnedá", cs: "hnědá", en: "brown" }, loc: { sk: "hnedej", cs: "hnědé", en: "brown" } },
  { id: "blue", hex: "#339af0", name: { sk: "modrá", cs: "modrá", en: "blue" }, loc: { sk: "modrej", cs: "modré", en: "blue" } },
  { id: "yellow", hex: "#fcc419", name: { sk: "žltá", cs: "žlutá", en: "yellow" }, loc: { sk: "žltej", cs: "žluté", en: "yellow" } },
];
const colorById = id => COLORS.find(c => c.id === id);

// size: mriežka, len: dĺžka cesty (min–max), colors: koľko farieb, turns: min zákrut,
// run: pravdepodobnosť, že ďalšie políčko cesty má rovnakú farbu (dlhšie farebné úseky)
// gems: počet smaragdov na ceste (posledný je vždy na konci),
// walls: podiel políčok mimo cesty, ktoré sú skaly (prekážky)
const LEVELS = {
  1: { size: 4, len: [3, 4], colors: 2, turns: 1, run: 0.5, gems: 1, walls: 0.2 },
  2: { size: 5, len: [4, 6], colors: 2, turns: 1, run: 0.5, gems: 1, walls: 0.25 },
  3: { size: 5, len: [5, 7], colors: 3, turns: 2, run: 0.45, gems: 1, walls: 0.25 },
  4: { size: 6, len: [7, 9], colors: 3, turns: 2, run: 0.4, gems: 1, walls: 0.28 },
  5: { size: 7, len: [9, 12], colors: 4, turns: 3, run: 0.35, gems: 1, walls: 0.3 },
  6: { size: 8, len: [11, 14], colors: 3, turns: 3, run: 0.4, gems: 2, walls: 0.3 },
  7: { size: 9, len: [13, 17], colors: 4, turns: 4, run: 0.35, gems: 3, walls: 0.3 },
  8: { size: 10, len: [15, 20], colors: 4, turns: 5, run: 0.35, gems: 4, walls: 0.32 },
  9: { size: 10, len: [19, 25], colors: 4, turns: 6, run: 0.3, gems: 5, walls: 0.35 },
};
const WALL = "wall";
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
let gems = [], collected = new Set(); // smaragdy: [{x,y}], zozbierané kľúče "x,y"
const key = p => p.x + "," + p.y;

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

// Najkratšia cesta po voľných políčkach (bez ohľadu na farby). Vráti zoznam políčok alebo null.
function shortestPath(from, to) {
  const prev = new Map([[key(from), null]]);
  const q = [from];
  while (q.length) {
    const c = q.shift();
    if (c.x === to.x && c.y === to.y) break;
    for (const d of Object.values(DIRS)) {
      const n = { x: c.x + d.dx, y: c.y + d.dy };
      if (n.x < 0 || n.y < 0 || n.x >= size || n.y >= size) continue;
      if (grid[n.y][n.x] === WALL || prev.has(key(n))) continue;
      prev.set(key(n), c);
      q.push(n);
    }
  }
  if (!prev.has(key(to))) return null;
  const out = [];
  for (let c = to; c; c = prev.get(key(c))) out.unshift(c);
  return out;
}
function turnsOf(cells) {
  let turns = 0, last = null;
  for (let i = 1; i < cells.length; i++) {
    const d = (cells[i].x - cells[i - 1].x) + "," + (cells[i].y - cells[i - 1].y);
    if (last && d !== last) turns++;
    last = d;
  }
  return turns;
}

// Skaly: najprv náhodne mimo zamýšľanej cesty, potom pridávaj skaly na skratky,
// kým najkratšia cesta štart → cieľ nie je aspoň taká dlhá a kľukatá ako zamýšľaná.
// Zamýšľaná cesta ostáva vždy voľná, takže riešenie existuje.
// Vráti true, ak sa podarilo (najkratšia cesta je aspoň taká dlhá ako zamýšľaná).
function placeWalls(path, cfg) {
  const onPath = new Set(path.map(key));
  const free = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (onPath.has(x + "," + y)) continue;
    if (Math.random() < cfg.walls) grid[y][x] = WALL; else free.push({ x, y });
  }
  // aspoň jedna skala vždy (malé mapy s malým podielom by inak ostali prázdne)
  if (!grid.flat().includes(WALL) && free.length) { const c = free[rnd(free.length)]; grid[c.y][c.x] = WALL; }
  const from = path[0], to = path[path.length - 1];
  const wantLen = path.length - 1, wantTurns = cfg.turns;
  for (let i = 0; i < 200; i++) {
    const sp = shortestPath(from, to);
    if (!sp) return false; // nemalo by nastať – cesta je voľná
    if (sp.length - 1 >= wantLen && turnsOf(sp) >= wantTurns) return true;
    // skratka existuje: zablokuj jedno jej políčko, ktoré nie je na zamýšľanej ceste
    const off = sp.filter(c => !onPath.has(key(c)));
    if (!off.length) return false; // skratka vedie len po našej ceste (cieľ hneď vedľa štartu)
    const c = off[rnd(off.length)];
    grid[c.y][c.x] = WALL;
  }
  return false;
}

// Vygeneruje cestu + farby + skaly; opakuje, kým skaly nezablokujú všetky skratky.
function buildMap(cfg) {
  let path;
  for (let attempt = 0; attempt < 300; attempt++) {
    let gen = randomPath(cfg);
    if (!gen) gen = randomPath({ ...cfg, turns: 0 });
    path = gen.path;
    grid = Array.from({ length: size }, () => Array.from({ length: size }, () => pick(palette).id));
    paintPath(path, cfg);
    if (placeWalls(path, cfg)) break;
  }
  return path;
}

// Farby na ceste: úseky rovnakej farby, aspoň 2 rôzne farby na políčkach, z ktorých sa vykročí.
function paintPath(path, cfg) {
  // farby na ceste: úseky rovnakej farby, ale aspoň 2 rôzne farby na ceste
  let prev = pick(palette).id;
  grid[path[0].y][path[0].x] = prev;
  for (let i = 1; i < path.length; i++) {
    const c = (Math.random() < cfg.run) ? prev : pick(palette.filter(p => p.id !== prev)).id;
    grid[path[i].y][path[i].x] = c;
    prev = c;
  }
  // aspoň 2 rôzne farby na políčkach, z ktorých ježko vykročí (všetky okrem posledného)
  const stepCells = path.slice(0, -1);
  if (stepCells.length > 1) {
    const colorsOnPath = new Set(stepCells.map(p => grid[p.y][p.x]));
    if (colorsOnPath.size < 2) {
      const p = stepCells[rnd(stepCells.length)];
      grid[p.y][p.x] = pick(palette.filter(c => c.id !== grid[p.y][p.x])).id;
    }
  }
}

function newGame() {
  const cfg = LEVELS[level];
  size = cfg.size;
  palette = COLORS.slice(0, cfg.colors);
  const path = buildMap(cfg);
  // smaragdy rovnomerne po ceste, posledný na konci
  gems = [];
  for (let j = 1; j <= cfg.gems; j++) {
    const idx = Math.round((path.length - 1) * j / cfg.gems);
    const p = path[idx];
    if (idx > 0 && !gems.some(g => g.x === p.x && g.y === p.y)) gems.push({ x: p.x, y: p.y });
  }
  collected = new Set();
  start = path[0];
  goal = path[path.length - 1];
  player = { ...start };
  program = [];
  running = false;
  if (!palette.some(c => c.id === selectedColor)) selectedColor = palette[0].id;
  winEl.classList.add("hidden");
  msgEl.textContent = t(L.hint);
  document.getElementById("legend").textContent = t(L.legend) + (cfg.walls ? " " + t(L.legendWalls) : "");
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
    const isWall = grid[y][x] === WALL;
    g.appendChild(Sprites.el("rect", {
      x: PAD + x * cell + 2, y: PAD + y * cell + 2, width: cell - 4, height: cell - 4,
      rx: cell * 0.12, fill: isWall ? "#4b5563" : colorById(grid[y][x]).hex, id: `c${x}_${y}`,
    }));
    if (isWall) {
      // skala – pár svetlejších "kameňov"
      const cx = PAD + x * cell + cell / 2, cy = PAD + y * cell + cell / 2;
      g.appendChild(Sprites.el("ellipse", { cx: cx - cell * 0.15, cy: cy + cell * 0.1, rx: cell * 0.22, ry: cell * 0.16, fill: "#6b7280" }));
      g.appendChild(Sprites.el("ellipse", { cx: cx + cell * 0.15, cy: cy - cell * 0.12, rx: cell * 0.18, ry: cell * 0.13, fill: "#9ca3af" }));
    }
  }
  svg.appendChild(g);
  // štart označený
  const [sx, sy] = center(start);
  svg.appendChild(Sprites.el("circle", { cx: sx, cy: sy, r: cell * 0.44, fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-dasharray": "6 4", opacity: 0.9 }));
  for (const gm of gems) {
    const [gx, gy] = center(gm);
    const e = Sprites.emerald(gx, gy, cell * 0.34);
    e.setAttribute("id", `gem${gm.x}_${gm.y}`);
    if (collected.has(key(gm))) e.style.display = "none";
    svg.appendChild(e);
  }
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

function reset() {
  player = { ...start };
  collected = new Set();
  for (const gm of gems) { const e = document.getElementById(`gem${gm.x}_${gm.y}`); if (e) e.style.display = ""; }
  placePlayer(false);
}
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
    const standing = grid[player.y][player.x];
    if (standing !== color) {
      fail = wrongColorMsg(i + 1, t(colorById(standing).loc), t(colorById(color).name));
      flashCell(player);
    } else if (nx < 0 || ny < 0 || nx >= size || ny >= size) fail = edgeMsg(i + 1);
    else if (grid[ny][nx] === WALL) { fail = wallMsg(i + 1); flashCell({ x: nx, y: ny }); }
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
    const gem = gems.find(g => g.x === nx && g.y === ny);
    if (gem && !collected.has(key(gem))) {
      collected.add(key(gem));
      const e = document.getElementById(`gem${gem.x}_${gem.y}`);
      if (e) {
        e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350 });
        setTimeout(() => { e.style.display = "none"; }, 330);
      }
      if (gems.length > 1) msgEl.textContent = gemsMsg(collected.size, gems.length);
      if (collected.size === gems.length) break;
    }
  }
  renderProgram();
  if (collected.size === gems.length) {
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
