// Koľko je? – počítanie a porovnávanie množstva.
const THINGS = ["🍎", "⭐", "🐟", "🎈", "🐞", "🍓", "🚗", "🐥", "🌸", "🧸", "🍪", "🐸"];
const CFG = {
  1: { mode: "count", max: 5 },
  2: { mode: "count", max: 10 },
  3: { mode: "compare", max: 8 },
  4: { mode: "count", min: 8, max: 20 },
};

function group(emoji, k) {
  return `<div class="row-emoji">${Array.from({ length: k }, () => `<div class="it">${emoji}</div>`).join("")}</div>`;
}

Quiz.mount({
  title: "🔢 Koľko je?",
  key: "pocitaj",
  levels: 4,
  footer: "Spočítaj obrázky a vyber číslo. ·",
  onRound(level) {
    const cfg = CFG[level];
    const e = Quiz.pick(THINGS);
    if (cfg.mode === "count") {
      const min = cfg.min || 1;
      const k = min + Math.floor(Math.random() * (cfg.max - min + 1));
      Quiz.prompt(`Koľko je tu ${e}${nameOf(e) ? " (" + nameOf(e) + ")" : ""}?`);
      Quiz.area(group(e, k));
      const wrong = Quiz.sample([...Array(cfg.max + 1).keys()].filter(x => x >= 1 && x !== k && Math.abs(x - k) <= 3), 2);
      Quiz.options(Quiz.shuffle([
        { html: String(k), correct: true, cls: "text" },
        ...wrong.map(w => ({ html: String(w), correct: false, cls: "text" })),
      ]));
      return e + k;
    }
    // porovnanie
    const e2 = Quiz.pick(THINGS.filter(x => x !== e));
    let a = 1 + Math.floor(Math.random() * cfg.max), b = 1 + Math.floor(Math.random() * cfg.max);
    if (a === b) b = b < cfg.max ? b + 1 : b - 1;
    Quiz.prompt("Kde je viac?");
    Quiz.options([
      { html: group(e, a), correct: a > b, cls: "grp" },
      { html: group(e2, b), correct: b > a, cls: "grp" },
    ], { cls: "wide" });
    return e + a + e2 + b;
  },
});
