// Čo bolo prvé? – zoraď obrázky príbehu podľa času.
const STORIES = [
  { items: ["🌱", "🌻", "🥀"], why: "Rastlina vyrastie, kvitne, potom zvädne." },
  { items: ["🥚", "🍳", "😋"], why: "Vajce sa usmaží a zje." },
  { items: ["🌧️", "🌈"], why: "Po daždi príde dúha." },
  { items: ["🐛", "🦋"], why: "Z húsenice je motýľ." },
  { items: ["🌑", "🌓", "🌕"], why: "Mesiac dorastá." },
  { items: ["🌾", "🍞", "🥪"], why: "Z obilia je chlieb, z chleba sendvič." },
  { items: ["🌰", "🌱", "🌳"], why: "Zo semienka vyrastie strom." },
  { items: ["🧼", "🚿", "🛁", "😴"], why: "Umyť sa a spať." },
  { items: ["🎂", "🕯️", "🎉"], why: "Torta, sviečky, oslava." },
  { items: ["🛒", "🥕", "🍲", "😋"], why: "Nákup, suroviny, varenie, jedenie." },
  { items: ["❄️", "⛄", "☀️", "💧"], why: "Sneh, snehuliak, slnko ho roztopí." },
  { items: ["🌅", "🏫", "🏠", "🌙"], why: "Ráno, škôlka, domov, noc." },
  { items: ["🧒", "🪥", "🛏️"], why: "Umyť zuby a do postele." },
  { items: ["🌧️", "☂️", "💦"], why: "Prší, dáždnik, kaluže." },
  { items: ["🐔", "🥚", "🐣"], why: "Sliepka, vajce, kuriatko." },
  { items: ["🎣", "🐟", "🍽️"], why: "Chytiť rybu a zjesť." },
  { items: ["📦", "🎁", "😃"], why: "Zabaliť darček, radosť." },
];
const COUNT = { 1: 2, 2: 3, 3: 4 };

Quiz.mount({
  title: "⏳ Čo bolo prvé?",
  key: "pribeh",
  levels: 3,
  footer: "Ťukaj na obrázky tak, ako išli za sebou. ·",
  onRound(level) {
    const n = COUNT[level];
    const pool = STORIES.filter(s => s.items.length >= n);
    const s = Quiz.pick(pool.length ? pool : STORIES);
    const idx = Quiz.shuffle([...s.items.keys()]).slice(0, Math.min(n, s.items.length)).sort((a, b) => a - b);
    const items = idx.map(i => s.items[i]);
    Quiz.prompt("Čo bolo prvé? Zoraď podľa poradia.");
    Quiz.order(items, items, s.why);
    return items.join("");
  },
});
