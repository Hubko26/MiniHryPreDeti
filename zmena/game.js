// Čo sa zmenilo – ukáže rad, zakryje, jeden obrázok sa vymení alebo zmizne.
const POOL = ["🐶", "🐱", "🐭", "🐸", "🐵", "🐼", "🦊", "🐻", "🍎", "🍌", "🍇", "🍓", "🚗", "🚲", "✈️", "🚀",
  "⭐", "❤️", "🌙", "☀️", "🎈", "🎁", "⚽", "🧸", "🌻", "🌳", "🍕", "🍩"];
const CFG = {
  1: { n: 3, mode: "replace", show: 3000 },
  2: { n: 4, mode: "replace", show: 3000 },
  3: { n: 5, mode: "missing", show: 3500 },
  4: { n: 6, mode: "missing", show: 3500 },
};
let roundId = 0; // starý časovač nesmie zasiahnuť nové kolo

Quiz.mount({
  title: { sk: "👀 Čo sa zmenilo?", cs: "👀 Co se změnilo?", en: "👀 What changed?" },
  key: "zmena",
  levels: 4,
  footer: {
    sk: "Dobre si pozri rad, potom sa zakryje. ·",
    cs: "Dobře si prohlédni řadu, potom se zakryje. ·",
    en: "Look at the row carefully, then it gets covered. ·",
  },
  onRound(level) {
    const { n, mode, show } = CFG[level];
    const myRound = ++roundId;
    const items = Quiz.sample(POOL, n);
    const idx = Math.floor(Math.random() * n);
    const newItem = Quiz.pick(POOL.filter(x => !items.includes(x)));
    Quiz.prompt({ sk: "Zapamätaj si rad…", cs: "Zapamatuj si řadu…", en: "Remember the row…" });
    const area = Quiz.area(`<div class="row-emoji" id="row">${items.map(i => `<div class="it">${withLabel(i)}</div>`).join("")}</div>`);
    const row = area.querySelector("#row");
    const countdown = n => t({ sk: `Zakryje sa o ${n}…`, cs: `Zakryje se za ${n}…`, en: `Hiding in ${n}…` });
    let secs = Math.ceil(show / 1000);
    Quiz.hint(countdown(secs));
    const iv = setInterval(() => { secs--; if (secs > 0) Quiz.hint(countdown(secs)); }, 1000);

    setTimeout(() => {
      clearInterval(iv);
      if (Quiz.answered || myRound !== roundId) return;
      [...row.children].forEach(c => c.innerHTML = "❓");
      Quiz.hint("");
      setTimeout(() => {
        if (myRound !== roundId) return;
        if (mode === "replace") {
          const changed = items.slice();
          changed[idx] = newItem;
          [...row.children].forEach((c, i) => {
            c.innerHTML = withLabel(changed[i]);
            c.style.cursor = "pointer";
            c.addEventListener("pointerdown", e => {
              e.preventDefault();
              if (Quiz.answered) return;
              if (i === idx) {
                c.classList.add("bounce"); c.style.background = "#b9f2c4";
                Quiz.markCorrect({
                  sk: `Predtým tam bolo ${items[idx]}.`,
                  cs: `Předtím tam bylo ${items[idx]}.`,
                  en: `Before there was ${items[idx]}.`,
                });
              }
              else Quiz.markWrong(c);
            });
          });
          Quiz.prompt({
            sk: "Ktorý obrázok sa zmenil? Ťukni naň.",
            cs: "Který obrázek se změnil? Klepni na něj.",
            en: "Which picture changed? Tap it.",
          });
        } else {
          const remaining = items.filter((_, i) => i !== idx);
          row.innerHTML = remaining.map(i => `<div class="it">${withLabel(i)}</div>`).join("");
          Quiz.prompt({ sk: "Ktorý obrázok zmizol?", cs: "Který obrázek zmizel?", en: "Which picture disappeared?" });
          const distract = Quiz.sample(POOL.filter(x => !items.includes(x)), 2);
          Quiz.options(Quiz.shuffle([
            { html: items[idx], correct: true },
            ...distract.map(d => ({ html: d, correct: false })),
          ]));
        }
      }, 900);
    }, show);
    return items.join("");
  },
});
