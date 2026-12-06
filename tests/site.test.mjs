// Tests automatiques du portfolio BomyOS — sans dépendance : `node --test tests/`
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const exists = (p) => existsSync(new URL(p.replace(/^\//, "").split("?")[0], root));

const js = read("assets/js/bomyos.js");
const html = read("bomyos/index.html");

// Extrait un objet/tableau de données (PROJECTS, LABS, XP) du script sans exécuter le reste
function data(name) {
  const start = js.indexOf(`const ${name}=`);
  assert.ok(start >= 0, `${name} introuvable`);
  const open = js[start + name.length + 7];
  const close = open === "{" ? "}" : "]";
  let depth = 0, i = start + name.length + 7, inStr = null;
  for (; i < js.length; i++) {
    const c = js[i];
    if (inStr) { if (c === "\\") i++; else if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'" || c === "`") inStr = c;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) break;
  }
  return vm.runInNewContext("(" + js.slice(start + name.length + 7, i + 1) + ")");
}
const PROJECTS = data("PROJECTS"), LABS = data("LABS"), XP = data("XP");

test("le script principal est du JavaScript valide", () => {
  assert.doesNotThrow(() => new vm.Script(js));
});

test("chaque projet a toutes ses informations", () => {
  for (const [id, p] of Object.entries({ ...PROJECTS, ...LABS })) {
    for (const k of ["name", "cat", "role", "year", "client", "desc"]) {
      assert.ok(typeof p[k] === "string" && p[k].trim(), `${id} : champ « ${k} » vide`);
    }
    assert.ok(Array.isArray(p.tags) && p.tags.length > 0, `${id} : aucun tag`);
    assert.match(p.year, /^20\d\d$/, `${id} : année invalide`);
  }
});

test("les images des projets existent dans le dépôt", () => {
  for (const [id, p] of Object.entries({ ...PROJECTS, ...LABS })) {
    if (p.img) assert.ok(exists(p.img), `${id} : image manquante ${p.img}`);
  }
});

test("les liens des projets sont en HTTPS", () => {
  for (const [id, p] of Object.entries({ ...PROJECTS, ...LABS })) {
    if (p.link) assert.match(p.link, /^https:\/\//, `${id} : lien non HTTPS ${p.link}`);
  }
});

test("les études de cas sont complètes", () => {
  for (const [id, p] of Object.entries(PROJECTS)) {
    if (!p.study) continue;
    assert.ok(p.study.length >= 3, `${id} : étude de cas trop courte`);
    for (const s of p.study) assert.ok(s.h && s.p && s.p.length > 40, `${id} : bloc « ${s.h} » vide`);
    if (p.metrics) for (const m of p.metrics) assert.equal(m.length, 2, `${id} : chiffre clé mal formé`);
  }
});

test("chaque projet vitrine est aussi dans le HTML lu par Google et les lecteurs d'écran", () => {
  const seo = html.slice(html.indexOf('<main class="sr-only">'), html.indexOf("</main>"));
  for (const p of Object.values(PROJECTS)) {
    assert.ok(seo.includes(p.name), `« ${p.name} » absent du contenu SEO`);
  }
});

test("les fichiers locaux référencés par BomyOS existent", () => {
  const refs = [...html.matchAll(/(?:src|href)="(?!https?:|mailto:|tel:|data:|#)([^"]+)"/g)].map((m) => m[1]);
  for (const r of refs) {
    if (r.endsWith("/") || r.startsWith("/#")) continue; // pages servies par nginx
    assert.ok(exists(r), `fichier manquant : ${r}`);
  }
});

test("toutes les images du HTML ont un texte alternatif", () => {
  for (const img of html.match(/<img\b[^>]*>/g) || []) {
    assert.match(img, /\salt="[^"]+"/, `image sans alt : ${img.slice(0, 80)}`);
  }
});

test("le parcours est renseigné", () => {
  assert.ok(XP.length >= 3);
  for (const x of XP) assert.ok(x.yr && x.role && x.co && x.desc);
});

test("le cache du service worker est versionné", () => {
  assert.match(read("sw.js"), /const CACHE = "bomyos-v\d+"/);
});

test("le service worker est enregistré avec son numéro de version (contourne le cache Cloudflare)", () => {
  const cache = read("sw.js").match(/const CACHE = "bomyos-v(\d+)"/)[1];
  const js = read("assets/js/bomyos.js");
  assert.equal(js.match(/const SW_V=(\d+);/)[1], cache, "SW_V dans bomyos.js doit égaler le numéro de CACHE de sw.js");
  assert.match(js, /register\("\/sw\.js\?v="\+SW_V/);
});

test("les pages légales ne passent jamais par un cache", () => {
  assert.match(read("assets/js/bomyos.js"), /cache:"no-store"/);
  assert.match(read("sw.js"), /mentions-legales\|confidentialite/);
});

test("le sitemap ne contient que des adresses jimmybomy.fr en HTTPS", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 0);
  for (const l of locs) assert.match(l, /^https:\/\/jimmybomy\.fr\//);
});

test("la version anglaise est la même interface BomyOS, à jour avec bomyos/index.html", async () => {
  const { buildEn } = await import("../tools/build-en.mjs");
  assert.equal(read("en/bomyos/index.html"), buildEn(), "en/bomyos/index.html n'est pas à jour : lancer node tools/build-en.mjs");
  const en = read("en/bomyos/index.html");
  assert.match(en, /<html lang="en">/);
  assert.match(en, /hreflang="fr" href="https:\/\/jimmybomy\.fr\/bomyos\/"/);
  assert.match(html, /hreflang="en" href="https:\/\/jimmybomy\.fr\/en\/bomyos\/"/);
  assert.match(en, /<script src="\/assets\/js\/i18n-en\.js[^"]*"><\/script>\s*<script src="\/assets\/js\/bomyos\.js/);
  for (const m of en.matchAll(/(?:src|href)="(\/assets\/[^"?]+)/g)) assert.ok(exists(m[1]), `fichier manquant : ${m[1]}`);
});

test("chaque projet est traduit en anglais", () => {
  const ctx = { window: {} };
  vm.runInNewContext(read("assets/js/i18n-en.js"), ctx);
  const D = ctx.window.BOMY_EN;
  for (const [id, p] of Object.entries({ ...PROJECTS, ...LABS })) {
    for (const k of ["cat", "role", "client", "desc"]) assert.ok(p[k] in D, `${id} : « ${k} » sans traduction dans i18n-en.js`);
    for (const s of p.study || []) { assert.ok(s.h in D, `${id} : titre « ${s.h} » sans traduction`); assert.ok(s.p in D, `${id} : étude de cas sans traduction`); }
    for (const m of p.metrics || []) assert.ok(m[1] in D, `${id} : chiffre « ${m[1]} » sans traduction`);
  }
  for (const x of XP) for (const k of ["role", "desc"]) assert.ok(x[k].replace(/<[^>]+>/g, "") in D || x[k] in D || x[k].includes("<"), `parcours : « ${x[k]} » sans traduction`);
});
test("les fiches « page produit » ont leurs images, décrites et traduites", () => {
  const ctx = { window: {} };
  vm.runInNewContext(read("assets/js/i18n-en.js"), ctx);
  const D = ctx.window.BOMY_EN;
  let n = 0;
  for (const [id, p] of Object.entries(PROJECTS)) {
    if (!p.scenes) continue;
    n++;
    assert.ok(p.study && p.study.length >= 3, `${id} : une fiche « page produit » a besoin d'une étude de cas`);
    assert.ok(p.scenes.length >= 1 && p.scenes.length <= p.study.length, `${id} : au plus une image par chapitre`);
    for (const [src, alt] of [...p.scenes, ...(p.phone ? [p.phone] : [])]) {
      assert.ok(exists(src), `${id} : image manquante ${src}`);
      assert.ok(alt && alt.length > 20, `${id} : image sans description ${src}`);
      assert.ok(alt in D, `${id} : description sans traduction ${src}`);
    }
  }
  assert.ok(n >= 1, "aucune fiche « page produit »");
  for (const k of ["En chiffres", "Le mot du client", "Le projet en bref", "Étude de cas"]) assert.ok(k in D, `« ${k} » sans traduction`);
  assert.match(js, /wireStory\(el\.querySelector\("\.win-body"\)\)/);
  assert.match(js, /wireStory\(msBody\)/);
});
test("la visite guidée dure 30 s, n'ouvre que des apps qui existent et est traduite", () => {
  const ctx = { window: {} };
  vm.runInNewContext(read("assets/js/i18n-en.js"), ctx);
  const D = ctx.window.BOMY_EN;
  const STEPS = data("TOUR_STEPS"), APPS = data("APPS");
  assert.equal(STEPS.reduce((a, s) => a + s.ms, 0), 30000, "la visite doit durer 30 secondes");
  for (const s of STEPS) {
    const ok = s.app.startsWith("project:") ? s.app.slice(8) in PROJECTS : s.app in APPS;
    assert.ok(ok, `visite : app inconnue « ${s.app} »`);
    if (s.from) assert.ok(s.from in APPS, `visite : app de départ inconnue « ${s.from} »`);
    assert.ok(s.txt in D, `visite : légende sans traduction « ${s.txt} »`);
    assert.ok(!/[—–]/.test(s.txt), "visite : pas de tiret long dans les légendes");
  }
  for (const k of ["Visite guidée", "Lancer la visite", "Fin de la visite. Le bureau est à vous.", "En pause", "Étape précédente", "Étape suivante", "Mettre en pause", "Reprendre la visite", "Revoir la visite", "Quitter la visite"]) assert.ok(k in D, `« ${k} » sans traduction`);
  assert.ok((html.match(/data-tour/g) || []).length >= 2, "la visite doit pouvoir se lancer depuis le bureau et depuis l'accueil téléphone");
  assert.match(js, /e\.key==="Escape"\)\{e\.preventDefault\(\);e\.stopImmediatePropagation\(\);stop\(\)/, "Échap doit quitter la visite");
});
test("chaque icône du bureau, du Dock et de l'accueil téléphone a son pictogramme et sa couleur", () => {
  const MGLYPH = data("MGLYPH"), MHUE = data("MHUE"), APPS = data("APPS");
  const ids = new Set([...data("DESK_ICONS"), ...data("MTILES"), ...data("DOCK")].map((d) => d[0]).filter((id) => id !== "--"));
  for (const id of [...ids, "contact", "doc", "terminal"]) {
    assert.ok(MGLYPH[id], `icône sans pictogramme : ${id}`);
    assert.match(MHUE[id] || "", /^#[0-9a-f]{6}$/, `icône sans couleur : ${id}`);
  }
  for (const [id, d] of Object.entries(MGLYPH)) if (!["gh", "li"].includes(id)) assert.ok(d.includes('class="h"'), `${id} : il manque la courbe en couleur`);
  for (const id of Object.keys(APPS)) assert.ok(MGLYPH[id] || ["doc", "terminal", "folder"].includes(APPS[id].icon), `fenêtre sans icône de titre : ${id}`);
});
test("les jeux jouables ont leur fichier, leurs captures avec texte alternatif et une page à partager", () => {
  for (const [id, p] of Object.entries({ ...PROJECTS, ...LABS })) {
    if (!p.game) continue;
    assert.ok(exists(p.game + "index.html"), `${id} : jeu manquant ${p.game}index.html`);
    assert.ok(Array.isArray(p.shots) && p.shots.length >= 3, `${id} : il faut 3 captures`);
    for (const [src, alt] of p.shots) {
      assert.ok(exists(src), `${id} : capture manquante ${src}`);
      assert.ok(alt && alt.length > 10, `${id} : capture sans texte alternatif ${src}`);
    }
    assert.ok(Array.isArray(p.features) && p.features.length > 0, `${id} : aucune fonctionnalité`);
    assert.ok(p.page && exists(p.page + "index.html"), `${id} : page projet manquante`);
    const page = read(p.page.replace(/^\//, "") + "index.html");
    for (const tag of ["og:title", "og:description", "og:image", "twitter:card"]) assert.match(page, new RegExp(`property="${tag}"|name="${tag}"`), `${id} : ${tag} manquant`);
    const og = page.match(/property="og:image" content="https:\/\/jimmybomy\.fr(\/[^"]+)"/);
    assert.ok(og && exists(og[1]), `${id} : image Open Graph manquante`);
    assert.match(page, /allow="fullscreen; autoplay"|"allow","fullscreen; autoplay"/);
    for (const img of page.match(/<img\b[^>]*>/g) || []) assert.match(img, /\salt="[^"]+"/, `${id} : image sans alt`);
    for (const m of page.matchAll(/src="(\/assets\/[^"]+)"/g)) assert.ok(exists(m[1]), `${id} : fichier manquant ${m[1]}`);
  }
});

test("la page d'accueil (FR et EN) est à jour, sans tiret long, et mène à BomyOS", async () => {
  const { buildVitrine } = await import("../tools/build-vitrine.mjs");
  for (const [lang, file] of [["fr", "index.html"], ["en", "en/index.html"]]) {
    const h = read(file);
    assert.equal(h, buildVitrine(lang), `${file} n'est pas à jour : lancer node tools/build-vitrine.mjs`);
    assert.match(h, new RegExp(`<html lang="${lang}">`));
    assert.ok(!/[\u2014\u2013]/.test(h), `${file} : pas de tiret long`);
    assert.ok(h.includes(lang === "en" ? 'href="/en/bomyos/"' : 'href="/bomyos/"'), `${file} : lien vers BomyOS manquant`);
    for (const img of h.match(/<img\b[^>]*>/g) || []) assert.match(img, /\salt="[^"]+"/, `${file} : image sans alt`);
    for (const m of h.matchAll(/(?:src|href)="(\/(?:assets|projets)\/[^"#]+)"/g)) if (!m[1].endsWith("/")) assert.ok(exists(m[1]), `${file} : fichier manquant ${m[1]}`);
    for (const id of ["services", "projets", "methode", "apropos", "contact"]) assert.ok(h.includes(`id="${id}"`), `${file} : section #${id} manquante`);
    assert.ok(!/\d+\s?€/.test(h), `${file} : aucun prix affiché`);
  }
});

test("l'accueil (FR et EN) parle aux clients : projets perso en une ligne, le reste dans BomyOS", () => {
  for (const [file, os] of [["index.html", "/bomyos/"], ["en/index.html", "/en/bomyos/"]]) {
    const h = read(file);
    const perso = h.match(/<p class="perso" id="perso">([\s\S]*?)<\/p>/);
    assert.ok(perso, `${file} : ligne des projets perso manquante`);
    assert.ok(perso[1].includes(`href="${os}"`), `${file} : lien vers BomyOS manquant dans la ligne des projets perso`);
    assert.ok(!/class="all-col"|class="side-card"/.test(h), `${file} : la liste complète des projets perso est revenue sur l'accueil`);
  }
});

test("la langue suit celle du navigateur, sans bouton de langue", () => {
  assert.ok(exists("assets/js/langue.js"));
  for (const f of ["index.html", "en/index.html", "bomyos/index.html", "en/bomyos/index.html"]) {
    const h = read(f);
    assert.match(h, /<script src="\/assets\/js\/langue\.js\?v=\d+"><\/script>/, `${f} : redirection de langue manquante`);
    assert.ok(!/>(EN|FR|English|Français)<\/a>/.test(h), `${f} : il reste un bouton de langue`);
  }
});

test("chaque message du site est aussi envoyé par e-mail", () => {
  const api = read("api/devis.php");
  assert.match(api, /require __DIR__ \. '\/\.\.\/lib\/mail\.php';/);
  assert.match(api, /send_to_jimmy\(/);
  assert.match(read("lib/mail.php"), /const LEAD_TO = 'jimmybomy@icloud\.com';/);
});

test("l'étude de cas Amitié Artisan est à jour et dans le sitemap", async () => {
  const { buildAmitie } = await import("../tools/build-vitrine.mjs");
  assert.equal(read("realisations/amitie-artisan/index.html"), buildAmitie("fr"), "étude de cas pas à jour : lancer node tools/build-vitrine.mjs");
  assert.equal(read("en/realisations/amitie-artisan/index.html"), buildAmitie("en"), "étude de cas (en) pas à jour : lancer node tools/build-vitrine.mjs");
  for (const m of read("realisations/amitie-artisan/index.html").matchAll(/(?:src|href)="(\/assets\/[^"?]+)/g)) assert.ok(exists(m[1]), `fichier manquant : ${m[1]}`);
  assert.match(read("sitemap.xml"), /realisations\/amitie-artisan\//);
});

test("les études de cas DJ Tony, Fanny Spirit et Le 55 sont à jour, sans prix ni tiret long, reliées depuis l'accueil et dans le sitemap", async () => {
  const { buildClient, clientUrl, CLIENT_PAGES } = await import("../tools/build-vitrine.mjs");
  for (const id of Object.keys(CLIENT_PAGES)) for (const L of ["fr", "en"]) {
    const f = clientUrl(id, L).slice(1) + "index.html";
    const h = read(f);
    assert.equal(h, buildClient(id, L), `${f} pas à jour : lancer node tools/build-vitrine.mjs`);
    assert.ok(!/[\u2014\u2013]/.test(h), `${f} : pas de tiret long`);
    assert.ok(!/\d\s?(€|euros?)/i.test(h.replace(/<script[\s\S]*?<\/script>/g, "")), `${f} : aucun prix affiché`);
    for (const m of h.matchAll(/(?:src|href)="(\/assets\/[^"?]+)/g)) assert.ok(exists(m[1]), `fichier manquant : ${m[1]}`);
    assert.match(read("sitemap.xml"), new RegExp(clientUrl(id, L).replace(/\//g, "\\/")));
    assert.ok(read(L === "en" ? "en/index.html" : "index.html").includes(clientUrl(id, L)), `${f} : pas relié depuis l'accueil`);
  }
});

test("aucune page du sitemap n'est en noindex, et les démos le sont", () => {
  for (const [, loc] of read("sitemap.xml").matchAll(/<loc>https:\/\/jimmybomy\.fr\/([^<]*)<\/loc>/g)) {
    assert.doesNotMatch(read((loc || "") + "index.html"), /noindex/, `${loc} est dans le sitemap mais en noindex`);
  }
  for (const f of ["projets/demo-boulangerie/index.html", "jeux/mandibules/index.html"]) assert.match(read(f), /noindex/);
});

test("la page « Création de site internet à Sedan » est à jour, sans prix ni tiret long, reliée depuis l'accueil et dans le sitemap", async () => {
  const { buildSedan, SEDAN } = await import("../tools/build-vitrine.mjs");
  for (const [lang, home] of [["fr", "index.html"], ["en", "en/index.html"]]) {
    const file = SEDAN[lang].slice(1) + "index.html";
    const h = read(file);
    assert.equal(h, buildSedan(lang), `${file} n'est pas à jour : lancer node tools/build-vitrine.mjs`);
    assert.match(h, /<title>[^<]*Sedan[^<]*<\/title>/);
    assert.ok(!/[—–]/.test(h), `${file} : pas de tiret long`);
    assert.ok(!/\d+\s?€/.test(h), `${file} : aucun prix affiché`);
    for (const img of h.match(/<img\b[^>]*>/g) || []) assert.match(img, /\salt="[^"]+"/, `${file} : image sans alt`);
    for (const m of h.matchAll(/(?:src|href)="(\/assets\/[^"?]+)/g)) assert.ok(exists(m[1]), `${file} : fichier manquant ${m[1]}`);
    assert.ok(read(home).includes(`href="${SEDAN[lang]}"`), `${home} : lien vers la page Sedan manquant`);
    assert.ok(read("sitemap.xml").includes(`<loc>https://jimmybomy.fr${SEDAN[lang]}</loc>`), `sitemap : ${SEDAN[lang]} manquant`);
  }
});

test("les pages métiers (DJ, artisans) sont à jour, sans prix ni tiret long, avec leur FAQ, reliées depuis l'accueil et dans le sitemap", async () => {
  const { buildMetier, METIERS } = await import("../tools/build-vitrine.mjs");
  for (const id of Object.keys(METIERS)) for (const [lang, home] of [["fr", "index.html"], ["en", "en/index.html"]]) {
    const file = METIERS[id][lang].slice(1) + "index.html", h = read(file);
    assert.equal(h, buildMetier(id, lang), `${file} n'est pas à jour : lancer node tools/build-vitrine.mjs`);
    assert.ok(!/[\u2014\u2013]/.test(h), `${file} : pas de tiret long`);
    assert.ok(!/\d\s?(€|euros?)/i.test(h.replace(/<script[\s\S]*?<\/script>/g, "")), `${file} : aucun prix affiché`);
    assert.match(h, /"FAQPage"/, `${file} : FAQ non balisée`);
    const ld = JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const faq = ld["@graph"].find((n) => n["@type"] === "FAQPage");
    assert.equal(faq.mainEntity.length, (h.match(/<details>/g) || []).length, `${file} : la FAQ balisée doit être celle affichée`);
    for (const img of h.match(/<img\b[^>]*>/g) || []) assert.match(img, /\salt="[^"]+"/, `${file} : image sans alt`);
    for (const m of h.matchAll(/(?:src|href)="(\/assets\/[^"?]+)/g)) assert.ok(exists(m[1]), `${file} : fichier manquant ${m[1]}`);
    assert.ok(read(home).includes(`href="${METIERS[id][lang]}"`), `${home} : lien vers ${METIERS[id][lang]} manquant`);
    assert.ok(read("sitemap.xml").includes(`<loc>https://jimmybomy.fr${METIERS[id][lang]}</loc>`), `sitemap : ${METIERS[id][lang]} manquant`);
  }
});

test("la page Narukla est à jour, sans prix ni tiret long, reliée depuis l'accueil et dans le sitemap", async () => {
  const { buildNarukla, NARUKLA } = await import("../tools/build-vitrine.mjs");
  for (const [lang, home] of [["fr", "index.html"], ["en", "en/index.html"]]) {
    const file = NARUKLA[lang].slice(1) + "index.html";
    const h = read(file);
    assert.equal(h, buildNarukla(lang), `${file} n'est pas à jour : lancer node tools/build-vitrine.mjs`);
    assert.match(h, /<title>[^<]*Narukla[^<]*<\/title>/);
    assert.ok(h.includes('href="https://narukla.fr/"'), `${file} : lien vers narukla.fr manquant`);
    assert.match(h, /(entrepreneur individuel|sole trader)/i, `${file} : la micro-entreprise doit rester distincte de l'agence`);
    assert.ok(!/[—–]/.test(h), `${file} : pas de tiret long`);
    assert.ok(!/\d+\s?€/.test(h), `${file} : aucun prix affiché`);
    for (const img of h.match(/<img\b[^>]*>/g) || []) assert.match(img, /\salt="[^"]+"/, `${file} : image sans alt`);
    for (const m of h.matchAll(/(?:src|href)="(\/assets\/[^"?]+)/g)) assert.ok(exists(m[1]), `${file} : fichier manquant ${m[1]}`);
    assert.ok(read(home).includes(`href="${NARUKLA[lang]}"`), `${home} : lien vers la page Narukla manquant`);
    assert.ok(read("sitemap.xml").includes(`<loc>https://jimmybomy.fr${NARUKLA[lang]}</loc>`), `sitemap : ${NARUKLA[lang]} manquant`);
  }
});

test("en français, la ponctuation haute ne passe jamais seule à la ligne", async () => {
  const { typoFr } = await import("../tools/build-vitrine.mjs");
  assert.equal(typoFr('<p class="a:b">Vos projets ! Prix : « oui » ?</p><script>a ? b : c</script>'),
    '<p class="a:b">Vos projets\u202F! Prix\u00A0: «\u202Foui\u202F» ?</p><script>a ? b : c</script>'.replace("» ?", "»\u202F?"));
  for (const f of ["index.html", "realisations/amitie-artisan/index.html", "realisations/dj-tony/index.html", "realisations/fanny-spirit/index.html", "realisations/le-55-brasserie/index.html", "creation-site-internet-sedan/index.html", "narukla/index.html", "creation-site-internet-dj/index.html", "creation-site-internet-artisan/index.html"]) {
    const txt = read(f).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]*>/g, "");
    assert.ok(!/ [!?;:»]|« /.test(txt), `${f} : espace sécable avant une ponctuation`);
  }
  const php = read("api/avis.php");
  assert.ok(/function avis_typo/.test(php) && /avis_typo\(/.test(php.split("function avis_out")[1]), "avis Google : typographie non appliquée");
});

