// Čo patrí k sebe – asociácie. [vec, pár, vysvetlenie {sk,cs,en}]
const PAIRS = [
  ["🔑", "🚪", { sk: "Kľúč otvára dvere.", cs: "Klíč otevírá dveře.", en: "A key opens a door." }],
  ["🧦", "👟", { sk: "Ponožka ide do topánky.", cs: "Ponožka jde do boty.", en: "A sock goes into a shoe." }],
  ["🐝", "🍯", { sk: "Včela robí med.", cs: "Včela dělá med.", en: "A bee makes honey." }],
  ["☔", "🌧️", { sk: "Dáždnik je na dážď.", cs: "Deštník je na déšť.", en: "An umbrella is for rain." }],
  ["🎣", "🐟", { sk: "Udicou sa chytajú ryby.", cs: "Na udici se chytají ryby.", en: "You catch fish with a rod." }],
  ["🐔", "🥚", { sk: "Sliepka znáša vajcia.", cs: "Slepice snáší vejce.", en: "A hen lays eggs." }],
  ["🐄", "🥛", { sk: "Krava dáva mlieko.", cs: "Kráva dává mléko.", en: "A cow gives milk." }],
  ["🌧️", "🌈", { sk: "Po daždi býva dúha.", cs: "Po dešti bývá duha.", en: "After rain comes a rainbow." }],
  ["🪥", "🦷", { sk: "Kefka čistí zuby.", cs: "Kartáček čistí zuby.", en: "A toothbrush cleans teeth." }],
  ["🔨", "🔩", { sk: "Kladivom sa zatĺka.", cs: "Kladivem se zatlouká.", en: "You hammer in a nail." }],
  ["✉️", "📮", { sk: "List sa hádže do schránky.", cs: "Dopis se hází do schránky.", en: "A letter goes into the mailbox." }],
  ["🎸", "🎵", { sk: "Gitara hrá hudbu.", cs: "Kytara hraje hudbu.", en: "A guitar plays music." }],
  ["🧢", "☀️", { sk: "Šiltovka chráni pred slnkom.", cs: "Kšiltovka chrání před sluncem.", en: "A cap protects you from the sun." }],
  ["🧤", "❄️", { sk: "Rukavice sú na zimu.", cs: "Rukavice jsou na zimu.", en: "Gloves are for the cold." }],
  ["🛏️", "😴", { sk: "V posteli sa spí.", cs: "V posteli se spí.", en: "You sleep in a bed." }],
  ["🚒", "🔥", { sk: "Hasiči hasia oheň.", cs: "Hasiči hasí oheň.", en: "Firefighters put out fires." }],
  ["🐶", "🦴", { sk: "Pes má rád kosť.", cs: "Pes má rád kost.", en: "A dog loves a bone." }],
  ["🐱", "🐭", { sk: "Mačka loví myši.", cs: "Kočka loví myši.", en: "A cat chases mice." }],
  ["🍞", "🧈", { sk: "Chlieb s maslom.", cs: "Chléb s máslem.", en: "Bread with butter." }],
  ["✏️", "📄", { sk: "Ceruzkou sa píše na papier.", cs: "Tužkou se píše na papír.", en: "You write on paper with a pencil." }],
  ["🧩", "🧠", { sk: "Puzzle cvičí hlavu.", cs: "Puzzle cvičí hlavu.", en: "A puzzle exercises your brain." }],
  ["👑", "🤴", { sk: "Korunu nosí princ.", cs: "Korunu nosí princ.", en: "A prince wears a crown." }],
  ["🚗", "⛽", { sk: "Auto potrebuje benzín.", cs: "Auto potřebuje benzín.", en: "A car needs fuel." }],
  ["🌻", "☀️", { sk: "Slnečnica sa točí za slnkom.", cs: "Slunečnice se otáčí za sluncem.", en: "A sunflower turns to the sun." }],
  ["🐿️", "🌰", { sk: "Veverička zbiera oriešky.", cs: "Veverka sbírá oříšky.", en: "A squirrel collects nuts." }],
  ["🐰", "🥕", { sk: "Zajac chrumká mrkvu.", cs: "Zajíc křupe mrkev.", en: "A rabbit munches a carrot." }],
  ["🐵", "🍌", { sk: "Opica má rada banány.", cs: "Opice má ráda banány.", en: "A monkey loves bananas." }],
  ["🐼", "🎋", { sk: "Panda je bambus.", cs: "Panda jí bambus.", en: "A panda eats bamboo." }],
  ["🚂", "🛤️", { sk: "Vlak ide po koľajniciach.", cs: "Vlak jede po kolejích.", en: "A train runs on rails." }],
  ["✈️", "☁️", { sk: "Lietadlo letí v oblakoch.", cs: "Letadlo letí v oblacích.", en: "A plane flies in the clouds." }],
  ["⛵", "🌊", { sk: "Loď pláva po vode.", cs: "Loď pluje po vodě.", en: "A boat sails on water." }],
  ["🎂", "🎉", { sk: "Torta patrí k oslave.", cs: "Dort patří k oslavě.", en: "Cake belongs at a party." }],
  ["🎄", "🎁", { sk: "Pod stromček idú darčeky.", cs: "Pod stromeček patří dárky.", en: "Presents go under the tree." }],
];

const OPTS = { 1: 3, 2: 4, 3: 5 };

Quiz.mount({
  title: { sk: "🔗 Čo patrí k sebe?", cs: "🔗 Co patří k sobě?", en: "🔗 What goes together?" },
  key: "pary",
  levels: 3,
  footer: {
    sk: "Vyber obrázok, ktorý patrí k tomu hore. ·",
    cs: "Vyber obrázek, který patří k tomu nahoře. ·",
    en: "Pick the picture that goes with the one above. ·",
  },
  onRound(level) {
    const pair = Quiz.pick(PAIRS);
    // distraktory = druhé prvky iných párov, každé emoji najviac raz
    // (☀️ je pár k 🧢 aj 🌻 – bez deduplikácie by boli dve rovnaké karty)
    const seen = new Set([pair[0], pair[1]]);
    const candidates = Quiz.shuffle(PAIRS).filter(p => {
      if (p === pair || seen.has(p[1])) return false;
      seen.add(p[1]);
      return true;
    });
    const others = candidates.slice(0, OPTS[level] - 1);
    const name = nameOf(pair[0]);
    const question = name
      ? t({
          sk: `<b>${name}</b> – čo k tomu patrí?`,
          cs: `<b>${name}</b> – co k tomu patří?`,
          en: `<b>${name}</b> – what goes with it?`,
        })
      : t({ sk: "Čo k tomu patrí?", cs: "Co k tomu patří?", en: "What goes with it?" });
    Quiz.prompt(`<span style="font-size:3.2rem">${pair[0]}</span><br>${question}`);
    const list = Quiz.shuffle([
      { html: pair[1], correct: true, why: pair[2] },
      ...others.map(o => ({ html: o[1], correct: false })),
    ]);
    Quiz.options(list);
    return pair[0] + list.map(o => o.html).join("");
  },
});
