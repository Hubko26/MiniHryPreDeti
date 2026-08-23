// Spoločné SVG kresby: Sonic (vlastná štylizovaná kresba, nie oficiálny asset),
// smaragd a kreslenie stien bludiska.
const Sprites = (() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(name, attrs = {}) {
    const e = document.createElementNS(SVG_NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  }

  function sonic(r) {
    const g = el("g");
    const blue = "#1b4fd8", skin = "#f6c9a0";
    for (const a of [195, 215, 235]) {
      const rad = a * Math.PI / 180;
      const cx = Math.cos(rad) * r * 0.85, cy = Math.sin(rad) * r * 0.85;
      g.appendChild(el("ellipse", {
        cx, cy, rx: r * 0.6, ry: r * 0.22, fill: blue,
        transform: `rotate(${a} ${cx} ${cy})`,
      }));
    }
    g.appendChild(el("circle", { cx: 0, cy: 0, r, fill: blue }));
    g.appendChild(el("ellipse", { cx: r * 0.3, cy: r * 0.3, rx: r * 0.55, ry: r * 0.45, fill: skin }));
    g.appendChild(el("ellipse", { cx: r * 0.15, cy: -r * 0.15, rx: r * 0.27, ry: r * 0.38, fill: "#fff" }));
    g.appendChild(el("ellipse", { cx: r * 0.5, cy: -r * 0.15, rx: r * 0.25, ry: r * 0.38, fill: "#fff" }));
    g.appendChild(el("circle", { cx: r * 0.25, cy: -r * 0.1, r: r * 0.13, fill: "#1a7a3a" }));
    g.appendChild(el("circle", { cx: r * 0.58, cy: -r * 0.1, r: r * 0.13, fill: "#1a7a3a" }));
    g.appendChild(el("circle", { cx: r * 0.28, cy: -r * 0.14, r: r * 0.05, fill: "#fff" }));
    g.appendChild(el("circle", { cx: r * 0.61, cy: -r * 0.14, r: r * 0.05, fill: "#fff" }));
    g.appendChild(el("circle", { cx: r * 0.88, cy: r * 0.12, r: r * 0.12, fill: "#111" }));
    g.appendChild(el("path", {
      d: `M ${r * 0.3} ${r * 0.5} Q ${r * 0.55} ${r * 0.75} ${r * 0.8} ${r * 0.5}`,
      stroke: "#111", "stroke-width": 2, fill: "none",
    }));
    return g;
  }

  function emerald(cx, cy, r) {
    const g = el("g", { transform: `translate(${cx},${cy})` });
    const inner = el("g");
    const pts = [[0, -r], [r * 0.9, -r * 0.3], [r * 0.6, r], [-r * 0.6, r], [-r * 0.9, -r * 0.3]]
      .map(p => p.join(",")).join(" ");
    inner.appendChild(el("polygon", { points: pts, fill: "#1fbf5a", stroke: "#0b6b30", "stroke-width": 2 }));
    const core = [[0, -r * 0.55], [r * 0.45, -r * 0.15], [r * 0.3, r * 0.5], [-r * 0.3, r * 0.5], [-r * 0.45, -r * 0.15]]
      .map(p => p.join(",")).join(" ");
    inner.appendChild(el("polygon", { points: core, fill: "#7cf5a6", opacity: 0.8 }));
    inner.appendChild(el("circle", { cx: -r * 0.3, cy: -r * 0.35, r: r * 0.12, fill: "#fff" }));
    inner.appendChild(el("animateTransform", {
      attributeName: "transform", type: "scale", values: "1;1.15;1",
      dur: "1.2s", repeatCount: "indefinite",
    }));
    g.appendChild(inner);
    return g;
  }

  // Steny bludiska ako <g> s čiarami. pad/cell v jednotkách viewBoxu.
  function mazeWalls(maze, pad, cell) {
    const walls = el("g", {
      stroke: "#2b3a67",
      "stroke-width": Math.max(3, cell * 0.14),
      "stroke-linecap": "round",
    });
    for (const row of maze.grid) for (const c of row) {
      if (!c.inside) continue;
      const x0 = pad + c.x * cell, y0 = pad + c.y * cell, x1 = x0 + cell, y1 = y0 + cell;
      if (c.walls.up) walls.appendChild(el("line", { x1: x0, y1: y0, x2: x1, y2: y0 }));
      if (c.walls.left) walls.appendChild(el("line", { x1: x0, y1: y0, x2: x0, y2: y1 }));
      if (c.walls.down) walls.appendChild(el("line", { x1: x0, y1: y1, x2: x1, y2: y1 }));
      if (c.walls.right) walls.appendChild(el("line", { x1: x1, y1: y0, x2: x1, y2: y1 }));
    }
    return walls;
  }

  return { el, sonic, emerald, mazeWalls };
})();
