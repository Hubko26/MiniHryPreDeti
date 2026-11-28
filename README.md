# MiniHryPreDeti

Logické a kreatívne hry pre deti (predškolský vek). Čistý HTML/CSS/JavaScript,
bez frameworkov a bez build kroku – stačí otvoriť `index.html` v prehliadači.

## Spustenie

Otvor `index.html` priamo, alebo spusti lokálny server:

```bash
python -m http.server 5173
```

Potom otvor http://localhost:5173

Hry po sieti (kategória Multiplayer) sa párujú **kódom miestnosti**: jeden
hráč hru založí a dostane 4-miestny kód, druhý ho zadá. Z GitHub Pages to ide
cez internet (PeerJS / WebRTC). Bez internetu spusti vlastný server – servíruje
súbory a páruje hráčov podľa kódu v lokálnej sieti:

```bash
node server.mjs
```

Vypíše adresu v LAN (`http://<IP>:5173`), ktorú otvorí druhý hráč.

## Hry

### Logické

| Hra | Priečinok | Popis |
|---|---|---|
| 🌀 Bludisko | `bludisko/` | Generátor bludísk (Growing Tree + slučky), 5 obtiažností, ovládanie šípkami |
| 🐿️ Kruhové bludisko | `kruhove-bludisko/` | Sústredné kruhy, žaluď v strede; veveričku ťaháš prstom po chodbách, alebo šípka pošle veveričku až na najbližšiu križovatku, krúžky ukazujú, kam ktorá šípka vedie |
| 🤖 Naprogramuj panáčika | `programovanie/` | Dieťa naskladá príkazy dopredu, panáčik ich vykoná – prvý krok k algoritmom |
| 🔍 Čo nepatrí? | `nepatri/` | Tri obrázky z jednej kategórie, jeden z inej |
| 🔁 Doplň vzor | `vzor/` | AB, AAB, ABC… čo nasleduje v rade |
| 🧩 Obrázkové sudoku | `sudoku/` | 4×4 a 6×6 s obrázkami namiesto čísel |
| 🔗 Čo patrí k sebe? | `pary/` | Asociácie: kľúč → dvere, včela → med |
| 🔲 Doplň mriežku | `matica/` | Jednoduché matice: riadok = tvar, stĺpec = farba |
| 📏 Zoraď | `zorad/` | Podľa veľkosti, rastu, počtu, času |
| ⏳ Čo bolo prvé? | `pribeh/` | Zoraď obrázky príbehu podľa poradia |
| 🧺 Rozdeľ do skupín | `kose/` | Drag & drop do dvoch košíkov |
| 🔎 Nájdi rozdiel | `rozdiel/` | Mriežka rovnakých obrázkov, jeden je iný |
| 🕵️ Nájdi 5 rozdielov | `5rozdielov/` | 36 predgenerovaných dvojíc SVG obrázkov (5 tém, 3 obtiažnosti), ťuknutím označ rozdiel; 💡 ukáže jeden. Nové obrázky: `node tools/gen-rozdiely.mjs` |
| 👀 Čo sa zmenilo? | `zmena/` | Zapamätaj si rad, niečo sa vymení alebo zmizne |
| 🌑 Tiene | `tiene/` | Ktorá silueta patrí k obrázku |
| 🔢 Koľko je? | `pocitaj/` | Počítanie a porovnávanie množstva |
| ⚖️ Váha | `vaha/` | Čo je ťažšie, jednoduché obrázkové rovnice |
| 🤔 Hádanky | `hadanky/` | 58 hádaniek v 3 vekových úrovniach, v každom jazyku |
| 🔤 Angličtina pre najmenších | `anglictina/` | Anglické slovo nahlas (syntéza reči), dieťa vyberie obrázok; 7 tém, 4 úrovne |

### Kreatívne

| Hra | Priečinok | Popis |
|---|---|---|
| 🔢 Spoj bodky | `bodky/` | Čísla po poradí, vznikne obrázok; podporuje tlač na papier |
| 🎨 Pixel maľovanka | `pixel/` | Vyfarbovanie políčok podľa čísel, 12 obrázkov |
| 🔷 Tangram | `tangram/` | 7 dielikov, ťahanie a otáčanie, 4 predlohy + voľná hra |

