// Obesenec pre dvoch – striedavo: jeden vymyslí slovo, druhý háda písmená.
// 6 kôl (každý zadá 3 slová). Uhádnuté slovo = bod hádajúcemu, 7 chýb = bod
// zadávajúcemu. Slovo nikdy neopúšťa zariadenie zadávajúceho – posielajú sa
// len dĺžka a pozície uhádnutých písmen.
//
// Protokol:
//   { type: "word", n }                 – zadávajúci: slovo má n písmen
//   { type: "guess", ch }               – hádajúci skúša písmeno
//   { type: "reveal", ch, pos: [i…] }   – zadávajúci: kde písmeno je (prázdne = chyba)
//   { type: "end", won, word }          – zadávajúci: koniec kola (won = hádajúci uhádol)
// V kole k (od 0) zadáva p2 pre párne k, p1 pre nepárne – človek proti botovi
// teda najprv háda.

const L = {
  title: { sk: "🪢 Obesenec", cs: "🪢 Šibenice", en: "🪢 Hangman" },
  intro: { sk: "Jeden vymyslí slovo, druhý háda písmená. Striedate sa, 6 kôl.", cs: "Jeden vymyslí slovo, druhý hádá písmena. Střídáte se, 6 kol.", en: "One player picks a word, the other guesses letters. You alternate, 6 rounds." },
  rules: { sk: "Uhádnuté slovo = bod pre hádajúceho. Siedma chyba = bod pre toho, kto slovo zadal. Slovo má 3–12 písmen.", cs: "Uhádnuté slovo = bod pro hádajícího. Sedmá chyba = bod pro toho, kdo slovo zadal. Slovo má 3–12 písmen.", en: "A solved word scores for the guesser. The seventh mistake scores for the setter. Words have 3–12 letters." },
  round: { sk: "kolo", cs: "kolo", en: "round" },
  score: { sk: "(ty : súper)", cs: "(ty : soupeř)", en: "(you : opponent)" },
  set: { sk: "Zadať", cs: "Zadat", en: "Set" },
  setPrompt: { sk: "Vymysli slovo pre súpera (nesmie ho vidieť!).", cs: "Vymysli slovo pro soupeře (nesmí ho vidět!).", en: "Think of a word for your opponent (don't let them see!)." },
  badWord: { sk: "Slovo musí mať 3–12 písmen, len písmená.", cs: "Slovo musí mít 3–12 písmen, jen písmena.", en: "The word must be 3–12 letters, letters only." },
  waitWord: { sk: "Súper vymýšľa slovo…", cs: "Soupeř vymýšlí slovo…", en: "The opponent is picking a word…" },
  guessing: { sk: "Hádaj písmená!", cs: "Hádej písmena!", en: "Guess the letters!" },
  watching: { sk: "Súper háda tvoje slovo…", cs: "Soupeř hádá tvé slovo…", en: "The opponent is guessing your word…" },
  wrongLbl: { sk: "Chyby:", cs: "Chyby:", en: "Mistakes:" },
  solved: { sk: "Uhádol si! Bod pre teba.", cs: "Uhádl jsi! Bod pro tebe.", en: "You got it! Point for you." },
  hanged: { sk: "Sedem chýb – bod pre súpera.", cs: "Sedm chyb – bod pro soupeře.", en: "Seven mistakes – point for the opponent." },
  oppSolved: { sk: "Súper slovo uhádol – bod pre súpera.", cs: "Soupeř slovo uhádl – bod pro soupeře.", en: "The opponent solved it – point for the opponent." },
  oppHanged: { sk: "Súper slovo neuhádol – bod pre teba.", cs: "Soupeř slovo neuhádl – bod pro tebe.", en: "The opponent failed – point for you." },
  wordWas: { sk: "Slovo bolo:", cs: "Slovo bylo:", en: "The word was:" },
  win: { sk: "Vyhral si na body! 🏆", cs: "Vyhrál jsi na body! 🏆", en: "You win on points! 🏆" },
  lose: { sk: "Súper vyhral na body.", cs: "Soupeř vyhrál na body.", en: "The opponent wins on points." },
  draw: { sk: "Rovnaký počet bodov – remíza.", cs: "Stejný počet bodů – remíza.", en: "Equal points – a draw." },
};

