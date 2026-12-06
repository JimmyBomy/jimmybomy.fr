// Génère la page d'accueil du site (index.html) et sa version anglaise (en/index.html).
// Génère aussi l'étude de cas Amitié Artisan (realisations/amitie-artisan/) et la page
// « Création de site internet à Sedan » (creation-site-internet-sedan/) et la page Narukla (narukla/),
// avec leurs versions anglaises.
// Usage : node tools/build-vitrine.mjs   (à relancer après chaque modification de ce fichier).
// Les deux langues sont écrites côte à côte : t("texte français", "English text").
// Le portfolio interactif BomyOS, lui, vit dans bomyos/ (voir tools/build-en.mjs).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { loadProjets } from "./projets.mjs";

const root = new URL("../", import.meta.url);
const V = 19; // version des fichiers vitrine.css / vitrine.js (contourne le cache)
const JOB = (t) => t("Développeur web indépendant", "Freelance web developer");
const MAP = "https://www.google.com/maps/place/?q=place_id:ChIJr6xJRuKkKKMRSklfTCt1FFM";
// Adresse de la page locale « Création de site internet à Sedan » (voir sedanPage).
export const SEDAN = { fr: "/creation-site-internet-sedan/", en: "/en/creation-site-internet-sedan/" };
// Adresse de la page Narukla, l'agence dont Jimmy est associé (voir naruklaPage).
export const NARUKLA = { fr: "/narukla/", en: "/en/narukla/" };
const TEL = "+33788021676", PHONE = "07 88 02 16 76", EMAIL = "jimmybomy@icloud.com";

const ic = {
  phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h3.2l1.6 4.3-2.1 1.4a11.5 11.5 0 0 0 7.1 7.1l1.4-2.1 4.3 1.6V19a1.6 1.6 0 0 1-1.7 1.6A16.6 16.6 0 0 1 3.4 5.2 1.6 1.6 0 0 1 5 3.5z"/></svg>',
  mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
  menu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>',
};

// En-tête, pied de page et bouton d'appel, communs à l'accueil et aux études de cas.
// p = préfixe des ancres ("" sur l'accueil, "/" ou "/en/" ailleurs).
function chrome(L, p) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const home = en ? "/en/" : "/";
  const os = en ? "/en/bomyos/" : "/bomyos/";
  const legal = en ? "/en/legal-notice/" : "/mentions-legales/";
  const privacy = en ? "/en/privacy/" : "/confidentialite/";
  const wa = waLink(L);
  return {
    head: `<header class="top" id="top">
  <div class="top-in">
    <a class="brand" href="${home}" aria-label="${t("Jimmy Bomy, accueil", "Jimmy Bomy, home")}"><span class="brand-mark" aria-hidden="true">JB</span><span>Jimmy Bomy</span></a>
    <nav class="nav" id="nav" aria-label="${t("Navigation principale", "Main navigation")}">
      <a href="${p}#services">${t("Services", "Services")}</a>
      <a href="${p}#projets">${t("Réalisations", "Work")}</a>
      <a href="${p}#methode">${t("Comment je travaille", "How I work")}</a>
      <a href="${p}#apropos">${t("À propos", "About")}</a>
      <a href="${p}#contact">${t("Contact", "Contact")}</a>
      <a class="nav-os" href="${os}">${t("Ouvrir BomyOS", "Open BomyOS")}</a>
    </nav>
    <div class="top-r">
      <a class="b b-glass b-sm hide-s" href="${os}">${t("Ouvrir BomyOS", "Open BomyOS")}</a>
      <a class="b b-sm hide-s" href="${p}#contact">${t("Me contacter", "Contact me")}</a>
      <button class="burger" id="burger" aria-expanded="false" aria-controls="nav" aria-label="${t("Ouvrir le menu", "Open the menu")}">${ic.menu}</button>
    </div>
  </div>
</header>`,
    foot: `<footer class="foot">
  <div class="wrap foot-in">
    <div>
      <p class="foot-name">Jimmy Bomy</p>
      <p>${t(`<a href="${SEDAN.fr}">Création de sites internet à Sedan</a>, Charleville-Mézières et Troyes.`, `<a href="${SEDAN.en}">Websites for local businesses in Sedan</a>, Charleville-Mézières and Troyes, France.`)}</p>
      <p>${t(`Partout en France : <a href="${METIERS.dj.fr}">sites pour DJ et animateurs</a>, <a href="${METIERS.artisan.fr}">sites pour artisans et commerçants</a>.`, `Anywhere in France: <a href="${METIERS.dj.en}">websites for DJs and entertainers</a>, <a href="${METIERS.artisan.en}">websites for craftspeople and shops</a>.`)}</p>
      <p>${t("Jimmy Bomy, Entrepreneur individuel (EI), SIRET 133 309 369 00014", "Jimmy Bomy, sole trader (EI), SIRET 133 309 369 00014")}</p>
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

<a class="fab" href="${wa}" target="_blank" rel="noopener" data-track="call" aria-label="${t("Appel gratuit de 15 min sur WhatsApp", "Free 15-minute call on WhatsApp")}"><span>${t("Appel gratuit", "Free call")}</span></a>`,
  };
}

function waLink(L) {
  return "https://wa.me/33788021676?text=" + encodeURIComponent(L === "en" ? "Hi Jimmy, I'd like a free 15-minute call about my website." : "Bonjour Jimmy, je voudrais un appel gratuit de 15 minutes pour mon site.");
}

