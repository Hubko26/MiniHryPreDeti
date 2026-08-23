// Tangram – 7 dielikov, ťahanie, otáčanie po 45°, prevrátenie rovnobežníka.
// Jednotka = 1/4 strany základného štvorca. Plátno 16×11 jednotiek.

const SVG_NS = "http://www.w3.org/2000/svg";

// Lokálne tvary (pred vycentrovaním na ťažisko).
const SHAPES = {
  LT: { pts: [[0, 0], [4, 0], [2, 2]], color: "#ff6b6b" },
  MT: { pts: [[0, 0], [2, 0], [0, 2]], color: "#ffa94d" },
  ST: { pts: [[0, 0], [2, 0], [1, 1]], color: "#ffd43b" },
  SQ: { pts: [[0, 0], [1, 1], [0, 2], [-1, 1]], color: "#69db7c" },
  PAR: { pts: [[0, 0], [2, 0], [3, 1], [1, 1]], color: "#4dabf7" },
};
const PIECE_KINDS = ["LT", "LT", "MT", "SQ", "ST", "ST", "PAR"];
const COLORS2 = { LT: ["#ff6b6b", "#f06595"], ST: ["#ffd43b", "#fcc419"] };

// Predlohy: polygóny vo svetových súradniciach.
const PUZZLES = [
  { name: "štvorec", ico: "🟥", targets: [
    ["LT", [[2, 3], [6, 3], [4, 5]]], ["LT", [[2, 3], [4, 5], [2, 7]]],
    ["MT", [[6, 5], [6, 7], [4, 7]]], ["SQ", [[4, 5], [5, 4], [6, 5], [5, 6]]],
    ["ST", [[5, 4], [6, 3], [6, 5]]], ["ST", [[3, 6], [4, 5], [5, 6]]],
    ["PAR", [[2, 7], [3, 6], [5, 6], [4, 7]]] ] },
  { name: "raketa", ico: "🚀", targets: [
    ["LT", [[2, 4], [6, 4], [4, 2]]], ["LT", [[2, 4], [6, 4], [4, 6]]],
    ["MT", [[2, 4], [2, 6], [4, 6]]], ["ST", [[4, 6], [6, 6], [5, 5]]],
    ["ST", [[6, 4], [6, 6], [5, 5]]], ["SQ", [[4, 6], [5, 7], [4, 8], [3, 7]]],
    ["PAR", [[6, 6], [8, 6], [9, 7], [7, 7]]] ] },
  { name: "loďka", ico: "⛵", targets: [
    ["LT", [[2, 5], [6, 5], [4, 7]]], ["MT", [[2, 5], [2, 7], [4, 7]]],
    ["ST", [[6, 5], [6, 7], [5, 6]]], ["ST", [[4, 7], [6, 7], [5, 6]]],
    ["LT", [[4, 1], [4, 5], [2, 3]]], ["SQ", [[4, 3], [5, 2], [6, 3], [5, 4]]],
    ["PAR", [[6, 3], [8, 3], [7, 4], [5, 4]]] ] },
  { name: "mačka", ico: "🐱", targets: [
    ["SQ", [[3, 2], [4, 1], [5, 2], [4, 3]]], ["ST", [[3, 2], [2, 1], [2, 3]]],
    ["ST", [[5, 2], [6, 1], [6, 3]]], ["LT", [[2, 3], [6, 3], [4, 5]]],
    ["LT", [[2, 7], [6, 7], [4, 5]]], ["MT", [[6, 5], [6, 7], [8, 7]]],
    ["PAR", [[6, 3], [8, 3], [7, 4], [5, 4]]] ] },
];

const canvas = document.getElementById("canvas");
const targetsEl = document.getElementById("targets");
const piecesEl = document.getElementById("pieces");
const statusEl = document.getElementById("status");
const winEl = document.getElementById("win");
const levelBtns = document.querySelectorAll("#levels button");

let level = Number(localStorage.getItem("tangram.level")) || 1;
let puzzle, pieces, selected = null, lastPuzzle = -1, solved = false;

function centroid(pts) {
  const n = pts.length;
  return [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n];
}

