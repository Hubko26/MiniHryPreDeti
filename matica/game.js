// Doplň mriežku – malé „Ravenove matice“. Riadok = tvar, stĺpec = farba.
const SHAPES = [
  ["🔴", "🟠", "🟡", "🟢", "🔵", "🟣"],
  ["🟥", "🟧", "🟨", "🟩", "🟦", "🟪"],
  ["❤️", "🧡", "💛", "💚", "💙", "💜"],
];
const COLOR_NAMES = ["červená", "oranžová", "žltá", "zelená", "modrá", "fialová"];
const SHAPE_NAMES = ["kruh", "štvorec", "srdce"];

Quiz.mount({
  title: "🔲 Doplň mriežku",
  key: "matica",
  levels: 3,
  footer: "Čo patrí do prázdneho políčka? ·",
  onRound(level) {
    const cols = Quiz.sample([0, 1, 2, 3, 4, 5], 3);  // 3 farby
    const rows = Quiz.shuffle([0, 1, 2]);               // 3 tvary
    let cell;
    if (level === 1) {
      // riadok = rovnaký tvar aj farba; stĺpce nič nemenia → rad ako vzor
      cell = (r, c) => SHAPES[rows[r]][cols[0]];
    } else if (level === 2) {
      cell = (r, c) => SHAPES[rows[r]][cols[c]];
    } else {
      // latinský štvorec: farba sa posúva
      cell = (r, c) => SHAPES[rows[r]][cols[(c + r) % 3]];
    }
    const miss = level === 1 ? [2, 2] : [Math.floor(Math.random() * 3), Math.floor(Math.random() * 3)];
    const answer = cell(miss[0], miss[1]);
    Quiz.prompt("Čo patrí na miesto otáznika?");
    const area = Quiz.area(`<div class="matrix"></div>`);
    const m = area.querySelector(".matrix");
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const d = document.createElement("div");
      d.className = "mcell" + (r === miss[0] && c === miss[1] ? " q" : "");
      d.textContent = r === miss[0] && c === miss[1] ? "?" : cell(r, c);
      m.appendChild(d);
    }
    // distraktory: rovnaký tvar iná farba, iný tvar rovnaká farba, úplne iné
    const rowShape = rows[miss[0]];
    const colIdx = SHAPES[rowShape].indexOf(answer);
    const pool = new Set();
    for (const s of [0, 1, 2]) for (const c of cols) { const x = SHAPES[s][c]; if (x !== answer) pool.add(x); }
    const sameShape = [...pool].filter(x => SHAPES[rowShape].includes(x));
    const sameColor = [...pool].filter(x => SHAPES.some(s => s.indexOf(x) === colIdx));
    const distract = new Set();
    if (sameShape.length) distract.add(Quiz.pick(sameShape));
    if (sameColor.length) distract.add(Quiz.pick(sameColor));
    for (const x of Quiz.shuffle([...pool])) { if (distract.size >= 3) break; distract.add(x); }
    const why = `${SHAPE_NAMES[rowShape]}, ${COLOR_NAMES[colIdx]} farba.`;
    Quiz.options(Quiz.shuffle([
      { html: answer, correct: true, why },
      ...[...distract].map(x => ({ html: x, correct: false })),
    ]));
    return rows.join() + cols.join() + miss.join();
  },
});
