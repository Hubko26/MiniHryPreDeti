// Lodičky – hra pre dvoch: proti počítaču alebo po sieti (shared/net.js).
// Každý hráč si rozmiestni lode ťahaním tvarov na mriežku 10×10, potom sa
// striedavo strieľa. Zásah = strieľa sa znova. Vyhráva, kto prvý potopí všetko.
//
// Sieťový protokol (obe strany symetrické, žiadny spoločný stav):
//   { type: "ready" }                        – mám rozmiestnené lode
//   { type: "fire", x, y }                   – strieľam na políčko
//   { type: "result", x, y, hit, sunk, over } – odpoveď obrancu (sunk = políčka
//                                              potopenej lode alebo null)
// Počítačový súper hrá cez ten istý protokol (botReceive / botFire).

// ---------- Texty ----------
const L = {
  title: { sk: "⚓ Lodičky", cs: "⚓ Lodičky", en: "⚓ Battleships" },
  intro: {
    sk: "Rozmiestni lode, potom striedavo strieľajte. Kto prvý potopí všetky lode súpera, vyhráva!",
    cs: "Rozmísti lodě, pak střídavě střílejte. Kdo první potopí všechny lodě soupeře, vyhrává!",
    en: "Place your ships, then take turns shooting. Sink all of your opponent's ships first to win!",
  },
  bot: { sk: "Proti počítaču", cs: "Proti počítači", en: "Against the computer" },
  net: { sk: "Hrať po sieti", cs: "Hrát po síti", en: "Play online" },
  host: { sk: "Založiť hru", cs: "Založit hru", en: "Create a game" },
  join: { sk: "Pripojiť sa", cs: "Připojit se", en: "Join" },
  back: { sk: "↩ Nová hra", cs: "↩ Nová hra", en: "↩ New game" },
  mine: { sk: "Moje lode", cs: "Moje lodě", en: "My ships" },
  opp: { sk: "Lode súpera", cs: "Lodě soupeře", en: "Opponent's ships" },
  random: { sk: "Náhodne", cs: "Náhodně", en: "Random" },
  ready: { sk: "Hotovo", cs: "Hotovo", en: "Ready" },
  placeHint: {
    sk: "Ťahaj lode na mriežku, ťuknutie na loď = otočenie. Lode sa nesmú dotýkať – medzi nimi je vždy voda.",
    cs: "Táhni lodě na mřížku, ťuknutí na loď = otočení. Lodě se nesmí dotýkat – mezi nimi je vždy voda.",
    en: "Drag ships onto the grid, tap a ship to rotate it. Ships must not touch – there is always water between them.",
  },
  trayEmpty: { sk: "Všetky lode sú na mori ⛵", cs: "Všechny lodě jsou na moři ⛵", en: "All ships are at sea ⛵" },
  placeStatus: { sk: "Rozmiestni svoje lode", cs: "Rozmísti své lodě", en: "Place your ships" },
  waitOpp: { sk: "Čakám, kým súper rozmiestni lode…", cs: "Čekám, až soupeř rozmístí lodě…", en: "Waiting for the opponent to place ships…" },
  yourTurn: { sk: "Strieľaš ty! Ťukni na políčko súpera.", cs: "Střílíš ty! Ťukni na políčko soupeře.", en: "Your turn! Tap a square on the opponent's grid." },
  oppTurn: { sk: "Strieľa súper…", cs: "Střílí soupeř…", en: "Opponent is shooting…" },
  hit: { sk: "💥 Zásah! Strieľaj znova.", cs: "💥 Zásah! Střílej znovu.", en: "💥 Hit! Shoot again." },
  sunk: { sk: "🔥 Potopená loď! Strieľaj znova.", cs: "🔥 Potopená loď! Střílej znovu.", en: "🔥 Ship sunk! Shoot again." },
  miss: { sk: "🌊 Vedľa.", cs: "🌊 Vedle.", en: "🌊 Miss." },
  oppHit: { sk: "💥 Súper trafil tvoju loď!", cs: "💥 Soupeř trefil tvou loď!", en: "💥 The opponent hit your ship!" },
  oppSunk: { sk: "🔥 Súper potopil tvoju loď!", cs: "🔥 Soupeř potopil tvou loď!", en: "🔥 The opponent sank your ship!" },
  oppMiss: { sk: "🌊 Súper minul.", cs: "🌊 Soupeř minul.", en: "🌊 The opponent missed." },
  win: { sk: "Vyhral si! Potopil si všetky lode.", cs: "Vyhrál jsi! Potopil jsi všechny lodě.", en: "You win! You sank every ship." },
  lose: { sk: "Súper potopil všetky tvoje lode.", cs: "Soupeř potopil všechny tvé lodě.", en: "The opponent sank all your ships." },
  again: { sk: "Nová hra", cs: "Nová hra", en: "New game" },
  foot: {
    sk: "Po sieti: jeden hru založí, druhý zadá kód. Bez internetu spusti node server.mjs.",
    cs: "Po síti: jeden hru založí, druhý zadá kód. Bez internetu spusť node server.mjs.",
    en: "Online: one player creates the game, the other enters the code. Offline LAN: run node server.mjs.",
  },
  // sieť
  netConnecting: { sk: "Pripájam sa…", cs: "Připojuji se…", en: "Connecting…" },
  netLanHint: { sk: "Kamarát otvorí túto adresu a kód zadá:", cs: "Kamarád otevře tuto adresu a kód zadá:", en: "Your friend opens this address and enters the code:" },
  peerIntro: { sk: "Hraj s kamarátom cez kód miestnosti: jeden hru založí, druhý zadá kód.", cs: "Hraj s kamarádem přes kód místnosti: jeden hru založí, druhý zadá kód.", en: "Play with a friend using a room code: one creates the game, the other enters the code." },
  peerShare: { sk: "Povedz kamarátovi tento kód:", cs: "Řekni kamarádovi tento kód:", en: "Tell your friend this code:" },
  peerNotFound: { sk: "Hru s týmto kódom som nenašiel. Skontroluj kód.", cs: "Hru s tímto kódem jsem nenašel. Zkontroluj kód.", en: "No game found with that code. Check the code." },
  peerTimeout: { sk: "Spojenie sa nepodarilo. Nech kamarát založí hru znova a skúste to hneď.", cs: "Spojení se nepodařilo. Ať kamarád založí hru znovu a zkuste to hned.", en: "Could not connect. Have your friend create the game again and try right away." },
  peerCodeTaken: { sk: "Tento kód je obsadený, skús založiť hru znova.", cs: "Tento kód je obsazený, zkus založit hru znovu.", en: "That code is taken, try creating the game again." },
  peerError: { sk: "Chyba spojenia", cs: "Chyba spojení", en: "Connection error" },
  netLeft: { sk: "Kamarát odišiel z hry.", cs: "Kamarád odešel ze hry.", en: "Your friend left the game." },
};