const ALPHABET = {
  sk: "AÁÄBCČDĎEÉFGHIÍJKLĹĽMNŇOÓÔPQRŔSŠTŤUÚVWXYÝZŽ",
  cs: "AÁBCČDĎEÉĚFGHIÍJKLMNŇOÓPQRŘSŠTŤUÚŮVWXYÝZŽ",
  en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
};
// poradie písmen podľa frekvencie – bot bez nápovedy
const FREQ = {
  sk: "AOEINRTSVLKUMDPZJCHYBGFŠČŽÁÍÉÝŤĎŇĽÚÔÄŔĹWXQ",
  cs: "AEOINTSLVRKDMPUZJCHYBGFŠČŽŘÁÍÉÝĚŤĎŇÚŮWXQ",
  en: "ETAOINSRHLDCUMFPGWYBVKXJQZ",
};
const ROUNDS = 6;
const MAX_WRONG = 7;

// ---------- Engine (kolo) ----------
function alphabet() { return ALPHABET[I18N.lang] || ALPHABET.sk; }
function normalizeWord(s) { return String(s || "").trim().toUpperCase(); }
function validWord(w) {
  const a = alphabet();
  return w.length >= 3 && w.length <= 12 && [...w].every(ch => a.includes(ch));
}
function setterOf(round) { return round % 2 === 0 ? "p2" : "p1"; }
function newRound(round, me) {
  return { round, setter: setterOf(round), iSet: setterOf(round) === me, n: 0, word: null, shown: [], guessed: [], wrong: [], over: false, won: null };
}
// Zadávajúci: kde je písmeno v slove.
function positions(word, ch) {
  const out = [];
  for (let i = 0; i < word.length; i++) if (word[i] === ch) out.push(i);
  return out;
}
// Obaja: zapíš odpoveď na hádané písmeno. Vráti true, ak sa niečo zmenilo.
function applyReveal(r, ch, pos) {
  if (r.over || r.guessed.includes(ch)) return false;
  r.guessed.push(ch);
  if (pos.length) {
    for (const i of pos) if (i >= 0 && i < r.n) r.shown[i] = ch;
  } else {
    r.wrong.push(ch);
  }
  return true;
}
function roundSolved(r) { return r.shown.every(Boolean); }
function roundLost(r) { return r.wrong.length >= MAX_WRONG; }

// ---------- Bot ----------
function botWords() {
  const lang = I18N.lang;
  const out = new Set();
  if (typeof NAMES !== "undefined") {
    for (const v of Object.values(NAMES)) {
      const w = normalizeWord(v[lang] || v.sk);
      if (validWord(w) && w.length >= 4) out.add(w);
    }
  }
  return [...out];
}
function botPickWord(rng = Math.random) {
  const ws = botWords();
  return ws.length ? ws[Math.floor(rng() * ws.length)] : "SLOVO";
}
// Bot háda: najprv písmená z kandidátov (slová zo zoznamu, ktoré sedia so
// vzorom), potom podľa frekvencie.
function botGuess(r, words, rng = Math.random) {
  const cands = words.filter(w => w.length === r.n && [...w].every((ch, i) => (r.shown[i] ? r.shown[i] === ch : !r.wrong.includes(ch) && !r.shown.includes(ch))));
  const count = new Map();
  for (const w of cands) for (const ch of new Set([...w])) if (!r.guessed.includes(ch)) count.set(ch, (count.get(ch) || 0) + 1);
  if (count.size) {
    const max = Math.max(...count.values());
    const best = [...count].filter(([, n]) => n === max).map(([ch]) => ch);
    return best[Math.floor(rng() * best.length)];
  }
  for (const ch of (FREQ[I18N.lang] || FREQ.sk)) if (!r.guessed.includes(ch)) return ch;
  for (const ch of alphabet()) if (!r.guessed.includes(ch)) return ch;
  return null;
}

