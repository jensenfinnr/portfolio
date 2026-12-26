(function () {
  "use strict";

  // HUD clock with seconds
  var clock = document.querySelector("[data-hud-clock]");
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function tick() {
    var d = new Date();
    if (clock) clock.textContent = pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
  }
  tick();
  setInterval(tick, 1000);

  // Coordinates cycle between the two home bases
  var coords = document.querySelector("[data-hud-coords]");
  var places = ["41.12°N 80.09°W // ERIE", "40.44°N 79.99°W // PITTSBURGH"];
  var p = 0;
  if (coords) setInterval(function () { p = (p + 1) % places.length; coords.textContent = places[p]; }, 4000);

  // Computers: click a thumbnail to open it full size
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var viewer = document.createElement("div");
  viewer.className = "viewer";
  viewer.hidden = true;
  viewer.setAttribute("role", "dialog");
  viewer.setAttribute("aria-label", "Photo");
  viewer.innerHTML = "<figure><img alt=''><figcaption></figcaption></figure>";
  document.body.appendChild(viewer);
  var vImg = viewer.querySelector("img"), vCap = viewer.querySelector("figcaption");

  function closeViewer() { viewer.hidden = true; }
  viewer.addEventListener("click", closeViewer);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeViewer(); });

  Array.prototype.forEach.call(document.querySelectorAll(".gallery .shot"), function (fig) {
    fig.addEventListener("click", function () {
      if (!fine.matches || window.innerWidth < 900) return;
      var img = fig.querySelector("img");
      vImg.src = img.currentSrc || img.src;
      vImg.alt = img.alt;
      vCap.textContent = fig.querySelector("figcaption").textContent;
      viewer.hidden = false;
    });
  });
})();