// ---------- Tvary lodí (súradnice políčok, [x, y]) ----------
const SIZE = 10;
const COLS = "ABCDEFGHIJ";
const SHAPES = {
  s1: [[0, 0]],
  s3: [[0, 0], [1, 0], [2, 0]],
  t4: [[1, 0], [0, 1], [1, 1], [2, 1]],
  l6: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]],
  b8: [[1, 0], [4, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1]],
};
// [tvar, počet] – 10 lodí, 34 políčok
const FLEET_DEF = [["s1", 3], ["s3", 3], ["t4", 2], ["l6", 1], ["b8", 1]];

function normalize(cells) {
  const mx = Math.min(...cells.map(c => c[0]));
  const my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
// Otočenie o 90° v smere hodinových ručičiek (y ide dole).
function rotateCells(cells) {
  return normalize(cells.map(([x, y]) => [-y, x]));
}
function bounds(cells) {
  return { w: Math.max(...cells.map(c => c[0])) + 1, h: Math.max(...cells.map(c => c[1])) + 1 };
}
function newFleet() {
  const fleet = [];
  for (const [shape, n] of FLEET_DEF) {
    for (let i = 0; i < n; i++) fleet.push({ id: `${shape}-${i}`, shape, cells: SHAPES[shape].map(c => [...c]), x: null, y: null });
  }
  return fleet;
}
function absCells(p, x = p.x, y = p.y, cells = p.cells) {
  return cells.map(([dx, dy]) => [x + dx, y + dy]);
}
const key = (x, y) => `${x},${y}`;
// Dá sa loď p položiť ľavým horným rohom na [x, y]? Musí byť celá v mriežke
// a nesmie sa dotýkať inej lode – medzi loďami je vždy aspoň jedno políčko
// vody (aj šikmo).
function canPlace(fleet, p, x, y, cells = p.cells) {
  const taken = new Set();
  for (const o of fleet) if (o !== p && o.x !== null) for (const [cx, cy] of absCells(o)) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) taken.add(key(cx + dx, cy + dy));
  }
  for (const [cx, cy] of absCells(p, x, y, cells)) {
    if (cx < 0 || cy < 0 || cx >= SIZE || cy >= SIZE) return false;
    if (taken.has(key(cx, cy))) return false;
  }
  return true;
}
function allPlaced(fleet) { return fleet.every(p => p.x !== null); }
// Náhodné rozmiestnenie celej flotily (rng = funkcia ako Math.random).
function randomFleet(fleet, rng = Math.random) {
  for (let attempt = 0; attempt < 200; attempt++) {
    for (const p of fleet) { p.x = p.y = null; }
    let ok = true;
    // najväčšie lode prvé – ľahšie sa zmestia
    for (const p of [...fleet].sort((a, b) => b.cells.length - a.cells.length)) {
      let placed = false;
      for (let i = 0; i < 100 && !placed; i++) {
        let cells = p.cells;
        const rot = Math.floor(rng() * 4);
        for (let r = 0; r < rot; r++) cells = rotateCells(cells);
        const b = bounds(cells);
        const x = Math.floor(rng() * (SIZE - b.w + 1));
        const y = Math.floor(rng() * (SIZE - b.h + 1));
        if (canPlace(fleet, p, x, y, cells)) { p.cells = cells; p.x = x; p.y = y; placed = true; }
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

// ---------- Doska obrancu ----------
function makeBoard(fleet) {
  return { ships: fleet.filter(p => p.x !== null).map(p => absCells(p)), shots: new Set() };
}
// Výstrel na [x, y]. Vráti { hit, sunk, over } alebo null, ak sa tam už strieľalo.
function shoot(board, x, y) {
  const k = key(x, y);
  if (board.shots.has(k)) return null;
  board.shots.add(k);
  const ship = board.ships.find(s => s.some(([cx, cy]) => cx === x && cy === y));
  if (!ship) return { hit: false, sunk: null, over: false };
  const sunk = ship.every(([cx, cy]) => board.shots.has(key(cx, cy)));
  const over = board.ships.every(s => s.every(([cx, cy]) => board.shots.has(key(cx, cy))));
  return { hit: true, sunk: sunk ? ship.map(c => [...c]) : null, over };
}

// ---------- Počítačový súper ----------
// Strieľa náhodne (šachovnicovo – každá loď má aspoň 2 políčka okrem 1×1),
// po zásahu skúša susedov a predlžuje líniu zásahov.
function botPick(bot, rng = Math.random) {
  const free = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && !bot.shots.has(key(x, y));
  const cand = [];
  if (bot.pending.length >= 2) {
    // predĺž líniu (zoradené zásahy v rade alebo stĺpci)
    const xs = bot.pending.map(c => c[0]), ys = bot.pending.map(c => c[1]);
    if (xs.every(x => x === xs[0])) {
      for (const y of [Math.min(...ys) - 1, Math.max(...ys) + 1]) if (free(xs[0], y)) cand.push([xs[0], y]);
    } else if (ys.every(y => y === ys[0])) {
      for (const x of [Math.min(...xs) - 1, Math.max(...xs) + 1]) if (free(x, ys[0])) cand.push([x, ys[0]]);
    }
  }
  if (!cand.length) {
    for (const [x, y] of bot.pending) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free(x + dx, y + dy)) cand.push([x + dx, y + dy]);
    }
  }
  if (!cand.length) {
    const all = [], parity = [];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (free(x, y)) { all.push([x, y]); if ((x + y) % 2 === 0) parity.push([x, y]); }
    const pool = parity.length ? parity : all;
    if (!pool.length) return null;
    return pool[Math.floor(rng() * pool.length)];
  }
  return cand[Math.floor(rng() * cand.length)];
}
// Bot dostal odpoveď na svoj výstrel.
function botLearn(bot, res) {
  bot.shots.add(key(res.x, res.y));
  if (res.hit) bot.pending.push([res.x, res.y]);
  if (res.sunk) {
    const s = new Set(res.sunk.map(([x, y]) => key(x, y)));
    bot.pending = bot.pending.filter(([x, y]) => !s.has(key(x, y)));
    // okolo potopenej lode je vždy voda – tam už netreba strieľať
    for (const [x, y] of res.sunk) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) bot.shots.add(key(x + dx, y + dy));
  }
}

// ---------- Stav hry ----------
let mode = null;      // "bot" | "net"
let phase = "lobby";  // lobby | place | battle | over
let me = "p1", turn = null;
let fleet = null, myBoard = null;
let myReady = false, oppReady = false;
let myShots = null;   // Map "x,y" → true (zásah) / false
let bot = null;       // { board, shots, pending }
let botTimer = null;
const BOT_DELAY = 700; // ms, kým bot vystrelí
const BOT_REPLY = 150; // ms, kým bot odpovie na môj výstrel

const $ = id => document.getElementById(id);

// ---------- Vykreslenie mriežok ----------
function buildBoard(prefix) {
  const cols = $(prefix + "Cols"), rows = $(prefix + "Rows"), grid = $(prefix + "Grid");
  cols.innerHTML = ""; rows.innerHTML = ""; grid.innerHTML = "";
  for (let i = 0; i < SIZE; i++) {
    const c = document.createElement("span"); c.textContent = COLS[i]; cols.appendChild(c);
    const r = document.createElement("span"); r.textContent = String(i + 1); rows.appendChild(r);
  }
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const d = document.createElement("div");
    d.className = "cell";
    d.dataset.x = x; d.dataset.y = y;
    grid.appendChild(d);
  }
}

