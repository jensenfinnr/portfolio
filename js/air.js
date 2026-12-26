(function () {
  "use strict";

  var ROOT = document.body.getAttribute("data-root") || "";
  var ASSETS = ROOT + "assets/projects/airfolio/";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sky = document.querySelector(".sky");
  var doc = document.querySelector(".air-doc");
  var stage = document.querySelector(".air-stage");
  var progress = 0; // how far the main window has been scrolled, 0..1

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* ---------------------------------------------------------
     Sky: glide from where the home page sits up into the sky,
     then drift a little further as you scroll
     --------------------------------------------------------- */
  var intro = reduce ? 1 : 0;
  var introStart = null;

  function skyRange() { return Math.max(0, sky.offsetHeight - window.innerHeight); }

  function placeSky() {
    var r = skyRange();
    var home = -0.5 * r;     // same spot as the home page
    var here = -0.2 * r;     // this page's spot, higher up
    var top = 0;             // where scrolling drifts toward
    var y = home + (here - home) * ease(intro);
    y += (top - here) * progress * 0.6;
    sky.style.setProperty("--sky-y", y.toFixed(1) + "px");
  }

  function runIntro(now) {
    if (introStart === null) introStart = now;
    intro = clamp((now - introStart) / 1500, 0, 1);
    placeSky();
    if (intro < 1) requestAnimationFrame(runIntro);
  }

  window.AirReplay = function () {
    intro = 0; introStart = null;
    doc.scrollTop = 0; progress = 0;
    document.querySelectorAll(".win--photo").forEach(function (w) { w.hidden = true; });
    var main = document.querySelector(".win--air");
    main.style.animation = "none"; void main.offsetWidth; main.style.animation = "";
    requestAnimationFrame(runIntro);
    openDefaults();
  };

  function sizeCanvas(cv) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = stage.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.height = h + "px";
    cv.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h };
  }

  /* ---------------------------------------------------------
     Halftone bubbles drifting up through the sky
     --------------------------------------------------------- */
  var bubCanvas = document.querySelector(".air-bubbles");
  var bubctx = bubCanvas.getContext("2d");
  var bubBox = { w: 0, h: 0 };
  var bubbles = [];

  function makeSprite(R) {
    var s = Math.ceil(R * 2 + 4);
    var cv = document.createElement("canvas");
    cv.width = cv.height = s;
    var g = cv.getContext("2d");
    var step = Math.max(3, R / 11);
    for (var y = -R; y <= R; y += step) {
      for (var x = -R; x <= R; x += step) {
        var d = Math.sqrt(x * x + y * y) / R;
        if (d > 1) continue;
        var rim = Math.pow(d, 5);                              // bright edge
        var hx = x / R + 0.42, hy = y / R + 0.42;
        var spot = Math.max(0, 1 - Math.sqrt(hx * hx + hy * hy) / 0.32); // highlight
        var v = clamp(rim * 0.95 + spot * 0.9 + 0.06, 0, 1);
        if (v < 0.08) continue;
        g.fillStyle = spot > 0.2 ? "rgba(58,120,232,0.85)" : (d > 0.8 ? "rgba(255,255,255,0.9)" : "rgba(214,232,255,0.8)");
        g.beginPath();
        g.arc(s / 2 + x, s / 2 + y, step * 0.5 * Math.sqrt(v), 0, Math.PI * 2);
        g.fill();
      }
    }
    return cv;
  }

  function seedBubbles() {
    bubbles = [];
    var n = bubBox.w < 900 ? 4 : 7;
    for (var i = 0; i < n; i++) {
      var R = (bubBox.w < 900 ? 18 : 26) + Math.random() * (bubBox.w < 900 ? 22 : 44);
      bubbles.push({
        x: Math.random() * bubBox.w, y: Math.random() * bubBox.h, R: R,
        vy: 8 + Math.random() * 10, ph: Math.random() * 6.28, sp: makeSprite(R)
      });
    }
  }

  var last = 0;
  function tickBubbles(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    bubctx.clearRect(0, 0, bubBox.w, bubBox.h);
    bubbles.forEach(function (b) {
      if (!reduce) {
        b.y -= b.vy * dt;
        b.ph += dt * 0.6;
        if (b.y < -b.R * 2) { b.y = bubBox.h + b.R * 2; b.x = Math.random() * bubBox.w; }
      }
      var x = b.x + Math.sin(b.ph) * 14;
      bubctx.drawImage(b.sp, x - b.sp.width / 2, b.y - b.sp.height / 2);
    });
    if (!reduce && !document.hidden) requestAnimationFrame(tickBubbles);
  }

  /* ---------------------------------------------------------
     Photo windows — draggable, click to bring to front
     --------------------------------------------------------- */
  var PHOTOS = {
    "product-shot":    { file: "product-shot.jpg",    w: 140, alt: "Airfolio with an Apple Watch in the top" },
    "airpods-docked":  { file: "airpods-docked.jpg",  w: 132, alt: "Airfolio with AirPods docked in the base" },
    "airpods-out":     { file: "airpods-out.jpg",     w: 120, alt: "Airfolio with the AirPods taken out" },
    "in-hand":         { file: "in-hand.jpg",         w: 120, alt: "Airfolio held in one hand, the watch showing a music player" },
    "cad":             { file: "cad.jpg",             w: 128, alt: "SolidWorks model of Airfolio" },
    "idea-sketch":     { file: "idea-sketch.jpg",     w: 150, alt: "First idea sketch in a notebook" },
    "early-sketch":    { file: "early-sketch.jpg",    w: 150, alt: "Early sketch of the shape" },
    "patent-figures":  { file: "patent-figures.jpg",  w: 140, alt: "Patent drawings of Airfolio from several angles" },
    "patent-exploded": { file: "patent-exploded.jpg", w: 90,  alt: "Patent drawing, exploded view" }
  };

  var CLOSE_SVG =
    '<svg viewBox="0 0 8 7" aria-hidden="true"><path fill="currentColor" d="' +
    "M0 0h2v1H0zM6 0h2v1H6zM1 1h2v1H1zM5 1h2v1H5zM2 2h4v1H2zM3 3h2v1H3z" +
    "M2 4h4v1H2zM1 5h2v1H1zM5 5h2v1H5zM0 6h2v1H0zM6 6h2v1H6z" +
    '"/></svg>';

  var wins = {};
  var zTop = 30;

  function unit() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--u")) || 1; }

  function focusWin(el) {
    Object.keys(wins).forEach(function (k) { wins[k].classList.remove("is-active"); });
    el.classList.add("is-active");
    el.style.zIndex = ++zTop;
  }

  function getWin(id) {
    if (wins[id]) return wins[id];
    var p = PHOTOS[id];
    var el = document.createElement("section");
    el.className = "win win--photo";
    el.hidden = true;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", p.file);
    el.style.setProperty("--w", "calc(" + p.w + " * var(--u))");
    el.innerHTML =
      '<div class="win__bar"><h2 class="win__title">' + p.file + "</h2>" +
      '<button type="button" class="win__close" aria-label="Close ' + p.file + '">' + CLOSE_SVG + "</button></div>" +
      '<div class="photo-body"><img src="' + ((window.AIR_DATA && window.AIR_DATA[p.file]) || ASSETS + p.file) + '" alt="' + p.alt + '"></div>';
    stage.appendChild(el);
    el.querySelector(".win__close").addEventListener("click", function () { el.hidden = true; });
    el.addEventListener("pointerdown", function () { focusWin(el); });
    drag(el, el.querySelector(".win__bar"));
    wins[id] = el;
    return el;
  }

  function place(el, x, y) {
    var maxX = Math.max(0, stage.clientWidth - el.offsetWidth);
    var maxY = Math.max(0, stage.clientHeight - el.offsetHeight);
    el.style.left = clamp(x, 0, maxX) + "px";
    el.style.top = clamp(y, 0, maxY) + "px";
  }

  function openWin(id, x, y, delay) {
    var el = getWin(id);
    el.hidden = false;
    if (delay != null) { el.classList.add("is-intro"); el.style.setProperty("--d", delay + "s"); }
    else el.classList.remove("is-intro");
    if (x == null) {
      x = (stage.clientWidth - el.offsetWidth) / 2 + (Math.random() * 60 - 30);
      y = (stage.clientHeight - el.offsetHeight) / 2 + (Math.random() * 60 - 30);
    }
    place(el, x, y);
    focusWin(el);
  }

  // Computers: scatter a few photos on both sides of the main window
  function openDefaults() {
    if (window.innerWidth < 900) return;
    var main = document.querySelector(".win--air").getBoundingClientRect();
    var W = stage.clientWidth, H = stage.clientHeight, u = unit();
    var leftRoom = main.left, rightRoom = W - main.right;
    var pad = 18;
    var fitsSides = leftRoom > 180 * u;
    // photos gather on the left of the main window
    // photos gather on the left of the main window
    var plan = fitsSides ? [
      ["product-shot",   pad,                           H * 0.04, 0.25],
      ["airpods-docked", leftRoom - 132 * u - pad * 0.5, H * 0.24, 0.33],
      ["in-hand",        pad * 1.5,                     H * 0.42, 0.41]
    ] : [
      ["product-shot",   pad,          H * 0.04, 0.25],
      ["airpods-docked", pad * 3,      H * 0.3,  0.33]
    ];
    plan.forEach(function (p) { openWin(p[0], p[1], p[2], p[3]); });
  }

  function drag(el, handle) {
    var sx, sy, ox, oy, on = false;
    handle.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".win__close") || e.button !== 0) return;
      on = true; sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop;
      handle.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    handle.addEventListener("pointermove", function (e) {
      if (on) place(el, ox + e.clientX - sx, oy + e.clientY - sy);
    });
    function stop() { on = false; }
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  }

  document.querySelectorAll("[data-open]").forEach(function (btn) {
    btn.addEventListener("click", function () { openWin(btn.getAttribute("data-open")); });
  });

  /* ---------------------------------------------------------
     Scrolling: the main window drives the sky.
     The mouse wheel anywhere on the page scrolls the main window.
     --------------------------------------------------------- */
  var ticking = false;
  doc.addEventListener("scroll", function () {
    var max = doc.scrollHeight - doc.clientHeight;
    progress = max > 0 ? clamp(doc.scrollTop / max, 0, 1) : 0;
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(function () { ticking = false; placeSky(); });
    }
  }, { passive: true });

  stage.addEventListener("wheel", function (e) {
    if (e.target.closest(".air-doc")) return;
    doc.scrollTop += e.deltaY;
    e.preventDefault();
  }, { passive: false });

  /* ---------------------------------------------------------
     Start up
     --------------------------------------------------------- */
  function layout() {
    bubBox = sizeCanvas(bubCanvas);
    placeSky();
  }

  layout();
  seedBubbles();
  requestAnimationFrame(tickBubbles);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && !reduce) { last = 0; requestAnimationFrame(tickBubbles); } });
  window.addEventListener("resize", function () { layout(); seedBubbles(); if (reduce) tickBubbles(0); });
  requestAnimationFrame(runIntro);
  openDefaults();
})();
