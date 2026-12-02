/* Menu accessibilité de jimmybomy.fr : bouton rond en bas à gauche, panneau de réglages mémorisés sur l'appareil.
   Chargé dans le <head> de chaque page pour appliquer les réglages avant le premier affichage. */
(function () {
  "use strict";
  var KEY = "jb-acces", root = document.documentElement;
  var SIZES = [0.9, 1, 1.15, 1.3, 1.5];
  var OPTS = ["contrast", "font", "spacing", "links", "still", "cursor"];
  if (root.classList.contains("noel")) OPTS.push("nosnow");
  var en = /^en/i.test(root.lang || "");
  var T = en ? {
    btn: "Accessibility", title: "Accessibility", close: "Close", size: "Text size",
    smaller: "Smaller text", bigger: "Larger text", sizes: ["Small", "Normal", "Large", "Very large", "Largest"],
    contrast: "High contrast", font: "Easy-to-read font", spacing: "More space between lines and letters",
    links: "Underline links", still: "Stop animations", cursor: "Large cursor", nosnow: "Stop the snow",
    reset: "Reset all", saved: "Saved on this device."
  } : {
    btn: "Accessibilité", title: "Accessibilité", close: "Fermer", size: "Taille du texte",
    smaller: "Réduire le texte", bigger: "Agrandir le texte", sizes: ["Petite", "Normale", "Grande", "Très grande", "Maximale"],
    contrast: "Contraste élevé", font: "Police très lisible", spacing: "Espacer les lignes et les lettres",
    links: "Souligner les liens", still: "Arrêter les animations", cursor: "Grand curseur", nosnow: "Arrêter la neige",
    reset: "Tout réinitialiser", saved: "Mémorisé sur cet appareil."
  };

  var state = load();
  apply();

  function load() {
    var s = { size: 1 };
    try { var v = JSON.parse(localStorage.getItem(KEY) || "{}"); if (v && typeof v === "object") s = v; } catch (e) {}
    if (!(s.size >= 0 && s.size < SIZES.length)) s.size = 1;
    s.size = Math.round(s.size);
    return s;
  }
  function save() {
    try {
      var used = state.size !== 1 || Object.keys(state).some(function (k) { return k !== "size" && state[k]; });
      if (used) localStorage.setItem(KEY, JSON.stringify(state)); else localStorage.removeItem(KEY);
    } catch (e) {}
  }
  function apply() {
    OPTS.forEach(function (k) { root.classList.toggle("ax-" + k, !!state[k]); });
    root.classList.toggle("ax-zoom", state.size !== 1);
    root.style.setProperty("--ax-z", SIZES[state.size]);
    if (state.font && !document.getElementById("ax-font")) {
      var l = document.createElement("link");
      l.id = "ax-font"; l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap";
      document.head.appendChild(l);
    }
    if (state.still) document.querySelectorAll("video").forEach(function (v) { try { v.pause(); } catch (e) {} });
    try { document.dispatchEvent(new CustomEvent("acces:change", { detail: state })); } catch (e) {}
  }

  var ARROW = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Cpath d='M6 3l25 23H19l7 12-5 2-7-12-8 8z' fill='%23000' stroke='%23fff' stroke-width='2.5' stroke-linejoin='round'/%3E%3C/svg%3E\") 6 3";
  var POINT = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Cpath d='M6 3l25 23H19l7 12-5 2-7-12-8 8z' fill='%23c6ff4e' stroke='%23000' stroke-width='2.5' stroke-linejoin='round'/%3E%3C/svg%3E\") 6 3";

  var CSS = [
    /* réglages appliqués au site */
    "html.ax-zoom #contenu,html.ax-zoom .foot,html.ax-zoom main.win,html.ax-zoom .win-body,html.ax-zoom #msheetBody{zoom:var(--ax-z)}",
    "html.ax-contrast{--muted:#e6e7ef;--dim:#d4d6e0;--line:rgba(255,255,255,.38);--line2:rgba(255,255,255,.6);--glass:rgba(8,9,16,.97);--glass-brd:rgba(255,255,255,.5);--bar:rgba(8,9,12,.97)}",
    "html.ax-contrast body{text-shadow:none}",
    "html.ax-contrast .mlegal,html.ax-contrast .legalbar,html.ax-contrast .legalbar a,html.ax-contrast .mlegal a{color:#fff!important}",
    "html.ax-contrast .win,html.ax-contrast .msheet{background:#08090e!important}",
    "html.ax-font body,html.ax-font body *:not(svg):not(svg *):not(code):not(pre):not(kbd){font-family:'Atkinson Hyperlegible',Verdana,Tahoma,sans-serif!important}",
    "html.ax-spacing body *:not(svg):not(svg *){letter-spacing:.06em!important;word-spacing:.12em!important}",
    "html.ax-spacing body :is(p,li,dd,dt,blockquote,td,th,label,figcaption){line-height:1.9!important}",
    "html.ax-spacing body :is(h1,h2,h3,h4){line-height:1.3!important}",
    "html.ax-spacing body p{margin-bottom:.6em}",
    "html.ax-links a{text-decoration:underline!important;text-decoration-thickness:1.5px!important;text-underline-offset:3px!important}",
    "html.ax-still{scroll-behavior:auto!important}",
    "html.ax-still *,html.ax-still *::before,html.ax-still *::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important;scroll-behavior:auto!important}",
    "html.ax-cursor,html.ax-cursor *{cursor:" + ARROW + ",auto!important}",
    "html.ax-cursor :is(a,button,[role=button],[role=switch],[role=tab],label,select,summary,[data-app],[tabindex]):not([disabled]),html.ax-cursor :is(a,button,[role=button],[role=switch],[role=tab],label,select,summary,[data-app]) *{cursor:" + POINT + ",pointer!important}",
    "html.ax-cursor :is(input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea){cursor:text!important}",

    /* bouton rond */
    ".ax-btn{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9800;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;border:1px solid rgba(255,255,255,.2);cursor:pointer;color:#f4f4f6;",
    "background:linear-gradient(160deg,rgba(255,255,255,.2),rgba(255,255,255,.05) 55%),rgba(20,22,40,.62);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);",
    "box-shadow:0 12px 30px -10px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.28),inset 0 -1px 0 rgba(0,0,0,.25);transition:background .2s,border-color .2s}",
    ".ax-btn:hover{border-color:rgba(255,255,255,.38);background:linear-gradient(160deg,rgba(255,255,255,.26),rgba(255,255,255,.08) 55%),rgba(24,26,48,.7)}",
    ".ax-btn[aria-expanded=true]{border-color:var(--acc,var(--lime,#c6ff4e))}",
    ".ax-btn:focus-visible,.ax-panel :focus-visible{outline:2px solid var(--acc,var(--lime,#c6ff4e));outline-offset:3px}",
    ".ax-btn svg{width:26px;height:26px;display:block}",
    /* BomyOS : au-dessus de la ligne des mentions sur ordinateur, dans les liens du bas sur téléphone */
    "body:has(#desktop) .ax-btn{bottom:44px}",
    "body.touring .ax-btn{opacity:0;pointer-events:none}",
    "@media(max-width:720px),(max-height:500px) and (max-width:960px) and (pointer:coarse){body:has(#mobile) .ax-btn{display:none}}",

    /* panneau */
    ".ax-panel{position:fixed;left:16px;bottom:calc(80px + env(safe-area-inset-bottom,0px));z-index:9810;width:min(360px,calc(100vw - 32px));max-height:calc(100dvh - 110px);overflow:auto;overscroll-behavior:contain;",
    "border-radius:20px;border:1px solid rgba(255,255,255,.16);color:#f4f4f6;font:15px/1.4 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:0;text-align:left;",
    "background:linear-gradient(170deg,rgba(255,255,255,.1),rgba(255,255,255,.02) 40%),rgba(16,18,34,.78);-webkit-backdrop-filter:blur(36px) saturate(1.7);backdrop-filter:blur(36px) saturate(1.7);",
    "box-shadow:0 30px 70px -24px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,255,255,.18);transform-origin:16px 100%;transition:opacity .18s,transform .18s}",
    ".ax-panel[hidden]{display:block;visibility:hidden;opacity:0;transform:translateY(8px) scale(.98);pointer-events:none}",
    "body:has(#desktop) .ax-panel{bottom:108px}",
    "body:has(#mobile) .ax-panel.ax-mob{left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%)}",
    "body:has(#mobile) .ax-panel.ax-mob[hidden]{transform:translate(-50%,8px)}",
    ".ax-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 16px 12px 20px;border-bottom:1px solid rgba(255,255,255,.1)}",
    ".ax-head h2{margin:0;font-size:18px;font-weight:700;letter-spacing:-.01em;line-height:1.2;color:#fff;font-family:inherit}",
    ".ax-x{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);color:#fff;cursor:pointer;padding:0;flex:0 0 auto}",
    ".ax-x:hover{background:rgba(255,255,255,.14)}",
    ".ax-x svg{width:14px;height:14px}",
    ".ax-body{padding:6px 20px 18px}",
    ".ax-size{padding:12px 0 14px;border-bottom:1px solid rgba(255,255,255,.08)}",
    ".ax-lbl{display:block;font-weight:600;margin-bottom:10px;color:#fff}",
    ".ax-steps{display:flex;align-items:center;gap:10px}",
    ".ax-steps output{flex:1;text-align:center;color:#c9cbd6;font-size:14px}",
    ".ax-a{width:48px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;font-weight:700;cursor:pointer;display:grid;place-items:center;padding:0;font-family:inherit;line-height:1}",
    ".ax-a:hover:not(:disabled){background:rgba(255,255,255,.15)}",
    ".ax-a:disabled{opacity:.35;cursor:default}",
    ".ax-a.s{font-size:13px}.ax-a.l{font-size:21px}",
    ".ax-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 0;border-bottom:1px solid rgba(255,255,255,.08);cursor:pointer;color:#e9eaf0}",
    ".ax-sw{position:relative;width:46px;height:28px;flex:0 0 auto;border-radius:100px;border:0;padding:0;background:rgba(255,255,255,.16);cursor:pointer;transition:background .2s}",
    ".ax-sw::after{content:'';position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.35);transition:transform .2s}",
    ".ax-sw[aria-checked=true]{background:var(--acc,var(--lime,#c6ff4e))}",
    ".ax-sw[aria-checked=true]::after{transform:translateX(18px);background:#0b0d10}",
    ".ax-reset{display:block;width:100%;margin-top:16px;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#fff;font:inherit;font-weight:600;cursor:pointer}",
    ".ax-reset:hover{background:rgba(255,255,255,.11)}",
    ".ax-note{margin:10px 0 0;font-size:12.5px;color:#a9abb8;text-align:center}",
    "html.ax-contrast .ax-panel{background:#06070c;border-color:rgba(255,255,255,.6)}",
    "html.ax-contrast .ax-btn{background:#06070c;border-color:#fff}",
    "html.ax-contrast .ax-row,html.ax-contrast .ax-steps output,html.ax-contrast .ax-note{color:#fff}",
    "@media print{.ax-btn,.ax-panel{display:none!important}}"
  ].join("\n");

  var st = document.createElement("style");
  st.id = "ax-style"; st.textContent = CSS;
  (document.head || root).appendChild(st);

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="4.6" r="1.9" fill="currentColor" stroke="none"/><path d="M4.5 8.6c2.6.8 5 1.2 7.5 1.2s4.9-.4 7.5-1.2"/><path d="M12 9.8v4.6"/><path d="M12 14.4l-3.2 6.1"/><path d="M12 14.4l3.2 6.1"/></svg>';
  var CROSS = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M3 3l8 8M11 3l-8 8"/></svg>';

  function build() {
    if (document.querySelector(".ax-btn")) return;
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "ax-btn";
    btn.setAttribute("aria-label", T.btn); btn.title = T.btn;
    btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "ax-panel");
    btn.innerHTML = ICON;

    var p = document.createElement("div");
    p.className = "ax-panel"; p.id = "ax-panel"; p.hidden = true;
    p.setAttribute("role", "dialog"); p.setAttribute("aria-modal", "true"); p.setAttribute("aria-labelledby", "ax-title");
    var rows = OPTS.map(function (k) {
      return '<div class="ax-row" data-k="' + k + '"><span id="ax-l-' + k + '">' + T[k] + '</span>' +
        '<button type="button" class="ax-sw" role="switch" aria-checked="false" aria-labelledby="ax-l-' + k + '" data-k="' + k + '"></button></div>';
    }).join("");
    p.innerHTML =
      '<div class="ax-head"><h2 id="ax-title">' + T.title + '</h2><button type="button" class="ax-x" aria-label="' + T.close + '">' + CROSS + '</button></div>' +
      '<div class="ax-body">' +
        '<div class="ax-size" role="group" aria-labelledby="ax-l-size"><span class="ax-lbl" id="ax-l-size">' + T.size + '</span>' +
          '<div class="ax-steps"><button type="button" class="ax-a s" data-step="-1" aria-label="' + T.smaller + '">A</button>' +
          '<output aria-live="polite"></output>' +
          '<button type="button" class="ax-a l" data-step="1" aria-label="' + T.bigger + '">A</button></div></div>' +
        rows +
        '<button type="button" class="ax-reset">' + T.reset + '</button>' +
        '<p class="ax-note">' + T.saved + '</p>' +
      '</div>';
    document.body.appendChild(btn);
    document.body.appendChild(p);

    var opener = btn;
    function sync() {
      p.querySelector("output").textContent = T.sizes[state.size];
      p.querySelector('[data-step="-1"]').disabled = state.size === 0;
      p.querySelector('[data-step="1"]').disabled = state.size === SIZES.length - 1;
      OPTS.forEach(function (k) { p.querySelector('.ax-sw[data-k="' + k + '"]').setAttribute("aria-checked", String(!!state[k])); });
    }
    function focusables() {
      return Array.prototype.filter.call(p.querySelectorAll("button"), function (b) { return !b.disabled; });
    }
    function open(from) {
      opener = from || btn;
      p.classList.toggle("ax-mob", opener !== btn);
      sync(); p.hidden = false; btn.setAttribute("aria-expanded", "true");
      p.querySelector(".ax-x").focus();
    }
    function close(back) {
      if (p.hidden) return;
      p.hidden = true; btn.setAttribute("aria-expanded", "false");
      if (back !== false && opener && opener.isConnected) opener.focus();
    }
    function change() { save(); apply(); sync(); }

    btn.addEventListener("click", function () { if (p.hidden) open(btn); else close(); });
    document.addEventListener("click", function (e) {
      var o = e.target.closest && e.target.closest("[data-acces-open]");
      if (o) { e.preventDefault(); if (p.hidden) open(o); else close(); }
    });
    ["click", "pointerdown", "mousedown", "contextmenu", "dblclick"].forEach(function (ev) {
      p.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    p.addEventListener("click", function (e) {
      var t = e.target;
      if (t.closest(".ax-x")) { close(); return; }
      var s = t.closest("[data-step]");
      if (s) {
        state.size = Math.max(0, Math.min(SIZES.length - 1, state.size + Number(s.dataset.step)));
        change();
        if (s.disabled) s.parentNode.querySelector("[data-step='" + (-Number(s.dataset.step)) + "']").focus();
        return;
      }
      var row = t.closest(".ax-row");
      if (row) { var k = row.dataset.k; state[k] = !state[k]; change(); if (!t.closest(".ax-sw")) row.querySelector(".ax-sw").focus(); return; }
      if (t.closest(".ax-reset")) { state = { size: 1 }; change(); p.querySelector(".ax-x").focus(); }
    });
    p.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === "Tab") {
        var f = focusables(), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      e.stopPropagation();
    });
    document.addEventListener("pointerdown", function (e) {
      if (!p.hidden && !p.contains(e.target) && !btn.contains(e.target) && !(e.target.closest && e.target.closest("[data-acces-open]"))) close(false);
    }, true);
    document.addEventListener("focusin", function (e) {
      if (!p.hidden && !p.contains(e.target) && e.target !== btn) p.querySelector(".ax-x").focus();
    });
    addEventListener("storage", function (e) { if (e.key === KEY) { state = load(); apply(); sync(); } });
    sync();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