function pieceEl(p) {
  const el = document.createElement("div");
  el.className = "piece";
  el.dataset.id = p.id;
  renderPiece(el, p);
  return el;
}
function renderPiece(el, p) {
  const b = bounds(p.cells);
  el.style.setProperty("--w", b.w);
  el.style.setProperty("--h", b.h);
  el.style.setProperty("--x", p.x ?? 0);
  el.style.setProperty("--y", p.y ?? 0);
  el.innerHTML = "";
  for (const [dx, dy] of p.cells) {
    const c = document.createElement("div");
    c.className = "pc";
    c.style.setProperty("--dx", dx);
    c.style.setProperty("--dy", dy);
    el.appendChild(c);
  }
}
function pieceElOf(p) { return document.querySelector(`.piece[data-id="${p.id}"]`); }

// Presunie loď do správneho kontajnera (tray alebo doska) a prekreslí ju.
function placePieceEl(p) {
  let el = pieceElOf(p);
  if (!el) el = pieceEl(p);
  renderPiece(el, p);
  const target = p.x === null ? $("tray") : $("myShips");
  if (el.parentElement !== target) target.appendChild(el);
  if (!el.dataset.wired) { el.dataset.wired = "1"; initDrag(el, p); }
}
function renderFleet() {
  for (const p of fleet) placePieceEl(p);
  $("btnReady").disabled = !allPlaced(fleet) || myReady;
}

