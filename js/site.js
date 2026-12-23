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

  function buildWindow() {
    var projects = window.PROJECTS || [];
    var items = projects.map(function (p) {
      var icon = p.icon
        ? '<img src="' + escapeHtml(ROOT + p.icon) + '" alt="">'
        : "";
      return (
        '<li><a class="proj" href="' + escapeHtml(ROOT + p.href) + '">' +
        '<span class="proj__icon">' + icon + "</span>" +
        '<span class="proj__label">' + escapeHtml(p.title) + "</span>" +
        "</a></li>"
      );
    }).join("");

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
      '<div class="field">' +
        (items
          ? '<ul class="proj-list">' + items + "</ul>"
          : '<p class="proj-empty">No projects yet. Add them in js/projects.js.</p>') +
      "</div>" +
      '<div class="statusbar"><span>' + projects.length + " object(s)</span></div>";

    document.body.appendChild(win);
    win.querySelector(".win__close").addEventListener("click", closeWindow);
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
    if (!placed) { centerWindow(); placed = true; }
    clampIntoView();
    toggle.setAttribute("aria-expanded", "true");
    var first = win.querySelector(".proj") || win.querySelector(".win__close");
    if (first) first.focus({ preventScroll: true });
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
