/* jimmybomy.fr : page d'accueil (site vitrine) : menu, formulaire de contact, statistiques de visite */
(function () {
  var en = document.documentElement.lang === "en";
  var T = function (fr, e) { return en ? e : fr; };

  /* statistiques maison (sans cookie), seulement sur le vrai site */
  var on = /(^|\.)jimmybomy\.fr$/.test(location.hostname);
  function track(event) {
    if (!on) return;
    try {
      var body = JSON.stringify({ event: event || "pageview", path: (location.pathname + location.hash).slice(0, 180), ref: document.referrer || "", device: matchMedia("(max-width:760px)").matches ? "mobile" : "desktop" });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/hit.php", new Blob([body], { type: "application/json" }));
      else fetch("/api/hit.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  track("pageview");
  document.querySelectorAll("[data-track]").forEach(function (a) { a.addEventListener("click", function () { track(a.dataset.track); }); });

  /* en-tête : fond dès qu'on défile ; bouton flottant caché en haut et sur le contact */
  var top = document.getElementById("top"), fab = document.querySelector(".fab"), contact = document.getElementById("contact");
  function onScroll() {
    top.classList.toggle("solid", scrollY > 12 || nav.classList.contains("open"));
    if (fab) {
      var r = contact.getBoundingClientRect();
      fab.classList.toggle("hide", scrollY < 400 || r.top < innerHeight);
    }
  }

  /* menu téléphone */
  var nav = document.getElementById("nav"), burger = document.getElementById("burger");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? T("Fermer le menu", "Close the menu") : T("Ouvrir le menu", "Open the menu"));
    onScroll();
  }
  burger.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); burger.focus(); } });
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* avis Google de la fiche (api/avis.php, mis en cache 12 h côté serveur) */
  var gr = document.getElementById("greviews"), gn = document.getElementById("gsum-n"), gs = document.getElementById("gsum");
  if (gr && window.fetch) fetch("/api/avis.php").then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !d.ok || !d.count) return;
    var esc = function (x) { return String(x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    var stars = function (n) { var h = ""; for (var i = 1; i <= 5; i++) h += '<span class="' + (i <= Math.round(n) ? "on" : "") + '">★</span>'; return '<span class="gstars" aria-hidden="true">' + h + "</span>"; };
    var gurl = function (u) { return /^https:\/\/(www\.)?(google\.[a-z.]+|maps\.google\.[a-z.]+|maps\.app\.goo\.gl)\//.test(u || "") ? u : ""; };
    var note = d.rating.toFixed(1).replace(".", en ? "." : ",");
    var count = d.count + " " + (d.count > 1 ? T("avis", "reviews") : T("avis", "review"));
    var hg = document.getElementById("hero-g");
    if (hg) hg.textContent = T("Noté ", "Rated ") + note + T(" sur Google (", " on Google (") + count + ")";
    var month = function (s) { try { return new Date(s + "T12:00:00").toLocaleDateString(en ? "en-GB" : "fr-FR", { month: "long", year: "numeric" }); } catch (e) { return ""; } };
    var list = (d.reviews || []).slice().sort(function (a, b) { return (b.text ? 1 : 0) - (a.text ? 1 : 0); });
    if (gs && gurl(d.url)) gs.href = d.url;
    gn.innerHTML = '<span class="gnote" aria-hidden="true">' + note + "</span>" + stars(d.rating) +
      '<span class="gcount"><span class="sr">' + note + T(" sur 5, ", " out of 5, ") + "</span>" + count + "</span>";
    gr.innerHTML = list.map(function (r) {
      var face = /^https:\/\/lh\d\.googleusercontent\.com\//.test(r.photo || "")
        ? '<img class="gav" src="' + esc(r.photo) + '" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer">'
        : '<span class="gav" aria-hidden="true">' + esc(r.author.charAt(0).toUpperCase()) + "</span>";
      var name = "<b>" + esc(r.author) + "</b>";
      if (gurl(r.url)) name = '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + name + "</a>";
      return '<li class="grev"><div class="grev-top">' + face + '<span class="grev-who">' + name + "<small>" + esc(month(r.date)) + "</small></span>" +
        stars(r.rating) + '<span class="sr">' + r.rating + T(" sur 5", " out of 5") + "</span></div>" +
        (r.text ? '<p class="grev-txt">' + esc(r.text) + "</p>" : '<p class="grev-none">' + T("Note laissée sans commentaire.", "Rating left without a comment.") + "</p>") + "</li>";
    }).join("");
    gr.hidden = !list.length;
  }).catch(function () {});

  /* formulaire de contact : même adresse que la fenêtre Contact de BomyOS */
  var form = document.getElementById("cf");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var g = function (n) { return (form.elements[n].value || "").trim(); };
    var name = g("name"), email = g("email"), message = g("message"), hp = g("website");
    var when = form.elements.when ? g("when") : "", isTel = /^[+()0-9 .-]{8,20}$/.test(email);
    var status = form.querySelector(".status"), btn = form.querySelector("button[type=submit]");
    var err = function (m) { status.className = "status err"; status.textContent = m; };
    if (!isTel && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err(T("Indiquez une adresse e-mail ou un numéro de téléphone valide.", "Please enter a valid email address or phone number.")); form.elements.email.focus(); return; }
    if (message.length < 5) { err(T("Écrivez-moi quelques mots sur votre projet.", "Write me a few words about your project.")); form.elements.message.focus(); return; }
    var label = btn.innerHTML;
    btn.disabled = true; btn.textContent = T("Envoi…", "Sending…"); status.className = "status"; status.textContent = "";
    fetch("/api/devis.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name, contact: email, message: when ? message + "\n\n" + T("À rappeler : ", "Call back: ") + when : message, website: hp, source: "contact" }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw j || {};
        track("lead");
        var first = name ? " " + name.split(" ")[0] : "";
        form.innerHTML = '<div class="sent" role="status"><h3></h3><p></p></div>';
        form.querySelector("h3").textContent = T("Merci" + first + ", c'est envoyé.", "Thanks" + first + ", it's sent.");
        form.querySelector("p").textContent = (isTel ? T("Je vous rappelle très vite au ", "I'll call you back very soon on ") : T("Je vous réponds très vite sur ", "I'll reply very soon at ")) + email + ".";
      })
      .catch(function (j) {
        err(j && j.error === "rate" ? T("Trop d'envois d'un coup, réessayez dans une heure.", "Too many messages at once, please try again in an hour.") : T("L'envoi a échoué. Réessayez, ou appelez-moi directement.", "Sending failed. Please try again, or call me directly."));
        btn.disabled = false; btn.innerHTML = label;
      });
  });
})();

(function () {
  var doux = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  function cible(h) { try { return h.length > 1 && document.getElementById(decodeURIComponent(h.slice(1))); } catch (e) { return null; } }
  function propre() { if (history.replaceState) history.replaceState(history.state, "", location.pathname + location.search); }
  var el = cible(location.hash);
  if (el) {
    el.scrollIntoView({ behavior: "instant", block: "start" });
    propre();
    addEventListener("load", function () { if (scrollY < 2) el.scrollIntoView({ behavior: "instant", block: "start" }); });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href*='#']");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname !== location.pathname) return;
    var t = cible(u.hash);
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: doux ? "smooth" : "instant", block: "start" });
    propre();
  });
})();
