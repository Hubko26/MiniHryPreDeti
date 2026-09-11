// Wordle súboj – obaja hádajú TO ISTÉ päťpísmenové slovo, každý má 6 pokusov.
// Vyhráva, kto uhádne na menej pokusov. Súperovi vidíš len farby jeho riadkov.
//
// Protokol:
//   { type: "secret", w }     – hostiteľ (p1) vylosoval slovo (posiela sa len raz, na začiatku)
//   { type: "row", c }        – farby môjho riadku, napr. "gybbg" (bez písmen)
//   { type: "done", n }       – skončil som: n = počet pokusov (7 = neuhádol)

const L = {
  title: { sk: "🟩 Wordle súboj", cs: "🟩 Wordle souboj", en: "🟩 Wordle Duel" },
  intro: { sk: "Obaja hádate to isté slovo. Kto ho uhádne na menej pokusov, vyhráva.", cs: "Oba hádáte stejné slovo. Kdo ho uhádne na méně pokusů, vyhrává.", en: "You both guess the same word. Whoever needs fewer guesses wins." },
  rules: { sk: "Päť písmen, šesť pokusov. Zelená = správne písmeno na správnom mieste, žltá = písmeno je v slove inde, sivá = nie je v slove. Slová sú bez diakritiky.", cs: "Pět písmen, šest pokusů. Zelená = správné písmeno na správném místě, žlutá = písmeno je ve slově jinde, šedá = ve slově není. Slova jsou bez diakritiky.", en: "Five letters, six guesses. Green = right letter in the right spot, yellow = letter is elsewhere in the word, grey = not in the word." },
  me: { sk: "ty", cs: "ty", en: "you" },
  opp: { sk: "súper", cs: "soupeř", en: "opponent" },
  waitSecret: { sk: "Čakám na slovo od hostiteľa…", cs: "Čekám na slovo od hostitele…", en: "Waiting for the host's word…" },
  go: { sk: "Hádaj! Napíš 5 písmen a stlač Enter.", cs: "Hádej! Napiš 5 písmen a stiskni Enter.", en: "Guess! Type 5 letters and press Enter." },
  short: { sk: "Slovo musí mať 5 písmen.", cs: "Slovo musí mít 5 písmen.", en: "The word must have 5 letters." },
  solvedWait: { sk: "Uhádol si na {n}. pokus! Čakám, ako dopadne súper…", cs: "Uhádl jsi na {n}. pokus! Čekám, jak dopadne soupeř…", en: "Solved in {n}! Waiting for the opponent…" },
  failedWait: { sk: "Neuhádol si. Slovo bolo {w}. Čakám na súpera…", cs: "Neuhádl jsi. Slovo bylo {w}. Čekám na soupeře…", en: "Out of guesses. The word was {w}. Waiting for the opponent…" },
  oppDone: { sk: "Súper skončil ({n}). Dohraj!", cs: "Soupeř skončil ({n}). Dohraj!", en: "The opponent finished ({n}). Finish your guesses!" },
  win: { sk: "Vyhral si: {a} pokusov proti {b}. 🏆", cs: "Vyhrál jsi: {a} pokusů proti {b}. 🏆", en: "You win: {a} guesses vs {b}. 🏆" },
  lose: { sk: "Súper bol rýchlejší: {b} pokusov proti {a}.", cs: "Soupeř byl rychlejší: {b} pokusů proti {a}.", en: "The opponent was faster: {b} guesses vs {a}." },
  draw: { sk: "Rovnaký počet pokusov – remíza. Slovo: {w}", cs: "Stejný počet pokusů – remíza. Slovo: {w}", en: "Same number of guesses – a draw. The word: {w}" },
  nobody: { sk: "Nikto neuhádol. Slovo bolo {w}.", cs: "Nikdo neuhádl. Slovo bylo {w}.", en: "Nobody got it. The word was {w}." },
};

const TRIES = 6;
const KEYS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

