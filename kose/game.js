// Rozdeľ do skupín – dva košíky, každý obrázok patrí do jedného.
const SETS = [
  { a: ["Zvieratá", "🐾", ["🐶", "🐱", "🐭", "🐸", "🐵", "🐼", "🦊", "🐻"]], b: ["Jedlo", "🍽️", ["🍎", "🍌", "🍕", "🍩", "🥕", "🍞", "🧀", "🍓"]] },
  { a: ["Lieta", "🌤️", ["🦅", "✈️", "🦋", "🐝", "🎈", "🚁", "🦜", "🐦"]], b: ["Nelieta", "🌍", ["🐘", "🚗", "🐢", "🐟", "🏠", "🌳", "🐄", "🚲"]] },
  { a: ["Teplé", "🔥", ["☀️", "🔥", "🌶️", "🏖️", "☕", "🌋", "🍲", "🧣"]], b: ["Studené", "❄️", ["❄️", "🧊", "⛄", "🍦", "🐧", "🥶", "🏔️", "🧤"]] },
  { a: ["Vo vode", "🌊", ["🐟", "🐬", "🐙", "🦀", "⛵", "🐳", "🦈", "🐠"]], b: ["Na súši", "🏞️", ["🐘", "🦒", "🐄", "🚗", "🌳", "🐰", "🏠", "🦘"]] },
  { a: ["Ovocie", "🍎", ["🍎", "🍌", "🍇", "🍓", "🍊", "🍉", "🍒", "🥝"]], b: ["Zelenina", "🥕", ["🥕", "🥦", "🌽", "🥒", "🍅", "🧅", "🥔", "🍆"]] },
  { a: ["Oblečenie", "👕", ["👕", "👖", "🧥", "👗", "🧦", "🧢", "👟", "🧤"]], b: ["Hračky", "🧸", ["🧸", "⚽", "🪁", "🎲", "🧩", "🪀", "🚂", "🎈"]] },
  { a: ["Na zemi", "🚗", ["🚗", "🚌", "🚲", "🚂", "🚜", "🏍️", "🚑", "🛴"]], b: ["Vo vzduchu", "✈️", ["✈️", "🚁", "🚀", "🎈", "🪁", "🛸", "🦅", "🦋"]] },
  { a: ["Deň", "☀️", ["☀️", "🌞", "🌻", "🏖️", "🦋", "🌈", "⛱️", "🐓"]], b: ["Noc", "🌙", ["🌙", "⭐", "🦉", "😴", "🛏️", "🔦", "🦇", "🌌"]] },
];
const COUNT = { 1: 4, 2: 6, 3: 8 };

let selectedItem = null;

Quiz.mount({
  title: "🧺 Rozdeľ do skupín",
  key: "kose",
  levels: 3,
  footer: "Pretiahni obrázok do správneho košíka. ·",
  onRound(level) {
    const n = COUNT[level];
    const set = Quiz.pick(SETS);
    const A = Quiz.sample(set.a[2], n / 2), B = Quiz.sample(set.b[2], n / 2);
    const items = Quiz.shuffle([...A.map(i => [i, "a"]), ...B.map(i => [i, "b"])]);
    let left = items.length;
    selectedItem = null;
    Quiz.prompt("Kam patrí každý obrázok?");
    const area = Quiz.area(`
      <div class="baskets">
        <div class="basket" data-k="a"><div class="lbl">${set.a[1]} ${set.a[0]}</div><div class="content"></div></div>
        <div class="basket" data-k="b"><div class="lbl">${set.b[1]} ${set.b[0]}</div><div class="content"></div></div>
      </div>
      <div class="pool" id="pool"></div>`);
    const pool = area.querySelector("#pool");
    const baskets = [...area.querySelectorAll(".basket")];

    function drop(itemEl, basket) {
      if (!basket || Quiz.answered) return;
      if (itemEl.dataset.k === basket.dataset.k) {
        const span = document.createElement("span");
        span.textContent = itemEl.dataset.e;
        basket.querySelector(".content").appendChild(span);
        itemEl.remove();
        selectedItem = null;
        left--;
        if (left === 0) Quiz.markCorrect();
      } else {
        Quiz.markWrong(itemEl, "Sem to nepatrí. Skús druhý košík.");
        basket.classList.add("shake"); setTimeout(() => basket.classList.remove("shake"), 400);
      }
    }

    for (const [it, k] of items) {
      const d = document.createElement("div");
      d.className = "opt";
      d.innerHTML = withLabel(it);
      d.dataset.k = k; d.dataset.e = it;
      pool.appendChild(d);

      // Drag & drop: ťahanie "ducha" za prstom, pustenie nad košíkom.
      d.addEventListener("pointerdown", e => {
        e.preventDefault();
        if (Quiz.answered) return;
        pool.querySelectorAll(".opt").forEach(x => x.classList.remove("sel"));
        d.classList.add("sel");
        selectedItem = d;
        const ghost = d.cloneNode(true);
        ghost.className = "opt ghost";
        const r = d.getBoundingClientRect();
        ghost.style.width = r.width + "px"; ghost.style.height = r.height + "px";
        document.body.appendChild(ghost);
        let moved = false, over = null;
        const place = ev => {
          ghost.style.left = (ev.clientX - r.width / 2) + "px";
          ghost.style.top = (ev.clientY - r.height / 2) + "px";
          ghost.style.display = "none";
          const under = document.elementFromPoint(ev.clientX, ev.clientY);
          ghost.style.display = "";
          const b = under && under.closest(".basket");
          if (b !== over) { baskets.forEach(x => x.classList.toggle("over", x === b)); over = b; }
        };
        place(e);
        d.setPointerCapture(e.pointerId);
        const onMove = ev => { moved = true; place(ev); };
        const onUp = ev => {
          d.removeEventListener("pointermove", onMove);
          d.removeEventListener("pointerup", onUp);
          d.removeEventListener("pointercancel", onUp);
          ghost.remove();
          baskets.forEach(x => x.classList.remove("over"));
          if (moved && over) drop(d, over);
          // bez pohybu = len výber; potom stačí ťuknúť na košík
        };
        d.addEventListener("pointermove", onMove);
        d.addEventListener("pointerup", onUp);
        d.addEventListener("pointercancel", onUp);
      });
    }
    // Ťuknutie na košík s vybraným obrázkom (záloha k ťahaniu).
    baskets.forEach(b => b.addEventListener("pointerdown", e => {
      e.preventDefault();
      if (selectedItem) drop(selectedItem, b);
    }));
    return items.map(i => i[0]).join("");
  },
});
