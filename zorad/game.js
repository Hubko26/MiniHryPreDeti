// Zoraď – ťukaj na obrázky v správnom poradí.
const SEQS = [
  { q: "od najmenšieho po najväčšie", items: ["🐜", "🐭", "🐱", "🐶", "🐘"] },
  { q: "od najmenšieho po najväčšie", items: ["🐞", "🐸", "🐰", "🐻", "🦒"] },
  { q: "od najmenšieho po najväčšie", items: ["🥜", "🍒", "🍎", "🍈", "🍉"] },
  { q: "od najmenšieho po najväčšie", items: ["🛴", "🚲", "🚗", "🚌", "🚂"] },
  { q: "ako rastie", items: ["🥚", "🐣", "🐥", "🐔"] },
  { q: "ako rastie", items: ["🌰", "🌱", "🌿", "🌳"] },
  { q: "ako rastie", items: ["🍼", "🧒", "🧑", "🧓"] },
  { q: "ako rastie", items: ["🥚", "🐛", "🦋"] },
  { q: "od najmenšieho čísla", items: ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"] },
  { q: "od najmenšieho čísla", items: ["3️⃣", "5️⃣", "7️⃣", "9️⃣"] },
  { q: "ako ide deň", items: ["🌅", "☀️", "🌇", "🌙"] },
  { q: "od najmenej po najviac", items: ["⭐", "⭐⭐", "⭐⭐⭐", "⭐⭐⭐⭐"] },
  { q: "od najkratšieho po najdlhší", items: ["▬", "▬▬", "▬▬▬", "▬▬▬▬"] },
  { q: "od najstudenšieho po najteplejšie", items: ["🧊", "❄️", "🌤️", "🔥"] },
];
const COUNT = { 1: 3, 2: 4, 3: 5 };

Quiz.mount({
  title: "📏 Zoraď",
  key: "zorad",
  levels: 3,
  footer: "Ťukaj na obrázky v správnom poradí. ·",
  onRound(level) {
    const n = COUNT[level];
    const seq = Quiz.pick(SEQS.filter(s => s.items.length >= n));
    // vyber n položiek, zachovaj poradie
    const idx = Quiz.shuffle([...seq.items.keys()]).slice(0, n).sort((a, b) => a - b);
    const items = idx.map(i => seq.items[i]);
    Quiz.prompt(`Zoraď ${seq.q}`);
    Quiz.order(items, items);
    return items.join("");
  },
});
