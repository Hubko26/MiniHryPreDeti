// Tiene – ku ktorému obrázku patrí tieň?
const GROUPS = [
  ["🐶", "🐱", "🐭", "🐰", "🦊", "🐻"], ["🐘", "🦒", "🦓", "🐪", "🦏", "🦛"], ["🐟", "🐬", "🦈", "🐙", "🦀", "🐢"],
  ["🍎", "🍌", "🍇", "🍓", "🍍", "🍉"], ["🚗", "🚌", "🚲", "✈️", "🚁", "🚀"], ["⭐", "❤️", "🌙", "☁️", "⚡", "🌈"],
  ["🦋", "🐝", "🐞", "🐌", "🐜", "🕷️"], ["🌳", "🌵", "🌻", "🌷", "🍄", "🌴"], ["🧸", "🪁", "⚽", "🎸", "🎈", "🧩"],
];
const CFG = { 1: { opts: 3, rot: false }, 2: { opts: 4, rot: false }, 3: { opts: 4, rot: true } };

Quiz.mount({
  title: "🌑 Tiene",
  key: "tiene",
  levels: 3,
  footer: "Ktorý tieň patrí k obrázku? ·",
  onRound(level) {
    const { opts, rot } = CFG[level];
    const g = Quiz.pick(GROUPS);
    const items = Quiz.sample(g, opts);
    const target = items[0];
    Quiz.prompt(`<span style="font-size:4rem">${target}</span><br>${nameOf(target) ? nameOf(target) + " – " : ""}ktorý tieň je jeho?`);
    const list = Quiz.shuffle(items.map(it => {
      const t = rot ? `transform: rotate(${Quiz.pick([-30, 30, 90, 180])}deg) scaleX(${Quiz.pick([1, -1])})` : "";
      return { html: `<span class="silhouette" style="display:inline-block;${t}">${it}</span>`, correct: it === target };
    }));
    Quiz.options(list, { noLabel: true });
    return target + items.join("");
  },
});