function worldVerts(p) {
  const base = SHAPES[p.kind].pts;
  const [cx, cy] = centroid(base);
  const a = p.rot * Math.PI / 180;
  return base.map(([x, y]) => {
    let lx = x - cx, ly = y - cy;
    if (p.flip) lx = -lx;
    return [p.x + lx * Math.cos(a) - ly * Math.sin(a), p.y + lx * Math.sin(a) + ly * Math.cos(a)];
  });
}

function ptsStr(pts) { return pts.map(p => p.map(v => v.toFixed(3)).join(",")).join(" "); }

function newGame() {
  solved = false;
  winEl.classList.add("hidden");
  if (level === 3) {
    puzzle = null;
    statusEl.textContent = "Voľná hra – poskladaj, čo chceš.";
  } else {
    let i;
    do { i = Math.floor(Math.random() * PUZZLES.length); } while (i === lastPuzzle);
    lastPuzzle = i;
    puzzle = PUZZLES[i];
    statusEl.textContent = `Poskladaj: ${puzzle.name}`;
  }
  renderTargets();
  scatter();
}

function renderTargets() {
  targetsEl.innerHTML = "";
  if (!puzzle) return;
  puzzle.targets.forEach(([kind, pts], i) => {
    const poly = document.createElementNS(SVG_NS, "polygon");
    poly.setAttribute("points", ptsStr(pts));
    poly.setAttribute("class", "target" + (level === 1 ? " colored" : ""));
    if (level === 1) poly.style.fill = SHAPES[kind].color;
    poly.dataset.i = i;
    targetsEl.appendChild(poly);
  });
}

function scatter() {
  pieces = PIECE_KINDS.map((kind, i) => ({
    kind, id: i, rot: 45 * Math.floor(Math.random() * 8), flip: false,
    x: 10.5 + (i % 2) * 3 + Math.random() * 0.8, y: 1.5 + Math.floor(i / 2) * 2.6 + Math.random() * 0.5,
  }));
  selected = null;
  renderPieces();
}

function renderPieces() {
  piecesEl.innerHTML = "";
  for (const p of pieces) {
    const poly = document.createElementNS(SVG_NS, "polygon");
    poly.setAttribute("points", ptsStr(worldVerts(p)));
    poly.setAttribute("class", "piece" + (p === selected ? " sel" : ""));
    const c2 = COLORS2[p.kind];
    poly.style.fill = c2 ? c2[pieces.filter(q => q.kind === p.kind).indexOf(p)] : SHAPES[p.kind].color;
    poly.dataset.id = p.id;
    piecesEl.appendChild(poly);
  }
}

function updatePiece(p) {
  const poly = piecesEl.querySelector(`[data-id="${p.id}"]`);
  poly.setAttribute("points", ptsStr(worldVerts(p)));
  poly.setAttribute("class", "piece" + (p === selected ? " sel" : ""));
}

// ---------- prichytávanie ----------
// Dielik sa prichytí tak, aby jeho vrchol sadol na najbližší vrchol tieňa
// alebo iného dielika (ak je dosť blízko). Rozloženie dielikov môže byť ľubovoľné.
const SNAP_DIST = 0.5;

function anchorPoints(except) {
  const pts = [];
  if (puzzle) for (const [, tp] of puzzle.targets) pts.push(...tp);
  for (const q of pieces) if (q !== except) pts.push(...worldVerts(q));
  return pts;
}

function trySnap(p) {
  const anchors = anchorPoints(p);
  if (!anchors.length) return;
  const mine = worldVerts(p);
  let best = null;
  for (const v of mine) for (const a of anchors) {
    const d = Math.hypot(v[0] - a[0], v[1] - a[1]);
    if (d < SNAP_DIST && (!best || d < best.d)) best = { d, dx: a[0] - v[0], dy: a[1] - v[1] };
  }
  if (best) {
    p.x += best.dx; p.y += best.dy;
    updatePiece(p);
  }
  checkSolved();
}

