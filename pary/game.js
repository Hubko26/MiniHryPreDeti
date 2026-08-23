// Čo patrí k sebe – asociácie. [vec, pár, vysvetlenie]
const PAIRS = [
  ["🔑", "🚪", "Kľúč otvára dvere."], ["🧦", "👟", "Ponožka ide do topánky."], ["🐝", "🍯", "Včela robí med."],
  ["☔", "🌧️", "Dáždnik je na dážď."], ["🎣", "🐟", "Udicou sa chytajú ryby."], ["🐔", "🥚", "Sliepka znáša vajcia."],
  ["🐄", "🥛", "Krava dáva mlieko."], ["🌧️", "🌈", "Po daždi býva dúha."], ["🪥", "🦷", "Kefka čistí zuby."],
  ["🔨", "🔩", "Kladivom sa zatĺka."], ["✉️", "📮", "List sa hádže do schránky."], ["🎸", "🎵", "Gitara hrá hudbu."],
  ["🧢", "☀️", "Šiltovka chráni pred slnkom."], ["🧤", "❄️", "Rukavice sú na zimu."], ["🛏️", "😴", "V posteli sa spí."],
  ["🚒", "🔥", "Hasiči hasia oheň."], ["🐶", "🦴", "Pes má rád kosť."], ["🐱", "🐭", "Mačka loví myši."],
  ["🍞", "🧈", "Chlieb s maslom."], ["✏️", "📄", "Ceruzkou sa píše na papier."], ["🧩", "🧠", "Puzzle cvičí hlavu."],
  ["👑", "🤴", "Korunu nosí princ."], ["🚗", "⛽", "Auto potrebuje benzín."], ["🌻", "☀️", "Slnečnica sa točí za slnkom."],
  ["🐿️", "🌰", "Veverička zbiera oriešky."], ["🐰", "🥕", "Zajac chrumká mrkvu."], ["🐵", "🍌", "Opica má rada banány."],
  ["🐼", "🎋", "Panda je bambus."], ["🚂", "🛤️", "Vlak ide po koľajniciach."], ["✈️", "☁️", "Lietadlo letí v oblakoch."],
  ["⛵", "🌊", "Loď pláva po vode."], ["🎂", "🎉", "Torta patrí k oslave."], ["🎄", "🎁", "Pod stromček idú darčeky."],
];

const OPTS = { 1: 3, 2: 4, 3: 5 };

Quiz.mount({
  title: "🔗 Čo patrí k sebe?",
  key: "pary",
  levels: 3,
  footer: "Vyber obrázok, ktorý patrí k tomu hore. ·",
  onRound(level) {
    const pair = Quiz.pick(PAIRS);
    const others = Quiz.sample(PAIRS.filter(p => p !== pair && p[1] !== pair[1] && p[1] !== pair[0]), OPTS[level] - 1);
    Quiz.prompt(`<span style="font-size:3.2rem">${pair[0]}</span><br>${nameOf(pair[0]) ? "<b>" + nameOf(pair[0]) + "</b> – č" : "Č"}o k tomu patrí?`);
    const list = Quiz.shuffle([
      { html: pair[1], correct: true, why: pair[2] },
      ...others.map(o => ({ html: o[1], correct: false })),
    ]);
    Quiz.options(list);
    return pair[0] + list.map(o => o.html).join("");
  },
});
