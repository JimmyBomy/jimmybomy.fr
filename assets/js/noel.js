/* Thème de Noël de jimmybomy.fr : du 1er décembre au 6 janvier, fond Méandres hivernal et neige légère.
   Chargé dans le <head> avant acces.js, qui propose alors « Arrêter la neige ».
   Pas de neige si le visiteur réduit les animations (système ou menu Accessibilité). */
(function () {
  "use strict";
  var root = document.documentElement;
  var force = /[?&]noel=([01])\b/.exec(location.search);
  var now = new Date(), m = now.getMonth(), d = now.getDate();
  var season = force ? force[1] === "1" : (m === 11 || (m === 0 && d <= 6));
  if (!season) return;
  root.classList.add("noel");

  var CSS = [
    "html.noel .hero-bg{background-image:url('/assets/wall/meandres-hiver.jpg')}",
    "html.noel body.wp-meandres{--wall:url('/assets/wall/meandres-hiver.jpg') center/cover no-repeat,#0a1430}",
    "html.noel .tw-meandres{background-image:url('/assets/wall/meandres-hiver.jpg')}",
    ".neige{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block}",
    ".hero>.neige{z-index:-1;-webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,.45),#000 60%),linear-gradient(180deg,transparent,#000 90px,#000 70%,transparent);mask-image:linear-gradient(90deg,rgba(0,0,0,.45),#000 60%),linear-gradient(180deg,transparent,#000 90px,#000 70%,transparent);-webkit-mask-composite:source-in;mask-composite:intersect}",
    "#desktop>.neige{z-index:0}",
    "@media print{.neige{display:none!important}}"
  ].join("\n");
  var st = document.createElement("style");
  st.id = "noel-style"; st.textContent = CSS;
  (document.head || root).appendChild(st);

  var motion = matchMedia("(prefers-reduced-motion:reduce)");
  function prefs() {
    try { return JSON.parse(localStorage.getItem("jb-acces") || "{}") || {}; } catch (e) { return {}; }
  }
  var acces = prefs();

  function snow(host, opts) {
    var cv = document.createElement("canvas");
    cv.className = "neige"; cv.setAttribute("aria-hidden", "true");
    if (opts.after && opts.after.parentNode === host) host.insertBefore(cv, opts.after.nextSibling);
    else host.insertBefore(cv, host.firstChild);
    var ctx = cv.getContext("2d");
    if (!ctx) { cv.remove(); return; }

    /* flocon : petit disque flou dessiné une fois, puis copié */
    var sprite = document.createElement("canvas"), S = 32;
    sprite.width = sprite.height = S;
    var g = sprite.getContext("2d"), rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    rg.addColorStop(0, "rgba(255,255,255,1)");
    rg.addColorStop(.35, "rgba(240,246,255,.85)");
    rg.addColorStop(1, "rgba(220,235,255,0)");
    g.fillStyle = rg; g.fillRect(0, 0, S, S);

    var W = 0, H = 0, dpr = 1, flakes = [], raf = 0, last = 0, visible = true, running = false;
    function flake(top) {
      var z = Math.random();
      return {
        x: Math.random() * W,
        y: top ? -10 - Math.random() * 40 : Math.random() * H,
        r: 1.2 + z * z * 3.2,
        v: 14 + z * 34,
        a: .22 + z * .5,
        p: Math.random() * 6.28,
        s: .4 + Math.random() * .9,
        w: 6 + Math.random() * 14
      };
    }
    function size() {
      var r = host.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(opts.max, Math.round(W * H / opts.area));
      while (flakes.length < n) flakes.push(flake(false));
      flakes.length = n;
    }
    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.p += f.s * dt; f.y += f.v * dt;
        var x = f.x + Math.sin(f.p) * f.w;
        if (f.y - f.r > H) { flakes[i] = flake(true); continue; }
        ctx.globalAlpha = f.a;
        ctx.drawImage(sprite, x - f.r * 2, f.y - f.r * 2, f.r * 4, f.r * 4);
      }
      ctx.globalAlpha = 1;
    }
    function frame(t) {
      raf = 0;
      if (!running) return;
      var dt = Math.min((t - last) / 1000, .1);
      if (dt >= .028) { last = t; draw(dt); }
      raf = requestAnimationFrame(frame);
    }
    function wanted() {
      return !motion.matches && !acces.still && !acces.nosnow && visible && !document.hidden;
    }
    function update() {
      var go = wanted();
      cv.style.display = (motion.matches || acces.still || acces.nosnow) ? "none" : "";
      if (go && !running) {
        if (!W) size();
        running = true; last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!go && running) {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      }
    }
    size();
    var t0 = 0;
    addEventListener("resize", function () { clearTimeout(t0); t0 = setTimeout(size, 150); });
    document.addEventListener("visibilitychange", update);
    document.addEventListener("acces:change", function (e) { acces = (e.detail && typeof e.detail === "object") ? e.detail : prefs(); update(); });
    if (motion.addEventListener) motion.addEventListener("change", update);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; update(); }).observe(host);
    }
    update();
  }

  function start() {
    var hero = document.querySelector(".hero");
    if (hero) snow(hero, { after: hero.querySelector(".hero-bg"), area: 9000, max: 120 });
    var desk = document.getElementById("desktop");
    if (desk) snow(desk, { after: document.getElementById("wallfx"), area: 11000, max: 130 });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