function page(L) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const home = en ? "/en/" : "/";
  const os = en ? "/en/bomyos/" : "/bomyos/";
  const legal = en ? "/en/legal-notice/" : "/mentions-legales/";
  const privacy = en ? "/en/privacy/" : "/confidentialite/";
  const wa = waLink(L);
  const waSite = "https://wa.me/33788021676?text=" + encodeURIComponent(en ? "Hi Jimmy, here is my website (or a photo of my shop front): " : "Bonjour Jimmy, voici l'adresse de mon site (ou une photo de ma vitrine) : ");
  const { head, foot } = chrome(L, "");
  const frame = (img, host, alt, cls = "") => `<figure class="frame${cls}"><div class="frame-bar"><span class="frame-url">${host}</span></div><img src="${img}" alt="${alt}" width="960" height="600"${cls ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></figure>`;

  const title = t("Jimmy Bomy, développeur web à Sedan : création de sites internet", "Jimmy Bomy, websites for local businesses in Sedan and Troyes, France");
  const desc = t(
    "Jimmy Bomy, développeur web indépendant à Sedan et Troyes. Je crée des sites internet clairs et rapides pour les commerces, artisans et indépendants des Ardennes et de l'Aube. Appel gratuit de 15 min, devis sur mesure.",
    "Jimmy Bomy, freelance web developer in Sedan and Troyes, France. I build clear, fast websites for shops, craftspeople and independent businesses. Free 15-minute call, tailored quote."
  );

  const clients = [
    {
      id: "tonybedja", name: "DJ Tony Bedja", host: "djtonybedja.fr", url: "https://djtonybedja.fr", img: "/assets/shots/tonybedja.jpg", study: t("/realisations/dj-tony/", "/en/realisations/dj-tony/"), studyLabel: t("Lire l'étude de cas", "Read the case study"),
      place: t("DJ à Sedan", "DJ in Sedan"),
      alt: t("Page d'accueil du site de DJ Tony : son nom en grand à côté d'une photo de lui derrière ses platines", "Home page of DJ Tony's website: his name in large letters next to a photo of him at his decks"),
      text: t(
        "Tony anime mariages, anniversaires, bars et garden parties dans les Ardennes. Son site montre ses soirées, ses mariages et ses photos, et on le réserve en un clic.",
        "Tony plays weddings, birthdays, bars and garden parties in the Ardennes. His website shows his events, weddings and photos, and you can book him in one click."
      ),
      proof: t("Quand on cherche « DJ Tony Bedja » sur Google, son site sort en premier.", "Search «DJ Tony Bedja» on Google and his website comes up first."),
      checked: true,
      tags: [t("Site vitrine", "Showcase website"), t("Réservation", "Booking"), t("Référencement local", "Local SEO")],
    },
    {
      id: "fannyspirit", name: "Fanny Spirit", host: "fannyspirit.fr", url: "https://fannyspirit.fr", img: "/assets/shots/fannyspirit.jpg", study: t("/realisations/fanny-spirit/", "/en/realisations/fanny-spirit/"), studyLabel: t("Lire l'étude de cas", "Read the case study"),
      place: t("Reiki à Charleville-Mézières", "Reiki in Charleville-Mézières"),
      alt: t("Page d'accueil du site Fanny Spirit : un fond étoilé violet et le titre des soins Reiki et LaHoChi", "Home page of the Fanny Spirit website: a starry purple background and the title of the Reiki and LaHoChi treatments"),
      text: t(
        "Fanny est praticienne Reiki et LaHoChi. Une ambiance douce, ses soins au cabinet et à distance, ses tarifs, le chèque cadeau et la prise de rendez-vous.",
        "Fanny is a Reiki and LaHoChi practitioner. A calm atmosphere, her treatments in person and remote, her prices, gift vouchers and booking."
      ),
      proof: t("Sur Google, son site sort en premier quand on cherche « Fanny Spirit Reiki », et devant tous les autres praticiens pour « LaHoChi Charleville-Mézières ».", "On Google, her website comes up first for «Fanny Spirit Reiki», and ahead of every other practitioner for «LaHoChi Charleville-Mézières»."),
      checked: true,
      tags: [t("Site vitrine", "Showcase website"), t("Prise de rendez-vous", "Appointments"), t("Chèque cadeau", "Gift vouchers")],
    },
    {
      id: "le55", name: "Le 55 Brasserie", host: "le55sedan.fr", url: "https://le55sedan.fr", img: "/assets/shots/le55.jpg", study: t("/realisations/le-55-brasserie/", "/en/realisations/le-55-brasserie/"), studyLabel: t("Lire l'étude de cas", "Read the case study"),
      place: t("Brasserie à Sedan", "Brasserie in Sedan"),
      alt: t("Page d'accueil du site du 55 : le titre « Brasserie face à la gare de Sedan » en lettres crème sur fond sombre, avec le bouton doré « Appeler pour réserver »", "Home page of the Le 55 website: the title «Brasserie opposite Sedan station» in cream letters on a dark background, with the gold «Call to book» button"),
      text: t(
        "Le 55 est une brasserie, bar et restaurant en face de la gare de Sedan. Un site noir et doré, sa carte modifiable par le restaurant, ses horaires, le menu du réveillon et un bouton pour appeler et réserver sur chaque page.",
        "Le 55 is a brasserie, bar and restaurant opposite Sedan station. A black and gold website, a menu the restaurant can edit itself, opening hours, the New Year's Eve menu and a button to call and book on every page."
      ),
      proof: t("Un site rapide, simple et fait pour être appelé : le restaurant modifie sa carte seul, et le numéro de réservation change selon l'ouverture.", "A fast, simple website made to be called: the restaurant edits its menu itself, and the booking number changes with the opening hours."),
      tags: [t("Site vitrine", "Showcase website"), t("Carte modifiable", "Editable menu"), t("Réservation par téléphone", "Booking by phone")],
    },
    {
      id: "amitie", name: "Amitié Artisan", host: "amitie-artisan.fr", url: "https://www.amitie-artisan.fr", img: "/assets/shots/amitie.jpg", study: t("/realisations/amitie-artisan/", "/en/realisations/amitie-artisan/"),
      place: t("Plateforme d'artisans locaux", "Platform for local makers"),
      alt: t("Page d'accueil d'Amitié Artisan : le titre « Rejoignez le réseau des artisans et des produits du terroir » à côté d'un paysage de campagne dessiné au trait", "Amitié Artisan home page: the title «Join the network of craftspeople and local produce» next to a line drawing of the countryside"),
      text: t(
        "J'ai repris ce projet en août 2026, alors qu'il était à l'arrêt. J'ai remis en ligne et sécurisé le site, l'API et les applications iOS et Android, puis refait l'identité visuelle.",
        "I took over this project in August 2026, when it had come to a standstill. I brought the website, the API and the iOS and Android apps back online and secured them, then redid the visual identity."
      ),
      proof: t("Aujourd'hui, 76 artisans y ont leur fiche et 2 183 produits sont en vente, sur le site et dans les applis.", "Today 76 makers have a listing there and 2,183 products are for sale, on the website and in the apps."),
      tags: [t("Reprise de projet", "Project takeover"), t("Web et applis", "Web and apps"), t("3 langues", "3 languages")],
    },
  ];

  const services = [
    [t("Site vitrine", "Showcase website"), t("Qui vous êtes, ce que vous proposez, vos horaires, vos photos et comment venir. Réservation ou click & collect si vous en avez besoin.", "Who you are, what you offer, your opening hours, your photos and how to find you. Booking or click & collect if you need it.")],
    [t("Refonte", "Redesign"), t("Votre site a vieilli, il est lent ou illisible sur téléphone ? Je le remets au goût du jour, sans perdre ce qui marche.", "Your website looks dated, is slow or hard to read on a phone? I bring it up to date without losing what works.")],
    [t("Maintenance", "Maintenance"), t("Mises à jour, sauvegardes et petites modifications au mois. C'est une option, pas une obligation.", "Updates, backups and small changes, month by month. It is an option, not an obligation.")],
    [t("Mise en ligne et hébergement", "Launch and hosting"), t("Nom de domaine, hébergement, adresse e-mail : je m'occupe de la technique, vous n'avez rien à installer.", "Domain name, hosting, email address: I handle the technical side, you have nothing to set up.")],
  ];

  const steps = [
    [t("On s'appelle 15 minutes", "We talk for 15 minutes"), t("Vous me parlez de votre activité et de ce qu'il vous faut, par téléphone, sur WhatsApp ou autour d'un café. Ça ne coûte rien, et je vous réponds sous 24 h.", "You tell me about your business and what you need, by phone, on WhatsApp or over a coffee. It costs nothing, and I reply within 24 hours.")],
    [t("Maquette et devis", "Mock-up and quote"), t("Le devis détaillé arrive sous 48 h après l'appel, et la maquette en une semaine : vous voyez votre site avant de décider si on continue.", "The detailed quote arrives within 48 hours of the call, and the mock-up within a week: you see your website before deciding whether we go ahead.")],
    [t("On affine, je mets en ligne", "We fine-tune, I go live"), t("Deux tours de retouches sont compris, puis je mets le site en ligne à votre nom, en 2 à 3 semaines une fois vos textes et photos reçus.", "Two rounds of changes are included, then I put the site online in your name, 2 to 3 weeks after receiving your texts and photos.")],
  ];

  const promises = [
    [t("Un devis gratuit et sur mesure.", "A free, tailored quote."), t("Pas de grille toute faite : le prix dépend de votre besoin réel, et vous le connaissez avant que je commence.", "No one-size-fits-all price list: the price depends on what you really need, and you know it before I start.")],
    [t("Une maquette avant de vous engager.", "A mock-up before you commit."), t("Vous voyez votre site avant de dire oui.", "You see your website before you say yes.")],
    [t("Paiement en deux fois.", "Pay in two instalments."), t("30 % à la signature du devis, 70 % à la mise en ligne, quand le site vous plaît.", "30% when you sign the quote, 70% when the site goes live and you're happy with it.")],
    [t("Le site est à vous.", "The website is yours."), t("Nom de domaine à votre nom, fichiers et accès remis. Vous n'êtes jamais prisonnier.", "Domain name in your name, files and access handed over. You're never locked in.")],
    [t("Maintenance au mois, si vous voulez.", "Monthly maintenance, if you want it."), t("Mises à jour, sauvegardes et petites retouches, sans engagement longue durée.", "Updates, backups and small edits, with no long-term commitment.")],
    [t("30 jours de corrections offerts.", "30 days of free fixes."), t("Après la mise en ligne, je corrige sans supplément ce qui ne va pas.", "After launch, I fix anything that isn't right at no extra cost.")],
    [t("Je me déplace gratuitement.", "I come to you for free."), t("À Sedan, Charleville-Mézières et alentours, je passe vous voir sans frais.", "In Sedan, Charleville-Mézières and nearby, I visit you at no charge.")],
    [t("Un seul interlocuteur : moi.", "One point of contact: me."), t("Du premier appel à la mise en ligne, et après.", "From the first call to launch, and afterwards.")],
  ];

  const side = [
    { id: "mandibules", name: "Mandibules", url: "/projets/mandibules/", img: "/assets/shots/mandibules.jpg", kind: t("Jeu de stratégie 3D, jouable dans le navigateur", "3D strategy game, playable in the browser"), alt: t("Mandibules : des fourmilières numérotées reliées par des chemins sur un plateau en papier découpé", "Mandibules: numbered anthills linked by paths on a paper cut-out board"), cta: t("Jouer", "Play") },
    { id: "samiria", name: "Samiria", url: "/projets/samiria/", img: "/assets/shots/samiria-bourse.jpg", kind: t("Jeu capitaliste en ligne : fais tomber l'argent, investis, et lance des OPA hostiles pour rafler la fortune des autres joueurs. Fait avec l'aide de l'IA.", "Online capitalist game: make the money rain, invest, and launch hostile takeovers to grab other players' fortunes. Made with the help of AI."), alt: t("Samiria : le compteur de cash en haut, la machine à billets dorée au centre et les onglets Améliorer, OPA, Classement et Journal", "Samiria: the cash counter at the top, the golden money machine in the middle and the game tabs (upgrades, takeovers, leaderboard, log)"), cta: t("Jouer", "Play") },
    { id: "oupartmonplein", name: "Où part mon plein ?", url: ficheUrl("oupartmonplein", en ? "en" : "fr"), img: "/assets/shots/oupartmonplein.jpg", kind: t("Le prix du plein décomposé, et les stations les moins chères", "The price of a full tank broken down, and the cheapest stations"), alt: t("Où part mon plein : un plein décomposé en taxes, carburant, transport et station", "Où part mon plein: a full tank broken down into taxes, fuel, transport and the station's share"), cta: t("Voir le site", "Visit the site") },
    { id: "caboche", name: "Caboche", url: ficheUrl("caboche", en ? "en" : "fr"), img: "/assets/shots/caboche.webp", kind: t("Quiz de culture générale en direct, entre potes", "Live general knowledge quiz, with friends"), alt: t("Une partie de Caboche : une question du thème Marques et logos et le classement de quatre joueurs", "A Caboche game: a question from the Brands and logos theme and the scoreboard of four players"), cta: t("Jouer", "Play") },
    { id: "boulangerie", name: "La Fournée de Sedan", url: ficheUrl("boulangerie", en ? "en" : "fr"), img: "/assets/shots/boulangerie.jpg?v=2", kind: t("Démo : le site d'une boulangerie", "Demo: a bakery's website"), alt: t("Démo La Fournée de Sedan : la vitrine d'une boulangerie avec sa carte et le click & collect", "La Fournée de Sedan demo: a bakery's shop front with its menu and click & collect"), cta: t("Voir la démo", "See the demo") },
  ];

  // Les projets affichés existent bien dans BomyOS (même source, voir tools/projets.mjs).
  // Les autres projets (jeux, école) restent dans BomyOS : l'accueil ne parle qu'aux clients.
  const { PROJECTS, LABS } = loadProjets();
  const all = { ...PROJECTS, ...LABS };
  for (const x of [...clients, ...side]) if (!all[x.id] && x.fiche !== false) throw new Error(`projet ${x.id} absent de bomyos.js`);

  // Questions fréquentes : affichées dans la section #questions et reprises telles quelles
  // dans le balisage FAQPage (Google n'accepte que des questions visibles sur la page).
  const faq = [
    [t("Combien coûte un site ?", "How much does a website cost?"),
     t("Je n'affiche pas de prix, parce que chaque site est différent : une page pour un artisan et un site avec réservation ne demandent pas le même travail. Après notre appel gratuit de 15 minutes, je vous envoie un devis sur mesure, et vous connaissez le montant exact avant que je commence.",
       "I don't list prices, because every website is different: a single page for a craftsperson and a site with bookings don't take the same work. After our free 15-minute call, I send you a tailored quote, and you know the exact amount before I start.")],
    [t("En combien de temps mon site est-il en ligne ?", "How long until my website is live?"),
     t("Pour un site vitrine, comptez 2 à 3 semaines à partir du moment où j'ai vos textes et vos photos. Le devis arrive sous 48 h après notre appel, la maquette en une semaine, et la date de mise en ligne est écrite dans le devis. Si vous avez une échéance, une ouverture ou une saison, dites-le moi dès l'appel.",
       "For a showcase website, allow 2 to 3 weeks from the moment I have your texts and photos. The quote arrives within 48 hours of our call, the mock-up within a week, and the launch date is written in the quote. If you have a deadline, an opening or a busy season, tell me on our first call.")],
    [t("Comment se passe le paiement ?", "How does payment work?"),
     t("En deux fois : 30 % à la signature du devis, puis 70 % à la mise en ligne, quand le site vous plaît. Je suis entrepreneur individuel, TVA non applicable, donc le montant du devis est celui que vous payez.",
       "In two instalments: 30% when you sign the quote, then 70% when the site goes live and you're happy with it. I'm a registered sole trader not subject to VAT, so the amount on the quote is what you pay.")],
    [t("Vous travaillez seulement à Sedan ?", "Do you only work in Sedan?"),
     t("Non. J'habite à Sedan et mon entreprise est à Troyes, donc je me déplace dans les Ardennes et dans l'Aube, gratuitement à Sedan, Charleville-Mézières et alentours. Pour le reste de la France, tout se fait très bien par téléphone, WhatsApp ou visio.",
       "No. I live in Sedan and my business is registered in Troyes, so I travel around the Ardennes and the Aube, for free in Sedan, Charleville-Mézières and nearby. For the rest of France, everything works fine by phone, WhatsApp or video call.")],
    [t("Est-ce que mon site sortira sur Google ?", "Will my website show up on Google?"),
     t("Chaque page dit clairement ce que vous faites et dans quelle ville, pour que Google la montre aux gens qui cherchent près de chez vous. Je relie aussi le site à votre fiche Google, celle qui s'affiche sur Maps avec vos horaires et vos avis. Personne ne peut promettre honnêtement la première place, mais un site bien fait vous donne une bonne longueur d'avance.",
       "Every page says clearly what you do and in which town, so that Google shows it to people searching nearby. I also link the site to your Google Business Profile, the one that shows on Maps with your opening hours and reviews. Nobody can honestly promise the top spot, but a well-built site gives you a real head start.")],
    [t("Et une fois le site en ligne ?", "And once the website is live?"),
     t("Le site et le nom de domaine sont à votre nom, et je vous remets les fichiers et les accès. Si vous voulez, je m'occupe ensuite des mises à jour, des sauvegardes et des petites retouches au mois, sans engagement longue durée. Sinon, vous pouvez toujours m'appeler pour un changement ponctuel.",
       "The website and the domain name are in your name, and I hand over the files and access. If you want, I then take care of updates, backups and small edits month by month, with no long-term commitment. Otherwise, you can always call me for a one-off change.")],
  ];

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "ProfessionalService", "@id": "https://jimmybomy.fr/#service", name: t("Jimmy Bomy, création de sites internet", "Jimmy Bomy, websites"), url: "https://jimmybomy.fr" + home, image: "https://jimmybomy.fr/og.png?v=3", telephone: TEL, email: EMAIL,
        address: { "@type": "PostalAddress", streetAddress: "38 avenue Anatole France", postalCode: "10000", addressLocality: "Troyes", addressCountry: "FR" },
        areaServed: ["Sedan", "Charleville-Mézières", "Troyes", "Ardennes", "Aube"].map((n) => ({ "@type": "Place", name: n })),
        description: desc, founder: { "@id": "https://jimmybomy.fr/#jimmy" }, hasMap: MAP, sameAs: [MAP] },
      { "@type": "WebSite", "@id": "https://jimmybomy.fr/#site", name: "Jimmy Bomy", url: "https://jimmybomy.fr/", inLanguage: ["fr", "en"], publisher: { "@id": "https://jimmybomy.fr/#jimmy" } },
      { "@type": "Person", "@id": "https://jimmybomy.fr/#jimmy", name: "Jimmy Bomy", jobTitle: JOB(t), url: "https://jimmybomy.fr/", image: "https://jimmybomy.fr/assets/jimmy.jpg?v=2",
        description: t(
          "Jimmy Bomy est développeur web indépendant (entrepreneur individuel) à Sedan et Troyes. Il crée les sites internet des commerces, artisans et indépendants des Ardennes et de l'Aube, dont DJ Tony à Sedan, Fanny Spirit à Charleville-Mézières et la plateforme Amitié Artisan. Il est aussi étudiant en BUT MMI à l'IUT de Troyes.",
          "Jimmy Bomy is a freelance web developer (registered sole trader) in Sedan and Troyes, France. He builds websites for shops, craftspeople and independent businesses in the Ardennes and the Aube, including DJ Tony in Sedan, Fanny Spirit in Charleville-Mézières and the Amitié Artisan platform. He is also a BUT MMI student at the IUT of Troyes."),
        worksFor: { "@id": "https://jimmybomy.fr/#service" },
        affiliation: { "@type": "CollegeOrUniversity", name: "IUT de Troyes" },
        memberOf: { "@type": "Organization", name: "Narukla", url: "https://narukla.fr/" },
        knowsAbout: t(["Création de sites internet", "Sites vitrines", "Référencement local", "PHP", "JavaScript", "Hébergement web"], ["Website design and development", "Business websites", "Local SEO", "PHP", "JavaScript", "Web hosting"]),
        sameAs: [MAP, "https://www.linkedin.com/in/jimmy-bomy-1037453a8/", "https://github.com/JimmyBomy", "https://www.twitch.tv/jimmyxetv"] },
      { "@type": "FAQPage", "@id": "https://jimmybomy.fr" + home + "#questions", inLanguage: L,
        mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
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
<script src="/assets/js/langue.js?v=1"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:opsz,wght@14..32,400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/vitrine.css?v=${V}" />
<script src="/assets/js/noel.js?v=1"></script>
<script src="/assets/js/acces.js?v=2"></script>
</head>
<body>
<a class="skip" href="#contenu">${t("Aller au contenu", "Skip to content")}</a>

${head}

<main id="contenu">
  <section class="hero">
    <div class="hero-bg" aria-hidden="true"></div>
    <div class="wrap hero-in">
      <div class="hero-txt">
        <h1>${t("Création de site internet à Sedan : un site clair, fait par quelqu'un que vous pouvez appeler.", "Website design in Sedan: a clear website, made by someone you can actually call.")}</h1>
        <p class="lede">${t(
          `Je m'appelle Jimmy Bomy, je suis <a href="${SEDAN.fr}">développeur web à Sedan</a>. Je fais les sites des commerces, artisans et indépendants du coin, des Ardennes jusqu'à Troyes, et je m'occupe de tout, de la maquette à la mise en ligne.`,
          `I'm Jimmy Bomy, a <a href="${SEDAN.en}">web developer in Sedan</a>, France. I build websites for local shops, craftspeople and independent businesses, from the Ardennes down to Troyes, and I take care of everything, from the mock-up to going live.`
        )}</p>
        <div class="ctas">
          <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
          <a class="b b-lg b-ghost" href="#projets">${t("Voir mes réalisations", "See my work")}</a>
        </div>
        <div class="hero-me">
          <img src="/assets/jimmy-avatar.jpg" alt="${t("Jimmy Bomy", "Jimmy Bomy")}" width="56" height="56" decoding="async">
          <p><b>${t("Jimmy Bomy, à Sedan", "Jimmy Bomy, in Sedan")}</b> <span id="hero-g">${t("Avis clients sur Google", "Client reviews on Google")}</span>${t(", réponse sous 24 h, devis sous 48 h.", ", reply within 24 hours, quote within 48 hours.")}</p>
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
        <h2 id="h-services">${t("Votre établissement mérite mieux qu'une page Facebook.", "Your business deserves better than a Facebook page.")}</h2>
        <p class="sub">${t("Un site qui dit clairement qui vous êtes, qui se lit bien sur téléphone et qui sort quand on vous cherche sur Google, près de chez vous.", "A website that clearly says who you are, reads well on a phone and shows up when people nearby look for you on Google.")}</p>
      </div>
      <ul class="svc">
        ${services.map(([h, p], i) => `<li><h3>${h}</h3><p>${p}</p></li>`).join("\n        ")}
      </ul>
      <p class="promise-note">${t(`Vous êtes loin des Ardennes ? Je travaille aussi à distance, partout en France. Voir ce que je fais pour <a href="${METIERS.dj.fr}">les DJ et les animateurs</a> et pour <a href="${METIERS.artisan.fr}">les artisans et les commerçants</a>.`, `Far from the Ardennes? I also work remotely, anywhere in France. See what I do for <a href="${METIERS.dj.en}">DJs and entertainers</a> and for <a href="${METIERS.artisan.en}">craftspeople and shops</a>.`)}</p>
    </div>
  </section>

  <section class="sec" id="projets" aria-labelledby="h-projets">
    <div class="wrap">
      <div class="sec-head">
        <h2 id="h-projets">${t("Déjà en ligne, près de chez vous.", "Already live, close to home.")}</h2>
      </div>
      <div class="cases">
        ${clients.map((c, i) => `<article class="case${i % 2 ? " flip" : ""}">
          <a class="case-img" href="${c.url}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${frame(c.img, c.host, c.alt)}</a>
          <div class="case-txt">
            <p class="place">${c.place}</p>
            <h3>${c.name}</h3>
            <p>${c.text}</p>
            <p class="proof">${c.proof}${c.checked ? ` <span class="proof-date">${t("Vérifié sur Google le 2 décembre 2026.", "Checked on Google on 2 December 2026.")}</span>` : ""}</p>
            <p class="tags">${c.tags.join(", ")}.</p>
            ${c.study ? `<a class="more" href="${c.study}">${c.studyLabel || t("Lire comment j'ai repris le projet", "Read how I took over the project")}</a>` : ""}<a class="more" href="${c.url}" target="_blank" rel="noopener">${t("Voir le site", "Visit")} ${c.host}</a>
          </div>
        </article>`).join("\n        ")}
      </div>

      <p class="perso" id="perso">${t("À côté, je crée aussi pour moi : ", "On the side, I also build things for myself: ")}${side.map((x) => `<a href="${x.url}"${x.ext ? ' target="_blank" rel="noopener"' : ""}>${x.name}</a>`).join(", ")}. ${t("Tous mes autres projets, jeux et travaux d'école sont dans", "All my other projects, games and school work are in")} <a href="${os}">BomyOS</a>.</p>
    </div>
  </section>

  <section class="sec avis" id="avis" aria-labelledby="h-avis">
    <div class="wrap">
      <div class="sec-head">
        <h2 id="h-avis">${t("Ce qu'en disent ceux qui m'ont fait confiance.", "What the people who trusted me say.")}</h2>
      </div>
      <div class="avis-in">
        <figure class="avis-lead">
          <span class="avis-mark" aria-hidden="true">“</span>
          <blockquote><p>${t("Les commerçants à qui je l'ai montrée ont adoré. C'est du bon travail, Amitié Artisan reprend vie.", "The shopkeepers I showed it to loved it. It's good work, Amitié Artisan is coming back to life.")}</p></blockquote>
          <figcaption>
            <a class="avis-who" href="${t("/realisations/amitie-artisan/", "/en/realisations/amitie-artisan/")}">
              <span><b>Christophe</b>${t("Président d'Amitié Artisan", "Chairman of Amitié Artisan")}<em>${t("Lire comment j'ai repris le projet", "Read how I took over the project")}</em></span>
            </a>
          </figcaption>
        </figure>
        <div class="avis-g">
          <a class="gsum" id="gsum" href="https://g.page/r/CUpJX0wrdRRTECE/review" target="_blank" rel="noopener">
            <svg class="glogo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#ffc107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#ff3d00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4caf50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976d2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
            <span class="gsum-t"><b>${t("Avis Google", "Google reviews")}</b><span class="gsum-n" id="gsum-n">${t("Voir la fiche", "See the profile")}</span></span>
          </a>
          <ul class="glist" id="greviews" hidden></ul>
          <div class="review-ask">
            <p><b>${t("Vous êtes client ?", "Already a client?")}</b> ${t("Laissez un avis sur Google : ça prend une minute et ça m'aide énormément.", "Leave a Google review: it takes a minute and helps me a lot.")}</p>
            <a class="b b-ghost" href="https://g.page/r/CUpJX0wrdRRTECE/review" target="_blank" rel="noopener">${t("Laisser un avis", "Leave a review")}</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="sec sec-alt" id="methode" aria-labelledby="h-methode">
    <div class="wrap">
      <div class="sec-head">
        <h2 id="h-methode">${t("Comment ça se passe", "How it goes")}</h2>
      </div>
      <ol class="steps">
        ${steps.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join("\n        ")}
      </ol>
      <div class="promise">
        <h3>${t("Mes engagements, par écrit", "My commitments, in writing")}</h3>
        <ul>
          ${promises.map(([b, p]) => `<li><b>${b}</b> ${p}</li>`).join("\n          ")}
        </ul>
        <p class="promise-note">${t("Je n'affiche pas de prix : chaque projet est différent, et je préfère vous faire un devis juste après notre appel.", "I don't list prices: every project is different, and I'd rather give you a fair quote after our call.")}</p>
      </div>
    </div>
  </section>

  <section class="sec" id="questions" aria-labelledby="h-questions">
    <div class="wrap">
      <div class="sec-head">
        <h2 id="h-questions">${t("Les questions qu'on me pose souvent", "Questions people often ask me")}</h2>
      </div>
      <div class="faq">
        ${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="sec" id="apropos" aria-labelledby="h-apropos">
    <div class="wrap about">
      <img class="about-photo" src="/assets/jimmy.jpg?v=2" alt="${t("Portrait de Jimmy Bomy, en extérieur devant des arbres", "Portrait of Jimmy Bomy, outdoors in front of trees")}" width="560" height="747" loading="lazy" decoding="async">
      <div class="about-txt">
        <h2 id="h-apropos">${t("Salut, moi c'est Jimmy.", "Hi, I'm Jimmy.")}</h2>
        <p>${t(
          "Je suis développeur web indépendant : je crée les sites des commerces, artisans et indépendants de Sedan, Charleville-Mézières et Troyes. J'ai monté ma micro-entreprise en novembre 2026, à côté de ma deuxième année de BUT MMI (Métiers du Multimédia et de l'Internet) à l'IUT de Troyes. Je vis à Sedan, et je code depuis bien avant la fac.",
          "I'm a freelance web developer: I build websites for shops, craftspeople and independent businesses in Sedan, Charleville-Mézières and Troyes. I started my business in November 2026, alongside my second year of a BUT MMI degree (multimedia and the web) at the IUT of Troyes. I live in Sedan, and I was coding long before university."
        )}</p>
        <p>${t(
          "Ce qui me plaît, c'est voir un commerçant montrer fièrement son site à ses clients. Je fais tout moi-même, du design au code et à l'hébergement sur mon propre serveur, donc vous parlez toujours à la personne qui fait le travail.",
          "What I love is seeing a shop owner proudly show their website to customers. I do everything myself, from design to code to hosting on my own server, so you always talk to the person doing the work."
        )}</p>
        <ul class="facts">
          <li>${t("Sedan et Troyes, déplacements dans les Ardennes et l'Aube, à distance partout en France", "Sedan and Troyes, I travel around the Ardennes and the Aube, and work remotely anywhere in France")}</li>
          <li>${t("Entrepreneur individuel, SIRET 133 309 369 00014", "Registered sole trader, SIRET 133 309 369 00014")}</li>
          <li>${t(`Aussi associé de Narukla, agence web à Troyes : chef de projet, développeur et commercial. <a href="${NARUKLA.fr}">Ce que je fais chez Narukla</a>`, `Also a partner at Narukla, a web agency in Troyes: project manager, developer and sales. <a href="${NARUKLA.en}">What I do at Narukla</a>`)}</li>
        </ul>
      </div>
    </div>
    <div class="wrap">
      <a class="os-band" href="${os}">
        <span class="os-shot"><img src="/assets/shots/bomyos-bureau.jpg" alt="${t("BomyOS : un bureau d'ordinateur dans le navigateur, avec ses icônes, son dock et la fenêtre Projets ouverte sur le fond Méandres", "BomyOS: a computer desktop in the browser, with its icons, dock and the Projects window open on the Méandres wallpaper")}" width="960" height="600" loading="lazy" decoding="async"></span>
        <span class="os-txt">
          <span class="os-h">${t("BomyOS : mon site, comme un ordinateur.", "BomyOS: my website, as a computer.")}</span>
          <span class="os-p">${t("Fenêtres, dock, terminal et tous mes projets d'école, jeux et outils. C'est là que je m'amuse. Pour les curieux, les profs et les recruteurs.", "Windows, a dock, a terminal and all my school projects, games and tools. That's where I have fun. For the curious, teachers and recruiters.")}</span>
          <span class="b b-glass">${t("Ouvrir BomyOS", "Open BomyOS")}</span>
        </span>
      </a>
    </div>
  </section>

  <section class="sec contact" id="contact" aria-labelledby="h-contact">
    <div class="wrap contact-in">
      <div class="contact-txt">
        <h2 id="h-contact">${t("Parlons de votre site.", "Let's talk about your website.")}</h2>
        <p class="sub">${t("Le mieux, c'est un appel de 15 minutes. C'est gratuit et ça ne vous engage à rien : vous m'expliquez votre activité, je vous dis ce que je ferais à votre place.", "The best way is a 15-minute call. It's free and commits you to nothing: you tell me about your business, I tell you what I'd do in your place.")}</p>
        <p class="direct"><a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${t("Appel gratuit de 15 min", "Free 15-minute call")}</a></p>
        <ul class="ways">
          <li><a href="tel:${TEL}" data-track="call"><b>${t("Appeler", "Call")}</b><span>${PHONE}</span></a></li>
          <li><a href="${waSite}" target="_blank" rel="noopener" data-track="call"><b>WhatsApp</b><span>${t("Envoyez-moi l'adresse de votre site ou une photo de votre vitrine", "Send me your website address or a photo of your shop front")}</span></a></li>
          <li><a href="#cf"><b>${t("Être rappelé", "Get a call back")}</b><span>${t("Laissez votre numéro et un créneau dans le formulaire", "Leave your number and a time slot in the form")}</span></a></li>
        </ul>
        <p class="audit"><b>${t("Vous avez déjà un site ?", "Already have a website?")}</b> ${t("Envoyez-moi son adresse : je le regarde gratuitement et je vous dis 3 choses à corriger.", "Send me its address: I'll look at it for free and tell you 3 things to fix.")}</p>
        <p class="direct-mail"><!--email_off--><a class="line" href="mailto:${EMAIL}">${ic.mail}<span>${EMAIL}</span></a><!--/email_off--></p>
      </div>
      <form class="form" id="cf" novalidate>
        <h3>${t("Ou écrivez-moi", "Or send me a message")}</h3>
        <label for="cf-name">${t("Nom", "Name")}</label>
        <input id="cf-name" name="name" autocomplete="name" maxlength="120" placeholder="${t("Votre nom", "Your name")}">
        <label for="cf-email">${t("E-mail ou téléphone", "Email or phone")} *</label>
        <input id="cf-email" name="email" autocomplete="email" maxlength="160" required placeholder="${t("vous@exemple.fr ou 06 12 34 56 78", "you@example.com or +33 6 12 34 56 78")}">
        <label for="cf-when">${t("Quand vous rappeler ?", "When should I call you?")} <span class="opt">${t("(facultatif)", "(optional)")}</span></label>
        <input id="cf-when" name="when" maxlength="120" placeholder="${t("Par exemple : mardi après 18 h", "For example: Tuesday after 6 pm")}">
        <label for="cf-msg">${t("Votre projet", "Your project")} *</label>
        <textarea id="cf-msg" name="message" rows="5" maxlength="2000" required placeholder="${t("Votre activité, ce dont vous avez besoin, pour quand…", "Your business, what you need, by when…")}"></textarea>
        <input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="fine">${t("En envoyant ce formulaire, vous acceptez que j'utilise ces informations uniquement pour vous répondre.", "By sending this form, you agree that I use this information only to reply to you.")} <a href="${privacy}">${t("Politique de confidentialité", "Privacy policy")}</a></p>
        <button class="b" type="submit">${t("Envoyer le message", "Send the message")}</button>
        <p class="status" role="status"></p>
      </form>
    </div>
  </section>
</main>

${foot}

<script src="/assets/js/vitrine.js?v=${V}"></script>
</body>
</html>
`;
}

// Étude de cas Amitié Artisan : /realisations/amitie-artisan/ et /en/realisations/amitie-artisan/.
// Une page écrite à la main pour un vrai client, avec des faits vérifiés. Pas de modèle à recopier par ville.
function amitiePage(L) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const home = en ? "/en/" : "/";
  const path = en ? "/en/realisations/amitie-artisan/" : "/realisations/amitie-artisan/";
  const url = "https://jimmybomy.fr" + path;
  const wa = waLink(L);
  const { head, foot } = chrome(L, home);
  const shot = (src, alt, w, h, cls = "") => `<img${cls ? ` class="${cls}"` : ""} src="${src}" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async">`;

  const title = t("Amitié Artisan, la reprise d'une plateforme d'artisans locaux | Jimmy Bomy", "Amitié Artisan, taking over a platform for local makers | Jimmy Bomy");
  const desc = t(
    "Comment Jimmy Bomy, développeur web à Sedan, a repris Amitié Artisan en août 2026 : site, API et applications remis en ligne et sécurisés, nouvelle identité, 76 fiches et 2 183 produits aujourd'hui.",
    "How Jimmy Bomy, a web developer in Sedan, France, took over Amitié Artisan in August 2026: website, API and apps back online and secured, a new identity, 76 listings and 2,183 products today."
  );
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", "@id": url + "#etude", headline: t("Amitié Artisan : la reprise d'une plateforme d'artisans locaux", "Amitié Artisan: taking over a platform for local makers"), description: desc, inLanguage: L, url,
        image: "https://jimmybomy.fr/assets/shots/amitie-1-accueil.jpg", datePublished: "2026-11-30", author: { "@id": "https://jimmybomy.fr/#jimmy" }, publisher: { "@id": "https://jimmybomy.fr/#jimmy" },
        about: { "@type": "Organization", name: "Amitié Artisan", url: "https://www.amitie-artisan.fr" } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: t("Accueil", "Home"), item: "https://jimmybomy.fr" + home },
        { "@type": "ListItem", position: 2, name: t("Réalisations", "Work"), item: "https://jimmybomy.fr" + home + "#projets" },
        { "@type": "ListItem", position: 3, name: "Amitié Artisan", item: url } ] },
      { "@type": "Person", "@id": "https://jimmybomy.fr/#jimmy", name: "Jimmy Bomy", jobTitle: JOB(t), url: "https://jimmybomy.fr/" },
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
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="fr" href="https://jimmybomy.fr/realisations/amitie-artisan/" />
<link rel="alternate" hreflang="en" href="https://jimmybomy.fr/en/realisations/amitie-artisan/" />
<link rel="alternate" hreflang="x-default" href="https://jimmybomy.fr/realisations/amitie-artisan/" />
<meta property="og:type" content="article" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${desc}" />
<meta property="og:image" content="https://jimmybomy.fr/assets/shots/amitie-1-accueil.jpg" />
<meta property="og:image:width" content="1280" />
<meta property="og:image:height" content="800" />
<meta property="og:locale" content="${t("fr_FR", "en_GB")}" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/icon-192.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script src="/assets/js/langue.js?v=1"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:opsz,wght@14..32,400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/vitrine.css?v=${V}" />
<script src="/assets/js/acces.js?v=2"></script>
</head>
<body>
<a class="skip" href="#contenu">${t("Aller au contenu", "Skip to content")}</a>

