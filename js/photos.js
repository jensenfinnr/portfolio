/* Draggable Windows 98 photo windows, shared by the project pages
   and the contact page.

   PhotoWin.create({ layer, base, photos }) returns:
     open(id)                  open one, near the middle
     scatter(ids, avoid)       open several at random spots that don't
                               overlap each other or the `avoid` elements */
window.PhotoWin = (function () {
  "use strict";

  var CLOSE_SVG =
    '<svg viewBox="0 0 8 7" aria-hidden="true"><path fill="currentColor" d="' +
    "M0 0h2v1H0zM6 0h2v1H6zM1 1h2v1H1zM5 1h2v1H5zM2 2h4v1H2zM3 3h2v1H3z" +
    "M2 4h4v1H2zM1 5h2v1H1zM5 5h2v1H5zM0 6h2v1H0zM6 6h2v1H6z" +
    '"/></svg>';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function create(opts) {
    var layer = opts.layer, base = opts.base || "", photos = opts.photos || {};
    var wins = {}, zTop = 30;

    function focus(el) {
      Object.keys(wins).forEach(function (k) { wins[k].classList.remove("is-active"); });
      el.classList.add("is-active");
      el.style.zIndex = ++zTop;
    }

    function get(id) {
      if (wins[id]) return wins[id];
      var p = photos[id];
      var src = (window.AIR_DATA && window.AIR_DATA[p.file]) || base + p.file;
      var size = p.iw ? ' width="' + p.iw + '" height="' + p.ih + '"' : "";
      var el = document.createElement("section");
      el.className = "win win--photo";
      el.hidden = true;
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-label", p.title || p.file);
      el.style.setProperty("--w", "calc(" + p.w + " * var(--u))");
      el.innerHTML =
        '<div class="win__bar"><h2 class="win__title">' + (p.title || p.file) + "</h2>" +
        '<button type="button" class="win__close" aria-label="Close ' + (p.title || p.file) + '">' + CLOSE_SVG + "</button></div>" +
        '<div class="photo-body"><img src="' + src + '" alt="' + p.alt + '"' + size + "></div>";
      layer.appendChild(el);
      el.querySelector(".win__close").addEventListener("click", function () { el.hidden = true; });
      el.addEventListener("pointerdown", function () { focus(el); });
      drag(el, el.querySelector(".win__bar"));
      wins[id] = el;
      return el;
    }

    function place(el, x, y) {
      var maxX = Math.max(0, layer.clientWidth - el.offsetWidth);
      var maxY = Math.max(0, layer.clientHeight - el.offsetHeight);
      el.style.left = clamp(x, 0, maxX) + "px";
      el.style.top = clamp(y, 0, maxY) + "px";
    }

    function intro(el, delay) {
      if (delay == null) { el.classList.remove("is-intro"); return; }
      el.classList.add("is-intro");
      el.style.setProperty("--d", delay + "s");
    }

    function open(id) {
      var el = get(id);
      el.hidden = false;
      intro(el, null);
      place(el,
        (layer.clientWidth - el.offsetWidth) / 2 + (Math.random() * 60 - 30),
        (layer.clientHeight - el.offsetHeight) / 2 + (Math.random() * 60 - 30));
      focus(el);
    }

    function hit(a, b, m) {
      return a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y;
    }

    function scatter(ids, avoid, firstDelay) {
      var box = layer.getBoundingClientRect();
      var W = layer.clientWidth, H = layer.clientHeight, pad = 12;
      var taken = (avoid || []).map(function (el) {
        var r = el.getBoundingClientRect();
        return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height };
      });
      var n = 0, avoidCount = taken.length;
      ids.forEach(function (id) {
        var el = get(id);
        el.hidden = false;
        el.style.left = "-9999px"; el.style.top = "0px";
        var w = el.offsetWidth, h = el.offsetHeight, spot = null;
        for (var t = 0; t < 240 && !spot; t++) {
          var r = { x: pad + Math.random() * Math.max(0, W - w - pad * 2), y: pad + Math.random() * Math.max(0, H - h - pad * 2), w: w, h: h };
          // first try for open space; if it's tight (phones), let photos
          // overlap each other a little but still keep clear of the main box
          var others = (t < 160 || W >= 900) ? taken : taken.slice(0, avoidCount);
          if (!others.some(function (o) { return hit(r, o, 14); })) spot = r;
        }
        if (!spot) { el.hidden = true; return; }   // no room: leave it for its button
        taken.push(spot);
        place(el, spot.x, spot.y);
        intro(el, (firstDelay || 0.25) + n * 0.08);
        focus(el);
        n++;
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

    return { open: open, scatter: scatter, wins: wins };
  }

  return { create: create };
})();
