(function () {
  "use strict";

  var ROOT = document.body.getAttribute("data-root") || "";

  /* ---------------------------------------------------------
     Pixel clock — drawn dot by dot like the Windows 98 tray
     --------------------------------------------------------- */
  var GLYPHS = {
    "0": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    "1": [".#", "##", ".#", ".#", ".#", ".#", ".#"],
    "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    "3": [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
    "7": ["#####", "....#", "...#.", "..#..", "..#..", ".#...", ".#..."],
    "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
    ":": [".", ".", "#", ".", ".", "#", "."],
    "A": [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    "P": ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
    "M": ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
    " ": ["..", "..", "..", "..", "..", "..", ".."]
  };

  function drawPixelText(canvas, text) {
    var chars = text.split("");
    var width = 0;
    chars.forEach(function (c, i) {
      width += GLYPHS[c][0].length + (i < chars.length - 1 ? 1 : 0);
    });
    canvas.width = width;
    canvas.height = 7;
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, width, 7);
    ctx.fillStyle = "#000";
    var x = 0;
    chars.forEach(function (c) {
      var g = GLYPHS[c];
      for (var row = 0; row < 7; row++) {
        for (var col = 0; col < g[row].length; col++) {
          if (g[row][col] === "#") ctx.fillRect(x + col, row, 1, 1);
        }
      }
      x += g[0].length + 1;
    });
  }

  var clockCanvas = document.querySelector(".clock");
  var clockText = document.querySelector("[data-clock-text]");
  var tray = document.querySelector(".tray");
  var clockTimer;

  function tick() {
    var now = new Date();
    var h = now.getHours();
    var m = now.getMinutes();
    var suffix = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    var label = h + ":" + (m < 10 ? "0" : "") + m + " " + suffix;

    if (clockCanvas) drawPixelText(clockCanvas, label);
    if (clockText) {
      clockText.textContent = label;
      clockText.setAttribute("datetime", now.toISOString());
    }
    if (tray) {
      // Hovering the clock shows the date, as in Windows 98
      tray.title = now.toLocaleDateString(undefined, {
        weekday: "long", year: "numeric", month: "long", day: "numeric"
      });
    }

    clearTimeout(clockTimer);
    clockTimer = setTimeout(tick, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 30);
  }

  tick();
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) tick();
  });

  /* ---------------------------------------------------------
     Projects window
     --------------------------------------------------------- */
  var toggle = document.querySelector("[data-projects-toggle]");
  var win = null;
  var placed = false;

  var CLOSE_SVG =
    '<svg viewBox="0 0 8 7" aria-hidden="true"><path fill="currentColor" d="' +
    "M0 0h2v1H0zM6 0h2v1H6zM1 1h2v1H1zM5 1h2v1H5zM2 2h4v1H2zM3 3h2v1H3z" +
    "M2 4h4v1H2zM1 5h2v1H1zM5 5h2v1H5zM0 6h2v1H0zM6 6h2v1H6z" +
    '"/></svg>';

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* The Projects window has three views: the two categories
     (Engineering, Design) and each category's list. */
  var GROUPS = window.PROJECT_GROUPS || [];

  function iconImg(src) {
    if (!src) return "";
    var url = /^data:/.test(src) ? src : ROOT + src;
    return '<img src="' + escapeHtml(url) + '" alt="">';
  }

  function renderView(id) {
    var field = win.querySelector(".field");
    var title = win.querySelector(".win__title");
    var status = win.querySelector(".statusbar span");
    var back = win.querySelector(".proj-back");
    var group = GROUPS.filter(function (g) { return g.id === id; })[0];

    if (!group) {
      title.textContent = "Projects";
      back.hidden = true;
      field.innerHTML = '<ul class="proj-cats">' + GROUPS.map(function (g) {
        return '<li><button type="button" class="proj-cat" data-group="' + escapeHtml(g.id) + '">' +
          (g.sprite
            ? '<span class="proj-cat__icon sprite" data-mode="' + (g.sprite.mode || "loop") + '" style="background-image:url(\'' +
              escapeHtml(/^data:/.test(g.sprite.src) ? g.sprite.src : ROOT + g.sprite.src) + '\');--frames:' + g.sprite.frames +
              ";--dur:" + (g.sprite.frames * g.sprite.ms / 1000) + 's"></span>'
            : '<span class="proj-cat__icon">' + iconImg(g.icon) + "</span>") +
          '<span class="proj__label">' + escapeHtml(g.name) + "</span></button></li>";
      }).join("") + "</ul>";
      status.textContent = GROUPS.length + " object(s)";
      Array.prototype.forEach.call(field.querySelectorAll(".proj-cat"), function (btn) {
        btn.addEventListener("click", function () { renderView(btn.getAttribute("data-group")); });
        // "once" icons replay their animation each time the cursor arrives
        var sp = btn.querySelector('.sprite[data-mode="once"]');
        if (sp) {
          btn.addEventListener("mouseenter", function () {
            sp.classList.remove("play"); void sp.offsetWidth; sp.classList.add("play");
          });
          sp.addEventListener("animationend", function () { sp.classList.remove("play"); });
        }
      });
      if (!window.matchMedia("(hover: hover)").matches) {
        field.querySelectorAll(".sprite").forEach(function (sp) {
          sp.classList.add(sp.getAttribute("data-mode") === "once" ? "play" : "spin");
        });
      }
      var first = field.querySelector(".proj-cat");
      if (first && window.matchMedia("(hover: hover)").matches) first.focus({ preventScroll: true });
      if (placed) settle();
      return;
    }

    title.textContent = group.name;
    back.hidden = false;
    var items = group.items || [];
    field.innerHTML = items.length ? '<ul class="proj-list">' + items.map(function (p) {
      var inner =
        '<span class="proj__icon">' + iconImg(p.icon) + "</span>" +
        '<span class="proj__text"><span class="proj__label">' + escapeHtml(p.title) + "</span>" +
        (p.subtitle ? '<span class="proj__sub">' + escapeHtml(p.subtitle) + "</span>" : "") + "</span>";
      return p.href
        ? '<li><a class="proj" href="' + escapeHtml(ROOT + p.href) + '">' + inner + "</a></li>"
        : '<li><div class="proj proj--soon" aria-disabled="true">' + inner + "</div></li>";
    }).join("") + "</ul>" : '<p class="proj-empty">Nothing here yet.</p>';
    status.textContent = items.length + " object(s)";
    var firstLink = field.querySelector("a.proj") || back;
    firstLink.focus({ preventScroll: true });
    settle();
  }

  // Keep the window centered as its size changes, unless it was dragged
  function settle() {
    if (win.getAttribute("data-moved")) clampIntoView(); else centerWindow();
  }

  function buildWindow() {
    win = document.createElement("section");
    win.className = "win win--popup";
    win.id = "projects-window";
    win.hidden = true;
    win.setAttribute("role", "dialog");
    win.setAttribute("aria-labelledby", "projects-window-title");
    win.innerHTML =
      '<div class="win__bar">' +
        '<h2 class="win__title" id="projects-window-title">Projects</h2>' +
        '<button type="button" class="win__close" aria-label="Close Projects">' + CLOSE_SVG + "</button>" +
      "</div>" +
      '<div class="proj-toolbar"><button type="button" class="btn98 btn98--tool proj-back" hidden>&larr; Back</button></div>' +
      '<div class="field"></div>' +
      '<div class="statusbar"><span></span></div>';

    document.body.appendChild(win);
    win.querySelector(".win__close").addEventListener("click", closeWindow);
    win.querySelector(".proj-back").addEventListener("click", function () { renderView(null); });
    makeDraggable(win, win.querySelector(".win__bar"));
  }

  function stageHeight() {
    var bar = document.querySelector(".taskbar");
    return window.innerHeight - (bar ? bar.offsetHeight : 0);
  }

  function clampIntoView() {
    if (!win || win.hidden) return;
    var maxX = Math.max(0, window.innerWidth - win.offsetWidth);
    var maxY = Math.max(0, stageHeight() - win.offsetHeight);
    var x = Math.min(Math.max(0, win.offsetLeft), maxX);
    var y = Math.min(Math.max(0, win.offsetTop), maxY);
    win.style.left = x + "px";
    win.style.top = y + "px";
  }

  function centerWindow() {
    win.style.left = Math.round((window.innerWidth - win.offsetWidth) / 2) + "px";
    win.style.top = Math.round((stageHeight() - win.offsetHeight) / 2) + "px";
  }

  function openWindow() {
    if (!win) buildWindow();
    win.hidden = false;
    renderView(null);
    if (!placed) { centerWindow(); placed = true; }
    clampIntoView();
    toggle.setAttribute("aria-expanded", "true");
  }

  function closeWindow() {
    if (!win || win.hidden) return;
    win.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.focus({ preventScroll: true });
  }

  function makeDraggable(el, handle) {
    var startX, startY, originX, originY, dragging = false;

    handle.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".win__close") || e.button !== 0) return;
      dragging = true;
      el.setAttribute("data-moved", "1");
      startX = e.clientX; startY = e.clientY;
      originX = el.offsetLeft; originY = el.offsetTop;
      handle.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    handle.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var maxX = Math.max(0, window.innerWidth - el.offsetWidth);
      var maxY = Math.max(0, stageHeight() - el.offsetHeight);
      el.style.left = Math.min(Math.max(0, originX + e.clientX - startX), maxX) + "px";
      el.style.top = Math.min(Math.max(0, originY + e.clientY - startY), maxY) + "px";
    });

    function stop() { dragging = false; }
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      if (win && !win.hidden) closeWindow();
      else openWindow();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeWindow();
    });

    window.addEventListener("resize", clampIntoView);
  }

  window.Portfolio = { openProjects: function () { if (toggle) openWindow(); } };

  /* ---------------------------------------------------------
     Idle helper — appears after 2 minutes without a click
     --------------------------------------------------------- */
  var IDLE_MS = 2 * 60 * 1000;
  var idle = null;
  var idleTimer;
  var idleDone = false;

  // Original pixel smiley, 16 x 16. K cobalt outline, Y face, W shine,
  // O shade, B a little sky-blue reflection.
  var BUDDY = [
    ".....KKKKKK.....",
    "...KKYYYYYYKK...",
    "..KYYWWYYYYYYK..",
    ".KYWWYYYYYYYYYK.",
    ".KYWYYYYYYYYYYK.",
    "KYYYYYYYYYYYYYOK",
    "KYYYYYYYYYYYYYOK",
    "KYYYYYYYYYYYYYOK",
    "KYYYYYYYYYYYYYOK",
    "KYYKYYYYYYYYKYOK",
    "KYYYKYYYYYYKYYOK",
    ".KYYYKKKKKKYYOBK",
    ".KYYYYYYYYYYYOBK",
    "..KYYYYYYYYOOBK.",
    "...KKBBBBBBKK...",
    ".....KKKKKK....."
  ];
  var BUDDY_COLORS = { K: "#0b1f73", Y: "#ffd23f", W: "#fff7ea", O: "#f2b33d", B: "#3a78e8" };

  function buddySvg() {
    var rects = "";
    BUDDY.forEach(function (row, y) {
      row.split("").forEach(function (c, x) {
        if (BUDDY_COLORS[c]) rects += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + BUDDY_COLORS[c] + '"/>';
      });
    });
    var eyes = '<g class="eyes" fill="#0b1f73"><rect x="5" y="4" width="1" height="3"/><rect x="10" y="4" width="1" height="3"/></g>';
    var lids = '<g class="lids" fill="#0b1f73"><rect x="4" y="6" width="3" height="1"/><rect x="9" y="6" width="3" height="1"/></g>';
    return '<svg class="idle__buddy" viewBox="0 0 16 16" aria-hidden="true">' + rects + eyes + lids + "</svg>";
  }

  function buildIdle() {
    idle = document.createElement("div");
    idle.className = "idle";
    idle.hidden = true;
    idle.setAttribute("role", "dialog");
    idle.setAttribute("aria-labelledby", "idle-text");
    idle.innerHTML =
      '<div class="idle__balloon">' +
        '<button type="button" class="win__close idle__close" aria-label="Close">' + CLOSE_SVG + "</button>" +
        '<p class="idle__text" id="idle-text">Still haven\'t clicked anything?</p>' +
        '<ul class="idle__opts">' +
          (toggle ? '<li><button type="button" class="idle__opt" data-idle="projects"><span>Go to projects</span></button></li>' : "") +
          '<li><a class="idle__opt" href="' + ROOT + 'contact.html"><span>Hire me? \uD83D\uDC40</span></a></li>' +
        "</ul>" +
      "</div>" +
      buddySvg();
    document.body.appendChild(idle);

    idle.querySelector(".idle__close").addEventListener("click", hideIdle);
    var go = idle.querySelector('[data-idle="projects"]');
    if (go) go.addEventListener("click", function () { hideIdle(); openWindow(); });
  }

  function showIdle() {
    if (idleDone) return;
    if (!idle) buildIdle();
    idle.hidden = false;
  }

  function hideIdle() {
    if (idle) idle.hidden = true;
    idleDone = true; // once per visit to a page
  }

  function resetIdle(e) {
    if (idle && !idle.hidden && idle.contains(e.target)) return;
    if (idle && !idle.hidden) hideIdle();
    clearTimeout(idleTimer);
    if (!idleDone) idleTimer = setTimeout(showIdle, IDLE_MS);
  }

  // Only the home page gets the helper
  var isHome = !!document.querySelector(".hero");

  // Home fade-in after returning (class set early in the page head)
  if (isHome) {
    var root = document.documentElement;
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add("is-in"); }); });
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      root.classList.remove("is-in");
      root.classList.add("returning");
      var h = document.querySelector(".headline");
      h.style.animation = "none"; void h.offsetWidth; h.style.animation = "";
      requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add("is-in"); }); });
    });
  }
  if (isHome) {
    document.addEventListener("pointerdown", resetIdle, true);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && idle && !idle.hidden) { hideIdle(); return; }
      resetIdle(e);
    }, true);
    idleTimer = setTimeout(showIdle, IDLE_MS);
  }
  window.Portfolio.showIdle = function () { idleDone = false; showIdle(); };

  /* ---------------------------------------------------------
     Copy-to-clipboard buttons (contact page)
     --------------------------------------------------------- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (btn) {
    var original = btn.textContent;
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-copy");
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(value).then(function () {
        btn.textContent = "Copied";
        setTimeout(function () { btn.textContent = original; }, 1800);
      });
    });
  });
})();
