// Generátor obrázkov pre hru „Nájdi 5 rozdielov" (priečinok 5rozdielov/).
// Vytvorí dvojice SVG obrázkov (NN-a.svg = predloha, NN-b.svg = kópia s 5 rozdielmi)
// a dátový súbor obrazky.js so súradnicami rozdielov.
//
//   node tools/gen-rozdiely.mjs
//
// Výstup je deterministický (seedovaný), takže opakované spustenie dá rovnaké súbory.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT = path.join(ROOT, "5rozdielov");
export const W = 400, H = 300;
export const PER_LEVEL = 12;

// ---------- Náhoda ----------
function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.range = (lo, hi) => lo + f() * (hi - lo);
  return f;
}

// ---------- Farby ----------
const C = {
  red: "#e63946", orange: "#f4a261", yellow: "#ffd33d", green: "#43aa3b", blue: "#2f7cff",
  purple: "#9b5de5", pink: "#f15bb5", brown: "#8b5a2b", white: "#ffffff", teal: "#2ec4b6",
  dark: "#333333", grey: "#b8c4d6", lightgreen: "#7cc242", darkgreen: "#2e8b57",
};

// ---------- SVG pomocníci (lokálne súradnice, objekt sa zmestí do -50..50) ----------
const n = v => +v.toFixed(1);
const circle = (cx, cy, r, fill, extra = "") => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}"${extra}/>`;
const ellipse = (cx, cy, rx, ry, fill, extra = "") => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${extra}/>`;
const rect = (x, y, w, h, fill, extra = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${extra}/>`;
const poly = (pts, fill, extra = "") => `<polygon points="${pts.map(p => p.map(n).join(",")).join(" ")}" fill="${fill}"${extra}/>`;
const pathEl = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (x1, y1, x2, y2, extra = "") => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"${extra}/>`;
const NOSTROKE = ` stroke="none"`;