${head}

<main id="contenu" class="study">
  <article>
    <header class="wrap study-top">
      <p class="crumb"><a href="${home}#projets">${t("Retour aux réalisations", "Back to my work")}</a></p>
      <h1>${t("Amitié Artisan : remettre en route une plateforme d'artisans locaux", "Amitié Artisan: getting a platform for local makers running again")}</h1>
      <p class="lede">${t(
        "Amitié Artisan met en relation le public avec des artisans, des producteurs, des commerçants et des restaurants, sur le web et dans des applications iOS et Android, en français, en anglais et en allemand. J'ai repris le projet en août 2026, alors qu'il était à l'arrêt.",
        "Amitié Artisan connects people with craftspeople, producers, shops and restaurants, on the web and in iOS and Android apps, in French, English and German. I took over the project in August 2026, when it had come to a standstill."
      )}</p>
      <figure class="frame study-hero"><div class="frame-bar"><span class="frame-url">amitie-artisan.fr</span></div><img src="/assets/shots/amitie-1-accueil.jpg" alt="${t("Accueil du site Amitié Artisan : le titre « Rejoignez le réseau des artisans et des produits du terroir » à côté d'un paysage de campagne dessiné au trait", "Amitié Artisan home page: the title «Join the network of craftspeople and local produce» next to a line drawing of the countryside")}" width="1280" height="800" fetchpriority="high" decoding="async"></figure>
    </header>

    <div class="wrap study-body">
      <h2>${t("Le point de départ", "Where it started")}</h2>
      <p>${t(
        "Quand on m'a confié Amitié Artisan, le site, son API et ses applications ne tournaient plus. Il fallait d'abord tout remettre en ligne, puis s'assurer que ça tiendrait dans le temps, avant de penser à l'image.",
        "When Amitié Artisan was handed to me, the website, its API and its apps were no longer running. The first job was to get everything back online and make sure it would hold up over time, before thinking about the look."
      )}</p>

      <h2>${t("Ce que j'ai fait", "What I did")}</h2>
      <p>${t(
        "J'ai remis en ligne le site, l'API et les applications iOS et Android, et je les ai sécurisés. Ensuite, j'ai lancé une nouvelle identité visuelle : une page d'accueil qui parle tout de suite des métiers de bouche, et une explication en quatre étapes, une pour les commerçants, une pour les artisans et producteurs.",
        "I brought the website, the API and the iOS and Android apps back online, and secured them. Then I launched a new visual identity: a home page that talks straight away about food trades, and a four-step explanation, one for shops and one for craftspeople and producers."
      )}</p>
      <figure class="study-pic frame"><div class="frame-bar"><span class="frame-url">amitie-artisan.fr</span></div>${shot("/assets/shots/amitie-2-metiers.jpg", t("Page d'accueil d'Amitié Artisan : les métiers de bouche en pictogrammes (restaurants, boulangeries, boucheries, épiceries, fromageries, charcuteries) et une photo de mains qui pétrissent une pâte", "Amitié Artisan home page: food trades as pictograms (restaurants, bakeries, butchers, grocers, cheese shops, delis) and a photo of hands kneading dough"), 1280, 800)}</figure>
      <figure class="study-pic frame"><div class="frame-bar"><span class="frame-url">amitie-artisan.fr</span></div>${shot("/assets/shots/amitie-3-fonctionnement.jpg", t("Section « Comment ça marche ? » d'Amitié Artisan : deux explications en quatre étapes, l'une pour les commerçants, l'autre pour les artisans et producteurs", "The «How does it work?» section of Amitié Artisan: two four-step explanations, one for shops, the other for craftspeople and producers"), 1280, 800)}</figure>

      <h2>${t("Où en est le site aujourd'hui", "Where the site stands today")}</h2>
      <div class="study-split">
        <div>
          <p>${t(
            "Amitié Artisan compte aujourd'hui 76 fiches publiées et 2 183 produits. Sur téléphone, Google Lighthouse lui donne 100 en référencement et 93 en accessibilité.",
            "Amitié Artisan now has 76 published listings and 2,183 products. On mobile, Google Lighthouse gives it 100 for SEO and 93 for accessibility."
          )}</p>
          <p>${t(
            "Le site se lit aussi bien sur un petit écran que sur un ordinateur, et chaque visiteur choisit sa langue dès l'arrivée.",
            "The site reads just as well on a small screen as on a computer, and every visitor picks their language on arrival."
          )}</p>
          <figure class="quote study-quote">
            <blockquote><p>${t("« Les commerçants à qui je l'ai montrée ont adoré. C'est du bon travail, Amitié Artisan reprend vie. »", "“The shopkeepers I showed it to loved it. It's good work, Amitié Artisan is coming back to life.”")}</p></blockquote>
            <figcaption><b>Christophe</b>, ${t("président d'Amitié Artisan", "chairman of Amitié Artisan")}</figcaption>
          </figure>
          <p><a class="more" href="https://www.amitie-artisan.fr" target="_blank" rel="noopener">${t("Voir le site", "Visit")} amitie-artisan.fr</a></p>
        </div>
        <figure class="device" style="--ecran:#15325a">${shot("/assets/shots/amitie-telephone.jpg", t("Amitié Artisan sur téléphone : le logo, le choix de la langue et le titre d'accueil sur un écran étroit", "Amitié Artisan on a phone: the logo, the language choice and the home title on a narrow screen"), 600, 1298)}</figure>
      </div>
    </div>
  </article>

  <section class="sec contact" id="contact" aria-labelledby="h-contact">
    <div class="wrap">
      <h2 id="h-contact">${t("Votre site est à l'arrêt ou a vieilli ?", "Is your website stuck or showing its age?")}</h2>
      <p class="sub">${t("Appelez-moi 15 minutes, c'est gratuit et sans engagement. Je regarde votre site et je vous dis ce que je ferais à votre place.", "Give me 15 minutes on the phone, free and with no commitment. I'll look at your website and tell you what I'd do in your place.")}</p>
      <div class="direct">
        <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
        <a class="line" href="tel:${TEL}">${ic.phone}<span>${PHONE}</span></a>
      </div>
    </div>
  </section>
</main>

${foot}