function addMark(layer, x, y, hit) {
  const m = document.createElement("div");
  m.className = "mark " + (hit ? "hit" : "miss");
  m.style.setProperty("--x", x);
  m.style.setProperty("--y", y);
  layer.appendChild(m);
  const grid = layer.parentElement.querySelector(".grid");
  const cell = grid && grid.children[y * SIZE + x];
  if (cell) cell.classList.add("shot");
}
// Moja loď, ktorá obsahuje políčko [x, y], zošedne.
function markMySunk(x, y) {
  const p = fleet.find(q => q.x !== null && absCells(q).some(([cx, cy]) => cx === x && cy === y));
  const el = p && pieceElOf(p);
  if (el) el.classList.add("sunk");
}
function addSunk(layer, cells) {
  const el = document.createElement("div");
  el.className = "piece sunk locked";
  const p = { cells: normalize(cells), x: Math.min(...cells.map(c => c[0])), y: Math.min(...cells.map(c => c[1])) };
  renderPiece(el, p);
  layer.appendChild(el);
}

// ---------- Ťahanie lodí ----------
// Loď sa ťahá cez transform: translate (ostáva na svojom mieste v layoute,
// takže tray sa nepreskladá). Po pustení sa zalícuje do políčok, ktoré
// najlepšie zodpovedajú jej polohe (zaokrúhlenie na najbližšie políčko).
function initDrag(el, p) {
  let drag = null;
  el.addEventListener("pointerdown", e => {
    if (phase !== "place" || myReady) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    drag = { sx: e.clientX, sy: e.clientY, moved: false };
  });
  el.addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    el.classList.add("drag");
    el.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  const end = e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved) { rotatePiece(p); return; }
    const pr = el.getBoundingClientRect();
    el.classList.remove("drag");
    el.style.transform = "";
    dropPiece(p, pr.left, pr.top);
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
}