// ---------- Druhy objektov ----------
// size: rozsah veľkosti v px; props: meniteľné vlastnosti
//   t: "color" (pal), "bool", "int" (vals); lv: od ktorej obtiažnosti sa smie meniť;
//   dep: vlastnosť je viditeľná len ak je `dep` pravdivé
// flip: objekt nie je súmerný, otočenie je viditeľný rozdiel
const KINDS = {
  tree: {
    size: [80, 100],
    props: {
      color: { t: "color", pal: [C.green, C.darkgreen, C.lightgreen, C.orange], lv: 1 },
      apples: { t: "bool", lv: 2 },
      appleColor: { t: "color", pal: [C.red, C.yellow, C.orange], lv: 3, dep: "apples" },
    },
    draw: o => rect(-8, 5, 16, 45, C.brown) + circle(0, -12, 38, o.color) +
      (o.apples ? [[-16, -22], [14, -28], [18, -2], [-6, 2], [-22, 2]].map(([x, y]) => circle(x, y, 6, o.appleColor)).join("") : ""),
  },
  house: {
    size: [85, 105],
    props: {
      wall: { t: "color", pal: ["#ffd6a5", "#fdffb6", "#caffbf", "#ffadad", "#a0c4ff"], lv: 1 },
      roof: { t: "color", pal: [C.red, C.brown, C.blue, C.purple], lv: 1 },
      door: { t: "color", pal: [C.brown, C.blue, C.red, C.green], lv: 2 },
      windows: { t: "int", vals: [1, 2], lv: 2 },
      chimney: { t: "bool", lv: 3 },
    },
    draw: o => (o.chimney ? rect(20, -46, 12, 24, o.roof) : "") +
      rect(-40, -10, 80, 60, o.wall) +
      poly([[-50, -8], [0, -50], [50, -8]], o.roof) +
      rect(-10, 15, 20, 35, o.door) + circle(5, 33, 2, C.yellow, NOSTROKE) +
      rect(17, 2, 16, 16, "#bde0fe") +
      (o.windows === 2 ? rect(-33, 2, 16, 16, "#bde0fe") : ""),
  },
  sun: {
    size: [55, 75],
    props: {
      color: { t: "color", pal: [C.yellow, C.orange], lv: 1 },
      rays: { t: "bool", lv: 2 },
      smile: { t: "bool", lv: 2 },
    },
    draw: o => (o.rays ? Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return line(Math.cos(a) * 32, Math.sin(a) * 32, Math.cos(a) * 47, Math.sin(a) * 47, ` stroke="${C.orange}" stroke-width="5" stroke-linecap="round"`);
    }).join("") : "") +
      circle(0, 0, 27, o.color) +
      (o.smile ? circle(-9, -6, 3, C.dark, NOSTROKE) + circle(9, -6, 3, C.dark, NOSTROKE) + pathEl("M-10 6 Q0 16 10 6", "none") : ""),
  },
  cloud: {
    size: [65, 90],
    props: { color: { t: "color", pal: [C.white, C.grey], lv: 1 } },
    draw: o => `<g stroke="#9aa8bd">` + circle(-22, 6, 17, o.color) + circle(22, 6, 17, o.color) + circle(0, -6, 24, o.color) +
      rect(-22, 4, 44, 19, o.color, NOSTROKE) + `</g>`,
  },
  flower: {
    size: [40, 55],
    props: {
      petal: { t: "color", pal: [C.red, C.yellow, C.pink, C.purple, C.blue, C.orange, C.white], lv: 1 },
      center: { t: "color", pal: [C.yellow, C.brown, C.orange], lv: 2 },
      petals: { t: "int", vals: [5, 6, 8], lv: 3 },
      leaf: { t: "bool", lv: 3 },
    },
    draw: o => line(0, -5, 0, 50, ` stroke="${C.green}" stroke-width="5"`) +
      (o.leaf ? ellipse(12, 28, 12, 6, C.green, ` transform="rotate(-30 12 28)"`) : "") +
      Array.from({ length: o.petals }, (_, i) => {
        const a = i * 2 * Math.PI / o.petals - Math.PI / 2;
        return circle(Math.cos(a) * 18, -14 + Math.sin(a) * 18, 12, o.petal);
      }).join("") + circle(0, -14, 11, o.center),
  },
  balloon: {
    size: [40, 55],
    props: { color: { t: "color", pal: [C.red, C.blue, C.yellow, C.green, C.purple, C.pink, C.orange], lv: 1 } },
    draw: o => pathEl("M0 22 q-8 8 0 14 q8 6 0 14", "none") +
      ellipse(0, -12, 26, 33, o.color) + poly([[-5, 24], [5, 24], [0, 18]], o.color) +
      ellipse(-10, -24, 5, 9, "#ffffff", ` stroke="none" opacity=".6"`),
  },
  car: {
    size: [65, 85], flip: true,
    props: {
      color: { t: "color", pal: [C.red, C.blue, C.yellow, C.green, C.orange, C.purple], lv: 1 },
      lights: { t: "bool", lv: 3 },
    },
    draw: o => poly([[-28, -4], [-16, -28], [18, -28], [30, -4]], o.color) +
      poly([[-20, -6], [-12, -22], [14, -22], [22, -6]], "#bde0fe") +
      rect(-46, -6, 92, 26, o.color, ` rx="8"`) +
      (o.lights ? circle(41, 3, 5, C.yellow) : "") +
      circle(-25, 22, 12, C.dark) + circle(-25, 22, 5, "#cccccc") +
      circle(25, 22, 12, C.dark) + circle(25, 22, 5, "#cccccc"),
  },
  fish: {
    size: [45, 60], flip: true,
    props: {
      color: { t: "color", pal: [C.orange, C.yellow, C.red, C.purple, C.pink, C.teal], lv: 1 },
      stripes: { t: "bool", lv: 2 },
    },
    draw: o => poly([[28, 0], [50, -20], [50, 20]], o.color) +
      ellipse(0, 0, 36, 22, o.color) +
      (o.stripes ? pathEl("M-2 -21 Q6 0 -2 21 M12 -18 Q19 0 12 18", "none", ` stroke-width="4" stroke="#ffffff"`) : "") +
      circle(-20, -5, 6, "#ffffff") + circle(-22, -5, 3, C.dark, NOSTROKE),
  },
  bird: {
    size: [38, 50], flip: true,
    props: {
      color: { t: "color", pal: [C.red, C.blue, C.yellow, C.purple, C.orange], lv: 1 },
      crest: { t: "bool", lv: 3 },
    },
    draw: o => poly([[-20, 0], [-44, -10], [-40, 10]], o.color) +
      ellipse(-4, 4, 26, 19, o.color) +
      (o.crest ? poly([[16, -28], [22, -42], [28, -27]], o.color) : "") +
      circle(20, -14, 14, o.color) +
      poly([[32, -16], [46, -11], [32, -7]], C.orange) +
      circle(24, -17, 3, C.dark, NOSTROKE) +
      pathEl("M-16 0 Q-4 18 10 2", "none"),
  },
  butterfly: {
    size: [38, 50],
    props: {
      color: { t: "color", pal: [C.pink, C.yellow, C.blue, C.purple, C.orange], lv: 1 },
      dots: { t: "bool", lv: 2 },
    },
    draw: o => ellipse(-20, -14, 20, 18, o.color) + ellipse(20, -14, 20, 18, o.color) +
      ellipse(-15, 16, 14, 13, o.color) + ellipse(15, 16, 14, 13, o.color) +
      (o.dots ? circle(-20, -14, 6, "#ffffff") + circle(20, -14, 6, "#ffffff") : "") +
      ellipse(0, 0, 5, 26, C.dark) +
      pathEl("M-2 -24 Q-8 -40 -16 -42 M2 -24 Q8 -40 16 -42", "none"),
  },
  star: {
    size: [30, 42],
    props: { color: { t: "color", pal: [C.yellow, C.orange, C.pink, C.white], lv: 1 } },
    draw: o => poly(Array.from({ length: 10 }, (_, i) => {
      const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 19 : 46;
      return [Math.cos(a) * r, Math.sin(a) * r + 4];
    }), o.color),
  },
  mushroom: {
    size: [40, 55],
    props: {
      color: { t: "color", pal: [C.red, C.brown, C.orange], lv: 1 },
      dots: { t: "bool", lv: 2 },
    },
    draw: o => rect(-12, -2, 24, 48, "#f5e6c8", ` rx="8"`) +
      pathEl("M-44 2 Q-40 -42 0 -42 Q40 -42 44 2 Z", o.color) +
      (o.dots ? circle(-20, -16, 6, "#ffffff") + circle(4, -28, 6, "#ffffff") + circle(22, -12, 6, "#ffffff") : ""),
  },
  boat: {
    size: [70, 90], flip: true,
    props: {
      sail: { t: "color", pal: [C.white, C.red, C.yellow, C.blue], lv: 1 },
      hull: { t: "color", pal: [C.brown, C.red, C.blue], lv: 2 },
      flag: { t: "bool", lv: 3 },
    },
    draw: o => line(0, 12, 0, -46, ` stroke-width="4"`) +
      (o.flag ? poly([[0, -46], [-16, -40], [0, -34]], C.red) : "") +
      poly([[4, -42], [4, 6], [40, 6]], o.sail) +
      poly([[-46, 10], [46, 10], [32, 34], [-32, 34]], o.hull),
  },
  snowman: {
    size: [70, 90],
    props: {
      hat: { t: "color", pal: [C.dark, C.red, C.blue, C.green], lv: 1 },
      scarf: { t: "bool", lv: 2 },
      buttons: { t: "int", vals: [2, 3], lv: 3 },
    },
    draw: o => circle(0, 28, 22, "#ffffff") + circle(0, -4, 17, "#ffffff") + circle(0, -30, 13, "#ffffff") +
      (o.scarf ? rect(-14, -20, 28, 7, C.red, ` rx="3"`) + rect(4, -16, 7, 16, C.red, ` rx="3"`) : "") +
      rect(-15, -44, 30, 4, o.hat) + rect(-10, -60, 20, 17, o.hat) +
      circle(-5, -33, 2, C.dark, NOSTROKE) + circle(5, -33, 2, C.dark, NOSTROKE) +
      poly([[0, -30], [14, -27], [0, -25]], C.orange) +
      Array.from({ length: o.buttons }, (_, i) => circle(0, -8 + i * 10, 2.6, C.dark, NOSTROKE)).join(""),
  },
  rocket: {
    size: [65, 85],
    props: {
      color: { t: "color", pal: [C.red, C.blue, C.white, C.orange], lv: 1 },
      fins: { t: "color", pal: [C.red, C.blue, C.yellow, C.green], lv: 2 },
      flame: { t: "bool", lv: 2 },
      windows: { t: "int", vals: [1, 2], lv: 3 },
    },
    draw: o => (o.flame ? poly([[-10, 30], [10, 30], [0, 50]], C.orange) : "") +
      poly([[-14, 10], [-30, 32], [-14, 28]], o.fins) + poly([[14, 10], [30, 32], [14, 28]], o.fins) +
      pathEl("M-14 30 L-14 -14 Q0 -50 14 -14 L14 30 Z", o.color) +
      circle(0, -12, 7, "#bde0fe") + (o.windows === 2 ? circle(0, 8, 6, "#bde0fe") : ""),
  },
  planet: {
    size: [50, 70],
    props: {
      color: { t: "color", pal: [C.orange, C.purple, C.teal, C.pink, C.blue], lv: 1 },
      ring: { t: "bool", lv: 2 },
    },
    draw: o => circle(0, 0, 28, o.color) +
      (o.ring ? ellipse(0, 0, 46, 11, "none", ` stroke="${C.yellow}" stroke-width="5" transform="rotate(-20)"`) : "") +
      circle(-10, -8, 5, "#ffffff", ` stroke="none" opacity=".35"`),
  },
  moon: {
    size: [45, 60],
    props: { face: { t: "bool", lv: 3 } },
    draw: o => pathEl("M20 -40 A40 40 0 1 0 20 40 A46 46 0 0 1 20 -40 Z", "#ffe680") +
      (o.face ? circle(-10, -8, 4, C.dark, NOSTROKE) + pathEl("M-12 8 Q-8 14 -2 12", "none") : ""),
  },
  ball: {
    size: [30, 40],
    props: {
      color: { t: "color", pal: [C.red, C.blue, C.yellow, C.green, C.purple], lv: 1 },
      band: { t: "color", pal: [C.white, C.yellow, C.blue], lv: 2 },
    },
    draw: o => circle(0, 0, 40, o.color) + pathEl("M-40 0 Q0 -14 40 0 Q0 14 -40 0 Z", o.band),
  },
  kite: {
    size: [40, 55],
    props: {
      color: { t: "color", pal: [C.red, C.blue, C.yellow, C.green, C.purple], lv: 1 },
      bows: { t: "int", vals: [2, 3], lv: 3 },
    },
    draw: o => pathEl("M0 22 Q-10 34 0 44 Q8 52 -4 60", "none") +
      poly([[0, -46], [24, -12], [0, 22], [-24, -12]], o.color) +
      line(0, -46, 0, 22) + line(-24, -12, 24, -12) +
      Array.from({ length: o.bows }, (_, i) => poly([[-6, 30 + i * 9], [6, 36 + i * 9], [6, 30 + i * 9], [-6, 36 + i * 9]], C.red)).join(""),
  },
  bush: {
    size: [50, 65],
    props: {
      color: { t: "color", pal: [C.green, C.darkgreen, C.lightgreen], lv: 1 },
      berries: { t: "bool", lv: 2 },
    },
    draw: o => circle(-20, 10, 20, o.color) + circle(20, 10, 20, o.color) + circle(0, -6, 26, o.color) +
      rect(-20, 10, 40, 20, o.color, NOSTROKE) + line(-40, 30, 40, 30) +
      (o.berries ? circle(-14, -4, 5, C.red) + circle(10, -14, 5, C.red) + circle(18, 12, 5, C.red) : ""),
  },
};

