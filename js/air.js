(function () {
  "use strict";

  /* Sky project pages (Airfolio, F10, C4).
     Each page lists its photos in a <script id="air-config"> block. */

  var config = JSON.parse(document.getElementById("air-config").textContent);
  var ASSETS = (document.body.getAttribute("data-root") || "") + config.assets;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sky = document.querySelector(".sky");
  var doc = document.querySelector(".air-doc");
  var stage = document.querySelector(".air-stage");
  var progress = 0; // how far the main window has been scrolled, 0..1

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------------------------------------------------------
     Sky. The cloud photo is moved and scaled as one layer.
     "home" matches the home page exactly (cover, centered), so
     arriving and leaving both join up with it without a jump.
     --------------------------------------------------------- */
  var IMG_W = 1158, IMG_H = 1836;

  function homeState() {
    var W = window.innerWidth, H = window.innerHeight;
    var s = Math.max(W / IMG_W, H / IMG_H);
    return { s: s, x: (W - IMG_W * s) / 2, y: (H - IMG_H * s) / 2 };
  }

  function pageState() {
    var W = window.innerWidth, H = window.innerHeight;
    var s = Math.max(W / IMG_W, (H * 2.2) / IMG_H);  // tall enough to travel
    var range = IMG_H * s - H;
    var y = -0.2 * range + 0.12 * range * progress;   // higher up, drifts on scroll
    return { s: s, x: (W - IMG_W * s) / 2, y: y };
  }

  var mix = reduce ? 1 : 0;        // 0 = home position, 1 = this page's position

  function paint() {
    var a = homeState(), b = pageState(), t = ease(mix);
    var s = lerp(a.s, b.s, t), x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t);
    sky.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
  }

  function animateMix(to, ms, done) {
    if (reduce) { mix = to; paint(); if (done) done(); return; }
    var from = mix, start = null;
    function step(now) {
      if (start === null) start = now;
      var k = clamp((now - start) / ms, 0, 1);
      mix = from + (to - from) * k;
      paint();
      if (k < 1) requestAnimationFrame(step); else if (done) done();
    }
    requestAnimationFrame(step);
  }

  /* ---------------------------------------------------------
     Leaving: sweep the sky back to the home position, then go
     --------------------------------------------------------- */
  var leaving = false;

  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || leaving || e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === "_blank" || a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#" || /^(mailto:|tel:)/.test(href)) return;
    if (location.protocol !== "file:" && a.origin !== location.origin) return;
    e.preventDefault();
    leaving = true;
    document.body.classList.add("is-leaving");
    try { sessionStorage.setItem("fj-return", "1"); } catch (err) {}
    animateMix(0, 950, function () { location.href = a.href; });
  });

  // Coming back with the browser's back button: start fresh
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    leaving = false;
    document.body.classList.remove("is-leaving");
    mix = 0; paint();
    animateMix(1, 1500);
  });

  /* ---------------------------------------------------------
     Halftone bubbles drifting up through the sky
     --------------------------------------------------------- */
  function sizeCanvas(cv) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = stage.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.height = h + "px";
    cv.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h };
  }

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
        var rim = Math.pow(d, 5);
        var hx = x / R + 0.42, hy = y / R + 0.42;
        var spot = Math.max(0, 1 - Math.sqrt(hx * hx + hy * hy) / 0.32);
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

  function newBubble(atBottom) {
    var small = bubBox.w < 900;
    var R = (small ? 18 : 26) + Math.random() * (small ? 22 : 44);
    return {
      x: Math.random() * bubBox.w,
      y: atBottom ? bubBox.h + R * 2 : Math.random() * bubBox.h,
      R: R, vy: 8 + Math.random() * 10, ph: Math.random() * 6.28,
      ox: 0, oy: 0, vx: 0, vyo: 0, sp: makeSprite(R)
    };
  }

  function seedBubbles() {
    bubbles = [];
    var n = bubBox.w < 900 ? 4 : 7;
    for (var i = 0; i < n; i++) bubbles.push(newBubble(false));
  }

  // The cursor nudges bubbles out of its way; clicking one pops it
  var pointer = { x: -9999, y: -9999 };
  var pops = [];

  function bubblePos(b) {
    return { x: b.x + Math.sin(b.ph) * 14 + b.ox, y: b.y + b.oy };
  }

  window.addEventListener("pointermove", function (e) { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  document.addEventListener("pointerleave", function () { pointer.x = pointer.y = -9999; });

  function bubbleAt(x, y) {
    for (var i = bubbles.length - 1; i >= 0; i--) {
      var p = bubblePos(bubbles[i]);
      var dx = x - p.x, dy = y - p.y;
      if (dx * dx + dy * dy < bubbles[i].R * bubbles[i].R) return i;
    }
    return -1;
  }

  stage.addEventListener("pointerdown", function (e) {
    if (e.target !== stage) return;            // only open sky, not windows
    var i = bubbleAt(e.clientX, e.clientY);
    if (i < 0) return;
    var b = bubbles[i], p = bubblePos(b);
    pops.push({ x: p.x, y: p.y, R: b.R, t: 0 });
    bubbles[i] = newBubble(true);
    if (reduce) tickBubbles(0);
  });

  stage.addEventListener("pointermove", function (e) {
    stage.style.cursor = e.target === stage && bubbleAt(e.clientX, e.clientY) > -1 ? "pointer" : "";
  });

  function drawPop(p) {
    var k = p.t / 0.4;                          // 0..1 over 0.4s
    var r = p.R * (1 + k * 0.7);
    var n = 18;
    bubctx.fillStyle = "rgba(255,255,255," + (1 - k).toFixed(3) + ")";
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      bubctx.beginPath();
      bubctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, Math.max(0.5, 3 * (1 - k)), 0, Math.PI * 2);
      bubctx.fill();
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
        if (b.y < -b.R * 2) { var nb = newBubble(true); for (var k in nb) b[k] = nb[k]; }
        // push away from the cursor, then spring back
        var p = bubblePos(b);
        var dx = p.x - pointer.x, dy = p.y - pointer.y;
        var d = Math.sqrt(dx * dx + dy * dy) || 1, reach = b.R + 90;
        if (d < reach) {
          var f = (1 - d / reach) * 1400 * dt;
          b.vx += (dx / d) * f; b.vyo += (dy / d) * f;
        }
        b.vx += -b.ox * 6 * dt; b.vyo += -b.oy * 6 * dt;
        b.vx *= 0.9; b.vyo *= 0.9;
        b.ox += b.vx * dt * 10; b.oy += b.vyo * dt * 10;
      }
      var q = bubblePos(b);
      bubctx.drawImage(b.sp, q.x - b.sp.width / 2, q.y - b.sp.height / 2);
    });
    pops = pops.filter(function (p) { p.t += reduce ? 0.4 : dt; if (p.t < 0.4) drawPop(p); return p.t < 0.4; });
    if (!reduce && !document.hidden) requestAnimationFrame(tickBubbles);
  }

  /* ---------------------------------------------------------
     Photo windows — draggable, click to bring to front
     --------------------------------------------------------- */
  var PHOTOS = config.photos;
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
    var src = (window.AIR_DATA && window.AIR_DATA[p.file]) || ASSETS + p.file;
    var el = document.createElement("section");
    el.className = "win win--photo";
    el.hidden = true;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", p.file);
    el.style.setProperty("--w", "calc(" + p.w + " * var(--u))");
    el.innerHTML =
      '<div class="win__bar"><h2 class="win__title">' + p.file + "</h2>" +
      '<button type="button" class="win__close" aria-label="Close ' + p.file + '">' + CLOSE_SVG + "</button></div>" +
      '<div class="photo-body"><img src="' + src + '" alt="' + p.alt + '"></div>';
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
    place(el, typeof x === "function" ? x(el) : x, y);
    focusWin(el);
  }

  // Computers: a few photos gather to the left of the main window
  function openDefaults() {
    if (window.innerWidth < 900) return;
    var main = document.querySelector(".win--air").getBoundingClientRect();
    var H = stage.clientHeight, u = unit(), pad = 18;
    var leftRoom = main.left;
    var ids = config.open || [];
    var slots = leftRoom > 180 * u ? [
      [function () { return pad; },                                     0.04],
      [function (el) { return leftRoom - el.offsetWidth - pad * 0.5; }, 0.24],
      [function () { return pad * 1.5; },                               0.42]
    ] : [
      [function () { return pad; },     0.04],
      [function () { return pad * 3; }, 0.3]
    ];
    ids.slice(0, slots.length).forEach(function (id, i) {
      openWin(id, slots[i][0], H * slots[i][1], 0.25 + i * 0.08);
    });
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
     Scrolling the main window drifts the sky. The mouse wheel
     anywhere on the page scrolls the main window.
     --------------------------------------------------------- */
  var ticking = false;
  doc.addEventListener("scroll", function () {
    var max = doc.scrollHeight - doc.clientHeight;
    progress = max > 0 ? clamp(doc.scrollTop / max, 0, 1) : 0;
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(function () { ticking = false; paint(); });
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
    paint();
  }

  layout();
  seedBubbles();
  requestAnimationFrame(tickBubbles);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && !reduce) { last = 0; requestAnimationFrame(tickBubbles); }
  });
  window.addEventListener("resize", function () { layout(); seedBubbles(); if (reduce) tickBubbles(0); });
  animateMix(1, 1500);
  openDefaults();
})();
