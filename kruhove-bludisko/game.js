// Kruhové bludisko – veverička hľadá žaluď v strede.
// Bunky ležia na sústredných kruhoch; vonkajšie kruhy majú viac buniek
// (počet sa zdvojnásobí, keď by bunky boli príliš široké).
// Šípka nepohne o jedno políčko: veverička beží chodbou až po najbližšiu
// križovatku, slepú uličku alebo žaluď.

// ---------- Preklady ----------
const L = {
  pageTitle: { sk: "Kruhové bludisko", cs: "Kruhové bludiště", en: "Round maze" },
  title: {
    sk: "🌰 Veverička hľadá žaluď",
    cs: "🌰 Veverka hledá žalud",
    en: "🌰 The squirrel seeks the acorn",
  },
  newMaze: { sk: "Nové bludisko", cs: "Nové bludiště", en: "New maze" },
  winMsg: {
    sk: "Veverička našla žaluď!",
    cs: "Veverka našla žalud!",
    en: "The squirrel found the acorn!",
  },
  moves: { sk: "Ťahy:", cs: "Tahy:", en: "Moves:" },
  nextMaze: { sk: "Ďalšie bludisko", cs: "Další bludiště", en: "Next maze" },
  footNote: {
    sk: "Potiahni veveričku prstom k žaluďu. Alebo šípky: pošlú ju až na najbližšiu križovatku.",
    cs: "Táhni veverku prstem k žaludu. Nebo šipky: pošlou ji až na nejbližší křižovatku.",
    en: "Drag the squirrel to the acorn with your finger. Or use the arrows: they send it to the next junction.",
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
  document.getElementById("winTitle").textContent = "🌰 " + T("wellDone");
  document.getElementById("winMsg").textContent = t(L.winMsg);
  document.getElementById("movesLabel").textContent = t(L.moves);
  document.getElementById("winNext").textContent = t(L.nextMaze);
  document.getElementById("footNote").textContent = t(L.footNote);
  document.getElementById("backLink").textContent = T("backToGames");
  document.querySelectorAll(".dpad button").forEach(b => {
    b.setAttribute("aria-label", t(L[b.dataset.dir]));
  });
}

// rings  – počet kruhov okolo stredu
// branch – 0 = dlhé chodby, 1 = veľa odbočiek
// braid  – podiel slepých uličiek otvorených do slučky
const LEVELS = {
  1: { rings: 3, branch: 0.3, braid: 0 },
  2: { rings: 5, branch: 0.5, braid: 0.05 },
  3: { rings: 7, branch: 0.6, braid: 0.1 },
  4: { rings: 9, branch: 0.65, braid: 0.15 },
  5: { rings: 11, branch: 0.7, braid: 0.2 },
};

// ---------- Generátor ----------
const CircMaze = (() => {
  const CORE = 1.6;      // polomer stredu (žaluď) v šírkach kruhu
  const FIRST = 8;       // počet buniek v prvom kruhu

  // Počet buniek v kruhoch 0..R. Kruh 0 = stred (1 bunka).
  function ringCounts(R) {
    const counts = [1, FIRST];
    for (let r = 2; r <= R; r++) {
      const prev = counts[r - 1];
      const arc = 2 * Math.PI * (CORE + r - 0.5) / prev; // šírka bunky v šírkach kruhu
      counts.push(arc > 2 ? prev * 2 : prev);
    }
    return counts;
  }

  // Susedia bunky (bez ohľadu na steny). Stred je susedom buniek prvého kruhu.
  function neighbors(c) {
    const out = [];
    if (c.cw) out.push(c.cw);
    if (c.ccw && c.ccw !== c.cw) out.push(c.ccw);
    if (c.inward) out.push(c.inward);
    out.push(...c.outward);
    return out;
  }

  function link(a, b) { a.links.add(b); b.links.add(a); }

  // Bunka smie mať najviac jedno prepojenie smerom von – inak by mala až
  // 5 východov a štyri šípky by na ne nestačili.
  function hasOutLink(c) { return c.outward.some(o => c.links.has(o)); }
  function canLink(a, b) {
    if (a.r === 0 || b.r === 0) return false;
    if (b.inward === a) return !hasOutLink(a);
    if (a.inward === b) return !hasOutLink(b);
    return true;
  }

  function generate({ rings: R, branch = 0.5, braid = 0 }) {
    const rnd = Math.random;
    const counts = ringCounts(R);
    const rings = counts.map((n, r) => Array.from({ length: n }, (_, i) => ({
      r, i, n, links: new Set(), outward: [], cw: null, ccw: null, inward: null,
    })));
    const center = rings[0][0];
    for (let r = 1; r <= R; r++) {
      const n = counts[r];
      for (const c of rings[r]) {
        c.cw = rings[r][(c.i + 1) % n];
        c.ccw = rings[r][(c.i - 1 + n) % n];
        c.inward = rings[r - 1][Math.floor(c.i * counts[r - 1] / n)];
        c.inward.outward.push(c);
      }
    }

    // Growing Tree: branch určuje, či berieme najnovšiu bunku (chodby) alebo náhodnú (odbočky).
    const cells = rings.slice(1).flat();
    const visited = new Set();
    const first = cells[Math.floor(rnd() * cells.length)];
    visited.add(first);
    const active = [first];
    while (active.length) {
      const idx = rnd() < branch ? Math.floor(rnd() * active.length) : active.length - 1;
      const c = active[idx];
      const cand = neighbors(c).filter(nb => !visited.has(nb) && canLink(c, nb));
      if (!cand.length) { active.splice(idx, 1); continue; }
      const nb = cand[Math.floor(rnd() * cand.length)];
      link(c, nb);
      visited.add(nb);
      active.push(nb);
    }

    // Braiding: niektoré slepé uličky prerazíme, vzniknú slučky.
    if (braid > 0) {
      for (const c of cells) {
        if (c.links.size !== 1 || rnd() >= braid) continue;
        const cand = neighbors(c).filter(nb => !c.links.has(nb) && canLink(c, nb));
        if (!cand.length) continue;
        const dead = cand.filter(nb => nb.links.size === 1);
        const pool = dead.length ? dead : cand;
        link(c, pool[Math.floor(rnd() * pool.length)]);
      }
    }

    // Jediný vchod do stredu a štart na vonkajšom kruhu čo najďalej od neho.
    const door = rings[1][Math.floor(rnd() * counts[1])];
    link(door, center);
    const dist = distances(center);
    let start = rings[R][0];
    for (const c of rings[R]) if (dist.get(c) > dist.get(start)) start = c;

    return { R, rings, counts, center, start, goal: center, cells };
  }

  // BFS vzdialenosti po otvorených chodbách.
  function distances(from) {
    const dist = new Map([[from, 0]]);
    const q = [from];
    while (q.length) {
      const c = q.shift();
      for (const nb of c.links) if (!dist.has(nb)) { dist.set(nb, dist.get(c) + 1); q.push(nb); }
    }
    return dist;
  }

  return { CORE, ringCounts, neighbors, generate, distances };
})();

// ---------- Geometria ----------
const W = 600;
const MID = W / 2;
const OUTER = 288;
const KEYDIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

let level = Number(localStorage.getItem("circmaze.level")) || 1;
let maze, rw, player, moves, finished;
let keyMap = {}, keyHint = new Map();

// Polárne súradnice stredu bunky: polomer v px a uhol (0 = hore, v smere hodín).
function polar(c) {
  if (c.r === 0) return { rad: 0, ang: null };
  return {
    rad: (CircMaze.CORE + c.r - 0.5) * rw,
    ang: (c.i + 0.5) / c.n * 2 * Math.PI - Math.PI / 2,
  };
}
function xyOf(rad, ang) { return [MID + rad * Math.cos(ang || 0), MID + rad * Math.sin(ang || 0)]; }
function center(c) { const p = polar(c); return xyOf(p.rad, p.ang); }

// Smer (jednotkový vektor na obrazovke) z bunky k susedovi.
function dirTo(a, b) {
  const [ax, ay] = center(a), [bx, by] = center(b);
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

// Priradí šípky východom z bunky tak, aby každý východ mal vlastnú šípku
// a súčet zhody smerov bol čo najväčší. Zvyšné šípky, ktoré zhruba
// smerujú k niektorému východu, vedú tiež tam (aby dieťa netrafilo „do steny").
function assignKeys(c) {
  const exits = [...c.links];
  const keys = Object.keys(KEYDIR);
  const dot = (k, e) => { const [x, y] = dirTo(c, e); return KEYDIR[k][0] * x + KEYDIR[k][1] * y; };
  let best = null, bestScore = -Infinity;
  (function rec(i, used, chosen, score) {
    if (i === exits.length) {
      if (score > bestScore + 1e-9) { bestScore = score; best = chosen.slice(); }
      return;
    }
    for (const k of keys) {
      if (used.has(k)) continue;
      used.add(k); chosen.push(k);
      rec(i + 1, used, chosen, score + dot(k, exits[i]));
      used.delete(k); chosen.pop();
    }
  })(0, new Set(), [], 0);

  const map = {}, hint = new Map();
  exits.forEach((e, i) => { map[best[i]] = e; hint.set(e, best[i]); });
  for (const k of keys) {
    if (map[k]) continue;
    let bestE = null, bestD = 0.35;
    for (const e of exits) { const d = dot(k, e); if (d > bestD) { bestD = d; bestE = e; } }
    if (bestE) map[k] = bestE;
  }
  return { map, hint };
}

// Cesta od bunky cez suseda `next` až po križovatku, slepú uličku alebo cieľ.
function slide(from, next) {
  const path = [next];
  let prev = from, cur = next;
  for (let guard = 0; guard < maze.cells.length; guard++) {
    if (cur === maze.goal || cur.links.size !== 2) break;
    const nxt = [...cur.links].find(x => x !== prev);
    prev = cur; cur = nxt;
    path.push(cur);
  }
  return path;
}

// ---------- Kreslenie ----------
const SVG_NS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("maze");
const winEl = document.getElementById("win");
const movesEl = document.getElementById("moves");
const dpadBtns = document.querySelectorAll(".dpad button");

function el(name, attrs = {}, text) {
  const e = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

function arcD(rad, a0, a1) {
  const [x0, y0] = xyOf(rad, a0), [x1, y1] = xyOf(rad, a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${rad.toFixed(2)} ${rad.toFixed(2)} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function lineD(r0, r1, ang) {
  const [x0, y0] = xyOf(r0, ang), [x1, y1] = xyOf(r1, ang);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}L${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function wallsPath() {
  const d = [];
  const K = CircMaze.CORE;
  for (const c of maze.cells) {
    const a0 = c.i / c.n * 2 * Math.PI - Math.PI / 2;
    const a1 = (c.i + 1) / c.n * 2 * Math.PI - Math.PI / 2;
    const rin = (K + c.r - 1) * rw, rout = (K + c.r) * rw;
    if (!c.links.has(c.inward)) d.push(arcD(rin, a0, a1));
    if (!c.links.has(c.cw)) d.push(lineD(rin, rout, a1));
    if (c.r === maze.R && c !== maze.start) d.push(arcD(rout, a0, a1));
  }
  return d.join("");
}

function render() {
  svg.innerHTML = "";
  rw = OUTER / (CircMaze.CORE + maze.R);
  svg.setAttribute("viewBox", `0 0 ${W} ${W}`);
  svg.appendChild(el("circle", { cx: MID, cy: MID, r: OUTER + 8, class: "disc" }));
  svg.appendChild(el("circle", { cx: MID, cy: MID, r: CircMaze.CORE * rw, class: "core" }));
  const acornSize = CircMaze.CORE * rw * 1.15;
  svg.appendChild(el("text", { x: MID, y: MID, "font-size": acornSize.toFixed(1), class: "emoji", id: "acorn" }, "🌰"));
  svg.appendChild(el("path", {
    d: wallsPath(), class: "walls",
    "stroke-width": Math.max(2.5, Math.min(6, rw * 0.14)).toFixed(2),
  }));
  const sq = el("g", { id: "squirrel" });
  sq.appendChild(el("text", { x: 0, y: 0, "font-size": (rw * 0.8).toFixed(1), class: "emoji" }, "🐿️"));
  svg.appendChild(sq);
  svg.appendChild(el("g", { id: "hints" }));
  placeAt(...center(player));
  updateHints();
}

function placeAt(x, y) {
  document.getElementById("squirrel").setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
}

const GLYPH = { up: "▲", down: "▼", left: "◀", right: "▶" };

function updateHints() {
  ({ map: keyMap, hint: keyHint } = finished ? { map: {}, hint: new Map() } : assignKeys(player));
  dpadBtns.forEach(b => b.classList.toggle("off", !keyMap[b.dataset.dir]));
  const g = document.getElementById("hints");
  g.innerHTML = "";
  if (finished || animating || dragging) return;
  const [cx, cy] = center(player);
  const rr = Math.max(6, Math.min(14, rw * 0.25));
  for (const [exit, key] of keyHint) {
    const [dx, dy] = dirTo(player, exit);
    // krúžok sedí v otvore smerom k susedovi, mimo veveričky
    const dist = Math.min(rw * 0.78, 44);
    const x = cx + dx * dist, y = cy + dy * dist;
    const h = el("g", { class: "hint", transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})` });
    h.dataset.dir = key;
    h.appendChild(el("circle", { r: rr.toFixed(1) }));
    h.appendChild(el("text", { "font-size": (rr * 1.05).toFixed(1) }, GLYPH[key]));
    h.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); move(key); });
    g.appendChild(h);
  }
}

// ---------- Animácia behu ----------
let animating = false, animToken = 0;

function lerpAng(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + d * t;
}

function animatePath(cells, done) {
  const token = ++animToken;
  animating = true;
  const pts = cells.map(polar);
  const seg = Math.max(45, 110 - 6 * cells.length);
  const t0 = Date.now();
  (function frame() {
    if (token !== animToken) return;
    const t = (Date.now() - t0) / seg;
    const k = Math.min(Math.floor(t), pts.length - 1);
    if (k >= pts.length - 1) {
      animating = false;
      placeAt(...center(cells[cells.length - 1]));
      done();
      return;
    }
    const a = pts[k], b = pts[k + 1], f = t - k;
    const angA = a.ang ?? b.ang, angB = b.ang ?? a.ang;
    placeAt(...xyOf(a.rad + (b.rad - a.rad) * f, lerpAng(angA, angB, f)));
    requestAnimationFrame(frame);
  })();
}

// ---------- Hra ----------
function newGame() {
  maze = CircMaze.generate(LEVELS[level]);
  player = maze.start;
  moves = 0;
  finished = false;
  animating = false;
  animToken++;
  winEl.classList.add("hidden");
  render();
}

function move(dir) {
  if (finished) return;
  const next = keyMap[dir];
  if (!next) { bump(); return; }
  moves++;
  walk(slide(player, next));
}

// Presunie veveričku po ceste (zoznam buniek bez aktuálnej) a zanimuje to.
function walk(path) {
  const from = player;
  player = path[path.length - 1];
  if (player === maze.goal) {
    finished = true;
    movesEl.textContent = moves;
  }
  updateHints();
  animatePath([from, ...path], () => {
    if (finished) winEl.classList.remove("hidden");
    else updateHints();
  });
}

function bump() {
  const s = document.getElementById("squirrel");
  s.animate([{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }], { duration: 150 });
}

// ---------- Ťahanie prstom ----------
// Veverička ide za prstom bunku po bunke, len cez otvorené chodby.
// Jedno potiahnutie (od dotyku po pustenie) = jeden ťah.
let dragging = false, dragMoved = false;

// Súradnice udalosti prepočítané do viewBoxu SVG.
function svgPoint(e) {
  const r = svg.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * W / r.height];
}

// Bunky, ktorými veverička prejde smerom k bodu (px, py): v každom kroku
// sused, ktorý je k prstu najbližšie, ak je bližšie než aktuálna bunka.
function stepsToward(px, py) {
  const path = [];
  let cur = player;
  const d = c => { const [x, y] = center(c); return Math.hypot(px - x, py - y); };
  for (let i = 0; i < maze.cells.length && cur !== maze.goal; i++) {
    const here = d(cur);
    if (here < rw * 0.5) break;
    let best = null, bestD = here - rw * 0.15;
    for (const nb of cur.links) { const dn = d(nb); if (dn < bestD) { bestD = dn; best = nb; } }
    if (!best) break;
    path.push(best);
    cur = best;
  }
  return path;
}

function dragTo(px, py) {
  if (!dragging || finished) return;
  const path = stepsToward(px, py);
  if (!path.length) return;
  if (!dragMoved) { dragMoved = true; moves++; }
  walk(path);
}

svg.addEventListener("pointerdown", e => {
  if (finished) return;
  const [px, py] = svgPoint(e);
  const [cx, cy] = center(player);
  // Ťahanie začne len dotykom blízko veveričky, nie hocikde v bludisku.
  if (Math.hypot(px - cx, py - cy) > Math.max(rw * 1.3, 36)) return;
  dragging = true;
  dragMoved = false;
  svg.setPointerCapture?.(e.pointerId);
  e.preventDefault();
  updateHints();
});
svg.addEventListener("pointermove", e => { if (dragging) dragTo(...svgPoint(e)); });
function endDrag() {
  if (!dragging) return;
  dragging = false;
  if (!animating) updateHints();
}
svg.addEventListener("pointerup", endDrag);
svg.addEventListener("pointercancel", endDrag);

// ---------- UI ----------
const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
document.addEventListener("keydown", e => {
  const dir = KEYS[e.key];
  if (!dir) return;
  e.preventDefault();
  if (e.repeat) return;
  move(dir);
});

dpadBtns.forEach(b => {
  b.addEventListener("pointerdown", e => { e.preventDefault(); move(b.dataset.dir); });
});

const levelBtns = document.querySelectorAll("#levels button");
function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("circmaze.level", level);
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