// Pustenie lode s ľavým horným rohom na obrazovke [left, top].
function dropPiece(p, left, top) {
  const rect = $("myBoard").getBoundingClientRect();
  const cell = rect.width / SIZE;
  const b = bounds(p.cells);
  const cx = left + b.w * cell / 2, cy = top + b.h * cell / 2;
  const over = cx > rect.left - cell / 2 && cx < rect.right + cell / 2 && cy > rect.top - cell / 2 && cy < rect.bottom + cell / 2;
  if (over) {
    const x = Math.round((left - rect.left) / cell);
    const y = Math.round((top - rect.top) / cell);
    if (canPlace(fleet, p, x, y)) { p.x = x; p.y = y; renderFleet(); return true; }
    flashBad(p);
    if (p.x !== null) { renderFleet(); return false; } // ostane, kde bola
  }
  p.x = p.y = null; // mimo dosky alebo neplatné z tray → späť do tray
  renderFleet();
  return false;
}
function rotatePiece(p) {
  const cells = rotateCells(p.cells);
  if (p.x !== null && !canPlace(fleet, p, p.x, p.y, cells)) {
    // skús posunúť, aby sa zmestila do mriežky
    const b = bounds(cells);
    const x = Math.min(p.x, SIZE - b.w), y = Math.min(p.y, SIZE - b.h);
    if (canPlace(fleet, p, x, y, cells)) { p.cells = cells; p.x = x; p.y = y; renderFleet(); return true; }
    flashBad(p);
    return false;
  }
  p.cells = cells;
  renderFleet();
  return true;
}
function flashBad(p) {
  const el = pieceElOf(p);
  if (!el) return;
  el.classList.add("bad");
  setTimeout(() => el.classList.remove("bad"), 400);
}

// ---------- Priebeh hry ----------
function setStatus(txt, mine) {
  $("status").textContent = txt;
  $("status").classList.toggle("mine", !!mine);
}

function startGame(m, you) {
  mode = m;
  me = you;
  phase = "place";
  turn = null;
  myReady = oppReady = false;
  fleet = newFleet();
  myBoard = null;
  myShots = new Map();
  $("myShips").innerHTML = ""; $("myMarks").innerHTML = "";
  $("oppShips").innerHTML = ""; $("oppMarks").innerHTML = "";
  buildBoard("my"); buildBoard("opp");
  $("tray").innerHTML = "";
  $("lobby").classList.add("hidden");
  $("game").classList.remove("hidden");
  $("btnBack").classList.remove("hidden");
  $("oppWrap").classList.add("hidden");
  $("placePanel").classList.remove("hidden");
  $("win").classList.add("hidden");
  $("oppBoard").classList.remove("active");
  setStatus(t(L.placeStatus));
  renderFleet();
  if (mode === "bot") {
    const f = newFleet();
    randomFleet(f);
    bot = { board: makeBoard(f), shots: new Set(), pending: [] };
    oppReady = true;
  }
}

