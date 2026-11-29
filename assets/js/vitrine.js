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

  /* formulaire de contact : même adresse que la fenêtre Contact de BomyOS */
  var form = document.getElementById("cf");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var g = function (n) { return (form.elements[n].value || "").trim(); };
    var name = g("name"), email = g("email"), message = g("message"), hp = g("website");
    var status = form.querySelector(".status"), btn = form.querySelector("button[type=submit]");
    var err = function (m) { status.className = "status err"; status.textContent = m; };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err(T("Indiquez une adresse e-mail valide.", "Please enter a valid email address.")); form.elements.email.focus(); return; }
    if (message.length < 5) { err(T("Écrivez-moi quelques mots sur votre projet.", "Write me a few words about your project.")); form.elements.message.focus(); return; }
    var label = btn.innerHTML;
    btn.disabled = true; btn.textContent = T("Envoi…", "Sending…"); status.className = "status"; status.textContent = "";
    fetch("/api/devis.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name, contact: email, message: message, website: hp, source: "contact" }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw j || {};
        track("lead");
        var first = name ? " " + name.split(" ")[0] : "";
        form.innerHTML = '<div class="sent" role="status"><h3></h3><p></p></div>';
        form.querySelector("h3").textContent = T("Merci" + first + ", c'est envoyé.", "Thanks" + first + ", it's sent.");
        form.querySelector("p").textContent = T("Je vous réponds très vite sur ", "I'll reply very soon at ") + email + ".";
      })
      .catch(function (j) {
        err(j && j.error === "rate" ? T("Trop d'envois d'un coup, réessayez dans une heure.", "Too many messages at once, please try again in an hour.") : T("L'envoi a échoué. Réessayez, ou appelez-moi directement.", "Sending failed. Please try again, or call me directly."));
        btn.disabled = false; btn.innerHTML = label;
      });
  });
})();