<script src="/assets/js/vitrine.js?v=${V}"></script>
</body>
</html>
`;
}

// Études de cas DJ Tony, Fanny Spirit et Le 55 Brasserie : /realisations/dj-tony/, /realisations/fanny-spirit/ et /realisations/le-55-brasserie/ (+ /en/ même chemin).
// Une page écrite à la main par client, avec des faits lisibles sur leur site et vérifiés sur Google. Pas de modèle recopié.
export const CLIENT_PAGES = { tonybedja: "dj-tony", fannyspirit: "fanny-spirit", le55: "le-55-brasserie" };
export const clientUrl = (id, L) => (L === "en" ? "/en" : "") + "/realisations/" + CLIENT_PAGES[id] + "/";

function clientPage(id, L) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const home = en ? "/en/" : "/";
  const url = "https://jimmybomy.fr" + clientUrl(id, L);
  const wa = waLink(L);
  const { head, foot } = chrome(L, home);
  const shot = (src, alt, w, h) => `<img src="${src}" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
  const checked = `<span class="proof-date">${t("Vérifié sur Google le 2 décembre 2026.", "Checked on Google on 2 December 2026.")}</span>`;
  const C = {
    tonybedja: {
      name: "DJ Tony Bedja", host: "djtonybedja.fr", site: "https://djtonybedja.fr",
      hero: "/assets/shots/tonybedja-1-mariages.jpg", pic2: "/assets/shots/tonybedja.jpg", phone: "/assets/shots/tonybedja-telephone.jpg", color: "#ece5d3",
      title: t("DJ Tony Bedja : le site d'un DJ de Sedan pour les mariages et les soirées | Jimmy Bomy", "DJ Tony Bedja: the website of a Sedan DJ for weddings and parties | Jimmy Bomy"),
      desc: t(
        "Le site de DJ Tony Bedja, DJ à Sedan dans les Ardennes, conçu par Jimmy Bomy : soirées, page mariages, photos, dates et réservation par WhatsApp. Son site sort en premier sur Google quand on cherche « DJ Tony Bedja ».",
        "The website of DJ Tony Bedja, a DJ in Sedan in the French Ardennes, built by Jimmy Bomy: events, a wedding page, photos, dates and booking on WhatsApp. It comes up first on Google for «DJ Tony Bedja»."
      ),
      h1: t("DJ Tony Bedja : un site pour se faire réserver depuis Sedan", "DJ Tony Bedja: a website to get booked from Sedan"),
      lede: t(
        "Tony Bedja, que beaucoup connaissent sous le nom de DJ Tony, est basé à Sedan. Il mixe au Goulden à Sedan et à L'Instant à Charleville, il anime des mariages, des anniversaires et des garden parties, et il se déplace dans tout le Grand Est et partout en France. J'ai conçu et développé son site.",
        "Tony Bedja, whom many people know as DJ Tony, is based in Sedan. He plays at the Goulden in Sedan and at L'Instant in Charleville, he hosts weddings, birthdays and garden parties, and he travels all over the Grand Est region and across France. I designed and built his website."
      ),
      heroAlt: t("Page mariages du site de DJ Tony : le titre « DJ pour votre mariage à Sedan et dans les Ardennes » à côté d'une photo de Tony dans une salle de réception", "The wedding page of DJ Tony's website: the title «DJ for your wedding in Sedan and the Ardennes» next to a photo of Tony in a reception hall"),
      pic2Alt: t("Page d'accueil du site de DJ Tony : son nom en grand à côté d'une photo de lui derrière ses platines", "Home page of DJ Tony's website: his name in large letters next to a photo of him at his decks"),
      phoneAlt: t("Le site de DJ Tony sur téléphone : le logo DJ Tony, « Sedan, Grand Est » et un bouton « Me réserver »", "DJ Tony's website on a phone: the DJ Tony logo, «Sedan, Grand Est» and a «Book me» button"),
      body: t(`
      <h2>Ce que le site doit faire</h2>
      <p>Tony est réservé par des particuliers qui préparent une fête. Ils connaissent son nom, ou ils cherchent un DJ à Sedan, et ce qu'ils veulent savoir tient en trois choses : où il joue, à quoi ressemblent ses soirées, et comment lui écrire. Chez Tony, la réservation se fait en un message : on lui envoie la date et l'adresse de la fête, il répond s'il est libre et donne son prix.</p>
      <h2>Ce que j'ai fait</h2>
      <p>Le site présente ses soirées en photos et en vidéo, avec une section pour les prochaines dates. Les mariages ont leur propre page, « DJ mariage à Sedan », qui explique comment il anime la soirée et ce dont il a besoin avant le jour J : la date et le lieu de la salle.</p>
      <p>Chaque bouton de réservation ouvre WhatsApp avec le message déjà écrit. Le téléphone, Messenger et l'e-mail sont à côté, pour ceux qui préfèrent un autre moyen. Un petit espace d'administration permet à Tony d'ajouter lui-même ses dates, ses photos et ses vidéos.</p>
      <p>Sa ville et les zones où il se déplace sont écrites clairement, à la fois dans le texte et dans les données que lit Google : Sedan, Charleville-Mézières, les Ardennes, le Grand Est.</p>`,
      `
      <h2>What the website has to do</h2>
      <p>Tony is booked by people planning a party. They know his name, or they are looking for a DJ in Sedan, and what they want to know comes down to three things: where he plays, what his nights look like, and how to write to him. With Tony, booking takes one message: you send the date and the address of the party, he tells you whether he is free and gives his price.</p>
      <h2>What I did</h2>
      <p>The website shows his nights in photos and video, with a section for upcoming dates. Weddings have their own page, «DJ for weddings in Sedan», which explains how he runs the evening and what he needs before the big day: the date and the venue.</p>
      <p>Every booking button opens WhatsApp with the message already written. Phone, Messenger and email sit next to it for people who prefer another way. A small admin area lets Tony add his own dates, photos and videos.</p>
      <p>His town and the areas he travels to are written plainly, both in the text and in the data Google reads: Sedan, Charleville-Mézières, the Ardennes, the Grand Est.</p>`),
      result: t("Quand on cherche « DJ Tony Bedja » sur Google, son site sort en premier.", "Search «DJ Tony Bedja» on Google and his website comes up first."),
      links: `<a class="more" href="https://djtonybedja.fr" target="_blank" rel="noopener">${t("Voir le site", "Visit")} djtonybedja.fr</a> <a class="more" href="https://djtonybedja.fr/dj-mariage-sedan" target="_blank" rel="noopener">${t("Voir la page mariages", "See the wedding page")}</a> <a class="more" href="${en ? "/en/creation-site-internet-dj/" : "/creation-site-internet-dj/"}">${t("Mon offre pour les DJ", "My offer for DJs")}</a>`,
      cta: t("Vous êtes DJ ou artiste et vous voulez être réservé en un message ?", "Are you a DJ or performer and want to be booked in one message?"),
      ctaSub: t("Appelez-moi 15 minutes, c'est gratuit et sans engagement. Je regarde ce que vous avez aujourd'hui et je vous dis ce que je ferais à votre place.", "Give me 15 minutes on the phone, free and with no commitment. I'll look at what you have today and tell you what I'd do in your place."),
      ld: { "@type": "Person", name: "Tony Bedja", alternateName: "DJ Tony", url: "https://djtonybedja.fr" },
      crumb: "DJ Tony Bedja", date: "2026-12-05",
    },
    fannyspirit: {
      name: "Fanny Spirit", host: "fannyspirit.fr", site: "https://fannyspirit.fr",
      hero: "/assets/shots/fannyspirit-1-reiki.jpg", pic2: "/assets/shots/fannyspirit.jpg", phone: "/assets/shots/fannyspirit-telephone.jpg", color: "#1d1a33",
      title: t("Fanny Spirit : le site d'une praticienne Reiki à Charleville-Mézières | Jimmy Bomy", "Fanny Spirit: the website of a Reiki practitioner in Charleville-Mézières | Jimmy Bomy"),
      desc: t(
        "Le site de Fanny Spirit, praticienne Reiki et LaHoChi à Charleville-Mézières, conçu par Jimmy Bomy : une page par soin, tarifs, soin à distance, chèque cadeau et rendez-vous. Son site sort en premier sur « Fanny Spirit Reiki ».",
        "The website of Fanny Spirit, a Reiki and LaHoChi practitioner in Charleville-Mézières, built by Jimmy Bomy: one page per treatment, prices, remote treatment, gift vouchers and appointments. It comes up first for «Fanny Spirit Reiki»."
      ),
      h1: t("Fanny Spirit : un site pour faire connaître le Reiki et le LaHoChi à Charleville-Mézières", "Fanny Spirit: a website to introduce Reiki and LaHoChi in Charleville-Mézières"),
      lede: t(
        "Fanny est praticienne Reiki certifiée, Maître LaHoChi de la 13e Octave et magnétiseuse. Elle reçoit sur rendez-vous à Charleville-Mézières, et à distance partout en France. J'ai conçu et développé son site.",
        "Fanny is a certified Reiki practitioner, a LaHoChi Master of the 13th Octave and a magnetiser. She sees clients by appointment in Charleville-Mézières, and remotely anywhere in France. I designed and built her website."
      ),
      heroAlt: t("Page Reiki du site de Fanny Spirit : le titre « Reiki à Charleville-Mézières » sur fond violet sombre, à côté de deux mains qui portent une lumière", "The Reiki page of the Fanny Spirit website: the title «Reiki in Charleville-Mézières» on a dark purple background, next to two hands holding a light"),
      pic2Alt: t("Page d'accueil du site Fanny Spirit : un fond étoilé violet et le titre des soins Reiki et LaHoChi", "Home page of the Fanny Spirit website: a starry purple background and the title of the Reiki and LaHoChi treatments"),
      phoneAlt: t("Le site de Fanny Spirit sur téléphone : le titre des soins, le bouton « Prendre rendez-vous » et, en bas, les boutons Appeler et WhatsApp", "The Fanny Spirit website on a phone: the treatments title, the «Book an appointment» button and, at the bottom, the Call and WhatsApp buttons"),
      body: t(`
      <h2>Ce que le site doit faire</h2>
      <p>Reiki et LaHoChi sont des mots que beaucoup de gens n'ont jamais entendus. Quelqu'un qui arrive sur le site doit comprendre ce qu'est un soin, combien de temps il dure, ce qu'il coûte et comment en prendre un, sans avoir à poser la question. Et il faut que Fanny soit trouvée par les personnes qui cherchent un soin énergétique à Charleville-Mézières.</p>
      <h2>Ce que j'ai fait</h2>
      <p>L'accueil présente les soins, les moments où l'on pousse la porte (stress, fatigue, sommeil agité, changements de vie), le déroulement d'une séance et qui est Fanny. Puis chaque soin a sa page : le Reiki à Charleville-Mézières, le LaHoChi à Charleville-Mézières, le soin à distance, la relaxation pour le stress et le burn-out. Chaque page répond à une recherche précise, avec un texte écrit pour elle.</p>
      <p>Les soins, leur durée et leurs tarifs sont écrits sur le site, ainsi que les moyens de paiement. Le chèque cadeau est proposé toute l'année, et le soin à distance a sa propre explication, étape par étape. Sur téléphone, les boutons Appeler et WhatsApp restent en bas de l'écran.</p>
      <p>Les données lues par Google indiquent Charleville-Mézières, Sedan, les Ardennes et le Grand Est, avec ses coordonnées, ses réseaux et la liste de ses soins.</p>`,
      `
      <h2>What the website has to do</h2>
      <p>Reiki and LaHoChi are words many people have never heard. Someone arriving on the website has to understand what a treatment is, how long it lasts, what it costs and how to book one, without having to ask. And Fanny has to be found by people searching for an energy treatment in Charleville-Mézières.</p>
      <h2>What I did</h2>
      <p>The home page presents the treatments, the moments when people come in (stress, exhaustion, restless sleep, life changes), how a session goes and who Fanny is. Then each treatment has its own page: Reiki in Charleville-Mézières, LaHoChi in Charleville-Mézières, the remote treatment, and relaxation for stress and burn-out. Each page answers one precise search, with a text written for it.</p>
      <p>The treatments, their length and their prices are written on the website, along with the payment methods. A gift voucher is offered all year round, and the remote treatment has its own step-by-step explanation. On a phone, the Call and WhatsApp buttons stay at the bottom of the screen.</p>
      <p>The data Google reads names Charleville-Mézières, Sedan, the Ardennes and the Grand Est, with her contact details, her social networks and the list of her treatments.</p>`),
      result: t("Sur Google, son site sort en premier quand on cherche « Fanny Spirit Reiki », et devant tous les autres praticiens pour « LaHoChi Charleville-Mézières ».", "On Google, her website comes up first for «Fanny Spirit Reiki», and ahead of every other practitioner for «LaHoChi Charleville-Mézières»."),
      links: `<a class="more" href="https://fannyspirit.fr" target="_blank" rel="noopener">${t("Voir le site", "Visit")} fannyspirit.fr</a> <a class="more" href="https://fannyspirit.fr/lahochi-charleville-mezieres" target="_blank" rel="noopener">${t("Voir la page LaHoChi", "See the LaHoChi page")}</a>`,
      cta: t("Vous proposez des soins ou du bien-être sur rendez-vous ?", "Do you offer treatments or wellbeing sessions by appointment?"),
      ctaSub: t("Appelez-moi 15 minutes, c'est gratuit et sans engagement. Je regarde votre site ou votre projet et je vous dis ce que je ferais à votre place.", "Give me 15 minutes on the phone, free and with no commitment. I'll look at your website or your project and tell you what I'd do in your place."),
      ld: { "@type": "Person", name: "Fanny", url: "https://fannyspirit.fr" },
      crumb: "Fanny Spirit", date: "2026-12-05",
    },
    le55: {
      name: "Le 55 Brasserie", host: "le55sedan.fr", site: "https://le55sedan.fr",
      hero: "/assets/shots/le55-1-moments.jpg", pic2: "/assets/shots/le55.jpg", phone: "/assets/shots/le55-telephone.jpg", color: "#0d0f12",
      title: t("Le 55 Brasserie : le site d'une brasserie face à la gare de Sedan | Jimmy Bomy", "Le 55 Brasserie: the website of a brasserie opposite Sedan station | Jimmy Bomy"),
      desc: t(
        "Le site du 55, brasserie, bar et restaurant en face de la gare de Sedan, conçu par Jimmy Bomy : carte modifiable par le restaurant, horaires, menu du réveillon et bouton pour appeler et réserver. En ligne en moins de 2 semaines.",
        "The website of Le 55, a brasserie, bar and restaurant opposite Sedan station, built by Jimmy Bomy: a menu the restaurant edits itself, opening hours, the New Year's Eve menu and a button to call and book. Live in under 2 weeks."
      ),
      h1: t("Le 55 Brasserie : un site fait pour être appelé, à Sedan", "Le 55 Brasserie: a website made to be called, in Sedan"),
      lede: t(
        "Le 55 est une brasserie, un bar et un restaurant installé en face de la gare de Sedan. Il lui fallait un site qui donne envie de pousser la porte et qui fasse décrocher le téléphone. Je l'ai conçu et développé sur mesure, en noir et doré, et il était en ligne en moins de deux semaines après notre premier appel.",
        "Le 55 is a brasserie, bar and restaurant opposite Sedan station. It needed a website that makes people want to walk in and pick up the phone. I designed and built it from scratch, in black and gold, and it was live in under two weeks after our first call."
      ),
      heroAlt: t("Section « Une adresse, quatre moments » du site du 55 : quatre cartes avec une photo de petit-déjeuner, de déjeuner, de pause gourmande et de dîner, et leurs horaires", "The «One address, four moments» section of the Le 55 website: four cards with a photo of breakfast, lunch, an afternoon treat and dinner, and their hours"),
      pic2Alt: t("Page d'accueil du site du 55 : le titre « Brasserie face à la gare de Sedan » en lettres crème sur fond sombre, avec le bouton doré « Appeler pour réserver »", "Home page of the Le 55 website: the title «Brasserie opposite Sedan station» in cream letters on a dark background, with the gold «Call to book» button"),
      phoneAlt: t("Le site du 55 sur téléphone : le titre, le bouton « Appeler pour réserver », l'adresse et, en bas, les boutons Itinéraire et Appeler", "The Le 55 website on a phone: the title, the «Call to book» button, the address and, at the bottom, the Directions and Call buttons"),
      body: t(`
      <h2>Ce que le site doit faire</h2>
      <p>Les gens qui cherchent le 55 veulent savoir trois choses : est-ce ouvert maintenant, qu'est-ce qu'on y mange, et comment réserver. Beaucoup sont sur leur téléphone. Le site répond à ces trois questions dès l'écran d'accueil.</p>
      <h2>Ce que j'ai fait</h2>
      <p>Le site est sur mesure, noir, crème et doré, avec une vidéo de la salle en fond sur ordinateur. Un bandeau indique tout de suite si le restaurant est ouvert ou fermé, et à quelle heure il ouvre. La carte complète a sa page, les horaires sont donnés jour par jour avec les fermetures exceptionnelles, et une page présente le dîner du réveillon du 31 décembre. Une galerie réunit les photos et les vidéos.</p>
      <p>Le restaurant modifie sa carte, ses horaires et ses fermetures tout seul depuis un espace d'administration, sans me rappeler. Le statut ouvert ou fermé et le numéro de téléphone affiché changent selon l'heure. Le bouton « Appeler pour réserver » est sur toutes les pages, et sur téléphone il reste fixé en bas de l'écran à côté de « Itinéraire ».</p>
      <h2>Un choix : le téléphone plutôt que la réservation en ligne</h2>
      <p>Le site ne propose pas de réservation en ligne : à la demande du client, elle est remplacée par le téléphone. Le site est donc construit autour de l'appel, pas d'un formulaire de plus.</p>
      <h2>Sous le capot</h2>
      <p>Le site est écrit en PHP 8 et MySQL, sans framework, et hébergé chez HostMyServers avec Plesk. Le code est dans un dépôt GitHub privé et se déploie tout seul à chaque modification. Il est servi en HTTPS avec HSTS et une politique de sécurité des contenus (CSP), et ses fichiers sont versionnés pour que les changements s'affichent tout de suite. Les moteurs de recherche lisent des données structurées (restaurant, horaires, adresse) et un sitemap. Les titres sont en Marcellus et le texte en Jost.</p>`,
      `
      <h2>What the website has to do</h2>
      <p>People looking for Le 55 want to know three things: is it open right now, what can you eat there, and how to book. Many are on their phone. The website answers those three questions on the first screen.</p>
      <h2>What I did</h2>
      <p>The website is built from scratch, in black, cream and gold, with a video of the dining room playing in the background on a computer. A banner says straight away whether the restaurant is open or closed, and when it opens. The full menu has its own page, opening hours are listed day by day with exceptional closures, and one page presents the New Year's Eve dinner on 31 December. A gallery gathers the photos and videos.</p>
      <p>The restaurant edits its menu, hours and closures by itself from an admin area, without calling me. The open or closed status and the phone number shown change with the time. The «Call to book» button is on every page, and on a phone it stays fixed at the bottom of the screen next to «Directions».</p>
      <h2>A choice: the phone rather than online booking</h2>
      <p>The website has no online booking: at the client's request, it is replaced by the phone. So the website is built around the call, not around one more form.</p>
      <h2>Under the hood</h2>
      <p>The website is written in PHP 8 and MySQL, without a framework, and hosted at HostMyServers with Plesk. The code lives in a private GitHub repository and deploys by itself on every change. It is served over HTTPS with HSTS and a content security policy (CSP), and its files are versioned so that changes show up straight away. Search engines read structured data (restaurant, hours, address) and a sitemap. Headings are set in Marcellus and body text in Jost.</p>`),
      result: t("Le site du 55 est en ligne sur le55sedan.fr depuis décembre 2026, moins de deux semaines après l'appel. Un site rapide, simple et fait pour être appelé : le client modifie sa carte seul, et le numéro de réservation change selon l'ouverture.", "The Le 55 website has been live at le55sedan.fr since December 2026, less than two weeks after the call. A fast, simple website made to be called: the client edits its menu alone, and the booking number changes with the opening hours."),
      note: t("Le site vient d'ouvrir : je regarderai sa place sur Google dans quelques semaines, et je l'ajouterai ici seulement si je peux la vérifier.", "The website has just opened: I will look at its place on Google in a few weeks, and I will add it here only if I can check it."),
      links: `<a class="more" href="https://le55sedan.fr" target="_blank" rel="noopener">${t("Voir le site", "Visit")} le55sedan.fr</a> <a class="more" href="https://le55sedan.fr/carte" target="_blank" rel="noopener">${t("Voir la carte", "See the menu")}</a>`,
      cta: t("Vous tenez un restaurant, un bar ou un commerce où l'on réserve par téléphone ?", "Do you run a restaurant, a bar or a shop where people book by phone?"),
      ctaSub: t("Appelez-moi 15 minutes, c'est gratuit et sans engagement. Je regarde ce que vous avez aujourd'hui et je vous dis ce que je ferais à votre place.", "Give me 15 minutes on the phone, free and with no commitment. I'll look at what you have today and tell you what I'd do in your place."),
      ld: { "@type": "Restaurant", name: "Le 55 Brasserie", url: "https://le55sedan.fr" },
      crumb: "Le 55 Brasserie", date: "2026-12-06",
    },
  }[id];

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", "@id": url + "#etude", headline: C.h1, description: C.desc, inLanguage: L, url,
        image: "https://jimmybomy.fr" + C.hero, datePublished: C.date, author: { "@id": "https://jimmybomy.fr/#jimmy" }, publisher: { "@id": "https://jimmybomy.fr/#jimmy" },
        about: { "@type": "Organization", name: C.name, url: C.site } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: t("Accueil", "Home"), item: "https://jimmybomy.fr" + home },
        { "@type": "ListItem", position: 2, name: t("Réalisations", "Work"), item: "https://jimmybomy.fr" + home + "#projets" },
        { "@type": "ListItem", position: 3, name: C.crumb, item: url } ] },
      { "@type": "Person", "@id": "https://jimmybomy.fr/#jimmy", name: "Jimmy Bomy", jobTitle: JOB(t), url: "https://jimmybomy.fr/" },
    ],
  };
  const frUrl = "https://jimmybomy.fr" + clientUrl(id, "fr"), enUrl = "https://jimmybomy.fr" + clientUrl(id, "en");

  return `<!DOCTYPE html>
<!-- Généré par tools/build-vitrine.mjs, ne pas modifier à la main. -->
<html lang="${L}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${C.title}</title>
<meta name="description" content="${C.desc}" />
<meta name="robots" content="index,follow" />
<meta name="author" content="Jimmy Bomy" />
<meta name="theme-color" content="#070818" />
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="fr" href="${frUrl}" />
<link rel="alternate" hreflang="en" href="${enUrl}" />
<link rel="alternate" hreflang="x-default" href="${frUrl}" />
<meta property="og:type" content="article" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${C.title}" />
<meta property="og:description" content="${C.desc}" />
<meta property="og:image" content="https://jimmybomy.fr${C.hero}" />
<meta property="og:image:width" content="1280" />
<meta property="og:image:height" content="800" />
<meta property="og:locale" content="${t("fr_FR", "en_GB")}" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/icon-192.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script src="/assets/js/langue.js?v=1"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:opsz,wght@14..32,400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/vitrine.css?v=${V}" />
<script src="/assets/js/acces.js?v=2"></script>
</head>
<body>
<a class="skip" href="#contenu">${t("Aller au contenu", "Skip to content")}</a>

${head}

<main id="contenu" class="study">
  <article>
    <header class="wrap study-top">
      <p class="crumb"><a href="${home}#projets">${t("Retour aux réalisations", "Back to my work")}</a></p>
      <h1>${C.h1}</h1>
      <p class="lede">${C.lede}</p>
      <figure class="frame study-hero"><div class="frame-bar"><span class="frame-url">${C.host}</span></div><img src="${C.hero}" alt="${C.heroAlt}" width="1280" height="800" fetchpriority="high" decoding="async"></figure>
    </header>

    <div class="wrap study-body">${C.body}
      <figure class="study-pic frame"><div class="frame-bar"><span class="frame-url">${C.host}</span></div>${shot(C.pic2, C.pic2Alt, 960, 600)}</figure>

      <h2>${t("Le résultat", "The result")}</h2>
      <div class="study-split">
        <div>
          <p class="proof">${C.result}${C.note ? "" : " " + checked}</p>
          <p>${C.note || t("C'est un constat fait sur Google à une date précise, pas une promesse : les résultats bougent, et je les revérifie de temps en temps.", "This is what Google showed on a given date, not a promise: results move, and I check them again from time to time.")}</p>
          <p class="study-link">${C.links}</p>
        </div>
        <figure class="device" style="--ecran:${C.color}">${shot(C.phone, C.phoneAlt, 600, 1298)}</figure>
      </div>
    </div>
  </article>

  <section class="sec contact" id="contact" aria-labelledby="h-contact">
    <div class="wrap">
      <h2 id="h-contact">${C.cta}</h2>
      <p class="sub">${C.ctaSub}</p>
      <div class="direct">
        <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
        <a class="line" href="tel:${TEL}">${ic.phone}<span>${PHONE}</span></a>
      </div>
    </div>
  </section>
</main>

${foot}

<script src="/assets/js/vitrine.js?v=${V}"></script>
</body>
</html>
`;
}

