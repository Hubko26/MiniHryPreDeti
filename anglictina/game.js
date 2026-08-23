// Angličtina pre najmenších – anglické slovo (aj nahlas), dieťa vyberie obrázok.
// Úrovne: 1–2 počúvaj + vyber obrázok (3 / 4 možnosti), 3 obrázok → vyber slovo,
// 4 počúvaj bez napísaného slova. Slová sú z shared/names.js (EN názvy emoji).

const TOPICS = [
  { name: { sk: "Zvieratá", cs: "Zvířata", en: "Animals" }, items: ["🐶", "🐱", "🐭", "🐰", "🐻", "🦊", "🐸", "🐷", "🐄", "🐴", "🐘", "🦒", "🐵", "🐔", "🦆", "🐟", "🐢", "🐝", "🦋", "🦁"] },
  { name: { sk: "Jedlo", cs: "Jídlo", en: "Food" }, items: ["🍎", "🍌", "🍇", "🍓", "🍊", "🍉", "🥕", "🍞", "🧀", "🥛", "🍕", "🍦", "🍪", "🥚", "🍅", "🌽"] },
  { name: { sk: "Veci doma", cs: "Věci doma", en: "At home" }, items: ["🏠", "🚪", "🪟", "🛏️", "🪑", "🔑", "📖", "✏️", "🧸", "⚽", "🎈", "🎁", "🕯️", "🧼", "🪥", "⏰"] },
  { name: { sk: "Doprava", cs: "Doprava", en: "Transport" }, items: ["🚗", "🚌", "🚲", "🚂", "✈️", "🚁", "🚀", "⛵", "🚜", "🏍️", "🛴", "🚑"] },
  { name: { sk: "Príroda", cs: "Příroda", en: "Nature" }, items: ["☀️", "🌙", "⭐", "☁️", "🌧️", "❄️", "🌈", "🌳", "🌸", "🌻", "🔥", "💧", "🏔️", "🌊"] },
  { name: { sk: "Oblečenie", cs: "Oblečení", en: "Clothes" }, items: ["👕", "👖", "👗", "🧥", "🧢", "👟", "🧦", "🧤", "🧣", "👒"] },
  { name: { sk: "Farby a tvary", cs: "Barvy a tvary", en: "Colours & shapes" }, items: ["🔴", "🔵", "🟢", "🟡", "🟣", "🟠", "❤️", "⭐", "🟥", "🟦"] },
];
// Pre farby treba anglické slovo farby, nie "circle".
const COLOR_WORDS = { "🔴": "red", "🔵": "blue", "🟢": "green", "🟡": "yellow", "🟣": "purple", "🟠": "orange", "🟥": "red square", "🟦": "blue square" };

const CFG = {
  1: { opts: 3, mode: "hear" },
  2: { opts: 4, mode: "hear" },
  3: { opts: 4, mode: "read" },
  4: { opts: 4, mode: "listenOnly" },
};

function word(e) { return COLOR_WORDS[e] || NAMES[e]?.en || ""; }

// ---------- reč ----------
let voice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
  voice = vs.find(v => /child|kid|female|zira|samantha|google uk english female/i.test(v.name)) || vs[0] || null;
}
if ("speechSynthesis" in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
function say(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.85;
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

const TXT = {
  title: { sk: "🔤 Angličtina pre najmenších", cs: "🔤 Angličtina pro nejmenší", en: "🔤 First English words" },
  footer: {
    sk: "1–2: počúvaj a vyber obrázok · 3: obrázok → slovo · 4: iba počúvaj. 🔊 = zopakovať. ·",
    cs: "1–2: poslouchej a vyber obrázek · 3: obrázek → slovo · 4: jen poslouchej. 🔊 = zopakovat. ·",
    en: "1–2: listen and pick the picture · 3: picture → word · 4: listen only. 🔊 = repeat. ·",
  },
  which: { sk: "Ktorý obrázok to je?", cs: "Který obrázek to je?", en: "Which picture is it?" },
  whichWord: { sk: "Ako sa to povie po anglicky?", cs: "Jak se to řekne anglicky?", en: "What is it called in English?" },
  listen: { sk: "Počúvaj a vyber obrázok.", cs: "Poslouchej a vyber obrázek.", en: "Listen and pick the picture." },
  noSpeech: { sk: "(Prehliadač nevie čítať nahlas.)", cs: "(Prohlížeč neumí číst nahlas.)", en: "(This browser can't speak.)" },
};

let lastTopic = -1;

Quiz.mount({
  title: TXT.title,
  key: "anglictina",
  levels: 4,
  footer: TXT.footer,
  onRound(level) {
    const { opts, mode } = CFG[level];
    let ti;
    do { ti = Math.floor(Math.random() * TOPICS.length); } while (ti === lastTopic && TOPICS.length > 1);
    lastTopic = ti;
    const topic = TOPICS[ti];
    const items = Quiz.sample(topic.items.filter(e => word(e)), opts);
    const target = items[0];
    const w = word(target);
    const canSpeak = "speechSynthesis" in window;

    const speakBtn = `<button class="speak" id="speak" type="button" title="🔊">🔊</button>`;
    if (mode === "hear") {
      Quiz.prompt(`<div class="enword">${w} ${speakBtn}</div><div class="sub">${t(TXT.which)} <span class="topic">${t(topic.name)}</span></div>`);
      Quiz.options(Quiz.shuffle(items.map(e => ({ html: e, correct: e === target }))), { noLabel: true });
    } else if (mode === "listenOnly") {
      Quiz.prompt(`<div class="enword">${speakBtn}</div><div class="sub">${t(TXT.listen)}${canSpeak ? "" : " " + t(TXT.noSpeech) + " " + w}</div>`);
      Quiz.options(Quiz.shuffle(items.map(e => ({ html: e, correct: e === target, why: { sk: w, cs: w, en: w } }))), { noLabel: true });
    } else {
      Quiz.prompt(`<div class="enword big">${target}</div><div class="sub">${t(TXT.whichWord)}</div>`);
      Quiz.options(Quiz.shuffle(items.map(e => ({ html: word(e), correct: e === target, cls: "text" }))), {
        noLabel: true,
        onCorrect: () => say(w),
      });
    }
    const b = document.getElementById("speak");
    if (b) b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); say(w); });
    // Prvé prehratie: prehliadače vyžadujú interakciu používateľa, takže prvé kolo môže byť ticho.
    if (mode !== "read") setTimeout(() => say(w), 300);
    return target + items.join("");
  },
});