// ---------- UI ----------
let me = "p1";
let score = { p1: 0, p2: 0 };
let r = null;          // aktuálne kolo
let botMem = null;     // bot: { word } keď zadáva; zoznam slov keď háda
const $ = id => document.getElementById(id);

function buildKbd() {
  const k = $("kbd");
  k.innerHTML = "";
  for (const ch of alphabet()) {
    const b = document.createElement("button");
    b.textContent = ch;
    b.dataset.ch = ch;
    b.addEventListener("click", () => guess(ch));
    k.appendChild(b);
  }
}
function render() {
  const setting = r.iSet && !r.word;
  $("setBox").classList.toggle("hidden", !setting);
  $("kbd").classList.toggle("hidden", r.iSet || !r.n || r.over);
  $("scMe").textContent = score[me];
  $("scOpp").textContent = score[me === "p1" ? "p2" : "p1"];
  $("scLbl").textContent = `${t(L.score)} · ${t(L.round)} ${Math.min(r.round + 1, ROUNDS)}/${ROUNDS}`;
  // šibenica
  for (const p of $("gallows").querySelectorAll(".part")) p.classList.toggle("on", Number(p.dataset.n) <= r.wrong.length);
  // slovo
  const w = $("word");
  w.innerHTML = "";
  const letters = r.iSet && r.word ? [...r.word] : r.shown;
  for (let i = 0; i < r.n; i++) {
    const s = document.createElement("span");
    const known = r.shown[i];
    s.textContent = r.over ? (r.word ? r.word[i] : known || "?") : (r.iSet ? letters[i] : known || "");
    if (known) s.classList.add("ok");
    w.appendChild(s);
  }
  $("wrong").textContent = r.wrong.length ? `${t(L.wrongLbl)} ${r.wrong.join(" ")}` : "";
  for (const b of $("kbd").children) {
    const ch = b.dataset.ch;
    b.classList.toggle("used", r.guessed.includes(ch));
    b.classList.toggle("hit", r.guessed.includes(ch) && r.shown.includes(ch));
    b.classList.toggle("miss", r.wrong.includes(ch));
  }
  const rv = $("reveal");
  rv.classList.toggle("hidden", !(r.over && r.word));
  if (r.over && r.word) rv.innerHTML = `${t(L.wordWas)} <b>${r.word}</b>`;
  // stav
  if (r.over) return;
  if (setting) { Duel.status(t(L.setPrompt), true); return; }
  if (r.iSet) { Duel.status(t(L.watching)); return; }
  Duel.status(r.n ? t(L.guessing) : t(L.waitWord), !!r.n);
}

function startRound(round) {
  r = newRound(round, me);
  botMem = null;
  $("wordInput").value = "";
  $("hint").textContent = "";
  render();
  if (Duel.mode === "bot" && r.setter !== me) {
    // bot zadáva
    botMem = { word: botPickWord() };
    Duel.fromBot({ type: "word", n: botMem.word.length });
  }
}
function setWord() {
  const w = normalizeWord($("wordInput").value);
  if (!validWord(w)) { $("hint").textContent = t(L.badWord); $("hint").classList.add("warn"); return; }
  $("hint").textContent = ""; $("hint").classList.remove("warn");
  r.word = w; r.n = w.length; r.shown = Array(w.length).fill(null);
  Duel.send({ type: "word", n: w.length });
  render();
}
function guess(ch) {
  if (Duel.phase !== "play" || r.iSet || !r.n || r.over || r.guessed.includes(ch)) return;
  Duel.send({ type: "guess", ch });
}
// Zadávajúci spracuje hádané písmeno a odpovie.
function answerGuess(ch) {
  if (!r.iSet || !r.word || r.over) return null;
  const pos = positions(r.word, ch);
  if (!applyReveal(r, ch, pos)) return null;
  const out = [{ type: "reveal", ch, pos }];
  if (roundSolved(r)) { r.over = true; r.won = true; out.push({ type: "end", won: true, word: r.word }); }
  else if (roundLost(r)) { r.over = true; r.won = false; out.push({ type: "end", won: false, word: r.word }); }
  return out;
}
function endRound(won, word) {
  r.over = true; r.won = won; r.word = word;
  const guesser = r.setter === "p1" ? "p2" : "p1";
  score[won ? guesser : r.setter]++;
  render();
  const mine = guesser === me;
  Duel.status(t(mine ? (won ? L.solved : L.hanged) : (won ? L.oppSolved : L.oppHanged)), won === mine);
  if (r.round + 1 >= ROUNDS) {
    const my = score[me], op = score[me === "p1" ? "p2" : "p1"];
    setTimeout(() => Duel.finish(my === op ? null : my > op, t(my === op ? L.draw : my > op ? L.win : L.lose)), 1200);
  } else {
    setTimeout(() => { if (Duel.phase === "play") startRound(r.round + 1); }, 2500);
  }
}

