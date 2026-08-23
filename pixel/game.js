// Pixel maľovanka – vyfarbovanie podľa čísel. 0 = prázdne.

// Lokálne (iba pre túto hru) preložiteľné texty.
const L = {
  title: { sk: "Pixel maľovanka", cs: "Pixelové omalovánky", en: "Pixel colouring" },
  hint: {
    sk: "Vyber farbu s číslom a vyfarbi políčka s rovnakým číslom.",
    cs: "Vyber barvu s číslem a vybarvi políčka se stejným číslem.",
    en: "Pick a numbered colour and fill the squares with that number.",
  },
};

// „Ešte N políčok.“ so správnym tvarom podstatného mena.
function remainingText(n) {
  return t({
    sk: `Ešte ${n} ${n === 1 ? "políčko" : n < 5 ? "políčka" : "políčok"}.`,
    cs: `Ještě ${n} ${n === 1 ? "políčko" : n < 5 ? "políčka" : "políček"}.`,
    en: `${n} ${n === 1 ? "square" : "squares"} left.`,
  });
}

// „Je to X!“ – v angličtine so správnym členom a/an.
function itIsText(name) {
  const s = t(name);
  return t({
    sk: `Je to ${s}!`,
    cs: `Je to ${s}!`,
    en: `It's ${/^[aeiou]/i.test(s) ? "an" : "a"} ${s}!`,
  });
}

const ARTS = [
  { name: { sk: "srdce", cs: "srdce", en: "heart" }, ico: "❤️", level: 1, colors: { 1: "#e03131", 2: "#ffa8a8" }, rows: [
    "00000000", "02100110", "12111111", "11111111", "01111110", "00111100", "00011000", "00000000" ] },
  { name: { sk: "smajlík", cs: "smajlík", en: "smiley" }, ico: "😀", level: 1, colors: { 1: "#ffd43b", 2: "#343a40" }, rows: [
    "00111100", "01111110", "11211211", "11111111", "11111111", "12111121", "01122110", "00111100" ] },
  { name: { sk: "jablko", cs: "jablko", en: "apple" }, ico: "🍎", level: 1, colors: { 1: "#e03131", 2: "#40c057", 3: "#8d5524" }, rows: [
    "00003000", "00032000", "01111110", "11111111", "11111111", "11111111", "01111110", "00110110" ] },
  { name: { sk: "hríb", cs: "houba", en: "mushroom" }, ico: "🍄", level: 1, colors: { 1: "#e03131", 2: "#fff5f5", 3: "#f1d9b5" }, rows: [
    "00111100", "01211210", "11111111", "12111121", "11111111", "00333300", "00333300", "00333300" ] },
  { name: { sk: "domček", cs: "domeček", en: "house" }, ico: "🏠", level: 2, colors: { 1: "#e03131", 2: "#ffe066", 3: "#8d5524", 4: "#74c0fc", 5: "#40c057" }, rows: [
    "0000110000", "0001111000", "0011111100", "0111111110", "1111111111",
    "0222222220", "0244224420", "0244224420", "0222332220", "5555555555" ] },
  { name: { sk: "rybka", cs: "rybka", en: "fish" }, ico: "🐟", level: 2, colors: { 1: "#ff922b", 2: "#343a40", 3: "#74c0fc" }, rows: [
    "3333333313", "3333333113", "3311133113", "3111121111", "1111111111",
    "3111111113", "3311133113", "3333333113", "3333333313", "3333333333" ] },
  { name: { sk: "kvietok", cs: "kytička", en: "flower" }, ico: "🌸", level: 2, colors: { 1: "#f783ac", 2: "#ffd43b", 3: "#40c057", 4: "#8ce99a" }, rows: [
    "0001111000", "0011111100", "0111221110", "0111221110", "0011111100",
    "0001331000", "0000330000", "0004330000", "0044330000", "0000330000" ] },
  { name: { sk: "auto", cs: "auto", en: "car" }, ico: "🚗", level: 2, colors: { 1: "#339af0", 2: "#a5d8ff", 3: "#343a40", 4: "#ffd43b" }, rows: [
    "0000000000", "0000000000", "0011111100", "0122221210", "0122221210",
    "1111111111", "1111111114", "1331111331", "0330000330", "0000000000" ] },
  { name: { sk: "raketa", cs: "raketa", en: "rocket" }, ico: "🚀", level: 3, colors: { 1: "#e03131", 2: "#ced4da", 3: "#339af0", 4: "#ff922b", 5: "#ffd43b" }, rows: [
    "000001100000", "000011110000", "000111111000", "000112211000", "000122221000", "000123321000",
    "000123321000", "001122221100", "011122221110", "111112211111", "000044440000", "000005500000" ] },
  { name: { sk: "ježko", cs: "ježek", en: "hedgehog" }, ico: "🦔", level: 3, colors: { 1: "#1b4fd8", 2: "#f6c9a0", 3: "#ffffff", 4: "#1a7a3a", 5: "#111111" }, rows: [
    "000000000000", "001100000000", "011110000000", "011111111100", "111111111110", "111113311110",
    "111113431110", "111113333110", "011111222215", "011111222211", "001111122210", "000000000000" ] },
  { name: { sk: "kačička", cs: "kachnička", en: "duckling" }, ico: "🦆", level: 3, colors: { 1: "#ffd43b", 2: "#ff922b", 3: "#343a40", 4: "#74c0fc" }, rows: [
    "444444444444", "444411114444", "444131111444", "444111112224", "444111114444", "444111444444",
    "441111111444", "411111111144", "111111111114", "411111111144", "444111111444", "444444444444" ] },
  { name: { sk: "stromček", cs: "stromeček", en: "tree" }, ico: "🎄", level: 3, colors: { 1: "#2f9e44", 2: "#ffd43b", 3: "#e03131", 4: "#8d5524" }, rows: [
    "000002000000", "000011100000", "000111110000", "001113111000", "000111110000", "001111111000",
    "011131113100", "001111111000", "011111311100", "111311111311", "000004400000", "000004400000" ] },
];