// Page « Création de site internet à Sedan » : /creation-site-internet-sedan/ et /en/creation-site-internet-sedan/.
// Même chemin en anglais sous /en/ (la redirection de langue ajoute ou retire /en). Une seule page locale, écrite à la main, avec les clients déjà en ligne. Pas de série de pages par ville.

function sedanPage(L) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const home = en ? "/en/" : "/";
  const path = SEDAN[L];
  const url = "https://jimmybomy.fr" + path;
  const wa = waLink(L);
  const { head, foot } = chrome(L, home);
  const pic = (src, host, alt) => `<figure class="study-pic frame"><div class="frame-bar"><span class="frame-url">${host}</span></div><img src="${src}" alt="${alt}" width="960" height="600" loading="lazy" decoding="async"></figure>`;
  const study = en ? "/en/realisations/amitie-artisan/" : "/realisations/amitie-artisan/";

  const title = t("Création de site internet à Sedan | Jimmy Bomy, développeur web", "Website design in Sedan, Ardennes | Jimmy Bomy, web developer");
  const desc = t(
    "Jimmy Bomy, développeur web indépendant à Sedan, crée les sites internet des commerces, artisans et indépendants des Ardennes. Déjà en ligne : DJ Tony à Sedan, Fanny Spirit à Charleville. Appel gratuit de 15 min, devis sur mesure.",
    "Jimmy Bomy, freelance web developer in Sedan, France, builds websites for shops, craftspeople and independent businesses in the Ardennes. Already live: DJ Tony in Sedan, Fanny Spirit in Charleville. Free 15-minute call, tailored quote."
  );
  const faq = [
    [t("Combien coûte la création d'un site internet à Sedan ?", "How much does a website cost in Sedan?"),
     t("Je n'affiche pas de prix, parce que chaque site est différent : une page pour un artisan et un site avec réservation ne demandent pas le même travail. Après notre appel gratuit de 15 minutes, je vous envoie un devis sur mesure, et vous connaissez le montant exact avant que je commence.",
       "I don't list prices, because every website is different: a single page for a craftsperson and a site with bookings don't take the same work. After our free 15-minute call, I send you a tailored quote, and you know the exact amount before I start.")],
    [t("En combien de temps mon site est-il en ligne ?", "How long until my website is live?"),
     t("Pour un site vitrine, comptez 2 à 3 semaines à partir du moment où j'ai vos textes et vos photos. Le devis arrive sous 48 h après notre appel, la maquette en une semaine, et la date de mise en ligne est écrite dans le devis.",
       "For a showcase website, allow 2 to 3 weeks from the moment I have your texts and photos. The quote arrives within 48 hours of our call, the mock-up within a week, and the launch date is written in the quote.")],
    [t("Vous déplacez-vous à Sedan et à Charleville-Mézières ?", "Do you come to Sedan and Charleville-Mézières?"),
     t("Oui, j'habite à Sedan et je me déplace gratuitement à Sedan, Charleville-Mézières et alentours pour voir votre commerce et parler de votre site. Pour le reste de la France, tout se fait très bien par téléphone, WhatsApp ou visio.",
       "Yes, I live in Sedan and I travel for free in Sedan, Charleville-Mézières and nearby to see your business and talk about your website. For the rest of France, everything works fine by phone, WhatsApp or video call.")],
    [t("Mon site sortira-t-il sur Google quand on cherche à Sedan ?", "Will my website show up on Google when people search in Sedan?"),
     t("Chaque page dit clairement ce que vous faites et dans quelle ville, pour que Google la montre aux gens qui cherchent près de chez vous. Je relie aussi le site à votre fiche Google, celle qui s'affiche sur Maps avec vos horaires et vos avis. Personne ne peut promettre honnêtement la première place, mais un site bien fait vous donne une bonne longueur d'avance.",
       "Every page says clearly what you do and in which town, so that Google shows it to people searching nearby. I also link the site to your Google Business Profile, the one that shows on Maps with your opening hours and reviews. Nobody can honestly promise the top spot, but a well-built site gives you a real head start.")],
    [t("Comment se passe le paiement ?", "How does payment work?"),
     t("En deux fois : 30 % à la signature du devis, puis 70 % à la mise en ligne, quand le site vous plaît. Je suis entrepreneur individuel, TVA non applicable, donc le montant du devis est celui que vous payez.",
       "In two instalments: 30% when you sign the quote, then 70% when the site goes live and you're happy with it. I'm a registered sole trader not subject to VAT, so the amount on the quote is what you pay.")],
    [t("Et une fois le site en ligne ?", "And once the website is live?"),
     t("Le site et le nom de domaine sont à votre nom, et je vous remets les fichiers et les accès. Si vous voulez, je m'occupe ensuite des mises à jour, des sauvegardes et des petites retouches au mois, sans engagement longue durée.",
       "The website and the domain name are in your name, and I hand over the files and access. If you want, I then take care of updates, backups and small edits month by month, with no long-term commitment.")],
  ];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "FAQPage", "@id": url + "#questions", inLanguage: L,
        mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      { "@type": "WebPage", "@id": url + "#page", url, name: title, description: desc, inLanguage: L, isPartOf: { "@id": "https://jimmybomy.fr/#site" }, about: { "@id": url + "#offre" } },
      { "@type": "Service", "@id": url + "#offre", name: t("Création de site internet à Sedan", "Website design in Sedan"), serviceType: t("Création de site internet", "Website design and development"), url,
        provider: { "@id": "https://jimmybomy.fr/#service" },
        areaServed: [{ "@type": "City", name: "Sedan" }, { "@type": "City", name: "Charleville-Mézières" }, { "@type": "AdministrativeArea", name: "Ardennes" }] },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: t("Accueil", "Home"), item: "https://jimmybomy.fr" + home },
        { "@type": "ListItem", position: 2, name: t("Création de site internet à Sedan", "Website design in Sedan"), item: url } ] },
      { "@type": "ProfessionalService", "@id": "https://jimmybomy.fr/#service", name: t("Jimmy Bomy, création de sites internet", "Jimmy Bomy, websites"), url: "https://jimmybomy.fr/", hasMap: MAP },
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
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="fr" href="https://jimmybomy.fr${SEDAN.fr}" />
<link rel="alternate" hreflang="en" href="https://jimmybomy.fr${SEDAN.en}" />
<link rel="alternate" hreflang="x-default" href="https://jimmybomy.fr${SEDAN.fr}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${desc}" />
<meta property="og:image" content="https://jimmybomy.fr/og.png?v=3" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="${t("fr_FR", "en_GB")}" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/icon-192.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script src="/assets/js/langue.js?v=1"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:opsz,wght@14..32,400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/vitrine.css?v=${V}" />
<script src="/assets/js/acces.js?v=2"></script>
</head>
<body>
<a class="skip" href="#contenu">${t("Aller au contenu", "Skip to content")}</a>

${head}

