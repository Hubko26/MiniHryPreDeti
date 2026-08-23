// Tiene – ku ktorému obrázku patrí tieň?
const GROUPS = [
  ["🐶", "🐱", "🐭", "🐰", "🦊", "🐻"], ["🐘", "🦒", "🦓", "🐪", "🦏", "🦛"], ["🐟", "🐬", "🦈", "🐙", "🦀", "🐢"],
  ["🍎", "🍌", "🍇", "🍓", "🍍", "🍉"], ["🚗", "🚌", "🚲", "✈️", "🚁", "🚀"], ["⭐", "❤️", "🌙", "☁️", "⚡", "🌈"],
  ["🦋", "🐝", "🐞", "🐌", "🐜", "🕷️"], ["🌳", "🌵", "🌻", "🌷", "🍄", "🌴"], ["🧸", "🪁", "⚽", "🎸", "🎈", "🧩"],
];
const CFG = { 1: { opts: 3, rot: false }, 2: { opts: 4, rot: false }, 3: { opts: 4, rot: true } };

Quiz.mount({
  title: { sk: "🌑 Tiene", cs: "🌑 Stíny", en: "🌑 Shadows" },
  key: "tiene",
  levels: 3,
  footer: {
    sk: "Ktorý tieň patrí k obrázku? ·",
    cs: "Který stín patří k obrázku? ·",
    en: "Which shadow belongs to the picture? ·",
  },
  onRound(level) {
    const { opts, rot } = CFG[level];
    const g = Quiz.pick(GROUPS);
    const items = Quiz.sample(g, opts);
    const target = items[0];
    const nm = nameOf(target);
    const question = nm
      ? { sk: `${nm} – ktorý tieň je jeho?`, cs: `${nm} – který stín je jeho?`, en: `${nm} – which shadow is its own?` }
      : { sk: "Ktorý tieň je jeho?", cs: "Který stín je jeho?", en: "Which shadow is its own?" };
    Quiz.prompt(`<span style="font-size:4rem">${target}</span><br>${t(question)}`);
    const list = Quiz.shuffle(items.map(it => {
      const tr = rot ? `transform: rotate(${Quiz.pick([-30, 30, 90, 180])}deg) scaleX(${Quiz.pick([1, -1])})` : "";
      return { html: `<span class="silhouette" style="display:inline-block;${tr}">${it}</span>`, correct: it === target };
    }));
    Quiz.options(list, { noLabel: true });
    return target + items.join("");
  },
});
