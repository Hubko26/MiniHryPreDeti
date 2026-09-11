// Kostra hier pre dvoch (Multiplayer): lobby s výberom režimu (proti počítaču /
// po sieti cez kód miestnosti), sieťové handlery nad shared/net.js, doručovanie
// správ od bota rovnakým protokolom ako od súpera, prekryvná výhra.
//
// Použitie:
//   Duel.mount({
//     game: "quoridor",                // kľúč pre párovanie (rovnaká hra)
//     title, intro, rules, foot,       // texty { sk, cs, en } (rules, foot voliteľné)
//     bot: true,                       // ponúknuť „Proti počítaču" (človek je p1)
//     onStart(mode, me),               // nová hra: vynuluj stav a vykresli
//     onRemote(msg),                   // správa od súpera (sieť alebo bot)
//     onBot(msg),                      // bot dostal správu od človeka (len bot režim)
//     onLeave(),                       // voliteľné: súper odišiel počas hry
//   });
//   Duel.send(msg)          – správa súperovi (po sieti alebo botovi)
//   Duel.fromBot(msg)       – bot posiela človeku (doručí sa cez onRemote)
//   Duel.status(text, mine) – riadok stavu (mine = zelený „si na ťahu")
//   Duel.finish(won, text)  – koniec hry (won: true/false/null = remíza)
//   Duel.me, Duel.mode, Duel.phase ("lobby" | "play" | "over")
// HTML hry potrebuje: <section id="lobby"></section>, <section id="game">…
//   <div id="status"></div> … <div id="win" class="overlay hidden">…</div>.
const Duel = (() => {
  const L = {
    bot: { sk: "Proti počítaču", cs: "Proti počítači", en: "Against the computer" },
    net: { sk: "Hrať po sieti", cs: "Hrát po síti", en: "Play online" },
    host: { sk: "Založiť hru", cs: "Založit hru", en: "Create a game" },
    join: { sk: "Pripojiť sa", cs: "Připojit se", en: "Join" },
    back: { sk: "↩ Nová hra", cs: "↩ Nová hra", en: "↩ New game" },
    again: { sk: "Nová hra", cs: "Nová hra", en: "New game" },
    win: { sk: "Vyhral si! 🏆", cs: "Vyhrál jsi! 🏆", en: "You win! 🏆" },
    lose: { sk: "Tentoraz vyhral súper.", cs: "Tentokrát vyhrál soupeř.", en: "The opponent wins this time." },
    draw: { sk: "Remíza!", cs: "Remíza!", en: "It's a draw!" },
    foot: {
      sk: "Po sieti: jeden hru založí, druhý zadá kód. Bez internetu spusti node server.mjs.",
      cs: "Po síti: jeden hru založí, druhý zadá kód. Bez internetu spusť node server.mjs.",
      en: "Online: one player creates the game, the other enters the code. Offline LAN: run node server.mjs.",
    },
    netConnecting: { sk: "Pripájam sa…", cs: "Připojuji se…", en: "Connecting…" },
    netLanHint: { sk: "Kamarát otvorí túto adresu a kód zadá:", cs: "Kamarád otevře tuto adresu a kód zadá:", en: "Your friend opens this address and enters the code:" },
    peerIntro: { sk: "Jeden hru založí a dostane kód, druhý kód zadá.", cs: "Jeden hru založí a dostane kód, druhý kód zadá.", en: "One player creates the game and gets a code, the other enters it." },
    peerShare: { sk: "Povedz kamarátovi tento kód:", cs: "Řekni kamarádovi tento kód:", en: "Tell your friend this code:" },
    peerNotFound: { sk: "Hru s týmto kódom som nenašiel. Skontroluj kód.", cs: "Hru s tímto kódem jsem nenašel. Zkontroluj kód.", en: "No game found with that code. Check the code." },
    peerTimeout: { sk: "Spojenie sa nepodarilo. Nech kamarát založí hru znova a skúste to hneď.", cs: "Spojení se nepodařilo. Ať kamarád založí hru znovu a zkuste to hned.", en: "Could not connect. Have your friend create the game again and try right away." },
    peerCodeTaken: { sk: "Tento kód je obsadený, skús založiť hru znova.", cs: "Tento kód je obsazený, zkus založit hru znovu.", en: "That code is taken, try creating the game again." },
    peerError: { sk: "Chyba spojenia", cs: "Chyba spojení", en: "Connection error" },
    netLeft: { sk: "Kamarát odišiel z hry.", cs: "Kamarád odešel ze hry.", en: "Your friend left the game." },
  };

  const $ = id => document.getElementById(id);
  let cfg = null;
  let mode = null;    // "bot" | "net"
  let phase = "lobby";
  let me = "p1";
  const BOT_DELAY = 600;
  let botTimers = [];

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function mount(c) {
    cfg = c;
    document.title = t(c.title).replace(/^\S+\s/, "");
    if ($("title")) $("title").textContent = t(c.title);
    if ($("footTxt")) $("footTxt").textContent = t(c.foot || L.foot);
    if ($("backLink")) $("backLink").textContent = T("backToGames");

    // lobby
    const lobby = $("lobby");
    lobby.innerHTML = "";
    lobby.appendChild(el("div", "intro", t(c.intro)));
    if (c.rules) lobby.appendChild(el("div", "rules", t(c.rules)));
    const modes = el("div", "modes");
    if (c.bot) {
      const b = el("button", "primary big-btn", `🤖 ${t(L.bot)}`);
      b.id = "btnBot";
      b.addEventListener("click", () => start("bot", "p1"));
      modes.appendChild(b);
    }
    const n = el("button", "primary big-btn", `🌐 ${t(L.net)}`);
    n.id = "btnNet";
    n.addEventListener("click", showNet);
    modes.appendChild(n);
    lobby.appendChild(modes);
    const box = el("div", "netbox hidden");
    box.id = "netBox";
    box.innerHTML = `<div id="netMsg" class="netmsg"></div><div id="netUrls" class="neturls"></div>` +
      `<div id="peerCode" class="peercode"></div>` +
      `<div id="peerSetup" class="peersetup hidden"><button id="btnHost" class="primary">🏠 ${t(L.host)}</button>` +
      `<div class="joinrow"><input id="peerCodeInput" inputmode="numeric" maxlength="6" placeholder="1234">` +
      `<button id="btnJoin">🔗 ${t(L.join)}</button></div></div>`;
    lobby.appendChild(box);
    $("btnHost").addEventListener("click", peerHost);
    $("btnJoin").addEventListener("click", peerJoin);
    $("peerCodeInput").addEventListener("keydown", e => { if (e.key === "Enter") peerJoin(); });

    // tlačidlá hry
    const back = $("btnBack");
    if (back) { back.textContent = t(L.back); back.addEventListener("click", toLobby); }
    const wb = $("winBtn");
    if (wb) { wb.textContent = t(L.again); wb.addEventListener("click", toLobby); }
  }

  function start(m, you) {
    mode = m; me = you; phase = "play";
    clearBot();
    $("lobby").classList.add("hidden");
    $("game").classList.remove("hidden");
    if ($("btnBack")) $("btnBack").classList.remove("hidden");
    $("win").classList.add("hidden");
    cfg.onStart(mode, me);
  }

  function status(text, mine) {
    const s = $("status");
    if (!s) return;
    s.textContent = text;
    s.classList.toggle("mine", !!mine);
  }

  function finish(won, text) {
    phase = "over";
    clearBot();
    $("winIco").textContent = won === null ? "🤝" : won ? "🏆" : "😅";
    $("winTxt").textContent = text || t(won === null ? L.draw : won ? L.win : L.lose);
    $("win").classList.remove("hidden");
    status($("winTxt").textContent, !!won);
  }

  function toLobby() {
    clearBot();
    Net.disconnect();
    mode = null; phase = "lobby";
    $("game").classList.add("hidden");
    if ($("btnBack")) $("btnBack").classList.add("hidden");
    $("lobby").classList.remove("hidden");
    $("netBox").classList.add("hidden");
    $("win").classList.add("hidden");
  }

  // ---- správy ----
  function send(msg) {
    if (mode === "net") Net.send(msg);
    else if (mode === "bot" && cfg.onBot) cfg.onBot(msg);
  }
  // Bot odpovedá s malým oneskorením, aby ťah bolo vidieť.
  function fromBot(msg, delay = BOT_DELAY) {
    const tm = setTimeout(() => {
      botTimers = botTimers.filter(x => x !== tm);
      if (mode === "bot" && phase === "play") cfg.onRemote(msg);
    }, delay);
    botTimers.push(tm);
  }
  function clearBot() {
    for (const tm of botTimers) clearTimeout(tm);
    botTimers = [];
  }

  // ---- sieť ----
  function netHandlers() {
    return {
      onWaiting: msg => {
        $("netMsg").textContent = t(L.peerShare) + (msg.urls && msg.urls.length ? " " + t(L.netLanHint) : "");
        $("netUrls").textContent = (msg.urls || []).join("  ·  ");
        $("peerCode").textContent = msg.code;
        $("peerSetup").classList.add("hidden");
      },
      onStart: msg => start("net", msg.you),
      onMessage: msg => { if (phase === "play") cfg.onRemote(msg); },
      onPeerLeft: () => {
        if (phase !== "play") return;
        phase = "over";
        if (cfg.onLeave) cfg.onLeave();
        $("winIco").textContent = "👋";
        $("winTxt").textContent = t(L.netLeft);
        $("win").classList.remove("hidden");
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
  function showNet() {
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
    Net.host(code, netHandlers(), { game: cfg.game });
  }
  function peerJoin() {
    const code = $("peerCodeInput").value.trim();
    if (!code) return;
    $("netMsg").textContent = t(L.netConnecting);
    $("peerSetup").classList.add("hidden");
    Net.join(code, netHandlers(), { game: cfg.game });
  }

  return {
    mount, start, send, fromBot, status, finish, toLobby, L,
    get me() { return me; }, get mode() { return mode; }, get phase() { return phase; },
    other: p => (p === "p1" ? "p2" : "p1"),
  };
})();