<main id="contenu" class="study">
  <article>
    <header class="wrap study-top">
      <p class="crumb"><a href="${home}">${t("Retour à l'accueil", "Back to the home page")}</a></p>
      <h1>${t("Création de site internet à Sedan", "Website design in Sedan, Ardennes")}</h1>
      <p class="lede">${t(
        "Je m'appelle Jimmy Bomy, je suis développeur web indépendant et j'habite à Sedan. Je crée les sites des commerces, artisans et indépendants du Sedanais et du reste des Ardennes, et je m'occupe de tout, de la maquette à la mise en ligne, puis du suivi.",
        "I'm Jimmy Bomy, a freelance web developer, and I live in Sedan, in the French Ardennes. I build websites for shops, craftspeople and independent businesses around Sedan and across the Ardennes, and I take care of everything, from the mock-up to going live, and the follow-up after that."
      )}</p>
      <div class="ctas">
        <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
        <a class="line" href="tel:${TEL}">${ic.phone}<span>${PHONE}</span></a>
      </div>
    </header>

    <div class="wrap study-body">
      <h2>${t("Un développeur web à Sedan, que vous pouvez rencontrer", "A web developer in Sedan you can actually meet")}</h2>
      <p>${t(
        "Quand on cherche quelqu'un pour faire son site, on tombe vite sur des plateformes en ligne ou des agences qu'on ne verra jamais. Moi, je suis à Sedan. On peut se voir dans votre boutique ou autour d'un café, je regarde comment vous travaillez, et une fois le site en ligne, vous savez qui appeler.",
        "When you look for someone to build your website, you quickly end up with online platforms or agencies you'll never meet. I'm in Sedan. We can meet in your shop or over a coffee, I look at how you work, and once the site is live, you know who to call."
      )}</p>
      <p>${t(
        "J'habite à Sedan et je me déplace gratuitement à Sedan, Charleville-Mézières et alentours. Pour un rendez-vous, on trouve une date qui vous arrange.",
        "I live in Sedan and I travel for free in Sedan, Charleville-Mézières and nearby. For a meeting, we find a date that suits you."
      )}</p>

      <h2>${t("Des sites internet réalisés dans les Ardennes, déjà en ligne", "Websites built in the Ardennes, already live")}</h2>
      <h3>${t("DJ Tony, DJ à Sedan", "DJ Tony, a DJ in Sedan")}</h3>
      <p>${t(
        "Tony Bedja anime des mariages, des anniversaires, des soirées en bar, des soirées orientales et des garden parties, à Sedan et dans tout le Grand Est. Son site montre ses soirées et ses photos, a une page à part pour les mariages à Sedan, et on le réserve en un clic.",
        "Tony Bedja plays weddings, birthdays, bar nights, oriental parties and garden parties, in Sedan and all over the Grand Est region. His website shows his events and photos, has its own page for weddings in Sedan, and you can book him in one click."
      )}</p>
      ${pic("/assets/shots/tonybedja.jpg", "djtonybedja.fr", t("Page d'accueil du site de DJ Tony : son nom en grand à côté d'une photo de lui derrière ses platines", "Home page of DJ Tony's website: his name in large letters next to a photo of him at his decks"))}
      <p class="study-link"><a class="more" href="${clientUrl("tonybedja", L)}">${t("Lire l'étude de cas", "Read the case study")}</a> <a class="more" href="https://djtonybedja.fr" target="_blank" rel="noopener">${t("Voir le site", "Visit")} djtonybedja.fr</a></p>

      <h3>${t("Fanny Spirit, Reiki à Charleville-Mézières", "Fanny Spirit, Reiki in Charleville-Mézières")}</h3>
      <p>${t(
        "Fanny est praticienne Reiki et LaHoChi à Charleville-Mézières. Son site pose une ambiance douce, présente ses soins au cabinet et à distance, ses tarifs et son chèque cadeau, et permet de prendre rendez-vous.",
        "Fanny is a Reiki and LaHoChi practitioner in Charleville-Mézières. Her website sets a calm mood, presents her treatments in person and remote, her prices and gift vouchers, and lets people book an appointment."
      )}</p>
      ${pic("/assets/shots/fannyspirit.jpg", "fannyspirit.fr", t("Page d'accueil du site Fanny Spirit : un fond étoilé violet et le titre des soins Reiki et LaHoChi", "Home page of the Fanny Spirit website: a starry purple background and the title of the Reiki and LaHoChi treatments"))}
      <p class="study-link"><a class="more" href="${clientUrl("fannyspirit", L)}">${t("Lire l'étude de cas", "Read the case study")}</a> <a class="more" href="https://fannyspirit.fr" target="_blank" rel="noopener">${t("Voir le site", "Visit")} fannyspirit.fr</a></p>

      <h3>${t("Le 55 Brasserie, face à la gare de Sedan", "Le 55 Brasserie, opposite Sedan station")}</h3>
      <p>${t(
        "Le 55 est une brasserie, un bar et un restaurant en face de la gare de Sedan. Son site noir et doré affiche s'il est ouvert, laisse le restaurant modifier sa carte seul et met un bouton pour appeler et réserver sur chaque page.",
        "Le 55 is a brasserie, bar and restaurant opposite Sedan station. Its black and gold website shows whether it is open, lets the restaurant edit its menu itself and puts a button to call and book on every page."
      )}</p>
      ${pic("/assets/shots/le55.jpg", "le55sedan.fr", t("Page d'accueil du site du 55 : le titre « Brasserie face à la gare de Sedan » en lettres crème sur fond sombre, avec le bouton doré « Appeler pour réserver »", "Home page of the Le 55 website: the title «Brasserie opposite Sedan station» in cream letters on a dark background, with the gold «Call to book» button"))}
      <p class="study-link"><a class="more" href="${clientUrl("le55", L)}">${t("Lire l'étude de cas", "Read the case study")}</a> <a class="more" href="https://le55sedan.fr" target="_blank" rel="noopener">${t("Voir le site", "Visit")} le55sedan.fr</a></p>

      <h3>Amitié Artisan</h3>
      <p>${t(
        "Amitié Artisan met en relation le public avec des artisans, des producteurs, des commerçants et des restaurants. J'ai repris le projet en août 2026, alors qu'il était à l'arrêt : j'ai remis en ligne et sécurisé le site, l'API et les applications iOS et Android, puis refait l'identité visuelle.",
        "Amitié Artisan connects people with craftspeople, producers, shops and restaurants. I took over the project in August 2026, when it had come to a standstill: I brought the website, the API and the iOS and Android apps back online and secured them, then redid the visual identity."
      )}</p>
      <figure class="quote study-quote">
        <blockquote><p>${t("« Les commerçants à qui je l'ai montrée ont adoré. C'est du bon travail, Amitié Artisan reprend vie. »", "“The shopkeepers I showed it to loved it. It's good work, Amitié Artisan is coming back to life.”")}</p></blockquote>
        <figcaption><b>Christophe</b>, ${t("président d'Amitié Artisan", "chairman of Amitié Artisan")}</figcaption>
      </figure>
      <p class="study-link"><a class="more" href="${study}">${t("Lire comment j'ai repris le projet", "Read how I took over the project")}</a></p>

      <h2>${t("Création, refonte et suivi de site internet pour commerces et artisans", "Website creation, redesign and upkeep for shops and craftspeople")}</h2>
      <p>${t(
        "Un site vitrine qui dit qui vous êtes, ce que vous proposez, vos horaires, vos photos et comment venir. Si vous en avez besoin, j'ajoute la prise de rendez-vous, la réservation ou le click & collect.",
        "A showcase website that says who you are, what you offer, your opening hours, your photos and how to find you. If you need it, I add appointments, bookings or click & collect."
      )}</p>
      <p>${t(
        "Une refonte, si votre site actuel a vieilli, est lent ou se lit mal sur téléphone. Je garde ce qui marche et je reprends le reste.",
        "A redesign, if your current website looks dated, is slow or hard to read on a phone. I keep what works and rework the rest."
      )}</p>
      <p>${t(
        "Toute la partie technique : nom de domaine, hébergement, adresse e-mail. Le site et le domaine sont à votre nom. Ensuite, si vous voulez, je m'occupe des mises à jour et des petites retouches au mois, sans engagement longue durée.",
        "All the technical side: domain name, hosting, email address. The website and the domain are in your name. After that, if you want, I handle updates and small edits month by month, with no long-term commitment."
      )}</p>

      <h2>${t("Référencement local à Sedan : être trouvé sur Google et Google Maps", "Local SEO in Sedan: getting found on Google and Google Maps")}</h2>
      <p>${t(
        "Un beau site ne sert pas à grand-chose si personne ne le trouve. Chaque page que je fais dit clairement ce que vous faites et où vous êtes, pour que Google la montre aux gens qui cherchent près de chez vous. Je relie aussi votre site à votre fiche Google, celle qui s'affiche sur Maps avec vos horaires et vos avis.",
        "A good-looking website isn't worth much if nobody finds it. Every page I build says clearly what you do and where you are, so that Google shows it to people searching nearby. I also link your website to your Google Business Profile, the one that shows on Maps with your opening hours and reviews."
      )}</p>
      <p>${t(
        `Vous pouvez voir ma propre fiche et les avis de mes clients <a href="${MAP}" target="_blank" rel="noopener">sur Google Maps</a>. Si vous avez travaillé avec moi, vous pouvez aussi <a href="https://g.page/r/CUpJX0wrdRRTECE/review" target="_blank" rel="noopener">laisser un avis</a>.`,
        `You can see my own profile and my clients' reviews <a href="${MAP}" target="_blank" rel="noopener">on Google Maps</a>. If you've worked with me, you can also <a href="https://g.page/r/CUpJX0wrdRRTECE/review" target="_blank" rel="noopener">leave a review</a>.`
      )}</p>

      <h2>${t("De l'appel gratuit à la mise en ligne de votre site, étape par étape", "From the free call to your website going live, step by step")}</h2>
      <p>${t(
        "Tout commence par un appel gratuit de 15 minutes, par téléphone ou sur WhatsApp, où vous me parlez de votre activité. Je vous montre ensuite une maquette de votre site avec un devis sur mesure, et vous décidez si on continue. On ajuste ensemble jusqu'à ce que le site vous plaise, puis je le mets en ligne.",
        "It all starts with a free 15-minute call, by phone or on WhatsApp, where you tell me about your business. I then show you a mock-up of your website with a tailored quote, and you decide whether we go ahead. We fine-tune it together until you're happy, then I put it online."
      )}</p>
      <p>${t(
        "Je n'affiche pas de prix, parce que chaque projet est différent : vous connaissez le montant exact avant que je commence. Le paiement se fait en deux fois, 30 % à la signature du devis et 70 % à la mise en ligne.",
        "I don't list prices, because every project is different: you know the exact amount before I start. You pay in two instalments, 30% when you sign the quote and 70% when the site goes live."
      )}</p>

      <h2 id="questions">${t("Questions fréquentes sur la création de site internet à Sedan", "Frequently asked questions about website design in Sedan")}</h2>
      <div class="faq">
        ${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("\n        ")}
      </div>
    </div>
  </article>

  <section class="sec contact" id="contact" aria-labelledby="h-contact">
    <div class="wrap">
      <h2 id="h-contact">${t("Vous avez un commerce à Sedan ou dans les Ardennes ?", "Do you run a business in Sedan or the Ardennes?")}</h2>
      <p class="sub">${t("Appelez-moi 15 minutes, c'est gratuit et sans engagement. Vous m'expliquez votre activité, je vous dis ce que je ferais à votre place.", "Give me 15 minutes on the phone, free and with no commitment. You tell me about your business, I tell you what I'd do in your place.")}</p>
      <div class="direct">
        <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
        <a class="line" href="tel:${TEL}">${ic.phone}<span>${PHONE}</span></a>
        <!--email_off--><a class="line" href="mailto:${EMAIL}">${ic.mail}<span>${EMAIL}</span></a><!--/email_off-->
      </div>
    </div>
  </section>
</main>

${foot}

<script src="/assets/js/vitrine.js?v=${V}"></script>
</body>
</html>
`;
}

// Pages par métier, pour toute la France : /creation-site-internet-dj/ et /creation-site-internet-artisan/ (et /en/).
// Une page par métier où un vrai client sert de preuve. Une nouvelle page seulement quand un client d'un autre métier est en ligne.
export const METIERS = {
  dj: { fr: "/creation-site-internet-dj/", en: "/en/creation-site-internet-dj/" },
  artisan: { fr: "/creation-site-internet-artisan/", en: "/en/creation-site-internet-artisan/" },
};

function metierData(id, t, L) {
  const study = L === "en" ? "/en/realisations/amitie-artisan/" : "/realisations/amitie-artisan/";
  const pic = (src, host, alt, w = 960, h = 600) => `<figure class="study-pic frame"><div class="frame-bar"><span class="frame-url">${host}</span></div><img src="${src}" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async"></figure>`;
  const checked = `<span class="proof-date">${t("Vérifié sur Google le 2 décembre 2026.", "Checked on Google on 2 December 2026.")}</span>`;
  if (id === "dj") return {
    title: t("Création de site internet pour DJ et animateurs | Jimmy Bomy", "Websites for DJs and entertainers in France | Jimmy Bomy"),
    desc: t(
      "Un site pour DJ et animateurs, partout en France : vos soirées en photos et vidéos, vos dates, une page mariages et la réservation en un clic. Exemple : DJ Tony. Appel gratuit de 15 min.",
      "A website for DJs and entertainers anywhere in France: your events in photos and videos, your dates, a weddings page and one-click booking. Example: DJ Tony. Free 15-minute call."
    ),
    name: t("Création de site internet pour DJ et animateurs", "Websites for DJs and entertainers"),
    service: t("Création de site internet pour DJ", "Website design for DJs"),
    h1: t("Un site internet pour les DJ et les animateurs", "A website for DJs and entertainers"),
    lede: t(
      "Je m'appelle Jimmy Bomy, je suis développeur web indépendant. J'ai fait le site de DJ Tony, DJ à Sedan, et je crée des sites pour les DJ et les animateurs de toute la France, entièrement à distance si vous êtes loin des Ardennes.",
      "I'm Jimmy Bomy, a freelance web developer in France. I built the website of DJ Tony, a DJ in Sedan, and I build websites for DJs and entertainers all over France, fully remotely if you're far from the Ardennes."
    ),
    body: `<h2>${t("Ce qu'un DJ attend de son site", "What a DJ needs from a website")}</h2>
      <p>${t(
        "Qu'on le réserve, avant tout. Les gens qui cherchent un DJ veulent savoir si vous êtes libre à leur date. Le bouton de réservation est visible sur chaque page et ouvre WhatsApp ou un appel, avec la date et le lieu de la fête à indiquer.",
        "Getting booked, above all. People looking for a DJ want to know if you're free on their date. The booking button is on every page and opens WhatsApp or a phone call, asking for the date and place of the party."
      )}</p>
      <p>${t(
        "Montrer l'ambiance. Rien ne vend mieux une soirée qu'une piste pleine : vos photos et de courtes vidéos de vraies soirées, préparées pour s'afficher vite sur téléphone.",
        "Showing the atmosphere. Nothing sells a night better than a packed dance floor: your photos and short videos from real events, prepared to load fast on a phone."
      )}</p>
      <p>${t(
        "Une page à part pour ce qui vous fait le plus travailler, souvent les mariages. C'est elle que les futurs mariés trouvent sur Google quand ils cherchent un DJ près de chez eux.",
        "A page of its own for what brings you the most work, often weddings. That's the page couples find on Google when they look for a DJ near them."
      )}</p>
      <p>${t(
        "Des dates à jour, sans passer par moi. Un petit espace d'administration vous permet d'ajouter vos prochaines soirées, vos photos et vos vidéos vous-même.",
        "Dates you keep up to date yourself. A small admin area lets you add your upcoming events, photos and videos without going through me."
      )}</p>
      <p>${t(
        "Être trouvé là où vous jouez. Votre ville et les départements où vous vous déplacez sont écrits clairement, pour que Google vous montre aux bonnes personnes.",
        "Getting found where you play. Your town and the areas you travel to are written clearly, so Google shows you to the right people."
      )}</p>

      <h2>${t("Exemple : le site de DJ Tony", "Example: DJ Tony's website")}</h2>
      <p>${t(
        "Tony Bedja est DJ à Sedan, dans les Ardennes. Il joue dans des bars, anime des mariages, des anniversaires et des garden parties, et se déplace dans tout le Grand Est. Son site montre ses soirées en vidéo, ses photos et ses prochaines dates, a une page à part pour les mariages, et on le réserve sur WhatsApp en donnant la date et l'adresse de la fête.",
        "Tony Bedja is a DJ in Sedan, in the French Ardennes. He plays bars, weddings, birthdays and garden parties, and travels all over the Grand Est region. His website shows his events on video, his photos and his upcoming dates, has its own page for weddings, and you book him on WhatsApp by giving the date and address of the party."
      )}</p>
      ${pic("/assets/shots/tonybedja.jpg", "djtonybedja.fr", t("Page d'accueil du site de DJ Tony : son nom en grand à côté d'une photo de lui derrière ses platines", "Home page of DJ Tony's website: his name in large letters next to a photo of him at his decks"))}
      <p class="proof study-link">${t("Quand on cherche « DJ Tony Bedja » sur Google, son site sort en premier.", "Search «DJ Tony Bedja» on Google and his website comes up first.")} ${checked}</p>
      <p class="study-link"><a class="more" href="${clientUrl("tonybedja", L)}">${t("Lire l'étude de cas", "Read the case study")}</a> <a class="more" href="https://djtonybedja.fr" target="_blank" rel="noopener">${t("Voir le site", "Visit")} djtonybedja.fr</a></p>`,
    faq: [
      [t("Je peux mettre mes dates et mes photos à jour moi-même ?", "Can I update my dates and photos myself?"),
       t("Oui. Votre site peut avoir un petit espace d'administration où vous ajoutez vos prochaines dates, vos photos et vos vidéos, sans toucher au code et sans passer par moi. C'est ce qu'a DJ Tony.",
         "Yes. Your website can have a small admin area where you add your upcoming dates, photos and videos, without touching any code and without going through me. That's what DJ Tony has.")],
      [t("Mes vidéos vont ralentir le site ?", "Will my videos slow the site down?"),
       t("Non. Je les raccourcis en extraits de quelques secondes et je les allège, et elles ne se chargent que quand on appuie sur lecture. La page reste rapide sur téléphone.",
         "No. I cut them into clips of a few seconds and make them lighter, and they only load when someone presses play. The page stays fast on a phone.")],
      [t("Vous faites des sites de DJ hors des Ardennes ?", "Do you build DJ websites outside the Ardennes?"),
       t("Oui, partout en France. Tout se fait par téléphone, WhatsApp ou visio : pas besoin de se rencontrer pour que votre site soit en ligne.",
         "Yes, anywhere in France. Everything happens by phone, WhatsApp or video call: we don't need to meet for your website to go live.")],
      [t("Il me faut quoi pour commencer ?", "What do I need to get started?"),
       t("Vos meilleures photos et vidéos de soirées, ce que vous proposez et les endroits où vous vous déplacez. Le reste, on le voit pendant l'appel. Si vous avez déjà une page Facebook ou un nom de domaine, on part de là.",
         "Your best photos and videos from events, what you offer and where you travel to. We sort out the rest during the call. If you already have a Facebook page or a domain name, we start from there.")],
      [t("Combien coûte un site de DJ ?", "How much does a DJ website cost?"),
       t("Je n'affiche pas de prix, parce que chaque site est différent. Après l'appel gratuit de 15 minutes, je vous envoie un devis sur mesure, et vous connaissez le montant exact avant que je commence. Le paiement se fait en deux fois : 30 % à la signature, 70 % à la mise en ligne.",
         "I don't list prices, because every website is different. After the free 15-minute call, I send you a tailored quote, and you know the exact amount before I start. You pay in two instalments: 30% when you sign, 70% when the site goes live.")],
    ],
    cta: t("Vous êtes DJ ou animateur ?", "Are you a DJ or an entertainer?"),
    ctaSub: t("Appelez-moi 15 minutes, c'est gratuit et sans engagement. Vous me parlez de vos soirées, je vous dis ce que je mettrais sur votre site.", "Give me 15 minutes on the phone, free and with no commitment. You tell me about your events, I tell you what I'd put on your website."),
  };
  return {
    title: t("Création de site internet pour artisans et commerçants | Jimmy Bomy", "Websites for craftspeople and shops in France | Jimmy Bomy"),
    desc: t(
      "Un site pour artisans et commerçants, partout en France : horaires, photos, produits, demandes de devis et fiche Google. J'ai remis en route Amitié Artisan, 76 artisans et 2 183 produits.",
      "A website for craftspeople and shops anywhere in France: opening hours, photos, products, quote requests and Google profile. I got Amitié Artisan running again: 76 makers, 2,183 products."
    ),
    name: t("Création de site internet pour artisans et commerçants", "Websites for craftspeople and shops"),
    service: t("Création de site internet pour artisans et commerçants", "Website design for craftspeople and shops"),
    h1: t("Un site internet pour les artisans et les commerçants", "A website for craftspeople and shopkeepers"),
    lede: t(
      "Je m'appelle Jimmy Bomy, je suis développeur web indépendant. Depuis août 2026, je m'occupe d'Amitié Artisan, une plateforme où 76 artisans, producteurs et commerçants présentent 2 183 produits. Je crée aussi le site de votre atelier ou de votre boutique, où que vous soyez en France.",
      "I'm Jimmy Bomy, a freelance web developer in France. Since August 2026, I've been looking after Amitié Artisan, a platform where 76 craftspeople, producers and shops list 2,183 products. I also build the website for your workshop or your shop, wherever you are in France."
    ),
    body: `<h2>${t("Ce que vos clients cherchent sur votre site", "What your customers look for on your website")}</h2>
      <p>${t(
        "Savoir si vous êtes ouvert et où vous trouver. Vos horaires, votre adresse, un plan et un numéro qu'on appelle d'un seul doigt : c'est ce qu'on regarde en premier sur un téléphone.",
        "Whether you're open and where to find you. Your opening hours, your address, a map and a number you call with one tap: that's what people check first on a phone."
      )}</p>
      <p>${t(
        "Voir votre travail. Les photos de vos produits, de vos chantiers ou de votre boutique, les vraies, pas des images de banque qu'on retrouve partout.",
        "Seeing your work. Photos of your products, your jobs or your shop, real ones, not stock images that show up everywhere."
      )}</p>
      <p>${t(
        "Vous contacter sans effort. Une demande de devis pour un artisan, la commande ou le click & collect pour un commerce, seulement si vous en avez besoin.",
        "Getting in touch without effort. A quote request for a tradesperson, ordering or click & collect for a shop, only if you need it."
      )}</p>
      <p>${t(
        "Vous trouver sur Google. Votre métier et votre ville sont écrits là où Google les lit, et je relie le site à votre fiche Google, celle qui s'affiche sur Maps avec vos horaires et vos avis.",
        "Finding you on Google. Your trade and your town are written where Google reads them, and I link the site to your Google Business Profile, the one that shows on Maps with your hours and reviews."
      )}</p>
      <p>${t(
        "Des informations à jour. Une fermeture pour congés, de nouveaux produits, des horaires de fêtes : si vous le voulez, vous les changez vous-même.",
        "Up-to-date information. A holiday closure, new products, festive opening hours: if you want, you change them yourself."
      )}</p>

      <h2>${t("Ce que j'ai fait pour Amitié Artisan", "What I did for Amitié Artisan")}</h2>
      <p>${t(
        "Amitié Artisan met en relation le public avec des artisans, des producteurs, des commerçants et des restaurants, sur le web et dans des applications iOS et Android, en français, en anglais et en allemand. Quand je l'ai repris en août 2026, tout était à l'arrêt. J'ai remis en ligne et sécurisé le site, l'API et les applications, puis lancé une nouvelle identité qui parle tout de suite des métiers de bouche.",
        "Amitié Artisan connects people with craftspeople, producers, shops and restaurants, on the web and in iOS and Android apps, in French, English and German. When I took it over in August 2026, everything had stopped. I brought the website, the API and the apps back online and secured them, then launched a new identity that speaks straight away about food trades."
      )}</p>
      ${pic("/assets/shots/amitie-2-metiers.jpg", "amitie-artisan.fr", t("Page d'accueil d'Amitié Artisan : les métiers de bouche en pictogrammes (restaurants, boulangeries, boucheries, épiceries, fromageries, charcuteries) et une photo de mains qui pétrissent une pâte", "Amitié Artisan home page: food trades as pictograms (restaurants, bakeries, butchers, grocers, cheese shops, delis) and a photo of hands kneading dough"), 1280, 800)}
      <p class="proof study-link">${t("Aujourd'hui, 76 artisans y ont leur fiche et 2 183 produits sont en vente, sur le site et dans les applis. Sur téléphone, Google Lighthouse lui donne 100 en référencement.", "Today 76 makers have a listing there and 2,183 products are for sale, on the website and in the apps. On mobile, Google Lighthouse gives it 100 for SEO.")}</p>
      <figure class="quote study-quote">
        <blockquote><p>${t("« Les commerçants à qui je l'ai montrée ont adoré. C'est du bon travail, Amitié Artisan reprend vie. »", "“The shopkeepers I showed it to loved it. It's good work, Amitié Artisan is coming back to life.”")}</p></blockquote>
        <figcaption><b>Christophe</b>, ${t("président d'Amitié Artisan", "chairman of Amitié Artisan")}</figcaption>
      </figure>
      <p class="study-link"><a class="more" href="${study}">${t("Lire comment j'ai repris le projet", "Read how I took over the project")}</a></p>`,
    faq: [
      [t("Je n'ai pas de belles photos, c'est un problème ?", "I don't have good photos, is that a problem?"),
       t("Non. Des photos prises avec un téléphone récent, à la lumière du jour, suffisent souvent. Je vous dis lesquelles prendre pendant l'appel, puis je les recadre et je les allège pour le site.",
         "No. Photos taken with a recent phone in daylight are often enough. I tell you which ones to take during the call, then I crop them and make them lighter for the site.")],
      [t("Mon site peut prendre des commandes ou des demandes de devis ?", "Can my website take orders or quote requests?"),
       t("Oui, si vous en avez besoin : demande de devis, réservation ou click & collect. On en parle pendant l'appel, et ce qui est prévu est écrit dans le devis.",
         "Yes, if you need it: quote requests, bookings or click & collect. We talk about it during the call, and what's included is written in the quote.")],
      [t("J'ai déjà un site, vous pouvez le refaire ?", "I already have a website, can you redo it?"),
       t("Oui. Je regarde ce qui marche, je garde votre nom de domaine pour ne pas repartir de zéro sur Google, et je reprends le reste. Amitié Artisan était à l'arrêt quand je l'ai repris.",
         "Yes. I look at what works, I keep your domain name so you don't start from scratch on Google, and I rework the rest. Amitié Artisan had stopped when I took it over.")],
      [t("Vous travaillez avec des artisans hors des Ardennes ?", "Do you work with craftspeople outside the Ardennes?"),
       t("Oui, partout en France. Tout se fait par téléphone, WhatsApp ou visio : pas besoin de se rencontrer pour que votre site soit en ligne.",
         "Yes, anywhere in France. Everything happens by phone, WhatsApp or video call: we don't need to meet for your website to go live.")],
      [t("Combien coûte un site pour un artisan ou un commerce ?", "How much does a website for a craftsperson or a shop cost?"),
       t("Je n'affiche pas de prix, parce qu'une page pour un artisan et un site avec click & collect ne demandent pas le même travail. Après l'appel gratuit de 15 minutes, je vous envoie un devis sur mesure, et vous connaissez le montant exact avant que je commence. Le paiement se fait en deux fois : 30 % à la signature, 70 % à la mise en ligne.",
         "I don't list prices, because a single page for a craftsperson and a site with click & collect don't take the same work. After the free 15-minute call, I send you a tailored quote, and you know the exact amount before I start. You pay in two instalments: 30% when you sign, 70% when the site goes live.")],
    ],
    cta: t("Vous êtes artisan ou commerçant ?", "Are you a craftsperson or a shopkeeper?"),
    ctaSub: t("Appelez-moi 15 minutes, c'est gratuit et sans engagement. Vous me parlez de votre métier, je vous dis ce que je mettrais sur votre site.", "Give me 15 minutes on the phone, free and with no commitment. You tell me about your trade, I tell you what I'd put on your website."),
  };
}

