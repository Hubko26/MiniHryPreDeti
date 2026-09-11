// Sieťová vrstva pre hry pre dvoch (prevzaté zo Zvieracej arény, zjednodušené).
// Párovanie vždy cez KÓD MIESTNOSTI: jeden hráč hru založí (dostane kód),
// druhý kód zadá. Dva transporty, rovnaký protokol (posielanie správ):
//   1. WebSocket na lokálny server.mjs – LAN bez internetu, server páruje
//      podľa kódu.
//   2. PeerJS (WebRTC) – P2P, funguje aj z GitHub Pages (signaling cez
//      verejný PeerJS cloud, potom priamo prehliadač–prehliadač).
// Najprv sa skúsi lokálny server; keď nebeží, automaticky sa použije PeerJS.
//
// Použitie:
//   Net.host(code, handlers, { game: "lodicky" }) – založ miestnosť s kódom
//   Net.join(code, handlers, { game })            – pripoj sa na kód
//   Net.send({ type: "...", ... })                – správa súperovi
//   Net.disconnect()
// handlers: onWaiting({ code, urls? }), onStart({ you: "p1"|"p2" }),
//   onMessage(msg), onPeerLeft(), onPeerError(kind)
//   kind: "peer-unavailable" (kód nikto nezaložil), "unavailable-id" (kód
//   je obsadený), "timeout", iné chyby PeerJS
const Net = (() => {
  let ws = null;
  let peer = null;   // PeerJS inštancia
  let conn = null;   // PeerJS dátové spojenie
  let handlers = {};
  let transport = null; // "ws" | "peer"
  let inGame = false;
  let game = "";
  let roomCode = null;

  const PEER_PREFIX = "hry-pre-deti-";

  // Bez TURN relayu WebRTC neprejde cez prísny NAT/firewall (školská či
  // firemná sieť, časť mobilných operátorov). Relay beží na Metered.ca
  // (rovnaká appka ako Zvieracia aréna, free tier; hra prenáša pár bajtov
  // za ťah, relay sa použije len keď priame spojenie nejde). API kľúč je
  // zámerne verejný – je kvótovaný a vie len vydávať TURN kredencie.
  const TURN_API = "https://animal-arena.metered.live/api/v1/turn/credentials" +
    "?apiKey=fede242b9a79960d75e2e27b67ce2befe018";
  const TURN_USER = "4d442c97aca135373578360c";
  const TURN_PASS = "YzSRNpA738dMf0zA";
  const STATIC_ICE = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "turn:global.relay.metered.ca:80", username: TURN_USER, credential: TURN_PASS },
    { urls: "turn:global.relay.metered.ca:80?transport=tcp", username: TURN_USER, credential: TURN_PASS },
    { urls: "turn:global.relay.metered.ca:443", username: TURN_USER, credential: TURN_PASS },
    { urls: "turns:global.relay.metered.ca:443?transport=tcp", username: TURN_USER, credential: TURN_PASS },
  ];
  let peerOptsCache = null;
  async function peerOpts() {
    if (peerOptsCache) return peerOptsCache;
    try {
      const signal = AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined;
      const ice = await (await fetch(TURN_API, { signal })).json();
      if (Array.isArray(ice) && ice.length) {
        peerOptsCache = { config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, ...ice] } };
        return peerOptsCache;
      }
    } catch (e) {
      console.warn("[net] TURN API nejde, používam statické kredencie:", e && e.message);
    }
    peerOptsCache = { config: { iceServers: STATIC_ICE } };
    return peerOptsCache;
  }

  function dispatch(msg) {
    if (typeof msg === "string") {
      try { msg = JSON.parse(msg); } catch { return; }
    }
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "waiting") { if (handlers.onWaiting) handlers.onWaiting(msg); return; }
    if (msg.type === "start") { inGame = true; if (handlers.onStart) handlers.onStart(msg); return; }
    if (msg.type === "peerLeft") { peerGone(); return; }
    if (msg.type === "error") { if (handlers.onPeerError) handlers.onPeerError(msg.kind); return; }
    if (msg.type === "ping") return;
    if (handlers.onMessage) handlers.onMessage(msg);
  }

  function peerGone() {
    stopPing();
    const was = inGame;
    inGame = false;
    if (handlers.onPeerLeft) handlers.onPeerLeft({ inGame: was });
  }

  // ---------- WebSocket (lokálny server) ----------
  // Skúsi lokálny server; keď nebeží (napr. GitHub Pages), zavolá fallback
  // (PeerJS s tým istým kódom).
  function viaWs(code, isHost, h, opts, fallback) {
    handlers = h;
    transport = "ws";
    game = (opts && opts.game) || "";
    roomCode = code;
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    let opened = false;
    let sock = null;
    try {
      sock = ws = new WebSocket(`${proto}//${location.host}/ws`);
    } catch {
      transport = null;
      fallback();
      return;
    }
    sock.addEventListener("open", () => {
      opened = true;
      sock.send(JSON.stringify({ type: "hello", game, code, host: isHost }));
    });
    sock.addEventListener("message", e => { if (ws === sock) dispatch(e.data); });
    sock.addEventListener("close", () => {
      if (ws !== sock) return;
      ws = null;
      if (!opened) { transport = null; fallback(); }
      else peerGone();
    });
  }

  // Bez servera aj bez PeerJS (nenačítaná knižnica) sa hrať nedá.
  function peerOr(h, fn) {
    if (peerAvailable()) fn(); else if (h.onPeerError) h.onPeerError("no-peer");
  }
  function host(code, h, opts) {
    viaWs(code, true, h, opts, () => peerOr(h, () => hostPeer(code, h, opts)));
  }
  function join(code, h, opts) {
    viaWs(code, false, h, opts, () => peerOr(h, () => joinPeer(code, h, opts)));
  }

  // ---------- PeerJS (kód miestnosti) ----------
  function peerAvailable() {
    return typeof Peer !== "undefined";
  }

  function wireConn(c) {
    conn = c;
    c.on("data", dispatch);
    c.on("close", () => { if (c === conn) peerGone(); });
    c.on("error", () => { if (c === conn) peerGone(); });
    c.on("open", () => startPing(c));
  }

  // Keepalive: NAT/firewall zahodí nečinný UDP mapping (30–60 s), spojenie by
  // „ticho" umrelo. Ping každých 5 s ho drží živý; druhá strana ho ignoruje.
  let pingTimer = null;
  function startPing(c) {
    stopPing();
    pingTimer = setInterval(() => {
      if (c !== conn || !c.open) { stopPing(); return; }
      try { c.send({ type: "ping" }); } catch {}
    }, 5000);
  }
  function stopPing() {
    if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
  }

  // PeerJS cloud pustí naše ID, keď signaling socket spadne (uspatá záložka,
  // výpadok siete). Vždy sa skúsime pripojiť späť.
  function keepAlive(pr) {
    pr.on("disconnected", () => {
      if (pr.destroyed) return;
      try { pr.reconnect(); } catch {}
    });
  }

  // Založí hru: čaká na kamaráta na kóde miestnosti. Hostiteľ je p1.
  function hostPeer(code, h, opts) {
    handlers = h;
    transport = "peer";
    game = (opts && opts.game) || "";
    roomCode = code;
    destroyPeer();
    peerOpts().then(po => {
      if (transport !== "peer" || peer) return; // hráč medzitým zrušil
      peer = new Peer(PEER_PREFIX + game + "-" + code, po);
      keepAlive(peer);
      peer.on("open", () => { if (handlers.onWaiting) handlers.onWaiting({ code }); });
      peer.on("connection", c => {
        if (inGame) { c.on("open", () => { try { c.close(); } catch {} }); return; }
        wireConn(c);
        c.on("open", () => {
          c.send({ type: "start", you: "p2" });
          dispatch({ type: "start", you: "p1" });
        });
      });
      peer.on("error", err => { if (handlers.onPeerError) handlers.onPeerError(err && err.type); });
    });
  }

  // Pripojí sa na hru s daným kódom.
  function joinPeer(code, h, opts) {
    handlers = h;
    transport = "peer";
    game = (opts && opts.game) || "";
    roomCode = code;
    destroyPeer();
    // Timeout na celý handshake: keď firewall blokuje WebRTC, nepríde žiadna
    // chyba a UI by ticho viselo na „Pripájam sa…".
    let timer = setTimeout(() => {
      timer = null;
      if (!(conn && conn.open) && handlers.onPeerError) handlers.onPeerError("timeout");
    }, 20000);
    const done = () => { if (timer) { clearTimeout(timer); timer = null; } };
    peerOpts().then(po => {
      if (transport !== "peer" || peer) return;
      peer = new Peer(po);
      keepAlive(peer);
      peer.on("open", () => {
        const c = peer.connect(PEER_PREFIX + game + "-" + code, { reliable: true });
        wireConn(c);
        c.on("open", done);
      });
      peer.on("error", err => {
        done();
        if (handlers.onPeerError) handlers.onPeerError(err && err.type);
      });
    });
  }

  function send(msg) {
    if (transport === "ws" && ws && ws.readyState === 1) { try { ws.send(JSON.stringify(msg)); } catch {} }
    if (transport === "peer" && conn && conn.open) { try { conn.send(msg); } catch {} }
  }

  function destroyPeer() {
    stopPing();
    if (conn) { try { conn.close(); } catch {} conn = null; }
    if (peer) { try { peer.destroy(); } catch {} peer = null; }
  }

  function disconnect() {
    handlers = {};
    inGame = false;
    if (ws) { try { ws.close(); } catch {} ws = null; }
    destroyPeer();
    transport = null;
  }

  function info() { return { transport, inGame, code: roomCode }; }

  return {
    host, join, hostPeer, joinPeer, send, disconnect, peerAvailable, info,
    // len pre testy: vstup správ bez transportu
    _test: { dispatch, setHandlers: h => { handlers = h; }, reset: () => { inGame = false; transport = null; } },
  };
})();

if (typeof module !== "undefined") module.exports = Net;
