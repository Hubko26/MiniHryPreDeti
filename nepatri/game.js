// Čo nepatrí do skupiny – 3 obrázky z jednej kategórie + 1 z inej.

// `id` je stabilný kľúč (nemení sa s jazykom) – podľa neho sa porovnávajú kategórie.
// `name` = množné číslo („ostatné sú …“), `one` = jednotné číslo („Toto je …“).
const CATEGORIES = [
  { id: "animals", name: { sk: "zvieratá", cs: "zvířata", en: "animals" }, one: { sk: "zviera", cs: "zvíře", en: "an animal" },
    items: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🦆", "🦉", "🐴", "🦄", "🐢", "🐍", "🦋", "🐝", "🐞", "🐠", "🐬", "🐘", "🦒"] },
  { id: "fruit", name: { sk: "ovocie", cs: "ovoce", en: "fruit" }, one: { sk: "ovocie", cs: "ovoce", en: "a fruit" },
    items: ["🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🍒", "🍑", "🥝", "🍍", "🥭", "🫐"] },
  { id: "vegetables", name: { sk: "zelenina", cs: "zelenina", en: "vegetables" }, one: { sk: "zelenina", cs: "zelenina", en: "a vegetable" },
    items: ["🥕", "🌽", "🥦", "🥒", "🍅", "🧅", "🥔", "🍆", "🫑", "🥬"] },
  { id: "vehicles", name: { sk: "dopravné prostriedky", cs: "dopravní prostředky", en: "vehicles" }, one: { sk: "dopravný prostriedok", cs: "dopravní prostředek", en: "a vehicle" },
    items: ["🚗", "🚕", "🚌", "🚑", "🚒", "🚜", "🚲", "🏍️", "🚂", "✈️", "🚁", "🚀", "⛵", "🚢"] },
  { id: "clothes", name: { sk: "oblečenie", cs: "oblečení", en: "clothes" }, one: { sk: "oblečenie", cs: "oblečení", en: "a piece of clothing" },
    items: ["👕", "👖", "🧥", "👗", "🧦", "🧢", "👟", "🥾", "🧤", "🧣", "👒", "🩳"] },
  { id: "food", name: { sk: "jedlo", cs: "jídlo", en: "food" }, one: { sk: "jedlo", cs: "jídlo", en: "food" },
    items: ["🍕", "🍔", "🌭", "🍟", "🥪", "🍝", "🍜", "🥞", "🍩", "🍪", "🎂", "🍦", "🧁", "🥐"] },
  { id: "toys", name: { sk: "hračky a hry", cs: "hračky a hry", en: "toys and games" }, one: { sk: "hračka", cs: "hračka", en: "a toy" },
    items: ["⚽", "🏀", "🎾", "🧸", "🪁", "🎲", "🧩", "🎯", "🪀", "🛴"] },
  { id: "tools", name: { sk: "nástroje", cs: "nástroje", en: "tools" }, one: { sk: "nástroj", cs: "nástroj", en: "a tool" },
    items: ["🔨", "🪛", "🔧", "🪚", "✂️", "🧰", "🪜", "🔦"] },
  { id: "instruments", name: { sk: "hudobné nástroje", cs: "hudební nástroje", en: "musical instruments" }, one: { sk: "hudobný nástroj", cs: "hudební nástroj", en: "a musical instrument" },
    items: ["🎸", "🎻", "🎹", "🥁", "🎺", "🎷", "🪗"] },
  { id: "weather", name: { sk: "počasie", cs: "počasí", en: "weather" }, one: { sk: "počasie", cs: "počasí", en: "weather" },
    items: ["☀️", "🌧️", "⛈️", "🌈", "❄️", "🌪️", "☁️", "🌙"] },
  { id: "faces", name: { sk: "tváre", cs: "obličeje", en: "faces" }, one: { sk: "tvár", cs: "obličej", en: "a face" },
    items: ["😀", "😂", "😍", "😴", "😎", "🤔", "😢", "😡"] },
  { id: "shapes", name: { sk: "tvary", cs: "tvary", en: "shapes" }, one: { sk: "tvar", cs: "tvar", en: "a shape" },
    items: ["🔴", "🟠", "🟡", "🟢", "🔵", "🟣", "🟥", "🟧", "🟨", "🟩", "🟦", "🟪"] },
  { id: "seaAnimals", name: { sk: "morské zvieratá", cs: "mořská zvířata", en: "sea animals" }, one: { sk: "morské zviera", cs: "mořské zvíře", en: "a sea animal" },
    items: ["🐠", "🐟", "🐬", "🐳", "🦈", "🐙", "🦀", "🦐", "🐚"] },
  { id: "birds", name: { sk: "vtáky", cs: "ptáci", en: "birds" }, one: { sk: "vták", cs: "pták", en: "a bird" },
    items: ["🐔", "🐧", "🦆", "🦉", "🦅", "🦜", "🐦", "🦩"] },
  { id: "insects", name: { sk: "hmyz", cs: "hmyz", en: "insects" }, one: { sk: "hmyz", cs: "hmyz", en: "an insect" },
    items: ["🐝", "🐞", "🦋", "🐜", "🦗", "🪲", "🐛"] },
];

// Obtiažnosť 1: jasne odlišné kategórie.
// Obtiažnosť 2: aj príbuzné (ovocie vs zelenina, morské vs ostatné zvieratá).
// Obtiažnosť 3: vnútri kategórie podľa farby – všetko rovnaká farba, jedno iné.
// Dvojice sa porovnávajú podľa `id`, nie podľa preloženého mena.
const CONFUSABLE = [
  ["fruit", "vegetables"], ["animals", "seaAnimals"], ["animals", "birds"],
  ["animals", "insects"], ["food", "fruit"], ["toys", "tools"],
  ["birds", "insects"],
];
const COLOR_SETS = [
  { name: { sk: "červená", cs: "červená", en: "red" }, items: ["🍎", "🍓", "🍒", "🍅", "🚗", "🌹", "🧧", "❤️"] },
  { name: { sk: "žltá", cs: "žlutá", en: "yellow" }, items: ["🍌", "🍋", "🌽", "⭐", "🐥", "🌻", "🧀", "💛"] },
  { name: { sk: "zelená", cs: "zelená", en: "green" }, items: ["🥦", "🥒", "🐸", "🌳", "🍀", "🐢", "🥝", "💚"] },
  { name: { sk: "modrá", cs: "modrá", en: "blue" }, items: ["🐳", "💙", "🧢", "🫐", "🐟", "🌊", "🔵", "🧊"] },
  { name: { sk: "oranžová", cs: "oranžová", en: "orange" }, items: ["🍊", "🥕", "🎃", "🦊", "🍑", "🧡", "🏀", "🟠"] },
];

const TXT = {
  title: { sk: "Čo nepatrí do skupiny?", cs: "Co nepatří do skupiny?", en: "What doesn't belong?" },
  h1: { sk: "🔍 Čo nepatrí do skupiny?", cs: "🔍 Co nepatří do skupiny?", en: "🔍 What doesn't belong?" },
  askPicture: { sk: "Ktorý obrázok sem nepatrí?", cs: "Který obrázek sem nepatří?", en: "Which picture doesn't belong here?" },
  askColor: { sk: "Ktorá farba sem nepatrí?", cs: "Která barva sem nepatří?", en: "Which colour doesn't belong here?" },
};

const whyColor = color => t({
  sk: `Všetko je ${t(color)} farba, iba toto nie.`,
  cs: `Všechno je ${t(color)} barva, jenom tohle ne.`,
  en: `Everything is ${t(color)}, only this one isn't.`,
});

const whyCategory = (oddCat, mainCat) => t({
  sk: `Toto je ${t(oddCat.one)}, ostatné sú ${t(mainCat.name)}.`,
  cs: `Tohle je ${t(oddCat.one)}, ostatní jsou ${t(mainCat.name)}.`,
  en: `This is ${t(oddCat.one)}, the others are ${t(mainCat.name)}.`,
});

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
const byId = id => CATEGORIES.find(c => c.id === id);

function makeRound() {
  if (level === 3) {
    const main = pick(COLOR_SETS);
    const other = pick(COLOR_SETS.filter(c => c !== main));
    const same = sample(main.items, 3);
    const odd = pick(other.items.filter(x => !main.items.includes(x)));
    return { items: shuffle([...same, odd]), odd, why: whyColor(main.name) };
  }
  let mainCat, oddCat;
  if (level === 2 && Math.random() < 0.7) {
    const pair = shuffle(pick(CONFUSABLE));
    mainCat = byId(pair[0]); oddCat = byId(pair[1]);
  } else {
    const basic = CATEGORIES.filter(c => !["seaAnimals", "birds", "insects"].includes(c.id));
    mainCat = pick(basic);
    const far = basic.filter(c => c !== mainCat && !CONFUSABLE.some(p => p.includes(c.id) && p.includes(mainCat.id)));
    oddCat = pick(far);
  }
  const same = sample(mainCat.items, 3);
  const odd = pick(oddCat.items.filter(x => !mainCat.items.includes(x)));
  return { items: shuffle([...same, odd]), odd, why: whyCategory(oddCat, mainCat) };
}

let round;
function newRound() {
  do { round = makeRound(); } while (round.items.join() === lastKey);
  lastKey = round.items.join();
  answered = false;
  hintEl.textContent = "";
  nextBtn.hidden = true;
  questionEl.textContent = t(level === 3 ? TXT.askColor : TXT.askPicture);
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
    hintEl.textContent = T("correct") + " " + round.why;
    nextBtn.hidden = false;
    setTimeout(newRound, 1800);
  } else {
    cardEl.classList.add("wrong", "shake");
    setTimeout(() => cardEl.classList.remove("wrong", "shake"), 500);
    hintEl.textContent = T("tryAgain");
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

// Statické texty stránky podľa zvoleného jazyka.
document.title = t(TXT.title);
document.getElementById("title").textContent = t(TXT.h1);
document.getElementById("difflabel").textContent = T("difficulty");
document.getElementById("backlink").textContent = T("backToGames");
nextBtn.textContent = T("next");

syncLevelUI();
newRound();
