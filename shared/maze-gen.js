// Spoločný generátor bludiska (Growing Tree + braiding).
// Tvar mriežky je štvorec; iný tvar = bunky s `inside = false`.
//
// MazeGen.generate({ size, branch, braid }) -> { size, grid, start, goal, cellAt }
//   size   – rozmer mriežky
//   branch – 0 = dlhé chodby (DFS), 1 = veľa križovatiek (Prim)
//   braid  – podiel slepých uličiek otvorených do slučky (0..1)

const MazeGen = (() => {
  const DIRS = {
    up: { dx: 0, dy: -1, opp: "down" },
    down: { dx: 0, dy: 1, opp: "up" },
    left: { dx: -1, dy: 0, opp: "right" },
    right: { dx: 1, dy: 0, opp: "left" },
  };

  function buildGrid(n) {
    const g = [];
    for (let y = 0; y < n; y++) {
      const row = [];
      for (let x = 0; x < n; x++) {
        row.push({
          x, y, inside: true, visited: false,
          walls: { up: true, down: true, left: true, right: true },
        });
      }
      g.push(row);
    }
    return g;
  }

  function makeCellAt(grid, n) {
    return (x, y) => {
      if (y < 0 || y >= n || x < 0 || x >= n) return null;
      const c = grid[y][x];
      return c.inside ? c : null;
    };
  }

  function farthestFrom(start, cellAt) {
    const dist = new Map([[start, 0]]);
    const q = [start];
    let far = start;
    while (q.length) {
      const c = q.shift();
      for (const [dir, d] of Object.entries(DIRS)) {
        if (c.walls[dir]) continue;
        const nb = cellAt(c.x + d.dx, c.y + d.dy);
        if (nb && !dist.has(nb)) {
          dist.set(nb, dist.get(c) + 1);
          if (dist.get(nb) > dist.get(far)) far = nb;
          q.push(nb);
        }
      }
    }
    return far;
  }

  function braidDeadEnds(grid, cellAt, ratio) {
    for (const row of grid) for (const c of row) {
      if (!c.inside) continue;
      const closed = Object.keys(DIRS).filter(d => c.walls[d]);
      if (closed.length !== 3 || Math.random() > ratio) continue;
      const candidates = closed.filter(d => cellAt(c.x + DIRS[d].dx, c.y + DIRS[d].dy));
      if (!candidates.length) continue;
      const dir = candidates[Math.floor(Math.random() * candidates.length)];
      const nb = cellAt(c.x + DIRS[dir].dx, c.y + DIRS[dir].dy);
      c.walls[dir] = false;
      nb.walls[DIRS[dir].opp] = false;
    }
  }

  function generate({ size, branch = 0.5, braid = 0, maxGoalDist = Infinity }) {
    const grid = buildGrid(size);
    const cellAt = makeCellAt(grid, size);
    const start = grid[0][0];
    start.visited = true;
    const active = [start];
    while (active.length) {
      const i = Math.random() < branch
        ? Math.floor(Math.random() * active.length)
        : active.length - 1;
      const cur = active[i];
      const options = [];
      for (const [dir, d] of Object.entries(DIRS)) {
        const nb = cellAt(cur.x + d.dx, cur.y + d.dy);
        if (nb && !nb.visited) options.push([dir, nb]);
      }
      if (!options.length) { active.splice(i, 1); continue; }
      const [dir, nb] = options[Math.floor(Math.random() * options.length)];
      cur.walls[dir] = false;
      nb.walls[DIRS[dir].opp] = false;
      nb.visited = true;
      active.push(nb);
    }
    let goal = farthestFrom(start, cellAt);
    if (braid > 0) braidDeadEnds(grid, cellAt, braid);
    return { size, grid, start, goal, cellAt };
  }

  // Najkratšia cesta zo start do goal ako zoznam smerov.
  function solve(maze, from, to) {
    const prev = new Map([[from, null]]);
    const q = [from];
    while (q.length) {
      const c = q.shift();
      if (c === to) break;
      for (const [dir, d] of Object.entries(DIRS)) {
        if (c.walls[dir]) continue;
        const nb = maze.cellAt(c.x + d.dx, c.y + d.dy);
        if (nb && !prev.has(nb)) { prev.set(nb, [c, dir]); q.push(nb); }
      }
    }
    const path = [];
    let c = to;
    while (prev.get(c)) { const [p, dir] = prev.get(c); path.unshift(dir); c = p; }
    return path;
  }

  return { DIRS, generate, solve };
})();