function pointInPoly(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// Vyriešené = tieň a dieliky pokrývajú tú istú plochu (vzorkovanie bodov).
// Plochy sú rovnaké (16), takže stačí: každý bod tieňa je pod dielikom
// a žiadny bod dielika nie je mimo tieňa. Malá tolerancia na hrany.
function checkSolved() {
  if (!puzzle || solved) return;
  const targets = puzzle.targets.map(t => t[1]);
  const polys = pieces.map(worldVerts);
  const all = [...targets, ...polys].flat();
  const minX = Math.min(...all.map(p => p[0])) - 0.2, maxX = Math.max(...all.map(p => p[0])) + 0.2;
  const minY = Math.min(...all.map(p => p[1])) - 0.2, maxY = Math.max(...all.map(p => p[1])) + 0.2;
  let total = 0, bad = 0;
  const step = 0.1;
  for (let x = minX; x <= maxX; x += step) for (let y = minY; y <= maxY; y += step) {
    const pt = [x + 0.013, y + 0.017];
    const inT = targets.some(t => pointInPoly(pt, t));
    let n = 0;
    for (const pl of polys) if (pointInPoly(pt, pl)) n++;
    if (inT || n) total++;
    if (inT !== (n === 1)) bad++;
  }
  if (total && bad / total < 0.03) win();
}

function win() {
  solved = true;
  document.getElementById("winIco").textContent = puzzle.ico;
  document.getElementById("winTxt").textContent = `Je to ${puzzle.name}!`;
  statusEl.textContent = "Hotovo!";
  setTimeout(() => winEl.classList.remove("hidden"), 500);
}

// ---------- ťahanie ----------
function svgPoint(e) {
  const pt = canvas.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const p = pt.matrixTransform(canvas.getScreenCTM().inverse());
  return [p.x, p.y];
}

let drag = null;
canvas.addEventListener("pointerdown", e => {
  const poly = e.target.closest(".piece");
  if (!poly) return;
  const p = pieces[+poly.dataset.id];
  if (solved) return;
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  const [x, y] = svgPoint(e);
  drag = { p, dx: p.x - x, dy: p.y - y, sx: x, sy: y, moved: false };
  if (selected && selected !== p) { const old = selected; selected = p; updatePiece(old); }
  selected = p;
  piecesEl.appendChild(poly); // navrch
  updatePiece(p);
});
canvas.addEventListener("pointermove", e => {
  if (!drag) return;
  const [x, y] = svgPoint(e);
  if (Math.hypot(x - drag.sx, y - drag.sy) > 0.15) drag.moved = true;
  if (!drag.moved) return;
  drag.p.x = Math.min(15.5, Math.max(0.5, x + drag.dx));
  drag.p.y = Math.min(10.5, Math.max(0.5, y + drag.dy));
  updatePiece(drag.p);
});
function endDrag() {
  if (!drag) return;
  if (!drag.moved) rotate(drag.p, 45);
  else trySnap(drag.p);
  drag = null;
}
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);

function rotate(p, deg) {
  if (!p || solved) return;
  p.rot = (p.rot + deg + 360) % 360;
  updatePiece(p);
  trySnap(p);
}
function flip(p) {
  if (!p || solved || p.kind !== "PAR") return;
  p.flip = !p.flip;
  updatePiece(p);
  trySnap(p);
}

document.getElementById("rotL").addEventListener("click", () => rotate(selected, -45));
document.getElementById("rotR").addEventListener("click", () => rotate(selected, 45));
document.getElementById("flip").addEventListener("click", () => {
  const par = pieces.find(q => q.kind === "PAR");
  flip(selected && selected.kind === "PAR" ? selected : par);
});
document.getElementById("scatter").addEventListener("click", scatter);
document.getElementById("newGame").addEventListener("click", newGame);
document.getElementById("winNext").addEventListener("click", newGame);
document.addEventListener("keydown", e => {
  if (e.key === "r" || e.key === "ArrowRight") rotate(selected, 45);
  if (e.key === "ArrowLeft") rotate(selected, -45);
  if (e.key === "f") flip(selected);
});

function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("tangram.level", level);
  syncLevelUI();
  newGame();
}));
document.querySelectorAll("button").forEach(b => b.addEventListener("click", () => b.blur()));

syncLevelUI();
newGame();