function onRemote(msg) {
  if (!msg) return;
  if (msg.type === "word" && !r.iSet && !r.n) {
    r.n = Math.max(3, Math.min(12, Number(msg.n) || 0));
    r.shown = Array(r.n).fill(null);
    render();
    return;
  }
  if (msg.type === "guess" && r.iSet) {
    const out = answerGuess(String(msg.ch || "").toUpperCase());
    if (!out) return;
    for (const m of out) Duel.send(m);
    if (r.over) endRound(r.won, r.word); else render();
    return;
  }
  if (msg.type === "reveal" && !r.iSet) {
    if (applyReveal(r, String(msg.ch || "").toUpperCase(), Array.isArray(msg.pos) ? msg.pos.map(Number) : [])) render();
    return;
  }
  if (msg.type === "end" && !r.iSet && !r.over) {
    endRound(!!msg.won, normalizeWord(msg.word));
  }
}

// Bot ako druhá strana protokolu.
function onBot(msg) {
  if (!msg) return;
  if (msg.type === "guess" && botMem && botMem.word) {
    // bot zadal slovo, človek háda – odpoveď rátame nad botovým slovom
    const ch = String(msg.ch).toUpperCase();
    if (botMem.guessed && botMem.guessed.includes(ch)) return;
    botMem.guessed = botMem.guessed || [];
    botMem.guessed.push(ch);
    const pos = positions(botMem.word, ch);
    botMem.wrong = (botMem.wrong || 0) + (pos.length ? 0 : 1);
    botMem.found = (botMem.found || 0) + pos.length;
    Duel.fromBot({ type: "reveal", ch, pos }, 300);
    if (botMem.found === botMem.word.length) Duel.fromBot({ type: "end", won: true, word: botMem.word }, 350);
    else if (botMem.wrong >= MAX_WRONG) Duel.fromBot({ type: "end", won: false, word: botMem.word }, 350);
    return;
  }
  if (msg.type === "word") {
    // človek zadal slovo, bot háda – jeho pohľad je ako u hádajúceho (r bez slova)
    botMem = { view: { n: Number(msg.n), shown: Array(Number(msg.n)).fill(null), guessed: [], wrong: [] }, words: botWords() };
    botNextGuess();
    return;
  }
  if (msg.type === "reveal" && botMem && botMem.view) {
    applyReveal(botMem.view, msg.ch, msg.pos);
    if (!botMem.view.over) botNextGuess();
    return;
  }
  if (msg.type === "end" && botMem && botMem.view) botMem.view.over = true;
}
function botNextGuess() {
  const ch = botGuess(botMem.view, botMem.words);
  if (ch) Duel.fromBot({ type: "guess", ch }, 900);
}

Duel.mount({
  game: "obesenec",
  title: L.title, intro: L.intro, rules: L.rules,
  bot: true,
  onStart(mode, you) {
    me = you;
    score = { p1: 0, p2: 0 };
    $("tSet").textContent = t(L.set);
    buildKbd();
    startRound(0);
  },
  onRemote, onBot,
});
$("btnSet").addEventListener("click", setWord);
$("wordInput").addEventListener("keydown", e => { if (e.key === "Enter") setWord(); });
document.addEventListener("keydown", e => {
  if (Duel.phase !== "play" || !r || r.iSet) return;
  const ch = String(e.key || "").toUpperCase();
  if (ch.length === 1 && alphabet().includes(ch)) guess(ch);
});
