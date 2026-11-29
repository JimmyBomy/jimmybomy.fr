// Génère la page d'accueil du site (index.html) et sa version anglaise (en/index.html).
// Usage : node tools/build-vitrine.mjs   (à relancer après chaque modification de ce fichier).
// Les deux langues sont écrites côte à côte : t("texte français", "English text").
// Le portfolio interactif BomyOS, lui, vit dans bomyos/ (voir tools/build-en.mjs).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const V = 3; // version des fichiers vitrine.css / vitrine.js (contourne le cache)
const TEL = "+33788021676", PHONE = "07 88 02 16 76", EMAIL = "jimmybomy@icloud.com";

const ic = {
  call: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.2-5.5A8.5 8.5 0 1 1 21 11.5z"/></svg>',
  phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h3.2l1.6 4.3-2.1 1.4a11.5 11.5 0 0 0 7.1 7.1l1.4-2.1 4.3 1.6V19a1.6 1.6 0 0 1-1.7 1.6A16.6 16.6 0 0 1 3.4 5.2 1.6 1.6 0 0 1 5 3.5z"/></svg>',
  mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
  os: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/><path d="M7 14h4M7 16.5h7"/></svg>',
  out: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  arrow: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 7"/></svg>',
  pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/></svg>',
  menu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>',
};