// ---------- Témy ----------
// zones: kde a čo sa smie objaviť; share = podiel všetkých objektov v zóne
const THEMES = {
  louka: {
    bg: () => rect(0, 0, W, H, "#bfe6ff", NOSTROKE) +
      ellipse(90, 200, 160, 40, "#9fd97a", NOSTROKE) + ellipse(320, 205, 150, 35, "#9fd97a", NOSTROKE) +
      rect(0, 195, W, 105, "#8fd16a", NOSTROKE),
    zones: [
      { box: [20, 15, 380, 115], kinds: ["sun", "cloud", "bird", "balloon", "kite", "butterfly"], share: 0.38 },
      { box: [20, 180, 380, 270], kinds: ["tree", "house", "flower", "mushroom", "car", "bush", "ball", "flower"], share: 0.62 },
    ],
  },
  more: {
    bg: () => rect(0, 0, W, H, "#cdeeff", NOSTROKE) + rect(0, 135, W, 165, "#4fa3e0", NOSTROKE) +
      pathEl("M0 135 Q25 128 50 135 T100 135 T150 135 T200 135 T250 135 T300 135 T350 135 T400 135", "none", ` stroke="#ffffff" stroke-width="3"`) +
      pathEl("M0 285 Q100 268 200 282 T400 280 L400 300 L0 300 Z", "#f6d79b", NOSTROKE),
    zones: [
      { box: [20, 15, 380, 80], kinds: ["sun", "cloud", "bird", "balloon"], share: 0.3 },
      { box: [40, 108, 360, 112], kinds: ["boat"], share: 0.15 },
      { box: [25, 170, 375, 262], kinds: ["fish", "fish", "star"], share: 0.55 },
    ],
  },
  vesmir: {
    bg: r => rect(0, 0, W, H, "#1b1f4b", NOSTROKE) +
      Array.from({ length: 40 }, () => circle(r.range(0, W), r.range(0, H), r.range(0.8, 1.8), "#ffffff", NOSTROKE)).join(""),
    zones: [
      { box: [25, 25, 375, 275], kinds: ["rocket", "planet", "planet", "star", "star", "moon"], share: 1 },
    ],
  },
  zima: {
    bg: () => rect(0, 0, W, H, "#dff1ff", NOSTROKE) +
      pathEl("M0 190 Q100 170 200 188 T400 182 L400 300 L0 300 Z", "#ffffff", ` stroke="#c9dceb" stroke-width="2"`),
    zones: [
      { box: [20, 15, 380, 110], kinds: ["sun", "cloud", "bird", "cloud"], share: 0.33 },
      { box: [20, 185, 380, 268], kinds: ["snowman", "snowman", "tree", "house", "bush"], share: 0.67 },
    ],
  },
  zahrada: {
    bg: () => rect(0, 0, W, H, "#cdeeff", NOSTROKE) + rect(0, 120, W, 180, "#a6dd7a", NOSTROKE) +
      Array.from({ length: 11 }, (_, i) => rect(i * 38 + 4, 98, 12, 34, "#e9c99a", ` stroke="#b58b55" stroke-width="2"`)).join("") +
      rect(0, 106, W, 7, "#e9c99a", ` stroke="#b58b55" stroke-width="2"`),
    zones: [
      { box: [20, 15, 380, 70], kinds: ["sun", "butterfly", "bird", "balloon"], share: 0.3 },
      { box: [20, 160, 380, 272], kinds: ["flower", "flower", "mushroom", "bush", "ball", "butterfly"], share: 0.7 },
    ],
  },
};
const THEME_ORDER = ["louka", "more", "vesmir", "zima", "zahrada"];

