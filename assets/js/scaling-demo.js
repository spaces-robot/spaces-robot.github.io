/* =========================================================
 * Scalable Orchestration 动画
 * 用论文 Table V 的实测比例（runtime / data duration）驱动每块 GPU 的速度，
 * 直观展示 Stage / Stream 两种模式以及 GPU 数量增加带来的加速。
 * ========================================================= */
(function () {
  "use strict";
  const root = document.getElementById("scaling-demo");
  if (!root) return;

  // Table V：runtime / data duration
  const RATIO = {
    stage: { 1: 12.31, 4: 3.41, 16: 0.91, 64: 0.36 },
    stream: { 4: 2.63, 16: 0.6, 64: 0.27 },
  };
  const EP_SEC = 21.6;          // 每条 episode 的数据时长：2,400 h / ~400K episodes
  const SIM_SPEED = 240;        // 动画中 1 秒 = 240 秒真实时间
  const STAGE_COLORS = ["#8b5cf6", "#d946ef", "#22d3ee", "#f59e0b"];
  const STAGE_BATCH = 2;        // Stage 模式下每块 GPU 每批处理的 episode 数
  const OUT_TILES = 72;         // 输出区最多显示的方块数
  const TOUR = [["stage", 1], ["stage", 4], ["stream", 4], ["stream", 16], ["stream", 64]];
  const TOUR_SEC = 6;

  const $ = (s) => root.querySelector(s);
  const gpuBox = $("#sd-gpus"), outBox = $("#sd-out");
  const el = {
    in: $("#sd-in"), out: $("#sd-outn"), ratio: $("#sd-ratio"), speed: $("#sd-speed"),
    speedLabel: $("#sd-speed-label"), clock: $("#sd-clock"), data: $("#sd-data"), label: $("#sd-gpus-label"),
  };

  let mode = "stream", gpus = 64, cells = [], workers = [];
  let wall = 0, produced = 0, taken = 0;
  let stageState = null;
  let auto = true, tourIdx = TOUR.length - 1, tourT = 0;
  let visible = false, last = 0, raf = 0;

  /* ---------- 配置切换 ---------- */
  function setConfig(m, n, fromUser) {
    if (fromUser) stopAuto();
    if (m === "stream" && n === 1) n = 4;         // Stream 模式没有 1 GPU 的实测值
    mode = m; gpus = n;
    wall = 0; produced = 0; taken = 0;
    outBox.innerHTML = "";
    buildGrid();
    const T = RATIO[mode][gpus] * gpus * EP_SEC;  // 单块 GPU 处理一条 episode 的真实耗时（秒）
    if (mode === "stream") {
      // 各 GPU 起始进度错开，体现流水线重叠
      workers = cells.map(() => ({ t: Math.random() * T, T }));
      taken = gpus;
    } else {
      stageState = { stage: 0, t: 0, tau: T / 4 };
      taken = gpus * STAGE_BATCH;
    }
    syncUI();
  }

  function buildGrid() {
    const side = Math.sqrt(gpus);
    gpuBox.style.setProperty("--n", side);
    gpuBox.style.setProperty("--gap", gpus >= 64 ? "3px" : gpus >= 16 ? "5px" : "8px");
    gpuBox.innerHTML = "";
    cells = [];
    for (let i = 0; i < gpus; i++) {
      const c = document.createElement("div");
      c.className = "sd-gpu";
      c.innerHTML = `<i></i>${gpus <= 4 ? `<em>GPU ${i}</em>` : ""}`;
      gpuBox.appendChild(c);
      cells.push({ el: c, fill: c.firstChild });
    }
    el.label.textContent = `${gpus} × H200 · ${mode === "stream" ? "Stream" : "Stage"} mode`;
  }

  function syncUI() {
    root.querySelectorAll("[data-mode]").forEach((b) => {
      if (b.tagName === "BUTTON") b.classList.toggle("on", b.dataset.mode === mode);
    });
    root.querySelectorAll("button[data-gpus]").forEach((b) => {
      b.classList.toggle("on", +b.dataset.gpus === gpus);
      b.disabled = mode === "stream" && b.dataset.gpus === "1";
      b.title = b.disabled ? "Not measured for Stream mode" : "";
    });
    root.querySelectorAll("td[data-mode]").forEach((td) => {
      td.classList.toggle("active", td.dataset.mode === mode && +td.dataset.gpus === gpus);
    });
    const r = RATIO[mode][gpus];
    el.ratio.textContent = r.toFixed(2) + "×";
    const fast = r < 1;
    el.speed.textContent = (fast ? 1 / r : r).toFixed(1) + "×";
    el.speed.classList.toggle("good", fast);
    el.speed.classList.toggle("bad", !fast);
    el.speedLabel.textContent = fast ? "faster than real time" : "slower than real time";
    $("#sd-auto").classList.toggle("on", auto);
    $("#sd-auto").textContent = auto ? "❚❚ Auto tour" : "▶ Auto tour";
  }

  /* ---------- 输出 ---------- */
  function emit(k) {
    produced += k;
    const add = Math.min(k, OUT_TILES);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < add; i++) {
      const t = document.createElement("i");
      t.style.background = STAGE_COLORS[3];
      frag.appendChild(t);
    }
    outBox.appendChild(frag);
    while (outBox.childElementCount > OUT_TILES) outBox.firstChild.remove();
  }

  /* ---------- 模拟一步 ---------- */
  function step(dtReal) {
    const dt = dtReal * SIM_SPEED;
    wall += dt;
    if (mode === "stream") {
      let done = 0;
      workers.forEach((w, i) => {
        w.t += dt;
        while (w.t >= w.T) { w.t -= w.T; done++; taken++; }
        const p = w.t / w.T;
        const s = Math.min(3, Math.floor(p * 4));
        paint(cells[i], s, p * 4 - s);
      });
      if (done) emit(done);
    } else {
      const st = stageState;
      st.t += dt;
      const total = st.tau * STAGE_BATCH;     // 本阶段每块 GPU 要处理 STAGE_BATCH 条
      while (st.t >= total) {
        st.t -= total;
        st.stage++;
        if (st.stage === 4) {                 // 整批跑完 4 个阶段才一起输出
          st.stage = 0;
          emit(gpus * STAGE_BATCH);
          taken += gpus * STAGE_BATCH;
        }
      }
      const frac = (st.t % st.tau) / st.tau;
      cells.forEach((c) => paint(c, st.stage, frac));
    }
    el.in.textContent = taken.toLocaleString("en-US");
    el.out.textContent = produced.toLocaleString("en-US");
    el.clock.textContent = hms(wall);
    el.data.textContent = hms(produced * EP_SEC);

    if (auto) {
      tourT += dtReal;
      if (tourT >= TOUR_SEC) {
        tourT = 0;
        tourIdx = (tourIdx + 1) % TOUR.length;
        setConfig(TOUR[tourIdx][0], TOUR[tourIdx][1], false);
      }
    }
  }

  function paint(c, stage, frac) {
    const col = STAGE_COLORS[stage];
    c.fill.style.height = (frac * 100).toFixed(1) + "%";
    c.fill.style.background = col;
    c.el.style.borderColor = col;
    c.el.style.boxShadow = `0 0 10px ${col}55`;
  }

  function hms(sec) {
    sec = Math.floor(sec);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
  }

  /* ---------- 循环 / 交互 ---------- */
  function loop(t) {
    if (!visible || document.hidden) { raf = 0; return; }
    const dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
    last = t;
    step(dt);
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }

  function stopAuto() { auto = false; tourT = 0; }

  root.addEventListener("click", (e) => {
    const b = e.target.closest("button, td[data-mode]");
    if (!b || b.disabled) return;
    if (b.id === "sd-auto") {
      auto = !auto; tourT = 0;
      if (auto) { tourIdx = 0; setConfig(TOUR[0][0], TOUR[0][1], false); }
      syncUI();
      return;
    }
    const m = b.dataset.mode || mode;
    const n = b.dataset.gpus ? +b.dataset.gpus : gpus;
    setConfig(m, n, true);
  });

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) start();
  }, { threshold: 0.15 }).observe(root);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) start(); });

  // 首次进入从 1 GPU 开始巡游，展示逐步加速
  tourIdx = 0;
  setConfig(TOUR[0][0], TOUR[0][1], false);
})();