const gridEl = document.getElementById("grid");
const paletteEl = document.getElementById("palette");
const statusEl = document.getElementById("status");
const winEl = document.getElementById("win");
const levelBtns = document.querySelectorAll("#levels button");

let level = Number(localStorage.getItem("pixel.level")) || 1;
let art, filled, selected, remaining, lastArt = null, painting = false;

function newGame() {
  const pool = ARTS.filter(a => a.level === level && a !== lastArt);
  art = pool[Math.floor(Math.random() * pool.length)];
  lastArt = art;
  const n = art.rows.length;
  filled = art.rows.map(r => r.split("").map(() => false));
  remaining = {};
  for (const r of art.rows) for (const ch of r) if (ch !== "0") remaining[ch] = (remaining[ch] || 0) + 1;
  selected = Object.keys(art.colors)[0];
  winEl.classList.add("hidden");
  gridEl.classList.remove("done");
  gridEl.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  gridEl.innerHTML = "";
  art.rows.forEach((row, y) => row.split("").forEach((ch, x) => {
    const d = document.createElement("div");
    d.className = "px" + (ch === "0" ? " blank" : "");
    d.textContent = ch === "0" ? "" : ch;
    d.dataset.x = x; d.dataset.y = y;
    gridEl.appendChild(d);
  }));
  renderPalette();
  updateStatus();
}

function renderPalette() {
  paletteEl.innerHTML = "";
  for (const [k, col] of Object.entries(art.colors)) {
    const b = document.createElement("button");
    b.textContent = k;
    b.style.background = col;
    b.classList.toggle("active", k === selected);
    b.classList.toggle("finished", !remaining[k]);
    b.addEventListener("pointerdown", e => {
      e.preventDefault();
      selected = k;
      [...paletteEl.children].forEach(x => x.classList.toggle("active", x.textContent === k));
    });
    paletteEl.appendChild(b);
  }
}

function updateStatus() {
  const total = Object.values(remaining).reduce((a, b) => a + b, 0);
  statusEl.textContent = total ? remainingText(total) : T("done");
}

function paint(el) {
  if (!el || !el.classList.contains("px") || el.classList.contains("blank")) return;
  const x = +el.dataset.x, y = +el.dataset.y;
  if (filled[y][x]) return;
  const ch = art.rows[y][x];
  if (ch !== selected) {
    el.classList.add("shake");
    setTimeout(() => el.classList.remove("shake"), 300);
    return;
  }
  filled[y][x] = true;
  el.style.background = art.colors[ch];
  el.classList.add("filled");
  remaining[ch]--;
  if (!remaining[ch]) renderPalette();
  updateStatus();
  if (Object.values(remaining).every(v => !v)) {
    gridEl.classList.add("done");
    document.getElementById("winIco").textContent = art.ico;
    document.getElementById("winTxt").textContent = itIsText(art.name);
    setTimeout(() => winEl.classList.remove("hidden"), 600);
  }
}

// Maľovanie ťahom: pointerdown + pohyb cez políčka.
gridEl.addEventListener("pointerdown", e => { e.preventDefault(); painting = true; paint(e.target); });
gridEl.addEventListener("pointermove", e => {
  if (!painting) return;
  paint(document.elementFromPoint(e.clientX, e.clientY));
});
document.addEventListener("pointerup", () => { painting = false; });
document.addEventListener("pointercancel", () => { painting = false; });

function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("pixel.level", level);
  syncLevelUI();
  lastArt = null;
  newGame();
}));
document.getElementById("newGame").addEventListener("click", newGame);
document.getElementById("winNext").addEventListener("click", newGame);
document.querySelectorAll("button").forEach(b => b.addEventListener("click", () => b.blur()));

function applyTexts() {
  document.title = t(L.title);
  document.getElementById("title").textContent = `🎨 ${t(L.title)}`;
  document.getElementById("lblLevel").textContent = T("difficulty");
  document.getElementById("newGame").textContent = T("newPicture");
  document.getElementById("winNext").textContent = T("nextPicture");
  document.getElementById("footTxt").textContent = t(L.hint);
  document.getElementById("backLink").textContent = T("backToGames");
}

applyTexts();
syncLevelUI();
newGame();
