// Spoločná kostra pre kvízové hry: hlavička s obtiažnosťou, skóre,
// zadanie, oblasť, možnosti, spätná väzba. Každá hra dodá len onRound(level).
const Quiz = (() => {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => a.slice().sort(() => Math.random() - 0.5);
  const sample = (a, n, excl = []) => shuffle(a.filter(x => !excl.includes(x))).slice(0, n);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  let cfg, level, score = 0, answered = false, tries = 0, lastKey = "";
  let promptEl, areaEl, optionsEl, hintEl, scoreEl;

  function mount(c) {
    cfg = c;
    level = Number(localStorage.getItem(c.key + ".level")) || 1;
    if (level > c.levels) level = 1;
    const lv = [...Array(c.levels).keys()].map(i => `<button data-level="${i + 1}">${i + 1}</button>`).join("");
    document.body.innerHTML = `
      <header>
        <h1>${t(c.title)}</h1>
        <div class="controls">
          <span>${T("difficulty")}</span>
          <div class="levels" id="levels">${lv}</div>
          <div class="score">⭐ <span id="score">0</span></div>
        </div>
      </header>
      <main>
        <div class="prompt" id="prompt"></div>
        <div class="area" id="area"></div>
        <div class="options" id="options"></div>
        <div class="hint" id="hint"></div>
      </main>
      <footer>${t(c.footer) || ""} <a href="../">${T("backToGames")}</a></footer>`;
    promptEl = document.getElementById("prompt");
    areaEl = document.getElementById("area");
    optionsEl = document.getElementById("options");
    hintEl = document.getElementById("hint");
    scoreEl = document.getElementById("score");
    const btns = document.querySelectorAll("#levels button");
    const sync = () => btns.forEach(b => b.classList.toggle("active", Number(b.dataset.level) === level));
    btns.forEach(b => b.addEventListener("click", () => {
      level = Number(b.dataset.level);
      localStorage.setItem(c.key + ".level", level);
      sync(); b.blur(); next();
    }));
    sync();
    I18N.attach();
    next();
  }

  function next() {
    answered = false; tries = 0;
    hint("");
    optionsEl.innerHTML = ""; areaEl.innerHTML = ""; optionsEl.className = "options";
    // zopakuj generovanie, ak by vyšlo to isté kolo
    for (let i = 0; i < 5; i++) {
      const key = cfg.onRound(level);
      if (key !== lastKey || i === 4) { lastKey = key; break; }
      optionsEl.innerHTML = ""; areaEl.innerHTML = "";
    }
  }

  function prompt(html) { promptEl.innerHTML = t(html); }
  function hint(text) { hintEl.textContent = text; }
  function area(html) { areaEl.innerHTML = html; return areaEl; }

  // Možnosti: [{ html, correct, why }] – správna odpoveď dáva bod len na 1. pokus.
  function options(list, opts = {}) {
    optionsEl.innerHTML = "";
    if (opts.cls) optionsEl.classList.add(opts.cls);
    for (const o of list) {
      const d = document.createElement("div");
      d.className = "opt" + (o.cls ? " " + o.cls : "");
      d.innerHTML = opts.noLabel ? o.html : withLabel(o.html);
      d.addEventListener("pointerdown", e => { e.preventDefault(); answer(d, o.correct, o.why, opts.onCorrect); });
      optionsEl.appendChild(d);
    }
    return optionsEl;
  }

  function answer(el, isCorrect, why, onCorrect) {
    if (answered) return;
    if (isCorrect) {
      answered = true;
      el.classList.add("right", "bounce");
      [...el.parentElement.children].forEach(c => { if (c !== el) c.classList.add("dim"); });
      if (tries === 0) { score++; scoreEl.textContent = score; }
      hint(T("correct") + (why ? " " + t(why) : ""));
      if (onCorrect) onCorrect();
      setTimeout(next, why ? 2000 : 1300);
    } else {
      tries++;
      el.classList.add("wrong", "shake");
      setTimeout(() => el.classList.remove("wrong", "shake"), 500);
      hint(T("tryAgain"));
    }
  }

  // Priamo vyhodnotená odpoveď (hry bez klasických možností).
  function markCorrect(why) {
    if (answered) return;
    answered = true;
    if (tries === 0) { score++; scoreEl.textContent = score; }
    hint(T("correct") + (why ? " " + t(why) : ""));
    setTimeout(next, why ? 2000 : 1300);
  }
  function markWrong(el, msg) {
    tries++;
    if (el) { el.classList.add("wrong", "shake"); setTimeout(() => el.classList.remove("wrong", "shake"), 500); }
    hint(t(msg) || T("tryAgain"));
  }

  // Zoraďovanie: ťukaj na položky v správnom poradí, plnia sa sloty zľava.
  function order(items, correctOrder, why) {
    let pos = 0;
    const slots = document.createElement("div");
    slots.className = "slots";
    correctOrder.forEach(() => { const s = document.createElement("div"); s.className = "slot"; slots.appendChild(s); });
    areaEl.innerHTML = "";
    areaEl.appendChild(slots);
    const pool = document.createElement("div");
    pool.className = "pool";
    for (const it of shuffle(items)) {
      const d = document.createElement("div");
      d.className = "opt";
      d.innerHTML = withLabel(it);
      d.addEventListener("pointerdown", e => {
        e.preventDefault();
        if (answered || d.classList.contains("dim")) return;
        if (it === correctOrder[pos]) {
          d.classList.add("dim");
          slots.children[pos].innerHTML = withLabel(it);
          slots.children[pos].classList.add("filled");
          pos++;
          if (pos === correctOrder.length) markCorrect(why);
        } else markWrong(d);
      });
      pool.appendChild(d);
    }
    areaEl.appendChild(pool);
  }

  return {
    mount, next, prompt, hint, area, options, order, markCorrect, markWrong,
    pick, shuffle, sample, sleep,
    get level() { return level; }, get answered() { return answered; },
  };
})();
