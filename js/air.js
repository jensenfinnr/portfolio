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
    // dots first, on their own canvas
    var s = Math.ceil(R * 2 + 4);
    var dots = document.createElement("canvas");
    dots.width = dots.height = s;
    var g = dots.getContext("2d");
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
    // then a soft white glow behind them, like the "Portfolio" headline
    var glow = Math.round(R * 0.45);
    var S = s + glow * 2;
    var cv = document.createElement("canvas");
    cv.width = cv.height = S;
    var c = cv.getContext("2d");
    var halo = c.createRadialGradient(S / 2, S / 2, R * 0.6, S / 2, S / 2, R + glow);
    halo.addColorStop(0, "rgba(255,255,255,0)");
    halo.addColorStop(0.55, "rgba(255,255,255,0.32)");
    halo.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = halo;
    c.fillRect(0, 0, S, S);
    c.shadowColor = "rgba(255,255,255,0.75)";
    c.shadowBlur = Math.max(4, R * 0.18);
    c.drawImage(dots, glow, glow);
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
          var f = (1 - d / reach) * 520 * dt;
          b.vx += (dx / d) * f; b.vyo += (dy / d) * f;
        }
        b.vx += -b.ox * 6 * dt; b.vyo += -b.oy * 6 * dt;
        b.vx *= 0.93; b.vyo *= 0.93;
        b.ox += b.vx * dt * 6; b.oy += b.vyo * dt * 6;
      }
      var q = bubblePos(b);
      bubctx.drawImage(b.sp, q.x - b.sp.width / 2, q.y - b.sp.height / 2);
    });
    pops = pops.filter(function (p) { p.t += reduce ? 0.4 : dt; if (p.t < 0.4) drawPop(p); return p.t < 0.4; });
    if (!reduce && !document.hidden) requestAnimationFrame(tickBubbles);
  }

  /* ---------------------------------------------------------
     Photo windows (js/photos.js). On computers, up to five open at
     random spots left and right of the main window, never overlapping,
     so every visit lays the desk out a little differently.
     --------------------------------------------------------- */
  var photoWin = window.PhotoWin.create({ layer: stage, base: ASSETS, photos: config.photos });

  function openDefaults() {
    if (window.innerWidth < 900) return;
    var ids = (config.open || []).slice();
    Object.keys(config.photos).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    photoWin.scatter(ids.slice(0, 5), [document.querySelector(".win--air")]);
  }

  document.querySelectorAll("[data-open]").forEach(function (btn) {
    btn.addEventListener("click", function () { photoWin.open(btn.getAttribute("data-open")); });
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
