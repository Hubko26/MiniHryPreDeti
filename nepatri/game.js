// Čo nepatrí do skupiny – 3 obrázky z jednej kategórie + 1 z inej.

const CATEGORIES = [
  { name: "zvieratá", items: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🦆", "🦉", "🐴", "🦄", "🐢", "🐍", "🦋", "🐝", "🐞", "🐠", "🐬", "🐘", "🦒"] },
  { name: "ovocie", items: ["🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🍒", "🍑", "🥝", "🍍", "🥭", "🫐"] },
  { name: "zelenina", items: ["🥕", "🌽", "🥦", "🥒", "🍅", "🧅", "🥔", "🍆", "🫑", "🥬"] },
  { name: "dopravné prostriedky", items: ["🚗", "🚕", "🚌", "🚑", "🚒", "🚜", "🚲", "🏍️", "🚂", "✈️", "🚁", "🚀", "⛵", "🚢"] },
  { name: "oblečenie", items: ["👕", "👖", "🧥", "👗", "🧦", "🧢", "👟", "🥾", "🧤", "🧣", "👒", "🩳"] },
  { name: "jedlo", items: ["🍕", "🍔", "🌭", "🍟", "🥪", "🍝", "🍜", "🥞", "🍩", "🍪", "🎂", "🍦", "🧁", "🥐"] },
  { name: "hračky a hry", items: ["⚽", "🏀", "🎾", "🧸", "🪁", "🎲", "🧩", "🎯", "🪀", "🛴"] },
  { name: "nástroje", items: ["🔨", "🪛", "🔧", "🪚", "✂️", "🧰", "🪜", "🔦"] },
  { name: "hudobné nástroje", items: ["🎸", "🎻", "🎹", "🥁", "🎺", "🎷", "🪗"] },
  { name: "počasie", items: ["☀️", "🌧️", "⛈️", "🌈", "❄️", "🌪️", "☁️", "🌙"] },
  { name: "tváre", items: ["😀", "😂", "😍", "😴", "😎", "🤔", "😢", "😡"] },
  { name: "tvary", items: ["🔴", "🟠", "🟡", "🟢", "🔵", "🟣", "🟥", "🟧", "🟨", "🟩", "🟦", "🟪"] },
  { name: "morské zvieratá", items: ["🐠", "🐟", "🐬", "🐳", "🦈", "🐙", "🦀", "🦐", "🐚"] },
  { name: "vtáky", items: ["🐔", "🐧", "🦆", "🦉", "🦅", "🦜", "🐦", "🦩"] },
  { name: "hmyz", items: ["🐝", "🐞", "🦋", "🐜", "🦗", "🪲", "🐛"] },
];

// Obtiažnosť 1: jasne odlišné kategórie.
// Obtiažnosť 2: aj príbuzné (ovocie vs zelenina, morské vs ostatné zvieratá).
// Obtiažnosť 3: vnútri kategórie podľa farby – všetko rovnaká farba, jedno iné.
const CONFUSABLE = [
  ["ovocie", "zelenina"], ["zvieratá", "morské zvieratá"], ["zvieratá", "vtáky"],
  ["zvieratá", "hmyz"], ["jedlo", "ovocie"], ["hračky a hry", "nástroje"],
  ["vtáky", "hmyz"],
];
const COLOR_SETS = {
  červená: ["🍎", "🍓", "🍒", "🍅", "🚗", "🌹", "🧧", "❤️"],
  žltá: ["🍌", "🍋", "🌽", "⭐", "🐥", "🌻", "🧀", "💛"],
  zelená: ["🥦", "🥒", "🐸", "🌳", "🍀", "🐢", "🥝", "💚"],
  modrá: ["🐳", "💙", "🧢", "🫐", "🐟", "🌊", "🔵", "🧊"],
  oranžová: ["🍊", "🥕", "🎃", "🦊", "🍑", "🧡", "🏀", "🟠"],
};

const levelBtns = document.querySelectorAll("#levels button");
const cardsEl = document.getElementById("cards");
const hintEl = document.getElementById("hint");
const nextBtn = document.getElementById("next");
const scoreEl = document.getElementById("score");
const questionEl = document.getElementById("question");

let level = Number(localStorage.getItem("nepatri.level")) || 1;
let score = 0;
let answered = false;
let lastKey = "";

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => arr.slice().sort(() => Math.random() - 0.5);
function sample(arr, n, exclude = []) {
  return shuffle(arr.filter(x => !exclude.includes(x))).slice(0, n);
}
const byName = n => CATEGORIES.find(c => c.name === n);

function makeRound() {
  if (level === 3) {
    const colors = Object.keys(COLOR_SETS);
    const main = pick(colors);
    const other = pick(colors.filter(c => c !== main));
    const same = sample(COLOR_SETS[main], 3);
    const odd = pick(COLOR_SETS[other].filter(x => !COLOR_SETS[main].includes(x)));
    return { items: shuffle([...same, odd]), odd, why: `Všetko je ${main} farba, iba toto nie.` };
  }
  let mainCat, oddCat;
  if (level === 2 && Math.random() < 0.7) {
    const pair = shuffle(pick(CONFUSABLE));
    mainCat = byName(pair[0]); oddCat = byName(pair[1]);
  } else {
    const basic = CATEGORIES.filter(c => !["morské zvieratá", "vtáky", "hmyz"].includes(c.name));
    mainCat = pick(basic);
    const far = basic.filter(c => c !== mainCat && !CONFUSABLE.some(p => p.includes(c.name) && p.includes(mainCat.name)));
    oddCat = pick(far);
  }
  const same = sample(mainCat.items, 3);
  const odd = pick(oddCat.items.filter(x => !mainCat.items.includes(x)));
  return { items: shuffle([...same, odd]), odd, why: `Toto je ${oddCat.name}, ostatné sú ${mainCat.name}.` };
}

let round;
function newRound() {
  do { round = makeRound(); } while (round.items.join() === lastKey);
  lastKey = round.items.join();
  answered = false;
  hintEl.textContent = "";
  nextBtn.hidden = true;
  questionEl.textContent = level === 3 ? "Ktorá farba sem nepatrí?" : "Ktorý obrázok sem nepatrí?";
  cardsEl.innerHTML = "";
  for (const it of round.items) {
    const d = document.createElement("div");
    d.className = "card";
    d.innerHTML = withLabel(it);
    d.addEventListener("pointerdown", () => answer(d, it));
    cardsEl.appendChild(d);
  }
}

function answer(cardEl, item) {
  if (answered) return;
  if (item === round.odd) {
    answered = true;
    cardEl.classList.add("right", "bounce");
    [...cardsEl.children].forEach(c => { if (c !== cardEl) c.classList.add("dim"); });
    score++;
    scoreEl.textContent = score;
    hintEl.textContent = "✅ Správne! " + round.why;
    nextBtn.hidden = false;
    setTimeout(newRound, 1800);
  } else {
    cardEl.classList.add("wrong", "shake");
    setTimeout(() => cardEl.classList.remove("wrong", "shake"), 500);
    hintEl.textContent = "Skús ešte raz.";
  }
}

function syncLevelUI() {
  levelBtns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
}
levelBtns.forEach(b => b.addEventListener("click", () => {
  level = Number(b.dataset.level);
  localStorage.setItem("nepatri.level", level);
  syncLevelUI();
  newRound();
}));
nextBtn.addEventListener("click", newRound);

syncLevelUI();
newRound();
