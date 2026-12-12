/* =========================================================
 * 论文图表动画（SVG，配色与网页一致）
 *  1) Data volume（Fig.8）：π0.5 mid-training 30/60/100h 各维度成功率，
 *     参考 CEI-2.0-main/pi05_per_aspect_midtraining_video.py 的节奏：
 *     每个 checkpoint 依次出现 → 柱子长高、数字累加 → 趋势线延伸到新柱顶。
 *  2) Target data budget（Fig.9）：target-only / co-train / zero-shot 三条曲线依次绘出，
 *     细线为 4 个迁移对，粗线为均值；数据见 assets/data/target_budget.js。
 * ========================================================= */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const ease = (p) => { p = Math.min(Math.max(p, 0), 1); return 1 - Math.pow(1 - p, 3); };
  const clamp01 = (p) => Math.min(Math.max(p, 0), 1);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 进入视口时播放一次；Replay 按钮重播
  function animate(root, duration, update) {
    let raf = 0, t0 = 0;
    const frame = (now) => {
      if (!t0) t0 = now;
      const t = (now - t0) / 1000;
      update(t);
      raf = t < duration ? requestAnimationFrame(frame) : 0;
    };
    const play = () => { cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(frame); };
    update(reduced ? duration : 0);
    if (!reduced) {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { play(); io.disconnect(); } }, { threshold: 0.25 });
      io.observe(root);
    }
    root.querySelector(".chart-replay")?.addEventListener("click", play);
  }

  /* =======================================================
   * 1) Data volume
   * ======================================================= */
  function dataVolume() {
    const root = document.getElementById("chart-data-volume");
    if (!root) return;
    // 来自 CEI-2.0-main/pi05_per_aspect_midtraining.py（每维度成功率按 10 取整，Average 为 5 维均值）
    const SERIES = ["π0.5 (Base)", "MT-30h", "MT-60h", "MT-100h"];
    const PANELS = ["Spatial", "Object", "Lighting", "Background", "Camera View", "Average"];
    const DATA = {
      Spatial: [20, 20, 50, 70], Object: [100, 80, 100, 80], Lighting: [30, 30, 60, 80],
      Background: [30, 50, 80, 70], "Camera View": [10, 0, 30, 20], Average: [38, 36, 64, 64],
    };
    const FACES = ["#3d2f6e", "#5b45a8", "#8b5cf6", "#c4b5fd"];   // 数据越多越亮
    const TREND = "#22d3ee";
    const INTRO = 0.5, GROW = 0.9, LINE = 0.45, PAUSE = 0.35, STAGE = GROW + LINE + PAUSE;
    const DURATION = INTRO + SERIES.length * STAGE + 0.2;

    const grid = root.querySelector(".dv-grid");
    const W = 300, H = 210, PL = 30, PR = 8, PT = 30, PB = 12;
    const iw = W - PL - PR, ih = H - PT - PB, n = SERIES.length;
    const slot = iw / n, bw = slot * 0.72;
    const X = (k) => PL + slot * (k + 0.5);
    const Y = (v) => PT + ih * (1 - v / 112);

    const panels = PANELS.map((name) => {
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "dv-panel" + (name === "Average" ? " is-avg" : ""), role: "img",
        "aria-label": `${name}: ${SERIES.map((s, i) => `${s} ${DATA[name][i]}%`).join(", ")}` }, grid);
      el("text", { x: PL + iw / 2, y: 17, class: "dv-title", "text-anchor": "middle" }, svg).textContent = name;
      for (let v = 0; v <= 100; v += 20) {
        el("line", { x1: PL, x2: W - PR, y1: Y(v), y2: Y(v), class: "dv-grid-line" }, svg);
        el("text", { x: PL - 6, y: Y(v) + 3.5, class: "dv-tick", "text-anchor": "end" }, svg).textContent = v;
      }
      const bars = DATA[name].map((v, k) => el("rect", { x: X(k) - bw / 2, width: bw, y: Y(0), height: 0, rx: 3,
        fill: FACES[k], class: "dv-bar" }, svg));
      const labels = DATA[name].map((v, k) => el("text", { x: X(k), y: Y(0) - 4, class: "dv-val", "text-anchor": "middle" }, svg));
      const line = el("polyline", { class: "dv-trend", fill: "none", stroke: TREND }, svg);
      const dots = DATA[name].map((v, k) => el("circle", { cx: X(k), cy: Y(v), r: 3.6, class: "dv-dot", fill: TREND }, svg));
      return { vals: DATA[name], bars, labels, line, dots };
    });

    const legendItems = [...root.querySelectorAll(".dv-legend [data-k]")];

    animate(root, DURATION, (t) => {
      const starts = SERIES.map((_, k) => INTRO + k * STAGE);
      panels.forEach((P) => {
        const pts = [];
        P.vals.forEach((v, k) => {
          const pb = ease((t - starts[k]) / GROW), pl = ease((t - starts[k] - GROW) / LINE);
          const h = v * pb, shown = t >= starts[k];
          P.bars[k].setAttribute("y", Y(h));
          P.bars[k].setAttribute("height", Y(0) - Y(h));
          P.bars[k].style.opacity = shown ? 1 : 0;
          P.labels[k].textContent = shown ? Math.round(h) : "";
          P.labels[k].setAttribute("y", Y(h) - 4);
          P.dots[k].style.opacity = pl >= 1 ? 1 : 0;
          if (t < starts[k] + GROW) return;
          if (k === 0) pts.push([X(0), Y(v)]);
          else pts.push([X(k - 1) + (X(k) - X(k - 1)) * pl, Y(P.vals[k - 1] + (v - P.vals[k - 1]) * pl)]);
        });
        P.line.setAttribute("points", pts.map((p) => p.join(",")).join(" "));
      });
      legendItems.forEach((li) => {
        const k = li.dataset.k === "trend" ? -1 : +li.dataset.k;
        const s = k < 0 ? starts[0] + GROW : starts[k];
        li.style.opacity = 0.25 + 0.75 * ease((t - s) / 0.3);
      });
    });
  }

  /* =======================================================
   * 2) Target data budget
   * ======================================================= */
  function targetBudget() {
    const root = document.getElementById("chart-target-budget");
    const TB = window.TARGET_BUDGET;
    if (!root || !TB) return;
    const COLORS = { target: "#94a3b8", cotrain: "#c084fc", zero: "#22d3ee" };
    const pairs = Object.keys(TB.pairs), tasks = Object.keys(TB.tasks), Ns = TB.N;
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

    // 每个面板：Average（所有任务）+ 每个任务；每条曲线 = 4 个迁移对 + 均值
    const panelDefs = [{ key: "avg", title: "Average (3 tasks)", tasks }]
      .concat(tasks.map((t) => ({ key: t, title: TB.tasks[t], tasks: [t] })));
    const curve = (p, ts, kind) => Ns.map((_, i) => mean(ts.map((t) => TB.data[p][t][kind][i])));
    const zero = (p, ts) => mean(ts.map((t) => TB.data[p][t].zero));

    const grid = root.querySelector(".tb-grid");
    const tip = root.querySelector(".tb-tip");
    const W = 520, H = 300, PL = 40, PR = 14, PT = 34, PB = 34;
    const iw = W - PL - PR, ih = H - PT - PB;
    const lx = (n) => Math.log10(n), L0 = lx(Ns[0]), L1 = lx(Ns[Ns.length - 1]);
    const X = (n) => PL + ((lx(n) - L0) / (L1 - L0)) * iw;

    const T_TARGET = [0.35, 1.6], T_CO = [1.75, 3.0], T_ZERO = [3.1, 3.7], T_NOTE = 3.8, DURATION = 4.5;
    const drawables = [];   // {path, len, window, faint}
    const notes = [];

    panelDefs.forEach((pd) => {
      const series = {
        target: { pairs: pairs.map((p) => curve(p, pd.tasks, "target")) },
        cotrain: { pairs: pairs.map((p) => curve(p, pd.tasks, "cotrain")) },
      };
      series.target.mean = Ns.map((_, i) => mean(series.target.pairs.map((c) => c[i])));
      series.cotrain.mean = Ns.map((_, i) => mean(series.cotrain.pairs.map((c) => c[i])));
      const zMean = mean(pairs.map((p) => zero(p, pd.tasks)));
      const allVals = [...series.target.pairs.flat(), ...series.cotrain.pairs.flat(), zMean];
      const yMax = Math.max(40, Math.ceil((Math.max(...allVals) + 4) / 10) * 10);
      const Y = (v) => PT + ih * (1 - v / yMax);

      const wrap = document.createElement("div");
      wrap.className = "tb-panel" + (pd.key === "avg" ? " is-avg" : "");
      grid.appendChild(wrap);
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img",
        "aria-label": `${pd.title}: target-only ${series.target.mean.map((v) => v.toFixed(1)).join(", ")}; co-training ${series.cotrain.mean.map((v) => v.toFixed(1)).join(", ")}; zero-shot ${zMean.toFixed(1)}` }, wrap);
      el("text", { x: PL, y: 20, class: "tb-title" }, svg).textContent = pd.title;
      const step = yMax > 60 ? 20 : 10;
      for (let v = 0; v <= yMax; v += step) {
        el("line", { x1: PL, x2: W - PR, y1: Y(v), y2: Y(v), class: "dv-grid-line" }, svg);
        el("text", { x: PL - 7, y: Y(v) + 4, class: "dv-tick", "text-anchor": "end" }, svg).textContent = v;
      }
      Ns.forEach((n) => {
        el("text", { x: X(n), y: H - PB + 18, class: "dv-tick", "text-anchor": "middle" }, svg).textContent = n;
      });
      el("text", { x: PL + iw / 2, y: H - 3, class: "tb-axis", "text-anchor": "middle" }, svg).textContent = "Target episodes N";
      el("text", { x: 11, y: PT + ih / 2, class: "tb-axis", "text-anchor": "middle", transform: `rotate(-90 11 ${PT + ih / 2})` }, svg).textContent = "Success (%)";

      // Average 面板：N=20（10% target）高亮带 + 200 target 参考线，画在曲线下层
      if (pd.key === "avg") {
        const g = el("g", { class: "tb-note" }, svg);
        const bx = X(Ns[0]);
        el("rect", { x: bx - 13, y: PT, width: 26, height: ih, rx: 6, class: "tb-band" }, g);
        el("text", { x: bx, y: PT - 6, class: "tb-band-text", "text-anchor": "middle" }, g).textContent = "10% target";
        const full = series.target.mean[Ns.length - 1];
        el("line", { x1: PL, x2: W - PR, y1: Y(full), y2: Y(full), class: "tb-ref" }, g);
        el("text", { x: X(50), y: Y(full) - 8, class: "tb-note-text dim", "text-anchor": "middle" }, g)
          .textContent = `100% target (200 episodes): ${full.toFixed(1)}%`;
        notes.push(g);
      }

      const pathD = (vals) => vals.map((v, i) => `${i ? "L" : "M"}${X(Ns[i]).toFixed(1)},${Y(v).toFixed(1)}`).join("");
      const addLine = (vals, color, win, faint, dashed, pair) => {
        const p = el("path", { d: pathD(vals), fill: "none", stroke: color, class: faint ? "tb-faint" : "tb-bold" }, svg);
        if (pair) p.dataset.pair = pair;
        p.style.color = color;   // 供 drop-shadow(currentColor) 使用
        if (dashed) p.setAttribute("stroke-dasharray", "7 6");
        drawables.push({ el: p, win, dashed, dots: faint ? [] : vals.map((v, i) =>
          el("circle", { cx: X(Ns[i]), cy: Y(v), r: 5.5, fill: color, class: "tb-dot" }, svg)) });
      };
      ["target", "cotrain"].forEach((kind) => {
        const win = kind === "target" ? T_TARGET : T_CO;
        series[kind].pairs.forEach((vals, i) => addLine(vals, COLORS[kind], win, true, false, pairs[i]));
        addLine(series[kind].mean, COLORS[kind], win, false);
      });
      const zLine = el("line", { x1: PL, x2: W - PR, y1: Y(zMean), y2: Y(zMean), stroke: COLORS.zero, class: "tb-zero",
        "stroke-dasharray": "7 6" }, svg);
      drawables.push({ el: zLine, win: T_ZERO, fade: true, dots: [] });

      // Average 面板：在 N=20 处标出提升
      if (pd.key === "avg") {
        const g = el("g", { class: "tb-note" }, svg);
        const x = X(Ns[0]) + 10, y0 = Y(series.target.mean[0]), y1 = Y(series.cotrain.mean[0]);
        el("line", { x1: x, x2: x, y1: y0 - 6, y2: y1 + 8, class: "tb-arrow" }, g);
        el("path", { d: `M${x - 4},${y1 + 12} L${x},${y1 + 5} L${x + 4},${y1 + 12}`, class: "tb-arrow", fill: "none" }, g);
        const lbl = el("text", { x: x + 9, y: (y0 + y1) / 2 + 4, class: "tb-note-text" }, g);
        lbl.textContent = `${series.target.mean[0].toFixed(1)}% → ${series.cotrain.mean[0].toFixed(1)}% with 90% SPACES`;
        notes.push(g);
      }

      // 悬停：吸附到最近的 N，显示三条均值
      const hover = el("line", { y1: PT, y2: PT + ih, class: "tb-hover" }, svg);
      svg.addEventListener("mousemove", (e) => {
        const r = svg.getBoundingClientRect();
        const sx = ((e.clientX - r.left) / r.width) * W;
        let bi = 0;
        Ns.forEach((n, i) => { if (Math.abs(X(n) - sx) < Math.abs(X(Ns[bi]) - sx)) bi = i; });
        hover.setAttribute("x1", X(Ns[bi])); hover.setAttribute("x2", X(Ns[bi]));
        hover.style.opacity = 1;
        tip.innerHTML = `<b>${pd.title} · N = ${Ns[bi]}</b>` +
          `<span><i style="background:${COLORS.target}"></i>Target only ${series.target.mean[bi].toFixed(1)}%</span>` +
          `<span><i style="background:${COLORS.cotrain}"></i>N + ${200 - Ns[bi]} SPACES ${series.cotrain.mean[bi].toFixed(1)}%</span>` +
          `<span><i style="background:${COLORS.zero}"></i>SPACES only ${zMean.toFixed(1)}%</span>`;
        const rr = root.getBoundingClientRect();
        tip.style.left = Math.min(e.clientX - rr.left + 14, rr.width - 230) + "px";
        tip.style.top = (e.clientY - rr.top + 14) + "px";
        tip.classList.add("on");
      });
      svg.addEventListener("mouseleave", () => { hover.style.opacity = 0; tip.classList.remove("on"); });
    });

    // ---- 10% 结论条 ----
    const avgOf = (p, kind, i) => mean(tasks.map((t) => TB.data[p][t][kind][i]));
    const last = Ns.length - 1;
    const co20 = mean(pairs.map((p) => avgOf(p, "cotrain", 0)));
    const t20 = mean(pairs.map((p) => avgOf(p, "target", 0)));
    const full = mean(pairs.map((p) => avgOf(p, "target", last)));
    root.querySelector("#tb-callout").innerHTML =
      `<span class="tb-callout-num">10%</span>` +
      `<span><b>10% target data + 90% SPACES ≈ 100% target data.</b> With only ${Ns[0]} of ${Ns[last]} target episodes, ` +
      `co-training on ${Ns[last] - Ns[0]} SPACES episodes reaches <b>${co20.toFixed(1)}%</b>, ` +
      `${Math.round((co20 / full) * 100)}% of the full ${Ns[last]}-episode result (<b>${full.toFixed(1)}%</b>), ` +
      `while ${Ns[0]} target episodes alone reach only <b>${t20.toFixed(1)}%</b>: 10× less target data.</span>`;

    // ---- transfer 列表：每项显示 10% 设定下相对 100% target 的恢复比例 ----
    const pairBox = root.querySelector("#tb-pairs");
    pairBox.innerHTML = `<span class="tb-pairs-label">Transfer pairs (faint lines, hover to highlight) · 10% target + SPACES vs. 100% target</span>`;
    pairs.forEach((p) => {
      const c = avgOf(p, "cotrain", 0), f = avgOf(p, "target", last);
      const chip = document.createElement("span");
      chip.className = "tb-pair";
      chip.innerHTML = `${TB.pairs[p]}<em>${c.toFixed(1)}% vs ${f.toFixed(1)}% · <b>${Math.round((c / f) * 100)}%</b></em>`;
      chip.addEventListener("mouseenter", () => {
        root.classList.add("pair-focus");
        root.querySelectorAll(`.tb-faint`).forEach((e) => e.classList.toggle("on", e.dataset.pair === p));
      });
      chip.addEventListener("mouseleave", () => {
        root.classList.remove("pair-focus");
        root.querySelectorAll(".tb-faint.on").forEach((e) => e.classList.remove("on"));
      });
      pairBox.appendChild(chip);
    });

    // 预先量出每条线长度，用 dashoffset 画线
    drawables.forEach((d) => {
      if (d.fade || d.dashed) return;
      d.len = d.el.getTotalLength();
      d.el.style.strokeDasharray = `${d.len} ${d.len}`;
    });

    const legend = [...root.querySelectorAll(".tb-legend [data-s]")];
    animate(root, DURATION, (t) => {
      drawables.forEach((d) => {
        const p = ease((t - d.win[0]) / (d.win[1] - d.win[0]));
        if (d.fade) { d.el.style.opacity = p; return; }
        d.el.style.strokeDashoffset = d.len * (1 - p);
        d.el.style.visibility = t >= d.win[0] ? "visible" : "hidden";
        d.dots.forEach((c, i) => { c.style.visibility = p >= (i / (d.dots.length - 1)) * 0.98 ? "visible" : "hidden"; });
      });
      notes.forEach((g) => { g.style.opacity = ease((t - T_NOTE) / 0.5); });
      legend.forEach((li) => {
        const s = { target: T_TARGET[0], cotrain: T_CO[0], zero: T_ZERO[0] }[li.dataset.s];
        li.style.opacity = 0.25 + 0.75 * ease((t - s) / 0.3);
      });
    });
  }

  dataVolume();
  targetBudget();
})();
