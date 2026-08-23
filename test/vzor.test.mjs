import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "vzor";

function load(opts) {
  const ctx = loadGame(GAME, opts);
  ctx.setTimeout = () => 0;
  return ctx;
}

// Symbol z dlaždice (withLabel ju obalí do .labeled, inak je tam len emoji).
function symbolOf(tile) {
  const lab = tile.querySelector(".labeled");
  return (lab ? lab.children[0].textContent : tile.textContent).trim();
}
const tiles = ctx => ctx.document.querySelectorAll("#seq .tile");
const opts = ctx => ctx.document.querySelectorAll("#options .opt").map(o => ({ el: o, sym: symbolOf(o) }));
const tap = el => el.dispatchEvent({ type: "pointerdown", preventDefault() {} });

test("každý level: práve jeden otáznik, správna medzi 3 možnosťami, vzor sa opakuje", () => {
  for (let lv = 1; lv <= 4; lv++) {
    for (let i = 0; i < 40; i++) {
      const ctx = load({ random: seeded(lv * 100 + i) });
      ctx.level = lv; ctx.newRound();
      const ts = tiles(ctx);
      const qs = ts.filter(t_ => t_.classList.contains("q"));
      assert.equal(qs.length, 1, `L${lv} #${i}: počet otáznikov`);
      assert.equal(qs[0].textContent.trim(), "?");
      const qIndex = ts.indexOf(qs[0]);
      if (lv <= 2) assert.equal(qIndex, ts.length - 1, `L${lv} #${i}: otáznik má byť posledný`);
      const seq = ts.map((t_, k) => (k === qIndex ? null : symbolOf(t_)));
      seq.forEach((s, k) => { if (k !== qIndex) assert.ok(s, `L${lv} #${i}: prázdna dlaždica ${k}`); });

      // najmenšia perióda konzistentná so všetkými známymi dlaždicami
      let period = 0;
      for (let p = 1; p <= 7 && !period; p++) {
        if (seq.every((s, k) => k < p || s === null || seq[k - p] === null || seq[k - p] === s)) period = p;
      }
      assert.ok(period, `L${lv} #${i}: sekvencia ${seq.join("")} sa neopakuje`);
      assert.ok(ts.length >= 2 * period, `L${lv} #${i}: vzor sa neukáže aspoň 2×`);
      const predicted = seq[qIndex - period] ?? seq[qIndex + period];
      assert.equal(ctx.correct, predicted, `L${lv} #${i}: correct nezodpovedá vzoru ${seq.join("")}`);

      const os = opts(ctx);
      assert.equal(os.length, 3, `L${lv} #${i}: počet možností`);
      assert.equal(os.filter(o => o.sym === ctx.correct).length, 1, `L${lv} #${i}: správna musí byť práve raz`);
      assert.equal(new Set(os.map(o => o.sym)).size, 3, `L${lv} #${i}: duplicitné možnosti`);
    }
  }
});

test("správna odpoveď doplní #qTile a dá bod", () => {
  const ctx = load({ random: seeded(3) });
  ctx.level = 3; ctx.newRound();
  const right = opts(ctx).find(o => o.sym === ctx.correct);
  tap(right.el);
  assert.equal(ctx.answered, true);
  const q = ctx.document.getElementById("qTile");
  assert.ok(q.classList.contains("filled"));
  assert.equal(symbolOf(q), ctx.correct);
  assert.equal(ctx.document.getElementById("score").textContent, "1");
  assert.equal(ctx.document.getElementById("hint").textContent, ctx.T("correct"));
});

test("bod len za prvý pokus", () => {
  const ctx = load({ random: seeded(4) });
  ctx.level = 2; ctx.newRound();
  const wrong = opts(ctx).find(o => o.sym !== ctx.correct);
  tap(wrong.el);
  assert.equal(ctx.answered, false);
  assert.ok(wrong.el.classList.contains("wrong"));
  assert.match(ctx.document.getElementById("hint").textContent, /opakuje/);
  assert.equal(ctx.document.getElementById("qTile").textContent.trim(), "?");
  tap(opts(ctx).find(o => o.sym === ctx.correct).el);
  assert.equal(ctx.answered, true);
  assert.equal(ctx.document.getElementById("score").textContent, "0");
  assert.ok(ctx.document.getElementById("qTile").classList.contains("filled"));
});

test("lokalizácia: nadpis a otázka v CZ a EN", () => {
  const cs = load({ lang: "cs" });
  assert.match(cs.document.getElementById("question").textContent, /Co následuje/);
  const en = load({ lang: "en" });
  assert.match(en.document.getElementById("title").textContent, /Complete the pattern/);
  assert.match(en.document.getElementById("question").textContent, /What comes next/);
});
