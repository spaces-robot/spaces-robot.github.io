(function () {
  "use strict";
  const CFG = window.PAGE_CONFIG || {};
  const $ = (s, el = document) => el.querySelector(s);

  /* ---------------- 首屏视频 ---------------- */
  function initHero() {
    const h = CFG.hero || {};
    const v = $("#hero-video");
    $("#hero-tag").textContent = h.tag || "";
    $("#hero-title").textContent = h.title || "";
    $("#hero-subtitle").textContent = h.subtitle || "";
    if (h.poster) v.poster = h.poster;
    if (h.video) {
      v.src = h.video;
      v.addEventListener("error", () => v.remove(), { once: true }); // 无视频时显示渐变背景
      v.play().catch(() => {});
    }
    const btn = $("#hero-sound");
    btn.addEventListener("click", () => {
      v.muted = !v.muted;
      btn.classList.toggle("on", !v.muted);
      if (!v.muted) v.play().catch(() => {});
    });
    // 滚出首屏后暂停，节省资源
    new IntersectionObserver(([e]) => {
      if (!v.isConnected) return;
      e.isIntersecting ? v.play().catch(() => {}) : v.pause();
    }, { threshold: 0.05 }).observe($(".hero"));
  }

  /* ---------------- Teaser 视频：进入视口播放，离开暂停 ---------------- */
  function initTeaser() {
    const t = CFG.teaser || {};
    const v = $("#teaser-video");
    if (!v) return;
    const frame = $("#teaser-frame");
    frame.style.setProperty("--teaser-aspect", t.aspect || "16/9");
    $("#teaser-path").textContent = t.video || "assets/videos/teaser/teaser.mp4";
    const cap = $("#teaser-caption");
    if (t.caption) cap.innerHTML = t.caption; else cap.remove();
    if (t.poster) v.poster = t.poster;
    if (!t.video) return;
    v.addEventListener("loadeddata", () => frame.classList.remove("missing"), { once: true });
    v.addEventListener("error", () => frame.classList.add("missing"), { once: true });   // 缺视频时显示占位框
    v.src = t.video;
    new IntersectionObserver(([e]) => {
      if (v.error) return;
      e.isIntersecting ? v.play().catch(() => {}) : v.pause();
    }, { threshold: 0.3 }).observe(v);
  }

  /* ---------------- Pipeline 透明视频：按浏览器选格式 ---------------- */
  function initPipelineVideo() {
    const v = document.getElementById("pipeline-video");
    if (!v) return;
    const ua = navigator.userAgent;
    const isIOS = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const isSafari = /^((?!chrome|chromium|crios|fxios|edg|android).)*safari/i.test(ua);
    const alphaWebm = !isIOS && !isSafari && v.canPlayType('video/webm; codecs="vp9"') !== "";
    // 接近视口时才开始下载（约 4 MB）
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      v.src = alphaWebm ? v.dataset.webm : v.dataset.mp4;
      v.play().catch(() => {});
      io.disconnect();
    }, { rootMargin: "800px 0px" });
    io.observe(v);
  }

  /* ---------------- 导航 ---------------- */
  function initNav() {
    const nav = $("#nav");
    const hero = $(".hero");
    const onScroll = () => nav.classList.toggle("show", window.scrollY > hero.offsetHeight * 0.6);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const links = [...document.querySelectorAll(".nav-links a")];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((a) => {
      const t = document.querySelector(a.getAttribute("href"));
      if (t) io.observe(t);
    });
  }

  /* ---------------- 滚动渐显 + 数字滚动 ---------------- */
  function initReveal() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("visible");
        e.target.querySelectorAll("[data-count]").forEach(countUp);
        io.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  }
  function countUp(el) {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const suf = el.dataset.suffix || "";
    const pre = el.dataset.prefix || "";
    const t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = end * eased;
      el.textContent = pre + (dec ? val.toFixed(dec) : Math.round(val).toLocaleString("en-US")) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------------- 视频矩阵 ---------------- */
  // 路径模板：{row} {col} {idx}（从 1 开始），{row0} {col0} {idx0}（从 0 开始），{idx:3} 补零
  function fillPattern(pattern, r, c, cols) {
    const vals = { row: r + 1, col: c + 1, idx: r * cols + c + 1, row0: r, col0: c, idx0: r * cols + c };
    return pattern.replace(/\{(row0|col0|idx0|row|col|idx)(?::(\d+))?\}/g, (_, k, pad) => {
      const s = String(vals[k]);
      return pad ? s.padStart(parseInt(pad, 10), "0") : s;
    });
  }

  // 只在进入视口时加载并播放，离开时暂停（几十上百个视频也不卡）
  const cellObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target.querySelector("video");
      if (!v) return;
      if (e.isIntersecting) {
        if (!v.src && v.dataset.src) v.src = v.dataset.src;
        if (!v.closest(".matrix-block").classList.contains("paused")) v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }, { rootMargin: "200px 0px" });

  function buildMatrix(m, i) {
    const rows = Math.max(1, m.rows | 0);
    const cols = Math.max(1, m.cols | 0);
    const rowLabels = m.rowLabels || [];
    const colLabels = m.colLabels || [];
    const hasRowL = rowLabels.some(Boolean);
    const hasColL = colLabels.some(Boolean);

    const block = document.createElement("div");
    block.className = "matrix-block";
    block.id = m.id || "matrix-" + i;
    block.innerHTML = `
      <div class="matrix-head">
        <div>
          <h3></h3>
          <p></p>
        </div>
        <div class="matrix-tools">
          <button class="tool-btn" data-act="play">▶ Play all</button>
          <button class="tool-btn" data-act="pause">❚❚ Pause all</button>
          <button class="tool-btn" data-act="restart">↺ Sync</button>
        </div>
      </div>
      <div class="card matrix-scroll"><div class="matrix"></div></div>`;
    $("h3", block).innerHTML = "";
    $("h3", block).append(m.title || "");
    const small = document.createElement("small");
    small.textContent = `${rows} × ${cols}`;
    $("h3", block).append(small);
    $("p", block).textContent = m.description || "";

    const grid = $(".matrix", block);
    grid.style.setProperty("--cols", cols);
    grid.style.setProperty("--aspect", m.aspect || "16/9");
    grid.style.setProperty("--min-cell", (m.minCellWidth || 120) + "px");
    if (m.gap != null) grid.style.setProperty("--gap", m.gap + "px");
    if (hasRowL) grid.style.setProperty("--label-col", (m.rowLabelWidth || 90) + "px");
    else grid.classList.add("no-row-labels");

    const label = (text, cls) => {
      const d = document.createElement("div");
      d.className = "m-label " + cls;
      d.textContent = text || "";
      grid.appendChild(d);
    };

    if (hasColL) {
      if (hasRowL) label("", "corner");
      for (let c = 0; c < cols; c++) label(colLabels[c], "col");
    }

    for (let r = 0; r < rows; r++) {
      if (hasRowL) label(rowLabels[r], "row");
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const src = m.pattern ? fillPattern(m.pattern, r, c, cols) : (m.videos || [])[idx];
        const hdSrc = m.hdPattern ? fillPattern(m.hdPattern, r, c, cols) : src;   // 放大查看时用的高清版
        const cell = document.createElement("div");
        cell.className = "cell";
        const pos = `R${r + 1}·C${c + 1}`;
        cell.dataset.pos = pos;
        const cellLabel = (m.cellLabels || [])[idx];          // 显示在格子上的短标签
        const cellCaption = (m.cellCaptions || [])[idx];      // 只在悬停提示和放大说明里出现的长文本
        if (cellCaption) cell.title = cellCaption;
        const caption = [rowLabels[r], colLabels[c], cellLabel, cellCaption && `“${cellCaption}”`].filter(Boolean).join(" · ") || pos;

        if (!src) {
          cell.classList.add("empty");
        } else {
          const v = document.createElement("video");
          v.muted = true; v.loop = true; v.playsInline = true;
          v.preload = "none";
          v.dataset.src = src;
          v.addEventListener("error", () => { v.remove(); cell.classList.add("empty"); }, { once: true });
          const tag = document.createElement("span");
          tag.className = "cell-tag";
          tag.textContent = cellLabel || pos;
          if (cellLabel) tag.classList.add("always");
          cell.append(v, tag);
          cell.addEventListener("click", () => {
            if (!cell.classList.contains("empty")) openLightbox(hdSrc, caption);
          });
          cellObserver.observe(cell);
        }
        grid.appendChild(cell);
      }
    }

    block.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (!act) return;
      const vids = [...grid.querySelectorAll("video")];
      if (act === "pause") { block.classList.add("paused"); vids.forEach((v) => v.pause()); }
      if (act === "play") { block.classList.remove("paused"); vids.forEach((v) => v.src && v.play().catch(() => {})); }
      if (act === "restart") { vids.forEach((v) => { if (v.src) { v.currentTime = 0; if (!block.classList.contains("paused")) v.play().catch(() => {}); } }); }
    });
    return block;
  }

  function initMatrices() {
    (CFG.matrices || []).forEach((m, i) => {
      const root = document.getElementById(m.mount || "matrices");
      if (!root) return console.warn(`[matrix] mount "#${m.mount}" not found, skipped "${m.id || i}"`);
      root.appendChild(buildMatrix(m, i));
    });
  }

  /* ---------------- 灯箱 ---------------- */
  const lb = $("#lightbox"), lbv = $("#lightbox-video");
  function openLightbox(src, caption) {
    lbv.src = src;
    $("#lightbox-caption").textContent = caption;
    lb.classList.add("open");
    lbv.play().catch(() => {});
  }
  function closeLightbox() {
    lb.classList.remove("open");
    lbv.pause();
    lbv.removeAttribute("src");
    lbv.load();
  }
  $("#lightbox-close").addEventListener("click", closeLightbox);
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLightbox(); });

  /* ---------------- BibTeX 复制 ---------------- */
  function initCopy() {
    const btn = $("#copy-bib");
    btn.addEventListener("click", async () => {
      const text = $("#bib-code").textContent;
      try { await navigator.clipboard.writeText(text); }
      catch {
        const ta = Object.assign(document.createElement("textarea"), { value: text });
        document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
      }
      btn.textContent = "Copied ✓";
      setTimeout(() => (btn.textContent = "Copy"), 1500);
    });
  }

  /* ---------------- 背景粒子连线 ---------------- */
  function initParticles() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = $("#bg-canvas"), ctx = cv.getContext("2d");
    let W, H, pts = [], running = true;
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR;
      cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px";
      const n = Math.min(90, Math.floor((innerWidth * innerHeight) / 18000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.3 * DPR, vy: (Math.random() - 0.5) * 0.3 * DPR,
      }));
    };
    const LINK = 130 * DPR;
    const draw = () => {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
          if (d < LINK) {
            ctx.strokeStyle = `rgba(139,92,246,${0.22 * (1 - d / LINK)})`;
            ctx.lineWidth = DPR;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = "rgba(179,136,255,0.7)";
        ctx.beginPath(); ctx.arc(a.x, a.y, 1.4 * DPR, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    resize();
    addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
      running = !document.hidden;
      if (running) requestAnimationFrame(draw);
    });
    requestAnimationFrame(draw);
  }

  /* ---------------- 论文 Table II：mid-training 前后对比 ---------------- */
  // 每格 [w/o, w/]，顺序：Spatial, Object, Lighting, Background, Camera View, Average
  const MIDTRAIN_TABLE = [
    ["UR7e-XHand", "Table Organization", [
      ["GR00T N1.7", [[20, 50], [50, 80], [0, 10], [0, 50], [10, 20], [16, 42]]],
      ["π0.5",       [[20, 70], [100, 80], [30, 80], [30, 70], [10, 20], [38, 64]]]]],
    ["UR7e-XHand", "Tea Brewing", [
      ["GR00T N1.7", [[30, 20], [30, 30], [70, 30], [40, 30], [10, 0], [36, 22]]],
      ["π0.5",       [[40, 30], [30, 50], [30, 50], [30, 40], [20, 30], [30, 40]]]]],
    ["FR3-LEAPHand", "Drawer Placement", [
      ["GR00T N1.7", [[20, 50], [40, 70], [20, 40], [40, 70], [0, 10], [24, 48]]],
      ["π0.5",       [[30, 60], [40, 80], [20, 40], [50, 70], [20, 20], [32, 54]]]]],
    ["FR3-LEAPHand", "Board Wiping", [
      ["GR00T N1.7", [[10, 30], [20, 20], [20, 40], [0, 30], [40, 40], [18, 32]]],
      ["π0.5",       [[20, 50], [30, 50], [10, 30], [30, 40], [30, 30], [24, 40]]]]],
    ["UR7e-InspireHand", "Bread Placement", [
      ["GR00T N1.7", [[100, 100], [60, 80], [60, 50], [100, 100], [40, 40], [72, 74]]],
      ["π0.5",       [[90, 100], [100, 100], [80, 100], [100, 100], [70, 100], [88, 100]]]]],
    ["UR7e-InspireHand", "Cube Stacking", [
      ["GR00T N1.7", [[30, 70], [30, 30], [30, 40], [40, 50], [50, 50], [36, 48]]],
      ["π0.5",       [[80, 80], [60, 70], [60, 80], [80, 80], [50, 70], [66, 76]]]]],
    ["FR3-RY-H1", "Colander Nesting", [
      ["GR00T N1.7", [[60, 100], [80, 100], [100, 100], [90, 90], [80, 100], [82, 98]]],
      ["π0.5",       [[100, 100], [80, 100], [100, 100], [90, 100], [90, 100], [92, 100]]]]],
    ["FR3-RY-H1", "Toast Retrieval", [
      ["GR00T N1.7", [[90, 70], [80, 100], [100, 100], [100, 100], [60, 100], [86, 94]]],
      ["π0.5",       [[40, 60], [100, 100], [100, 100], [100, 100], [40, 80], [76, 88]]]]],
  ];
  function renderMidtrainTable() {
    const tbody = $("#table-midtrain tbody");
    if (!tbody) return;
    const html = [];
    MIDTRAIN_TABLE.forEach(([emb, task, models], ti) => {
      const prevEmb = ti > 0 ? MIDTRAIN_TABLE[ti - 1][0] : null;
      const embRows = MIDTRAIN_TABLE.filter((r) => r[0] === emb).length * 2;
      models.forEach(([model, cells], mi) => {
        const tds = cells.map(([a, b], ci) => {
          const cls = b > a ? "up" : b < a ? "down" : "eq";
          return `<td class="${cls}${ci === 5 ? " avg-col" : ""}">${a}% <span class="arrow">→</span> <b>${b}%</b></td>`;
        }).join("");
        const embCell = emb !== prevEmb && mi === 0 ? `<td class="emb" rowspan="${embRows}">${emb}</td>` : "";
        const taskCell = mi === 0 ? `<td class="task" rowspan="2">${task}</td>` : "";
        html.push(`<tr class="${mi === 0 ? "task-start" : ""}">${embCell}${taskCell}<td class="model">${model.replace("π0.5", "π<sub>0.5</sub>")}</td>${tds}</tr>`);
      });
    });
    tbody.innerHTML = html.join("");
  }

  // "soon" 按钮不跳转
  document.querySelectorAll(".btn.disabled").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));

  renderMidtrainTable();
  initHero();
  initTeaser();
  initPipelineVideo();
  initNav();
  initReveal();
  initMatrices();
  initCopy();
  initParticles();
})();