test("les fiches des projets perso sont à jour, reliées depuis l'accueil, sans tiret long, et la démo reste hors de Google", async () => {
  const { buildFiche, FICHES, ficheUrl } = await import("../tools/build-vitrine.mjs");
  for (const id of Object.keys(FICHES)) for (const [lang, home] of [["fr", "index.html"], ["en", "en/index.html"]]) {
    const url = ficheUrl(id, lang), file = url.slice(1) + "index.html", h = read(file);
    assert.equal(h, buildFiche(id, lang), `${file} n'est pas à jour : lancer node tools/build-vitrine.mjs`);
    assert.ok(!/[—–]/.test(h), `${file} : pas de tiret long`);
    assert.ok(read(home).includes(`href="${url}"`), `${home} : carte vers ${url} manquante`);
    for (const img of h.match(/<img\b[^>]*>/g) || []) assert.match(img, /\salt="[^"]+"/, `${file} : image sans alt`);
    for (const m of h.matchAll(/(?:src|href)="(\/assets\/[^"?]+)/g)) assert.ok(exists(m[1]), `${file} : fichier manquant ${m[1]}`);
    if (FICHES[id].demo) assert.match(h, /noindex/, `${file} : une démo reste en noindex`);
    else assert.ok(read("sitemap.xml").includes(`<loc>https://jimmybomy.fr${url}</loc>`), `sitemap : ${url} manquant`);
  }
});