### Multiplayer

| Hra | Priečinok | Popis |
|---|---|---|
| ⚓ Lodičky | `lodicky/` | Lode ako ťahateľné tvary (10 lodí, 34 políčok), medzi loďami vždy voda; po sieti (kód miestnosti) alebo proti počítaču |
| 🧱 Quoridor | `quoridor/` | Doska 9×9, 10 stien, preskok súpera; stena nesmie zavrieť cestu; bot alebo po sieti |
| 🔴 Spoj štyri | `spojstyri/` | 7×6, štyri v rade; bot = minimax (hĺbka 5) |
| ⬡ Hex | `hex/` | 11×11 šesťuholníkov, spoj svoje okraje; bot podľa „odporu" najkratšej cesty |
| 🔲 Bodky a čiarky | `bodkyaciarky/` | 5×5 štvorcov, uzavretý štvorec = ťah znova; bot neotvára reťaze |
| 🪢 Obesenec | `obesenec/` | 6 kôl, striedavo zadávaš a hádaš; slovo neopúšťa zariadenie zadávajúceho |
| 🟩 Wordle súboj | `wordle/` | Obaja hádajú to isté slovo, súperovi vidíš len farby; slová SK/CZ/EN bez diakritiky |

## Štruktúra

```
index.html          menu hier
shared/
  i18n.js           lokalizácia SK/CZ/EN, prepínač jazyka
  quiz.js           kostra kvízových hier (obtiažnosť, skóre, možnosti)
  names.js          názvy emoji v troch jazykoch (popisky pod obrázkami)
  maze-gen.js       generátor bludísk (Growing Tree, braiding, BFS)
  sprites.js        SVG kresby postavičky a smaragdu
  net.js            hra pre dvoch po sieti cez kód miestnosti: LAN (WebSocket na
                    server.mjs) alebo PeerJS – prevzaté zo Zvieracej arény
  duel.js, duel.css kostra hier pre dvoch: lobby (bot / kód miestnosti), správy
                    súperovi alebo botovi rovnakým protokolom, prekryvná výhra
  common.css        spoločný vzhľad
vendor/peerjs.min.js  WebRTC knižnica pre kód miestnosti
server.mjs          lokálny server: statika + WebSocket relay (párovanie hráčov)
<priečinok hry>/
  index.html
  game.js
  style.css
```

Každá hra si pamätá zvolenú obtiažnosť v `localStorage`.

## Jazyky

Hry sú v slovenčine, češtine a angličtine. Prepínač je vpravo hore na každej
stránke; voľba sa ukladá do `localStorage` (`lang`). Bez voľby sa jazyk odvodí
z prehliadača (cs → čeština, en → angličtina, inak slovenčina).

Preklady sú priamo v dátach hier ako objekty `{ sk, cs, en }`; funkcia `t()`
zo `shared/i18n.js` vyberie správny jazyk. Názvy emoji (popisky pod obrázkami)
sú v `shared/names.js`.

## Pridanie novej kvízovej hry

Stačí `index.html` (načíta `shared/i18n.js`, `shared/names.js` a `shared/quiz.js`) a `game.js`:

```js
Quiz.mount({
  title: { sk: "🎯 Názov hry", cs: "🎯 Název hry", en: "🎯 Game name" },
  key: "mojahra",       // kľúč pre localStorage
  levels: 3,
  footer: { sk: "Nápoveda pre hráča. ·", cs: "Nápověda pro hráče. ·", en: "Hint for the player. ·" },
  onRound(level) {
    Quiz.prompt({ sk: "Otázka?", cs: "Otázka?", en: "Question?" });
    Quiz.options([
      { html: "🍎", correct: true, why: { sk: "Vysvetlenie.", cs: "Vysvětlení.", en: "Explanation." } },
      { html: "🍌", correct: false },
    ]);
    return "kluc-kola";  // aby sa to isté kolo neopakovalo hneď za sebou
  },
});
```

## Poznámka k obrázkom

Hry používajú emoji (vykresľuje ich systém) a vlastné SVG kresby. Postavička
v bludisku je vlastná štylizovaná kresba, nie oficiálny herný asset.
