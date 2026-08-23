// Doplň vzor – sekvencia sa opakuje, dieťa vyberie ďalší prvok.

const TXT = {
  title: { sk: "Doplň vzor", cs: "Doplň vzor", en: "Complete the pattern" },
  h1: { sk: "🔁 Doplň vzor", cs: "🔁 Doplň vzor", en: "🔁 Complete the pattern" },
  question: { sk: "Čo nasleduje?", cs: "Co následuje?", en: "What comes next?" },
  lookAtRepeat: { sk: "Pozri, čo sa opakuje.", cs: "Podívej se, co se opakuje.", en: "Look at what repeats." },
};

const SYMBOL_SETS = [
  ["🔴", "🔵", "🟡", "🟢", "🟣"],
  ["🍎", "🍌", "🍇", "🍓", "🥝"],
  ["🐶", "🐱", "🐭", "🐸", "🐵"],
  ["⭐", "❤️", "🔷", "🔶", "💚"],
  ["🚗", "🚌", "🚲", "✈️", "🚀"],
  ["☀️", "🌙", "⛈️", "🌈", "❄️"],
];

// Vzory: písmená = pozície v abecede symbolov. repeats = koľko opakovaní sa ukáže.
const PATTERNS = {
  1: ["AB", "AB", "AAB", "ABB"],
  2: ["AB", "AAB", "ABB", "ABC", "AABB"],
  3: ["ABC", "AABB", "ABCC", "ABAC", "ABBA", "AABBCC"],
  4: ["ABCD", "ABAC", "ABBC", "AABC", "ABCB", "ABCCB", "AABCC"],
};
const SHOWN = { 1: 3, 2: 3, 3: 2, 4: 2 }; // koľko opakovaní vzoru vidieť pred ?

const seqEl = document.getElementById("seq");
const optsEl = document.getElementById("options");
const hintEl = document.getElementById("hint");
const scoreEl = document.getElementById("score");
const levelBtns = document.querySelectorAll("#levels button");

let level = Number(localStorage.getItem("vzor.level")) || 1;
let score = 0;
let answered = false;
let correct, tries;

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => arr.slice().sort(() => Math.random() - 0.5);

function newRound() {
  answered = false;
  tries = 0;
  hintEl.textContent = "";
  const pattern = pick(PATTERNS[level]);
  const letters = [...new Set(pattern)];
  const symbols = shuffle(pick(SYMBOL_SETS)).slice(0, letters.length);
  const map = Object.fromEntries(letters.map((l, i) => [l, symbols[i]]));
  const full = pattern.repeat(SHOWN[level] + 1).split("").map(l => map[l]);
  // otáznik je na náhodnej pozícii v poslednom opakovaní (pri L1 vždy posledný)
  const lastStart = pattern.length * SHOWN[level];
  const qIndex = level === 1 ? full.length - 1 : lastStart + Math.floor(Math.random() * pattern.length);
  correct = full[qIndex];
  const shown = full.slice(0, level <= 2 ? qIndex + 1 : full.length);

  seqEl.innerHTML = "";
  shown.forEach((s, i) => {
    // pozor: premenná sa nesmie volať `t` – tak sa volá globálna prekladacia funkcia
    const tile = document.createElement("div");
    tile.className = "tile" + (i === qIndex ? " q" : "");
    tile.innerHTML = i === qIndex ? "?" : withLabel(s, "lbl sm");
    if (i === qIndex) tile.id = "qTile";
    seqEl.appendChild(tile);
  });

  // možnosti: správna + 2 iné (z použitých symbolov, prípadne doplnené z abecedy)
  const pool = shuffle(symbols.filter(s => s !== correct));
  while (pool.length < 2) {
    const extra = pick(pick(SYMBOL_SETS));
    if (extra !== correct && !pool.includes(extra)) pool.push(extra);
  }
  const options = shuffle([correct, ...pool.slice(0, 2)]);
  optsEl.innerHTML = "";
  for (const o of options) {
    const b = document.createElement("div");
    b.className = "opt";
    b.innerHTML = withLabel(o);
    b.addEventListener("pointerdown", () => answer(b, o));
    optsEl.appendChild(b);
  }
}

function answer(el, sym) {
  if (answered) return;
  if (sym === correct) {
    answered = true;
    el.classList.add("right", "bounce");
    const q = document.getElementById("qTile");
    q.innerHTML = withLabel(sym, "lbl sm");
    q.classList.add("filled");
    if (tries === 0) { score++; scoreEl.textContent = score; }
    hintEl.textContent = T("correct");
    setTimeout(newRound, 1300);
  } else {
    tries++;
    el.classList.add("wrong", "shake");
    setTimeout(() => el.classList.remove("wrong", "shake"), 500);
    hintEl.textContent = T("tryAgain") + " " + t(TXT.lookAtRepeat);
  }
}

function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("vzor.level", level);
  syncLevelUI();
  newRound();
}));

// Statické texty stránky podľa zvoleného jazyka.
document.title = t(TXT.title);
document.getElementById("title").textContent = t(TXT.h1);
document.getElementById("difflabel").textContent = T("difficulty");
document.getElementById("question").textContent = t(TXT.question);
document.getElementById("backlink").textContent = T("backToGames");

syncLevelUI();
newRound();
