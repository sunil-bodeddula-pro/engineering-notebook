/* InterviewKata — tiny, dependency-free visualizer engine.
 * Works from file:// (no server, no modules, no fetch).
 *
 * Usage in a page:
 *   const frames = [];                       // build frames by running the algorithm in JS
 *   frames.push({ view: Viz.array([1,2,3], {hl:{0:'active'}, ptrs:{0:'L'}}), note: 'text', vars: {sum: 3} });
 *   Viz.stepper('#my-viz', { title: 'Demo', sub: 'what you are watching', frames });
 */
(function () {
  "use strict";
  // Lets the CSS know JavaScript is running (set while <head> is parsed, so there's no flash on load).
  document.documentElement.classList.add("js");
  // A theme the reader picked with the top-bar button wins over the device setting (applied in <head>: no flash).
  try { const t = localStorage.getItem("ik-theme"); if (t === "dark" || t === "light") document.documentElement.dataset.theme = t; } catch (e) {}

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /** One row of boxes. opts: {hl:{i:cls}, ptrs:{i:'label'}, label, small, showIdx(default true), dimOutside:[lo,hi]} */
  function array(values, opts = {}) {
    const hl = opts.hl || {}, ptrs = opts.ptrs || {};
    const showIdx = opts.showIdx !== false;
    let html = `<div class="row">`;
    if (opts.label) html += `<div class="row-label">${esc(opts.label)}</div>`;
    values.forEach((v, i) => {
      let cls = hl[i] || "";
      if (opts.dimOutside && (i < opts.dimOutside[0] || i > opts.dimOutside[1])) cls += " dim";
      if (v === null || v === undefined || v === "") cls += " empty";
      html += `<div class="cell-wrap"><div class="ptr">${ptrs[i] ? esc(ptrs[i]) : "&nbsp;"}</div>` +
        `<div class="cell ${opts.small ? "sm" : ""} ${cls}">${v === null || v === undefined ? "·" : esc(v)}</div>` +
        (showIdx ? `<div class="idx">${i}</div>` : "") + `</div>`;
    });
    return html + `</div>`;
  }

  /** 2-D grid. opts: {hl:{"r,c":cls}, small, label} */
  function grid(matrix, opts = {}) {
    const hl = opts.hl || {};
    const cols = matrix[0] ? matrix[0].length : 0;
    let html = opts.label ? `<div class="row-label" style="width:auto">${esc(opts.label)}</div>` : "";
    html += `<div class="grid-viz" style="grid-template-columns:repeat(${cols}, auto)">`;
    matrix.forEach((row, r) => row.forEach((v, c) => {
      html += `<div class="cell ${opts.small ? "sm" : ""} ${hl[r + "," + c] || ""}">${v === null ? "·" : esc(v)}</div>`;
    }));
    return html + `</div>`;
  }

  /** Vertical stack (bottom = first pushed). opts: {hl:{i:cls}, label} */
  function stack(items, opts = {}) {
    const hl = opts.hl || {};
    let html = `<div style="display:flex;flex-direction:column;align-items:center;gap:4px">`;
    html += `<div class="stack-viz">`;
    items.forEach((v, i) => { html += `<div class="cell sm ${hl[i] || ""}">${esc(v)}</div>`; });
    html += `</div><div class="idx">${esc(opts.label || "stack")}</div></div>`;
    return html;
  }

  /** Pill list, e.g. a queue, heap, result set. */
  function chips(items, label, cls = "") {
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px">` +
      (label ? `<div class="row-label" style="width:auto;margin:0">${esc(label)}</div>` : "") +
      `<div class="chips">${items.length ? items.map((x) => `<span class="chip ${cls}">${esc(x)}</span>`).join("") : `<span class="chip" style="opacity:.5">empty</span>`}</div></div>`;
  }

  /** Linked list: values with arrows. opts: {hl:{i:cls}, ptrs:{i:label}, arrows: array of 'next'|'prev'|'none' per node} */
  function list(values, opts = {}) {
    const hl = opts.hl || {}, ptrs = opts.ptrs || {}, arrows = opts.arrows || [];
    let html = `<div class="row" style="align-items:center">`;
    if (opts.label) html += `<div class="row-label">${esc(opts.label)}</div>`;
    values.forEach((v, i) => {
      html += `<div class="cell-wrap"><div class="ptr">${ptrs[i] ? esc(ptrs[i]) : "&nbsp;"}</div><div class="cell ${hl[i] || ""}">${esc(v)}</div><div class="idx">&nbsp;</div></div>`;
      if (i < values.length - 1) {
        const a = arrows[i] || "next";
        const sym = a === "prev" ? "←" : a === "none" ? "&nbsp;&nbsp;" : "→";
        html += `<div style="font:700 1.2rem var(--mono);color:${a === "prev" ? "var(--warm)" : "var(--ink-3)"};padding:0 2px">${sym}</div>`;
      }
    });
    return html + `</div>`;
  }

  /** Binary tree from level-order array (null = missing). opts: {hl:{index:cls}, edgeHl:{childIndex:cls}, labels:{index:text}} */
  function tree(levelOrder, opts = {}) {
    const hl = opts.hl || {}, labels = opts.labels || {}, edgeHl = opts.edgeHl || {};
    const n = levelOrder.length;
    const depth = Math.max(1, Math.ceil(Math.log2(n + 1)));
    const W = Math.max(320, Math.pow(2, depth - 1) * 56), levelH = 64, R = 18;
    const H = depth * levelH + 10;
    const pos = (i) => {
      const d = Math.floor(Math.log2(i + 1));
      const first = Math.pow(2, d) - 1, count = Math.pow(2, d);
      return { x: ((i - first) + 0.5) * (W / count), y: d * levelH + 28 };
    };
    let edges = "", nodes = "";
    for (let i = 0; i < n; i++) {
      if (levelOrder[i] === null || levelOrder[i] === undefined) continue;
      const p = pos(i);
      if (i > 0) {
        const q = pos(Math.floor((i - 1) / 2));
        edges += `<line class="${edgeHl[i] || ""}" x1="${q.x}" y1="${q.y}" x2="${p.x}" y2="${p.y}"/>`;
      }
      nodes += `<g><circle class="${hl[i] || ""}" cx="${p.x}" cy="${p.y}" r="${R}"/><text x="${p.x}" y="${p.y + 4.5}" text-anchor="middle">${esc(levelOrder[i])}</text>` +
        (labels[i] ? `<text x="${p.x}" y="${p.y + R + 14}" text-anchor="middle" style="font-size:10px;fill:var(--blue)">${esc(labels[i])}</text>` : "") + `</g>`;
    }
    return `<svg class="tree" viewBox="0 0 ${W} ${H + 12}" width="${Math.min(W, 640)}" role="img" aria-label="binary tree">${edges}${nodes}</svg>`;
  }

  /** Generic graph: nodes [{id,x,y,label}], edges [[a,b]] ; opts {hl:{id:cls}, edgeHl:{"a-b":cls}, directed} */
  function graph(nodes, edges, opts = {}) {
    const hl = opts.hl || {}, edgeHl = opts.edgeHl || {};
    const W = opts.width || 420, H = opts.height || 240, R = 18;
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    let defs = opts.directed ? `<defs><marker id="arr" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>` : "";
    let e = "";
    edges.forEach(([a, b]) => {
      const p = byId[a], q = byId[b];
      const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1;
      const x2 = q.x - (dx / L) * (R + 2), y2 = q.y - (dy / L) * (R + 2);
      const cls = edgeHl[a + "-" + b] || edgeHl[b + "-" + a] || "";
      e += `<line class="${cls}" x1="${p.x}" y1="${p.y}" x2="${x2}" y2="${y2}" ${opts.directed ? 'marker-end="url(#arr)" style="color:var(--ink-3)"' : ""}/>`;
    });
    let ns = nodes.map((n) => `<g><circle class="${hl[n.id] || ""}" cx="${n.x}" cy="${n.y}" r="${R}"/><text x="${n.x}" y="${n.y + 4.5}" text-anchor="middle">${esc(n.label ?? n.id)}</text></g>`).join("");
    return `<svg class="tree" viewBox="0 0 ${W} ${H}" width="${Math.min(W, 560)}" role="img" aria-label="graph">${defs}${e}${ns}</svg>`;
  }

  /** Flow diagram: boxes and arrows.
   *  nodes [{id, x, y, w, h, label, sub}] (x, y = centre), edges [[from, to, label, {bend, level, levelFrom}]]
   *  opts {hl: {id: cls}, edgeHl: {"from>to": cls, or "from>to#n" for just the arrow numbered n}, width, height, title}
   *  cls: active | found | warm | bad | dim. An "active" edge is drawn as a moving dashed line. */
  let flowSeq = 0;
  function flow(nodes, edges, opts = {}) {
    const hl = opts.hl || {}, edgeHl = opts.edgeHl || {};
    const W = opts.width || 560, H = opts.height || 260, uid = "f" + (++flowSeq);
    const by = Object.fromEntries(nodes.map((n) => [n.id, { w: 128, h: n.sub ? 52 : 40, ...n }]));
    // Where the line from a box's centre towards (tx, ty) leaves the box.
    const exit = (n, tx, ty) => {
      const dx = tx - n.x, dy = ty - n.y;
      if (!dx && !dy) return [n.x, n.y];
      const s = Math.min(Math.abs((n.w / 2 + 3) / (dx || 1e-9)), Math.abs((n.h / 2 + 3) / (dy || 1e-9)));
      return [n.x + dx * s, n.y + dy * s];
    };
    let e = "", badges = "";
    edges.forEach(([a, b, label, o = {}]) => {
      // o.level: enter the target at the source's height (straight across into a tall box)
      // o.levelFrom: leave the source at the target's height (straight out of a tall box)
      const p = o.levelFrom ? { ...by[a], y: by[b].y } : by[a], q = o.level ? { ...by[b], y: by[a].y } : by[b], cls = (o.n != null && edgeHl[a + ">" + b + "#" + o.n]) || edgeHl[a + ">" + b] || "";
      const bend = o.bend || 0;
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, L = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const cx = mx - ((q.y - p.y) / L) * bend, cy = my + ((q.x - p.x) / L) * bend;
      const [x1, y1] = exit(p, cx, cy), [x2, y2] = exit(q, cx, cy);
      const mk = cls === "active" ? "a" : cls === "bad" ? "b" : "n";
      const d = `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
      e += `<path class="fe ${cls}" data-e="${esc(a + ">" + b)}" d="${d}" marker-end="url(#${uid}-${mk})"/>`;
      // A "packet" travels along every active edge, so the eye follows the request (hidden for reduced motion).
      if (cls === "active") e += `<circle class="pk" r="4.5"><animateMotion dur="${Math.min(2.2, Math.max(0.8, L / 140)).toFixed(2)}s" repeatCount="indefinite" path="${d}"/></circle>`;
      const lx = 0.25 * x1 + 0.5 * cx + 0.25 * x2, ly = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
      // o.n: a step number in a circle on the arrow, matching a numbered line in the text (Viz.figure lists them)
      const num = o.n != null ? String(o.n) : "", bw = num ? 9 + 3.5 * num.length : 0;
      if (num) badges += `<g class="fb ${cls}" data-e="${esc(a + ">" + b)}"><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${bw}"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle">${esc(num)}</text></g>`;
      if (label && num) {
        // next to its badge, drawn above the boxes: beside it on an up-down arrow, over it on a sideways one
        const side = Math.abs(x2 - x1) < Math.abs(y2 - y1);
        // on a curved arrow, the label goes on the outside of the curve, away from its partner arrow
        const left = side && cx < mx - 1, below = !side && cy > my + 1;
        const tx = side ? lx + (left ? -1 : 1) * (bw + 4) : lx, ty = side ? ly + 4 : below ? ly + bw + 13 : ly - bw - 5;
        badges += `<text class="fl ${cls}" data-e="${esc(a + ">" + b)}" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${side ? (left ? "end" : "start") : "middle"}">${esc(label)}</text>`;
      } else if (label) {
        e += `<text class="fl ${cls}" data-e="${esc(a + ">" + b)}" x="${lx.toFixed(1)}" y="${(ly - 5).toFixed(1)}" text-anchor="middle">${esc(label)}</text>`;
      }
    });
    const ns = nodes.map((n0) => {
      const n = by[n0.id], cls = hl[n.id] || "", k = KINDS[n.kind] ? n.kind : "";
      const x = n.x - n.w / 2, y = n.y - n.h / 2;
      return `<g class="fn ${cls}" data-n="${esc(n.id)}"${k ? ` data-kind="${k}"` : ""}><rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" ${k ? KINDS[k].rect(n.w, n.h) : 'rx="10"'}/>` +
        (k && KINDS[k].deco ? `<path class="fd" d="${KINDS[k].deco(x, y, n.w, n.h)}"/>` : "") +
        `<text x="${n.x}" y="${n.y + (n.sub ? -3 : 5) + (k === "db" ? ry(n.h) * 0.8 : 0)}" text-anchor="middle" class="fn-l">${esc(n.label ?? n.id)}</text>` +
        (n.sub ? `<text x="${n.x}" y="${n.y + 14 + (k === "db" ? ry(n.h) * 0.8 : 0)}" text-anchor="middle" class="fn-s">${esc(n.sub)}</text>` : "") + `</g>`;
    }).join("");
    const marker = (k) => `<marker id="${uid}-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fm-${k}" d="M0,0 L10,5 L0,10 z"/></marker>`;
    // Wrapped so that on narrow screens only the diagram scrolls sideways, not the text around it.
    return `<div class="flow-wrap"><svg class="flow" viewBox="0 0 ${W} ${H}" width="${W}" style="--w:${W}px" role="img" aria-label="${esc(opts.title || "flow diagram")}"><defs>${marker("n")}${marker("a")}${marker("b")}</defs>${e}${ns}${badges}</svg></div>` +
      (opts.legend === false ? "" : legend(nodes));
  }

  /* One shape per kind of component, the same on every page (node.kind). A node without a kind is a plain box.
   * rect(n): extra attributes for the box; deco(x, y, w, h): an extra outline drawn on top (path d). */
  const ry = (h) => Math.min(7, h / 5);
  const KINDS = {
    client: { name: "Client / user", rect: (w, h) => `rx="${Math.min(h / 2, 22)}"` },
    service: { name: "Service", rect: () => 'rx="10"' },
    lb: { name: "Load balancer / gateway", rect: () => 'rx="3"', deco: (x, y, w, h) => { const d = Math.min(6, h / 4); return `M${x + 3 + d},${y + 4} L${x + 3},${y + h / 2} L${x + 3 + d},${y + h - 4} M${x + w - 3 - d},${y + 4} L${x + w - 3},${y + h / 2} L${x + w - 3 - d},${y + h - 4}`; } },
    cache: { name: "Cache", rect: () => 'rx="10"', deco: (x, y, w, h) => { const s = Math.min(1, h / 40); return `M${x + w - 10 - 5 * s},${y + 3} L${x + w - 10 - 9 * s},${y + 3 + 8 * s} L${x + w - 10 - 4 * s},${y + 3 + 8 * s} L${x + w - 10 - 8 * s},${y + 3 + 16 * s}`; } },
    db: { name: "Database", rect: (w, h) => `rx="${w / 2}" ry="${ry(h)}"`, deco: (x, y, w, h) => `M${x},${y + ry(h)} A${w / 2},${ry(h)} 0 0 0 ${x + w},${y + ry(h)}` },
    queue: { name: "Queue / log", rect: () => 'rx="4"', deco: (x, y, w, h) => [1, 2, 3].map((i) => `M${x + w - Math.min(8, w / 8) * i},${y + 4} L${x + w - Math.min(8, w / 8) * i},${y + h - 4}`).join(" ") },
    store: { name: "Object / file store", rect: () => 'rx="4"', deco: (x, y, w, h) => { const c = Math.min(14, h / 2); return `M${x + w - c},${y} L${x + w},${y + c}`; } },
    cdn: { name: "CDN / edge", rect: (w, h) => `rx="${Math.min(h / 2, 18)}"`, deco: (x, y, w, h) => `M${x + h / 3},${y + h - Math.min(6, h / 4)} L${x + w - h / 3},${y + h - Math.min(6, h / 4)}` },
    ext: { name: "Outside system", rect: () => 'rx="10" stroke-dasharray="5 4"' },
  };
  function legend(nodes) {
    const used = [...new Set(nodes.map((n) => n.kind).filter((k) => KINDS[k]))];
    if (used.length < 2) return "";
    return `<div class="flow-legend" aria-hidden="true">` + used.map((k) =>
      `<span><svg viewBox="-2 -2 36 24" width="30" height="20"><g class="fn" data-kind="${k}"><rect x="0" y="0" width="32" height="20" ${KINDS[k].rect(32, 20)}/>` +
      (KINDS[k].deco ? `<path class="fd" d="${KINDS[k].deco(0, 0, 32, 20)}"/>` : "") + `</g></svg>${esc(KINDS[k].name)}</span>`).join("") + `</div>`;
  }

  /** Figure: a still diagram with numbered arrows and the matching numbered explanation underneath.
   *  cfg {title, sub, nodes, edges, width, height, steps: [text | {n, text, hl}], after}
   *  Edges carry their number as {n: 1} (4th item). Step k (numbered k + 1 unless it sets n) explains the arrows
   *  with that number; pointing at, focusing or tapping a step lights those arrows and the boxes at their ends.
   *  after: optional HTML under the steps (a "why it matters" line). */
  function figure(target, cfg) {
    const root = typeof target === "string" ? document.querySelector(target) : target;
    if (!root) return;
    const steps = (cfg.steps || []).map((s, k) => (typeof s === "string" ? { text: s } : s)).map((s, k) => ({ ...s, n: String(s.n ?? k + 1) }));
    const view = (k) => {
      const hl = {}, eh = {};
      if (k != null) {
        const s = steps[k];
        cfg.edges.forEach(([a, b, , o]) => { if (o && String(o.n) === s.n) { eh[a + ">" + b + "#" + o.n] = "active"; hl[a] = hl[a] || "active"; hl[b] = "active"; } });
        Object.assign(hl, s.hl || {});
      }
      return flow(cfg.nodes, cfg.edges, { hl, edgeHl: eh, width: cfg.width, height: cfg.height, title: cfg.title });
    };
    root.classList.add("viz", "vfig");
    root.innerHTML = (cfg.title ? `<div class="viz-title">${esc(cfg.title)}</div>` : "") + (cfg.sub ? `<div class="viz-sub">${cfg.sub}</div>` : "") +
      `<div class="stage">${view(null)}</div>` +
      (steps.length ? `<ol class="fig-steps">${steps.map((s, k) => `<li tabindex="0" data-k="${k}"><b class="fig-n">${esc(s.n)}</b><span>${s.text}</span></li>`).join("")}</ol>` : "") +
      (cfg.after ? `<p class="fig-after">${cfg.after}</p>` : "");
    const stage = root.querySelector(".stage");
    // Phones: the diagram scrolls sideways; say so, and bring a chosen step's arrows into view.
    const hint = document.createElement("div");
    hint.className = "sc-swipe"; hint.textContent = "⇆ Swipe to see the whole diagram; tap a step to jump to it";
    stage.after(hint);
    const wrap = () => stage.querySelector(".flow-wrap");
    const sizeHint = () => { const w = wrap(); hint.hidden = !(w && w.scrollWidth > w.clientWidth + 2); };
    sizeHint(); window.addEventListener("resize", sizeHint);
    const follow = () => {
      const w = wrap(), svg = w && w.querySelector("svg");
      let lit = svg ? [...svg.querySelectorAll("path.fe.active")] : [];
      if (svg && !lit.length) lit = [...svg.querySelectorAll("g.fn:is(.active, .bad, .found, .warm) rect")];
      if (!lit.length || w.scrollWidth <= w.clientWidth + 2) return;
      const xs = lit.map((p) => p.getBBox()), k = svg.getBoundingClientRect().width / (cfg.width || 560);
      const mid = (Math.min(...xs.map((b) => b.x)) + Math.max(...xs.map((b) => b.x + b.width))) / 2;
      w.scrollTo({ left: Math.max(0, mid * k - w.clientWidth / 2), behavior: reduceMotion() ? "auto" : "smooth" });
    };
    let cur = null;
    const set = (k) => {
      if (k === cur) return;
      cur = k; const left = wrap() ? wrap().scrollLeft : 0;
      morph(stage, view(k)); if (wrap()) wrap().scrollLeft = left;
      root.querySelectorAll(".fig-steps li").forEach((li) => li.classList.toggle("on", +li.dataset.k === k));
      follow();
    };
    root.querySelectorAll(".fig-steps li").forEach((li) => {
      const k = +li.dataset.k;
      li.addEventListener("mouseenter", () => set(k)); li.addEventListener("focus", () => set(k));
      li.addEventListener("click", () => set(cur === k ? null : k));
    });
    root.querySelector(".fig-steps")?.addEventListener("mouseleave", () => { if (!root.contains(document.activeElement)) set(null); });
    if (typeof queueRoughen === "function") queueRoughen();
  }

  /** Several figures behind tabs, drawn one at a time in the same place (before / after, or one per option).
   *  figs {"Tab name": figure cfg (its title defaults to the tab name)}; opts {label} names the tab group. */
  function figures(target, figs, opts = {}) {
    const root = typeof target === "string" ? document.querySelector(target) : target;
    if (!root) return;
    const names = Object.keys(figs);
    root.innerHTML = `<div class="fig-tabs" role="group" aria-label="${esc(opts.label || "Choose a diagram")}">${names.map((k) => `<button type="button" aria-pressed="false">${esc(k)}</button>`).join("")}</div><div></div>`;
    const btns = [...root.querySelectorAll(".fig-tabs button")], box = root.lastElementChild;
    const show = (i) => { figure(box, { title: names[i], ...figs[names[i]] }); btns.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i))); };
    btns.forEach((b, i) => (b.onclick = () => show(i)));
    show(0);
  }

  /** Every step's caption as one numbered list under a scene or stepper, for reading at your own pace. */
  function allSteps(notes) {
    const items = notes.filter(Boolean);
    if (items.length < 2) return "";
    return `<details class="sc-all"><summary>Read all ${items.length} steps</summary><ol>${notes.map((t, k) => `<li data-k="${k}">${t || ""}</li>`).join("")}</ol></details>`;
  }

  /** Horizontal interval bars. items [{s,e,label,cls}], range [lo,hi] */
  function intervals(items, range, opts = {}) {
    const [lo, hi] = range, W = 520, rowH = 26;
    const x = (v) => 20 + ((v - lo) / (hi - lo || 1)) * (W - 40);
    let svg = `<svg class="tree" viewBox="0 0 ${W} ${items.length * rowH + 34}" width="${W}">`;
    for (let t = lo; t <= hi; t += Math.max(1, Math.round((hi - lo) / 10))) {
      svg += `<line x1="${x(t)}" y1="0" x2="${x(t)}" y2="${items.length * rowH + 6}" style="stroke:var(--line);stroke-width:1"/><text x="${x(t)}" y="${items.length * rowH + 24}" text-anchor="middle" style="font-size:10px;fill:var(--ink-3)">${t}</text>`;
    }
    const colors = { active: "var(--blue)", found: "var(--green)", window: "var(--accent)", warm: "var(--warm)", bad: "var(--red)", dim: "var(--line)" };
    items.forEach((it, i) => {
      const c = colors[it.cls] || "var(--ink-3)";
      svg += `<rect x="${x(it.s)}" y="${i * rowH + 4}" width="${Math.max(4, x(it.e) - x(it.s))}" height="16" rx="5" style="fill:${c};opacity:${it.cls === "dim" ? .5 : .85}"/>` +
        `<text x="${x(it.e) + 6}" y="${i * rowH + 16}" style="font-size:11px;fill:var(--ink-2)">${esc(it.label ?? `[${it.s},${it.e}]`)}</text>`;
    });
    return svg + `</svg>`;
  }

  const reduceMotion = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  /** Update `el` to match `html` in place: unchanged nodes stay, changed attributes and text are patched.
   *  Because boxes and arrows keep their identity between frames, CSS transitions animate the change
   *  (a box fading from blue to green) instead of the whole picture jumping. Falls back to replacing
   *  a subtree whenever its shape differs. */
  function morph(el, html) {
    const t = document.createElement(el.tagName === "svg" ? "svg" : "div");
    t.innerHTML = html;
    patchKids(el, t);
  }
  function patchKids(a, b) {
    const ac = a.childNodes, bc = [...b.childNodes];
    if (ac.length !== bc.length) { a.replaceChildren(...bc); return; }
    for (let k = 0; k < bc.length; k++) patchNode(ac[k], bc[k]);
  }
  function patchNode(x, y) {
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { x.replaceWith(y); return; }
    if (x.nodeType === 3) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
    if (x.nodeType !== 1) return;
    if (x.nodeName === "animateMotion" || x.nodeName === "circle" && x.classList.contains("pk")) {
      // restart a packet only if its route changed
      if (x.outerHTML !== y.outerHTML) x.replaceWith(y);
      return;
    }
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    patchKids(x, y);
  }

  /* ---------- motion: GSAP animates what changed between two frames of any step-through player ----------
   *  Pointer labels slide from their old box to the new one, boxes whose value changes pop, boxes that
   *  change colour pulse, new chips and stack items spring in, and the trace's current line nudges.
   *  Only for single steps (scrubbing far just swaps the picture). Without GSAP (offline) or with
   *  reduced motion nothing changes: the CSS colour transitions still run. Transforms never change
   *  layout, so the locked player heights stay exact. */
  let gsapReady = false;
  function wantGsap() { if (!gsapReady && !reduceMotion()) lib("gsap").then(() => { gsapReady = true; }).catch(() => {}); }
  const BOXES = ".row, .grid-viz, .stack-viz, .chips";
  function boxKey(c, k) {
    const prevLab = c.previousElementSibling && c.previousElementSibling.classList.contains("row-label") ? c.previousElementSibling : null;
    const lab = c.querySelector(":scope > .row-label") || prevLab || (c.parentElement && c.parentElement.querySelector(":scope > .row-label"));
    return (lab ? lab.textContent.trim() : "#" + k) + "|" + (c.className.split(" ")[0] || "");
  }
  function snap(stage) {
    const s = { ptr: new Map(), cell: new Map(), chip: new Set(), node: new Map(), tv: new Map(), line: null };
    stage.querySelectorAll(BOXES).forEach((c, k) => {
      const key = boxKey(c, k);
      if (c.classList.contains("chips")) { c.querySelectorAll(".chip").forEach((x) => s.chip.add(key + "|" + x.textContent)); return; }
      c.querySelectorAll(".cell").forEach((x, j) => s.cell.set(key + "|" + j, [x.textContent, x.className]));
      const cr = c.getBoundingClientRect();
      c.querySelectorAll(".ptr").forEach((p) => { const t = p.textContent.trim(), r = p.getBoundingClientRect(); if (t) s.ptr.set(key + "|" + t, [r.left - cr.left, r.top - cr.top]); });
    });
    stage.querySelectorAll("svg.tree g").forEach((g) => { const c = g.querySelector("circle"); if (c) s.node.set(c.getAttribute("cx") + "," + c.getAttribute("cy"), [g.textContent, c.getAttribute("class") || ""]); });
    stage.querySelectorAll("svg.flow g.fn").forEach((g) => s.node.set("n:" + g.dataset.n, ["", g.getAttribute("class")]));
    stage.querySelectorAll(".tv").forEach((x) => s.tv.set((x.querySelector("b") || x).textContent, x.textContent));
    const cur = stage.querySelector(".tl.cur"); if (cur) s.line = cur.textContent;
    return s;
  }
  function motion(stage, was, live) {
    const g = window.gsap, out = [];
    // Every effect stays inside the element's own box (shrink, then grow back to normal, never past it),
    // so nothing ever spills over a scrolling picture and flashes a scrollbar.
    const pop = (el, from = 0.72) => out.push(g.fromTo(el, { scale: from }, { scale: 1, duration: 0.42, ease: "power3.out", transformOrigin: "50% 50%", clearProps: "transform" }));
    let budget = 60;   // never animate hundreds of boxes at once
    stage.querySelectorAll(BOXES).forEach((c, k) => {
      const key = boxKey(c, k);
      if (c.classList.contains("chips")) {
        c.querySelectorAll(".chip").forEach((x) => { if (was.chip.size && !was.chip.has(key + "|" + x.textContent) && budget-- > 0) out.push(g.from(x, { scale: 0.3, opacity: 0, duration: 0.38, ease: "power3.out", clearProps: "transform,opacity" })); });
        return;
      }
      c.querySelectorAll(".cell").forEach((x, j) => {
        const o = was.cell.get(key + "|" + j);
        if (budget <= 0) return;
        if (!o) { if (was.cell.size) { budget--; out.push(g.from(x, { scale: 0.4, opacity: 0, duration: 0.36, ease: "power3.out", clearProps: "transform,opacity" })); } }
        else if (o[0] !== x.textContent) { budget--; pop(x); }
        else if (o[1] !== x.className && /active|found|window|warm|bad|hit|cur|done/.test(x.className)) { budget--; pop(x, 0.86); }
      });
      const cr = c.getBoundingClientRect();
      c.querySelectorAll(".ptr").forEach((p) => {
        const t = p.textContent.trim(), o = t && was.ptr.get(key + "|" + t);
        if (!o) return;
        const r = p.getBoundingClientRect(), dx = o[0] - (r.left - cr.left), dy = o[1] - (r.top - cr.top);
        // slide only within the row as it is now (an array that shrank could push the label past its end)
        if (dy || o[0] < 0 || o[0] + r.width > cr.width + 1) return;
        if (Math.abs(dx) > 1) out.push(g.from(p, { x: dx, duration: 0.4, ease: "power2.out", clearProps: "transform" }));
      });
    });
    stage.querySelectorAll("svg.tree g").forEach((gr) => {
      const c = gr.querySelector("circle"); if (!c) return;
      const o = was.node.get(c.getAttribute("cx") + "," + c.getAttribute("cy"));
      if (!o) { if (was.node.size) out.push(g.from(gr, { scale: 0, duration: 0.4, ease: "back.out(2)", transformOrigin: "50% 50%", clearProps: "transform" })); }
      else if (o[0] !== gr.textContent || o[1] !== (c.getAttribute("class") || "")) out.push(g.fromTo(gr, { scale: 0.78 }, { scale: 1, duration: 0.42, ease: "back.out(2.5)", transformOrigin: "50% 50%", clearProps: "transform" }));
    });
    stage.querySelectorAll("svg.flow g.fn").forEach((gr) => {
      const o = was.node.get("n:" + gr.dataset.n);
      if (o && o[1] !== gr.getAttribute("class") && !/dim/.test(gr.getAttribute("class"))) out.push(g.fromTo(gr, { scale: 0.92 }, { scale: 1, duration: 0.4, ease: "back.out(2.5)", transformOrigin: "50% 50%", clearProps: "transform" }));
    });
    stage.querySelectorAll(".tv").forEach((x) => { const o = was.tv.get((x.querySelector("b") || x).textContent); if (o !== undefined && o !== x.textContent) pop(x, 0.8); });
    const cur = stage.querySelector(".tl.cur");
    if (cur && was.line !== null && was.line !== cur.textContent) out.push(g.from(cur, { x: -8, duration: 0.3, ease: "power2.out", clearProps: "transform" }));
    live.push(...out);
  }

  /** Step-through player. */
  function stepper(target, cfg) {
    const root = typeof target === "string" ? document.querySelector(target) : target;
    if (!root) return;
    const frames = cfg.frames || [];
    let i = 0, timer = null;
    const id = root.id || "viz" + Math.random().toString(36).slice(2, 7);
    if (frames.length > 1) wantGsap();
    root.classList.add("viz");
    if (cfg.className) root.classList.add(cfg.className);
    root.innerHTML =
      (cfg.title ? `<div class="viz-title">${esc(cfg.title)}</div>` : "") +
      (cfg.sub ? `<div class="viz-sub">${cfg.sub}</div>` : "") +
      `<div class="stage" aria-live="polite"></div><div class="note"></div><div class="vars"></div>` +
      `<div class="controls">
         <button id="${id}-reset" title="Reset">⟲ Reset</button>
         <button id="${id}-prev" title="Previous (←)">◀ Prev</button>
         <button id="${id}-play" class="primary" title="Play / pause (space)">▶ Play</button>
         <button id="${id}-next" title="Next (→)">Next ▶</button>
         <input id="${id}-range" type="range" min="0" max="${Math.max(0, frames.length - 1)}" value="0" aria-label="step">
         <span class="counter"></span>${cfg.speedControl ? `<button id="${id}-speed" class="sc-speed" title="Playback speed">1×</button>` : ""}
       </div>`;
    const stage = root.querySelector(".stage"), note = root.querySelector(".note"), vars = root.querySelector(".vars");
    let speed = 1;
    const range = root.querySelector(`#${id}-range`), counter = root.querySelector(".counter");
    const playBtn = root.querySelector(`#${id}-play`);
    const varsHtml = (f) => f.vars ? Object.entries(f.vars).map(([a, b]) => `<span>${esc(a)} = ${esc(typeof b === "object" ? JSON.stringify(b) : b)}</span>`).join("") : "";
    const live = [];
    function show(k) {
      const prev = i;
      i = Math.max(0, Math.min(frames.length - 1, k));
      const f = frames[i] || {};
      live.splice(0).forEach((t) => t.progress(1).kill());   // finish the last step's motion before measuring
      const animate = gsapReady && Math.abs(i - prev) === 1 && !reduceMotion();
      const was = animate ? snap(stage) : null;
      morph(stage, f.view || "");
      if (animate) { try { motion(stage, was, live); } catch (e) { /* motion is decoration only */ } }
      if (note.innerHTML !== (f.note || "")) {
        note.innerHTML = f.note || "";
        if (prev !== i && note.animate && !reduceMotion()) note.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      }
      vars.innerHTML = varsHtml(f);
      range.value = i;
      counter.textContent = `${i + 1} / ${frames.length}`;
      if (cfg.onShow) cfg.onShow(i);
    }
    // cfg.voice (optional): { on(), say(k, done), intro(done), ask(k), hush(), rate(x) }. With the voice on, Play
    // reads each step's line and moves on when it ends; stepping by hand reads that one step.
    const V = cfg.voice;
    let talking = false, pause = null;
    const voiced = () => V && V.on();
    function stop() {
      clearInterval(timer); timer = null; clearTimeout(pause); pause = null;
      if (talking || (V && V.busy && V.busy())) V.hush();
      talking = false; playBtn.textContent = "▶ Play";
    }
    function talk() {
      if (!talking) return;
      V.say(i, () => {
        if (!talking) return;
        if (i >= frames.length - 1) return stop();
        if (cfg.holdAt && cfg.holdAt(i)) { stop(); if (V.ask) V.ask(i + 1); return; }
        pause = setTimeout(() => { if (!talking) return; show(i + 1); talk(); }, 450 / speed);
      });
    }
    function play() {
      if (timer || talking) return stop();
      if (i >= frames.length - 1) show(0);
      playBtn.textContent = "❚❚ Pause";
      if (voiced()) {
        talking = true; V.rate(speed);
        if (i === 0) V.intro(talk); else talk();
        return;
      }
      timer = setInterval(() => { if (i >= frames.length - 1) stop(); else show(i + 1); }, (cfg.speed || 1100) / speed);
    }
    const byHand = (k) => { stop(); show(k); if (voiced()) { V.rate(speed); V.say(i); } };
    const speedBtn = root.querySelector(`#${id}-speed`);
    if (speedBtn) speedBtn.onclick = () => { const S = [1, 1.5, 0.6]; speed = S[(S.indexOf(speed) + 1) % S.length]; speedBtn.textContent = speed + "×"; if (talking) V.rate(speed); else if (timer) { stop(); play(); } };
    root.querySelector(`#${id}-prev`).onclick = () => byHand(i - 1);
    root.querySelector(`#${id}-next`).onclick = () => byHand(i + 1);
    root.querySelector(`#${id}-reset`).onclick = () => { stop(); show(0); };
    playBtn.onclick = play;
    range.oninput = () => byHand(+range.value);
    // Reserve room for the tallest frame so nothing below the visualizer jumps while it plays.
    // Measured once it is visible (a hidden element has no size), and again when its width changes.
    let lockedWidth = 0;
    function lockHeights() {
      const w = root.clientWidth;
      if (!w || w === lockedWidth || frames.length < 2) return;
      lockedWidth = w;
      const parts = [[stage, "view"], [note, "note"], [vars, "vars"]];
      parts.forEach(([el]) => { el.style.minHeight = ""; });
      const tallest = parts.map(() => 0);
      for (const f of frames) {
        stage.innerHTML = f.view || "";
        note.innerHTML = f.note || "";
        vars.innerHTML = varsHtml(f);
        parts.forEach(([el], n) => { tallest[n] = Math.max(tallest[n], Math.ceil(el.getBoundingClientRect().height)); });
      }
      parts.forEach(([el], n) => { el.style.minHeight = tallest[n] + "px"; });
      show(i);
    }
    if (typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) lockHeights(); });
      io.observe(root);
    }
    if (typeof ResizeObserver !== "undefined") {
      let pending = null;
      new ResizeObserver(() => { clearTimeout(pending); pending = setTimeout(lockHeights, 150); }).observe(root);
    }
    root.tabIndex = 0;
    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { byHand(i + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { byHand(i - 1); e.preventDefault(); }
      if (e.key === " ") { play(); e.preventDefault(); }
    });
    show(0);
    return { show: (k) => { stop(); show(k); }, stop, index: () => i, count: frames.length };
  }

  /** Narration for a template lab: the spoken lines made by build/narrate/narr_build.py, kept in the page's
   *  <script id="ik-narr"> (file + start/end of each line). It plays one line at a time from a single recording,
   *  and uses the browser's voices when the steps changed since the recording (fingerprint) or the file fails. */
  let narrAll;
  const narrFp = (s) => (s || []).length + ":" + (s || []).reduce((a, st) => a + (st.analogy || "").length + (st.note || "").length + (st.ask ? st.ask.q.length : 0), 0);
  const plainText = (h) => { const d = document.createElement("div"); d.innerHTML = h || ""; return d.textContent.replace(/\s+/g, " ").trim(); };
  function narrData() {
    // Read lazily: the players are built before the parser reaches the table at the end of <body>.
    if (!narrAll) {
      const el = document.getElementById("ik-narr");
      try { narrAll = el ? JSON.parse(el.textContent) : null; } catch (e) { narrAll = null; }
    }
    return narrAll;
  }
  function narrator(id, cfg, isBuggy) {
    // Coding pages (no data-track on <body>) play their templates silently: stepping through code reads better
    // than listening to it. Their audio episodes are separate and unaffected.
    if (!document.body.dataset.track) return null;
    const tts = typeof speechSynthesis !== "undefined";
    let N0;
    const nOf = () => { if (N0 === undefined) { const d = narrData(); if (d || document.readyState !== "loading") N0 = (d && d.players[id]) || null; } return N0 || null; };
    if (!tts && !document.getElementById("ik-narr") && document.readyState !== "loading") return null;
    let audio = null, failed = false, watch = null, rate = 1, busy = false, token = 0;
    const set = () => { const N = nOf(); return isBuggy() ? (N && N.bug) : N; };
    const steps = () => (isBuggy() ? cfg.bug.steps : cfg.steps);
    const fresh = () => { const n = set(); return !!(n && n.fp === narrFp(steps())); };
    const said = (st) => [plainText(st.analogy), plainText(st.note)].filter(Boolean).join(" ");
    let on = true;
    try { on = localStorage.getItem("ik-narr") !== "off"; } catch (e) { /* storage unavailable */ }
    function hush() {
      token++; busy = false; clearInterval(watch); watch = null;
      if (audio) audio.pause();
      if (tts) speechSynthesis.cancel();
    }
    function speak(text, done) {
      if (!tts || !text) { if (done) setTimeout(done, 600); return; }
      document.dispatchEvent(new CustomEvent("ik-audio", { detail: id }));
      const t = token, u = new SpeechSynthesisUtterance(text);
      u.rate = rate; busy = true;
      u.onend = u.onerror = () => { if (t !== token) return; busy = false; if (done) done(); };
      speechSynthesis.speak(u);
    }
    function cue(c, done) {
      // c = [start, end, text]
      hush();
      const t = token;
      if (!c) { if (done) setTimeout(done, 300); return; }
      const N = nOf();
      if (!N || failed) return speak(c[2], done);
      if (!audio) {
        audio = new Audio(narrAll.base + N.f); audio.preload = "auto";
        audio.addEventListener("error", () => { failed = true; });
      }
      const go = () => {
        if (t !== token) return;
        document.dispatchEvent(new CustomEvent("ik-audio", { detail: id }));
        busy = true; audio.playbackRate = rate; audio.currentTime = c[0];
        const p = audio.play();
        if (p && p.catch) p.catch(() => { if (t !== token) return; failed = true; busy = false; speak(c[2], done); });
        watch = setInterval(() => {
          if (t !== token) return;
          if (failed) { clearInterval(watch); busy = false; speak(c[2], done); return; }
          if (audio.currentTime >= c[1] || audio.ended) { clearInterval(watch); watch = null; audio.pause(); busy = false; if (done) done(); }
        }, 40);
      };
      if (audio.readyState >= 1) go(); else { audio.addEventListener("loadedmetadata", go, { once: true }); audio.load(); }
    }
    let onTaken = null;
    document.addEventListener("ik-audio", (e) => { if (e.detail !== id && (busy || audio && !audio.paused)) { hush(); if (onTaken) onTaken(); } });
    return {
      taken: (f) => { onTaken = f; },
      on: () => on,
      setOn: (v) => { on = v; if (!v) hush(); try { localStorage.setItem("ik-narr", v ? "on" : "off"); } catch (e) { /* storage unavailable */ } },
      busy: () => busy,
      hush,
      rate: (x) => { rate = x; if (audio) audio.playbackRate = x; },
      intro: (done) => (fresh() ? cue(set().intro, done) : speak(cfg.title ? plainText(cfg.title) : "", done)),
      say: (k, done) => (fresh() ? cue(set().steps[k], done) : (hush(), speak(said(steps()[k] || {}), done))),
      ask: (k) => { const st = steps()[k]; if (!st || !st.ask) return; if (fresh() && !isBuggy() && nOf().asks[k]) cue(nOf().asks[k]); else { hush(); speak("Your turn. " + plainText(st.ask.q)); } },
    };
  }

  /** Template lab: ONE execution trace drives the highlighted code line (Python, TypeScript or Java), the
   *  variables, the data-structure view, the analogy and the explanation.
   *  cfg {title, sub, code: {py: [[lineId, text], ...], ts, java},
   *       steps: [{line: id | [ids], vars, view, analogy, note, ask: {q, options, answer, why}}],
   *       bug: {label, code, steps, diverge, why}}   (bug.code may hold only py; other languages fall back to it) */
  function tlab(target, cfg) {
    const root = typeof target === "string" ? document.querySelector(target) : target;
    if (!root) return;
    const LN = { py: "Python", ts: "TypeScript", java: "Java" };
    let lang = "py", buggy = false, ctl = null;
    try { lang = localStorage.getItem("ik-code-lang") || "py"; } catch (e) { /* storage unavailable */ }
    if (!cfg.code[lang]) lang = "py";
    root.classList.add("tlab");
    if (cfg.bug && cfg.bug.diverge === undefined) {
      const key = (st) => st ? JSON.stringify([st.line, st.vars]) : "";
      cfg.bug.diverge = cfg.bug.steps.findIndex((st, k) => key(st) !== key(cfg.steps[k]));
    }
    root.innerHTML = `<div class="tl-bar">
        <span class="seg tl-lang" role="group" aria-label="Code language">${Object.keys(cfg.code).map((l) => `<button type="button" data-l="${l}">${LN[l] || l}</button>`).join("")}</span>
        ${cfg.bug ? `<span class="seg tl-bug" role="group" aria-label="Version"><button type="button" data-b="0">Correct</button><button type="button" data-b="1">${esc(cfg.bug.label)}</button></span>` : ""}
        <label class="tl-opt"><input type="checkbox" class="tl-pred"> Predict each step</label>
        <label class="tl-opt"><input type="checkbox" class="tl-expl" checked> Explanations</label>
        <label class="tl-opt tl-voice-opt" hidden><input type="checkbox" class="tl-voice"> Narration</label>
      </div><div class="tl-player"></div><div class="tl-ask" aria-live="polite" hidden></div>`;
    const ask = root.querySelector(".tl-ask"), pred = root.querySelector(".tl-pred");
    const src = () => (buggy ? cfg.bug : cfg);
    const isOn = (st, id) => id && st.line && (Array.isArray(st.line) ? st.line.includes(id) : st.line === id);
    function frames() {
      const s = src(), code = s.code[lang] || s.code.py, codeLang = s.code[lang] ? lang : "py";
      return s.steps.map((st, k) => ({
        view: `<div class="tl-grid"><pre class="tl-code"><code>${code.map(([id, t]) => `<span class="tl-ln${isOn(st, id) ? " on" : ""}">${t ? highlight(t, codeLang) : " "}</span>`).join("")}</code></pre>` +
          `<div class="tl-side">${st.analogy ? `<div class="tl-analogy">${st.analogy}</div>` : ""}${st.view || ""}</div></div>`,
        note: (buggy && k === cfg.bug.diverge ? `<strong class="tl-warn">⚠ First difference from the correct version:</strong> ${cfg.bug.why} ` : "") + (st.note || ""),
        vars: st.vars,
      }));
    }
    function fit() {
      // A view too wide to sit beside the code moves below it (once stacked, the lab stays stacked).
      const side = root.querySelector(".tl-side");
      if (side && !root.classList.contains("tl-stack") && side.scrollWidth > side.clientWidth + 2) root.classList.add("tl-stack");
    }
    function showAsk(i) {
      fit();
      if (!pred.checked) { ask.hidden = true; return; }
      const nx = src().steps[i + 1];
      ask.hidden = false;
      if (!nx) { ask.innerHTML = "<p>That's the last step. Press ⟲ Reset to try again.</p>"; return; }
      if (!nx.ask) { ask.innerHTML = `<p>Nothing to predict here. <button type="button" class="tl-go">Show the next step ▶</button></p>`; }
      else {
        ask.innerHTML = `<p><strong>Predict:</strong> ${nx.ask.q}</p><div class="tl-opts">${[...nx.ask.options].sort((a, b) => (isNaN(a) || isNaN(b) ? String(a).localeCompare(String(b)) : a - b)).map((o) => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div><p class="tl-fb"></p>`;
        ask.querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => {
          const ok = b.dataset.o === String(nx.ask.answer);
          ask.querySelectorAll("[data-o]").forEach((x) => { x.disabled = true; if (x.dataset.o === String(nx.ask.answer)) x.classList.add("right"); });
          if (!ok) b.classList.add("wrong");
          ask.querySelector(".tl-fb").innerHTML = `${ok ? "✓ Right." : "✗ Not quite."} ${nx.ask.why || ""} <button type="button" class="tl-go">Show the step ▶</button>`;
          ask.querySelector(".tl-go").onclick = () => ctl.show(i + 1);
        }));
      }
      const go = ask.querySelector(".tl-go"); if (go) go.onclick = () => ctl.show(i + 1);
    }
    function build() {
      const k = ctl ? ctl.index() : 0;
      if (ctl && ctl.stop) ctl.stop();
      ctl = stepper(root.querySelector(".tl-player"), { title: cfg.title, sub: cfg.sub, frames: frames(), speed: cfg.speed || 1700, speedControl: true, onShow: showAsk,
        voice: voice || undefined, holdAt: (k) => pred.checked && !!(src().steps[k + 1] || {}).ask });
      ctl.show(Math.min(k, ctl.count - 1));
      root.querySelectorAll(".tl-lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === lang)));
      root.querySelectorAll(".tl-bug button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.b === +buggy)));
    }
    root.querySelector(".tl-lang").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; lang = b.dataset.l; try { localStorage.setItem("ik-code-lang", lang); } catch (err) { /* storage unavailable */ } build(); };
    const bugBar = root.querySelector(".tl-bug");
    if (bugBar) bugBar.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; buggy = b.dataset.b === "1"; ctl = null; build(); };
    const voice = narrator(root.id, cfg, () => buggy);
    if (voice) {
      const vo = root.querySelector(".tl-voice-opt"), vb = root.querySelector(".tl-voice");
      vo.hidden = false; vb.checked = voice.on();
      vb.onchange = () => { voice.setOn(vb.checked); if (!vb.checked && ctl) ctl.stop(); };
      voice.taken(() => { if (ctl) ctl.stop(); });   // another player or the episode started speaking
    }
    pred.onchange = () => showAsk(ctl.index());
    root.querySelector(".tl-expl").onchange = (e) => root.classList.toggle("tl-noexpl", !e.target.checked);
    build();
    return ctl;
  }

  /* ---------- online libraries: progressive enhancement; every page still works when they can't load ---------- */
  const NPM = "https://cdn.jsdelivr.net/npm/";
  const LIBS = {
    gsap: { js: [["gsap@3.15.0/dist/gsap.min.js", "sha384-XmJ9SoHtVOHoQUcKvFAzVXwdkKo1Ie3bhmSoIAkcdsHGaIrVJIkmozyq0FJeb/Ly"],
                 ["gsap@3.15.0/dist/MotionPathPlugin.min.js", "sha384-YAP0gHFFPxr8wOSUhn4e+TuP5bfNLSK+i4tU3G9qh+IDMZRxsjxzPkb+sg037k23"]],
            ready: () => window.gsap && window.MotionPathPlugin },
    d3: { js: [["d3@7.9.0/dist/d3.min.js", "sha384-CjloA8y00+1SDAUkjs099PVfnY2KmDC2BZnws9kh8D/lX1s46w6EPhpXdqMfjK6i"]], ready: () => window.d3 },
    driver: { js: [["driver.js@1.10.1/dist/driver.js.iife.js", "sha384-52k6hQjXJM2BO3z9J90FAKIb/IZRexp4K/ChwnaZXuE3OQrHqBwdE3AVQdn96hyB"]],
              css: [["driver.js@1.10.1/dist/driver.css", "sha384-CBfObJy7KddzWsB25XFAHIx1WbS78XH0N76YngonLNVeXQPSP3hrE3hvmNBQXpvF"]],
              ready: () => window.driver && window.driver.js },
  };
  const libP = {};
  const addScript = (src, sri) => new Promise((res, rej) => {
    const sc = document.createElement("script");
    sc.src = NPM + src; sc.integrity = sri; sc.crossOrigin = "anonymous"; sc.onload = res; sc.onerror = rej;
    document.head.appendChild(sc);
  });
  /** Load a library from jsDelivr (pinned version + SRI). Resolves when ready; rejects offline. */
  function lib(name) {
    const L = LIBS[name];
    if (L.ready()) return Promise.resolve();
    if (!libP[name]) {
      (L.css || []).forEach(([h, sri]) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = NPM + h; l.integrity = sri; l.crossOrigin = "anonymous"; document.head.appendChild(l); });
      libP[name] = L.js.reduce((pr, [src, sri]) => pr.then(() => addScript(src, sri)), Promise.resolve())
        .then(() => { if (!L.ready()) throw new Error(name + " did not load"); });
    }
    return libP[name];
  }

  /** Animated scene: a flow diagram where labelled tokens (a request, money, an event) travel along the
   *  arrows, boxes pulse when something arrives and small notes pop out of them. Built on GSAP.
   *  cfg {title, sub, nodes, edges, width, height,
   *       steps: [{note, hl: {id: cls}, moves: [{e: "a>b", t: "label", k: "req|money|ok|bad|evt", back, delay}],
   *                pops: [{n: id, t: "text", k}], hold}]}
   *  It starts as an ordinary step-through player and upgrades once GSAP is ready, so it still works
   *  offline; with reduced motion it stays a step-through player. */
  const SVGNS = "http://www.w3.org/2000/svg";
  function scene(target, cfg) {
    const root = typeof target === "string" ? document.querySelector(target) : target;
    if (!root) return;
    const steps = cfg.steps || [];
    const edgeCls = (s) => Object.fromEntries((s.moves || []).map((m) => [m.e, m.k === "bad" ? "bad" : "active"]));
    // Steps can change a box's text (set: {id: "new sub"} or {id: {label, sub}}) and reveal or remove boxes
    // (show / hide: [ids]; a node with hidden: true starts unseen). Both carry over to later steps.
    // A node whose sub will be set later needs a sub from the start (" " is fine), so its box keeps its size.
    // Arrows: an edge with { hidden: true } as its 4th item starts unseen; link / cut: ["a>b"] add or remove one.
    const states = [];
    {
      const txt = {}, vis = Object.fromEntries(cfg.nodes.map((n) => [n.id, !n.hidden]));
      const ev = Object.fromEntries(cfg.edges.map(([a, b, , o]) => [a + ">" + b, !(o && o.hidden)]));
      steps.forEach((s) => {
        Object.entries(s.set || {}).forEach(([k, v]) => { txt[k] = { ...(txt[k] || {}), ...(typeof v === "string" ? { sub: v } : v) }; });
        (s.show || []).forEach((k) => { vis[k] = true; }); (s.hide || []).forEach((k) => { vis[k] = false; });
        (s.link || []).forEach((k) => { ev[k] = true; }); (s.cut || []).forEach((k) => { ev[k] = false; });
        states.push({ txt: { ...txt }, vis: { ...vis }, ev: { ...ev } });
      });
    }
    const edgeOn = (st, a, b) => st.vis[a] && st.vis[b] && st.ev[a + ">" + b] !== false;
    const nodesAt = (k) => cfg.nodes.filter((n) => states[k].vis[n.id]).map((n) => ({ ...n, ...(states[k].txt[n.id] || {}) }));
    const edgesAt = (k) => cfg.edges.filter(([a, b]) => edgeOn(states[k], a, b));
    const fig = (s, k) => flow(nodesAt(k), edgesAt(k), { hl: s.hl, edgeHl: edgeCls(s), width: cfg.width, height: cfg.height, title: cfg.title });
    stepper(root, { title: cfg.title, sub: cfg.sub, frames: steps.map((s, k) => ({ view: fig(s, k), note: s.note })), speed: cfg.speed || 3200 });
    root.insertAdjacentHTML("beforeend", allSteps(steps.map((s) => s.note)));
    if (reduceMotion()) return;
    lib("gsap").then(() => upgrade()).catch(() => {});

    function upgrade() {
      const gsap = window.gsap; gsap.registerPlugin(window.MotionPathPlugin);
      const id = root.id || "sc" + Math.random().toString(36).slice(2, 7);
      root.classList.add("scene");
      const n = steps.length;
      root.innerHTML =
        (cfg.title ? `<div class="viz-title">${esc(cfg.title)}</div>` : "") +
        (cfg.sub ? `<div class="viz-sub">${cfg.sub}</div>` : "") +
        `<div class="stage">${flow(cfg.nodes, cfg.edges, { width: cfg.width, height: cfg.height, title: cfg.title })}</div>` +
        `<div class="note" aria-live="polite"></div><div class="sc-dots" role="tablist" aria-label="steps">${steps.map((_, k) => `<button type="button" data-k="${k}" aria-label="step ${k + 1}"></button>`).join("")}</div>` +
        `<div class="controls">
           <button id="${id}-reset" title="Back to the start">⟲ Reset</button>
           <button id="${id}-prev" title="Previous step (←)">◀ Prev</button>
           <button id="${id}-play" class="primary" title="Play / pause (space)">▶ Play</button>
           <button id="${id}-next" title="Next step (→)">Next ▶</button>
           <input id="${id}-range" type="range" min="0" max="${Math.max(0, n - 1)}" step="0.01" value="0" aria-label="timeline">
           <button id="${id}-speed" class="sc-speed" title="Speed">1×</button>
         </div>` + allSteps(steps.map((s) => s.note));
      const svg = root.querySelector("svg.flow"), note = root.querySelector(".note"), range = root.querySelector(`#${id}-range`);
      const playBtn = root.querySelector(`#${id}-play`), speedBtn = root.querySelector(`#${id}-speed`), dots = [...root.querySelectorAll(".sc-dots button")];
      const uid = (svg.querySelector("marker") || { id: "" }).id.replace(/-n$/, "");
      const layer = document.createElementNS(SVGNS, "g"); layer.setAttribute("class", "sc-layer"); svg.appendChild(layer);
      const pathOf = (e) => svg.querySelector(`path[data-e="${CSS.escape(e)}"]`), nodeOf = (k) => svg.querySelector(`g[data-n="${CSS.escape(k)}"]`);
      const box = (k) => { const g = nodeOf(k); return g ? g.querySelector("rect").getBBox() : null; };
      // Phones: a wide diagram scrolls sideways at a readable size; keep the step's action in view and say it can be swiped.
      const wrap = svg.parentElement, hint = document.createElement("div");
      hint.className = "sc-swipe"; hint.textContent = "⇆ Swipe to see the whole diagram; it follows each step";
      wrap.after(hint);
      const overflows = () => wrap.scrollWidth > wrap.clientWidth + 2;
      const sizeHint = () => { hint.hidden = !overflows(); };
      sizeHint(); window.addEventListener("resize", sizeHint);
      function follow(s) {
        if (!overflows()) return;
        const mv = s.moves || [], hl = s.hl || {};
        const all = mv.length ? mv.flatMap((m) => m.e.split(">")) : Object.keys(hl);
        // where the action lands: each move's destination, else the highlighted result
        const dest = mv.length ? mv.map((m) => m.e.split(">")[m.back ? 0 : 1]) : Object.keys(hl).filter((n) => /found|bad|active/.test(hl[n]));
        const span = (ids) => { const b = ids.map(box).filter(Boolean); return b.length ? [Math.min(...b.map((x) => x.x)), Math.max(...b.map((x) => x.x + x.width))] : null; };
        const k = svg.getBoundingClientRect().width / (cfg.width || 560), vw = wrap.clientWidth;
        let r = span(all); if (!r) return;
        if ((r[1] - r[0]) * k > vw) r = span(dest.length ? dest : all) || r;
        const left = ((r[0] + r[1]) / 2) * k - vw / 2;
        wrap.scrollTo({ left: Math.max(0, left), behavior: reduceMotion() ? "auto" : "smooth" });
      }
      function pill(text, kind) {
        const g = document.createElementNS(SVGNS, "g"); g.setAttribute("class", "sc-tok k-" + (kind || "req"));
        const w = Math.max(18, 12 + String(text || "").length * 6.4);
        g.innerHTML = `<rect x="${-w / 2}" y="-10" width="${w}" height="20" rx="10"/><text x="0" y="4" text-anchor="middle">${esc(text || "")}</text>`;
        gsap.set(g, { opacity: 0 }); layer.appendChild(g); return g;
      }
      const tl = gsap.timeline({ paused: true, onUpdate: sync, onComplete: () => { playBtn.textContent = "↻ Replay"; } });
      const starts = [];
      steps.forEach((s, k) => {
        const t0 = tl.duration(); starts.push(t0);
        let end = t0 + (s.hold || 2.6);
        (s.moves || []).forEach((m) => {
          const p = pathOf(m.e); if (!p) return;
          const g = pill(m.t, m.k), at = t0 + 0.3 + (m.delay || 0), dur = m.dur || 1.15;
          tl.set(g, { opacity: 1 }, at)
            .to(g, { motionPath: { path: p, align: p, alignOrigin: [0.5, 0.5], start: m.back ? 1 : 0, end: m.back ? 0 : 1 }, duration: dur, ease: "power1.inOut", immediateRender: false }, at)
            .to(g, { opacity: 0, duration: 0.25 }, at + dur + 0.2);
          const [a, b] = m.e.split(">"), tgt = nodeOf(m.back ? a : b);
          if (tgt) tl.to(tgt, { scale: 1.07, duration: 0.14, yoyo: true, repeat: 1, svgOrigin: (() => { const bb = box(m.back ? a : b); return bb ? `${bb.x + bb.width / 2} ${bb.y + bb.height / 2}` : "0 0"; })() }, at + dur - 0.05);
          end = Math.max(end, at + dur + 0.6);
        });
        (s.pops || []).forEach((o, j) => {
          const bb = box(o.n); if (!bb) return;
          const t = document.createElementNS(SVGNS, "text");
          t.setAttribute("class", "sc-pop k-" + (o.k || "ok")); t.setAttribute("text-anchor", "middle");
          t.setAttribute("x", bb.x + bb.width / 2); t.setAttribute("y", bb.y >= 22 ? bb.y - 6 : bb.y + bb.height + 15); t.textContent = o.t;   // no room above a top-row box: show it below
          layer.appendChild(t); gsap.set(t, { opacity: 0 });
          const at = t0 + (o.at != null ? o.at : 1.3) + j * 0.15;
          tl.fromTo(t, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: "back.out(2)", immediateRender: false }, at)
            .to(t, { opacity: 0, y: -10, duration: 0.4 }, Math.max(at + 1.4, end - 0.4));
          end = Math.max(end, at + 1.2);
        });
        tl.to({}, { duration: end - t0 }, t0);   // the step's length
      });
      const total = tl.duration();
      starts.push(total);
      const stepAt = (t) => { let k = 0; while (k < n - 1 && starts[k + 1] <= t + 1e-6) k++; return k; };
      let cur = -1;
      function apply(k) {
        if (k === cur) return;
        cur = k;
        const s = steps[k] || {}, ec = edgeCls(s);
        svg.querySelectorAll("g.fn").forEach((g) => g.setAttribute("class", "fn " + ((s.hl || {})[g.dataset.n] || "")));
        svg.querySelectorAll("path.fe").forEach((p) => {
          const c = ec[p.dataset.e] || ""; p.setAttribute("class", "fe " + c);
          p.setAttribute("marker-end", `url(#${uid}-${c === "active" ? "a" : c === "bad" ? "b" : "n"})`);
        });
        const st = states[k] || { txt: {}, vis: {}, ev: {} };
        cfg.nodes.forEach((n0) => {
          const g = nodeOf(n0.id); if (!g) return;
          if (st.vis[n0.id]) g.removeAttribute("data-hidden"); else g.setAttribute("data-hidden", "");
          const t = { label: n0.label ?? n0.id, sub: n0.sub, ...(st.txt[n0.id] || {}) };
          [["fn-l", t.label], ["fn-s", t.sub]].forEach(([c, v]) => {
            const el = g.querySelector("text." + c);
            if (el && v != null && el.textContent !== String(v)) {
              el.textContent = v;
              if (el.animate) el.animate([{ fill: "var(--accent)", fontWeight: 700 }, {}], { duration: 900, easing: "ease-out" });
            }
          });
        });
        svg.querySelectorAll("[data-e]").forEach((el) => {
          const [a, b] = el.dataset.e.split(">");
          if (edgeOn(st, a, b)) el.removeAttribute("data-hidden"); else el.setAttribute("data-hidden", "");
        });
        note.innerHTML = s.note || "";
        if (note.animate) note.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
        dots.forEach((d, j) => d.setAttribute("aria-current", String(j === k)));
        root.querySelectorAll(".sc-all li").forEach((li) => li.classList.toggle("on", +li.dataset.k === k));
        follow(s);
      }
      function sync() {
        const t = tl.time(), k = stepAt(t);
        apply(k);
        range.value = (k + Math.min(1, (t - starts[k]) / ((starts[k + 1] - starts[k]) || 1))).toFixed(2);
        if (tl.isActive()) playBtn.textContent = "❚❚ Pause";
        else if (t < total - 1e-3) playBtn.textContent = "▶ Play";
      }
      const go = (k) => { k = Math.max(0, Math.min(n - 1, k)); tl.pause(); tl.tweenFromTo(starts[k], starts[k + 1] - 0.01, { ease: "none", onComplete: sync }); apply(k); sync(); };
      root.querySelector(`#${id}-next`).onclick = () => go(stepAt(tl.time()) + (tl.time() > starts[0] || cur > 0 ? 1 : 0));
      root.querySelector(`#${id}-prev`).onclick = () => go(stepAt(tl.time()) - 1);
      root.querySelector(`#${id}-reset`).onclick = () => { tl.pause(0); sync(); };
      playBtn.onclick = () => { if (tl.isActive()) { tl.pause(); sync(); } else if (tl.time() >= total - 0.02) tl.restart(); else tl.play(); sync(); };
      range.oninput = () => { const v = +range.value, k = Math.min(n - 1, Math.floor(v)); tl.pause(starts[k] + (v - k) * (starts[k + 1] - starts[k])); sync(); };
      dots.forEach((d) => (d.onclick = () => go(+d.dataset.k)));
      root.querySelectorAll(".sc-all li").forEach((li) => (li.onclick = () => go(+li.dataset.k)));
      const SPEEDS = [1, 1.5, 0.6];
      speedBtn.onclick = () => { const i = (SPEEDS.indexOf(tl.timeScale()) + 1) % SPEEDS.length; tl.timeScale(SPEEDS[i]); speedBtn.textContent = SPEEDS[i] + "×"; };
      root.tabIndex = 0;
      root.onkeydown = (e) => {
        if (e.key === "ArrowRight") { root.querySelector(`#${id}-next`).click(); e.preventDefault(); }
        if (e.key === "ArrowLeft") { root.querySelector(`#${id}-prev`).click(); e.preventDefault(); }
        if (e.key === " ") { playBtn.click(); e.preventDefault(); }
      };
      // fixed caption height, so nothing below moves while it plays
      const lockNote = () => { if (!root.clientWidth) return; note.style.minHeight = ""; let h = 0; steps.forEach((s) => { note.innerHTML = s.note || ""; h = Math.max(h, note.getBoundingClientRect().height); }); note.style.minHeight = Math.ceil(h) + "px"; cur = -1; sync(); };
      tl.pause(0); sync(); lockNote();
      if (typeof ResizeObserver !== "undefined") { let w = root.clientWidth, t = null; new ResizeObserver(() => { if (root.clientWidth === w) return; w = root.clientWidth; clearTimeout(t); t = setTimeout(lockNote, 150); }).observe(root); }
      // play once by itself the first time it scrolls into view
      if (typeof IntersectionObserver !== "undefined") {
        const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting && e.intersectionRatio > 0.55)) { io.disconnect(); lockNote(); if (tl.time() === 0) tl.play(); } }, { threshold: [0.55] });
        io.observe(root);
      }
      if (typeof queueRoughen === "function") queueRoughen();
    }
  }

  /** Guided tour of a page (Driver.js). steps [{el, title, text}]; attach to a button. */
  function tour(btn, steps) {
    const b = typeof btn === "string" ? document.querySelector(btn) : btn;
    if (!b) return;
    b.addEventListener("click", () => {
      b.disabled = true;
      lib("driver").then(() => {
        const d = window.driver.js.driver({ showProgress: true, smoothScroll: !reduceMotion(), popoverClass: "ik-tour", nextBtnText: "Next →", prevBtnText: "← Back", doneBtnText: "Done",
          steps: steps.filter((s) => !s.el || document.querySelector(s.el)).map((s) => ({ element: s.el, popover: { title: s.title, description: s.text } })) });
        d.drive();
      }).catch(() => { b.textContent = "The tour needs an internet connection"; }).finally(() => { b.disabled = false; });
    });
  }

  /* ---------- page helpers: code highlighting (Python, TypeScript, Java), copy buttons, TOC, quiz ---------- */
  const SYNTAX = {
    py: {
      kw: /\b(def|return|if|elif|else|for|while|in|not|and|or|is|None|True|False|class|import|from|as|with|lambda|yield|break|continue|pass|try|except|finally|raise|global|nonlocal|self)\b/g,
      com: /(#[^\n]*)/g,
      str: /("""[\s\S]*?"""|'''[\s\S]*?'''|"[^"\n]*"|'[^'\n]*')/g,
    },
    ts: {
      kw: /\b(function|return|if|else|for|while|do|of|in|const|let|var|new|class|constructor|this|null|undefined|true|false|break|continue|private|public|readonly|static|typeof|instanceof|switch|case|default|throw|try|catch|finally|extends|implements|interface|type|as)\b/g,
      com: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
      str: /("[^"\n]*"|'[^'\n]*'|`[^`]*`)/g,
    },
    java: {
      kw: /\b(class|public|private|protected|static|final|void|int|long|double|float|boolean|char|byte|short|return|if|else|for|while|do|new|this|null|true|false|break|continue|switch|case|default|throw|throws|try|catch|finally|extends|implements|interface|var|import|instanceof|record)\b/g,
      com: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
      str: /("[^"\n]*"|'(?:\\.|[^'\\\n])')/g,
    },
  };
  function highlight(code, lang) {
    const S = SYNTAX[lang] || SYNTAX.py;
    const tokens = [];
    // Placeholders use Private-Use-Area characters (no digits/letters), so later
    // regexes (numbers, identifiers) can never match inside an already-highlighted token.
    const stash = (cls, s) => { tokens.push(`<span class="${cls}">${s}</span>`); return "\uE000" + String.fromCharCode(0xE100 + tokens.length - 1) + "\uE001"; };
    let s = esc(code);
    s = s.replace(S.com, (m) => stash("com", m));
    s = s.replace(S.str, (m) => stash("str", m));
    s = s.replace(S.kw, (m) => stash("kw", m));
    s = s.replace(/\b([A-Za-z_]\w*)(?=\()/g, (m) => stash("fn", m));
    s = s.replace(/\b(\d[\d_]*n?L?)\b/g, (m) => stash("num", m));
    return s.replace(/\uE000([\s\S])\uE001/g, (_, ch) => tokens[ch.charCodeAt(0) - 0xE100]);
  }
  const highlightPython = (code) => highlight(code, "py");

  /* ---------- traced step-through: replays a recorded run of a problem's solution ---------- */
  // data: {lang?, src:[lines], notes:{line:text}, input, output, values:[...], steps:[[line, depth, fn, {var: valueIdx}, retIdx?]], truncated}
  // lang is "py" (the default), "ts" or "java"; values are shown in that language's notation.
  const PTR = /^(i|j|k|l|r|lo|hi|mid|left|right|start|end|read|write|slow|fast|low|high|pos|i1|i2|j1|j2)$|idx|index|ptr|Idx$|Index$|Ptr$|^(left|right|start|end)_|^(left|right|start|end)[A-Z]|_(i|j)$/;
  const isScalar = (v) => v === null || typeof v !== "object" || v["~"] === "num" || v["~"] === "char";
  const fmtIn = (v, L) => {
    const py = L === "py";
    if (v === null) return py ? "None" : "null";
    if (typeof v === "boolean") return py ? (v ? "True" : "False") : String(v);
    if (typeof v === "string") return JSON.stringify(v);
    if (typeof v !== "object") return String(v);
    const t = v["~"], items = v.v, f = (x) => fmtIn(x, L);
    if (t === "num" || t === "obj") return String(items);
    if (t === "char") return `'${items}'`;
    if (t === "node") return `Node(${f(items)})`;
    if (t === "ll") return items.map(f).join(" → ") + (v.cycle ? " → …(cycle)" : py ? " → None" : " → null");
    if (t === "dict") {
      const arrow = L === "java" ? "=" : L === "ts" && v.t === "Map" ? " => " : ": ";
      const body = items.map(([k, x]) => `${f(k)}${arrow}${f(x)}`).join(", ");
      return (L === "ts" && v.t === "Map" ? "Map " : "") + "{" + body + "}";
    }
    const inner = items.map(f).join(", ") + (v.more ? `, …+${v.more}` : "");
    if (t === "set") return py ? (items.length ? "{" + inner + "}" : "set()") : L === "ts" ? "Set {" + inner + "}" : "[" + inner + "]";
    if (t === "tuple") return "(" + inner + ")";
    if (t === "deque") return py ? "deque([" + inner + "])" : "[" + inner + "]";
    return "[" + inner + "]";
  };
  function traceView(data, k) {
    const L = data.lang || "py";
    const fmt = (v) => fmtIn(v, L);
    const step = data.steps[k], prev = k > 0 ? data.steps[k - 1] : null;
    const [line, depth, fn, locals, stackIdx, ret] = step;
    const val = (name) => data.values[locals[name]];
    const changed = (name) => !prev || prev[1] !== depth || prev[3][name] !== locals[name];
    // code window: always 7 lines (slid inside the source near its ends), so its height never changes
    const WIN = 7, lo = Math.max(1, Math.min(line - 3, data.src.length - WIN + 1));
    let code = `<div class="trace-code">`;
    for (let n = lo; n < lo + WIN; n++) {
      code += n <= data.src.length
        ? `<div class="tl${n === line ? " cur" : ""}"><span class="ln">${n}</span>${highlight(data.src[n - 1] || " ", L)}</div>`
        : `<div class="tl"><span class="ln"></span> </div>`;
    }
    code += `</div>`;
    // pointer variables (small ints with index-like names)
    const ints = Object.keys(locals).filter((nm) => PTR.test(nm) && Number.isInteger(val(nm)));
    // pictures for containers
    let pics = "";
    const names = Object.keys(locals).sort((a, b) => (changed(b) ? 1 : 0) - (changed(a) ? 1 : 0));
    let count = 0;
    for (const nm of names) {
      if (count >= 4) break;
      const v = val(nm);
      if (isScalar(v) && typeof v !== "string") continue;
      let pic = "";
      if (typeof v === "string") {
        const ptrs = {};
        ints.forEach((p) => { const x = val(p); if (x >= 0 && x < v.length) ptrs[x] = ptrs[x] ? ptrs[x] + "," + p : p; });
        if (!Object.keys(ptrs).length || v.length > 40 || v.length < 2) continue;
        pic = array(v.split(""), { label: nm, ptrs, small: v.length > 14, hl: Object.fromEntries(Object.keys(ptrs).map((x) => [x, "active"])) });
      } else if ((v["~"] === "list" || v["~"] === "tuple" || v["~"] === "deque") && v.v.every(isScalar)) {
        const ptrs = {}, hl = {};
        if (v["~"] !== "deque") ints.forEach((p) => { const x = val(p); if (x >= 0 && x < v.v.length) { ptrs[x] = ptrs[x] ? ptrs[x] + "," + p : p; hl[x] = "active"; } });
        pic = array(v.v.map(fmt), { label: nm, ptrs, hl, small: v.v.length > 12 });
      } else if (v["~"] === "list" && v.v.length && v.v.every((row) => row && row["~"] === "list" && row.v.every(isScalar))) {
        const m = v.v.map((row) => row.v.map(fmt)), hl = {};
        const rn = ["r", "row", "i", "nr", "rr"].find((p) => p in locals && Number.isInteger(val(p))), cn = ["c", "col", "j", "nc", "cc"].find((p) => p in locals && Number.isInteger(val(p)));
        if (rn && cn) hl[val(rn) + "," + val(cn)] = "active";
        pic = `<div class="row-label" style="width:auto">${esc(nm)}</div>` + grid(m, { hl, small: true });
      } else if (v["~"] === "ll") {
        pic = list(v.v.map(fmt), { label: nm });
      } else if (["dict", "set", "list", "deque", "tuple"].includes(v["~"])) {
        const arrow = L === "java" ? "=" : L === "ts" && v.t === "Map" ? " => " : ": ";
        const items = v["~"] === "dict" ? v.v.map(([a, b]) => `${fmt(a)}${arrow}${fmt(b)}`) : v.v.map(fmt);
        const kind = v.t ? ` (${v.t})` : v["~"] === "set" ? " (set)" : v["~"] === "dict" ? " (dict)" : "";
        pic = chips(items.slice(0, 24), nm + kind, changed(nm) ? "warm" : "");
      } else continue;
      pics += `<div class="trace-pic${changed(nm) ? " changed" : ""}">${pic}</div>`;
      count++;
    }
    // variable table
    const rows = Object.keys(locals).map((nm) => `<span class="tv${changed(nm) ? " changed" : ""}"><b>${esc(nm)}</b> = ${esc(fmt(val(nm)))}</span>`).join("");
    const where = depth > 1 && stackIdx !== null && stackIdx !== undefined
      ? `<span class="idx">call stack: <code>${esc(data.values[stackIdx])}</code></span>`
      : `<span class="idx">in <code>${esc(fn)}()</code></span>`;
    const view = code + (pics ? `<div class="trace-pics">${pics}</div>` : "") + `<div class="trace-vars">${where}${rows}</div>`;
    const rv = ret !== undefined ? data.values[ret] : undefined;
    const isVoid = rv && rv["~"] === "obj" && rv.v === "void";
    let note = ret !== undefined ? (isVoid ? `<b>${esc(fn)}()</b> finishes` : `<b>${esc(fn)}()</b> returns <b>${esc(fmt(rv))}</b>`) : `<b>Line ${line}:</b> <code>${esc((data.src[line - 1] || "").trim())}</code>`;
    if (ret === undefined && data.notes[line]) note += ` — ${esc(data.notes[line])}`;
    if (k === data.steps.length - 1 && data.truncated) note += ` <span class="idx">(trace stops here: the full run is longer)</span>`;
    return { view, note };
  }
  function trace(target, data) {
    const frames = data.steps.map((_, k) => traceView(data, k));
    stepper(target, { title: "Step through the solution", sub: `Running on <code>${esc(data.input)}</code> → expected <code>${esc(data.output)}</code>. Each step is about to run the highlighted line; changed values are highlighted.`, frames, speed: 900, className: "trace" });
  }
  function bootTraces() {
    document.querySelectorAll(".trace-viz").forEach((el) => {
      const src = document.getElementById(el.id + "-data");
      if (!src) return;
      let built = false;
      // Built only once it can be seen: its problem is open and its language tab is selected.
      const det = el.closest("details");
      const build = () => {
        if (built || el.closest(".code-pane[hidden]") || (det && !det.open)) return;
        built = true;
        trace(el, JSON.parse(src.textContent));
      };
      el._build = build;
      if (det) det.addEventListener("toggle", build);
      build();
    });
  }

  /* ---------- solution language tabs: Python / TypeScript / Java ---------- */
  // Pages carry the other languages in a hidden <div class="lang-alts"> right after the Python solution
  // (and its player). The tabs are built here; the choice applies to every problem and is remembered.
  const LANG_NAME = { py: "Python", ts: "TypeScript", java: "Java" };
  function bootCodeTabs() {
    const groups = [];
    document.querySelectorAll(".lang-alts").forEach((alts) => {
      let el = alts.previousElementSibling, pyPre = null;
      const pyParts = [];
      while (el) {   // walk back over the Python player to the Python <pre>
        if (el.matches("pre") && el.querySelector("code.python")) { pyPre = el; break; }
        if (!el.matches(".trace-viz, script[type='application/json']")) break;
        pyParts.unshift(el);
        el = el.previousElementSibling;
      }
      if (!pyPre) return;
      const wrap = document.createElement("div");
      wrap.className = "code-tabs";
      const bar = document.createElement("div");
      bar.className = "code-tabbar";
      bar.setAttribute("role", "tablist");
      bar.setAttribute("aria-label", "Solution language");
      wrap.appendChild(bar);
      pyPre.parentNode.insertBefore(wrap, pyPre);
      const py = document.createElement("div");
      py.className = "code-pane";
      py.dataset.lang = "py";
      [pyPre, ...pyParts].forEach((n) => py.appendChild(n));
      const panes = { py };
      wrap.appendChild(py);
      alts.querySelectorAll(":scope > .lang-alt").forEach((a) => { a.classList.add("code-pane"); panes[a.dataset.lang] = a; wrap.appendChild(a); });
      alts.remove();
      Object.keys(panes).forEach((l) => {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "tab");
        b.dataset.lang = l;
        b.textContent = LANG_NAME[l] || l;
        bar.appendChild(b);
      });
      groups.push({ bar, panes });
    });
    if (!groups.length) return;
    const apply = (lang) => groups.forEach((g) => {
      const l = g.panes[lang] ? lang : "py";
      Object.entries(g.panes).forEach(([k, p]) => { p.hidden = k !== l; });
      g.bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.lang === l)));
      const tv = g.panes[l].querySelector(".trace-viz");
      if (tv && tv._build) tv._build();
    });
    let saved = "py";
    try { saved = localStorage.getItem("ik-code-lang") || "py"; } catch (e) { /* storage unavailable */ }
    groups.forEach((g) => g.bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      try { localStorage.setItem("ik-code-lang", b.dataset.lang); } catch (err) { /* storage unavailable */ }
      // other problems change height too: keep the clicked tab bar still on screen
      const before = g.bar.getBoundingClientRect().top;
      apply(b.dataset.lang);
      window.scrollBy(0, g.bar.getBoundingClientRect().top - before);
    }));
    apply(saved);
  }

  /* ---------- glossary: jargon gets a dotted underline and a short definition on hover / tap ---------- */
  // [term, other spellings, definition, track]. The first spelling is the glossary heading.
  // track: omitted = the coding pages; "ai" = the AI engineering pages (<body data-track="ai">);
  // "system-design" = the System design pages (<body data-track="system-design">);
  // "architecture" = the Software architecture pages (<body data-track="architecture">);
  // "behavioural" = the Behavioural interviews pages; "lld" = the Low-level design pages; "styles" = the Architecture styles pages;
  // "design-patterns" = the Design patterns pages; "ai-security" = the AI security pages.
  const GLOSSARY = [
    ["Adjacency list", ["adjacency lists"], "A graph stored as a dict or list of lists: graph[u] holds u's neighbours."],
    ["Amortised", ["amortized"], "Averaged over many operations. One call can be slow, but the total over n calls is still small: list.append is amortised O(1)."],
    ["Anagram", [], "The same letters in a different order, like \"listen\" and \"silent\"."],
    ["Backtracking", [], "Build an answer one choice at a time; when a choice leads nowhere, undo it and try the next one."],
    ["Base case", [], "The smallest input a recursive function answers directly, without calling itself. It is what stops the recursion."],
    ["BFS", ["breadth-first search"], "Breadth-first search: explore a graph level by level with a queue. Finds shortest paths when every step costs the same."],
    ["Big-O", ["time complexity"], "How the running time grows with the input size n. O(n): double n, double the time. O(n²): double n, four times the time."],
    ["Binary search", [], "Find a target in sorted data by checking the middle and throwing away half each step: O(log n)."],
    ["Binary search tree", ["BST"], "A binary tree where everything left of a node is smaller and everything right is larger, so an in-order walk is sorted."],
    ["Binary tree", [], "A tree where every node has at most two children, left and right. The top node is the root."],
    ["Bitmask", [], "An integer whose bits record which items are chosen: 0b101 means items 0 and 2."],
    ["Brute force", ["brute-force"], "The obvious solution that tries every possibility. Usually too slow, but the right place to start and then improve."],
    ["Call stack", [], "The stack of function calls still waiting to finish. Each recursive call adds a frame on top."],
    ["Combination", [], "A selection where order doesn't matter: {1, 2} and {2, 1} are the same combination."],
    ["Connected component", ["component"], "A group of nodes that can all reach each other. A graph with no edges has one component per node."],
    ["Contiguous", [], "Next to each other, with no gaps."],
    ["Cycle", [], "A path in a graph or linked list that comes back to where it started."],
    ["DAG", ["directed acyclic graph"], "Directed acyclic graph: one-way edges and no cycles, like course prerequisites."],
    ["Deque", [], "Double-ended queue: O(1) adding and removing at both ends. collections.deque in Python."],
    ["DFS", ["depth-first search"], "Depth-first search: follow one path as deep as it goes before backing up. Written with recursion or a stack."],
    ["Dijkstra's algorithm", ["Dijkstra"], "Shortest paths when edge weights are never negative: always expand the closest unvisited node next, using a heap."],
    ["Dummy node", ["dummy head", "sentinel"], "A fake extra node or value placed at the edge (like a dummy head before a list) so the first and last items need no special case."],
    ["Edge", [], "A connection between two nodes. Directed edges go one way; weighted edges have a cost."],
    ["Edge case", [], "An unusual input that often breaks code: empty input, one element, all values equal, negatives, huge numbers."],
    ["Greedy", [], "Take the locally best choice at every step and never undo it. Only correct when you can argue it never hurts."],
    ["Hash map", ["hash table"], "Stores key → value pairs with O(1) average lookup, insert and delete. Python's dict."],
    ["Hash set", [], "Stores unique values with O(1) average membership tests. Python's set."],
    ["Heap", ["min-heap", "max-heap", "priority queue"], "Gives the smallest item in O(1) and adds or removes in O(log n). Python's heapq is a min-heap; store negatives for a max-heap."],
    ["Immutable", [], "Can't be changed after it's created. Python strings and tuples are immutable, so s += c builds a whole new string."],
    ["In-degree", ["indegree"], "How many edges point into a node, e.g. how many prerequisites a course still has."],
    ["In-place", [], "Changing the input itself instead of building a copy, so the extra memory is O(1)."],
    ["Interval", [], "A range with a start and an end, like [2, 5]."],
    ["Invariant", [], "A fact your loop keeps true at every step, e.g. \"everything left of i is already processed\". It's how you know the code is right."],
    ["Leaf", ["leaf node"], "A tree node with no children."],
    ["Lexicographic", ["lexicographically", "lexicographical"], "Dictionary order: compare character by character, the way words are sorted in a dictionary."],
    ["Linked list", [], "Nodes that each hold a value and a pointer to the next node. Cheap to insert or remove, but no jumping straight to index i."],
    ["Memoization", ["memoisation", "memoize", "memoise", "memoized", "memoised"], "Caching a function's answer for each input so repeated calls are instant (@cache in Python). Top-down dynamic programming."],
    ["Minimum spanning tree", ["MST"], "The cheapest set of edges that connects every node without making a cycle."],
    ["Modulo", [], "The remainder after division: 17 % 5 = 2. \"Return it modulo 10⁹+7\" just keeps huge answers small."],
    ["Monotonic", [], "Only ever moving one way: always increasing, or always decreasing."],
    ["Node", [], "One element of a linked list, tree or graph."],
    ["Off-by-one", [], "A bug where a loop or index goes one step too far or stops one step short."],
    ["Overlapping subproblems", ["subproblem"], "Smaller versions of the same problem that get solved again and again. That repetition is what dynamic programming removes."],
    ["Palindrome", [], "Reads the same forwards and backwards, like \"racecar\"."],
    ["Permutation", [], "An ordering of all the items. [1, 2, 3] has 6 permutations."],
    ["Pointer", [], "A variable that marks a position, like an index i or a reference to a node. Moving pointers avoids restarting loops."],
    ["Prefix sum", [], "A running total: prefix[i] is the sum of the first i values, so any range sum is prefix[r] − prefix[l]."],
    ["Pruning", [], "Skipping parts of a search that can't lead to a valid or better answer."],
    ["Queue", [], "First in, first out, like a line at a shop. Use collections.deque: append to join, popleft to leave."],
    ["Recursion", ["recursive", "recursively"], "A function that calls itself on a smaller version of the same problem until it reaches a base case."],
    ["Segment tree", ["Fenwick tree", "binary indexed tree"], "A tree built over an array that answers range questions (like range sums) and handles updates, both in O(log n)."],
    ["Sliding window", [], "A range [left, right] that moves along an array: grow on the right, shrink on the left, never start over."],
    ["Space complexity", [], "How much extra memory the solution needs as n grows, not counting the input itself."],
    ["Stack", [], "Last in, first out, like a pile of plates. A Python list with append and pop."],
    ["Subarray", ["substring"], "A contiguous slice: [2, 3] is a subarray of [1, 2, 3, 4], but [1, 3] is not."],
    ["Subsequence", [], "Items kept in their original order, with gaps allowed: [1, 3] is a subsequence of [1, 2, 3, 4]."],
    ["Subtree", [], "A node together with everything below it."],
    ["Topological sort", ["topological order"], "An order of a directed graph's nodes in which every edge points forward, like taking courses after their prerequisites."],
    ["Trie", ["prefix tree"], "A tree of characters where each path from the root spells a prefix. Fast for \"does any word start with…\" questions."],
    ["Union-find", ["disjoint set", "DSU"], "Tracks groups that only ever merge: find(x) names x's group, union(a, b) merges two groups. Nearly O(1) each."],
    ["XOR", [], "Bitwise \"exclusive or\": a bit is 1 when the two bits differ. x ^ x = 0 and x ^ 0 = x, so equal values cancel."],
    // ----- AI engineering track -----
    ["Token", ["tokens"], "A chunk of text a model reads or writes: a word, part of a word, or punctuation. Prices, speed and limits are all counted in tokens.", "ai"],
    ["Tokenizer", [], "The fixed lookup that splits text into tokens and back. Each model family has its own, so the same text can be a different number of tokens.", "ai"],
    ["Large language model", ["LLM"], "A neural network trained on huge amounts of text to predict the next token. ChatGPT, Claude and Gemini are built on them.", "ai"],
    ["Next-token prediction", [], "What an LLM does at every step: score every possible next token, pick one, append it, and repeat.", "ai"],
    ["Temperature", [], "A setting that controls randomness when picking the next token: low = predictable, high = more varied.", "ai"],
    ["Sampling", [], "Choosing the next token from the model's probabilities instead of always taking the top one. It's why answers vary between runs.", "ai"],
    ["Context window", ["context windows"], "The maximum amount of text (in tokens) a model can see at once: instructions, conversation, files and tool results together.", "ai"],
    ["Context rot", [], "The measured drop in a model's accuracy as its input gets longer, well before the context window is full.", "ai"],
    ["Compaction", [], "Replacing a long conversation with a short summary so the work can continue with free context space.", "ai"],
    ["Context engineering", [], "Deciding exactly what goes into the context window (instructions, files, tools, history) so the model has what it needs and nothing else.", "ai"],
    ["System prompt", [], "Instructions placed before the conversation that set the model's role and rules for the whole session.", "ai"],
    ["Prompt", ["prompts"], "The text you send to a model: your request plus any instructions and data that go with it.", "ai"],
    ["Pretraining", ["pre-training"], "The first, biggest training stage: the model learns language and facts by predicting the next token across a huge text collection.", "ai"],
    ["Post-training", ["fine-tuning"], "Training after pretraining that turns a text predictor into a helpful assistant: worked examples, human feedback and reinforcement learning.", "ai"],
    ["RLHF", ["reinforcement learning from human feedback"], "Reinforcement learning from human feedback: people rank answers and the model is trained to prefer the higher-ranked ones.", "ai"],
    ["Weights", ["parameters"], "The billions of numbers inside a model, set during training. They are its long-term 'memory'; your chat doesn't change them.", "ai"],
    ["Knowledge cutoff", ["training cutoff"], "The date the model's training data ends. It knows nothing after it unless you give it that information.", "ai"],
    ["Hallucination", ["hallucinate"], "A fluent, confident answer that is wrong or made up. It happens because the model produces what is plausible, not what is checked.", "ai"],
    ["Grounding", ["grounded"], "Giving the model real sources (documents, search results, tool output) and asking it to answer from them, so answers can be checked.", "ai"],
    ["Inference", [], "Running a trained model to get an answer. Every API call is inference; training is the expensive part done beforehand.", "ai"],
    ["Reasoning tokens", ["thinking tokens"], "Tokens a model writes while 'thinking' before its final answer. You usually pay for them at the output price, even when you don't see them.", "ai"],
    ["Effort", ["reasoning effort", "thinking level"], "A setting for how much a model may think before answering: more effort is slower and costs more, but helps on hard problems.", "ai"],
    ["Model tier", ["model tiers"], "The size class of a model in a family: small and fast, balanced, or frontier. Picking the tier is mostly a cost and speed decision.", "ai"],
    ["Frontier model", ["frontier models"], "A vendor's most capable (and most expensive) model at the time.", "ai"],
    ["Latency", [], "How long you wait for a response. Longer prompts, longer answers and more thinking all add latency.", "ai"],
    ["Prompt caching", ["cache read", "cached input"], "Reusing the processed start of a prompt that hasn't changed, billed at a fraction of the normal input price.", "ai"],
    ["Batch API", ["batch mode"], "Sending many requests to be processed within hours instead of seconds, usually at half price.", "ai"],
    ["Multimodal", [], "Able to take more than text as input, such as images, audio or PDFs.", "ai"],
    ["Embedding", ["embeddings"], "A list of numbers that represents the meaning of a piece of text, so similar meanings end up close together.", "ai"],
    ["RAG", ["retrieval-augmented generation"], "Retrieval-augmented generation: search your documents first, then give the best matches to the model to answer from.", "ai"],
    ["Tool call", ["tool calls", "function calling", "tool use"], "The model asking the program around it to run something (read a file, search, call an API) and send back the result.", "ai"],
    ["Spec-driven development", ["SDD", "spec-driven"], "Writing a structured specification (what and why, with testable acceptance criteria) before an AI agent writes code, and using it as the source of truth.", "ai"],
    ["Auto-merge", ["auto-merged", "automerge"], "A pull request merging without a person approving it, once every required check passes; usually allowed only for a low-risk tier of changes.", "ai"],
    ["Risk tier", ["risk tiers"], "A label such as low or high, computed by rules from what a change touches (paths, size, kind), that decides whether a person must approve it.", "ai"],
    ["Merge queue", ["merge queues", "merge train"], "A queue that merges approved pull requests one at a time, re-testing each on top of the latest main so two green changes can't combine into a broken main.", "ai"],
    ["Required status check", ["required check", "required checks"], "A CI job that must pass before a pull request can merge; the portable way to make any AI reviewer a real gate.", "ai"],
    ["Harness engineering", ["agent harness", "coding agent harness"], "Building everything around a coding agent except the model: guides that steer it before it writes and sensors that let it correct itself after.", "ai"],
    ["Feedback sensor", ["feedback sensors"], "A check that runs after an agent acts (compiler, linter, tests, AI review) and feeds failures back so the agent can fix them itself.", "ai"],
    ["Mutation testing", ["mutants", "mutant"], "Making small deliberate bugs in code and checking that some test fails for each; it shows tests that pass whatever the code does.", "ai"],
    ["Instruction bloat", ["agent instruction bloat"], "Agent instruction files that grow until rules conflict and important ones get missed; fixed by trimming, sensors and skills.", "ai"],
    ["Background agent", ["background agents", "cloud agent", "cloud agents"], "A coding agent that works on a task without you watching each step, often on a remote machine, and hands back a pull request.", "ai"],
    ["Git worktree", ["git worktrees", "worktree", "worktrees"], "An extra working folder for the same git repository, on its own branch, so several agents (or people) can work at once without overwriting each other's files.", "ai"],
    ["Task brief", ["task briefs"], "The written instructions for a background agent: goal, context, constraints, how to know it is done, and what to do when unsure.", "ai"],
    ["Multi-agent system", ["multi-agent", "multi-agent systems"], "Work split across several model instances, each with its own context window: subagents, an agent team, or a swarm.", "ai"],
    ["Agent team", ["agent teams", "team of agents", "team of coding agents"], "A lead agent plus a few role-based teammates that share a task list and can message each other, each in its own context window.", "ai"],
    ["Agent swarm", ["coding agent swarms", "agent swarms"], "Dozens to hundreds of agents on one problem, with AI deciding how many and which roles; costly and still immature.", "ai"],
    ["A2A", ["Agent2Agent", "Agent2Agent protocol"], "An open protocol (Linux Foundation) for agents from different systems to find each other and hand off tasks without seeing each other's internals; MCP connects an agent to tools, A2A to other agents.", "ai"],
    ["Agent Card", ["agent cards"], "In A2A, a JSON description of an agent: its identity, endpoint, skills and authentication, used by other agents to find and call it.", "ai"],
    ["Cognitive debt", ["codebase cognitive debt"], "The growing gap between a system and its team's shared understanding of how and why it works; it lives in people's heads, not in the code.", "ai"],
    ["DORA metrics", ["DORA"], "Software delivery measures from the DORA research programme: change lead time, deployment frequency, change failure rate, time to restore and, newer, rework rate.", "ai"],
    ["Rework rate", [], "The share of delivery effort spent on unplanned fixes to work already considered done; DORA's newer fifth metric and an early warning for unchecked AI-assisted work.", "ai"],
    ["Shadow IT", ["AI-accelerated shadow IT"], "Software and workflows people build or adopt outside the IT department's knowledge; AI tools make it much easier to create.", "ai"],
    ["Monorepo", ["monorepos", "mono repo", "mono-repo"], "One repository holding many projects (services, apps, libraries), so a change across them can land as one pull request.", "ai"],
    ["Polyrepo", ["polyrepos", "multi-repo"], "One repository per service, app or library; each has its own CI, releases and permissions.", "ai"],
    ["Bazel", [], "An open-source, multi-language build system with hermetic, cached builds and a queryable dependency graph, declared in BUILD files.", "ai"],
    ["Buck2", [], "Meta's open-source build system (a Rust rewrite of Buck), built for very large multi-language monorepos with remote execution.", "ai"],
    ["Hermetic build", ["hermetic builds", "hermetic"], "A build that depends only on declared inputs, run in a sandbox, so it gives the same result on any machine.", "ai"],
    ["BPE", ["byte-pair encoding", "byte pair encoding", "byte-level BPE"], "Byte-pair encoding: builds a tokenizer by starting from bytes and repeatedly merging the most frequent neighbouring pair into a new token.", "ai"],
    ["Vocabulary", ["vocab"], "The fixed list of every token a model knows, each with an ID; for example 201,088 tokens for gpt-oss and 128K for Llama 3.", "ai"],
    ["Token ID", ["token IDs"], "A token's number in the vocabulary: the only thing the model actually receives from the tokenizer.", "ai"],
    ["Special token", ["special tokens", "control tokens"], "A reserved token that marks structure, such as the start of a message, the speaker or a tool call; it can't be produced from ordinary text.", "ai"],
    ["Chat template", ["chat templates"], "The rules that flatten a list of chat messages into one token sequence, wrapping each message in the model's special tokens.", "ai"],
    ["Parameter", ["parameters", "model parameters"], "A number a model learned in training (mostly weights in its matrices); fixed once training ends. gpt-oss-120b has 117 billion.", "ai"],
    ["Transformer", ["transformers"], "The neural-network design behind modern LLMs (2017): layers of attention and feed-forward networks that refine each token's vector.", "ai"],
    ["Attention", ["self-attention", "multi-head attention"], "The step where each token gathers information from earlier tokens, weighting them by how relevant their keys are to its query.", "ai"],
    ["Logit", ["logits"], "The model's raw score for one vocabulary token as the next token; softmax turns all the scores into probabilities.", "ai"],
    ["Softmax", [], "Turns a list of scores into probabilities that add up to 1, giving higher scores much larger shares.", "ai"],
    ["Mixture of experts", ["MoE"], "A design where each layer has many expert networks and a router sends each token to a few of them, so only part of the model runs per token.", "ai"],
    ["Forward pass", ["forward passes"], "One run of the input through all the model's layers, producing scores for the next token; generation does one per output token.", "ai"],
    ["Top-p", ["nucleus sampling", "top_p"], "Sampling only from the most likely tokens whose probabilities add up to p, cutting off the unlikely tail.", "ai"],
    ["KV cache", [], "The keys and values attention keeps for every earlier token, per layer, so they aren't recomputed for each new token; it uses GPU memory per token per conversation.", "ai"],
    ["Prefill", [], "The first phase of generation: the whole prompt goes through the model in one parallel pass and fills the KV cache.", "ai"],
    ["Quantization", ["quantized", "quantize"], "Storing weights with fewer bits (8-bit or 4-bit instead of 16-bit) to save memory and cost, usually with a small quality loss.", "ai"],
    ["Base model", ["base models"], "A model straight out of pretraining: it knows a lot but only continues text; it doesn't follow instructions until post-trained.", "ai"],
    ["SFT", ["supervised fine-tuning", "instruction tuning"], "Supervised fine-tuning: training a pretrained model on example conversations so it answers as an assistant in the right format.", "ai"],
    ["DPO", ["direct preference optimization"], "Direct preference optimization: preference tuning on pairs of better and worse answers with a simple loss, without a reward model or RL loop.", "ai"],
    ["GRPO", ["group relative policy optimization"], "The reinforcement-learning method behind DeepSeek-R1: sample a group of answers, score them, and push the model towards the above-average ones.", "ai"],
    ["Gradient descent", ["backpropagation"], "How training changes weights: compute which direction lowers the loss for every weight (backpropagation), then move each a tiny step that way.", "ai"],
    ["Cross-entropy loss", ["cross-entropy", "loss function"], "A number measuring how wrong the model's prediction was; for next-token prediction, minus the log of the probability it gave the real next token.", "ai"],
    ["Distillation", ["distilled"], "Training a smaller model on a larger model's outputs, including its reasoning, to pass on its abilities more cheaply.", "ai"],
    ["EARS", ["Easy Approach to Requirements Syntax"], "A way to write testable requirements with five patterns: always, WHEN (event), WHILE (state), WHERE (optional feature) and IF … THEN (unwanted behaviour).", "ai"],
    ["Agent", ["agents", "agentic"], "A model in a loop: plan, call a tool, read the result, decide the next step, until the task is done.", "ai"],
    ["MCP", ["Model Context Protocol"], "Model Context Protocol: an open standard for plugging tools and data sources into any AI app or agent.", "ai"],
    ["AGENTS.md", [], "An open-standard Markdown file in a repo that tells coding agents its commands, layout and rules.", "ai"],
    ["Agent Skills", ["SKILL.md"], "An open standard for packaging task know-how as a folder with a SKILL.md file, loaded only when a task needs it.", "ai"],
    ["Subagent", ["subagents"], "A helper agent with its own fresh context, given one sub-task, that reports back only a summary.", "ai"],
    ["Eval", ["evals"], "A repeatable test set for an AI feature: inputs plus a way to judge the outputs, run whenever the prompt or model changes.", "ai"],
    ["Benchmark", ["benchmarks"], "A public test set used to compare models. Useful for shortlisting, but your own evals decide.", "ai"],
    ["Prompt injection", [], "Instructions hidden in content the model reads (a web page, file or email) that hijack it into doing something you didn't ask.", "ai"],
    ["API", ["APIs"], "Application programming interface: how a program calls a service. Model APIs take your prompt and return the model's reply.", "ai"],
    ["LLM-as-judge", ["LLM judge", "model-based grader"], "Using a model, with a precise pass/fail rubric, to grade another model's outputs. It must be checked against human labels first.", "ai"],
    ["Error analysis", [], "Reading real outputs one by one, noting what went wrong, and grouping the notes into failure types. The first step of any eval.", "ai"],
    ["Lethal trifecta", [], "Private data + untrusted content + a way to send data out. An agent with all three can be tricked into leaking; remove one.", "ai"],
    ["Sandbox", ["sandboxed", "sandboxing"], "An operating-system boundary around the commands an agent runs, limiting which files and network hosts they can reach.", "ai"],
    ["Trace", ["traces", "tracing"], "The recorded steps of one request or agent run: each model call and tool call, with inputs, outputs, tokens, cost and time.", "ai"],
    ["OpenTelemetry", ["OTel"], "The open standard for traces, metrics and logs. Its GenAI conventions name fields such as the model and token counts.", "ai"],
    ["Model routing", ["router"], "Sending each request to the cheapest model that handles it well, and only the hard ones to a stronger model.", "ai"],
    ["Time to first token", ["TTFT"], "How long until the first words of a reply arrive. With streaming, it's the delay a user actually feels.", "ai"],
    ["Golden set", ["golden sets"], "A fixed set of real inputs with known correct outputs, run on every change to a prompt, model or retriever.", "ai"],
    ["Confidence interval", ["confidence intervals", "95% interval", "95% CI"], "The range a true pass rate probably lies in, given how many cases you tested. Report it with every eval number.", "ai"],
    ["Paired comparison", ["paired comparisons", "paired test"], "Running two versions on the same cases and counting what each fixed and broke. Much more sensitive than comparing overall rates.", "ai"],
    ["Model card", ["model cards"], "A model's documentation: intended uses, limits, training data summary, evaluation results and licence.", "ai"],
    ["Open-weight model", ["open-weight models", "open weights"], "A model whose weights are published, so you can run and fine-tune it yourself, under its licence's terms.", "ai"],
    ["Recall@k", ["recall@5", "recall@10"], "The share of test questions whose answering passage is among the top k retrieved results.", "ai"],
    ["Shadow release", ["shadow", "shadow mode"], "Running a new version on real traffic without showing its output, to compare it with the current one safely.", "ai"],
    ["LoRA", ["QLoRA"], "Low-rank adaptation: fine-tuning small adapter matrices instead of all of a model's weights, which is much cheaper.", "ai"],
    ["Computer use", [], "An agent that operates a computer from screenshots, returning clicks and keystrokes. Slow, error-prone, and best kept in a sandbox.", "ai"],
    ["Voice agent", ["voice agents"], "An agent you talk to: speech-to-text, a model and text-to-speech in a pipeline, or one realtime speech model.", "ai"],
    ["Client", ["clients"], "The program that starts a request: a browser, a phone app, or another service calling yours.", "system-design"],
    ["Server", ["servers"], "A program (and the machine it runs on) that waits for requests and answers them.", "system-design"],
    ["DNS", ["domain name system"], "The internet's phone book: turns a name like example.com into the IP address of a server.", "system-design"],
    ["IP address", ["IP addresses"], "The number that identifies a machine on a network, like a postal address for packets.", "system-design"],
    ["TCP", [], "The transport protocol that gives a reliable, ordered stream of bytes between two machines. Most web traffic runs on it.", "system-design"],
    ["TLS", ["HTTPS"], "The encryption layer that keeps traffic private and proves the server's identity. HTTPS is HTTP over TLS.", "system-design"],
    ["HTTP", [], "The request/response protocol of the web: a method (GET, POST…), a path, headers and an optional body; the server replies with a status code.", "system-design"],
    ["Base62", ["base-62"], "Writing numbers with 62 symbols (0–9, a–z, A–Z) instead of 10, so they take fewer characters: 3.5 trillion fits in 7.", "system-design"],
    ["Cache-aside", [], "The app checks the cache first; on a miss it reads the database and stores the answer in the cache for next time.", "system-design"],
    ["Zipf distribution", ["Zipf", "Zipfian"], "A pattern where a few items get most of the traffic: the 2nd most popular gets about half as much as the 1st, the 3rd a third, and so on.", "system-design"],
    ["Idempotency key", ["Idempotency-Key", "idempotency keys"], "A unique ID the client sends with a request, so a retry is recognised as a repeat and gets the first answer instead of doing the work twice.", "system-design"],
    ["Birthday problem", ["birthday paradox", "birthday bound"], "Random picks repeat far sooner than intuition says: among 23 people two probably share a birthday; among N possible values, expect a repeat after about √N picks.", "system-design"],
    ["Kafka", ["Apache Kafka"], "A durable, append-only log: producers write events to it and consumers read them at their own pace, so it soaks up bursts.", "system-design"],
    ["Redis", [], "An in-memory key-value store used as a cache, counter or queue; it answers in well under a millisecond.", "system-design"],
    ["Key-value store", ["key-value stores", "KV store"], "A database that stores each value under a key and finds it only by that key, like a giant dictionary; easy to spread across many machines.", "system-design"],
    ["Feistel network", ["Feistel cipher", "Feistel"], "A reversible way to scramble fixed-size numbers in a few keyed rounds; it turns 1, 2, 3 into random-looking values that never collide.", "system-design"],
    ["Format-preserving encryption", [], "Encryption whose output has the same shape as its input, such as a 40-bit number in and a 40-bit number out (NIST FF1, FF3-1).", "system-design"],
    ["Request collapsing", ["request coalescing", "singleflight"], "When many requests miss the cache for the same key at once, only one goes to the backend and the rest wait for its answer.", "system-design"],
    ["Negative caching", [], "Caching “not found” answers for a short time, so repeated lookups of missing keys don't all reach the database.", "system-design"],
    ["Cache hit ratio", ["cache hit rate", "hit ratio"], "The share of requests a cache answers by itself; 95% means only 1 request in 20 reaches the database.", "system-design"],
    ["Last-writer-wins", ["last writer wins", "LWW"], "A conflict rule: when two copies are written at once, the later write silently replaces the earlier one.", "system-design"],
    ["Registry lock", [], "A setting at the domain registry that stops a domain being changed or transferred without manual checks.", "system-design"],
    ["Round-trip time", ["RTT", "round trip"], "The time for a message to reach the other side and a reply to come back. Every handshake costs at least one.", "system-design"],
    ["Latency", ["latencies"], "How long one request takes, from sending it to getting the answer. Measured in milliseconds.", "system-design"],
    ["Throughput", [], "How much work a system finishes per second: requests per second, messages per second, megabytes per second.", "system-design"],
    ["Bandwidth", [], "The maximum data a link can carry per second, like the width of a pipe. Different from latency, which is how long the pipe is.", "system-design"],
    ["Percentile", ["percentiles", "p50", "p95", "p99", "p999"], "p99 = 99% of requests are faster than this value. Percentiles show the slow tail that an average hides.", "system-design"],
    ["Tail latency", [], "The latency of the slowest requests (p99 and beyond). It's what your unluckiest users feel, and fan-out makes it common.", "system-design"],
    ["QPS", ["RPS", "requests per second", "queries per second"], "Requests (or queries) per second: the standard unit of load on a service.", "system-design"],
    ["Load balancer", ["load balancers"], "A component that spreads incoming requests across several servers and stops sending to ones that fail health checks.", "system-design"],
    ["CDN", ["content delivery network"], "A network of servers close to users that keeps copies of content (images, video, pages), so requests don't travel to your origin.", "system-design"],
    ["Cache", ["caches", "caching"], "A fast store holding copies of data that is expensive to fetch or compute, so repeat reads are quick.", "system-design"],
    ["Database", ["databases"], "The system that stores your data durably and answers queries about it. Usually the source of truth.", "system-design"],
    ["Message queue", ["message queues"], "A buffer where producers drop work and consumers pick it up later, so the two don't have to run at the same speed.", "system-design"],
    ["Stateless", [], "A server that keeps no per-user data between requests, so any copy can answer any request. The key to scaling out.", "system-design"],
    ["Horizontal scaling", ["scale out", "scaling out"], "Adding more machines and spreading the load. Opposite of vertical scaling, which means a bigger machine.", "system-design"],
    ["Vertical scaling", ["scale up", "scaling up"], "Moving to a bigger machine (more CPU, memory, disk). Simple, but there is a ceiling and one box is one failure.", "system-design"],
    ["Replica", ["replicas", "replication"], "A copy of data kept on another machine, for surviving failures and for serving more reads.", "system-design"],
    ["Shard", ["shards", "sharding"], "One piece of a dataset that has been split across machines, each holding part of the rows.", "system-design"],
    ["Availability", [], "The fraction of time a system answers correctly, often written in nines: 99.9% allows about 8.8 hours of downtime a year.", "system-design"],
    ["Durability", [], "The promise that data you were told is saved won't be lost, even when disks or machines fail.", "system-design"],
    ["Single point of failure", ["SPOF"], "One component whose failure takes the whole system down, because nothing else can do its job.", "system-design"],
    ["Redundancy", ["redundant"], "Running spare copies of a component so that one can fail without an outage.", "system-design"],
    ["Failover", [], "Switching traffic from a failed component to its standby, automatically or by hand.", "system-design"],
    ["SLI", ["service level indicator"], "A measured number that describes service health, such as the share of requests answered in under 300 ms.", "system-design"],
    ["SLO", ["SLOs", "service level objective"], "Your target for an SLI over a period, such as 99.9% of requests succeed each 30 days.", "system-design"],
    ["SLA", ["service level agreement"], "A contract with customers that promises a level of service and says what happens (usually credits) if you miss it.", "system-design"],
    ["Error budget", ["error budgets"], "The failures your SLO still allows. A 99.9% SLO leaves a 0.1% budget to spend on deploys, experiments and bad luck.", "system-design"],
    ["Availability zone", ["availability zones", "AZ", "AZs"], "One or more data centres in a cloud region with separate power and networking, so they rarely fail together.", "system-design"],
    ["Daily active users", ["DAU", "monthly active users", "MAU"], "How many distinct people use a product in a day (DAU) or a month (MAU): the usual starting number for an estimate.", "system-design"],
    ["Back-of-the-envelope estimate", ["back-of-the-envelope"], "A quick calculation with rounded numbers to see whether a design is in the right ballpark.", "system-design"],
    ["Little's Law", [], "Items in a system = arrival rate × time each spends inside. Ties together concurrency, throughput and latency.", "system-design"],
    ["Utilization", [], "The fraction of time a resource is busy. As it nears 100%, queues and waiting time grow very fast.", "system-design"],
    ["Functional requirement", ["functional requirements"], "What the system must do for users, such as “users can shorten a link”.", "system-design"],
    ["Non-functional requirement", ["non-functional requirements", "NFR", "NFRs"], "How well it must do it: latency, availability, scale, consistency, durability, security.", "system-design"],
    ["API", ["APIs"], "The contract a service offers: which requests it accepts and what it returns.", "system-design"],
    ["Idempotent", ["idempotency"], "An operation you can safely repeat: doing it twice has the same effect as once. Essential for retries.", "system-design"],
    ["Strong consistency", ["eventual consistency", "eventually consistent", "strongly consistent"], "Strong: every read sees the latest write. Eventual: replicas may lag briefly, but they converge.", "system-design"],
    ["Trade-off", ["trade-offs"], "Gaining one property by giving up another, such as speed for freshness. Every design decision is one.", "system-design"],
    ["Timeout", ["timeouts"], "The longest a caller will wait for a response before giving up and freeing its resources.", "system-design"],
    ["Exponential backoff", ["backoff"], "Waiting longer after each failed attempt (100 ms, 200, 400…) so retries thin out.", "system-design"],
    ["Jitter", [], "Randomness added to retry delays so many clients don't retry at the same moments.", "system-design"],
    ["Retry budget", [], "A cap on retries as a share of normal traffic, so retries can't multiply load during an outage.", "system-design"],
    ["Circuit breaker", ["circuit breakers"], "A guard that stops calling a failing dependency for a while, failing fast instead, then tests recovery.", "system-design"],
    ["Bulkhead", ["bulkheads"], "Separate resource pools per dependency, so one slow dependency can't exhaust everything.", "system-design"],
    ["Rate limiting", ["rate limit", "rate limits", "rate limiter"], "Capping how many requests a client may make in a period, usually answering 429 beyond it.", "system-design"],
    ["Token bucket", [], "A rate limiter that allows bursts up to a bucket size and refills at a steady rate.", "system-design"],
    ["Load shedding", [], "Rejecting some work early when overloaded so the rest still succeeds.", "system-design"],
    ["Graceful degradation", ["degrade gracefully"], "Serving a reduced but useful response when part of the system is unavailable.", "system-design"],
    ["Cascading failure", ["cascading failures"], "One failing component overloading the next, and so on, until much of the system is down.", "system-design"],
    ["Metastable failure", [], "A system stuck in overload after the original cause is gone, kept there by retries and wasted work.", "system-design"],
    ["Chaos engineering", [], "Deliberately injecting failures, carefully, to prove the system copes.", "system-design"],
    ["Span", ["spans"], "One timed step in a trace, such as a service handling a request or a database query.", "system-design"],
    ["Burn rate", ["burn rates"], "How fast the error budget is being used, relative to spending it exactly over the SLO period.", "system-design"],
    ["Cardinality", [], "The number of distinct label combinations a metric has; each is a separate time series.", "system-design"],
    ["RED method", ["RED"], "Per-service metrics: rate, errors and duration.", "system-design"],
    ["USE method", [], "Per-resource metrics: utilization, saturation and errors.", "system-design"],
    ["Authentication", ["AuthN"], "Proving who a user or service is.", "system-design"],
    ["Authorization", ["AuthZ"], "Deciding what an authenticated user or service may do with a specific resource.", "system-design"],
    ["JWT", ["JWTs", "JSON Web Token"], "A signed token carrying claims (user, roles, expiry) that services can verify without a database lookup.", "system-design"],
    ["OAuth 2.0", ["OAuth"], "A standard for granting an app limited access on a user's behalf without sharing their password.", "system-design"],
    ["OpenID Connect", ["OIDC"], "An identity layer on top of OAuth 2.0, behind “Sign in with…” and single sign-on.", "system-design"],
    ["PKCE", [], "Proof Key for Code Exchange: ties an OAuth authorization code to the app that requested it.", "system-design"],
    ["RBAC", ["role-based access control"], "Permissions granted to roles, and roles granted to users.", "system-design"],
    ["Mutual TLS", ["mTLS"], "TLS where both sides present certificates, so services authenticate each other.", "system-design"],
    ["Secrets manager", ["secrets management"], "A service that stores, rotates and hands out credentials at run time, such as Vault.", "system-design"],
    ["KMS", ["key management service", "envelope encryption"], "A service that holds encryption keys and performs operations with them, so keys never leave it.", "system-design"],
    ["Row-level security", ["RLS"], "Database policies that limit which rows each user or tenant can see, enforced by the database itself.", "system-design"],
    ["Multi-tenancy", ["multi-tenant", "tenant", "tenants"], "Serving many customers (tenants) from shared infrastructure while keeping their data separate.", "system-design"],
    ["Prompt injection", [], "Instructions hidden in content an AI model reads, which can make it act against the user or system.", "system-design"],
    ["Container", ["containers"], "A packaged app with its dependencies that runs the same way everywhere.", "system-design"],
    ["Kubernetes", [], "The common platform for running, scaling and updating containers across a cluster of machines.", "system-design"],
    ["Infrastructure as code", ["IaC"], "Defining servers, networks and permissions in versioned files instead of by hand.", "system-design"],
    ["Canary release", ["canary", "canaries"], "Releasing a new version to a small share of traffic first, and rolling back automatically if metrics degrade.", "system-design"],
    ["Blue-green deployment", ["blue-green"], "Running the new version beside the old and switching traffic in one step, with instant switch-back.", "system-design"],
    ["Feature flag", ["feature flags", "feature toggle"], "A runtime switch that turns code paths on or off without a deploy.", "system-design"],
    ["RPO", ["recovery point objective"], "How much data (measured in time) you can afford to lose in a disaster.", "system-design"],
    ["RTO", ["recovery time objective"], "How long you can afford to be down before service is restored.", "system-design"],
    ["Active-active", [], "Several regions serving traffic at the same time, each able to take over for the others.", "system-design"],
    ["Monolith", ["monoliths", "modular monolith"], "An application deployed as one unit; a modular monolith keeps strict internal boundaries.", "system-design"],
    ["Microservices", ["microservice"], "Many small, independently deployed services, each owning its data.", "system-design"],
    ["Distributed monolith", [], "Services so tightly coupled they must be deployed and run together: the costs of both styles.", "system-design"],
    ["Strangler fig", [], "Migrating a system piece by piece by routing parts of it to new code until the old can be removed.", "system-design"],
    ["Cell-based architecture", ["cell-based"], "Many independent copies of the full stack, each serving some customers, so failures stay contained.", "system-design"],
    ["Architecture decision record", ["ADR", "ADRs"], "A short, numbered document recording one important decision, its context and its consequences.", "system-design"],
    ["Retrieval-augmented generation", ["RAG"], "Answering with a language model after retrieving relevant documents and adding them to the prompt.", "system-design"],
    ["Embedding", ["embeddings"], "A list of numbers representing the meaning of text, so similar meanings are close together.", "system-design"],
    ["KV cache", [], "Memory a language model keeps for the tokens it has processed, which grows with context and concurrent requests.", "system-design"],
    ["Continuous batching", [], "Adding new requests to a GPU's running batch as others finish, to keep the GPU busy.", "system-design"],
    ["Prompt caching", [], "Reusing the processed form of a repeated prompt prefix to cut cost and time to first token.", "system-design"],
    ["Time to first token", ["TTFT"], "How long until the first words of a model's answer arrive.", "system-design"],
    ["Model routing", [], "Sending each request to the cheapest model that handles it well.", "system-design"],
    ["Agent", ["agents", "AI agent"], "A language model in a loop that calls tools, sees the results and decides the next step.", "system-design"],
    ["MCP", ["Model Context Protocol"], "An open standard for connecting AI applications to tools and data sources.", "system-design"],
    ["Producer", ["producers"], "A service that sends messages or events to a queue or log.", "system-design"],
    ["Consumer", ["consumers"], "A service that receives and processes messages from a queue or log.", "system-design"],
    ["Consumer group", ["consumer groups"], "A set of consumers sharing a topic's partitions, so each message is processed by one member of the group.", "system-design"],
    ["At-least-once", ["at-least-once delivery"], "Messages are never lost but may be delivered more than once, so processing must be idempotent.", "system-design"],
    ["At-most-once", [], "Messages are delivered zero or one time: fast, but a crash can lose them.", "system-design"],
    ["Exactly-once", ["effectively once"], "Each message's effect happens once, achieved with at-least-once delivery plus idempotent processing or transactions.", "system-design"],
    ["Visibility timeout", [], "How long a received queue message stays hidden from other consumers before reappearing if not deleted.", "system-design"],
    ["Dead-letter queue", ["DLQ", "dead-letter topic"], "Where messages go after failing too many times, to be inspected and replayed.", "system-design"],
    ["Back-pressure", ["backpressure"], "Slowing or rejecting producers when consumers can't keep up, instead of letting backlogs grow without limit.", "system-design"],
    ["Pub/sub", ["publish/subscribe", "pub-sub"], "Messaging where a published message is delivered to every current subscriber of a topic.", "system-design"],
    ["Polling", ["long polling"], "The client asking the server for updates on a schedule (long polling holds each request open until news arrives).", "system-design"],
    ["Server-sent events", ["SSE", "EventSource"], "A long-lived HTTP response the server writes events into; the browser reconnects automatically.", "system-design"],
    ["WebSocket", ["WebSockets"], "A persistent, two-way connection between browser and server, upgraded from an HTTP request.", "system-design"],
    ["WebRTC", [], "Browser technology for peer-to-peer audio, video and data, using STUN and TURN servers to get through NAT.", "system-design"],
    ["Heartbeat", ["heartbeats"], "A regular \"I'm alive\" message used to detect dead connections or failed nodes.", "system-design"],
    ["Presence", [], "Showing who is online or typing, usually as short-lived state refreshed by heartbeats.", "system-design"],
    ["Fan-out", ["fan out"], "Sending one message or request to many recipients or servers.", "system-design"],
    ["Clock skew", [], "The difference between two machines' clocks. Comparing timestamps across machines must assume it.", "system-design"],
    ["NTP", [], "Network Time Protocol: how machines correct their clocks from time servers.", "system-design"],
    ["Monotonic clock", [], "A clock that only moves forwards, for measuring durations on one machine.", "system-design"],
    ["Lamport clock", ["Lamport clocks", "Lamport timestamp"], "A counter carried with messages so that if A happened before B, A's number is smaller.", "system-design"],
    ["Vector clock", ["vector clocks"], "One counter per node, letting you tell whether two events are ordered or concurrent.", "system-design"],
    ["Hybrid logical clock", ["HLC", "hybrid logical clocks"], "A timestamp combining physical time with a logical counter, so it stays near real time but respects causality.", "system-design"],
    ["UUID", ["UUIDs", "UUIDv4", "UUIDv7"], "A 128-bit identifier. v4 is random; v7 starts with a millisecond timestamp, so it sorts by creation time.", "system-design"],
    ["ULID", [], "A 128-bit, time-sortable identifier written as 26 characters.", "system-design"],
    ["Snowflake ID", ["Snowflake", "Snowflake IDs"], "A 64-bit ID made of a timestamp, a worker number and a sequence: unique without coordination and sortable.", "system-design"],
    ["Consensus", [], "Getting a group of machines to agree on a value or sequence, even if some fail.", "system-design"],
    ["Raft", [], "A consensus algorithm built around one elected leader per term replicating a log to a majority.", "system-design"],
    ["Paxos", [], "The classic family of consensus algorithms.", "system-design"],
        ["Lease", ["leases"], "A lock or role granted for a limited time, renewed while the holder is alive.", "system-design"],
    ["Fencing token", ["fencing tokens"], "An ever-increasing number given with each lock grant; storage rejects writes carrying an old one.", "system-design"],
    ["Leader election", [], "Choosing one node to act as leader, and replacing it when it fails.", "system-design"],
    ["etcd", [], "A Raft-based key-value store for small, critical data: configuration, leases, and Kubernetes' cluster state.", "system-design"],
    ["ZooKeeper", [], "A coordination service (using the ZAB protocol) for configuration, locks and leader election.", "system-design"],
    ["Saga", ["sagas"], "A multi-step process where each step has a compensating action, run in reverse if a later step fails.", "system-design"],
    ["Compensating action", ["compensation", "compensations"], "A step that undoes an earlier step in business terms, such as a refund for a charge.", "system-design"],
    ["Choreography", [], "Coordinating a process by services reacting to each other's events, with no central controller.", "system-design"],
    ["Orchestration", ["orchestrator"], "Coordinating a process from one controller that calls each step and records progress.", "system-design"],
    ["Two-phase commit", ["2PC"], "A protocol where a coordinator asks all participants to prepare, then to commit: atomic, but blocking and slow.", "system-design"],
    ["Transactional outbox", ["outbox"], "Writing an event to an outbox table in the same transaction as the change, then publishing it from there.", "system-design"],
    ["Dual write", ["dual writes", "dual-write"], "Updating two systems with separate writes; a crash between them leaves them inconsistent.", "system-design"],
    ["Durable execution", ["workflow engine", "workflow engines"], "Running a workflow as code whose progress is recorded, so it resumes exactly where it stopped after a crash.", "system-design"],
    ["Batch processing", [], "Processing a bounded dataset in one run, usually on a schedule.", "system-design"],
    ["Stream processing", ["stream processor", "stream processors"], "Processing an unbounded flow of events continuously as they arrive.", "system-design"],
    ["MapReduce", [], "Processing big data by mapping over chunks in parallel, shuffling by key, and reducing each group.", "system-design"],
    ["Event time", [], "When an event actually happened, as opposed to when it was processed.", "system-design"],
    ["Window", ["windows", "tumbling window", "sliding window", "session window"], "A finite slice of a stream (by time or activity) that results are computed over.", "system-design"],
    ["Watermark", ["watermarks"], "A stream processor's estimate that all events up to a time have arrived, used to close windows.", "system-design"],
    ["Checkpoint", ["checkpoints", "checkpointing"], "A saved snapshot of a processor's state and input positions, to resume from after a crash.", "system-design"],
    ["Data lake", [], "Files in object storage, often Parquet with a table format such as Iceberg, read by many engines.", "system-design"],
    ["Primary key", ["primary keys"], "The column (or columns) that uniquely identifies each row in a table.", "system-design"],
    ["Foreign key", ["foreign keys"], "A column that points at another table's primary key, linking related rows.", "system-design"],
    ["Join", ["joins", "JOIN"], "A query that combines rows from related tables, matching them on keys.", "system-design"],
    ["Normalisation", ["normalised", "normalized", "normalization"], "Storing each fact exactly once, so an update changes one place and data can't contradict itself.", "system-design"],
    ["Denormalisation", ["denormalised", "denormalized", "denormalization"], "Deliberately copying data to make reads faster, at the cost of keeping the copies in step.", "system-design"],
    ["ACID", [], "Atomicity, consistency, isolation, durability: the guarantees a database transaction gives.", "system-design"],
    ["Transaction", ["transactions"], "A group of reads and writes that commit together or not at all.", "system-design"],
    ["Schema migration", ["migration", "migrations"], "A change to a database's structure, such as adding a column. Done safely with expand and contract.", "system-design"],
    ["Connection pooler", ["connection pool", "connection pooling", "PgBouncer"], "A layer that shares a few real database connections among many app requests.", "system-design"],
    ["B-tree", ["B-trees"], "A shallow, sorted tree of disk pages: the default database index for equality, ranges and sorting.", "system-design"],
    ["LSM tree", ["LSM", "LSM trees", "log-structured merge tree"], "A write-optimised storage structure: writes go to memory and a log, then to sorted immutable files merged in the background.", "system-design"],
    ["SSTable", ["SSTables"], "A sorted, immutable file of key-value pairs written by an LSM tree.", "system-design"],
    ["Compaction", [], "Merging an LSM tree's files in the background, keeping only the newest version of each key.", "system-design"],
    ["Bloom filter", ["Bloom filters"], "A tiny structure that answers “definitely not present” or “maybe present”, used to skip unnecessary lookups.", "system-design"],
    ["Composite index", ["composite indexes"], "An index on several columns in order; it helps queries that use the leftmost columns.", "system-design"],
    ["Covering index", [], "An index that contains every column a query needs, so the table itself isn't read.", "system-design"],
    ["Inverted index", [], "A map from each word (or value) to the rows that contain it: the basis of full-text search.", "system-design"],
    ["OLTP", [], "Online transaction processing: many small, fast reads and writes, the workload of an application database.", "system-design"],
    ["OLAP", ["data warehouse"], "Online analytical processing: few large queries that scan and aggregate many rows.", "system-design"],
    ["Change data capture", ["CDC"], "Streaming every committed change from a database's own log to other systems.", "system-design"],
    ["Polyglot persistence", [], "Using several kinds of database in one system, each for the job it does best.", "system-design"],
    ["Leader", ["leaders"], "The replica that accepts writes and streams its changes to the others.", "system-design"],
    ["Follower", ["followers", "read replica", "read replicas", "standby"], "A replica that applies the leader's changes; it can serve reads and take over on failure.", "system-design"],
    ["Replication lag", ["lag"], "How far a follower is behind the leader, in time or in changes.", "system-design"],
    ["Read-your-writes", ["read-your-own-writes"], "The guarantee that after you change something, your own reads show the change.", "system-design"],
    ["Quorum", ["quorums"], "The number of replicas that must agree for a read or write to count, usually a majority.", "system-design"],
    ["Split brain", ["split-brain"], "Two nodes both acting as leader and accepting conflicting writes, usually after a failover goes wrong.", "system-design"],
    ["Shard key", ["partition key", "shard keys"], "The value that decides which shard a record lives on.", "system-design"],
    ["Consistent hashing", ["hash ring"], "Placing nodes and keys on a ring so adding or removing a node moves only a small share of keys.", "system-design"],
    ["Virtual node", ["virtual nodes", "vnodes"], "One of many points a single machine owns on a hash ring, to even out load.", "system-design"],
    ["Hot spot", ["hot spots", "hot partition", "hot shard"], "A shard or partition receiving far more traffic than the others.", "system-design"],
    ["Network partition", ["network partitions"], "Part of a system can't reach another part, though both may still be running.", "system-design"],
    ["CAP theorem", ["CAP"], "During a network partition, a distributed system must choose between consistency and availability.", "system-design"],
    ["PACELC", [], "If partitioned, choose availability or consistency; else, choose latency or consistency.", "system-design"],
    ["Linearizable", ["linearizability"], "The strongest consistency: the system behaves as if there were one copy, and every read sees the latest completed write.", "system-design"],
    ["Causal consistency", ["causal"], "Writes that depend on each other are seen in the same order by everyone.", "system-design"],
    ["Last write wins", ["LWW"], "Resolving conflicting versions by keeping the one with the latest timestamp and discarding the others.", "system-design"],
    ["CRDT", ["CRDTs"], "A data type whose concurrent updates always merge to the same result without coordination.", "system-design"],
    ["Isolation level", ["isolation levels", "isolation"], "How much concurrent transactions are shielded from each other's effects.", "system-design"],
    ["Race condition", ["race", "races"], "A bug where the result depends on the timing of concurrent operations.", "system-design"],
    ["Lost update", ["lost updates"], "Two transactions read the same value and both write, so one change silently overwrites the other.", "system-design"],
    ["Write skew", [], "Two transactions read the same data and update different rows, together breaking a rule neither broke alone.", "system-design"],
    ["Optimistic concurrency", ["OCC", "optimistic locking"], "Writing only if a version is unchanged since you read it, and retrying otherwise.", "system-design"],
    ["Pessimistic lock", ["row lock", "FOR UPDATE", "pessimistic locking"], "Locking rows when you read them so others must wait until you commit.", "system-design"],
    ["Deadlock", ["deadlocks"], "Two transactions each waiting for a lock the other holds, so neither can proceed.", "system-design"],
    ["Serializable", ["serializability"], "The strictest isolation: transactions behave as if they ran one at a time.", "system-design"],
    ["UDP", [], "A bare transport protocol: sends independent packets with no handshake, ordering or retries. Fast; lost packets are simply gone.", "system-design"],
    ["QUIC", [], "A transport built on UDP with TCP-like reliability, built-in TLS and independent streams. HTTP/3 runs on it.", "system-design"],
    ["Head-of-line blocking", [], "When one delayed item holds up everything queued behind it, such as a lost TCP packet stalling all HTTP/2 streams.", "system-design"],
    ["Multiplexing", ["multiplexed", "multiplexes"], "Sending many requests or streams over one connection at the same time, interleaved.", "system-design"],
    ["Anycast", [], "Many servers share one IP address and the network routes each user to the nearest one. Used by CDNs and DNS resolvers.", "system-design"],
    ["REST", ["RESTful"], "An API style built on HTTP: resources named by URLs, acted on with standard methods (GET, POST, PUT, PATCH, DELETE).", "system-design"],
    ["gRPC", [], "A framework for calling functions on other services, using Protocol Buffers over HTTP/2, with generated typed clients.", "system-design"],
    ["GraphQL", [], "An API query language where the client asks for exactly the fields it needs from one endpoint.", "system-design"],
    ["Pagination", ["paginate", "paginated"], "Returning a long list in pages. Cursor pagination remembers where you stopped; offset pagination counts from the top.", "system-design"],
    ["Webhook", ["webhooks"], "An HTTP request a service sends to your URL when something happens, instead of you polling for it.", "system-design"],
    ["Round robin", [], "A load-balancing rule that sends each new request to the next server in turn.", "system-design"],
    ["Least connections", ["least outstanding requests"], "A load-balancing rule that sends each request to the server with the fewest requests in progress.", "system-design"],
    ["Health check", ["health checks"], "A regular probe (such as GET /healthz) a load balancer uses to decide whether a server should receive traffic.", "system-design"],
    ["API gateway", ["API gateways"], "A proxy at the front of your services that handles cross-cutting work: authentication, rate limits, routing, logging.", "system-design"],
    ["Autoscaling", ["autoscaler", "autoscale"], "Automatically adding or removing servers as a metric (CPU, queue depth, requests) rises or falls.", "system-design"],
    ["Sticky session", ["sticky sessions"], "A load balancer keeping one user on the same server, usually by cookie. Convenient, but fragile when that server dies.", "system-design"],
    ["Hit ratio", ["hit rate", "cache hit"], "The share of requests a cache answers itself. At 95%, the source sees only 5% of reads.", "system-design"],
    ["TTL", ["time to live"], "How long a cached copy (or DNS answer) may be used before it must be fetched again.", "system-design"],
    ["LRU", ["least recently used"], "An eviction rule that throws out whatever hasn't been used for the longest time.", "system-design"],
    ["LFU", ["least frequently used"], "An eviction rule that throws out whatever has been used least often.", "system-design"],
    ["Cache stampede", ["thundering herd"], "Many requests missing the cache at once (often when a hot key expires) and all hitting the database together.", "system-design"],
    ["Hot key", ["hot keys"], "One key getting so much traffic that the single node holding it is overloaded.", "system-design"],
    ["Cache invalidation", ["invalidation", "invalidate"], "Removing or updating cached copies when the source data changes, so readers don't see stale values.", "system-design"],
    ["Object storage", ["blob storage", "object store"], "Storage for whole files (objects) under keys in buckets, such as Amazon S3: cheap, durable, effectively unlimited.", "system-design"],
    ["Presigned URL", ["presigned URLs", "signed URL", "signed URLs"], "A short-lived URL that grants one specific action on one object, so clients can upload or download directly.", "system-design"],
    ["Multipart upload", ["multipart"], "Uploading a big file in independent parts that can be sent in parallel and retried individually.", "system-design"],
    ["Origin", ["origin server"], "The source a CDN fetches from on a miss: your storage bucket or servers.", "system-design"],
    ["Origin shield", [], "An extra cache layer between CDN edges and the origin, so each object is fetched from the origin about once.", "system-design"],
    ["Transcoding", ["transcode", "transcoded"], "Converting a video into other formats, resolutions and bitrates so every device can play it.", "system-design"],
    ["Bitrate ladder", [], "The set of versions a video is encoded into, from low resolution and bitrate to high.", "system-design"],
    ["Adaptive bitrate", ["ABR", "adaptive streaming"], "Streaming where the player picks the quality of each next segment from measured bandwidth and its buffer.", "system-design"],
    ["HLS", ["HTTP Live Streaming"], "Apple's streaming format: playlists listing short video segments, fetched over plain HTTPS. MPEG-DASH works the same way.", "system-design"],
    ["Rebuffering", [], "Playback stopping because the player's buffer ran empty: the stall viewers hate most.", "system-design"],
    ["Deduplication", ["dedup", "deduplicate", "deduplicated"], "Storing identical data once, usually by naming chunks by the hash of their contents.", "system-design"],
    ["Content-defined chunking", [], "Cutting a file where a rolling hash of the bytes hits a pattern, so an insert shifts only nearby chunk boundaries.", "system-design"],
    ["Erasure coding", ["erasure-coded", "erasure coded"], "Storing data as fragments plus parity so it survives lost disks with less overhead than full copies.", "system-design"],
    ["Geohash", ["geohashes"], "A string made by interleaving latitude and longitude bits; a shared prefix means the same map cell.", "system-design"],
    ["Quadtree", ["quadtrees"], "A tree that splits a map area into four quarters, recursively, only where it holds many points.", "system-design"],
    ["Geospatial index", ["spatial index", "geo index"], "An index that finds points near a location quickly, using cells or bounding boxes instead of one sort order.", "system-design"],
    ["H3", [], "Uber's open-source grid of hexagonal cells at many resolutions, used for location lookups and per-area statistics.", "system-design"],
    ["Virtual waiting room", ["waiting room"], "A queue in front of a busy site that admits users at the rate the system can serve.", "system-design"],
    ["Conditional update", ["conditional write", "conditional writes"], "A write that applies only if the row still matches a condition, making check-and-set one atomic step.", "system-design"],
    ["Payment service provider", ["PSP", "PSPs", "payment provider"], "A company such as Stripe or Adyen that talks to card networks and banks and moves the money for you.", "system-design"],
    ["Double-entry ledger", ["double-entry", "ledger entry", "ledger entries"], "Accounting records where every transaction moves money between accounts and its entries sum to zero.", "system-design"],
    ["Reconciliation", ["reconcile", "reconciled"], "Matching your own records against an outside source (a PSP or bank report) and flagging differences.", "system-design"],
    ["Settlement", ["settlement report", "settlement file"], "The provider's record of what was actually charged and paid out, usually daily.", "system-design"],
    ["Allowed lateness", [], "How long a stream window keeps accepting late events after it has fired, emitting a corrected result.", "system-design"],
    ["Operational transformation", ["OT"], "Rewriting an incoming edit against concurrent edits so it still means what its author intended.", "system-design"],
    ["Sorted set", ["sorted sets", "ZSET"], "Redis's set of members ordered by score, with O(log N) updates, ranks and range reads.", "system-design"],
    ["Skip list", ["skip lists"], "A linked list with extra express lanes, giving O(log N) search, insert and rank.", "system-design"],
    ["Count-Min Sketch", ["count-min"], "A small grid of counters that estimates item counts; it can overestimate but never underestimates.", "system-design"],
    ["Time-series database", ["TSDB", "time series database"], "A database optimised for timestamped numeric samples: append-only writes, compression, range queries.", "system-design"],
    ["Downsampling", ["downsampled"], "Keeping old metrics at a coarser resolution (say one point per hour) to save space and speed up long queries.", "system-design"],
    ["HyperLogLog", [], "A tiny sketch that estimates how many distinct items it has seen, with about 1% error.", "system-design"],
    ["Delay queue", ["delay queues"], "A queue whose items become available only at a set time; used to release scheduled work right on time.", "system-design"],
    ["Misfire policy", [], "What a scheduler does with runs it missed during an outage: run once, run all, or skip to the next.", "system-design"],
    ["Overlap policy", ["concurrency policy"], "What happens when a job's next run is due while its previous run is still going: skip, queue or allow.", "system-design"],
    ["Shadow ban", ["shadow bans", "shadow-banned"], "Hiding a user's posts from everyone except the user, so they don't simply make a new account.", "system-design"],
    ["Connection draining", ["draining"], "Closing a server's long-lived connections gradually before a restart, so clients reconnect elsewhere without a stampede.", "system-design"],
    ["Prefill", [], "The first phase of generating a reply: one pass over the whole prompt. It sets the time to the first token.", "system-design"],
    ["Decode step", ["decode steps", "decode phase"], "The second phase of generating a reply: one new token per step, reusing the KV cache.", "system-design"],
    ["Prefix caching", ["prefix cache", "prompt caching"], "Keeping the KV cache of a prompt's shared beginning so the next request with the same start skips most of its prefill.", "system-design"],
    ["Admission control", [], "Refusing, downgrading or queueing new work when a system is full, instead of letting every request slow down.", "system-design"],
    ["Speculative decoding", [], "A small model drafts several tokens and the big model checks them in one pass, producing the same output faster.", "system-design"],
    ["Quantization", ["quantized", "quantize"], "Storing model weights (or caches) with fewer bits, such as 8-bit instead of 16-bit, to save memory and time at some quality cost.", "system-design"],
    ["PagedAttention", [], "vLLM's way of storing the KV cache in small fixed-size blocks, like memory pages, so little memory is wasted.", "system-design"],
    ["Kill switch", ["kill switches"], "A single flag that turns a feature or sale off instantly, usually serving a static page instead.", "system-design"],
    ["Waitlist", ["waitlists"], "A queue of people who get the next released unit or seat, so returned stock still finds a buyer.", "system-design"],
    ["Schema", ["schemas"], "The declared shape of stored data: tables, columns and their types, or the fields of a message format.", "system-design"],
    ["SQL", [], "The standard language for querying and changing relational databases: SELECT, INSERT, UPDATE, DELETE and JOIN.", "system-design"],
    ["Serialization", ["serialisation", "serialize", "serialise"], "Turning in-memory data into bytes to store or send, and back again; JSON is text, Protobuf and Avro are binary.", "system-design"],
    ["Protobuf", ["Protocol Buffers"], "Google's compact binary format: fields are written as numbered tags and varints, and a schema is needed to read them.", "system-design"],
    ["Block storage", ["block volume", "block volumes"], "A raw disk attached to one server, read and written by byte offset; databases keep their files on it.", "system-design"],
    ["File storage", ["file share", "file shares"], "Folders and files shared over the network by many servers, such as NFS or Amazon EFS.", "system-design"],
    ["Hash table", ["hash tables", "hash map", "hashmap"], "A structure that computes a slot from each key, giving constant-time exact lookups but no order or ranges.", "system-design"],
    ["B+tree", ["B+ tree", "B+trees"], "A B-tree variant that keeps all rows or pointers in linked leaves, so range scans walk along the leaves.", "system-design"],
    ["Trie", ["tries", "prefix tree"], "A tree keyed by characters, so every word sharing a prefix sits under one branch; used for autocomplete and IP routing.", "system-design"],
    ["Heap", ["heaps", "priority queue", "priority queues"], "A structure that always gives the smallest (or largest) item next in O(log n): timers, schedulers and top-K.", "system-design"],
    ["Big-O", ["Big O", "O(n)", "O(log n)", "O(1)"], "How work grows with the size of the data: constant, logarithmic, linear and so on.", "system-design"],
    ["Merkle tree", ["Merkle trees", "hash tree"], "A tree of hashes where each parent hashes its children, so two copies can find which parts differ by comparing a few hashes.", "system-design"],
    ["Reverse proxy", ["reverse proxies"], "A server in front of your app servers that terminates TLS, routes, balances and filters requests, such as NGINX, HAProxy or Envoy.", "system-design"],
    ["ACME", [], "The protocol certificate authorities like Let's Encrypt use to prove domain control and issue and renew certificates automatically.", "system-design"],
    ["Keep-alive", ["keepalive", "persistent connection", "persistent connections"], "Reusing an open connection for many requests, avoiding a new TCP and TLS handshake each time.", "system-design"],
    ["GeoDNS", ["latency-based routing", "geolocation routing"], "DNS that answers with a different address depending on where the query comes from, sending users to a nearby region.", "system-design"],
    ["Hedged request", ["hedged requests", "hedging"], "A duplicate read sent to a second replica when the first is slow, using whichever answers first, to cut tail latency.", "system-design"],
    ["Coordinated omission", [], "A benchmarking error where the load generator stops sending while waiting on a stall, so the slowest moments are under-measured.", "system-design"],
    ["Flame graph", ["flame graphs"], "A profile picture where each box is a function and its width is the share of samples it was on the stack.", "system-design"],
    ["Load test", ["load tests", "load testing"], "Sending realistic traffic at increasing rates to find what a system really handles before latency or errors break the target.", "system-design"],
    ["C4 model", [], "Simon Brown's four zoom levels for architecture diagrams: context, containers, components and code.", "system-design"],
    ["TrueTime", [], "Google's clock API returning an interval guaranteed to contain the real time; Spanner waits out the interval at commit.", "system-design"],
    ["SPIFFE", ["SPIRE"], "A standard for naming workloads and issuing them short-lived identity certificates; SPIRE is its reference implementation.", "system-design"],
    ["WAF", ["web application firewall", "web application firewalls"], "A filter in front of an app that blocks malicious requests such as injection attempts and known exploits.", "system-design"],
    ["Zanzibar", ["ReBAC", "relationship-based access control"], "Google's authorization system that stores permissions as relationships and answers \"may X do Y?\" by following them.", "system-design"],
    ["Terraform", ["OpenTofu"], "A tool that creates and updates cloud resources from declared files, showing a plan before applying it; OpenTofu is its open-source fork.", "system-design"],
    ["GitOps", [], "Deploying by commit: an agent in the cluster keeps it matching what a Git repository declares, as Argo CD and Flux do.", "system-design"],
    ["Point-in-time recovery", ["PITR"], "Restoring a database to any moment in a window by replaying its log on top of an earlier backup.", "system-design"],
    ["WAL", ["write-ahead log", "write-ahead logs"], "The log a database writes every change to before applying it, used for crash recovery, replication and point-in-time restores.", "system-design"],
    ["HNSW", [], "Hierarchical navigable small world: a layered graph index for fast approximate nearest-neighbour vector search.", "system-design"],
    ["Reciprocal rank fusion", ["RRF"], "Merging ranked lists by summing 1 / (k + rank) for each item, with k usually 60; used for hybrid search.", "system-design"],
    ["Re-ranker", ["re-rankers", "reranker", "rerankers", "cross-encoder"], "A model that reads the query and each candidate together to reorder the top search results more accurately.", "system-design"],
    ["Hybrid search", [], "Running keyword and vector search together and merging the results, so both exact terms and paraphrases are found.", "system-design"],
    ["vLLM", [], "An open-source LLM inference server known for continuous batching and PagedAttention, which manages the KV cache in pages.", "system-design"],
    ["LLM gateway", ["LLM gateways", "AI gateway", "AI gateways"], "A proxy in front of model providers that handles keys, token budgets, routing, fallbacks, caching and cost logging.", "system-design"],
    ["Guardrails", ["guardrail"], "Runtime checks on a model's inputs and outputs, such as injection detection, PII filters and schema validation.", "system-design"],
    ["Evals", ["eval", "eval set", "evaluations"], "A versioned set of test inputs with expected answers or rubrics, scored on every prompt or model change.", "system-design"],
    ["Architecture characteristic", ["architecture characteristics", "quality attribute", "quality attributes", "-ility", "-ilities"], "A quality the system must have beyond its features, such as scalability, availability or testability. It shapes the structure, so it must be chosen deliberately.", "architecture"],
    ["Architecture decision record", ["ADR", "ADRs"], "A short document that records one architecture decision: its context, the decision, why, and the consequences.", "architecture"],
    ["Architecture quantum", ["architecture quanta", "quantum", "quanta"], "A part of the system that is deployed on its own and can have its own architecture characteristics, including its own data.", "architecture"],
    ["Architecture style", ["architecture styles", "architectural style"], "The overall shape of a system, such as layered, microkernel, event-driven or microservices, with known strengths and weaknesses.", "architecture"],
    ["Architecture kata", ["kata", "katas"], "A practice exercise: a short business problem that a small team turns into an architecture in a fixed time, then presents.", "architecture"],
    ["Trade-off", ["trade-offs", "tradeoff", "tradeoffs"], "Getting more of one thing by accepting less of another. In architecture almost every choice is one.", "architecture"],
    ["Component", ["components"], "A building block of the architecture: a group of related code with a clear role, usually a package or namespace.", "architecture"],
    ["Logical architecture", [], "The components and how they relate, independent of how they are deployed.", "architecture"],
    ["Physical architecture", [], "How the logical components are deployed: services, databases, brokers and the network between them.", "architecture"],
    ["Coupling", [], "How much one part depends on another. Tight coupling means a change in one forces changes in the other.", "architecture"],
    ["Cohesion", [], "How closely the code inside one part belongs together. High cohesion means one clear purpose.", "architecture"],
    ["Afferent coupling", ["afferent", "Ca"], "Incoming dependencies: how many other parts depend on this one.", "architecture"],
    ["Efferent coupling", ["efferent", "Ce"], "Outgoing dependencies: how many other parts this one depends on.", "architecture"],
    ["Instability", [], "Efferent coupling divided by total coupling. 0 means many things depend on it and it depends on little; 1 means the opposite.", "architecture"],
    ["Bounded context", ["bounded contexts"], "From domain-driven design: a part of the business where words and data have one meaning, owned by one model.", "architecture"],
    ["Technical partitioning", ["technically partitioned"], "Splitting code by technical layer: presentation, business, persistence.", "architecture"],
    ["Domain partitioning", ["domain partitioned", "domain-partitioned"], "Splitting code by business area: orders, payments, shipping.", "architecture"],
    ["Monolithic architecture", ["monolithic", "monolith"], "One deployable unit holding all the code. Simple to build and run; harder to scale and change in parts.", "architecture"],
    ["Distributed architecture", ["distributed architectures"], "Several separately deployed parts that talk over a network: more flexible, much harder to get right.", "architecture"],
    ["Elasticity", [], "Handling sudden bursts of users by adding and removing capacity quickly. Different from scalability, which is steady growth.", "architecture"],
    ["Scalability", [], "Handling a growing number of users or requests while response times stay acceptable.", "architecture"],
    ["Responsiveness", [], "How quickly the user gets a reply, even if the work finishes later.", "architecture"],
    ["Deployability", [], "How easily, often and safely a change can be released.", "architecture"],
    ["Testability", [], "How easily and completely the system can be tested, ideally automatically.", "architecture"],
    ["Fitness function", ["fitness functions"], "An automated check that an architecture characteristic still holds, such as a test that fails if a layer rule is broken.", "architecture"],
    ["Fallacies of distributed computing", ["eight fallacies"], "Eight false assumptions, starting with \"the network is reliable\", that make distributed systems fail in surprising ways.", "architecture"],
    ["Saga", ["sagas"], "A business transaction split into local steps across services, each with a compensating step that undoes it on failure.", "architecture"],
    ["Compensating update", ["compensating updates", "compensating transaction"], "A step that reverses an earlier step's effect, used by sagas instead of a rollback.", "architecture"],
    ["Orchestration", ["orchestrator"], "One coordinator tells each service what to do, in order, and handles failures.", "architecture"],
    ["Choreography", [], "No coordinator: each service reacts to events and emits its own.", "architecture"],
    ["Mediator", ["mediator topology"], "In event-driven architecture, a component that receives an event and directs the steps of its workflow.", "architecture"],
    ["Message broker", ["broker", "brokers"], "Middleware that receives messages and delivers them to consumers, such as RabbitMQ or Kafka.", "architecture"],
    ["Eventual consistency", ["eventually consistent"], "Copies of data may differ for a while, but will agree once updates stop arriving.", "architecture"],
    ["Stamp coupling", [], "Passing a large data structure when the receiver needs only a small part of it, coupling both to its whole shape.", "architecture"],
    ["Accidental complexity", [], "Complexity we add ourselves through tools or design choices, as opposed to the complexity of the problem itself.", "architecture"],
    ["SOLID", ["SOLID principles"], "Five rules for code that is easy to change: single responsibility, open-closed, Liskov substitution, interface segregation and dependency inversion.", "architecture"],
    ["Dependency inversion", ["dependency inversion principle"], "Business code depends on interfaces it owns, and the details (databases, APIs) implement them, instead of the other way round.", "architecture"],
    ["Hexagonal architecture", ["hexagonal", "ports and adapters"], "Business logic at the centre, reaching the outside world only through ports (interfaces it defines) that adapters implement for each database, UI or API.", "architecture"],
    ["Clean architecture", [], "Concentric layers with business rules at the centre and frameworks at the edge; code dependencies point only inwards.", "architecture"],
    ["Vertical slice", ["vertical slices", "vertical slice architecture"], "Organising code by feature, each slice holding everything from endpoint to storage, instead of by technical layer.", "architecture"],
    ["Ubiquitous language", [], "The shared vocabulary developers and domain experts use within one bounded context, in conversation and in the code.", "architecture"],
    ["Subdomain", ["subdomains", "core subdomain", "supporting subdomain", "generic subdomain"], "A part of the business's problem: core (where it competes), supporting (needed but not distinctive) or generic (solved the same way everywhere).", "architecture"],
    ["Context map", ["context maps"], "A diagram of bounded contexts and the relationships between them, such as customer-supplier, conformist or anticorruption layer.", "architecture"],
    ["Anticorruption layer", ["anti-corruption layer"], "A translation layer that stops another system's model leaking into yours.", "architecture"],
    ["Aggregate", ["aggregates", "aggregate root"], "From domain-driven design: a cluster of objects changed together in one transaction and reached only through its root, which guards the rules.", "architecture"],
    ["Value object", ["value objects"], "An object defined only by its values, such as Money or an Address, with no identity of its own; usually immutable.", "architecture"],
    ["Domain event", ["domain events"], "A record that something meaningful happened in the business, named in the past tense, such as OrderPlaced.", "architecture"],
    ["Event Storming", [], "A workshop where developers and domain experts map a business process as a timeline of domain events on sticky notes.", "architecture"],
    ["Conway's law", [], "Organisations build systems whose structure copies their own communication structure.", "architecture"],
    ["Reverse Conway manoeuvre", ["inverse Conway manoeuvre"], "Shaping the teams first, so that Conway's law produces the architecture you want.", "architecture"],
    ["Cognitive load", [], "How much a team must hold in its head to do its work; Team Topologies uses it as the limit on what one team should own.", "architecture"],
    ["Stream-aligned team", ["stream-aligned teams"], "A team that owns one flow of business work end to end, from idea to production.", "architecture"],
    ["Platform team", ["platform teams"], "A team that provides internal services, such as deployment or data tooling, that other teams use on their own, run as a product.", "architecture"],
    ["Enabling team", ["enabling teams"], "Specialists who help other teams learn a new skill or technology, then step away.", "architecture"],
    ["Complicated-subsystem team", ["complicated subsystem team", "complicated-subsystem teams"], "A team that owns a part needing rare specialist knowledge, such as a pricing engine or video codec.", "architecture"],
    ["Pipes and filters", ["pipeline architecture"], "A style where each step (a filter) does one transformation and passes its output to the next through a pipe.", "architecture"],
    ["Serverless", ["functions as a service", "FaaS"], "Running code as functions the cloud provider starts on demand and bills per request, with no servers for you to manage.", "architecture"],
    ["Cold start", ["cold starts"], "The extra delay when a serverless platform must start a new instance of a function before it can handle a request.", "architecture"],
    ["Twelve-factor app", ["twelve-factor", "twelve factors"], "Twelve rules for software that a cloud platform can run, scale and replace freely, such as config in the environment and stateless processes.", "architecture"],
    ["Multi-tenancy", ["multi-tenant"], "One system serving many customers (tenants), with each tenant's data and load kept apart.", "architecture"],
    ["Noisy neighbour", ["noisy neighbor", "noisy neighbours"], "A tenant whose heavy use of shared resources slows down everyone else.", "architecture"],
    ["FinOps", [], "Managing cloud cost as a shared, continuous practice: make spending visible, optimise it, and keep doing so.", "architecture"],
    ["Unit cost", [], "The bill divided by something the business sells, such as cost per order, showing whether the system gets more efficient as it grows.", "architecture"],
    ["Data warehouse", ["data warehouses"], "A database built for analysis, holding cleaned, modelled tables from many sources.", "architecture"],
    ["Data lake", ["data lakes"], "Raw files of any format kept cheaply in object storage, given structure only when they are read.", "architecture"],
    ["Lakehouse", ["lakehouses"], "A data lake with an open table format on top, giving its files warehouse-like transactions, schemas and versions.", "architecture"],
    ["Open table format", ["open table formats"], "A specification, such as Apache Iceberg or Delta Lake, that adds a transaction log to files in a lake so they behave like a table.", "architecture"],
    ["Star schema", [], "A warehouse layout: a central fact table (such as orders) joined to dimension tables (customer, product, date).", "architecture"],
    ["Data mesh", [], "Domain teams own and publish their analytical data as products, on a self-serve platform, under global rules the platform enforces.", "architecture"],
    ["Data product", ["data products"], "Analytical data published by the domain that owns it, for others to use, with an owner, documentation and a contract.", "architecture"],
    ["Change data capture", ["CDC"], "Streaming each change from a database's log out as events, so other systems can follow it without querying its tables.", "architecture"],
    ["CQRS", ["Command Query Responsibility Segregation"], "One model for writing data and separate models shaped for reading it, kept in step by events.", "architecture"],
    ["Threat modelling", ["threat model", "threat models", "threat modeling"], "Analysing a design for what could go wrong with its security, then deciding a control for each threat.", "architecture"],
    ["STRIDE", [], "A prompt list for security threats: spoofing, tampering, repudiation, information disclosure, denial of service and elevation of privilege.", "architecture"],
    ["Trust boundary", ["trust boundaries"], "A line in a design where data passes between parts with different levels of trust, such as the internet and your gateway.", "architecture"],
    ["Zero trust", [], "A security model where being inside the network grants nothing: every request proves its identity and is checked against policy.", "architecture"],
    ["Privacy by design", [], "Collecting the minimum personal data, keeping it for the minimum time, and making protection the default from the start.", "architecture"],
    ["Quality attribute scenario", ["quality attribute scenarios"], "A testable statement of a characteristic: source, stimulus, environment, the part affected, the response, and how it is measured.", "architecture"],
    ["ATAM", ["Architecture Tradeoff Analysis Method"], "The SEI's formal architecture review: stakeholders build a utility tree of scenarios and test the design against the most important ones.", "architecture"],
    ["Utility tree", [], "Quality attributes broken down into concrete scenarios, each rated for business importance and technical difficulty.", "architecture"],
    ["Sensitivity point", ["sensitivity points"], "A parameter that strongly affects one quality attribute, such as a cache's size on latency.", "architecture"],
    ["Trade-off point", ["trade-off points"], "A decision that affects several quality attributes in opposite directions.", "architecture"],
    ["Technical debt", ["tech debt"], "The extra future cost of changing code because of shortcuts or outdated design, paid as interest until it is fixed.", "architecture"],
    ["Hotspot", ["hotspots"], "Code that is both complex and changed often: where refactoring pays off first.", "architecture"],
    ["C4 model", ["C4"], "Four levels of architecture diagram: system context, containers, components and code.", "architecture"],
    ["arc42", [], "A twelve-section template for architecture documentation, from goals and constraints to quality scenarios, risks and technical debt.", "architecture"],
    ["4+1 view model", ["4+1 views", "4+1"], "Kruchten's five views of an architecture: logical, development, process and physical, tied together by scenarios.", "architecture"],
    ["Total cost of ownership", ["TCO"], "Everything a system costs over its life: building or buying it, running it, the people who maintain it, upgrades, and leaving it.", "architecture"],
    ["Wardley map", ["Wardley maps", "Wardley mapping"], "A map of a business's components by visibility to the user and by evolution, from genesis to commodity, used to decide what to build, buy or rent.", "architecture"],
    ["Innovation token", ["innovation tokens"], "From \"Choose boring technology\": the few new technologies a company can afford, since each brings unknown failure modes.", "architecture"],
    ["Lock-in", ["vendor lock-in"], "The cost of switching away from a technology or provider once you depend on it.", "architecture"],
    ["Design doc", ["design docs", "design document", "design documents"], "A document describing a problem, the chosen design, the alternatives considered and their trade-offs, written before building.", "architecture"],
    ["RFC", ["RFCs", "request for comments"], "Request for comments: a design proposal circulated for review with a deadline, then decided by a named person.", "architecture"],
    ["Staff-plus engineer", ["staff-plus", "staff-plus engineers"], "A technical role above senior engineer (staff, principal, distinguished) that leads through influence across teams.", "architecture"],
    ["Architect elevator", [], "Gregor Hohpe's image of the architect riding between executives and engineers, translating decisions in both directions.", "architecture"],
    ["Pre-wiring", ["pre-wire", "pre-wired"], "Talking to each key person one to one before a group decides, so objections improve the proposal instead of blocking it.", "architecture"],
    ["STAR", ["STAR method"], "Situation, Task, Action, Result: a four-part shape for a behavioural answer that makes your own actions and their outcome easy to find and score.", "behavioural"],
    ["Story bank", ["story banks"], "Your eight to ten prepared true stories, each mapped to the competencies it can prove, so one story answers many questions.", "behavioural"],
    ["Competency", ["competencies"], "A behaviour the company scores, such as ownership, dealing with conflict or leading without authority.", "behavioural"],
    ["Signal", ["signals"], "A specific piece of evidence in your answer that supports a score: a decision you made, a number, a trade-off you named.", "behavioural"],
    ["Rubric", ["rubrics", "scoring rubric"], "The written scale interviewers score against: what a weak, solid and strong answer looks like for each competency and level.", "behavioural"],
    ["Debrief", ["debriefs"], "The meeting after the interviews where the interviewers compare written notes and reach a hiring decision.", "behavioural"],
    ["Hiring committee", ["hiring committees"], "A group that did not interview you, which reviews the written feedback and makes or checks the decision. Your notes, not your charm, reach it.", "behavioural"],
    ["Bar Raiser", ["bar raisers"], "At Amazon, a specially trained interviewer from outside the hiring team, there to keep the hiring standard consistent across teams.", "behavioural"],
    ["Leadership Principles", ["LP", "LPs"], "Amazon's sixteen published principles. Every Amazon interview question maps to one or more of them.", "behavioural"],
    ["Scope", [], "How big the thing you owned was: a task, a feature, a project, a team's direction, or several teams. Interviewers level you largely on scope.", "behavioural"],
    ["Impact", [], "The measurable difference your work made: time saved, revenue, incidents avoided, people unblocked.", "behavioural"],
    ["Influence without authority", [], "Changing what other people or teams do when you can't tell them to: with data, prototypes, listening and shared goals.", "behavioural"],
    ["Disagree and commit", [], "Say clearly that you disagree, with evidence, and then once a decision is made, commit to it fully as if it were yours.", "behavioural"],
    ["Follow-up question", ["follow-ups", "follow-up questions", "probe", "probing"], "A question the interviewer asks about your story (\"What did you do?\", \"Why?\", \"What would you change?\") to test whether it holds up.", "behavioural"],
    ["Levelling", ["levelled"], "Deciding which level of the job to offer. In behavioural rounds it rests mostly on the scope and judgement in your stories.", "behavioural"],
    ["Mock interview", ["mock interviews", "mock round", "mock rounds"], "A practice round with someone playing the interviewer, ideally recorded, so you hear your answers the way they will.", "behavioural"],
    ["CIA triad", ["confidentiality, integrity and availability"], "Confidentiality (only the right people read it), integrity (it is correct and unchanged) and availability (it works when needed): the three properties every security failure damages.", "ai-security"],
    ["Trust boundary", ["trust boundaries"], "A line on a system diagram where data passes between parts with different owners or levels of trust. Most vulnerabilities sit on flows that cross one.", "ai-security"],
    ["STRIDE", [], "A checklist for finding threats: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege.", "ai-security"],
    ["Least privilege", [], "Give each identity only the permissions its task needs, for only as long as it needs them.", "ai-security"],
    ["Confused deputy", ["confused deputies"], "A program with legitimate privileges that is tricked into using them for someone else. LLM agents are the textbook case.", "ai-security"],
    ["Zero trust", [], "Never trust a request because of where it comes from; verify identity and authorization every time, and assume a breach has already happened.", "ai-security"],
    ["Egress control", ["egress"], "Rules on what a system may connect to outbound. For agents and code sandboxes: deny by default and allowlist destinations.", "ai-security"],
    ["Prompt injection", ["prompt injections"], "Input that makes a model follow an attacker's instructions instead of the developer's. Indirect injection hides the instructions in content the model reads later.", "ai-security"],
    ["Indirect prompt injection", [], "Prompt injection delivered through content the model reads (a web page, email, document or tool result) rather than typed by the attacker.", "ai-security"],
    ["Jailbreak", ["jailbreaks", "jailbreaking"], "Input that makes a model ignore its safety training and produce content it was trained to refuse.", "ai-security"],
    ["Lethal trifecta", [], "An agent with access to private data, exposure to untrusted content and a way to communicate externally can be made to leak the data. Remove one leg to close the path.", "ai-security"],
    ["Excessive agency", [], "An agent with more functions, permissions or autonomy than its task needs (OWASP LLM06).", "ai-security"],
    ["Data poisoning", ["poisoning", "poisoned data"], "Corrupting training or fine-tuning data so the model learns wrong or hidden behaviour.", "ai-security"],
    ["Backdoor", ["backdoors", "trojan"], "Hidden behaviour planted in a model that appears only when a secret trigger is present; normal tests don't reveal it.", "ai-security"],
    ["Adversarial example", ["adversarial examples"], "An input changed slightly and deliberately so that a model's output changes, while a human sees no meaningful difference.", "ai-security"],
    ["Membership inference", [], "An attack that tells whether a specific record was in a model's training data.", "ai-security"],
    ["Differential privacy", ["DP-SGD"], "A training guarantee that the model would behave almost the same with or without any one record, measured by epsilon (smaller is more private).", "ai-security"],
    ["Model extraction", ["model stealing"], "Copying a model's behaviour or parameters by querying it and training on the answers.", "ai-security"],
    ["Safetensors", ["safetensors"], "A model-weights file format that stores tensors only, with no code, so loading it cannot run an attacker's program (unlike pickle).", "ai-security"],
    ["TEE", ["trusted execution environment", "trusted execution environments"], "Hardware-isolated memory that even the host OS and hypervisor cannot read or change; confidential VMs and GPU confidential computing are TEEs.", "ai-security"],
    ["Attestation", ["remote attestation"], "Hardware-signed evidence of what a machine is and what software it runs, checked by a verifier before secrets are released to it.", "ai-security"],
    ["Safety brake", [], "A tested way for an authorized person to pause an agent, revoke its credentials or stop its activity, working independently of the AI system.", "ai-security"],
    ["Guardrail", ["guardrails"], "A classifier or rule that checks a model's inputs or outputs. Useful as a tripwire; it has error rates and is not a security boundary.", "ai-security"],
    ["Attack success rate", ["ASR"], "Successful attacks divided by attempts, per category. Report it with a confidence interval.", "ai-security"],
    ["SSRF", ["server-side request forgery"], "Making a server fetch a URL the attacker chooses, often an internal one such as the cloud metadata endpoint.", "ai-security"],
    ["AI-BOM", ["ML-BOM", "AI bill of materials"], "A bill of materials listing the models, datasets, versions, licences and provenance a system uses, alongside its software components.", "ai-security"],
    ["Class", ["classes"], "A blueprint that bundles data (fields) and the operations on it (methods). Objects are made from it.", "lld"],
    ["Object", ["objects", "instance", "instances"], "One thing made from a class, with its own values: one particular parking spot, one particular ticket.", "lld"],
    ["Interface", ["interfaces"], "A contract listing methods without implementing them. Any class that implements it can be used wherever the interface is expected.", "lld"],
    ["Abstract class", ["abstract classes"], "A class that can't be created on its own: it shares code with its subclasses and leaves some methods for them to fill in.", "lld"],
    ["Encapsulation", [], "Keeping an object's data private and changing it only through its methods, so its rules can't be broken from outside.", "lld"],
    ["Inheritance", ["subclass", "subclasses"], "One class extending another to reuse and specialise it: an \"is-a\" relationship. Use sparingly; it couples the two tightly.", "lld"],
    ["Composition", [], "Building an object from other objects it holds: a \"has-a\" relationship. Usually more flexible than inheritance.", "lld"],
    ["Polymorphism", [], "Calling the same method on different objects and getting each one's own behaviour, without the caller checking types.", "lld"],
    ["SOLID", [], "Five design principles: single responsibility, open/closed, Liskov substitution, interface segregation and dependency inversion.", "lld"],
    ["Single responsibility principle", ["SRP"], "A class should have one reason to change: one job, owned by one part of the business.", "lld"],
    ["Open/closed principle", ["open-closed principle", "OCP"], "Code should be open to extension but closed to modification: add new behaviour with new classes, not by editing old ones.", "lld"],
    ["Liskov substitution principle", ["LSP"], "A subclass must work anywhere its parent is expected, without surprising the caller.", "lld"],
    ["Interface segregation principle", ["ISP"], "Prefer several small interfaces to one large one, so no class must implement methods it doesn't need.", "lld"],
    ["Dependency inversion principle", ["DIP"], "High-level code should depend on interfaces, not on concrete classes; the concrete ones are plugged in from outside.", "lld"],
    ["Dependency injection", [], "Passing an object the things it needs (a clock, a store, a strategy) instead of letting it create them, so they can be swapped and tested.", "lld"],
    ["Design pattern", ["design patterns"], "A named, reusable solution to a common design problem, such as strategy, observer or state.", "lld"],
    ["Strategy pattern", ["strategy"], "Put each interchangeable algorithm (pricing, spot finding, splitting) behind one interface and choose one at runtime.", "lld"],
    ["State pattern", [], "An object delegates its behaviour to a state object and swaps it as it changes state, replacing long if/else chains.", "lld"],
    ["Observer pattern", ["observer", "observers", "pub-sub"], "Subscribers register with a subject and are notified when it changes, without the subject knowing what they do.", "lld"],
    ["Factory", ["factory method", "factories"], "A method or class whose job is to create objects, so callers don't need to know which concrete class they get.", "lld"],
    ["Singleton", ["singletons"], "A class with exactly one instance. Handy for a shared resource, but it hides dependencies and complicates tests.", "lld"],
    ["Decorator pattern", ["decorator"], "Wrap an object in another with the same interface to add behaviour (logging, caching) without changing it.", "lld"],
    ["Builder pattern", ["builder"], "Build a complex object step by step with named setters, instead of a constructor with many arguments.", "lld"],
    ["Enum", ["enums"], "A type with a fixed set of named values, such as SpotSize.SMALL, MEDIUM, LARGE.", "lld"],
    ["UML", [], "Unified Modeling Language: standard notation for drawing software designs. Interviews need only class and sequence diagrams.", "lld"],
    ["Class diagram", ["class diagrams"], "A drawing of classes with their fields, methods and relationships (has-a, is-a, uses).", "lld"],
    ["Sequence diagram", ["sequence diagrams"], "A drawing of one interaction over time: which object calls which, in what order.", "lld"],
    ["Race condition", ["race conditions"], "A bug where the result depends on the timing of two threads, such as two people booking the same seat at once.", "lld"],
    ["Lock", ["locks", "mutex", "mutexes"], "A guard that lets only one thread at a time run a piece of code, so shared data isn't corrupted.", "lld"],
    ["Thread-safe", ["thread safety"], "Correct even when many threads call it at the same time.", "lld"],
    ["Deadlock", ["deadlocks"], "Two threads each waiting for a lock the other holds, so neither can ever continue.", "lld"],
    ["Invariant", ["invariants"], "A rule that must always hold, such as \"a seat is booked at most once\"; the class's methods protect it.", "lld"],
    ["Architecture style", ["architecture styles", "style", "styles"], "A named bundle of structural choices: how many things are deployed, how parts talk, where data lives and which way dependencies point.", "styles"],
    ["Deployable unit", ["deployable units"], "Something built and released on its own: a monolith is one, each microservice is another.", "styles"],
    ["Modular monolith", [], "One deployable application divided inside into modules with enforced boundaries and their own data.", "styles"],
    ["Layer", ["layers"], "A slice of code with one technical job (screens, rules, data access); each calls only the layer below.", "styles"],
    ["Port", ["ports"], "An interface the business core defines for talking to the outside world: \"charge a card\", \"find a dock\".", "styles"],
    ["Adapter", ["adapters"], "Code that connects a port to a real technology: a web controller, a database repository, a payment SDK.", "styles"],
    ["Plugin", ["plugins"], "A separately built part that a stable core loads to add or change behaviour, through a contract the core owns.", "styles"],
    ["Tier", ["tiers"], "A part of the system that runs on its own machines, such as the web tier or the database tier.", "styles"],
    ["Event", ["events"], "A record that something happened (\"ride ended\"), published so that any interested part can react.", "styles"],
    ["Broker", ["brokers"], "A go-between that receives requests or messages and passes them to whoever can handle them.", "styles"],
    ["Filter", ["filters"], "One self-contained processing step in a pipeline: it reads input, transforms it and passes it on.", "styles"],
    ["Processing unit", ["processing units"], "In space-based architecture, a copy of the application holding its working data in replicated memory.", "styles"],
    ["Peer", ["peers"], "A participant that both requests and supplies resources, with no central server in charge.", "styles"],
    ["Cell", ["cells"], "One complete, independent copy of a system serving a slice of the customers, so a failure stays inside it.", "styles"],
    ["Coupling", [], "How much one part has to change when another does. Lower is easier to change and deploy separately.", "styles"],
    ["Design pattern", ["design patterns", "pattern", "patterns"], "A named, proven arrangement of classes and objects for a problem that keeps coming back, adapted each time it's used.", "design-patterns"],
    ["Interface", ["interfaces"], "The methods a caller can rely on, with no code behind them. Python uses an abstract base class or protocol.", "design-patterns"],
    ["Concrete class", ["concrete classes"], "A real class you can create, as opposed to an interface or abstract class.", "design-patterns"],
    ["Abstract class", ["abstract classes", "abstract base class"], "A class that can't be created on its own; it declares methods its subclasses must fill in.", "design-patterns"],
    ["Composition", [], "An object holding other objects and using them, instead of inheriting from them.", "design-patterns"],
    ["Delegation", ["delegates", "delegate"], "Passing a call on to an object you hold, so it does the work.", "design-patterns"],
    ["Polymorphism", [], "Calling the same method on different classes and getting each class's own behaviour.", "design-patterns"],
    ["Simple factory", ["simple factories"], "One function that picks which class to create from data, such as a kind stored in a database row.", "design-patterns"],
    ["Open-closed principle", ["open-closed"], "Code should be open to extension and closed to modification: add a class rather than edit a working one.", "design-patterns"],
    ["Coupling", [], "How much one class has to change when another does. Patterns mostly exist to lower it.", "design-patterns"],
  ];
  const SKIP = "a, code, pre, kbd, button, summary, strong, b, th, h1, h2, h3, h4, script, style, svg, .viz, .gl, .gl-demo, .tag, .ds, .toc, .eyebrow, .opts, .glossary-list, .topbar, .sidenav, footer, label, .widget .ctl, .ctxlegend, .no-gl, .listen";

  const pageTrack = () => (document.body && document.body.dataset.track) || "coding";
  const inTrack = (g) => (g[3] || "coding") === pageTrack();

  function bootGlossary() {
    const root = document.querySelector("main") || document.querySelector(".wrap");
    if (!root) return;
    const lookup = new Map();
    GLOSSARY.forEach((g, id) => { if (inTrack(g)) [g[0], ...g[1]].forEach((w) => lookup.set(w.toLowerCase(), id)); });
    if (!lookup.size) return;
    const words = [...lookup.keys()].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const re = new RegExp(`(?<![\\w-])(${words.join("|")})(?:s|es)?(?![\\w-])`, "gi");
    // Each problem is its own scope (people jump straight to one), and so is the rest of the page.
    // Inside problems, skip the page's own topic ("DFS" on the DFS page): it's underlined once in the page text.
    const scopes = [...root.querySelectorAll("details.problem")];
    const h1 = (root.querySelector("h1") || {}).textContent || "";
    const own = new Set();
    h1.replace(re, (m, w) => { own.add(lookup.get(w.toLowerCase())); return m; });
    const scan = (scope, isPage) => {
      const seen = new Set(isPage ? [] : own);
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
        acceptNode: (t) => {
          const p = t.parentElement;
          if (!p || p.closest(SKIP) || !t.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          if (isPage && p.closest("details.problem")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      const texts = [];
      while (walker.nextNode()) texts.push(walker.currentNode);
      texts.forEach((t) => {
        let node = t;
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(node.nodeValue))) {
          const id = lookup.get(m[1].toLowerCase());
          if (seen.has(id)) continue;
          seen.add(id);
          const hit = node.splitText(m.index);
          node = hit.splitText(m[0].length);
          const span = document.createElement("span");
          span.className = "gl"; span.tabIndex = 0; span.dataset.gl = id;
          span.textContent = hit.nodeValue;
          hit.replaceWith(span);
          re.lastIndex = 0;
        }
      });
    };
    scan(root, true);
    scopes.forEach((s) => scan(s, false));

    const tip = document.createElement("div");
    tip.className = "gl-tip"; tip.id = "gl-tip"; tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);
    let current = null;
    const hide = () => { tip.classList.remove("show"); current = null; };
    const show = (el) => {
      const [term, , def] = GLOSSARY[+el.dataset.gl];
      tip.innerHTML = `<b>${esc(term)}</b>${esc(def)}`;
      tip.classList.add("show");
      current = el;
      place();
    };
    // Keep the tip next to its term; hide it once the term scrolls out of view.
    const place = () => {
      if (!current) return;
      const r = current.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      if (r.bottom < 0 || r.top > window.innerHeight) return hide();
      const left = Math.max(16, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 16));
      const top = r.bottom + 8 + h < window.innerHeight ? r.bottom + 8 : Math.max(8, r.top - h - 8);
      tip.style.left = left + "px"; tip.style.top = top + "px";
    };
    document.addEventListener("mouseover", (e) => { const g = e.target.closest && e.target.closest(".gl"); if (g) show(g); });
    document.addEventListener("mouseout", (e) => { const g = e.target.closest && e.target.closest(".gl"); if (g && !g.contains(e.relatedTarget)) hide(); });
    document.addEventListener("focusin", (e) => { if (e.target.classList && e.target.classList.contains("gl")) show(e.target); });
    document.addEventListener("focusout", (e) => { if (e.target.classList && e.target.classList.contains("gl")) hide(); });
    document.addEventListener("click", (e) => { const g = e.target.closest && e.target.closest(".gl"); if (g) { if (current === g) hide(); else show(g); } else if (current) hide(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
  }

  /** Fill <dl class="glossary-list"> with every term (used by start-here.html). */
  function glossaryList(target) {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return;
    el.innerHTML = GLOSSARY.filter(inTrack).sort((a, b) => a[0].localeCompare(b[0])).map(([term, alts, def]) =>
      `<div id="g-${term.toLowerCase().replace(/[^a-z0-9]+/g, "-")}"><dt>${esc(term)}${alts.length ? ` <span class="idx">(${alts.map(esc).join(", ")})</span>` : ""}</dt><dd>${esc(def)}</dd></div>`).join("");
  }

  /* ---------- sketch mode: redraw diagram boxes in a hand-drawn whiteboard style ----------
   * Optional and online-only: Rough.js (pinned, integrity-checked) and a handwriting font load from CDNs the
   * first time it's switched on. If they can't load, diagrams simply stay as they are. */
  const SKETCH_KEY = "ik-sketch-v1";
  const ROUGH_SRC = "https://cdn.jsdelivr.net/npm/roughjs@4.6.6/bundled/rough.js";
  const ROUGH_SRI = "sha384-1NLkwxMO2sOqcq7rQkFBhIAUJtbt8ziLxhVKVgKfFGMEU8pF+GEq5LVogviveup6";
  let roughP = null, sketchObs = null, sketchQueued = false;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
  function loadRough() {
    if (window.rough) return Promise.resolve(window.rough);
    if (roughP) return roughP;
    roughP = new Promise((res, rej) => {
      const sc = document.createElement("script");
      sc.src = ROUGH_SRC; sc.integrity = ROUGH_SRI; sc.crossOrigin = "anonymous";
      sc.onload = () => (window.rough ? res(window.rough) : rej()); sc.onerror = rej;
      document.head.appendChild(sc);
      if (!document.getElementById("ik-sketch-font")) {
        const l = document.createElement("link");
        l.id = "ik-sketch-font"; l.rel = "stylesheet";
        l.href = "https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap";
        document.head.appendChild(l);
      }
    });
    return roughP;
  }
  function roughenAll() {
    sketchQueued = false;
    if (!window.rough || !document.documentElement.classList.contains("sketch")) return;
    if (sketchObs) sketchObs.disconnect();
    document.querySelectorAll("svg.flow").forEach((svg) => {
      const rc = window.rough.svg(svg);
      svg.querySelectorAll("g.fn").forEach((g, n) => {
        const r = g.querySelector("rect");
        if (!r) return;
        const cs = getComputedStyle(r), key = [r.getAttribute("x"), r.getAttribute("y"), r.getAttribute("width"), cs.fill, cs.stroke].join("|");
        const old = g.querySelector(":scope > .rough");
        if (old && old.dataset.key === key) return;
        if (old) old.remove();
        const x = +r.getAttribute("x"), y = +r.getAttribute("y"), w = +r.getAttribute("width"), h = +r.getAttribute("height");
        const node = rc.rectangle(x + 1, y + 1, w - 2, h - 2, { seed: n + 7, roughness: 1.3, bowing: 1.5, stroke: cs.stroke, strokeWidth: Math.max(1.4, parseFloat(cs.strokeWidth) || 1.5), fill: cs.fill, fillStyle: "solid" });
        node.classList.add("rough"); node.dataset.key = key;
        g.insertBefore(node, g.firstChild);
      });
    });
    if (sketchObs) sketchObs.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  }
  function queueRoughen() { if (!sketchQueued) { sketchQueued = true; requestAnimationFrame(roughenAll); } }
  function setSketch(on, btn) {
    document.documentElement.classList.toggle("sketch", on);
    document.querySelectorAll(".sketch-toggle").forEach((b) => b.setAttribute("aria-pressed", String(on)));
    store.set(SKETCH_KEY, on ? "1" : "0");
    if (!on) { document.querySelectorAll("svg.flow .rough").forEach((n) => n.remove()); if (sketchObs) sketchObs.disconnect(); return; }
    loadRough().then(() => {
      if (!sketchObs) sketchObs = new MutationObserver((ms) => { if (ms.some((m) => !(m.target.closest && m.target.closest(".rough")))) queueRoughen(); });
      roughenAll();
    }, () => {
      document.documentElement.classList.remove("sketch");
      document.querySelectorAll(".sketch-toggle").forEach((b) => { b.setAttribute("aria-pressed", "false"); b.title = "Sketch mode needs an internet connection"; });
    });
  }
  function bootSketch() {
    const bar = document.querySelector(".topbar");
    if (!bar || !document.querySelector("svg.flow")) return;   // only on pages with diagrams
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "sketch-toggle"; btn.setAttribute("aria-pressed", "false");
    btn.title = "Draw diagrams in a hand-sketched whiteboard style";
    btn.innerHTML = '<span aria-hidden="true">✎</span><span class="sketch-label">Sketch diagrams</span>';
    btn.setAttribute("aria-label", "Sketch diagrams: draw them in a hand-drawn whiteboard style");
    bar.insertBefore(btn, bar.querySelector(".search-btn") || bar.querySelector(".nav-toggle"));
    // On phones the top bar has no room: the same toggle lives in the menu drawer instead.
    const nav = document.getElementById("sidenav"), inNav = btn.cloneNode(true);
    if (nav) { inNav.classList.add("in-nav"); nav.insertBefore(inNav, nav.querySelector(".sn-title")); }
    [btn, inNav].forEach((b) => b.addEventListener("click", () => setSketch(b.getAttribute("aria-pressed") !== "true", b)));
    if (store.get(SKETCH_KEY) === "1") setSketch(true, btn);
  }

  // Site-wide search: the top bar's Search button, "/" or Ctrl/Cmd+K. The index (assets/search-index.js, built by
  // tools/search_index.py) loads the first time search opens, through a script tag so it also works from disk.
  function bootTheme() {
    const bar = document.querySelector(".topbar");
    if (!bar) return;
    const root = document.documentElement, mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const dark = () => root.dataset.theme ? root.dataset.theme === "dark" : !!(mq && mq.matches);
    const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
    const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    // One button in the top bar; on phones (no room there) a labelled twin in the menu drawer, as for Sketch.
    const btn = document.createElement("button"), inNav = document.createElement("button");
    btn.type = inNav.type = "button"; btn.className = "theme-toggle"; inNav.className = "theme-toggle in-nav";
    const paint = () => {
      const d = dark(), label = d ? "Switch to light mode" : "Switch to dark mode";
      btn.innerHTML = d ? SUN : MOON;
      inNav.innerHTML = (d ? SUN : MOON) + `<span>${d ? "Light mode" : "Dark mode"}</span>`;
      [btn, inNav].forEach((b) => { b.setAttribute("aria-label", label); b.title = label; });
    };
    [btn, inNav].forEach((b) => (b.onclick = () => {
      const next = dark() ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("ik-theme", next); } catch (e) {}
      paint();
    }));
    if (mq && mq.addEventListener) mq.addEventListener("change", paint);
    paint();
    bar.insertBefore(btn, bar.querySelector(".search-btn") || bar.querySelector(".nav-toggle"));
    const nav = document.getElementById("sidenav");
    if (nav) nav.insertBefore(inNav, nav.querySelector(".sn-title"));
  }
  function bootSearch() {
    const btn = document.querySelector(".topbar .search-btn");
    if (!btn) return;
    const root = btn.getAttribute("data-root") || "";
    const here = document.body.getAttribute("data-track") || "coding";
    const TRACKS = [["", "All"], ["Coding", "Coding"], ["System design", "System design"], ["Software architecture", "Architecture"], ["AI engineering", "AI engineering"]];
    const KIND = { pg: "Page", s: "Section", t: "Up close", u: "Under the hood", p: "Problem", g: "Glossary" };
    const BOOST = { pg: 3, u: 2, t: 2, s: 1, g: -2, p: 0 };
    const TRY = ["sliding window", "consistent hashing", "rate limiter", "RAG", "two sum", "B-tree", "saga", "embeddings"];
    const herLabel = { coding: "Coding", "system-design": "System design", architecture: "Software architecture", ai: "AI engineering" }[here] || "Coding";
    const norm = (t) => String(t || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
    const words = (t) => norm(t).split(/[^a-z0-9+#]+/).filter(Boolean);
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    let docs = null, loading = null, ov, input, list, status, chips, results = [], sel = 0, track = "", lastFocus = null;

    function load() {
      if (docs) return Promise.resolve();
      if (!loading) loading = new Promise((ok, fail) => {
        if (window.IK_SEARCH) return ok();
        const s = document.createElement("script");
        s.src = root + "assets/search-index.js"; s.onload = ok; s.onerror = fail;
        document.head.appendChild(s);
      }).then(() => {
        const ix = window.IK_SEARCH; docs = [];
        const mk = (kind, label, alt, ctx, kw, text, href, trk) =>
          docs.push({ kind, label, ctx, text, href, track: trk, L: words(label + " " + alt), K: words(kw), C: words(ctx), D: words(text), n: norm(label.replace(/^[A-Z]?\d+ · /, "")) });
        ix.pages.forEach(([url, title, trk, desc]) => mk("pg", title, "", trk, "", desc, url, trk));
        ix.entries.forEach(([pi, label, anchor, kind, kw]) => {
          const p = ix.pages[pi];
          mk(kind, label, "", p[1], kw, "", p[0] + "#" + anchor, p[2]);
          docs[docs.length - 1].kw = kw;
        });
        ix.glossary.forEach(([term, alts, def, url, trk]) => mk("g", term, alts, trk + " glossary", alts, def, url, trk));
      });
      return loading;
    }

    // Every query word must match the start of some word. Matches in the name count most, then tags, page, text.
    function score(d, q, phrase) {
      let total = 0;
      for (const w of q) {
        let best = 0;
        for (const [arr, full, pre] of [[d.L, 10, 6], [d.K, 4, 3], [d.C, 2.5, 1.5], [d.D, 1.5, 1]]) {
          for (const x of arr) {
            const v = x === w ? full : (x.startsWith(w) ? pre : 0);
            if (v > best) best = v;
          }
          if (best >= full) break;
        }
        if (!best) return 0;
        total += best;
      }
      if (d.n === phrase) total += 15;
      else if (d.n.startsWith(phrase)) total += 8;
      else if (q.length > 1 && d.n.includes(phrase)) total += 5;
      return total + BOOST[d.kind] + (d.track === herLabel ? 1 : 0);
    }

    function mark(t, q) {
      let h = esc(t);
      if (!q.length) return h;
      const re = new RegExp("(^|[^a-z0-9])(" + q.map((w) => w.replace(/[.*+?^${}()|[\]\\#]/g, "\\$&")).join("|") + ")", "gi");
      return h.replace(re, "$1<mark>$2</mark>");
    }
    function clip(t, q) {
      if (!t || t.length <= 150) return t;
      const i = q.length ? norm(t).indexOf(q[0]) : -1;
      const a = i > 60 ? t.lastIndexOf(" ", i - 40) + 1 : 0;
      return (a ? "… " : "") + t.slice(a, a + 150).replace(/\s+\S*$/, "") + " …";
    }

    function run() {
      const raw = input.value.trim(), q = words(raw), phrase = norm(raw).replace(/\s+/g, " ");
      if (!q.length) {
        results = [];
        list.innerHTML = "";
        status.innerHTML = "Search every pattern, problem, module, design, deep dive and glossary term. Try: " +
          TRY.map((t) => `<button type="button" class="iks-try">${esc(t)}</button>`).join(" ");
        return;
      }
      if (!docs) { status.textContent = "Loading the index…"; return; }
      const hits = [];
      for (const d of docs) {
        if (track && d.track !== track) continue;
        const s = score(d, q, phrase);
        if (s) hits.push([s, d]);
      }
      hits.sort((a, b) => b[0] - a[0] || a[1].label.length - b[1].label.length);
      results = hits.slice(0, 30).map((h) => h[1]); sel = 0;
      status.textContent = hits.length ? `${hits.length} result${hits.length === 1 ? "" : "s"}${hits.length > 30 ? ", showing the best 30" : ""}` : `Nothing matches “${raw}”${track ? " in " + track + ". Try All tracks" : ""}.`;
      list.innerHTML = results.map((d, i) => {
        const where = d.kind === "pg" ? d.track : d.ctx;
        const text = d.kind === "pg" || d.kind === "g" ? clip(d.text, q) : "";
        const tags = d.kind === "p" ? (d.kw ? `<span class="iks-tags">${esc(d.kw.split(", ").join(" · "))}</span>` : "") : "";
        return `<a class="iks-r" role="option" id="iks-${i}" href="${esc(root + d.href)}" aria-selected="${i === 0}">` +
          `<span class="iks-k k-${d.kind}">${KIND[d.kind]}</span>` +
          `<span class="iks-b"><span class="iks-l">${mark(d.label, q)}</span><span class="iks-w">${esc(where)}${d.kind === "pg" || d.kind === "g" ? "" : " · " + esc(d.track)}</span>` +
          (text ? `<span class="iks-d">${mark(text, q)}</span>` : "") + tags + `</span></a>`;
      }).join("");
      setSel(0);
    }

    function setSel(i) {
      if (!results.length) { input.removeAttribute("aria-activedescendant"); return; }
      sel = (i + results.length) % results.length;
      list.querySelectorAll(".iks-r").forEach((a, j) => a.setAttribute("aria-selected", j === sel ? "true" : "false"));
      const a = document.getElementById("iks-" + sel);
      input.setAttribute("aria-activedescendant", a.id);
      a.scrollIntoView({ block: "nearest" });
    }

    function build() {
      ov = document.createElement("div");
      ov.className = "iks"; ov.hidden = true;
      ov.innerHTML =
        '<div class="iks-box" role="dialog" aria-modal="true" aria-label="Search the site">' +
        '<div class="iks-top"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m16.5 16.5 4.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' +
        '<input type="search" placeholder="Search patterns, problems, modules, terms…" aria-label="Search the site" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="iks-list">' +
        '<button type="button" class="iks-x" aria-label="Close search">Esc</button></div>' +
        '<div class="iks-f" role="group" aria-label="Track">' + TRACKS.map(([v, l]) => `<button type="button" data-t="${v}" aria-pressed="${v === "" ? "true" : "false"}">${l}</button>`).join("") + "</div>" +
        '<div class="iks-s" aria-live="polite"></div><div class="iks-list" id="iks-list" role="listbox" aria-label="Results"></div>' +
        '<div class="iks-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>';
      document.body.appendChild(ov);
      input = ov.querySelector("input"); list = ov.querySelector(".iks-list"); status = ov.querySelector(".iks-s"); chips = ov.querySelectorAll(".iks-f button");
      input.addEventListener("input", run);
      input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); setSel(sel + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setSel(sel - 1); }
        else if (e.key === "Enter" && results[sel]) { e.preventDefault(); go(document.getElementById("iks-" + sel).href); }
      });
      ov.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.preventDefault(); close(); }
        else if (e.key === "Tab") {   // keep focus inside the dialog
          const f = [...ov.querySelectorAll("input, button, a")].filter((x) => x.offsetParent);
          if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        }
      });
      ov.addEventListener("click", (e) => {
        if (e.target === ov || e.target.closest(".iks-x")) return close();
        const t = e.target.closest(".iks-try");
        if (t) { input.value = t.textContent; run(); input.focus(); return; }
        const c = e.target.closest(".iks-f button");
        if (c) { track = c.getAttribute("data-t"); chips.forEach((b) => b.setAttribute("aria-pressed", b === c ? "true" : "false")); run(); input.focus(); return; }
        const r = e.target.closest(".iks-r");
        if (r && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); go(r.href); }
      });
    }

    function go(href) {
      close(false);
      const u = new URL(href, location.href);
      if (u.pathname === location.pathname && u.hash) {
        const t = document.getElementById(decodeURIComponent(u.hash.slice(1)));
        if (t && location.hash !== u.hash) { location.hash = u.hash; return; }   // hashchange runs openTarget
        if (t) window.dispatchEvent(new HashChangeEvent("hashchange"));
      } else location.href = href;
    }

    function open() {
      if (!ov) build();
      if (!ov.hidden) return;
      lastFocus = document.activeElement;
      ov.hidden = false; document.documentElement.classList.add("iks-open");
      input.focus(); input.select(); run();
      load().then(run, () => { status.textContent = "Couldn't load the search index (assets/search-index.js)."; });
    }
    function close(restore) {
      if (!ov || ov.hidden) return;
      ov.hidden = true; document.documentElement.classList.remove("iks-open");
      if (restore !== false && lastFocus && lastFocus.focus) lastFocus.focus();
    }

    btn.addEventListener("click", open);
    btn.addEventListener("pointerenter", () => load().catch(() => {}), { once: true });   // warm the index on hover
    document.addEventListener("keydown", (e) => {
      const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey) && !e.altKey) { e.preventDefault(); open(); }
      else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(); }
    });
  }

  // Phones and tablets: the left sidebar (the track's menu) is a drawer opened by the top bar's Menu button.
  // A copy-link button on every heading, "up close" block and collapsible section that has an id,
  // so any part of a page can be shared. The link uses the page's canonical URL when it has one.
  function bootAnchors() {
    const root = document.querySelector("main") || document.querySelector(".wrap");
    if (!root || !navigator) return;
    const canon = document.querySelector('link[rel="canonical"]');
    const base = (canon && canon.href) || location.href.split("#")[0];
    const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg>';
    const copy = (text) => {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
      return new Promise((ok, fail) => {
        const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy") ? ok() : fail(); } catch (e) { fail(e); } finally { ta.remove(); }
      });
    };
    root.querySelectorAll("h2[id], h3[id], section.tech[id], details[id]").forEach((el) => {
      if (el.closest(".viz, .widget, .toc, .glossary-list")) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "anchor-copy"; b.title = "Copy link to this section";
      b.setAttribute("aria-label", "Copy link to this section");
      b.innerHTML = ICON + '<span class="ac-done">Copied</span>';
      b.addEventListener("click", (e) => {
        e.preventDefault(); e.stopPropagation();   // inside a <summary>, don't toggle the section
        const url = base + "#" + el.id;
        const done = () => { b.classList.add("copied"); b.title = "Link copied"; clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("copied"); b.title = "Copy link to this section"; }, 1800); };
        copy(url).then(done, () => { history.replaceState(null, "", "#" + el.id); b.title = "Copy the link from the address bar"; });
      });
      if (el.matches("section.tech")) { const h = el.querySelector(".tech-h > h3, .tech-h > h4"); if (h) h.after(b); else el.prepend(b); }
      else if (el.tagName === "DETAILS") { const sm = el.querySelector(":scope > summary"); if (sm) sm.appendChild(b); }
      else el.appendChild(b);
    });
  }

  function bootSideNav() {
    const btn = document.querySelector(".topbar .nav-toggle"), nav = document.getElementById("sidenav");
    if (!btn || !nav) return;
    const root = document.documentElement, label = btn.querySelector(".nav-toggle-label");
    const set = (open) => {
      root.classList.toggle("nav-open", open);
      btn.setAttribute("aria-expanded", String(open));
      if (label) label.textContent = open ? "Close" : "Menu";
    };
    btn.addEventListener("click", () => set(!root.classList.contains("nav-open")));
    const scrim = document.querySelector(".sn-scrim");
    if (scrim) scrim.addEventListener("click", () => set(false));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && root.classList.contains("nav-open")) { set(false); btn.focus(); }
    });
    if (window.matchMedia) window.matchMedia("(min-width: 1000px)").addEventListener("change", (m) => { if (m.matches) set(false); });
    // Keep the current page in view in a long sidebar.
    const cur = nav.querySelector('[aria-current="page"]');
    if (cur && cur.offsetTop > nav.clientHeight * 0.7) nav.scrollTop = cur.offsetTop - nav.clientHeight / 3;
  }

  // Wide tables scroll sideways inside their own box instead of widening the page.
  function wrapTables() {
    document.querySelectorAll("main table, .wrap table").forEach((t) => {
      if (t.parentElement.classList.contains("table-scroll") || t.closest(".viz, .trace-viz")) return;  // players redraw themselves
      const box = document.createElement("div");
      box.className = "table-scroll";
      t.parentNode.insertBefore(box, t);
      box.appendChild(t);
    });
  }

  /* ---------- guided tours for the coding pages (the other tracks write their own with Viz.tour) ---------- */
  function bootPageTours() {
    if (document.body.dataset.track || document.getElementById("tour")) return;
    const $ = (s) => document.querySelector(s), h1 = $("main h1, .wrap h1, h1");
    const after = (sel, anchor) => { const a = $(anchor); return a ? [...document.querySelectorAll(sel)].find((x) => a.compareDocumentPosition(x) & 4) : null; };
    const mark = (el, id) => { if (el && !el.id) el.id = id; return el ? "#" + el.id : null; };
    let steps = null;
    if ($("h2#what") && $("h2#problems")) {
      const name = h1 ? h1.textContent.trim() : "this pattern", n = document.querySelectorAll("details.problem").length;
      steps = [
        { el: "h2#what", title: "1 · The idea", text: `What ${name} is for, in plain words, before any code.` },
        { el: mark(after(".viz, div[id^='viz-']", "h2#how"), "tour-demo") || "h2#how", title: "2 · Watch it move", text: "Press Play, or click the player and use the ← → keys. Pointers slide to their new box and changed values pop, so you can follow every move." },
        { el: "h2#identify", title: "3 · Spot it", text: "The clues in a problem statement that say this pattern applies." },
        { el: "h2#template", title: "4 · The template", text: "One short template to memorise. Most problems below are small changes to it." },
        { el: "h2#remember", title: "5 · Make it stick", text: "A memory hook and a recap you can rebuild from memory." },
        { el: mark(document.querySelector("details.problem"), "tour-problem") || "h2#problems", title: `6 · ${n || "The"} solved problems`, text: "Each one has hints, the idea, the solution in Python, TypeScript and Java, and a step-through of a real run of the code." },
        { el: "h2#quiz", title: "7 · Check yourself", text: "A short quiz. The questions also go into your review deck." },
        { el: "h2#practice", title: "8 · Practice in order", text: "The same problems from easiest to hardest, with the twist each one adds." },
      ];
    } else if ($("h2#beginner") && $("h2#map")) {
      steps = [
        { el: "h2#how-to-use", title: "1 · How to use this course", text: "Learn one pattern at a time: the idea, how it moves, how to spot it, then solved problems." },
        { el: "h2#beginner", title: "2 · Start from zero", text: "New to coding interviews? Follow this path in order." },
        { el: "h2#map", title: "3 · The 24 patterns", text: "Every pattern at a glance, each with its memory hook. Learn the hooks first." },
        { el: "h2#identify", title: "4 · Pattern finder", text: "Answer a few questions about a problem until one or two patterns are left." },
        { el: "h2#method", title: "5 · A method for any problem", text: "Six steps (UMPIRE) that keep you moving in an interview." },
        { el: "h2#plan", title: "6 · An 8-week plan", text: "A study schedule if you want one." },
      ];
    } else if ($("h2#bigo") && $("h2#recursion")) {
      steps = [
        { el: "h2#bigo", title: "1 · Big-O", text: "How to tell whether a solution is fast enough, before you write it." },
        { el: "h2#structures", title: "2 · Core data structures", text: "The structures interviews use, and what each operation costs." },
        { el: "h2#recursion", title: "3 · Recursion", text: "How a recursive call goes down and comes back, one call at a time." },
        { el: "h2#first", title: "4 · Your first problem", text: "Two Sum from reading the statement to a finished solution." },
        { el: "h2#next", title: "5 · Where to go next", text: "Which pattern page to open first." },
      ];
    }
    if (!steps) return;
    const lede = $("p.lede") || h1;
    if (!lede) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "tour-btn"; b.id = "tour"; b.textContent = "▶ Take the 60-second tour of this page";
    lede.insertAdjacentElement("afterend", b);
    tour(b, steps.filter((s) => s.el));
  }

  document.addEventListener("DOMContentLoaded", () => {
    bootPageTours();
    bootSideNav();
    bootSketch();
    bootTheme();
    bootSearch();
    wrapTables();
    bootCodeTabs();
    bootTraces();
    bootGlossary();
    bootAnchors();
    // Open a collapsed <details> solution when its #p-NNN link is followed or the page loads with that hash.
    const openTarget = () => {
      if (typeof location === "undefined" || !location.hash) return;
      const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (!t) return;
      if (t.id.startsWith("g-")) { t.scrollIntoView({ block: "center" }); t.classList.remove("g-hit"); void t.offsetWidth; t.classList.add("g-hit"); return; }
      // Open the target if it's collapsible, and every collapsed section around it, then bring it into view.
      if (t.tagName === "DETAILS") t.open = true;
      for (let d = t.parentElement && t.parentElement.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
      const go = () => t.scrollIntoView();
      go(); requestAnimationFrame(go);
      if (document.readyState !== "complete") window.addEventListener("load", go, { once: true });
      t.classList.remove("anchor-hit"); void t.offsetWidth; t.classList.add("anchor-hit");
    };
    if (typeof window.addEventListener === "function") window.addEventListener("hashchange", openTarget);
    openTarget();
    document.querySelectorAll("pre > code.python, pre > code.language-python").forEach((el) => {
      el.innerHTML = highlightPython(el.textContent);
    });
    document.querySelectorAll("pre > code.typescript, pre > code.java").forEach((el) => {
      el.innerHTML = highlight(el.textContent, el.classList.contains("java") ? "java" : "ts");
    });
    document.querySelectorAll("pre").forEach((pre) => {
      const b = document.createElement("button");
      b.className = "copy"; b.textContent = "Copy";
      b.onclick = () => {
        const text = pre.querySelector("code") ? pre.querySelector("code").textContent : pre.textContent;
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(
          () => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1200); },
          () => { b.textContent = "Select & ⌘C"; });
      };
      pre.appendChild(b);
    });
    // TOC scroll-spy
    const links = [...document.querySelectorAll(".toc a[href^='#']")];
    if (links.length && "IntersectionObserver" in window) {
      const map = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
      const io = new IntersectionObserver((ents) => ents.forEach((en) => {
        if (en.isIntersecting) { links.forEach((l) => l.classList.remove("active")); const a = map.get(en.target.id); if (a) a.classList.add("active"); }
      }), { rootMargin: "-20% 0px -70% 0px" });
      map.forEach((_, k) => { const t = document.getElementById(k); if (t) io.observe(t); });
    }
    // Under the last quiz on a page, link to this track's review deck, filtered to this page's cards.
    const quizzes = document.querySelectorAll(".quiz-q"), home = document.querySelector(".sidenav .sn-title");
    if (quizzes.length && home && !/review\.html$/.test(location.pathname)) {
      const rv = new URL(home.getAttribute("href").replace(/index\.html$/, "") + "review.html", location.href);
      const topic = location.href.split(/[?#]/)[0].replace(rv.href.replace(/review\.html$/, ""), "");
      const p = document.createElement("p");
      p.className = "review-link";
      p.innerHTML = `<a href="${rv.href}?topic=${encodeURIComponent(topic)}#review">Add these to your review deck →</a> Spaced repetition brings each question back just before you'd forget it.`;
      const last = quizzes[quizzes.length - 1], box = last.closest(".card") || last;
      box.insertAdjacentElement("afterend", p);
    }
    // Quizzes: <div class="quiz-q" data-answer="Sliding Window"><p>..</p><div class="opts"><button>..</button></div><div class="why">..</div></div>
    document.querySelectorAll(".quiz-q").forEach((q) => {
      q.querySelectorAll(".opts button").forEach((b) => b.addEventListener("click", () => {
        if (q.classList.contains("answered")) return;
        q.classList.add("answered");
        const ok = b.textContent.trim() === q.dataset.answer;
        b.classList.add(ok ? "right" : "wrong");
        if (!ok) q.querySelectorAll(".opts button").forEach((x) => { if (x.textContent.trim() === q.dataset.answer) x.classList.add("right"); });
      }));
    });
  });

  /** The two-person audio player (<section class="listen">, written by the toolkit's audio_build.py).
   * Plays the Opus file; if the browser can't (or the file fails), the browser's own voices read the same script. */
  function listen(sec) {
    const D = JSON.parse(sec.querySelector(".lc-data").textContent), L = D.lines;
    const $ = (q) => sec.querySelector(q);
    const play = $(".lc-play"), bar = $(".lc-bar"), fill = $(".lc-bar span"), time = $(".lc-time"), note = $(".lc-note");
    const panel = $(".lc-panel"), txBtn = $(".lc-tx"), rateBtn = $(".lc-rate"), items = sec.querySelectorAll(".lc-lines li");
    const follow = $(".lc-follow"), asks = $(".lc-asks");
    const RATES = [1, 1.25, 1.5, 1.75, 2, 0.75];
    const key = "listen:" + location.pathname;
    let rate = 1, cur = -1, shownAnchor = "", asked = new Set(), playing = false, mode = "audio", audio = null, sp = { i: 0, t0: 0 };
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    const lineAt = (t) => { let lo = 0, hi = L.length - 1, a = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (L[m][2] <= t + 0.01) { a = m; lo = m + 1; } else hi = m - 1; } return a; };
    const now = () => mode === "audio" ? (audio ? audio.currentTime : 0) : (L[sp.i] ? L[sp.i][2] + Math.min((performance.now() - sp.t0) / 1000 * rate, L[sp.i][3] - L[sp.i][2]) : D.dur);
    function show(t) {
      fill.style.width = `${Math.min(100, t / D.dur * 100)}%`;
      bar.setAttribute("aria-valuenow", Math.round(t));
      time.textContent = `${fmt(t)} / ${fmt(D.dur)}`;
      const i = lineAt(t);
      if (i !== cur) {
        if (items[cur]) items[cur].classList.remove("on");
        cur = i; items[i].classList.add("on");
        if (!panel.hidden) { const box = panel.querySelector(".lc-lines"); box.scrollTop = items[i].offsetTop - box.offsetTop - 40; }
        const a = L[i][4];
        if (playing && follow.checked && a && a !== shownAnchor) {
          shownAnchor = a;
          const h = document.getElementById(a);
          if (h) h.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    }
    function setPlaying(p) {
      playing = p; sec.classList.toggle("playing", p); if (p) sec.classList.add("started");
      if (p) document.dispatchEvent(new CustomEvent("ik-audio", { detail: "episode" }));
      play.setAttribute("aria-label", p ? "Pause" : "Play the conversation");
      play.querySelector(".lc-lbl").textContent = p ? "Pause" : (now() > 0.5 ? "Resume" : "Listen");
      if ("mediaSession" in navigator) navigator.mediaSession.playbackState = p ? "playing" : "paused";
    }
    function tick() {
      if (!playing) return;
      const t = now(); show(t);
      if (mode === "audio") {
        const i = lineAt(t);
        for (const j of [i - 1, i]) if (j >= 0 && L[j][5] && asks.checked && !asked.has(j) && t >= L[j][3]) { asked.add(j); pause(); note.textContent = "Your turn: answer out loud, then press Resume."; return; }
        try { localStorage.setItem(key, String(t)); } catch (e) {}
      }
      requestAnimationFrame(tick);
    }
    // ---- browser voices (fallback)
    const synth = window.speechSynthesis;
    function voicesFor() {
      const vs = (synth && synth.getVoices() || []).filter((v) => /^en/i.test(v.lang));
      const f = vs.find((v) => /female|samantha|zira|aria|jenny|libby|sonia|google us english/i.test(v.name)) || vs[0];
      const m = vs.find((v) => v !== f && /male|daniel|david|guy|ryan|alex|fred|google uk english male/i.test(v.name)) || vs.find((v) => v !== f) || f;
      return { P: f, S: m };
    }
    function speakFrom(i) {
      synth.cancel();
      if (i >= L.length) { setPlaying(false); return; }
      const V = voicesFor(), u = new SpeechSynthesisUtterance(L[i][6] || L[i][1]);
      if (V[L[i][0]]) u.voice = V[L[i][0]];
      u.rate = rate; u.pitch = L[i][0] === "S" ? 0.95 : 1.05;
      u.onend = () => {
        if (!playing || sp.i !== i) return;
        if (L[i][5] && asks.checked && !asked.has(i)) { asked.add(i); sp.i = i + 1; sp.t0 = performance.now(); pause(); note.textContent = "Your turn: answer out loud, then press Resume."; show(L[i + 1] ? L[i + 1][2] : D.dur); return; }
        sp.i = i + 1; sp.t0 = performance.now(); speakFrom(i + 1);
      };
      sp.i = i; sp.t0 = performance.now(); synth.speak(u);
    }
    function toSpeech(why) {
      if (!synth) { note.textContent = "Audio isn't available in this browser."; setPlaying(false); return; }
      const t = audio ? audio.currentTime : 0;
      mode = "speech"; if (audio) { audio.pause(); audio.removeAttribute("src"); audio = null; }
      sp.i = lineAt(t);
      setPlaying(true); note.textContent = why; speakFrom(sp.i); requestAnimationFrame(tick);
    }
    function start() {
      note.textContent = "";
      if (mode === "speech") { setPlaying(true); speakFrom(sp.i); requestAnimationFrame(tick); return; }
      if (!audio) {
        const a = document.createElement("audio");
        if (!a.canPlayType('audio/ogg; codecs="opus"')) return toSpeech("Using your browser's voices (this browser can't play the recording).");
        audio = a; audio.preload = "auto"; audio.src = D.src; audio.playbackRate = rate;
        let resume = 0; try { resume = parseFloat(localStorage.getItem(key)) || 0; } catch (e) {}
        if (resume > 5 && resume < D.dur - 10) audio.currentTime = resume; else resume = 0;
        audio.addEventListener("playing", () => { if (resume) { note.textContent = `Picked up where you left off (${fmt(resume)}).`; resume = 0; } }, { once: true });
        audio.addEventListener("error", () => toSpeech("Using your browser's voices (the recording didn't load)."));
        audio.addEventListener("ended", () => { setPlaying(false); show(D.dur); try { localStorage.removeItem(key); } catch (e) {} });
        if ("mediaSession" in navigator) {
          navigator.mediaSession.metadata = new MediaMetadata({ title: document.querySelector("h1").textContent, artist: "InterviewKata · Sam and Priya" });
          navigator.mediaSession.setActionHandler("play", start); navigator.mediaSession.setActionHandler("pause", pause);
          navigator.mediaSession.setActionHandler("seekbackward", () => seek(now() - 10));
        }
      }
      audio.play().then(() => { setPlaying(true); requestAnimationFrame(tick); }).catch((e) => { if (e && e.name === "NotSupportedError") toSpeech("Using your browser's voices (the recording didn't load)."); });
    }
    function pause() { setPlaying(false); if (mode === "audio") { if (audio) audio.pause(); } else synth.cancel(); }
    document.addEventListener("ik-audio", (e) => { if (e.detail !== "episode" && playing) pause(); });   // one voice at a time
    function seek(t) {
      t = Math.max(0, Math.min(D.dur - 0.1, t));
      const i = lineAt(t);
      for (const j of [...asked]) if (j >= i) asked.delete(j);
      if (mode === "audio") { if (!audio) { start(); } if (audio) audio.currentTime = t; }
      else { sp.i = i; sp.t0 = performance.now(); if (playing) speakFrom(i); }
      show(mode === "audio" ? t : L[i][2]);
    }
    play.addEventListener("click", () => playing ? pause() : start());
    $(".lc-back").addEventListener("click", () => seek(now() - 10));
    rateBtn.addEventListener("click", () => {
      rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; rateBtn.textContent = rate + "×";
      if (audio) audio.playbackRate = rate; else if (mode === "speech" && playing) speakFrom(sp.i);
    });
    txBtn.addEventListener("click", () => { panel.hidden = !panel.hidden; txBtn.setAttribute("aria-expanded", String(!panel.hidden)); if (cur >= 0) show(now()); });
    items.forEach((li) => li.addEventListener("click", () => { const i = +li.dataset.i; seek(L[i][2]); if (!playing) start(); }));
    const seekAt = (x) => { const r = bar.getBoundingClientRect(); seek((x - r.left) / r.width * D.dur); };
    bar.addEventListener("click", (e) => seekAt(e.clientX));
    bar.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { seek(now() + 5); e.preventDefault(); } if (e.key === "ArrowLeft") { seek(now() - 5); e.preventDefault(); } });
    // While playing, the controls dock to the bottom of the screen once the player scrolls out of view.
    const lc = $(".lc"), mark = document.createElement("div");
    mark.style.cssText = "height:1px;margin-bottom:-1px";
    sec.insertBefore(mark, lc);
    new IntersectionObserver(([en]) => {
      const d = !en.isIntersecting && en.boundingClientRect.top < 60 && sec.classList.contains("started");
      if (d === sec.classList.contains("docked")) return;
      sec.style.paddingTop = d ? lc.offsetHeight + "px" : "";
      sec.classList.toggle("docked", d);
    }, { threshold: 0, rootMargin: "-60px 0px 0px 0px" }).observe(mark);
    try { const r = parseFloat(localStorage.getItem(key)); if (r > 5 && r < D.dur - 10) { show(r); setPlaying(false); } } catch (e) {}
  }
  document.addEventListener("DOMContentLoaded", () => document.querySelectorAll("section.listen").forEach(listen));

  window.Viz = { array, grid, stack, chips, list, tree, graph, flow, figure, figures, intervals, stepper, scene, tour, lib, trace, esc, glossaryList, tlab, highlight };
})();
