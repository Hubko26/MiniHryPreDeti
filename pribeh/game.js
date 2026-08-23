// Čo bolo prvé? – zoraď obrázky príbehu podľa času.
const STORIES = [
  { items: ["🌱", "🌻", "🥀"], why: { sk: "Rastlina vyrastie, kvitne, potom zvädne.", cs: "Rostlina vyroste, kvete, potom uvadne.", en: "A plant grows, blooms, then wilts." } },
  { items: ["🥚", "🍳", "😋"], why: { sk: "Vajce sa usmaží a zje.", cs: "Vejce se usmaží a sní.", en: "The egg is fried and eaten." } },
  { items: ["🌧️", "🌈"], why: { sk: "Po daždi príde dúha.", cs: "Po dešti přijde duha.", en: "After the rain comes a rainbow." } },
  { items: ["🐛", "🦋"], why: { sk: "Z húsenice je motýľ.", cs: "Z housenky je motýl.", en: "A caterpillar turns into a butterfly." } },
  { items: ["🌑", "🌓", "🌕"], why: { sk: "Mesiac dorastá.", cs: "Měsíc dorůstá.", en: "The moon is growing." } },
  { items: ["🌾", "🍞", "🥪"], why: { sk: "Z obilia je chlieb, z chleba sendvič.", cs: "Z obilí je chléb, z chleba sendvič.", en: "Grain becomes bread, bread becomes a sandwich." } },
  { items: ["🌰", "🌱", "🌳"], why: { sk: "Zo semienka vyrastie strom.", cs: "Ze semínka vyroste strom.", en: "A seed grows into a tree." } },
  { items: ["🧼", "🚿", "🛁", "😴"], why: { sk: "Umyť sa a spať.", cs: "Umýt se a spát.", en: "Wash up and go to sleep." } },
  { items: ["🎂", "🕯️", "🎉"], why: { sk: "Torta, sviečky, oslava.", cs: "Dort, svíčky, oslava.", en: "Cake, candles, party." } },
  { items: ["🛒", "🥕", "🍲", "😋"], why: { sk: "Nákup, suroviny, varenie, jedenie.", cs: "Nákup, suroviny, vaření, jídlo.", en: "Shopping, ingredients, cooking, eating." } },
  { items: ["❄️", "⛄", "☀️", "💧"], why: { sk: "Sneh, snehuliak, slnko ho roztopí.", cs: "Sníh, sněhulák, slunce ho rozpustí.", en: "Snow, a snowman, the sun melts him." } },
  { items: ["🌅", "🏫", "🏠", "🌙"], why: { sk: "Ráno, škôlka, domov, noc.", cs: "Ráno, školka, domů, noc.", en: "Morning, school, home, night." } },
  { items: ["🧒", "🪥", "🛏️"], why: { sk: "Umyť zuby a do postele.", cs: "Umýt zuby a do postele.", en: "Brush your teeth and go to bed." } },
  { items: ["🌧️", "☂️", "💦"], why: { sk: "Prší, dáždnik, kaluže.", cs: "Prší, deštník, louže.", en: "It rains, an umbrella, puddles." } },
  { items: ["🐔", "🥚", "🐣"], why: { sk: "Sliepka, vajce, kuriatko.", cs: "Slepice, vejce, kuřátko.", en: "A hen, an egg, a chick." } },
  { items: ["🎣", "🐟", "🍽️"], why: { sk: "Chytiť rybu a zjesť.", cs: "Chytit rybu a sníst.", en: "Catch a fish and eat it." } },
  { items: ["📦", "🎁", "😃"], why: { sk: "Zabaliť darček, radosť.", cs: "Zabalit dárek, radost.", en: "Wrap a present, then joy." } },
];
const COUNT = { 1: 2, 2: 3, 3: 4 };

Quiz.mount({
  title: { sk: "⏳ Čo bolo prvé?", cs: "⏳ Co bylo první?", en: "⏳ What came first?" },
  key: "pribeh",
  levels: 3,
  footer: {
    sk: "Ťukaj na obrázky tak, ako išli za sebou. ·",
    cs: "Ťukej na obrázky tak, jak šly za sebou. ·",
    en: "Tap the pictures in the order they happened. ·",
  },
  onRound(level) {
    const n = COUNT[level];
    const pool = STORIES.filter(s => s.items.length >= n);
    const s = Quiz.pick(pool.length ? pool : STORIES);
    const idx = Quiz.shuffle([...s.items.keys()]).slice(0, Math.min(n, s.items.length)).sort((a, b) => a - b);
    const items = idx.map(i => s.items[i]);
    Quiz.prompt({ sk: "Čo bolo prvé? Zoraď podľa poradia.", cs: "Co bylo první? Seřaď podle pořadí.", en: "What came first? Put them in order." });
    Quiz.order(items, items, s.why);
    return items.join("");
  },
});