// ---------- Engine ----------
function wordList() { return (typeof WORDS !== "undefined" && WORDS[I18N.lang]) || (typeof WORDS !== "undefined" && WORDS.sk) || ["SLOVO"]; }
function pickSecret(rng = Math.random) { const ws = wordList(); return ws[Math.floor(rng() * ws.length)]; }
// Farby pokusu: g = správne miesto, y = inde v slove, b = nie je (s ohľadom na opakované písmená).
function colorsOf(guess, secret) {
  const res = Array(5).fill("b");
  const left = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === secret[i]) res[i] = "g";
    else left[secret[i]] = (left[secret[i]] || 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === "g") continue;
    if (left[guess[i]]) { res[i] = "y"; left[guess[i]]--; }
  }
  return res.join("");
}
function validGuess(w) { return /^[A-Z]{5}$/.test(w); }
// Je slovo w v súlade so všetkými doterajšími pokusmi (slovo + farby)?
function consistent(w, rows) { return rows.every(r => colorsOf(r.word, w) === r.colors); }
function fmt(o, vars) { let s = t(o); for (const [k, v] of Object.entries(vars || {})) s = s.replace(`{${k}}`, v); return s; }

// ---------- UI / stav ----------
let me = "p1";
let secret = null;
let my = null;   // { rows: [{word, colors}], cur: "", done: null }
let opp = null;  // { rows: [colors], done: null }
let botMem = null;
const $ = id => document.getElementById(id);

function buildGrids() {
  for (const [id, cls] of [["gridMe", ""], ["gridOpp", ""]]) {
    const g = $(id);
    g.innerHTML = "";
    for (let r = 0; r < TRIES; r++) {
      const row = document.createElement("div");
      row.className = "row";
      for (let i = 0; i < 5; i++) { const tl = document.createElement("div"); tl.className = "tile"; row.appendChild(tl); }
      g.appendChild(row);
    }
  }
  const k = $("kbd");
  k.innerHTML = "";
  KEYS.forEach((line, li) => {
    const kr = document.createElement("div");
    kr.className = "kr";
    if (li === 2) kr.appendChild(keyBtn("⏎", "Enter", true));
    for (const ch of line) kr.appendChild(keyBtn(ch, ch));
    if (li === 2) kr.appendChild(keyBtn("⌫", "Backspace", true));
    k.appendChild(kr);
  });
}
function keyBtn(label, key, wide) {
  const b = document.createElement("button");
  b.textContent = label;
  b.dataset.key = key;
  if (wide) b.className = "wide";
  b.addEventListener("click", () => onKey(key));
  return b;
}
function render() {
  const rowsMe = $("gridMe").children;
  for (let r = 0; r < TRIES; r++) {
    const row = my.rows[r];
    const tiles = rowsMe[r].children;
    for (let i = 0; i < 5; i++) {
      const tl = tiles[i];
      if (row) { tl.textContent = row.word[i]; tl.className = "tile " + row.colors[i]; }
      else if (r === my.rows.length && my.done === null) { tl.textContent = my.cur[i] || ""; tl.className = "tile" + (my.cur[i] ? " cur" : ""); }
      else { tl.textContent = ""; tl.className = "tile"; }
    }
  }
  const rowsOpp = $("gridOpp").children;
  for (let r = 0; r < TRIES; r++) {
    const c = opp.rows[r];
    const tiles = rowsOpp[r].children;
    for (let i = 0; i < 5; i++) tiles[i].className = "tile" + (c ? " " + c[i] : "");
  }
  // klávesnica: najlepšia známa farba písmena
  const best = {};
  const rank = { b: 1, y: 2, g: 3 };
  for (const row of my.rows) for (let i = 0; i < 5; i++) {
    const ch = row.word[i], c = row.colors[i];
    if (!best[ch] || rank[c] > rank[best[ch]]) best[ch] = c;
  }
  for (const b of $("kbd").querySelectorAll("button")) {
    const k = b.dataset.key;
    if (k.length === 1) b.className = best[k] || "";
  }
}
function setStatus() {
  if (Duel.phase !== "play") return;
  if (!secret) { Duel.status(t(L.waitSecret)); return; }
  if (my.done === null) {
    Duel.status(opp.done !== null ? fmt(L.oppDone, { n: opp.done > TRIES ? "✗" : opp.done }) : t(L.go), true);
  } else if (my.done <= TRIES) {
    Duel.status(fmt(L.solvedWait, { n: my.done }));
  } else {
    Duel.status(fmt(L.failedWait, { w: secret }));
  }
}

