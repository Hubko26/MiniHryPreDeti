# MiniHryPreDeti

Logické a kreatívne hry pre deti (predškolský vek). Čistý HTML/CSS/JavaScript,
bez frameworkov a bez build kroku – stačí otvoriť `index.html` v prehliadači.

## Spustenie

Otvor `index.html` priamo, alebo spusti lokálny server:

```bash
python -m http.server 5173
```

Potom otvor http://localhost:5173

## Hry

### Logické

| Hra | Priečinok | Popis |
|---|---|---|
| 🌀 Bludisko | `bludisko/` | Generátor bludísk (Growing Tree + slučky), 5 obtiažností, ovládanie šípkami |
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
| 👀 Čo sa zmenilo? | `zmena/` | Zapamätaj si rad, niečo sa vymení alebo zmizne |
| 🌑 Tiene | `tiene/` | Ktorá silueta patrí k obrázku |
| 🔢 Koľko je? | `pocitaj/` | Počítanie a porovnávanie množstva |
| ⚖️ Váha | `vaha/` | Čo je ťažšie, jednoduché obrázkové rovnice |
| 🤔 Hádanky | `hadanky/` | 58 slovenských hádaniek v 3 vekových úrovniach |

### Kreatívne

| Hra | Priečinok | Popis |
|---|---|---|
| 🔢 Spoj bodky | `bodky/` | Čísla po poradí, vznikne obrázok; podporuje tlač na papier |
| 🎨 Pixel maľovanka | `pixel/` | Vyfarbovanie políčok podľa čísel, 12 obrázkov |
| 🔷 Tangram | `tangram/` | 7 dielikov, ťahanie a otáčanie, 4 predlohy + voľná hra |

## Štruktúra

```
index.html          menu hier
shared/
  quiz.js           kostra kvízových hier (obtiažnosť, skóre, možnosti)
  names.js          slovenské názvy emoji (popisky pod obrázkami)
  maze-gen.js       generátor bludísk (Growing Tree, braiding, BFS)
  sprites.js        SVG kresby postavičky a smaragdu
  common.css        spoločný vzhľad
<priečinok hry>/
  index.html
  game.js
  style.css
```

Každá hra si pamätá zvolenú obtiažnosť v `localStorage`.

## Pridanie novej kvízovej hry

Stačí `index.html` (načíta `shared/names.js` a `shared/quiz.js`) a `game.js`:

```js
Quiz.mount({
  title: "🎯 Názov hry",
  key: "mojahra",       // kľúč pre localStorage
  levels: 3,
  footer: "Nápoveda pre hráča. ·",
  onRound(level) {
    Quiz.prompt("Otázka?");
    Quiz.options([
      { html: "🍎", correct: true, why: "Vysvetlenie." },
      { html: "🍌", correct: false },
    ]);
    return "kluc-kola";  // aby sa to isté kolo neopakovalo hneď za sebou
  },
});
```

## Poznámka k obrázkom

Hry používajú emoji (vykresľuje ich systém) a vlastné SVG kresby. Postavička
v bludisku je vlastná štylizovaná kresba, nie oficiálny herný asset.