// ---------- Obtiažnosti ----------
const LEVEL_CFG = {
  1: { objects: 8 },
  2: { objects: 11 },
  3: { objects: 14 },
};

// ---------- Objekty ----------
function makeObject(r, kind, x, y) {
  const K = KINDS[kind];
  const o = { kind, x, y, s: r.range(K.size[0], K.size[1]), flip: !!K.flip && r() < 0.5 };
  for (const [name, p] of Object.entries(K.props)) {
    if (p.t === "color") o[name] = r.pick(p.pal);
    else if (p.t === "bool") o[name] = r() < 0.5;
    else o[name] = r.pick(p.vals);
  }
  return o;
}

const radius = o => o.s * 0.5;

function fits(o, others, gap = 6) {
  const R = radius(o);
  if (o.x - R < 4 || o.x + R > W - 4 || o.y - R < 4 || o.y + R > H - 4) return false;
  return others.every(q => q === o || Math.hypot(q.x - o.x, q.y - o.y) >= R + radius(q) + gap);
}

function place(r, zone, others) {
  for (let t = 0; t < 300; t++) {
    const kind = r.pick(zone.kinds);
    const [x0, y0, x1, y1] = zone.box;
    const o = makeObject(r, kind, r.range(x0, x1), r.range(y0, y1));
    if (fits(o, others)) return o;
  }
  return null;
}

