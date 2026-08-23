// Zoraď – ťukaj na obrázky v správnom poradí.
const SMALL_BIG = { sk: "od najmenšieho po najväčšie", cs: "od nejmenšího po největší", en: "from smallest to biggest" };
const GROWS = { sk: "ako rastie", cs: "jak roste", en: "as they grow" };
const SMALL_NUM = { sk: "od najmenšieho čísla", cs: "od nejmenšího čísla", en: "from the smallest number" };
const DAY = { sk: "ako ide deň", cs: "jak jde den", en: "through the day" };
const FEW_MANY = { sk: "od najmenej po najviac", cs: "od nejméně po nejvíce", en: "from fewest to most" };
const SHORT_LONG = { sk: "od najkratšieho po najdlhší", cs: "od nejkratšího po nejdelší", en: "from shortest to longest" };
const COLD_HOT = { sk: "od najstudenšieho po najteplejšie", cs: "od nejstudenějšího po nejteplejší", en: "from coldest to hottest" };

const SEQS = [
  { q: SMALL_BIG, items: ["🐜", "🐭", "🐱", "🐶", "🐘"] },
  { q: SMALL_BIG, items: ["🐞", "🐸", "🐰", "🐻", "🦒"] },
  { q: SMALL_BIG, items: ["🥜", "🍒", "🍎", "🍈", "🍉"] },
  { q: SMALL_BIG, items: ["🛴", "🚲", "🚗", "🚌", "🚂"] },
  { q: GROWS, items: ["🥚", "🐣", "🐥", "🐔"] },
  { q: GROWS, items: ["🌰", "🌱", "🌿", "🌳"] },
  { q: GROWS, items: ["🍼", "🧒", "🧑", "🧓"] },
  { q: GROWS, items: ["🥚", "🐛", "🦋"] },
  { q: SMALL_NUM, items: ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"] },
  { q: SMALL_NUM, items: ["3️⃣", "5️⃣", "7️⃣", "9️⃣"] },
  { q: DAY, items: ["🌅", "☀️", "🌇", "🌙"] },
  { q: FEW_MANY, items: ["⭐", "⭐⭐", "⭐⭐⭐", "⭐⭐⭐⭐"] },
  { q: SHORT_LONG, items: ["▬", "▬▬", "▬▬▬", "▬▬▬▬"] },
  { q: COLD_HOT, items: ["🧊", "❄️", "🌤️", "🔥"] },
];
const COUNT = { 1: 3, 2: 4, 3: 5 };

Quiz.mount({
  title: { sk: "📏 Zoraď", cs: "📏 Seřaď", en: "📏 Put in Order" },
  key: "zorad",
  levels: 3,
  footer: {
    sk: "Ťukaj na obrázky v správnom poradí. ·",
    cs: "Klikej na obrázky ve správném pořadí. ·",
    en: "Tap the pictures in the right order. ·",
  },
  onRound(level) {
    const n = COUNT[level];
    const seq = Quiz.pick(SEQS.filter(s => s.items.length >= n));
    // vyber n položiek, zachovaj poradie
    const idx = Quiz.shuffle([...seq.items.keys()]).slice(0, n).sort((a, b) => a - b);
    const items = idx.map(i => seq.items[i]);
    Quiz.prompt({
      sk: `Zoraď ${seq.q.sk}`,
      cs: `Seřaď ${seq.q.cs}`,
      en: `Put them in order ${seq.q.en}`,
    });
    Quiz.order(items, items);
    return items.join("");
  },
});
