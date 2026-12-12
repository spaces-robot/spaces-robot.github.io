/* =========================================================
 * 页面配置：日常只需要改这个文件
 * ========================================================= */
window.PAGE_CONFIG = {
  /* ---------- 首屏 Demo 视频 ---------- */
  hero: {
    video: "assets/videos/demo/demo.mp4",
    poster: "assets/images/demo_poster.jpg", // 视频加载前显示的封面（由 project_page_tools/make_demo.py 生成）
    tag: "",                                 // 首屏小标签（会议/期刊），留空不显示
    title: "SPACES",
    subtitle: "Turning monocular robot videos into photorealistic demonstrations for new robots.",
  },

  /* ---------- 标题下方的 Teaser 视频 ---------- */
  teaser: {
    video: "assets/videos/teaser/teaser.mp4", // 放好视频后刷新即可；缺失时显示占位框
    poster: "assets/images/teaser_poster.jpg", // 视频加载前显示的封面图
    aspect: "16/9",                           // 视频宽高比，避免加载时页面跳动
    caption:                                  // 视频下方说明，可写 HTML，留空则不显示
      "SPACES translates in-the-wild monocular demonstrations into photorealistic videos and aligned actions " +
      "for novel target embodiments, scaling to <b>2,400 hours</b> (~400,000 episodes across 10 robots). " +
      "It enables effective cross-embodiment policy learning in both simulation and real-world experiments.",
  },

  /* ---------- 视频矩阵（可以配置任意多个） ----------
   * mount   : 矩阵插入到页面哪个位置（index.html 里对应 id 的元素）
   * rows / cols   : 行数、列数，例如 6 × 8
   * 视频来源二选一：
   *   pattern : 路径模板，{row} {col} 从 1 开始，{idx} 为按行展开的序号（从 1 开始）
   *             {row0} {col0} {idx0} 为从 0 开始的版本
   *             补零写法：{idx:3} → 001, 002 ...
   *   videos  : 显式列表（按行优先顺序），长度不足时剩余格子显示占位
   * rowLabels / colLabels : 可选，行/列标题，留空则不显示
   * rowLabelWidth : 行标题列宽(px)，标题长时调大
   * aspect  : 单元格宽高比，如 "16/9"、"4/3"、"1/1"
   * minCellWidth : 单元格最小宽度(px)，屏幕不够宽时矩阵横向滚动
   * --------------------------------------------------- */
  matrices: [
    {
      id: "gaussian-assets",
      mount: "matrix-gaussian",
      title: "Robot Gaussian Assets",
      description: "Each target embodiment is reconstructed once as a link-bound 2DGS asset from a 10-minute capture, then articulated by joint angles and rendered. Click any video to enlarge.",
      rows: 2,
      cols: 5,
      videos: [
        "assets/videos/embodiments/fr3v2_xhand.mp4",
        "assets/videos/embodiments/fr3v2_leaphand.mp4",
        "assets/videos/embodiments/fr3v2_ruihand.mp4",
        "assets/videos/embodiments/fr3v2_inspirehand.mp4",
        "assets/videos/embodiments/fr3v2_wujihand.mp4",
        "assets/videos/embodiments/ur7e_xhand.mp4",
        "assets/videos/embodiments/ur7e_leaphand.mp4",
        "assets/videos/embodiments/ur7e_ruihand.mp4",
        "assets/videos/embodiments/ur7e_inspirehand.mp4",
        "assets/videos/embodiments/ur7e_wujihand.mp4",
      ],
      rowLabels: ["FR3", "UR7e"],
      colLabels: ["XHand", "LEAPHand", "RY-H1", "InspireHand", "WUJIHand"],
      rowLabelWidth: 60,
      aspect: "16/9",
      minCellWidth: 160,
    },
    {
      id: "xsyn-videos",
      mount: "matrix-xsyn",
      title: "Xsyn Synthetic Episodes",
      description: "Each row is a target embodiment synthesized from DROID; each column is a different DROID episode. Hover for the task instruction, click to enlarge.",
      rows: 10,
      cols: 8,
      pattern: "assets/videos/xsyn/{row}_{col}.mp4",        // 480 宽，矩阵里播放
      hdPattern: "assets/videos/xsyn_hd/{row}_{col}.mp4",  // 原始 640×480，放大时播放
      rowLabels: ["FR3-XHand", "FR3-LEAPHand", "FR3-RY-H1", "FR3-InspireHand", "FR3-WUJIHand", "UR7e-XHand", "UR7e-LEAPHand", "UR7e-RY-H1", "UR7e-InspireHand", "UR7e-WUJIHand"],
      colLabels: [],
      // 每个视频对应的 DROID 语言指令（来自各数据集的 meta/episodes.jsonl）
      cellCaptions: [
        "Slide the mug to the left",
        "Put the yellow block in the cup",
        "Open the top left cabinet door and the bottom middle cabinet door",
        "perform the demonstrated task",
        "Place an orange straw on the table",
        "Put the cans on the tray",
        "Put the lid on the pot",
        "Stretch out the black shirt",
        "Move the basket slightly to the right",
        "Move the orange plushy backwards",
        "Pick up the green towel and put it on top of the black oven",
        "Place the grating on the right on the right side of the stovetop.",
        "Take the white lid off of the plastic box",
        "Open the drawer",
        "Move the towel to the right",
        "Uncover the pot",
        "Push the blue book to the right then open the book.",
        "Put the can on the tray",
        "Place the bottle on the table",
        "perform the demonstrated task",
        "Move the blue bowl to the center of the table.",
        "Lay down the cup",
        "Pick up the orange object and put it in the blue cup.",
        "Pick up the book on the bed and put it in the opened bedside cabinet drawer",
        "Press down on the pump bottle.",
        "Press the button on the bin",
        "Close the lid of the black bin",
        "Pour some of the detergent in the detergent tray of the second washing machine",
        "Move the green cloth",
        "Press the button on the keyboard",
        "Put the black remote on the black chair",
        "Open the far left top drawer fully",
        "Move the towel to the right",
        "Use the yellow towel to wipe the left part of the table",
        "Pick the bottle and move it to the right on the table",
        "Pull out the clear storage bin from underneath the cabinet",
        "Use the towel to wipe in the white bowl",
        "Place the marker on the table",
        "Move the rectangular block forward to the middle of the table",
        "Move the white fleece slightly to the right and then fold it in the middle",
        "Put the marker on the table",
        "Move the mouse to the left",
        "Close the right cupboard door",
        "Draw the curtain closed",
        "Cover the human's head with the hoodie",
        "Put the red cup onto the red plate",
        "Cut the snack with the plastic knife",
        "Pick up all the objects from the plastic bag and put them on the table.",
        "Pick up the pen from the white cup and put it on the table.",
        "Move the wooden cube forwards then backwards",
        "Remove the glue stick from the yellow cup and put it on the black box",
        "Wipe the table with the white towel",
        "perform the demonstrated task",
        "Put the white towel in the black box",
        "Pick up the cooking stick and stir in the pot",
        "Move the measuring spoons from the drawer to the countertop",
        "Open the coffee maker, close it, then open it again",
        "Close the slider on the top of the cup",
        "Move the yellow ball to the right",
        "Remove the laundry on the seat part of the chair and place them on the lumber support part",
        "Push the towel to the right",
        "Press the button on the top right of the keyboard",
        "Unstack the grey bowls then place one bowl in the large grey bowl.",
        "Put the black bowl into the compartment and close the door",
        "perform the demonstrated task",
        "Put the purple plushie on the table",
        "Remove the item of clothing from the upper middle dryer and place it inside the bottom right dryer",
        "Press a button on the toaster",
        "Move the cup slightly up the table",
        "Fold the black towel",
        "Put the wooden bowl on the sofa",
        "Push down the toaster lever",
        "Put the cups on the tray",
        "Close the bottom drawer on the left",
        "Shift the pieces of rope, one after the other, to the laundry basket",
        "Move the white bowl to the right",
        "Put the yellow object in the black bowl",
        "Put the transparent jar on the table",
        "Close the door",
        "Straighten the towel on the chair.",
      ],
      rowLabelWidth: 130,
      aspect: "4/3",
      minCellWidth: 110,
    },
    {
      id: "real-world-videos",
      mount: "matrix-real",
      title: "Real-World Rollouts",
      description: "Policies mid-trained on Xsyn, evaluated on eight tasks: the training setting (In-Distribution) and five generalization axes. Click any video to enlarge.",
      rows: 8,
      cols: 6,
      pattern: "assets/videos/real/{row}_{col}.mp4",        // 640 宽，矩阵里播放
      hdPattern: "assets/videos/real_hd/{row}_{col}.mp4",  // 1280 宽，点击放大时播放
      rowLabels: [
        "XHand · Table Organization", "XHand · Tea Brewing",
        "LEAPHand · Drawer Placement", "LEAPHand · Board Wiping",
        "InspireHand · Bread Placement", "InspireHand · Cube Stacking",
        "RY-H1 · Colander Nesting", "RY-H1 · Toast Retrieval",
      ],
      colLabels: ["In-Distribution", "Spatial", "Object", "Lighting", "Background", "Camera View"],
      rowLabelWidth: 190,
      aspect: "16/9",
      minCellWidth: 140,
    },
    {
      id: "sim-videos",
      mount: "matrix-sim",
      title: "Simulation Rollouts",
      description: "Example successful rollouts on each target embodiment. Click any video to enlarge.",
      rows: 5,
      cols: 3,
      pattern: "assets/videos/sim/{row}_{col}.mp4",
      rowLabels: [
        "FR3-Robotiq", "UR7e-XHand", "xArm7-Dex3-1", "Unitree H1-2 + Inspire", "TidyBot + LEAPHand (mobile)",
      ],
      colLabels: ["Cube in Bowl", "Can on Plate", "Stack Cubes"],
      rowLabelWidth: 170,
      aspect: "4/3",
      minCellWidth: 220,
    },
  ],
};
