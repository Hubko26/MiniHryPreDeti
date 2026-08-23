// Nájdi rozdiel – mriežka rovnakých obrázkov, jeden je iný.
const EASY = [["🐶", "🐱"], ["🍎", "🍌"], ["⭐", "❤️"], ["🚗", "🚲"], ["🐸", "🐵"], ["🌻", "🌳"], ["⚽", "🏀"], ["🔴", "🔵"]];
const HARD = [["🐱", "🐈"], ["🙂", "🙃"], ["🍎", "🍏"], ["🐶", "🐕"], ["😀", "😃"], ["🌝", "🌚"], ["🟥", "🟧"], ["🔶", "🔷"],
  ["🐢", "🐊"], ["🍪", "🍩"], ["🐓", "🐔"], ["🌷", "🌹"], ["🚙", "🚗"], ["😺", "😸"], ["🟢", "🟩"], ["⬆️", "↗️"]];
const CFG = { 1: { n: 3, set: EASY }, 2: { n: 4, set: EASY }, 3: { n: 4, set: HARD }, 4: { n: 5, set: HARD } };

Quiz.mount({
  title: { sk: "🔎 Nájdi rozdiel", cs: "🔎 Najdi rozdíl", en: "🔎 Spot the difference" },
  key: "rozdiel",
  levels: 4,
  footer: {
    sk: "Jeden obrázok je iný ako ostatné. Nájdi ho. ·",
    cs: "Jeden obrázek je jiný než ostatní. Najdi ho. ·",
    en: "One picture is different from the others. Find it. ·",
  },
  onRound(level) {
    const { n, set } = CFG[level];
    const [a, b] = Quiz.shuffle(Quiz.pick(set));
    const idx = Math.floor(Math.random() * n * n);
    Quiz.prompt({ sk: "Ktorý obrázok je iný?", cs: "Který obrázek je jiný?", en: "Which picture is different?" });
    const area = Quiz.area(`<div class="grid" style="grid-template-columns:repeat(${n},1fr)"></div>`);
    const grid = area.querySelector(".grid");
    for (let i = 0; i < n * n; i++) {
      const d = document.createElement("div");
      d.className = "cell";
      d.textContent = i === idx ? b : a;
      d.addEventListener("pointerdown", e => {
        e.preventDefault();
        if (Quiz.answered) return;
        if (i === idx) { d.classList.add("right", "bounce"); Quiz.markCorrect(); }
        else Quiz.markWrong(d);
      });
      grid.appendChild(d);
    }
    return a + b + idx;
  },
});
