/* =========================================================
 * Xsyn 数据集统计动画
 * 数据来自论文 Fig.5：每个 arm–hand 组合的小时数
 * ========================================================= */
(function () {
  "use strict";
  const root = document.getElementById("dataset-stats");
  if (!root) return;

  const HANDS = ["XHand", "LEAPHand", "RY-H1", "InspireHand", "WUJIHand"];
  const DATA = {
    FR3:  { XHand: 288.8, LEAPHand: 302.4, "RY-H1": 295.1, InspireHand: 233.2, WUJIHand: 174.4 },
    UR7e: { XHand: 283.6, LEAPHand: 198.2, "RY-H1": 276.9, InspireHand: 142.8, WUJIHand: 179.9 },
  };
  const ARM_HUE = { FR3: 268, UR7e: 188 };     // FR3 紫色系，UR7e 青色系
  const HAND_LIGHT = [72, 63, 55, 47, 39];

  const items = [];
  Object.keys(DATA).forEach((arm) => {
    HANDS.forEach((hand, hi) => {
      items.push({ arm, hand, name: `${arm}-${hand}`, h: DATA[arm][hand],
        color: `hsl(${ARM_HUE[arm]} 85% ${HAND_LIGHT[hi]}%)` });
    });
  });
  const TOTAL = items.reduce((a, b) => a + b.h, 0);
  const arms = Object.keys(DATA).map((arm) => ({
    arm, h: items.filter((i) => i.arm === arm).reduce((a, b) => a + b.h, 0),
    color: `hsl(${ARM_HUE[arm]} 70% 45%)`,
  }));

  /* ---------- SVG 环形图 ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("ds-donut");
  const C = 200, GAP = 0.012;                       // 弧度间隔
  const RING = { inner: [92, 122], outer: [130, 186] };

  const mk = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  };
  // 外圈光晕
  svg.appendChild(mk("circle", { cx: C, cy: C, r: 192, fill: "none", stroke: "rgba(139,92,246,.18)", "stroke-width": 1, "stroke-dasharray": "2 6" }));

  function arcPath(r0, r1, a0, a1) {
    if (a1 - a0 <= 0.0005) return "";
    const p = (r, a) => [C + r * Math.sin(a), C - r * Math.cos(a)];
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
    return `M${x0},${y0}A${r1},${r1} 0 ${large} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
  }

  // 预计算每段的角度范围
  let acc = 0;
  items.forEach((it) => { it.a0 = acc; acc += (it.h / TOTAL) * Math.PI * 2; it.a1 = acc; });
  acc = 0;
  arms.forEach((a) => { a.a0 = acc; acc += (a.h / TOTAL) * Math.PI * 2; a.a1 = acc; });

  arms.forEach((a) => {
    a.path = mk("path", { fill: a.color, class: "ds-seg ds-arm" });
    svg.appendChild(a.path);
    a.label = mk("text", { class: "ds-arm-label", "text-anchor": "middle", "dominant-baseline": "middle" });
    a.label.textContent = a.arm;
    const mid = (a.a0 + a.a1) / 2, r = (RING.inner[0] + RING.inner[1]) / 2;
    a.label.setAttribute("x", C + r * Math.sin(mid));
    a.label.setAttribute("y", C - r * Math.cos(mid));
    svg.appendChild(a.label);
  });
  items.forEach((it) => {
    it.path = mk("path", { fill: it.color, class: "ds-seg" });
    it.path.addEventListener("mouseenter", () => focus(it));
    it.path.addEventListener("mouseleave", () => focus(null));
    svg.appendChild(it.path);
  });
  arms.forEach((a) => {
    a.path.addEventListener("mouseenter", () => focusArm(a));
    a.path.addEventListener("mouseleave", () => focus(null));
  });

  function drawDonut(p) {
    const sweep = p * Math.PI * 2;
    const clip = (a0, a1) => [a0 + GAP / 2, Math.min(a1 - GAP / 2, sweep)];
    items.forEach((it) => {
      const [a0, a1] = clip(it.a0, it.a1);
      it.path.setAttribute("d", arcPath(RING.outer[0], RING.outer[1], a0, a1));
    });
    arms.forEach((a) => {
      const [a0, a1] = clip(a.a0, a.a1);
      a.path.setAttribute("d", arcPath(RING.inner[0], RING.inner[1], a0, a1));
      a.label.style.opacity = sweep > (a.a0 + a.a1) / 2 ? 1 : 0;
    });
  }

  /* ---------- 柱状图 ---------- */
  const barsBox = document.getElementById("ds-bars");
  const MAX = Math.max(...items.map((i) => i.h));
  const sorted = [...items].sort((a, b) => b.h - a.h);
  sorted.forEach((it, rank) => {
    const row = document.createElement("div");
    row.className = "ds-bar";
    row.innerHTML = `
      <span class="ds-bar-name"><i style="background:${it.color}"></i>${it.name}</span>
      <span class="ds-bar-track"><span class="ds-bar-fill" style="background:linear-gradient(90deg, ${it.color}33, ${it.color})"></span></span>
      <span class="ds-bar-val">0.0 h</span>`;
    row.addEventListener("mouseenter", () => focus(it));
    row.addEventListener("mouseleave", () => focus(null));
    barsBox.appendChild(row);
    it.row = row;
    it.fill = row.querySelector(".ds-bar-fill");
    it.val = row.querySelector(".ds-bar-val");
    it.delay = rank * 0.07;
  });

  function drawBars(t) {
    items.forEach((it) => {
      const p = ease(clamp01((t - 0.25 - it.delay) / 1.1));
      it.fill.style.width = ((it.h / MAX) * 100 * p).toFixed(2) + "%";
      it.val.textContent = (it.h * p).toFixed(1) + " h";
    });
  }

  /* ---------- 悬停联动 ---------- */
  const cNum = document.getElementById("ds-center-num");
  const cLabel = document.getElementById("ds-center-label");
  const cSub = document.getElementById("ds-center-sub");
  function setCenter(num, label, sub) { cNum.textContent = num; cLabel.textContent = label; cSub.textContent = sub; }
  function focus(it) {
    root.classList.toggle("has-focus", !!it);
    items.forEach((x) => {
      const on = x === it;
      x.path.classList.toggle("on", on);
      x.row.classList.toggle("on", on);
    });
    arms.forEach((a) => a.path.classList.toggle("on", false));
    if (it) setCenter(`${it.h.toFixed(1)} h`, it.name, `${((it.h / TOTAL) * 100).toFixed(1)}% of Xsyn`);
    else setCenter("~2,400 h", "Synthetic Data", "10 embodiments");
  }
  function focusArm(a) {
    root.classList.add("has-focus");
    items.forEach((x) => {
      const on = x.arm === a.arm;
      x.path.classList.toggle("on", on);
      x.row.classList.toggle("on", on);
    });
    arms.forEach((y) => y.path.classList.toggle("on", y === a));
    setCenter(`${a.h.toFixed(1)} h`, `${a.arm} arm`, `${((a.h / TOTAL) * 100).toFixed(1)}% · 5 hands`);
  }

  /* ---------- KPI 数字 ---------- */
  const kpis = [...root.querySelectorAll("[data-ds-count]")];
  function drawKpis(t) {
    const p = ease(clamp01((t - 0.4) / 1.4));
    kpis.forEach((k) => {
      const end = parseFloat(k.dataset.dsCount), dec = +(k.dataset.decimals || 0);
      const v = end * p;
      k.textContent = (k.dataset.prefix || "") +
        (dec ? v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : Math.round(v).toLocaleString("en-US")) +
        (k.dataset.suffix || "");
    });
  }

  /* ---------- 动画主循环 ---------- */
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const DURATION = 2.4;
  let t0 = 0, raf = 0;
  function frame(now) {
    if (!t0) t0 = now;
    const t = (now - t0) / 1000;
    drawDonut(ease(clamp01(t / 1.6)));
    drawBars(t);
    drawKpis(t);
    raf = t < DURATION + 1 ? requestAnimationFrame(frame) : 0;
  }
  function play() { cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(frame); }

  drawDonut(0); drawBars(0); drawKpis(0);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    drawDonut(1); drawBars(99); drawKpis(99);
  } else {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { play(); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(root);
  }
  document.getElementById("ds-replay").addEventListener("click", play);
})();