function drawObject(o) {
  const k = o.s / 100;
  const sx = o.flip ? -k : k;
  return `<g transform="translate(${n(o.x)} ${n(o.y)}) scale(${n(sx * 1000) / 1000} ${n(k * 1000) / 1000})" ` +
    `stroke="#333" stroke-width="${n(2.4 / k)}" stroke-linejoin="round" stroke-linecap="round">` +
    KINDS[o.kind].draw(o) + `</g>`;
}

function drawScene(bg, objects) {
  const sorted = objects.slice().sort((a, b) => (a.y + a.s / 2) - (b.y + b.s / 2));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">` + bg +
    sorted.map(drawObject).join("") + `</svg>\n`;
}

// ---------- Rozdiely ----------
// Možné zmeny objektu pri danej obtiažnosti: [{type, apply(o) -> nový objekt alebo null}]
function mutations(o, level) {
  const K = KINDS[o.kind];
  const out = [];
  for (const [name, p] of Object.entries(K.props)) {
    if (p.lv > level) continue;
    if (p.dep && !o[p.dep]) continue;
    if (p.t === "color") {
      out.push({ type: "color", w: 3, apply: r => ({ ...o, [name]: r.pick(p.pal.filter(c => c !== o[name])) }) });
    } else if (p.t === "bool") {
      out.push({ type: "toggle", w: 2, apply: () => ({ ...o, [name]: !o[name] }) });
    } else {
      out.push({ type: "count", w: 2, apply: r => ({ ...o, [name]: r.pick(p.vals.filter(v => v !== o[name])) }) });
    }
  }
  out.push({ type: "remove", w: 1.3, apply: () => null });
  if (K.flip && level >= 2) out.push({ type: "flip", w: 1.5, apply: () => ({ ...o, flip: !o.flip }) });
  if (level >= 3) out.push({ type: "shrink", w: 0.8, apply: () => ({ ...o, s: o.s * 0.62 }) });
  return out;
}

