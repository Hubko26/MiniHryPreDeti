import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGame, seeded } from "./harness.mjs";

const GAME = "farebny-jezko";

// Nájde program (smer + farba políčka, na ktorom stojí) cez všetky smaragdy.
function solve(ctx) {
  const { DIRS, WALL, grid, size, start, gems, key } = ctx;
  const bfs = (from, to) => {
    const prev = new Map([[key(from), null]]);
    const q = [from];
    while (q.length) {
      const c = q.shift();
      if (c.x === to.x && c.y === to.y) break;
      for (const [d, v] of Object.entries(DIRS)) {
        const n = { x: c.x + v.dx, y: c.y + v.dy };
        if (n.x < 0 || n.y < 0 || n.x >= size || n.y >= size) continue;
        if (grid[n.y][n.x] === WALL || prev.has(key(n))) continue;
        prev.set(key(n), [c, d]);
        q.push(n);
      }
    }
    if (!prev.has(key(to))) return null;
    const out = [];
    for (let c = to; prev.get(key(c)); ) { const [p, d] = prev.get(key(c)); out.unshift({ dir: d, color: grid[p.y][p.x] }); c = p; }
    return out;
  };
  let cur = start;
  const prog = [];
  for (const g of gems) { const seg = bfs(cur, g); if (!seg) return null; prog.push(...seg); cur = g; }
  return prog;
}

test("každý level: mapa má riešenie, správny počet smaragdov a skaly mimo cesty", () => {
  for (let lv = 1; lv <= 9; lv++) {
    let multiColor = 0;
    for (let i = 0; i < 40; i++) {
      const ctx = loadGame(GAME, { random: seeded(lv * 1000 + i) });
      ctx.level = lv; ctx.newGame();
      const cfg = ctx.LEVELS[lv];
      assert.equal(ctx.size, cfg.size);
      assert.equal(ctx.gems.length, cfg.gems, `L${lv}: počet smaragdov`);
      const prog = solve(ctx);
      assert.ok(prog, `L${lv} #${i}: bez riešenia`);
      assert.ok(prog.length >= cfg.len[0], `L${lv} #${i}: najkratšia cesta ${prog.length} < ${cfg.len[0]} – skaly neblokujú skratku`);
      const walls = ctx.grid.flat().filter(c => c === ctx.WALL).length;
      assert.ok(walls > 0, `L${lv}: žiadne skaly`);
      if (new Set(prog.map(c => c.color)).size >= 2) multiColor++;
    }
    // riešenie má väčšinou viac farieb (inak by farby nemali zmysel); BFS môže nájsť
    // aj inú cestu než zamýšľanú, preto štatisticky, nie pre každú mapu
    assert.ok(multiColor >= 30, `L${lv}: len ${multiColor}/40 máp má viacfarebné riešenie`);
  }
});

test("beh: správny program zozbiera všetky smaragdy a vyhrá", async () => {
  const ctx = loadGame(GAME, { random: seeded(7) });
  ctx.level = 7; ctx.newGame();
  ctx.program.push(...solve(ctx));
  await ctx.run();
  assert.equal(ctx.collected.size, ctx.gems.length);
  assert.ok(!ctx.winEl.classList.contains("hidden"), "výhra sa nezobrazila");
});

test("beh: zlá farba príkazu → ježko späť na štarte, program ostane", async () => {
  const ctx = loadGame(GAME, { random: seeded(3) });
  ctx.level = 3; ctx.newGame();
  const prog = solve(ctx);
  const wrong = ctx.palette.find(p => p.id !== prog[0].color).id;
  ctx.program.push({ dir: prog[0].dir, color: wrong });
  await ctx.run();
  assert.deepEqual({ x: ctx.player.x, y: ctx.player.y }, { x: ctx.start.x, y: ctx.start.y });
  assert.equal(ctx.program.length, 1);
  assert.match(ctx.msgEl.textContent, /stojí na/);
});

test("beh: krok do skaly → návrat na štart s hláškou o skale", async () => {
  for (let seed = 0; seed < 50; seed++) {
    const ctx = loadGame(GAME, { random: seeded(100 + seed) });
    ctx.level = 5; ctx.newGame();
    const s = ctx.start;
    const wallDir = Object.entries(ctx.DIRS).find(([, d]) => {
      const x = s.x + d.dx, y = s.y + d.dy;
      return x >= 0 && y >= 0 && x < ctx.size && y < ctx.size && ctx.grid[y][x] === ctx.WALL;
    });
    if (!wallDir) continue;
    ctx.program.push({ dir: wallDir[0], color: ctx.grid[s.y][s.x] });
    await ctx.run();
    assert.match(ctx.msgEl.textContent, /skal/);
    assert.deepEqual({ x: ctx.player.x, y: ctx.player.y }, { x: s.x, y: s.y });
    return;
  }
  assert.fail("nenašla sa mapa so skalou vedľa štartu");
});

test("beh: krok von z mapy → návrat na štart", async () => {
  const ctx = loadGame(GAME, { random: seeded(11) });
  ctx.level = 1; ctx.newGame();
  // nájdi smer von z mapy
  const s = ctx.start;
  const dir = s.x === 0 ? "left" : s.y === 0 ? "up" : s.x === ctx.size - 1 ? "right" : s.y === ctx.size - 1 ? "down" : null;
  if (!dir) return; // štart v strede – test preskočený
  ctx.program.push({ dir, color: ctx.grid[s.y][s.x] });
  await ctx.run();
  assert.deepEqual({ x: ctx.player.x, y: ctx.player.y }, { x: s.x, y: s.y });
});

test("lokalizácia: nadpis a hlášky v CZ a EN", () => {
  const cs = loadGame(GAME, { lang: "cs" });
  assert.match(cs.document.getElementById("title").textContent, /Ježek Robotanik/);
  const en = loadGame(GAME, { lang: "en" });
  assert.match(en.document.getElementById("title").textContent, /Robotanik the Hedgehog/);
  assert.match(en.msgEl.textContent, /Pick a colour/);
});
