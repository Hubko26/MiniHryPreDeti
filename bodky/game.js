// Spoj bodky – obrys sa prevzorkuje na N bodiek podľa obtiažnosti.
// Tvary: uzavreté obrysy v súradniciach 0..100.

const SHAPES = [
  { name: { sk: "domček", cs: "domeček", en: "house" }, ico: "🏠", pts: [[20, 95], [20, 50], [5, 50], [50, 10], [95, 50], [80, 50], [80, 95]] },
  { name: { sk: "hviezda", cs: "hvězda", en: "star" }, ico: "⭐", pts: star(50, 52, 45, 20, 5) },
  { name: { sk: "srdce", cs: "srdce", en: "heart" }, ico: "❤️", pts: heart() },
  { name: { sk: "rybka", cs: "rybka", en: "fish" }, ico: "🐟", pts: [[10, 50], [30, 25], [55, 15], [75, 25], [85, 45], [100, 25], [100, 75], [85, 55], [75, 75], [55, 85], [30, 75]] },
  { name: { sk: "loďka", cs: "loďka", en: "boat" }, ico: "⛵", pts: [[10, 70], [90, 70], [75, 90], [25, 90], [10, 70], [50, 70], [50, 10], [85, 60], [50, 60]] },
  { name: { sk: "raketa", cs: "raketa", en: "rocket" }, ico: "🚀", pts: [[50, 5], [65, 25], [70, 60], [85, 80], [65, 75], [60, 90], [40, 90], [35, 75], [15, 80], [30, 60], [35, 25]] },
  { name: { sk: "stromček", cs: "stromeček", en: "tree" }, ico: "🎄", pts: [[50, 5], [70, 30], [60, 30], [80, 55], [68, 55], [90, 80], [58, 80], [58, 95], [42, 95], [42, 80], [10, 80], [32, 55], [20, 55], [40, 30], [30, 30]] },
  { name: { sk: "šípka", cs: "šipka", en: "arrow" }, ico: "➡️", pts: [[5, 40], [55, 40], [55, 20], [95, 50], [55, 80], [55, 60], [5, 60]] },
  { name: { sk: "diamant", cs: "diamant", en: "diamond" }, ico: "💎", pts: [[30, 15], [70, 15], [95, 40], [50, 95], [5, 40]] },
  { name: { sk: "mesiac", cs: "měsíc", en: "moon" }, ico: "🌙", pts: moon() },
];

// Texty tejto hry (spoločné reťazce sú v shared/i18n.js cez T()).
const TXT = {
  title: { sk: "Spoj bodky", cs: "Spoj tečky", en: "Connect the dots" },
  h1: { sk: "🔢 Spoj bodky", cs: "🔢 Spoj tečky", en: "🔢 Connect the dots" },
  foot: {
    sk: "Spájaj bodky po poradí čísel.",
    cs: "Spojuj tečky podle pořadí čísel.",
    en: "Connect the dots in number order.",
  },
  // Šablóny s vloženou hodnotou – v každom jazyku vlastný tvar vety.
  start: {
    sk: "Ťukni na bodku číslo 1.",
    cs: "Klepni na tečku číslo 1.",
    en: "Tap dot number 1.",
  },
  wrong: {
    sk: n => `Nie, hľadaj číslo ${n}.`,
    cs: n => `Ne, hledej číslo ${n}.`,
    en: n => `No, look for number ${n}.`,
  },
  nextNum: {
    sk: n => `Super! Teraz číslo ${n}.`,
    cs: n => `Super! Teď číslo ${n}.`,
    en: n => `Great! Now number ${n}.`,
  },
  itIs: {
    sk: name => `Je to ${name}!`,
    cs: name => `Je to ${name}!`,
    en: name => `It's ${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}!`,
  },
};

function applyTexts() {
  document.title = t(TXT.title);
  document.getElementById("title").textContent = t(TXT.h1);
  document.getElementById("lblDifficulty").textContent = T("difficulty");
  document.getElementById("newGame").textContent = T("newPicture");
  document.getElementById("print").textContent = T("print");
  document.getElementById("winNext").textContent = T("nextPicture");
  document.getElementById("footTxt").textContent = t(TXT.foot);
  document.getElementById("backLink").textContent = T("backToGames");
}

function star(cx, cy, R, r, n) {
  const out = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n;
    const rad = i % 2 ? r : R;
    out.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return out;
}
function heart() {
  const out = [];
  for (let i = 0; i < 24; i++) {
    const t = i / 24 * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    out.push([50 + x * 2.6, 50 - y * 2.6]);
  }
  return out;
}
function moon() {
  const out = [];
  for (let i = 0; i <= 12; i++) { const a = Math.PI * 0.6 + i / 12 * Math.PI * 1.4 - Math.PI * 0.1; out.push([50 + Math.cos(a) * 42, 50 + Math.sin(a) * 42]); }
  for (let i = 11; i >= 1; i--) { const a = Math.PI * 0.6 + i / 12 * Math.PI * 1.4 - Math.PI * 0.1; out.push([62 + Math.cos(a) * 34, 50 + Math.sin(a) * 34]); }
  return out;
}