function weighted(r, list) {
  let sum = list.reduce((a, m) => a + m.w, 0), x = r() * sum;
  for (const m of list) { if ((x -= m.w) <= 0) return m; }
  return list[list.length - 1];
}

const hitR = s => Math.max(24, s * 0.6);

export function makeScene(seed, level, themeName) {
  const r = rng(seed);
  const theme = THEMES[themeName];
  const bg = theme.bg(r);
  const total = LEVEL_CFG[level].objects;
  const objects = [];
  for (const zone of theme.zones) {
    const cnt = Math.max(1, Math.round(total * zone.share));
    for (let i = 0; i < cnt; i++) {
      const o = place(r, zone, objects);
      if (o) { o.zone = zone; objects.push(o); }
    }
  }

  const b = objects.slice();
  const diffs = [];
  const clear = (x, y, rr) => diffs.every(d => Math.hypot(d.x - x, d.y - y) >= Math.max(d.r, rr) + 4);
  let removes = 0, added = false;
  const order = objects.slice().sort(() => r() - 0.5);
  for (let guard = 0; diffs.length < 5 && guard < 200; guard++) {
    // najviac jeden pridaný objekt, aby rozdiely neboli len „niečo chýba"
    if (!added && r() < 0.25) {
      const zone = r.pick(theme.zones);
      const o = place(r, zone, b);
      if (o && clear(o.x, o.y, hitR(o.s))) {
        b.push(o);
        diffs.push({ x: n(o.x), y: n(o.y), r: n(hitR(o.s)), type: "add", kind: o.kind });
        added = true;
      }
      continue;
    }
    const o = order[guard % order.length];
    const idx = b.indexOf(o);
    if (idx < 0 || !clear(o.x, o.y, hitR(o.s))) continue;
    let opts = mutations(o, level);
    if (removes >= 2) opts = opts.filter(m => m.type !== "remove");
    const m = weighted(r, opts);
    const next = m.apply(r);
    if (next && drawObject(next) === drawObject(o)) continue;
    if (next) b[idx] = next; else { b.splice(idx, 1); removes++; }
    diffs.push({ x: n(o.x), y: n(o.y), r: n(hitR(o.s)), type: m.type, kind: o.kind });
  }
  if (diffs.length !== 5) throw new Error(`scéna ${seed}: len ${diffs.length} rozdielov`);
  return { a: drawScene(bg, objects), b: drawScene(bg, b), diffs, theme: themeName, level };
}

