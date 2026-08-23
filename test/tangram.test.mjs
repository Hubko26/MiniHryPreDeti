import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "tangram";
const EPS = 1e-6;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Rovnaké množiny vrcholov (bez ohľadu na poradie).
function sameVerts(a, b) {
  if (a.length !== b.length) return false;
  return a.every(p => b.some(q => Math.abs(p[0] - q[0]) < EPS && Math.abs(p[1] - q[1]) < EPS));
}

// Nájde rot (násobok 45°) a flip, pri ktorých dielik `kind` sadne presne na polygón `pts`.
function fit(ctx, kind, pts) {
  const [x, y] = ctx.centroid(pts);
  for (const flip of [false, true]) for (let rot = 0; rot < 360; rot += 45) {
    const p = { kind, rot, flip, x, y };
    if (sameVerts(ctx.worldVerts(p), pts)) return p;
  }
  return null;
}

// Plocha polygónu (shoelace).
function area(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; s += x1 * y2 - x2 * y1; }
  return Math.abs(s) / 2;
}

// Uloží dieliky presne na zadané polygóny (kind, pts). Vráti počet umiestnených.
function place(ctx, targets) {
  const free = ctx.pieces.slice();
  for (const [kind, pts] of targets) {
    const p = free.find(q => q.kind === kind);
    assert.ok(p, `chýba voľný dielik ${kind}`);
    free.splice(free.indexOf(p), 1);
    const f = fit(ctx, kind, pts);
    assert.ok(f, `dielik ${kind} nesadne na ${JSON.stringify(pts)}`);
    Object.assign(p, f);
    ctx.updatePiece(p);
  }
  return targets.length;
}

test("každá predloha: 7 polygónov kongruentných s dielikmi (rotácie po 45° + flip), plocha 16, bez prekrytia", () => {
  const ctx = loadGame(GAME, { random: seeded(1) });
  for (const pz of ctx.PUZZLES) {
    const name = pz.name.sk;
    assert.equal(pz.targets.length, 7, `${name}: počet dielikov`);
    assert.deepEqual(pz.targets.map(t => t[0]).sort(), ctx.PIECE_KINDS.slice().sort(), `${name}: druhy dielikov`);
    let total = 0;
    for (const [kind, pts] of pz.targets) {
      assert.ok(fit(ctx, kind, pts), `${name}: polygón ${kind} ${JSON.stringify(pts)} nie je kongruentný s dielikom`);
      total += area(pts);
      for (const [x, y] of pts) assert.ok(x >= 0 && x <= 16 && y >= 0 && y <= 11, `${name}: vrchol mimo plátna`);
    }
    assert.ok(Math.abs(total - 16) < EPS, `${name}: plocha ${total} ≠ 16`);
    // prekrytie: vzorkovanie bodov – žiadny bod nesmie byť v dvoch polygónoch
    const polys = pz.targets.map(t => t[1]);
    let overlap = 0, inside = 0;
    for (let x = 0; x <= 16; x += 0.1) for (let y = 0; y <= 11; y += 0.1) {
      const pt = [x + 0.013, y + 0.017];
      const n = polys.filter(pl => ctx.pointInPoly(pt, pl)).length;
      if (n) inside++;
      if (n > 1) overlap++;
    }
    assert.equal(overlap, 0, `${name}: dieliky predlohy sa prekrývajú`);
    assert.ok(Math.abs(inside * 0.01 - 16) < 0.5, `${name}: vzorkovaná plocha ${inside * 0.01}`);
  }
});

test("newGame: L1/L2 kreslí predlohu (L1 farebne), L3 voľná hra; dieliky rozhádzané mimo predlohy", () => {
  const ctx = loadGame(GAME, { random: seeded(2) });
  assert.equal(ctx.level, 1);
  assert.ok(ctx.puzzle);
  const t1 = ctx.document.querySelectorAll("#targets polygon");
  assert.equal(t1.length, 7);
  assert.ok(t1.every(p => p.classList.contains("colored")));
  assert.equal(ctx.document.querySelectorAll("#pieces polygon").length, 7);
  assert.equal(ctx.statusEl.textContent, `Poskladaj: ${ctx.puzzle.name.sk}`);
  assert.ok(ctx.pieces.every(p => p.x >= 10 && p.rot % 45 === 0 && !p.flip));
  assert.equal(ctx.solved, false);
  ctx.checkSolved();
  assert.equal(ctx.solved, false, "rozhádzané dieliky nie sú riešenie");

  const prev = ctx.puzzle;
  ctx.level = 2; ctx.newGame();
  assert.notEqual(ctx.puzzle, prev, "predloha sa nemá opakovať");
  assert.ok(ctx.document.querySelectorAll("#targets polygon").every(p => !p.classList.contains("colored")));

  ctx.level = 3; ctx.newGame();
  assert.equal(ctx.puzzle, null);
  assert.equal(ctx.document.querySelectorAll("#targets polygon").length, 0);
  assert.match(ctx.statusEl.textContent, /Voľná hra/);
  ctx.checkSolved();
  assert.equal(ctx.solved, false);
});