function ready() {
  if (phase !== "place" || !allPlaced(fleet) || myReady) return;
  myReady = true;
  myBoard = makeBoard(fleet);
  $("btnReady").disabled = true;
  $("btnRandom").disabled = true;
  for (const el of document.querySelectorAll("#myShips .piece")) el.classList.add("locked");
  sendMsg({ type: "ready" });
  setStatus(t(L.waitOpp));
  maybeBattle();
}
function maybeBattle() {
  if (phase !== "place" || !myReady || !oppReady) return;
  phase = "battle";
  turn = "p1";
  $("placePanel").classList.add("hidden");
  $("oppWrap").classList.remove("hidden");
  updateTurn();
}
function updateTurn() {
  if (phase !== "battle") return;
  const mine = turn === me;
  $("oppBoard").classList.toggle("active", mine);
  if (mine) setStatus(t(L.yourTurn), true);
  else {
    setStatus(t(L.oppTurn));
    if (mode === "bot" && turn !== null) scheduleBot();
  }
}

function fire(x, y) {
  if (phase !== "battle" || turn !== me || myShots.has(key(x, y))) return false;
  turn = null; // čakám na odpoveď – bez dvojkliku
  myShots.set(key(x, y), null);
  sendMsg({ type: "fire", x, y });
  return true;
}

// Správa od súpera (sieť alebo bot).
function onRemote(msg) {
  if (!msg || typeof msg !== "object") return;
  if (msg.type === "ready") { oppReady = true; maybeBattle(); return; }
  if (msg.type === "fire" && phase === "battle") {
    const x = Number(msg.x), y = Number(msg.y);
    const res = shoot(myBoard, x, y);
    if (!res) return;
    addMark($("myMarks"), x, y, res.hit);
    if (res.sunk) markMySunk(x, y);
    sendMsg({ type: "result", x, y, hit: res.hit, sunk: res.sunk, over: res.over });
    if (res.over) { finish(false); return; }
    if (res.hit) { setStatus(t(res.sunk ? L.oppSunk : L.oppHit)); turn = me === "p1" ? "p2" : "p1"; if (mode === "bot") scheduleBot(); }
    else { turn = me; setStatus(t(L.oppMiss) + " " + t(L.yourTurn), true); $("oppBoard").classList.add("active"); }
    return;
  }
  if (msg.type === "result" && phase === "battle") {
    const x = Number(msg.x), y = Number(msg.y);
    myShots.set(key(x, y), !!msg.hit);
    addMark($("oppMarks"), x, y, !!msg.hit);
    if (Array.isArray(msg.sunk) && msg.sunk.length) addSunk($("oppShips"), msg.sunk.map(c => [Number(c[0]), Number(c[1])]));
    if (msg.over) { finish(true); return; }
    if (msg.hit) { turn = me; setStatus(t(msg.sunk ? L.sunk : L.hit), true); }
    else { turn = me === "p1" ? "p2" : "p1"; setStatus(t(L.miss) + " " + t(L.oppTurn)); $("oppBoard").classList.remove("active"); if (mode === "bot") scheduleBot(); }
  }
}

function sendMsg(msg) {
  if (mode === "net") Net.send(msg);
  else if (mode === "bot") botReceive(msg);
}

// ---- bot ako druhá strana protokolu ----
function botReceive(msg) {
  if (msg.type === "fire") {
    const res = shoot(bot.board, msg.x, msg.y);
    if (res) setTimeout(() => onRemote({ type: "result", x: msg.x, y: msg.y, ...res }), BOT_REPLY);
  } else if (msg.type === "result") {
    botLearn(bot, msg);
  }
}
function scheduleBot() {
  if (botTimer) clearTimeout(botTimer);
  botTimer = setTimeout(botFire, BOT_DELAY);
}
function botFire() {
  botTimer = null;
  if (phase !== "battle" || mode !== "bot" || turn === me) return;
  const c = botPick(bot);
  if (!c) return;
  onRemote({ type: "fire", x: c[0], y: c[1] });
}

function finish(won) {
  phase = "over";
  turn = null;
  $("oppBoard").classList.remove("active");
  $("winIco").textContent = won ? "🏆" : "🌊";
  $("winTxt").textContent = t(won ? L.win : L.lose);
  $("win").classList.remove("hidden");
  setStatus(t(won ? L.win : L.lose), won);
}

function toLobby() {
  if (botTimer) clearTimeout(botTimer);
  Net.disconnect();
  mode = null; phase = "lobby"; bot = null;
  $("game").classList.add("hidden");
  $("btnBack").classList.add("hidden");
  $("lobby").classList.remove("hidden");
  $("netBox").classList.add("hidden");
  $("btnRandom").disabled = false;
}