export function generateAll() {
  const scenes = [];
  let id = 0;
  for (let level = 1; level <= 3; level++) {
    for (let i = 0; i < PER_LEVEL; i++) {
      id++;
      const theme = THEME_ORDER[(i + level) % THEME_ORDER.length];
      const sc = makeScene(1000 * level + i * 7 + 3, level, theme);
      sc.id = String(id).padStart(2, "0");
      scenes.push(sc);
    }
  }
  const data = "// Vygenerované: node tools/gen-rozdiely.mjs – needitovať ručne.\n" +
    "// Každý obrázok: NN-a.svg (predloha) a NN-b.svg (kópia s 5 rozdielmi).\n" +
    "// diffs: stred a polomer miesta rozdielu v súradniciach viewBoxu 400×300.\n" +
    "const OBRAZKY = [\n" +
    scenes.map(s => "  " + JSON.stringify({
      id: s.id, level: s.level, theme: s.theme,
      diffs: s.diffs.map(({ x, y, r }) => ({ x, y, r })),
    })).join(",\n") + ",\n];\n";
  return { scenes, data };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { scenes, data } = generateAll();
  fs.mkdirSync(path.join(OUT, "obrazky"), { recursive: true });
  for (const s of scenes) {
    fs.writeFileSync(path.join(OUT, "obrazky", `${s.id}-a.svg`), s.a);
    fs.writeFileSync(path.join(OUT, "obrazky", `${s.id}-b.svg`), s.b);
  }
  fs.writeFileSync(path.join(OUT, "obrazky.js"), data);
  console.log(`${scenes.length} dvojíc obrázkov → 5rozdielov/obrazky/`);
  for (const s of scenes) console.log(s.id, `L${s.level}`, s.theme.padEnd(8), s.diffs.map(d => `${d.type}:${d.kind}`).join("  "));
}