function metierPage(id, L) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const home = en ? "/en/" : "/";
  const path = METIERS[id][L];
  const url = "https://jimmybomy.fr" + path;
  const wa = waLink(L);
  const { head, foot } = chrome(L, home);
  const d = metierData(id, t, L);
  const strip = (s) => s.replace(/<[^>]*>/g, "");
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url + "#page", url, name: d.title, description: d.desc, inLanguage: L, isPartOf: { "@id": "https://jimmybomy.fr/#site" }, about: { "@id": url + "#offre" } },
      { "@type": "Service", "@id": url + "#offre", name: d.service, serviceType: t("Création de site internet", "Website design and development"), url,
        provider: { "@id": "https://jimmybomy.fr/#service" }, areaServed: { "@type": "Country", name: "France" } },
      { "@type": "FAQPage", "@id": url + "#questions", inLanguage: L,
        mainEntity: d.faq.map(([q, a]) => ({ "@type": "Question", name: strip(q), acceptedAnswer: { "@type": "Answer", text: strip(a) } })) },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: t("Accueil", "Home"), item: "https://jimmybomy.fr" + home },
        { "@type": "ListItem", position: 2, name: d.name, item: url } ] },
      { "@type": "ProfessionalService", "@id": "https://jimmybomy.fr/#service", name: t("Jimmy Bomy, création de sites internet", "Jimmy Bomy, websites"), url: "https://jimmybomy.fr/", hasMap: MAP },
    ],
  };

  return `<!DOCTYPE html>
<!-- Généré par tools/build-vitrine.mjs, ne pas modifier à la main. -->
<html lang="${L}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${d.title}</title>
<meta name="description" content="${d.desc}" />
<meta name="robots" content="index,follow" />
<meta name="author" content="Jimmy Bomy" />
<meta name="theme-color" content="#070818" />
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="fr" href="https://jimmybomy.fr${METIERS[id].fr}" />
<link rel="alternate" hreflang="en" href="https://jimmybomy.fr${METIERS[id].en}" />
<link rel="alternate" hreflang="x-default" href="https://jimmybomy.fr${METIERS[id].fr}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${d.title}" />
<meta property="og:description" content="${d.desc}" />
<meta property="og:image" content="https://jimmybomy.fr/og.png?v=3" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="${t("fr_FR", "en_GB")}" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/icon-192.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script src="/assets/js/langue.js?v=1"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:opsz,wght@14..32,400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/vitrine.css?v=${V}" />
<script src="/assets/js/acces.js?v=2"></script>
</head>
<body>
<a class="skip" href="#contenu">${t("Aller au contenu", "Skip to content")}</a>

${head}

<main id="contenu" class="study">
  <article>
    <header class="wrap study-top">
      <p class="crumb"><a href="${home}">${t("Retour à l'accueil", "Back to the home page")}</a></p>
      <h1>${d.h1}</h1>
      <p class="lede">${d.lede}</p>
      <div class="ctas">
        <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
        <a class="line" href="tel:${TEL}">${ic.phone}<span>${PHONE}</span></a>
      </div>
    </header>

    <div class="wrap study-body">
      ${d.body}

      <h2>${t("Où que vous soyez en France", "Wherever you are in France")}</h2>
      <p>${t(
        "Je vis à Sedan, dans les Ardennes, mais un site se fait très bien à distance. On commence par un appel gratuit de 15 minutes, par téléphone, sur WhatsApp ou en visio. Je vous envoie ensuite une maquette à ouvrir sur votre téléphone, avec un devis sur mesure, et vous décidez si on continue.",
        "I live in Sedan, in the French Ardennes, but a website works perfectly well remotely. We start with a free 15-minute call, by phone, on WhatsApp or by video. I then send you a mock-up to open on your phone, with a tailored quote, and you decide whether we go ahead."
      )}</p>
      <p>${t(
        "Vous m'envoyez vos textes et vos photos quand ça vous arrange, on ajuste ensemble jusqu'à ce que le site vous plaise, puis je le mets en ligne. Le site et le nom de domaine sont à votre nom.",
        "You send me your texts and photos when it suits you, we fine-tune together until you're happy with it, then I put it online. The website and the domain name are in your name."
      )}</p>
      <p>${t(
        "Je n'affiche pas de prix, parce que chaque projet est différent : vous connaissez le montant exact avant que je commence. Le paiement se fait en deux fois, 30 % à la signature du devis et 70 % à la mise en ligne.",
        "I don't list prices, because every project is different: you know the exact amount before I start. You pay in two instalments, 30% when you sign the quote and 70% when the site goes live."
      )}</p>

      <h2 id="questions">${t("Les questions qu'on me pose", "Questions people ask me")}</h2>
      <div class="faq">
        ${d.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("\n        ")}
      </div>
    </div>
  </article>

  <section class="sec contact" id="contact" aria-labelledby="h-contact">
    <div class="wrap">
      <h2 id="h-contact">${d.cta}</h2>
      <p class="sub">${d.ctaSub}</p>
      <div class="direct">
        <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
        <a class="line" href="tel:${TEL}">${ic.phone}<span>${PHONE}</span></a>
        <!--email_off--><a class="line" href="mailto:${EMAIL}">${ic.mail}<span>${EMAIL}</span></a><!--/email_off-->
      </div>
    </div>
  </section>
</main>

${foot}

<script src="/assets/js/vitrine.js?v=${V}"></script>
</body>
</html>
`;
}

function naruklaPage(L) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const home = en ? "/en/" : "/";
  const path = NARUKLA[L];
  const url = "https://jimmybomy.fr" + path;
  const wa = waLink(L);
  const { head, foot } = chrome(L, home);
  const nk = "https://narukla.fr/";
  const team = [
    ["Jibril Filali", t("développeur, président de la société", "developer, company chair")],
    ["Jimmy Bomy", t("chef de projet, développeur et commercial", "project manager, developer and sales")],
    ["Noah Mathias", t("graphiste, trésorier", "graphic designer, treasurer")],
    ["Ouassim Boulacheb", t("développeur, marketing", "developer, marketing")],
  ];

  const title = t("Narukla, l'agence web dont je suis associé | Jimmy Bomy", "Narukla, the web agency I co-founded | Jimmy Bomy");
  const desc = t(
    "Jimmy Bomy est l'un des quatre associés de Narukla, agence web à Troyes : chef de projet, développeur et commercial. Ce qu'est l'agence, son équipe, et la différence avec sa micro-entreprise.",
    "Jimmy Bomy is one of the four partners of Narukla, a web agency in Troyes, France: project manager, developer and sales. What the agency does, its team, and how it differs from his own freelance business."
  );
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url + "#page", url, name: title, description: desc, inLanguage: L, isPartOf: { "@id": "https://jimmybomy.fr/#site" }, about: { "@id": nk + "#agence" } },
      { "@type": "Organization", "@id": nk + "#agence", name: "Narukla", url: nk, description: t("Agence web à Troyes : sites vitrines, identités visuelles et maintenance.", "Web agency in Troyes: showcase websites, visual identities and maintenance."),
        address: { "@type": "PostalAddress", addressLocality: "Troyes", postalCode: "10000", addressCountry: "FR" },
        member: team.map(([name]) => ({ "@type": "Person", name })) },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: t("Accueil", "Home"), item: "https://jimmybomy.fr" + home },
        { "@type": "ListItem", position: 2, name: "Narukla", item: url } ] },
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
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="fr" href="https://jimmybomy.fr${NARUKLA.fr}" />
<link rel="alternate" hreflang="en" href="https://jimmybomy.fr${NARUKLA.en}" />
<link rel="alternate" hreflang="x-default" href="https://jimmybomy.fr${NARUKLA.fr}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${desc}" />
<meta property="og:image" content="https://jimmybomy.fr/og.png?v=3" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="${t("fr_FR", "en_GB")}" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/icon-192.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script src="/assets/js/langue.js?v=1"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:opsz,wght@14..32,400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/vitrine.css?v=${V}" />
<script src="/assets/js/acces.js?v=2"></script>
</head>
<body>
<a class="skip" href="#contenu">${t("Aller au contenu", "Skip to content")}</a>

${head}

<main id="contenu" class="study">
  <article>
    <header class="wrap study-top">
      <p class="crumb"><a href="${home}#apropos">${t("Retour à l'accueil", "Back to the home page")}</a></p>
      <h1>${t("Narukla, l'agence web dont je suis associé", "Narukla, the web agency I'm a partner in")}</h1>
      <p class="lede">${t(
        "À côté de ma micro-entreprise, je fais partie des quatre associés de Narukla, une jeune agence web installée à Troyes. On est tous les quatre étudiants en BUT MMI à l'IUT de Troyes, et on crée des sites vitrines et des identités visuelles pour les commerces, les artisans et les indépendants.",
        "Alongside my own freelance business, I'm one of the four partners of Narukla, a young web agency based in Troyes, France. All four of us are students in the BUT MMI degree (multimedia and the web) at the IUT of Troyes, and we make showcase websites and visual identities for shops, craftspeople and independent businesses."
      )}</p>
      <div class="ctas">
        <a class="b b-lg" href="${nk}" target="_blank" rel="noopener">${t("Aller sur narukla.fr", "Visit narukla.fr")}</a>
      </div>
    </header>

    <div class="wrap study-body">
      <h2>${t("Mon rôle dans l'agence", "My role in the agency")}</h2>
      <p>${t(
        "Chez Narukla, je suis chef de projet, développeur et commercial. Je fais le lien entre les idées du client et le site final, du premier rendez-vous à la mise en ligne, et je participe au développement des sites.",
        "At Narukla, I'm the project manager, a developer and the sales contact. I bridge the gap between the client's ideas and the finished website, from the first meeting to going live, and I take part in building the sites."
      )}</p>
      <p>${t(
        "C'est une autre façon de travailler que seul : on se répartit les rôles, et un client peut avoir un graphiste dédié à son identité visuelle en plus des développeurs.",
        "It's a different way of working than on my own: we split the roles, and a client can get a graphic designer for their visual identity on top of the developers."
      )}</p>

      <h2>${t("Ce que fait Narukla", "What Narukla does")}</h2>
      <p>${t(
        "L'agence propose des sites vitrines adaptés au téléphone, des identités visuelles (logo, couleurs, typographies) et la maintenance des sites une fois en ligne : mises à jour, sauvegardes, changement d'horaires ou de prix. Les offres et leurs tarifs sont sur le site de l'agence.",
        "The agency offers mobile-friendly showcase websites, visual identities (logo, colours, typefaces) and maintenance once a site is live: updates, backups, changing opening hours or prices. The offers and their prices are on the agency's website."
      )}</p>
      <figure class="study-pic frame"><div class="frame-bar"><span class="frame-url">narukla.fr</span></div><img src="/assets/shots/narukla.jpg" alt="${t("Page d'accueil de narukla.fr : le logo Narukla et le titre « Votre site web, pensé pour vos clients et livré sans prise de tête » en grandes lettres blanches et violettes sur fond noir", "Home page of narukla.fr: the Narukla logo and the headline “Your website, designed for your customers and delivered hassle-free” in large white and purple letters on a black background")}" width="960" height="600" loading="lazy" decoding="async"></figure>
      <p class="study-link"><a class="more" href="${nk}services/" target="_blank" rel="noopener">${t("Voir les offres de Narukla", "See Narukla's offers")}</a></p>

      <h2>${t("L'équipe", "The team")}</h2>
      <ul class="team">
        ${team.map(([n, r]) => `<li><b>${n}</b>, ${r}</li>`).join("\n        ")}
      </ul>
      <p class="study-link"><a class="more" href="${nk}equipe/" target="_blank" rel="noopener">${t("Voir l'équipe sur narukla.fr", "Meet the team on narukla.fr")}</a></p>

      <h2>${t("Narukla ou moi : qui fait quoi", "Narukla or me: who does what")}</h2>
      <p>${t(
        "Narukla et ma micro-entreprise sont deux activités séparées. Quand vous me contactez depuis ce site, vous travaillez avec moi, Jimmy Bomy, entrepreneur individuel : c'est moi qui fais le devis, le site et le suivi, et c'est à moi que vous payez la facture.",
        "Narukla and my freelance business are two separate things. When you contact me through this website, you work with me, Jimmy Bomy, as a sole trader: I make the quote, the website and the follow-up, and you pay me directly."
      )}</p>
      <p>${t(
        "Un projet confié à Narukla passe par l'agence, avec ses propres devis et conditions. Pour ça, le plus direct est de leur écrire sur narukla.fr.",
        "A project handled by Narukla goes through the agency, with its own quotes and terms. For that, the quickest way is to write to them on narukla.fr."
      )}</p>
    </div>
  </article>

  <section class="sec contact" id="contact" aria-labelledby="h-contact">
    <div class="wrap">
      <h2 id="h-contact">${t("Vous voulez travailler avec moi ?", "Want to work with me?")}</h2>
      <p class="sub">${t("Appelez-moi 15 minutes, c'est gratuit et sans engagement. Vous m'expliquez votre activité, je vous dis ce que je ferais à votre place.", "Give me 15 minutes on the phone, free and with no commitment. You tell me about your business, I tell you what I'd do in your place.")}</p>
      <div class="direct">
        <a class="b b-lg" href="${wa}" target="_blank" rel="noopener" data-track="call">${t("Appel gratuit de 15 min", "Free 15-minute call")}</a>
        <a class="line" href="tel:${TEL}">${ic.phone}<span>${PHONE}</span></a>
        <!--email_off--><a class="line" href="mailto:${EMAIL}">${ic.mail}<span>${EMAIL}</span></a><!--/email_off-->
      </div>
    </div>
  </section>