test("checkSolved(): dieliky presne na predlohe → výhra; jeden dielik bokom → nie", async () => {
  for (let i = 0; i < 4; i++) {
    const ctx = loadGame(GAME, { random: seeded(10 + i) });
    ctx.level = 2; ctx.lastPuzzle = -1;
    ctx.puzzle = ctx.PUZZLES[i]; ctx.renderTargets(); ctx.scatter();
    place(ctx, ctx.puzzle.targets);
    // posuň jeden dielik o kus preč – nesmie byť vyriešené
    const p = ctx.pieces[0];
    p.x += 1.5; ctx.updatePiece(p);
    ctx.checkSolved();
    assert.equal(ctx.solved, false, `${ctx.puzzle.name.sk}: posunutý dielik nesmie byť riešenie`);
    p.x -= 1.5; ctx.updatePiece(p);
    ctx.checkSolved();
    assert.equal(ctx.solved, true, `${ctx.puzzle.name.sk}: presné uloženie má vyhrať`);
    assert.equal(ctx.statusEl.textContent, "Hotovo!");
    assert.equal(ctx.document.getElementById("winIco").textContent, ctx.puzzle.ico);
    assert.equal(ctx.document.getElementById("winTxt").textContent, `Je to ${ctx.puzzle.name.sk}!`);
  }
  const ctx = loadGame(GAME, { random: seeded(3) });
  place(ctx, ctx.puzzle.targets);
  ctx.checkSolved();
  await sleep(550);
  assert.ok(!ctx.winEl.classList.contains("hidden"));
  // po výhre sa už neotáča
  const rot = ctx.pieces[0].rot;
  ctx.rotate(ctx.pieces[0], 45);
  assert.equal(ctx.pieces[0].rot, rot);
});

test("checkSolved(): štvorec poskladaný zrkadlovo (iné rozloženie než predloha) je tiež výhra", () => {
  const ctx = loadGame(GAME, { random: seeded(4) });
  ctx.puzzle = ctx.PUZZLES[0]; ctx.renderTargets(); ctx.scatter();
  assert.equal(ctx.puzzle.name.sk, "štvorec");
  // zrkadlenie okolo stredu štvorca (x = 4) – pokrýva tú istú plochu
  const mirrored = ctx.puzzle.targets.map(([kind, pts]) => [kind, pts.map(([x, y]) => [8 - x, y])]);
  place(ctx, mirrored);
  const same = ctx.pieces.some(p => ctx.puzzle.targets.some(([k, pts]) => k === p.kind && sameVerts(ctx.worldVerts(p), pts)));
  assert.ok(ctx.pieces.some(p => !ctx.puzzle.targets.some(([k, pts]) => k === p.kind && sameVerts(ctx.worldVerts(p), pts))),
    "zrkadlové rozloženie má byť iné než predloha");
  void same;
  ctx.checkSolved();
  assert.equal(ctx.solved, true, "zrkadlovo poskladaný štvorec má byť uznaný");
});

test("trySnap(): dielik posunutý o 0.3 sa prichytí k vrcholu a dokončí riešenie", () => {
  const ctx = loadGame(GAME, { random: seeded(5) });
  ctx.puzzle = ctx.PUZZLES[2]; ctx.renderTargets(); ctx.scatter();
  place(ctx, ctx.puzzle.targets);
  const p = ctx.pieces[3];
  const [x0, y0] = [p.x, p.y];
  p.x += 0.3; p.y -= 0.3; ctx.updatePiece(p);
  assert.equal(ctx.solved, false);
  ctx.trySnap(p);
  assert.ok(Math.abs(p.x - x0) < EPS && Math.abs(p.y - y0) < EPS, `neprichytil sa: ${p.x},${p.y} vs ${x0},${y0}`);
  assert.equal(ctx.solved, true);
  // bez kotvy v dosahu (viac než SNAP_DIST) sa nič nedeje
  const ctx2 = loadGame(GAME, { random: seeded(6) });
  const q = ctx2.pieces[0];
  q.x = 14; q.y = 1; ctx2.updatePiece(q);
  const far = ctx2.anchorPoints(q).every(a => ctx2.worldVerts(q).every(v => Math.hypot(v[0] - a[0], v[1] - a[1]) >= ctx2.SNAP_DIST));
  if (far) { ctx2.trySnap(q); assert.deepEqual([q.x, q.y], [14, 1]); }
});

test("rotate/flip: otočenie po 45°, prevrátenie iba pre rovnobežník; tlačidlá menia vybraný dielik", () => {
  const ctx = loadGame(GAME, { random: seeded(7) });
  const p = ctx.pieces.find(q => q.kind === "SQ");
  ctx.selected = p;
  const r = p.rot;
  ctx.document.getElementById("rotR").click();
  assert.equal(p.rot, (r + 45) % 360);
  ctx.document.getElementById("rotL").click();
  assert.equal(p.rot, r);
  ctx.flip(p);
  assert.equal(p.flip, false, "štvorec sa neprevracia");
  const par = ctx.pieces.find(q => q.kind === "PAR");
  ctx.document.getElementById("flip").click();
  assert.equal(par.flip, true, "tlačidlo prevráti rovnobežník aj keď nie je vybraný");
  // prevrátený rovnobezník je zrkadlový obraz (nie rotácia) pôvodného
  const a = ctx.worldVerts({ kind: "PAR", rot: 0, flip: false, x: 0, y: 0 });
  const b = ctx.worldVerts({ kind: "PAR", rot: 0, flip: true, x: 0, y: 0 });
  assert.ok(sameVerts(a.map(([x, y]) => [-x, y]), b));
  assert.ok(![0, 45, 90, 135, 180, 225, 270, 315].some(rot => sameVerts(ctx.worldVerts({ kind: "PAR", rot, flip: false, x: 0, y: 0 }), b)));
});

test("lokalizácia: EN člen a/an, CZ hlášky", () => {
  const en = loadGame(GAME, { lang: "en", random: seeded(1) });
  assert.equal(en.itIsText({ en: "apple" }), "It's an apple!");
  assert.match(en.statusEl.textContent, /^Build: /);
  assert.equal(en.document.getElementById("flip").textContent, "↔ Flip");
  const cs = loadGame(GAME, { lang: "cs", random: seeded(1) });
  assert.match(cs.statusEl.textContent, /^Poskládej: /);
});
