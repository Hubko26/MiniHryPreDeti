// Nájdi 5 rozdielov. Obrázky sú predgenerované (tools/gen-rozdiely.mjs):
// obrazky/NN-a.svg a NN-b.svg, súradnice rozdielov v obrazky.js (OBRAZKY).

// ---------- Preklady ----------
const L = {
  pageTitle: { sk: "Nájdi 5 rozdielov", cs: "Najdi 5 rozdílů", en: "Spot 5 differences" },
  title: { sk: "🕵️ Nájdi 5 rozdielov", cs: "🕵️ Najdi 5 rozdílů", en: "🕵️ Spot 5 differences" },
  next: { sk: "Ďalší obrázok", cs: "Další obrázek", en: "Next picture" },
  winMsg: {
    sk: "Našiel si všetkých 5 rozdielov!",
    cs: "Našel jsi všech 5 rozdílů!",
    en: "You found all 5 differences!",
  },
  footNote: {
    sk: "Ťukni na miesto, kde sa obrázky líšia. 💡 ukáže jeden rozdiel.",
    cs: "Ťukni na místo, kde se obrázky liší. 💡 ukáže jeden rozdíl.",
    en: "Tap where the pictures differ. 💡 shows one difference.",
  },
  hint: { sk: "Pomôcť", cs: "Pomoct", en: "Help" },
};

function applyI18n() {
  document.title = t(L.pageTitle);
  document.getElementById("title").textContent = t(L.title);
  document.getElementById("diffLabel").textContent = T("difficulty");
  document.getElementById("next").textContent = t(L.next);
  document.getElementById("winTitle").textContent = "🕵️ " + T("wellDone");
  document.getElementById("winMsg").textContent = t(L.winMsg);
  document.getElementById("winNext").textContent = t(L.next);
  document.getElementById("footNote").textContent = t(L.footNote);
  document.getElementById("backLink").textContent = T("backToGames");
  document.getElementById("hint").setAttribute("aria-label", t(L.hint));
  document.getElementById("hint").setAttribute("title", t(L.hint));
}

const VW = 400, VH = 300;
const TOLERANCE = 8;   // px navyše k polomeru rozdielu – malé prsty nie sú presné
const SVG_NS = "http://www.w3.org/2000/svg";

const imgA = document.getElementById("imgA");
const imgB = document.getElementById("imgB");
const marks = [...document.querySelectorAll(".pic svg.marks")];
const foundEl = document.getElementById("found");
const winEl = document.getElementById("win");

let level = Number(localStorage.getItem("rozdiely5.level")) || 1;
let scene, found, finished;
const decks = {};      // zamiešané poradie obrázkov pre každú obtiažnosť

function el(name, attrs = {}) {
  const e = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

// Ďalší obrázok danej obtiažnosti: prejde všetky v náhodnom poradí, až potom opakuje.
function nextScene(lv) {
  if (!decks[lv] || !decks[lv].length) {
    const list = OBRAZKY.filter(s => s.level === lv);
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    // nezačni nový balíček tým istým obrázkom, ktorý bol práve dohraný
    if (list.length > 1 && scene && list[0] === scene) list.push(list.shift());
    decks[lv] = list;
  }
  return decks[lv].shift();
}

function newGame() {
  scene = nextScene(level);
  found = scene.diffs.map(() => false);
  finished = false;
  imgA.setAttribute("src", `obrazky/${scene.id}-a.svg`);
  imgB.setAttribute("src", `obrazky/${scene.id}-b.svg`);
  marks.forEach(m => { m.innerHTML = ""; });
  winEl.classList.add("hidden");
  renderFound();
}

function renderFound() {
  foundEl.innerHTML = "";
  found.forEach(f => {
    const s = document.createElement("span");
    s.textContent = f ? "✅" : "⬜";
    if (f) s.classList.add("on");
    foundEl.appendChild(s);
  });
}

// Klik v súradniciach viewBoxu (0..400, 0..300). Vráti index nájdeného rozdielu alebo -1.
function tap(x, y) {
  if (finished) return -1;
  let best = -1, bestD = Infinity;
  scene.diffs.forEach((d, i) => {
    if (found[i]) return;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r + TOLERANCE && dist < bestD) { best = i; bestD = dist; }
  });
  if (best < 0) {
    // už nájdený rozdiel ťuknutý znova nie je chyba
    const again = scene.diffs.some((d, i) => found[i] && Math.hypot(d.x - x, d.y - y) <= d.r + TOLERANCE);
    if (!again) miss(x, y);
    return -1;
  }
  found[best] = true;
  const d = scene.diffs[best];
  marks.forEach(m => {
    m.querySelectorAll(".tip").forEach(e => e.remove());
    m.appendChild(el("circle", { cx: d.x, cy: d.y, r: d.r, class: "ok" }));
  });
  renderFound();
  if (found.every(Boolean)) {
    finished = true;
    setTimeout(() => winEl.classList.remove("hidden"), 700);
  }
  return best;
}

function miss(x, y) {
  const k = 12;
  marks.forEach(m => {
    const g = el("g", { class: "miss" });
    g.appendChild(el("line", { x1: x - k, y1: y - k, x2: x + k, y2: y + k }));
    g.appendChild(el("line", { x1: x - k, y1: y + k, x2: x + k, y2: y - k }));
    m.appendChild(g);
    setTimeout(() => g.remove(), 700);
  });
}

// Nápoveda: blikajúci krúžok okolo jedného nenájdeného rozdielu.
function hint() {
  if (finished) return -1;
  const i = found.findIndex(f => !f);
  if (i < 0) return -1;
  const d = scene.diffs[i];
  marks.forEach(m => {
    m.querySelectorAll(".tip").forEach(e => e.remove());
    const c = el("circle", { cx: d.x, cy: d.y, r: d.r + 6, class: "tip" });
    m.appendChild(c);
    setTimeout(() => c.remove(), 2200);
  });
  return i;
}

// ---------- UI ----------
marks.forEach(m => {
  m.addEventListener("pointerdown", e => {
    e.preventDefault();
    const r = m.getBoundingClientRect();
    tap((e.clientX - r.left) * VW / r.width, (e.clientY - r.top) * VH / r.height);
  });
});

const levelBtns = document.querySelectorAll("#levels button");
function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("rozdiely5.level", level);
  syncLevelUI();
  newGame();
}));

document.getElementById("next").addEventListener("click", newGame);
document.getElementById("winNext").addEventListener("click", newGame);
document.getElementById("hint").addEventListener("click", hint);
document.querySelectorAll("button").forEach(b => b.addEventListener("click", () => b.blur()));

applyI18n();
syncLevelUI();
newGame();