function onKey(key) {
  if (Duel.phase !== "play" || !secret || my.done !== null) return;
  if (key === "Enter") { submit(); return; }
  if (key === "Backspace") { my.cur = my.cur.slice(0, -1); render(); return; }
  if (/^[A-Z]$/.test(key) && my.cur.length < 5) { my.cur += key; render(); }
}
function submit() {
  const w = my.cur;
  if (!validGuess(w)) {
    $("hint").textContent = t(L.short);
    const row = $("gridMe").children[my.rows.length];
    if (row) { row.classList.add("shake"); setTimeout(() => row.classList.remove("shake"), 350); }
    return;
  }
  $("hint").textContent = "";
  const colors = colorsOf(w, secret);
  my.rows.push({ word: w, colors });
  my.cur = "";
  Duel.send({ type: "row", c: colors });
  if (colors === "ggggg") my.done = my.rows.length;
  else if (my.rows.length >= TRIES) my.done = TRIES + 1;
  if (my.done !== null) Duel.send({ type: "done", n: my.done });
  render();
  setStatus();
  checkEnd();
}
function checkEnd() {
  if (my.done === null || opp.done === null) return false;
  const a = my.done, b = opp.done;
  const show = n => (n > TRIES ? "✗" : n);
  if (a > TRIES && b > TRIES) Duel.finish(null, fmt(L.nobody, { w: secret }));
  else if (a === b) Duel.finish(null, fmt(L.draw, { w: secret }));
  else Duel.finish(a < b, fmt(a < b ? L.win : L.lose, { a: show(a), b: show(b) }));
  return true;
}
function onRemote(msg) {
  if (!msg) return;
  if (msg.type === "secret" && !secret && me === "p2") {
    const w = String(msg.w || "").toUpperCase();
    if (!validGuess(w)) return;
    secret = w;
    setStatus();
    return;
  }
  if (msg.type === "row" && typeof msg.c === "string" && /^[gyb]{5}$/.test(msg.c) && opp.rows.length < TRIES) {
    opp.rows.push(msg.c);
    render();
    return;
  }
  if (msg.type === "done" && opp.done === null) {
    opp.done = Math.max(1, Math.min(TRIES + 1, Number(msg.n) || TRIES + 1));
    setStatus();
    checkEnd();
  }
}

// ---------- Bot ----------
function onBot(msg) {
  if (msg && msg.type === "secret") {
    botMem = { secret: String(msg.w), rows: [], done: false };
    botStep();
  }
}
function botStep() {
  if (!botMem || botMem.done) return;
  const cands = wordList().filter(w => consistent(w, botMem.rows));
  const pool = cands.length ? cands : wordList();
  const w = pool[Math.floor(Math.random() * pool.length)];
  const colors = colorsOf(w, botMem.secret);
  botMem.rows.push({ word: w, colors });
  const n = botMem.rows.length;
  Duel.fromBot({ type: "row", c: colors }, 2200);
  if (colors === "ggggg") { botMem.done = true; Duel.fromBot({ type: "done", n }, 2300); }
  else if (n >= TRIES) { botMem.done = true; Duel.fromBot({ type: "done", n: TRIES + 1 }, 2300); }
  else setTimeout(botStep, 2200);
}

Duel.mount({
  game: "wordle",
  title: L.title, intro: L.intro, rules: L.rules,
  bot: true,
  onStart(mode, you) {
    me = you;
    secret = null; botMem = null;
    my = { rows: [], cur: "", done: null };
    opp = { rows: [], done: null };
    $("lblMe").textContent = t(L.me);
    $("lblOpp").textContent = t(L.opp);
    $("hint").textContent = "";
    buildGrids();
    render();
    if (me === "p1") { secret = pickSecret(); Duel.send({ type: "secret", w: secret }); }
    setStatus();
  },
  onRemote, onBot,
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === "Backspace") { onKey(e.key); return; }
  const ch = String(e.key || "").toUpperCase();
  if (ch.length === 1) onKey(ch);
});