test("aucun script inline sur le site (CSP sans unsafe-inline)", () => {
  const libres = /^(jeux|projets\/(sillenbach|demo-boulangerie)|tools|tests|node_modules|\.git)(\/|$)/;
  const pages = [];
  const walk = (d) => { for (const n of readdirSync(new URL(d, root))) { const p = d + n; if (libres.test(p)) continue; const st = statSync(new URL(p, root)); if (st.isDirectory()) walk(p + "/"); else if (/\.(html|php)$/.test(n)) pages.push(p); } };
  walk("");
  for (const f of pages) {
    const h = read(f);
    assert.ok(!/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")(?![^>]*\bnonce=)[^>]*>/.test(h), `${f} : script inline`);
    assert.ok(!/\son[a-z]+="/.test(h), `${f} : attribut on... inline`);
  }
  assert.ok(!/\son[a-z]+="/.test(js), "bomyos.js : attribut on... inline");
});

test("le sitemap déclare les pages FR et EN l'une pour l'autre (hreflang)", () => {
  const sm = read("sitemap.xml");
  for (const [fr, en] of [["/", "/en/"], ["/creation-site-internet-sedan/", "/en/creation-site-internet-sedan/"]]) {
    for (const loc of [fr, en]) {
      const bloc = sm.split("<url>").find((b) => b.includes(`<loc>https://jimmybomy.fr${loc}</loc>`));
      assert.ok(bloc, `${loc} absent du sitemap`);
      assert.ok(bloc.includes(`hreflang="fr" href="https://jimmybomy.fr${fr}"`) && bloc.includes(`hreflang="en" href="https://jimmybomy.fr${en}"`), `${loc} : hreflang manquant dans le sitemap`);
    }
  }
});

test("sécurité : IP Cloudflare vérifiée, admin durci, diagnostics sans liste de ports", () => {
  const db = read("lib/db.php");
  assert.match(db, /from_cloudflare\(\$remote\)/, "CF-Connecting-IP doit être cru seulement depuis Cloudflare");
  const adm = read("admin/index.php");
  assert.doesNotMatch(adm, /\$_GET\['action'\]/, "les actions admin passent en POST");
  assert.match(adm, /action === 'logout' && csrf_ok\(\)/, "déconnexion en POST avec jeton");
  assert.match(adm, /admin_setup_token/, "création du mot de passe protégée par une clé serveur");
  assert.match(adm, /lock_global/, "verrou global des tentatives");
  assert.doesNotMatch(adm, /strlen\(\$(p|new)\) < 8/, "12 caractères minimum");
  for (const f of [".github/scripts/caboche.sh", ".github/scripts/plein.sh"]) {
    assert.doesNotMatch(read(f), /ss -ltnp/, `${f} ne doit pas lister les ports dans les journaux publics`);
  }
});