function page(L) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const home = en ? "/en/" : "/";
  const os = en ? "/en/bomyos/" : "/bomyos/";
  const legal = en ? "/en/legal-notice/" : "/mentions-legales/";
  const privacy = en ? "/en/privacy/" : "/confidentialite/";
  const wa = "https://wa.me/33788021676?text=" + encodeURIComponent(t("Bonjour Jimmy, je voudrais un appel gratuit de 15 minutes pour mon site.", "Hi Jimmy, I'd like a free 15-minute call about my website."));
  const frame = (img, host, alt, cls = "") => `<figure class="frame${cls}"><div class="frame-bar"><span class="frame-url">${host}</span></div><img src="${img}" alt="${alt}" width="960" height="600"${cls ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></figure>`;

  const title = t("Jimmy Bomy · Création de sites internet à Sedan, Charleville et Troyes", "Jimmy Bomy · Websites for local businesses · Sedan / Troyes, France");
  const desc = t(
    "Jimmy Bomy, développeur web à Sedan. Je crée des sites internet clairs et rapides pour les commerces, artisans et indépendants des Ardennes et de l'Aube. Appel gratuit de 15 min, devis sur mesure.",
    "Jimmy Bomy, web developer in Sedan, France. I build clear, fast websites for shops, craftspeople and independent businesses. Free 15-minute call, tailored quote."
  );

  const clients = [
    {
      id: "tonybedja", name: "DJ Tony Bedja", host: "djtonybedja.fr", url: "https://djtonybedja.fr", img: "/assets/shots/tonybedja.jpg",
      place: t("DJ à Sedan", "DJ in Sedan"),
      alt: t("Page d'accueil du site de DJ Tony : son nom en grand à côté d'une photo de lui derrière ses platines", "Home page of DJ Tony's website: his name in large letters next to a photo of him at his decks"),
      text: t(
        "Tony anime mariages, anniversaires, bars et garden parties dans les Ardennes. Son site montre ses soirées, ses mariages et ses photos, et on le réserve en un clic.",
        "Tony plays weddings, birthdays, bars and garden parties in the Ardennes. His website shows his events, weddings and photos, and you can book him in one click."
      ),
      tags: [t("Site vitrine", "Showcase website"), t("Réservation", "Booking"), t("Référencement local", "Local SEO")],
    },
    {
      id: "fannyspirit", name: "Fanny Spirit", host: "fannyspirit.fr", url: "https://fannyspirit.fr", img: "/assets/shots/fannyspirit.jpg",
      place: t("Reiki à Charleville-Mézières", "Reiki in Charleville-Mézières"),
      alt: t("Page d'accueil du site Fanny Spirit : un fond étoilé violet et le titre des soins Reiki et LaHoChi", "Home page of the Fanny Spirit website: a starry purple background and the title of the Reiki and LaHoChi treatments"),
      text: t(
        "Fanny est praticienne Reiki et LaHoChi. Une ambiance douce, ses soins au cabinet et à distance, ses tarifs, le chèque cadeau et la prise de rendez-vous.",
        "Fanny is a Reiki and LaHoChi practitioner. A calm atmosphere, her treatments in person and remote, her prices, gift vouchers and booking."
      ),
      tags: [t("Site vitrine", "Showcase website"), t("Prise de rendez-vous", "Appointments"), t("Chèque cadeau", "Gift vouchers")],
    },
    {
      id: "amitie", name: "Amitié Artisan", host: "amitie-artisan.fr", url: "https://www.amitie-artisan.fr", img: "/assets/shots/amitie.jpg",
      place: t("Plateforme d'artisans locaux", "Platform for local makers"),
      alt: t("Page d'accueil d'Amitié Artisan : le titre « Rejoignez le réseau des artisans et des produits du terroir » à côté d'un paysage de campagne dessiné au trait", "Amitié Artisan home page: the title «Join the network of craftspeople and local produce» next to a line drawing of the countryside"),
      text: t(
        "J'ai repris ce projet en août 2026, alors qu'il était à l'arrêt. Site, API et applications iOS et Android remis en ligne et sécurisés, puis une nouvelle identité visuelle.",
        "I took over this project in August 2026, when it had come to a standstill. Website, API and iOS and Android apps brought back online and secured, then a new visual identity."
      ),
      tags: [t("Reprise de projet", "Project takeover"), t("Web et applis", "Web and apps"), t("3 langues", "3 languages")],
      metrics: [["76", t("fiches publiées", "published listings")], [t("2 183", "2,183"), t("produits", "products")], ["100", t("SEO mobile", "mobile SEO")]],
    },
  ];

  const services = [
    [t("Site vitrine", "Showcase website"), t("Qui vous êtes, ce que vous proposez, vos horaires, vos photos et comment venir. Réservation ou click & collect si vous en avez besoin.", "Who you are, what you offer, your opening hours, your photos and how to find you. Booking or click & collect if you need it.")],
    [t("Refonte", "Redesign"), t("Votre site a vieilli, il est lent ou illisible sur téléphone ? Je le remets au goût du jour, sans perdre ce qui marche.", "Your website looks dated, is slow or hard to read on a phone? I bring it up to date without losing what works.")],
    [t("Maintenance", "Maintenance"), t("Mises à jour, sauvegardes et petites modifications au mois. C'est une option, pas une obligation.", "Updates, backups and small changes, month by month. It is an option, not an obligation.")],
    [t("Mise en ligne et hébergement", "Launch and hosting"), t("Nom de domaine, hébergement, adresse e-mail : je m'occupe de la technique, vous n'avez rien à installer.", "Domain name, hosting, email address: I handle the technical side, you have nothing to set up.")],
  ];

  const steps = [
    [t("On s'appelle 15 minutes", "We talk for 15 minutes"), t("Vous me parlez de votre activité et de ce qu'il vous faut. Par téléphone, sur WhatsApp ou autour d'un café. C'est gratuit.", "You tell me about your business and what you need. By phone, on WhatsApp or over a coffee. It's free.")],
    [t("Maquette et devis", "Mock-up and quote"), t("Je vous montre à quoi ressemblerait votre site, avec un devis détaillé. Vous décidez ensuite, sans pression.", "I show you what your website would look like, with a detailed quote. Then you decide, no pressure.")],
    [t("On affine, je mets en ligne", "We fine-tune, I go live"), t("On ajuste ensemble jusqu'à ce que le site vous plaise, puis je le mets en ligne à votre nom.", "We adjust it together until you're happy with it, then I put it online in your name.")],
  ];

  const promises = [
    [t("Un devis gratuit et sur mesure.", "A free, tailored quote."), t("Pas de grille toute faite : le prix dépend de votre besoin réel, et vous le connaissez avant que je commence.", "No one-size-fits-all price list: the price depends on what you really need, and you know it before I start.")],
    [t("Une maquette avant de vous engager.", "A mock-up before you commit."), t("Vous voyez votre site avant de dire oui.", "You see your website before you say yes.")],
    [t("Paiement en deux fois.", "Pay in two instalments."), t("30 % à la signature du devis, 70 % à la mise en ligne, quand le site vous plaît.", "30% when you sign the quote, 70% when the site goes live and you're happy with it.")],
    [t("Le site est à vous.", "The website is yours."), t("Nom de domaine à votre nom, fichiers et accès remis. Vous n'êtes jamais prisonnier.", "Domain name in your name, files and access handed over. You're never locked in.")],
    [t("Maintenance au mois, si vous voulez.", "Monthly maintenance, if you want it."), t("Mises à jour, sauvegardes et petites retouches, sans engagement longue durée.", "Updates, backups and small edits, with no long-term commitment.")],
    [t("Un seul interlocuteur : moi.", "One point of contact: me."), t("Du premier appel à la mise en ligne, et après.", "From the first call to launch, and afterwards.")],
  ];

  const side = [
    { name: "Mandibules", url: "/projets/mandibules/", img: "/assets/shots/mandibules.jpg", kind: t("Jeu de stratégie 3D, jouable dans le navigateur", "3D strategy game, playable in the browser"), alt: t("Mandibules : des fourmilières numérotées reliées par des chemins sur un plateau en papier découpé", "Mandibules: numbered anthills linked by paths on a paper cut-out board"), cta: t("Jouer", "Play") },
    { name: "claude-jauge", url: "https://github.com/JimmyBomy/claude-jauge", img: "/assets/shots/claudejauge.jpg", kind: t("Widget Windows open source", "Open-source Windows widget"), alt: t("Le widget claude-jauge : deux jauges de limites et l'heure prévue du blocage", "The claude-jauge widget: two limit gauges and the predicted time of the block"), cta: "GitHub", ext: true },
    { name: "La Fournée de Sedan", url: "/projets/demo-boulangerie/", img: "/assets/shots/boulangerie.jpg?v=2", kind: t("Démo : le site d'une boulangerie", "Demo: a bakery's website"), alt: t("Démo La Fournée de Sedan : la vitrine d'une boulangerie avec sa carte et le click & collect", "La Fournée de Sedan demo: a bakery's shop front with its menu and click & collect"), cta: t("Voir la démo", "See the demo") },
  ];

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "ProfessionalService", "@id": "https://jimmybomy.fr/#service", name: t("Jimmy Bomy · Création de sites internet", "Jimmy Bomy · Websites"), url: "https://jimmybomy.fr" + home, image: "https://jimmybomy.fr/og.png?v=3", telephone: TEL, email: EMAIL,
        address: { "@type": "PostalAddress", streetAddress: "38 avenue Anatole France", postalCode: "10000", addressLocality: "Troyes", addressCountry: "FR" },
        areaServed: ["Sedan", "Charleville-Mézières", "Troyes", "Ardennes", "Aube"].map((n) => ({ "@type": "Place", name: n })),
        description: desc, founder: { "@id": "https://jimmybomy.fr/#jimmy" } },
      { "@type": "Person", "@id": "https://jimmybomy.fr/#jimmy", name: "Jimmy Bomy", jobTitle: t("Développeur web", "Web developer"), url: "https://jimmybomy.fr/",
        sameAs: ["https://github.com/JimmyBomy", "https://www.linkedin.com/in/jimmy-bomy-1037453a8/", "https://www.twitch.tv/jimmyxetv"] },
    ],
  };

  return `<!DOCTYPE html>
<!-- Généré par tools/build-vitrine.mjs, ne pas modifier à la main. -->
<html lang="${L}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${title}</title>
<meta name="description" content="${desc}" />
<meta name="robots" content="index,follow" />
<meta name="author" content="Jimmy Bomy" />
<meta name="theme-color" content="#070818" />
<link rel="canonical" href="https://jimmybomy.fr${home}" />
<link rel="alternate" hreflang="fr" href="https://jimmybomy.fr/" />
<link rel="alternate" hreflang="en" href="https://jimmybomy.fr/en/" />
<link rel="alternate" hreflang="x-default" href="https://jimmybomy.fr/" />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://jimmybomy.fr${home}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${desc}" />
<meta property="og:image" content="https://jimmybomy.fr/og.png?v=3" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="${t("fr_FR", "en_GB")}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${desc}" />
<meta name="twitter:image" content="https://jimmybomy.fr/og.png?v=3" />
<link rel="icon" href="/icon-192.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script>${readFileSync(new URL("tools/langue-auto.js", root), "utf8").trim()}</script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:opsz,wght@14..32,400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/vitrine.css?v=${V}" />
</head>
<body>
<a class="skip" href="#contenu">${t("Aller au contenu", "Skip to content")}</a>

<header class="top" id="top">
  <div class="top-in">
    <a class="brand" href="${home}" aria-label="${t("Jimmy Bomy, accueil", "Jimmy Bomy, home")}"><span class="brand-mark" aria-hidden="true">JB</span><span>Jimmy Bomy</span></a>
    <nav class="nav" id="nav" aria-label="${t("Navigation principale", "Main navigation")}">
      <a href="#services">${t("Services", "Services")}</a>
      <a href="#projets">${t("Réalisations", "Work")}</a>
      <a href="#methode">${t("Comment je travaille", "How I work")}</a>
      <a href="#apropos">${t("À propos", "About")}</a>
      <a href="#contact">${t("Contact", "Contact")}</a>
      <a class="nav-os" href="${os}">${ic.os}${t("Ouvrir BomyOS", "Open BomyOS")}</a>
    </nav>
    <div class="top-r">
      <a class="b b-glass b-sm hide-s" href="${os}">${ic.os}${t("Ouvrir BomyOS", "Open BomyOS")}</a>
      <a class="b b-sm hide-s" href="#contact">${t("Me contacter", "Contact me")}</a>
      <button class="burger" id="burger" aria-expanded="false" aria-controls="nav" aria-label="${t("Ouvrir le menu", "Open the menu")}">${ic.menu}</button>
    </div>
  </div>
</header>

<main id="contenu">
  <section class="hero">
    <div class="hero-bg" aria-hidden="true"></div>
    <div class="wrap hero-in">
      <div class="hero-txt">
        <p class="eyebrow"><span class="dot" aria-hidden="true"></span>${t("Création de sites internet · Sedan, Charleville, Troyes", "Websites for local businesses · Sedan, Charleville, Troyes")}</p>
        <h1>${t("Un site clair pour votre commerce, fait par quelqu'un que vous pouvez appeler.", "A clear website for your business, made by someone you can actually call.")}</h1>
        <p class="lede">${t(
          "Je m'appelle Jimmy Bomy, je suis développeur web à Sedan. Je crée des sites simples, rapides et beaux pour les commerces, artisans et indépendants, et je m'occupe de tout, de la maquette à la mise en ligne.",
          "I'm Jimmy Bomy, a web developer in Sedan, France. I build simple, fast, good-looking websites for shops, craftspeople and independent businesses, and I take care of everything, from the mock-up to going live."
        )}</p>
        <div class="ctas">
          <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${ic.call}${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
          <a class="b b-lg b-ghost" href="#projets">${t("Voir mes réalisations", "See my work")}${ic.arrow}</a>
        </div>
        <p class="proof">${t("Déjà en ligne : <b>DJ Tony</b> à Sedan, <b>Fanny Spirit</b> à Charleville-Mézières, <b>Amitié Artisan</b>.", "Already live: <b>DJ Tony</b> in Sedan, <b>Fanny Spirit</b> in Charleville-Mézières, <b>Amitié Artisan</b>.")}</p>
      </div>
      <div class="hero-art">
        ${frame("/assets/shots/fannyspirit.jpg", "fannyspirit.fr", t("Le site de Fanny Spirit, que j'ai créé", "The Fanny Spirit website, which I built"), " f-back")}
        ${frame("/assets/shots/tonybedja.jpg", "djtonybedja.fr", t("Le site de DJ Tony, que j'ai créé", "DJ Tony's website, which I built"), " f-front")}
      </div>
    </div>
  </section>

  <section class="sec" id="services" aria-labelledby="h-services">
    <div class="wrap">
      <div class="sec-head">
        <p class="kicker">${t("Ce que je fais", "What I do")}</p>
        <h2 id="h-services">${t("Votre établissement mérite mieux qu'une page Facebook.", "Your business deserves better than a Facebook page.")}</h2>
        <p class="sub">${t("Un site qui dit clairement qui vous êtes, qui se lit bien sur téléphone et qui sort quand on vous cherche sur Google, près de chez vous.", "A website that clearly says who you are, reads well on a phone and shows up when people nearby look for you on Google.")}</p>
      </div>
      <ol class="svc">
        ${services.map(([h, p], i) => `<li><span class="n">0${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join("\n        ")}
      </ol>
    </div>
  </section>

  <section class="sec" id="projets" aria-labelledby="h-projets">
    <div class="wrap">
      <div class="sec-head">
        <p class="kicker">${t("Réalisations", "Work")}</p>
        <h2 id="h-projets">${t("Déjà en ligne, près de chez vous.", "Already live, close to home.")}</h2>
      </div>
      <div class="cases">
        ${clients.map((c, i) => `<article class="case${i % 2 ? " flip" : ""}">
          <a class="case-img" href="${c.url}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${frame(c.img, c.host, c.alt)}</a>
          <div class="case-txt">
            <p class="place">${ic.pin}${c.place}</p>
            <h3>${c.name}</h3>
            <p>${c.text}</p>
            ${c.metrics ? `<dl class="metrics">${c.metrics.map(([n, l]) => `<div><dt>${n}</dt><dd>${l}</dd></div>`).join("")}</dl>` : ""}
            <ul class="tags">${c.tags.map((x) => `<li>${x}</li>`).join("")}</ul>
            <a class="more" href="${c.url}" target="_blank" rel="noopener">${t("Voir le site", "Visit the site")} ${c.host} ${ic.out}</a>
          </div>
        </article>`).join("\n        ")}
      </div>

      <figure class="quote">
        <blockquote><p>${t("« Les commerçants à qui je l'ai montrée ont adoré. C'est du bon travail, Amitié Artisan reprend vie. »", "“The shopkeepers I showed it to loved it. It's good work, Amitié Artisan is coming back to life.”")}</p></blockquote>
        <figcaption><b>Christophe</b>, ${t("président d'Amitié Artisan", "chairman of Amitié Artisan")}</figcaption>
      </figure>

      <div class="greviews" id="greviews" hidden></div>

      <div class="review-ask">
        <p><b>${t("Vous êtes client ?", "Already a client?")}</b> ${t("Laissez un avis sur Google : ça prend une minute et ça m'aide énormément.", "Leave a Google review: it takes a minute and helps me a lot.")}</p>
        <a class="b b-ghost" href="https://g.page/r/CUpJX0wrdRRTECE/review" target="_blank" rel="noopener">${t("Laisser un avis", "Leave a review")} ${ic.out}</a>
      </div>

      <div class="side">
        <h3 class="side-h">${t("Et à côté, ce que je crée pour moi", "And on the side, what I build for myself")}</h3>
        <div class="side-grid">
          ${side.map((s) => `<a class="side-card" href="${s.url}"${s.ext ? ' target="_blank" rel="noopener"' : ""}>
            <img src="${s.img}" alt="${s.alt}" width="960" height="600" loading="lazy" decoding="async">
            <span class="side-name">${s.name}</span><span class="side-kind">${s.kind}</span><span class="side-cta">${s.cta} ${s.ext ? ic.out : ic.arrow}</span>
          </a>`).join("\n          ")}
        </div>
      </div>
    </div>
  </section>

  <section class="sec sec-alt" id="methode" aria-labelledby="h-methode">
    <div class="wrap">
      <div class="sec-head">
        <p class="kicker">${t("Comment je travaille", "How I work")}</p>
        <h2 id="h-methode">${t("Trois étapes, et vous savez toujours où vous en êtes.", "Three steps, and you always know where things stand.")}</h2>
      </div>
      <ol class="steps">
        ${steps.map(([h, p], i) => `<li><span class="n">${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join("\n        ")}
      </ol>
      <div class="promise">
        <h3>${t("Mes engagements, par écrit", "My commitments, in writing")}</h3>
        <ul>
          ${promises.map(([b, p]) => `<li>${ic.check}<p><b>${b}</b> ${p}</p></li>`).join("\n          ")}
        </ul>
        <p class="promise-note">${t("Je n'affiche pas de prix : chaque projet est différent, et je préfère vous faire un devis juste après notre appel.", "I don't list prices: every project is different, and I'd rather give you a fair quote after our call.")}</p>
      </div>
    </div>
  </section>

  <section class="sec" id="apropos" aria-labelledby="h-apropos">
    <div class="wrap about">
      <img class="about-photo" src="/assets/jimmy.jpg?v=2" alt="${t("Portrait de Jimmy Bomy, en extérieur devant des arbres", "Portrait of Jimmy Bomy, outdoors in front of trees")}" width="560" height="747" loading="lazy" decoding="async">
      <div class="about-txt">
        <p class="kicker">${t("À propos", "About")}</p>
        <h2 id="h-apropos">${t("Salut, moi c'est Jimmy.", "Hi, I'm Jimmy.")}</h2>
        <p>${t(
          "J'ai créé ma micro-entreprise en novembre 2026, à côté de ma deuxième année de BUT MMI (Métiers du Multimédia et de l'Internet) à l'IUT de Troyes. Je vis à Sedan, et je code depuis bien avant la fac.",
          "I started my business in November 2026, alongside my second year of a BUT MMI degree (multimedia and the web) at the IUT of Troyes. I live in Sedan, and I was coding long before university."
        )}</p>
        <p>${t(
          "Ce qui me plaît, c'est voir un commerçant montrer fièrement son site à ses clients. Je fais tout moi-même, du design au code et à l'hébergement sur mon propre serveur, donc vous parlez toujours à la personne qui fait le travail.",
          "What I love is seeing a shop owner proudly show their website to customers. I do everything myself, from design to code to hosting on my own server, so you always talk to the person doing the work."
        )}</p>
        <ul class="facts">
          <li>${ic.pin}${t("Sedan et Troyes, déplacements dans les Ardennes et l'Aube, à distance partout en France", "Sedan and Troyes, I travel around the Ardennes and the Aube, and work remotely anywhere in France")}</li>
          <li>${ic.check}${t("Entrepreneur individuel, SIRET 133 309 369 00014", "Registered sole trader, SIRET 133 309 369 00014")}</li>
        </ul>
      </div>
    </div>
    <div class="wrap">
      <a class="os-band" href="${os}">
        <span class="os-shot"><img src="/assets/shots/bomyos-bureau.jpg" alt="${t("BomyOS : un bureau d'ordinateur dans le navigateur, avec ses icônes, son dock et la fenêtre Projets ouverte sur le fond Méandres", "BomyOS: a computer desktop in the browser, with its icons, dock and the Projects window open on the Méandres wallpaper")}" width="960" height="600" loading="lazy" decoding="async"></span>
        <span class="os-txt">
          <span class="kicker">${t("Mon portfolio, version créative", "My portfolio, the creative version")}</span>
          <span class="os-h">${t("BomyOS : mon site, comme un ordinateur.", "BomyOS: my website, as a computer.")}</span>
          <span class="os-p">${t("Fenêtres, dock, terminal et tous mes projets d'école, jeux et outils. C'est là que je m'amuse. Pour les curieux, les profs et les recruteurs.", "Windows, a dock, a terminal and all my school projects, games and tools. That's where I have fun. For the curious, teachers and recruiters.")}</span>
          <span class="b b-glass">${ic.os}${t("Ouvrir BomyOS", "Open BomyOS")}</span>
        </span>
      </a>
    </div>
  </section>

  <section class="sec contact" id="contact" aria-labelledby="h-contact">
    <div class="wrap contact-in">
      <div class="contact-txt">
        <p class="kicker">${t("Contact", "Contact")}</p>
        <h2 id="h-contact">${t("Parlons de votre site.", "Let's talk about your website.")}</h2>
        <p class="sub">${t("Le plus simple : un appel de 15 minutes, gratuit et sans engagement. Vous m'expliquez votre activité, je vous dis ce que je ferais.", "The easiest way: a 15-minute call, free and with no strings attached. You tell me about your business, I tell you what I'd do.")}</p>
        <div class="direct">
          <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${ic.call}${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
          <a class="line" href="tel:${TEL}">${ic.phone}<span>${PHONE}</span></a>
          <!--email_off--><a class="line" href="mailto:${EMAIL}">${ic.mail}<span>${EMAIL}</span></a><!--/email_off-->
        </div>
      </div>
      <form class="form" id="cf" novalidate>
        <h3>${t("Ou écrivez-moi", "Or send me a message")}</h3>
        <label for="cf-name">${t("Nom", "Name")}</label>
        <input id="cf-name" name="name" autocomplete="name" maxlength="120" placeholder="${t("Votre nom", "Your name")}">
        <label for="cf-email">${t("E-mail", "Email")} *</label>
        <input id="cf-email" name="email" type="email" autocomplete="email" maxlength="160" required placeholder="${t("vous@exemple.fr", "you@example.com")}">
        <label for="cf-msg">${t("Votre projet", "Your project")} *</label>
        <textarea id="cf-msg" name="message" rows="5" maxlength="2000" required placeholder="${t("Votre activité, ce dont vous avez besoin, pour quand…", "Your business, what you need, by when…")}"></textarea>
        <input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="fine">${t("En envoyant ce formulaire, vous acceptez que j'utilise ces informations uniquement pour vous répondre.", "By sending this form, you agree that I use this information only to reply to you.")} <a href="${privacy}">${t("Politique de confidentialité", "Privacy policy")}</a></p>
        <button class="b" type="submit">${t("Envoyer le message", "Send the message")}${ic.arrow}</button>
        <p class="status" role="status"></p>
      </form>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="wrap foot-in">
    <div>
      <p class="foot-name">Jimmy Bomy</p>
      <p>${t("Création de sites internet à Sedan, Charleville-Mézières et Troyes.", "Websites for local businesses in Sedan, Charleville-Mézières and Troyes, France.")}</p>
      <p>${t("Jimmy Bomy, Entrepreneur individuel (EI) · SIRET 133 309 369 00014", "Jimmy Bomy, sole trader (EI) · SIRET 133 309 369 00014")}</p>
    </div>
    <nav aria-label="${t("Liens du pied de page", "Footer links")}">
      <a href="${os}">BomyOS</a>
      <a href="${legal}">${t("Mentions légales", "Legal notice")}</a>
      <a href="${privacy}">${t("Confidentialité", "Privacy")}</a>
      <a href="https://www.linkedin.com/in/jimmy-bomy-1037453a8/" rel="noopener">LinkedIn</a>
      <a href="https://github.com/JimmyBomy" rel="noopener">GitHub</a>
    </nav>
  </div>
  <p class="wrap copy">© 2026 Jimmy Bomy</p>
</footer>

<a class="fab" href="${wa}" target="_blank" rel="noopener" data-track="call" aria-label="${t("Appel gratuit de 15 min sur WhatsApp", "Free 15-minute call on WhatsApp")}">${ic.call}<span>${t("Appel gratuit", "Free call")}</span></a>

<script src="/assets/js/vitrine.js?v=${V}"></script>
</body>
</html>
`;
}

export function buildVitrine(lang) { return page(lang); }

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  writeFileSync(new URL("index.html", root), page("fr"));
  mkdirSync(new URL("en/", root), { recursive: true });
  writeFileSync(new URL("en/index.html", root), page("en"));
  console.log("index.html et en/index.html générés.");
}
