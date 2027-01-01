import examples from "./allocations.json";
import cycloneTrace from "./cyclone-46-65.json";

// The trace records visible line colours, not pathing order or hidden set 2 nodes.
export async function mountTree(panel, kind, ascendancy, signal, buildId, level) {
  const root = "/guides/tree/";
  const get = async (name) => {
    const res = await fetch(root + name + ".json", { signal });
    if (!res.ok) throw new Error(name);
    return res.json();
  };
  const [[N, variants], E, routes, ...sheets] = await Promise.all(
    [
      "nodes",
      "edges",
      "routes",
      ...Array.from({ length: 7 }, (_, i) => "icons-" + i),
    ].map(get),
  );
  const [start] = routes[kind];
  const traced = buildId === "ronarray-cyclone-master-at-arms";
  const { gold, red, blue } = cycloneTrace;
  const estimatedBonus = [7,13,20,29,34,40,45,50,54,59,62,65].filter(x => x <= level).length * 2;
  const R = traced ? [...gold, ...red, ...blue] : examples[buildId].slice(0, level + estimatedBonus);
  const colours = new Map();
  if (traced) {
    for (const id of red) colours.set(id, "red");
    for (const id of blue) colours.set(id, "blue");
  }
  const G = Object.assign({}, ...sheets);
  const portrait = ascendancy === "Leveling guide" ? kind : ascendancy;
  G.portrait =
    ascendancy === "Invoker"
      ? "/images/monk.webp"
      : root + portrait.replaceAll(" ", "-") + ".webp";
  G.BGTree = root + "BGTree.webp";
  G.BGTreeActive = root + "BGTreeActive.webp";
  for (const [id, [icon, name, stats]] of Object.entries(variants[kind])) {
    N[id][3] = icon;
    N[id][4] = name;
    N[id][5] = stats;
  }
  N[start][2] = 80;
  N[start][3] = "portrait";
  N[start][4] = kind;
  const last = traced ? gold.at(-1) : R.at(-1);
  const pins = traced ? ["51867", "33400"] : [
    R.slice(1, -1)
      .reverse()
      .find((id) => N[id][2] === 49 || N[id][2] === 69) ||
      R[Math.floor(R.length / 2)],
    last,
  ];
  panel.dataset.nodes = R.join(",");
  function title(id, name) {
    if (colours.has(id)) return (colours.get(id) === "red" ? "Set 1 · " : "Set 3 · ") + name;
    return name;
  }
  const xs = R.map((id) => N[id][0]),
    ys = R.map((id) => N[id][1]);
  const fit = () =>
    Math.max(
      2400,
      Math.max(...xs) - Math.min(...xs) + 1150,
      ((Math.max(...ys) - Math.min(...ys) + 2750) * W) / H,
    );
  const map = panel.querySelector("canvas"),
    info = panel.querySelector("#info"),
    tip = panel.querySelector("#tip"),
    expand = panel.querySelector("#expand");
  const previous = document.body.style.overflow;
  const ctx = map.getContext("2d"),
    I = {},
    active = new Set(R),
    nodes = Object.entries(N),
    buttons = Array.from(panel.querySelectorAll("#stops button")),
    bounds = [-12800, 12800, -12500, 12800];
  let cx = 0,
    cy = 0,
    w = 0,
    W,
    H,
    z,
    chosen = start,
    hover = "",
    ready = false,
    mode = 0,
    queued = false;
  await Promise.all(
    Object.entries(G).map(async ([k, url]) => {
      const a = (I[k] = new Image());
      a.src = url;
      // A single missing portrait or icon must not hide the entire tree.
      try {
        await a.decode();
      } catch {
        delete I[k];
      }
    }),
  );
  if (signal.aborted) return;
  const links = E.map(([a, b, d]) => [
    N[a],
    N[b],
    new Path2D(d),
    active.has(a) && active.has(b) ? colours.get(a) || colours.get(b) || "gold" : "off",
  ]);
  const noise = document.createElement("canvas");
  noise.width = noise.height = 384;
  const nc = noise.getContext("2d"),
    tex = nc.createImageData(384, 384);
  for (let i = 0; i < tex.data.length; i += 4) {
    let v = Math.random() * 24;
    tex.data.set([v + 9, v + 8, v + 6, 255], i);
  }
  nc.putImageData(tex, 0, 0);
  const texture = ctx.createPattern(noise, "repeat");
  function later() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(draw);
    }
  }
  function pic(k, x, y, size, alpha = 1) {
    if (!I[k]) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(I[k], x - size / 2, y - size / 2, size, size);
    ctx.globalAlpha = 1;
  }
  function glow(x, y, r, a) {
    let g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, a);
    g.addColorStop(1, "rgba(214,122,23,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function draw() {
    queued = false;
    if (!ready || !W) return;
    const p = map.width / W;
    ctx.setTransform(p, 0, 0, p, 0, 0);
    ctx.fillStyle = "#080908";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(z, z);
    ctx.translate(-cx, -cy);
    const hw = W / 2 / z,
      hh = H / 2 / z;
    function visible(x, y, s = 150) {
      return Math.abs(x - cx) < hw + s && Math.abs(y - cy) < hh + s;
    }
    ctx.fillStyle = texture;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(cx - hw, cy - hh, hw * 2, hh * 2);
    ctx.globalAlpha = 1;
    if (visible(0, 0, 1900)) {
      pic("portrait", 0, 0, 2980, 0.91);
      pic("BGTree", 0, 0, 3640);
      ctx.save();
      ctx.rotate(Math.PI);
      pic("BGTreeActive", 0, 0, 3640);
      ctx.restore();
    }
    const visibleNodes = nodes.filter(([i, a]) => visible(a[0], a[1], 425));
    for (const [i, [x, y, r, k, n, st, e]] of visibleNodes) {
      if (e && z > 0.036) pic(e, x, y, 570, active.has(i) ? 0.9 : 0.24);
      if (r === 69) pic("PSGroupBackground2", x, y, 610, 0.94);
      else if (r === 49 && !e) pic("PSGroupBackground1", x, y, 310, 0.66);
    }
    const paths = { off: new Path2D(), gold: new Path2D(), red: new Path2D(), blue: new Path2D() };
    const {off} = paths;
    for (const [a, b, d, lit] of links) {
      if (!visible(a[0], a[1], 1400) && !visible(b[0], b[1], 1400)) continue;
      paths[lit].addPath(d);
    }
    function stroke(d, width, c) {
      ctx.lineWidth = Math.max(width, 0.6 / z);
      ctx.strokeStyle = c;
      ctx.stroke(d);
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    stroke(off, 23, "#080805");
    stroke(off, 16, "#827153");
    stroke(off, 10, "#28241c");
    stroke(off, 3, "#433c2e");
    for (const [key, accent, core] of [
      ["gold", "#ffb948", "#fff3b4"],
      ["red", "#ff315e", "#ff91a8"],
      ["blue", "#198eff", "#89daff"],
    ]) {
      ctx.shadowBlur = 5 * p;
      ctx.shadowColor = accent;
      stroke(paths[key], Math.max(16, 2 / z), accent);
      ctx.shadowBlur = 0;
      stroke(paths[key], Math.max(6, 0.85 / z), core);
    }
    for (let [i, [x, y, r, k, n, st, e, custom]] of visibleNodes) {
      const lit = active.has(i),
        hot = hover === i || chosen === i;
      let size =
        r === 34
          ? 137
          : r === 49
            ? 208
            : r === 55
              ? 160
              : r === 69
                ? 262
                : r === 41
                  ? 151
                  : 208;
      if (z < 0.047 && !lit && r === 34) {
        ctx.fillStyle = "#78694a";
        ctx.beginPath();
        ctx.arc(x, y, 36, 0, 7);
        ctx.fill();
        continue;
      }
      if (lit || hot) glow(x, y, size * 1.12, hot ? "#ffad38df" : "#ee8d2777");
      let frame =
        r === 34
          ? "PSSkillFrame" + (lit ? "Active" : hot ? "Highlighted" : "")
          : (r === 69 ? "Keystone" : r === 55 ? "Jewel" : "Notable") +
            "Frame" +
            (lit ? "Allocated" : hot ? "CanAllocate" : "Unallocated");
      if (custom) frame = custom;
      if (r === 72) {
        pic("PSStartNodeBackgroundInactive", x, y, 275);
        continue;
      }
      if (r === 80) {
        pic("PSStartNodeBackgroundInactive", x, y, 290);
        frame = "NotableFrameAllocated";
        k = "portrait";
      }
      if (r !== 55) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, size * (r === 34 ? 0.331 : 0.346), 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = "#090807";
        ctx.fill();
        pic(k, x, y, size * 0.72, hot || lit ? 1 : r > 34 ? 0.93 : 0.81);
        ctx.restore();
      }
      pic(frame, x, y, size, lit || hot ? 1 : 0.94);
      if (r === 41) pic(k, x, y, size * 0.78, hot ? 1 : 0.86);
      if (hot || colours.has(i)) {
        ctx.strokeStyle = hot ? "#ffe19a" : colours.get(i) === "red" ? "#ff5073" : "#50baff";
        ctx.lineWidth = 2 / z;
        ctx.beginPath();
        ctx.arc(x, y, size * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function update() {
    z = W / w;
    later();
  }
  function read(id) {
    chosen = id;
    let [x, y, r, k, n, st] = N[id];
    info.firstChild.src = G[k] || G.JewelFrameUnallocated;
    info.querySelector("b").textContent = title(id, n);
    info.querySelector("small").textContent =
      st.join("\n") || (r === 55 ? "Socket a jewel here." : "");
    later();
  }
  function select(i) {
    mode = i;
    buttons.forEach((b, j) => b.classList.toggle("on", i === j));
  }
  function home() {
    select(0);
    cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    w = fit();
    read(last);
    update();
  }
  function focusNode(id) {
    select(pins.indexOf(id) + 1);
    let [x, y] = N[id];
    cx = x;
    cy = y;
    w = Math.max(1750, (2150 * W) / H);
    read(id);
    update();
  }
  function resize() {
    const ratio = Math.min(2.5, Math.max(1.6, devicePixelRatio)),
      oldW = W;
    W = map.clientWidth;
    H = map.clientHeight;
    map.width = Math.round(W * ratio);
    map.height = Math.round(H * ratio);
    if (!oldW) {
      home();
      return;
    }
    if (mode === 0) w = fit();
    else if (mode > 0) w = Math.max(1750, (2150 * W) / H);
    else w = (w * W) / oldW;
    update();
  }
  function zoom(m, px = W / 2, py = H / 2) {
    const next = Math.min(
      Math.max(26400, (26400 * W) / H),
      Math.max(590, w * m),
    );
    cx += ((px - W / 2) * (w - next)) / W;
    cy += ((py - H / 2) * (w - next)) / W;
    w = next;
    select(-1);
    limit();
    update();
    hide();
  }
  function limit() {
    cx = Math.max(bounds[0], Math.min(bounds[1], cx));
    cy = Math.max(bounds[2], Math.min(bounds[3], cy));
  }
  function full() {
    let big = panel.classList.toggle("big");
    expand.textContent = big ? "×" : "⛶";
    expand.title = big ? "Close" : "Expand tree";
    expand.setAttribute("aria-label", expand.title);
    document.body.style.overflow = big ? "hidden" : previous;
    hide();
    resize();
  }
  expand.onclick = full;
  const esc = (e) => {
    if (e.key === "Escape" && panel.classList.contains("big")) full();
  };
  window.addEventListener("keydown", esc);
  buttons[0].onclick = home;
  pins.forEach((id, i) => {
    buttons[i + 1].hidden = id === start || (!i && id === last);
    buttons[i + 1].onclick = () => focusNode(id);
    buttons[i + 1].textContent = traced ? (i ? "Set 3" : "Set 1") : N[id][4];
  });
  const controls = panel.querySelectorAll("#zoom button");
  controls[0].onclick = () => zoom(0.76);
  controls[1].onclick = () => zoom(1.32);
  controls[2].onclick = home;
  const pts = new Map();
  let drag;
  function point(e) {
    let b = map.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  }
  function hit(px, py) {
    let id = "",
      best = 1e9;
    for (let [i, [x, y, r]] of nodes) {
      let d = Math.hypot((x - cx) * z + W / 2 - px, (y - cy) * z + H / 2 - py);
      if (d < best && d < Math.max(12, r * z * 1.9)) {
        id = i;
        best = d;
      }
    }
    return id;
  }
  function hide() {
    tip.hidden = true;
    hover = "";
    later();
  }
  map.onwheel = (e) => {
    e.preventDefault();
    zoom(
      Math.exp(Math.max(-0.32, Math.min(0.32, e.deltaY * 0.002))),
      ...point(e),
    );
  };
  map.onpointerdown = (e) => {
    hide();
    let a = point(e);
    pts.set(e.pointerId, a);
    map.setPointerCapture(e.pointerId);
    drag = [...a, cx, cy, pts.size > 1];
    map.style.cursor = "grabbing";
  };
  map.onpointermove = (e) => {
    let a = point(e);
    if (pts.has(e.pointerId)) {
      let b = pts.get(e.pointerId);
      pts.set(e.pointerId, a);
      if (pts.size === 2) {
        let c = [...pts.entries()].find(([id]) => id !== e.pointerId)[1];
        zoom(
          Math.hypot(b[0] - c[0], b[1] - c[1]) /
            Math.max(1, Math.hypot(a[0] - c[0], a[1] - c[1])),
          (a[0] + c[0]) / 2,
          (a[1] + c[1]) / 2,
        );
        return;
      }
      if (drag && !drag[4]) {
        cx = drag[2] + (drag[0] - a[0]) / z;
        cy = drag[3] + (drag[1] - a[1]) / z;
        limit();
        if (Math.hypot(drag[0] - a[0], drag[1] - a[1]) > 4) select(-1);
        later();
      }
      return;
    }
    if (e.pointerType !== "mouse") return;
    let id = hit(...a);
    map.style.cursor = id ? "pointer" : "grab";
    if (!id) {
      hide();
      return;
    }
    hover = id;
    later();
    let v = N[id];
    tip.replaceChildren();
    let name = document.createElement("strong");
    name.textContent = title(id, v[4]);
    tip.append(name, document.createTextNode(v[5].join("\n")));
    tip.hidden = false;
    tip.style.left =
      Math.max(6, Math.min(W - tip.offsetWidth - 6, a[0] + 14)) + "px";
    tip.style.top =
      Math.max(
        5,
        a[1] - tip.offsetHeight - 18 < 0
          ? a[1] + 20
          : a[1] - tip.offsetHeight - 18,
      ) + "px";
  };
  map.onpointerup = (e) => {
    let a = point(e);
    if (drag && !drag[4] && Math.hypot(a[0] - drag[0], a[1] - drag[1]) < 5) {
      let i = hit(...a);
      if (i) read(i);
    }
    pts.delete(e.pointerId);
    drag = null;
    map.style.cursor = "grab";
  };
  map.onpointercancel = () => {
    pts.clear();
    drag = null;
  };
  map.onpointerleave = hide;

  const observer = new ResizeObserver(resize);
  observer.observe(map);
  resize();
  ready = true;
  draw();
  return () => {
    ready = false;
    observer.disconnect();
    window.removeEventListener("keydown", esc);
    if (panel.classList.contains("big"))
      document.body.style.overflow = previous;
  };
}