</main>

${foot}

<script src="/assets/js/vitrine.js?v=${V}"></script>
</body>
</html>
`;
}

// Typographie française : espace insécable avant ! ? ; : » et après «, pour que la
// ponctuation ne passe jamais seule à la ligne. Seul le texte est touché (ni balises, ni scripts).
export function typoFr(html) {
  return html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]*>)/).map((part, i) => {
    if (i % 2) return part;
    return part
      .replace(/(?:[ \t]|&nbsp;)+([!?;»])/g, "\u202F$1")
      .replace(/(?:[ \t]|&nbsp;)+:/g, "\u00A0:")
      .replace(/«(?:[ \t]|&nbsp;)+/g, "«\u202F");
  }).join("");
}
const fin = (L, html) => (L === "fr" ? typoFr(html) : html);

// Fiches des projets perso de l'accueil (même modèle que Mandibules) : une page par projet,
// en français et en anglais, construite depuis la fiche BomyOS (assets/js/bomyos.js).
export const FICHES = {
  oupartmonplein: { path: "oupartmonplein/" },
  caboche: { path: "caboche/" },
  boulangerie: { path: "la-fournee/", demo: true },
};
export const ficheUrl = (id, L) => (L === "en" ? "/en/projets/" : "/projets/") + FICHES[id].path;

function fichePage(id, L) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const { PROJECTS, LABS, en: tr } = loadProjets();
  const p = { ...PROJECTS, ...LABS }[id];
  const tx = (s) => (en ? tr(s) : s);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const demo = FICHES[id].demo;
  const url = "https://jimmybomy.fr" + ficheUrl(id, L);
  const other = "https://jimmybomy.fr" + ficheUrl(id, en ? "fr" : "en");
  const link = p.link.replace(/^https:\/\/jimmybomy\.fr/, "");
  const cta = p.cta ? tx(p.cta) : demo ? t("Voir la démo", "See the demo") : t("Voir le site", "Visit the site");
  const img = p.img.replace(/\?.*$/, "");
  const hook = tx(p.hook || p.desc);
  const name = tx(p.name);
  const alt = p.shots ? tx(p.shots[0][1]) : t(`${p.name} : la page d'accueil`, `${name}: the home page`);
  const home = en ? "/en/#perso" : "/#perso";
  const descMeta = esc(tx(p.desc).slice(0, 155).replace(/\s+\S*$/, "") + "…");
  const study = (p.study || []).map((s) => `      <h2>${esc(tx(s.h))}</h2>\n      <p>${esc(tx(s.p))}</p>`).join("\n");
  const metrics = (p.metrics || []).length ? `\n      <ul class="kpi">${p.metrics.map(([n, l]) => `<li><b>${esc(n)}</b> ${esc(tx(l))}</li>`).join("")}</ul>` : "";
  const more = (p.more || []).map(([h, l]) => ` <a class="btn ghost" href="${h}" target="_blank" rel="noopener">${esc(tx(l))}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="${L}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${esc(name)} : ${esc(tx(p.cat).replace(/ · /g, ", "))} · Jimmy Bomy</title>
<meta name="description" content="${descMeta}" />
<meta name="robots" content="${demo ? "noindex,follow" : "index,follow"}" />
<meta name="author" content="Jimmy Bomy" />
<meta name="theme-color" content="#05060a" />
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="fr" href="https://jimmybomy.fr${ficheUrl(id, "fr")}" />
<link rel="alternate" hreflang="en" href="https://jimmybomy.fr${ficheUrl(id, "en")}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Jimmy Bomy" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${esc(name)}" />
<meta property="og:description" content="${esc(hook)}" />
<meta property="og:image" content="https://jimmybomy.fr${img}" />
<meta property="og:image:alt" content="${esc(alt)}" />
<meta property="og:locale" content="${t("fr_FR", "en_GB")}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(name)}" />
<meta name="twitter:description" content="${esc(hook)}" />
<meta name="twitter:image" content="https://jimmybomy.fr${img}" />
<link rel="icon" href="/icon-192.png" />
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Archivo:wght@800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/legal.css?v=1" />
<style>
.win{max-width:980px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:12px 20px;border-radius:100px;background:var(--acc);color:#0a0b0e;font:600 14px "Space Grotesk",system-ui,sans-serif;border:0;cursor:pointer;text-decoration:none}
.btn.ghost{background:transparent;color:var(--ink);border:1px solid var(--glass-brd)}.btn.ghost:hover{background:rgba(255,255,255,.06)}
.hook{font-size:17px;color:var(--ink);margin-bottom:4px}
.shot{display:block;margin-top:18px;border-radius:12px;overflow:hidden;box-shadow:0 18px 40px -18px rgba(0,0,0,.8);border:1px solid rgba(255,255,255,.12)}
.shot img{display:block;width:100%;height:auto}
.gacts{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.demo{margin-top:14px;padding:12px 16px;border-radius:12px;border:1px solid rgba(198,255,78,.35);background:rgba(198,255,78,.06);font-size:14.5px}
.kpi{list-style:none;display:flex;flex-wrap:wrap;gap:10px 28px;margin:22px 0 0!important;padding:0!important}
.kpi li{margin:0!important;color:var(--muted)}.kpi b{color:var(--ink);font-size:20px;margin-right:4px}
.tags{display:flex;flex-wrap:wrap;gap:7px;margin-top:16px}
.tag{font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);border:1px solid var(--glass-brd);padding:5px 11px;border-radius:100px}
@media(max-width:720px){.gacts .btn{flex:1 1 100%}}
</style>
</head>
<body>
<nav class="topbar" aria-label="Navigation">
  <a id="back" href="${home}">${t("‹ Accueil", "‹ Home")}</a><span class="sp"></span>
  <a class="lnk" href="${en ? "/en/" : "/"}#projets">${t("Projets", "Projects")}</a>
  <a class="lnk" href="${en ? "/en/" : "/"}#contact">Contact</a>
</nav>
<script src="/assets/js/retour.js?v=1"></script>
<main class="win">
  <div class="win-bar" aria-hidden="true"><div class="lights"><i></i><i></i><i></i></div><div class="wtitle">${esc(name)}</div></div>
  <div class="win-body">
    <article class="legal-doc">
      <div class="h-eyebrow">${esc(tx(p.cat))}</div>
      <h1>${esc(name)}</h1>
      <p class="hook">${esc(hook)}</p>${demo ? `
      <p class="demo">${t("Cette boulangerie n'existe pas : c'est un exemple de site que je peux faire pour un commerce.", "This bakery doesn't exist: it's an example of a website I can build for a shop.")}</p>` : ""}
      <a class="shot" href="${link}" target="_blank" rel="noopener"><img src="${p.img}" alt="${esc(alt)}" width="960" height="600"></a>
      <div class="gacts">
        <a class="btn" href="${link}" target="_blank" rel="noopener">${esc(cta)} <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></a>${more}
      </div>
      <p class="gnote" style="font-size:12.5px;color:var(--dim);margin-top:10px">${t("S'ouvre dans un nouvel onglet : ferme-le pour revenir ici.", "Opens in a new tab: close it to come back here.")}</p>${metrics}

      <h2>${t("Le projet", "The project")}</h2>
      <p>${esc(tx(p.desc))}</p>
      <div class="tags">${p.tags.map((g) => `<span class="tag">${esc(tx(g))}</span>`).join("")}</div>
${study}

      <h2>${t("Fiche", "Details")}</h2>
      <dl><dt>${t("Rôle", "Role")}</dt><dd>${esc(tx(p.role))}</dd><dt>${t("Année", "Year")}</dt><dd>${p.year}</dd><dt>${t("Contexte", "Context")}</dt><dd>${esc(tx(p.client))}</dd></dl>
      <p class="upd"><a href="${home}">${t("Retour à l'accueil", "Back to the home page")}</a> · <a href="${en ? "/en/" : "/"}bomyos/#projet-${id}">${t("Voir dans le portfolio BomyOS", "See it in the BomyOS portfolio")}</a> · <a href="${other.replace("https://jimmybomy.fr", "")}" hreflang="${en ? "fr" : "en"}">${en ? "Version française" : "English version"}</a></p>
    </article>
  </div>
</main>
<p class="foot">© Jimmy Bomy · <a href="${t("/mentions-legales/", "/en/legal-notice/")}">${t("Mentions légales", "Legal notice")}</a> · <a href="${t("/confidentialite/", "/en/privacy/")}">${t("Confidentialité", "Privacy")}</a></p>
</body>
</html>
`;
}
export function buildFiche(id, lang) { return fin(lang, fichePage(id, lang)); }


// Pages liste /projets/ et /realisations/ (fr, en) : elles remplacent le 403 du dossier brut.
function listePage(kind, L) {
  const en = L === "en";
  const t = (fr, e) => (en ? e : fr);
  const { PROJECTS, LABS, en: tr } = loadProjets();
  const all = { ...PROJECTS, ...LABS };
  const tx = (s) => (en ? tr(s) : s);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const pre = en ? "/en" : "";
  const isReal = kind === "realisations";
  const ids = isReal ? ["amitie", "tonybedja", "fannyspirit", "le55"] : ["mandibules", "samiria", "oupartmonplein", "caboche", "sillenbach", "boulangerie"];
  const href = (id) => {
    if (id === "amitie") return pre + "/realisations/amitie-artisan/";
    if (CLIENT_PAGES[id]) return clientUrl(id, L);
    if (FICHES[id]) return ficheUrl(id, L);
    if (isReal) return all[id].link;
    return "/projets/" + id + "/";
  };
  const path = pre + "/" + kind + "/";
  const url = "https://jimmybomy.fr" + path;
  const title = isReal ? t("Réalisations", "Client work") : t("Projets", "Projects");
  const hook = isReal
    ? t("Les sites que j'ai faits ou repris pour des clients, avec ce qui a été fait pour chacun.", "The websites I built or took over for clients, with what was done for each.")
    : t("Mes jeux et mes sites perso : ce que j'ai construit, comment, et où y jouer.", "My games and personal sites: what I built, how, and where to try them.");
  const cards = ids.map((id) => {
    const p = all[id];
    const ext = /^https?:/.test(href(id));
    return `      <a class="card" href="${href(id)}"${ext ? ' target="_blank" rel="noopener"' : ""}>
        <img src="${p.img}" alt="" width="480" height="300" loading="lazy">
        <span class="ct"><b>${esc(tx(p.name))}</b><i>${esc(tx(p.cat))}</i><span>${esc(tx(p.hook || p.desc))}</span></span>
      </a>`;
  }).join("\n");
  return `<!DOCTYPE html>
<html lang="${L}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${title} · Jimmy Bomy</title>
<meta name="description" content="${esc(hook)}" />
<meta name="robots" content="index,follow" />
<meta name="author" content="Jimmy Bomy" />
<meta name="theme-color" content="#05060a" />
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="fr" href="https://jimmybomy.fr/${kind}/" />
<link rel="alternate" hreflang="en" href="https://jimmybomy.fr/en/${kind}/" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Jimmy Bomy" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${esc(hook)}" />
<meta property="og:image" content="https://jimmybomy.fr/og.png" />
<meta property="og:locale" content="${t("fr_FR", "en_GB")}" />
<link rel="icon" href="/icon-192.png" />
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Archivo:wght@800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/legal.css?v=1" />
<style>
.win{max-width:980px}
.hook{font-size:17px;color:var(--ink)}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:16px;margin-top:22px}
.card{display:flex;flex-direction:column;border-radius:14px;overflow:hidden;border:1px solid var(--glass-brd);background:rgba(255,255,255,.03);text-decoration:none;color:var(--ink)}
.card:hover{background:rgba(255,255,255,.07)}
.card img{display:block;width:100%;height:auto;aspect-ratio:8/5;object-fit:cover}
.ct{display:flex;flex-direction:column;gap:6px;padding:14px 16px 18px}
.ct b{font-size:17px}.ct i{font-style:normal;font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
.ct span{font-size:14px;color:var(--muted)}
</style>
</head>
<body>
<nav class="topbar" aria-label="Navigation">
  <a id="back" href="${en ? "/en/" : "/"}">${t("‹ Accueil", "‹ Home")}</a><span class="sp"></span>
  <a class="lnk" href="${en ? "/en/" : "/"}#contact">Contact</a>
</nav>
<main class="win">
  <div class="win-bar" aria-hidden="true"><div class="lights"><i></i><i></i><i></i></div><div class="wtitle">${title}</div></div>
  <div class="win-body">
    <article class="legal-doc">
      <h1>${title}</h1>
      <p class="hook">${esc(hook)}</p>
      <div class="cards">
${cards}
      </div>
      <p class="upd"><a href="${en ? "/en/" : "/"}">${t("Retour à l'accueil", "Back to the home page")}</a> · <a href="${en ? "/en/" : "/"}bomyos/">${t("Voir le portfolio BomyOS", "See the BomyOS portfolio")}</a> · <a href="${en ? "/" + kind + "/" : "/en/" + kind + "/"}" hreflang="${en ? "fr" : "en"}">${t("English version", "Version française")}</a></p>
    </article>
  </div>
</main>
<p class="foot">© Jimmy Bomy · <a href="${t("/mentions-legales/", "/en/legal-notice/")}">${t("Mentions légales", "Legal notice")}</a> · <a href="${t("/confidentialite/", "/en/privacy/")}">${t("Confidentialité", "Privacy")}</a></p>
</body>
</html>
`;
}
export function buildListe(kind, lang) { return fin(lang, listePage(kind, lang)); }

export function buildSedan(lang) { return fin(lang, sedanPage(lang)); }

export function buildMetier(id, lang) { return fin(lang, metierPage(id, lang)); }

export function buildNarukla(lang) { return fin(lang, naruklaPage(lang)); }

export function buildAmitie(lang) { return fin(lang, amitiePage(lang)); }

export function buildClient(id, lang) { return fin(lang, clientPage(id, lang)); }

export function buildVitrine(lang) { return fin(lang, page(lang)); }

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  writeFileSync(new URL("index.html", root), buildVitrine("fr"));
  mkdirSync(new URL("en/", root), { recursive: true });
  writeFileSync(new URL("en/index.html", root), page("en"));
  for (const [L, dir] of [["fr", "realisations/amitie-artisan/"], ["en", "en/realisations/amitie-artisan/"]]) {
    mkdirSync(new URL(dir, root), { recursive: true });
    writeFileSync(new URL(dir + "index.html", root), buildAmitie(L));
  }
  for (const L of ["fr", "en"]) {
    for (const id of Object.keys(CLIENT_PAGES)) {
      mkdirSync(new URL(clientUrl(id, L).slice(1), root), { recursive: true });
      writeFileSync(new URL(clientUrl(id, L).slice(1) + "index.html", root), buildClient(id, L));
    }
    mkdirSync(new URL(SEDAN[L].slice(1), root), { recursive: true });
    writeFileSync(new URL(SEDAN[L].slice(1) + "index.html", root), buildSedan(L));
    mkdirSync(new URL(NARUKLA[L].slice(1), root), { recursive: true });
    writeFileSync(new URL(NARUKLA[L].slice(1) + "index.html", root), buildNarukla(L));
    for (const id of Object.keys(METIERS)) {
      mkdirSync(new URL(METIERS[id][L].slice(1), root), { recursive: true });
      writeFileSync(new URL(METIERS[id][L].slice(1) + "index.html", root), buildMetier(id, L));
    }
    for (const kind of ["projets", "realisations"]) {
      const dir = (L === "en" ? "en/" : "") + kind + "/";
      mkdirSync(new URL(dir, root), { recursive: true });
      writeFileSync(new URL(dir + "index.html", root), buildListe(kind, L));
    }
    for (const id of Object.keys(FICHES)) {
      const dir = ficheUrl(id, L).slice(1);
      mkdirSync(new URL(dir, root), { recursive: true });
      writeFileSync(new URL(dir + "index.html", root), buildFiche(id, L));
    }
  }
  console.log("Accueil, étude de cas Amitié Artisan, pages Sedan, métiers et Narukla, fiches projets (fr, en) générés.");
}
