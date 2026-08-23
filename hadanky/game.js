// Hádanky – rodič prečíta, dieťa vyberie obrázok. Obtiažnosť podľa veku.
// [hádanka, správna odpoveď (emoji + slovo), distraktory (emoji + slovo)]
const RIDDLES = {
  // 1 = 3–4 roky: jednoduché opisy, jeden jasný znak
  1: [
    ["Má štyri nohy, šteká a stráži dom.", "🐶 pes", ["🐱 mačka", "🐔 sliepka"]],
    ["Je oranžová, chrumkavá a zajko ju má rád.", "🥕 mrkva", ["🍎 jablko", "🍌 banán"]],
    ["Svieti na oblohe cez deň a hreje.", "☀️ slnko", ["🌙 mesiac", "⭐ hviezda"]],
    ["Má dlhý chobot a veľké uši.", "🐘 slon", ["🐭 myš", "🦒 žirafa"]],
    ["Žltý, zahnutý, opica ho lúpe.", "🍌 banán", ["🍇 hrozno", "🥕 mrkva"]],
    ["Padá z neba, keď je zima, je biely a studený.", "❄️ sneh", ["🌧️ dážď", "☀️ slnko"]],
    ["Má kolesá a vozí ľudí po ceste.", "🚗 auto", ["⛵ loď", "✈️ lietadlo"]],
    ["Mňauká a chytá myši.", "🐱 mačka", ["🐶 pes", "🐸 žaba"]],
    ["Spíš v nej každú noc.", "🛏️ posteľ", ["🪑 stolička", "🛁 vaňa"]],
    ["Je zelená, skáče a kváka.", "🐸 žaba", ["🐢 korytnačka", "🐍 had"]],
    ["Rastie na strome, je červené alebo zelené, chrumká.", "🍎 jablko", ["🍉 melón", "🍓 jahoda"]],
    ["Letí vysoko a má krídla, ale nie je vták.", "✈️ lietadlo", ["🚂 vlak", "🚌 autobus"]],
    ["Dávaš si ho na hlavu, keď prší.", "☔ dáždnik", ["🧢 šiltovka", "🧤 rukavice"]],
    ["Znáša vajíčka a kotkodáka.", "🐔 sliepka", ["🐷 prasa", "🐄 krava"]],
    ["Svieti na oblohe v noci.", "🌙 mesiac", ["☀️ slnko", "🌈 dúha"]],
    ["Má pruhy, čierne a biele, ako kôň.", "🦓 zebra", ["🐯 tiger", "🐄 krava"]],
    ["Sladké, studené, na paličke alebo v kornútku.", "🍦 zmrzlina", ["🍞 chlieb", "🧀 syr"]],
    ["Ide po koľajniciach a robí š-š-š.", "🚂 vlak", ["🚗 auto", "🚲 bicykel"]],
  ],
  // 2 = 5–6 rokov: dva znaky, treba pospájať
  2: [
    ["Nemá nohy, ale pláva. Nemá hlas, ale dýcha pod vodou.", "🐟 ryba", ["🐸 žaba", "🦆 kačka"]],
    ["Cez deň spí, v noci lieta a húka.", "🦉 sova", ["🐦 vrabec", "🦇 netopier"]],
    ["Čím viac z neho uberieš, tým je väčšia.", "🕳️ jama", ["🏔️ hora", "🧱 múr"]],
    ["Má zuby, ale nehryzie. Česká ti vlasy.", "🪮 hrebeň", ["🦷 zub", "✂️ nožnice"]],
    ["Je malá, bzučí a nosí med do úľa.", "🐝 včela", ["🦋 motýľ", "🐞 lienka"]],
    ["Má dom na chrbte a chodí pomaly.", "🐌 slimák", ["🐢 korytnačka", "🐜 mravec"]],
    ["Sedem farieb na oblohe, keď svieti slnko a zároveň prší.", "🌈 dúha", ["☁️ oblak", "⚡ blesk"]],
    ["Má ruky, ale netlieska. Má ciferník a ukazuje čas.", "⏰ hodiny", ["📱 telefón", "📺 televízor"]],
    ["Najprv je húsenica, potom sa zabalí a vyletí farebná.", "🦋 motýľ", ["🐝 včela", "🐛 húsenica"]],
    ["Je biely, studený a na jar sa roztopí. Deti z neho stavajú.", "⛄ snehuliak", ["🧊 ľad", "🌨️ sneh"]],
    ["Žije v Afrike, má hrivu a je kráľom zvierat.", "🦁 lev", ["🐯 tiger", "🐻 medveď"]],
    ["Najprv zelený, potom červený, rastie na kríku a má semienka navrchu.", "🍓 jahoda", ["🍒 čerešňa", "🍅 paradajka"]],
    ["Má krk taký dlhý, že zje listy z vrcholu stromu.", "🦒 žirafa", ["🐘 slon", "🦘 kengura"]],
    ["Je to dom na kolesách, a keď cestuješ, berieš si ho so sebou.", "🚐 karavan", ["🏠 dom", "⛺ stan"]],
    ["Čím viac suší, tým je mokrejší.", "🧻 uterák", ["🧽 špongia", "🧼 mydlo"]],
    ["Keď spadne, nerozbije sa. Keď sa ho dotkneš, lieta ďalej.", "🎈 balón", ["🥚 vajce", "🍎 jablko"]],
    ["Má kľúč, ale neotvára dvere. Má struny a hrá.", "🎹 klavír", ["🎸 gitara", "🥁 bubon"]],
    ["Biely a chladný, do pohára ho dávame v lete.", "🧊 ľad", ["🥛 mlieko", "🍦 zmrzlina"]],
    ["Čierna v noci, v zime dlhá, v lete krátka.", "🌃 noc", ["🌅 ráno", "☀️ deň"]],
    ["Zvieratko v Austrálii, skáče a nosí mláďa vo vaku.", "🦘 kengura", ["🐰 zajac", "🐨 koala"]],
  ],
  // 3 = 7+ rokov: slovné hračky, abstrakcia
  3: [
    ["Nemám ústa, a predsa hovorím. Nemám uši, a predsa odpovedám. Čo som?", "🗻 ozvena", ["📻 rádio", "🦜 papagáj"]],
    ["Čo má veľa kľúčov, ale žiadny zámok neotvorí?", "🎹 klavír", ["🔑 zväzok kľúčov", "🗝️ truhlica"]],
    ["Idem dopredu, ale nikdy sa nevrátim. Každý ma má, nikto ma nezastaví.", "⏳ čas", ["🚂 vlak", "🌊 rieka"]],
    ["Čím viac ma je, tým menej vidíš.", "🌫️ tma", ["💡 svetlo", "👓 okuliare"]],
    ["Čo má nohy, ale nechodí?", "🪑 stolička", ["🐶 pes", "🚲 bicykel"]],
    ["Mám krídla, ale nie som vták. Mám svetlo, ale nie som lampa.", "🪰 svetluška", ["✈️ lietadlo", "🦋 motýľ"]],
    ["Čo sa zväčšuje, čím viac z toho uberieš?", "🕳️ diera", ["🎂 torta", "📦 krabica"]],
    ["Čo môžeš chytiť, ale nie hodiť?", "🤧 nádcha", ["⚽ lopta", "🎣 ryba"]],
    ["Bežím, ale nemám nohy. Mám ústie, ale nehovorím.", "🌊 rieka", ["🚗 auto", "🐎 kôň"]],
    ["Má jedno oko, ale nevidí.", "🪡 ihla", ["🦉 sova", "📷 fotoaparát"]],
    ["Čo je tvoje, ale ostatní to používajú viac ako ty?", "📛 meno", ["👟 topánky", "🧸 hračka"]],
    ["Nemám hlas, ale každý ma počúva, keď ma otvoríš.", "📖 kniha", ["📺 televízor", "🎸 gitara"]],
    ["Všetko zjem: stromy, domy, zvieratá. Vodu sa bojím.", "🔥 oheň", ["🐘 slon", "🌪️ tornádo"]],
    ["Čím viac ma utieraš, tým som špinavší.", "🧽 špongia", ["🪟 okno", "🍽️ tanier"]],
    ["Som ľahšia než pierko, ale ani najsilnejší ma neudrží dlho.", "💨 dych", ["🎈 balón", "☁️ oblak"]],
    ["Vždy prichádzam, ale nikdy nedorazím.", "📅 zajtrajšok", ["🚌 autobus", "📬 list"]],
    ["Mám mestá bez domov, lesy bez stromov, rieky bez vody.", "🗺️ mapa", ["📖 kniha", "🖼️ obraz"]],
    ["Čo ide hore a dole, ale nehýbe sa?", "🪜 schody", ["🎈 balón", "🛗 výťah"]],
    ["Keď ma vyslovíš, zničíš ma.", "🤫 ticho", ["🎵 pieseň", "🔔 zvonček"]],
    ["Nemám telo, ale mám kľúč. Nie som dom, ale mám izby.", "🎹 klavír", ["🏰 hrad", "🗝️ zámok"]],
  ],
};
const AGE = { 1: "3–4 roky", 2: "5–6 rokov", 3: "7+ rokov" };

function split(s) { const i = s.indexOf(" "); return [s.slice(0, i), s.slice(i + 1)]; }

Quiz.mount({
  title: "🤔 Hádanky",
  key: "hadanky",
  levels: 3,
  footer: "Obtiažnosť: 1 = 3–4 roky, 2 = 5–6 rokov, 3 = 7+ rokov. Rodič prečíta, dieťa vyberie. ·",
  onRound(level) {
    const [q, ans, dist] = Quiz.pick(RIDDLES[level]);
    Quiz.prompt(`<div class="riddle">${q}</div><div class="age">${AGE[level]}</div>`);
    const list = Quiz.shuffle([ans, ...dist].map(s => {
      const [e, w] = split(s);
      return { html: `<div><div>${e}</div><div class="word">${w}</div></div>`, correct: s === ans };
    }));
    Quiz.options(list);
    return q;
  },
});