// Prevzorkovanie uzavretého obrysu na N rovnomerne rozmiestnených bodov,
// rohy s ostrým uhlom sa zachovajú (ak ich je menej ako N).
function resample(pts, N) {
  const closed = [...pts, pts[0]];
  const segLen = [];
  let total = 0;
  for (let i = 0; i < closed.length - 1; i++) {
    const d = Math.hypot(closed[i + 1][0] - closed[i][0], closed[i + 1][1] - closed[i][1]);
    segLen.push(d); total += d;
  }
  if (pts.length <= N) {
    // doplň body rovnomerne na najdlhšie segmenty
    const res = pts.map(p => [p]);
    let extra = N - pts.length;
    const order = segLen.map((l, i) => [l, i]).sort((a, b) => b[0] - a[0]);
    const addOn = new Array(pts.length).fill(0);
    // rozdeľ extra body úmerne dĺžke
    for (let k = 0; k < extra; k++) {
      let best = 0, bestScore = -1;
      for (let i = 0; i < pts.length; i++) {
        const score = segLen[i] / (addOn[i] + 1);
        if (score > bestScore) { bestScore = score; best = i; }
      }
      addOn[best]++;
    }
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      out.push(pts[i]);
      const a = closed[i], b = closed[i + 1];
      for (let k = 1; k <= addOn[i]; k++) {
        const t = k / (addOn[i] + 1);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }
  // viac bodov ako treba: vyber N rovnomerne po obvode
  const out = [];
  for (let k = 0; k < N; k++) {
    let target = total * k / N, i = 0;
    while (i < segLen.length && target > segLen[i]) { target -= segLen[i]; i++; }
    const a = closed[i], b = closed[i + 1], t = segLen[i] ? target / segLen[i] : 0;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

const COUNT = { 1: [5, 7], 2: [8, 12], 3: [13, 20] };
const dotsEl = document.getElementById("dots");
const linesEl = document.getElementById("lines");
const statusEl = document.getElementById("status");
const winEl = document.getElementById("win");
const levelBtns = document.querySelectorAll("#levels button");

let level = Number(localStorage.getItem("bodky.level")) || 1;
let shape, points, next, lastShape = -1;

const S = x => 40 + x * 5.2; // 0..100 -> 40..560

function newGame() {
  let idx;
  do { idx = Math.floor(Math.random() * SHAPES.length); } while (idx === lastShape);
  lastShape = idx;
  shape = SHAPES[idx];
  const [lo, hi] = COUNT[level];
  const N = lo + Math.floor(Math.random() * (hi - lo + 1));
  points = resample(shape.pts, Math.max(N, Math.min(shape.pts.length, hi)));
  next = 0;
  winEl.classList.add("hidden");
  linesEl.setAttribute("d", "");
  statusEl.textContent = t(TXT.start);
  dotsEl.innerHTML = "";
  points.forEach((p, i) => {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "dot" + (i === 0 ? " next" : ""));
    g.setAttribute("transform", `translate(${S(p[0])},${S(p[1])})`);
    g.innerHTML = `<circle r="16"></circle><text>${i + 1}</text>`;
    g.addEventListener("pointerdown", e => { e.preventDefault(); tap(i, g); });
    dotsEl.appendChild(g);
  });
}

function tap(i, g) {
  if (next >= points.length) return;
  if (i !== next) {
    g.classList.add("wrong");
    setTimeout(() => g.classList.remove("wrong"), 400);
    statusEl.textContent = t(TXT.wrong)(next + 1);
    return;
  }
  g.classList.remove("next");
  g.classList.add("done");
  next++;
  drawLines();
  if (next === points.length) {
    statusEl.textContent = T("done");
    document.getElementById("winIco").textContent = shape.ico;
    document.getElementById("winTxt").textContent = t(TXT.itIs)(t(shape.name));
    setTimeout(() => winEl.classList.remove("hidden"), 500);
  } else {
    dotsEl.children[next].classList.add("next");
    statusEl.textContent = t(TXT.nextNum)(next + 1);
  }
}

function drawLines() {
  const seg = points.slice(0, next).map(p => `${S(p[0])} ${S(p[1])}`);
  let d = seg.length ? "M " + seg.join(" L ") : "";
  if (next === points.length) d += " Z";
  linesEl.setAttribute("d", d);
}

function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("bodky.level", level);
  syncLevelUI();
  newGame();
}));
document.getElementById("newGame").addEventListener("click", newGame);
document.getElementById("winNext").addEventListener("click", newGame);
document.getElementById("print").addEventListener("click", () => window.print());
document.querySelectorAll("button").forEach(b => b.addEventListener("click", () => b.blur()));

applyTexts();
syncLevelUI();
newGame();
