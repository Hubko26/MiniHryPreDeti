// Váha – čo je ťažšie? Neskôr jednoduché obrázkové rovnice.
const WEIGHTS = [["🐭", 1], ["🐱", 2], ["🐶", 3], ["🐷", 4], ["🐻", 5], ["🐘", 8]];
const ANIMALS = {
  "🐭": { sk: "myš", cs: "myš", en: "mouse" },
  "🐱": { sk: "mačka", cs: "kočka", en: "cat" },
  "🐶": { sk: "pes", cs: "pes", en: "dog" },
  "🐷": { sk: "prasa", cs: "prase", en: "pig" },
  "🐻": { sk: "medveď", cs: "medvěd", en: "bear" },
  "🐘": { sk: "slon", cs: "slon", en: "elephant" },
};
const animal = e => (ANIMALS[e] ? t(ANIMALS[e]) : e);
const LEVELS = 3;

function pan(items) {
  return `<div class="pan"><div class="items">${items.map(i => `<span>${i}</span>`).join("")}</div><div class="dish"></div></div>`;
}
function scale(left, right, tilt = 0) {
  return `<div class="scale" style="--tilt:${tilt}deg">
    <div class="beam">${pan(left)}${pan(right)}</div>
    <div class="post"></div></div>`;
}

Quiz.mount({
  title: { sk: "⚖️ Váha", cs: "⚖️ Váha", en: "⚖️ Balance scale" },
  key: "vaha",
  levels: LEVELS,
  footer: { sk: "Čo je ťažšie? ·", cs: "Co je těžší? ·", en: "Which is heavier? ·" },
  onRound(level) {
    if (level <= 2) {
      // L1: jedno zviera vs jedno. L2: viac menších vs jedno väčšie (súčet)
      let L, R, wl, wr;
      if (level === 1) {
        const [a, b] = Quiz.sample(WEIGHTS, 2);
        L = [a[0]]; R = [b[0]]; wl = a[1]; wr = b[1];
      } else {
        const big = Quiz.pick(WEIGHTS.slice(2));
        const small = Quiz.pick(WEIGHTS.filter(w => w[1] < big[1]));
        const k = 1 + Math.floor(Math.random() * 3);
        L = Array(k).fill(small[0]); R = [big[0]]; wl = small[1] * k; wr = big[1];
        if (wl === wr) { L.push(small[0]); wl += small[1]; }
        if (Math.random() < 0.5) { [L, R] = [R, L]; [wl, wr] = [wr, wl]; }
      }
      Quiz.prompt({ sk: "Ktorá strana je ťažšia?", cs: "Která strana je těžší?", en: "Which side is heavier?" });
      const area = Quiz.area(scale(L, R));
      const pans = area.querySelectorAll(".pan");
      const sc = area.querySelector(".scale");
      pans.forEach((p, i) => p.addEventListener("pointerdown", e => {
        e.preventDefault();
        if (Quiz.answered) return;
        const heavierLeft = wl > wr;
        if ((i === 0) === heavierLeft) {
          sc.style.setProperty("--tilt", heavierLeft ? "-12deg" : "12deg");
          p.classList.add("right");
          Quiz.markCorrect(level === 1
            ? `${animal(L[0])} vs. ${animal(R[0])}.`
            : {
                sk: `${L.length}× ${L[0]} je ${wl > wr ? "viac" : "menej"} ako ${R.length}× ${R[0]}.`,
                cs: `${L.length}× ${L[0]} je ${wl > wr ? "více" : "méně"} než ${R.length}× ${R[0]}.`,
                en: `${L.length}× ${L[0]} is ${wl > wr ? "heavier" : "lighter"} than ${R.length}× ${R[0]}.`,
              });
        } else Quiz.markWrong(p);
      }));
      return L.join("") + R.join("");
    }
    // L3: rovnica – 🍎🍎 = 🍉. Koľko 🍎 vyváži 🍉🍉?
    const [a, b] = Quiz.sample(["🍎", "🍐", "🍊", "🥕", "🍓", "🥝"], 2);
    const k = 2 + Math.floor(Math.random() * 2); // 2 alebo 3 malé = 1 veľké
    const big = Quiz.pick(["🍉", "🍈", "🎃", "🍍"]);
    const m = 1 + Math.floor(Math.random() * 2);   // koľko veľkých sa pýtame (1–2)
    const answer = k * m;
    Quiz.prompt({
      sk: `Koľko ${a} vyváži ${big.repeat(m)}?`,
      cs: `Kolik ${a} vyváží ${big.repeat(m)}?`,
      en: `How many ${a} balance ${big.repeat(m)}?`,
    });
    Quiz.area(scale(Array(k).fill(a), [big]) + `<div class="eq">${a.repeat(k)} = ${big}</div>`);
    const wrong = Quiz.sample([answer - 1, answer + 1, answer + 2, answer - 2].filter(x => x >= 1 && x !== answer), 2);
    Quiz.options(Quiz.shuffle([
      {
        html: String(answer), correct: true, cls: "text",
        why: {
          sk: `${k} ${a} = 1 ${big}, takže ${m} ${big} = ${answer} ${a}.`,
          cs: `${k} ${a} = 1 ${big}, takže ${m} ${big} = ${answer} ${a}.`,
          en: `${k} ${a} = 1 ${big}, so ${m} ${big} = ${answer} ${a}.`,
        },
      },
      ...wrong.map(w => ({ html: String(w), correct: false, cls: "text" })),
    ]));
    return a + k + big + m;
  },
});