// ---------- Sieť ----------
// Párovanie cez kód miestnosti (ako v Zvieracej aréne): jeden hru založí
// a dostane kód, druhý kód zadá. Net.host/join skúsi lokálny server (LAN),
// bez neho ide PeerJS cez internet – pre hru je to jedno.
function netHandlers() {
  return {
    onWaiting: msg => {
      $("netMsg").textContent = t(L.peerShare) + (msg.urls && msg.urls.length ? " " + t(L.netLanHint) : "");
      $("netUrls").textContent = (msg.urls || []).join("  ·  ");
      $("peerCode").textContent = msg.code;
      $("peerSetup").classList.add("hidden");
    },
    onStart: msg => startGame("net", msg.you),
    onMessage: onRemote,
    onPeerLeft: () => {
      if (phase === "lobby") return;
      if (phase !== "over") {
        phase = "over"; turn = null;
        $("oppBoard").classList.remove("active");
        $("winIco").textContent = "👋";
        $("winTxt").textContent = t(L.netLeft);
        $("win").classList.remove("hidden");
      }
    },
    onPeerError: kind => {
      Net.disconnect();
      if (kind === "peer-unavailable" || kind === "timeout") $("netMsg").textContent = t(kind === "timeout" ? L.peerTimeout : L.peerNotFound);
      else if (kind === "unavailable-id") $("netMsg").textContent = t(L.peerCodeTaken);
      else $("netMsg").textContent = `${t(L.peerError)} (${kind || "?"})`;
      $("peerCode").textContent = "";
      $("netUrls").textContent = "";
      $("peerSetup").classList.remove("hidden");
    },
  };
}
function startNet() {
  $("netBox").classList.remove("hidden");
  $("netUrls").textContent = "";
  $("peerCode").textContent = "";
  $("netMsg").textContent = t(L.peerIntro);
  $("peerSetup").classList.remove("hidden");
}
function peerHost() {
  const code = String(1000 + Math.floor(Math.random() * 9000));
  $("netMsg").textContent = t(L.netConnecting);
  $("peerCode").textContent = "…";
  $("peerSetup").classList.add("hidden");
  Net.host(code, netHandlers(), { game: "lodicky" });
}
function peerJoin() {
  const code = $("peerCodeInput").value.trim();
  if (!code) return;
  $("netMsg").textContent = t(L.netConnecting);
  $("peerSetup").classList.add("hidden");
  Net.join(code, netHandlers(), { game: "lodicky" });
}

// ---------- UI ----------
function initUI() {
  document.title = t(L.title).replace(/^\S+\s/, "");
  $("title").textContent = t(L.title);
  $("intro").textContent = t(L.intro);
  $("tBot").textContent = t(L.bot);
  $("tNet").textContent = t(L.net);
  $("tHost").textContent = t(L.host);
  $("tJoin").textContent = t(L.join);
  $("btnBack").textContent = t(L.back);
  $("tMine").textContent = t(L.mine);
  $("tOpp").textContent = t(L.opp);
  $("tRandom").textContent = t(L.random);
  $("tReady").textContent = t(L.ready);
  $("placeHint").textContent = t(L.placeHint);
  $("tray").dataset.empty = t(L.trayEmpty);
  $("winBtn").textContent = t(L.again);
  $("footTxt").textContent = t(L.foot);
  $("backLink").textContent = T("backToGames");

  $("btnBot").addEventListener("click", () => startGame("bot", "p1"));
  $("btnNet").addEventListener("click", startNet);
  $("btnHost").addEventListener("click", peerHost);
  $("btnJoin").addEventListener("click", peerJoin);
  $("peerCodeInput").addEventListener("keydown", e => { if (e.key === "Enter") peerJoin(); });
  $("btnBack").addEventListener("click", toLobby);
  $("winBtn").addEventListener("click", toLobby);
  $("btnRandom").addEventListener("click", () => {
    if (phase !== "place" || myReady) return;
    randomFleet(fleet);
    renderFleet();
  });
  $("btnReady").addEventListener("click", ready);
  $("oppGrid").addEventListener("click", e => {
    const c = e.target && e.target.closest && e.target.closest(".cell");
    if (!c) return;
    fire(Number(c.dataset.x), Number(c.dataset.y));
  });
}
initUI();
