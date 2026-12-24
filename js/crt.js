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

  // Segmented bars light up one segment at a time
  Array.prototype.forEach.call(document.querySelectorAll(".segbar i"), function (seg, i) {
    seg.style.setProperty("--i", i);
  });

  // On computers, clicking a photo clears its green tint (hover also does)
  Array.prototype.forEach.call(document.querySelectorAll(".shot"), function (fig) {
    fig.addEventListener("click", function () { fig.classList.toggle("is-clear"); });
  });
})();
