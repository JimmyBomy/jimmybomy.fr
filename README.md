# BomyOS — jimmybomy.fr

[![Tests](https://github.com/JimmyBomy/jimmybomy.fr/actions/workflows/tests.yml/badge.svg)](https://github.com/JimmyBomy/jimmybomy.fr/actions/workflows/tests.yml) [![Déploiement VPS](https://github.com/JimmyBomy/jimmybomy.fr/actions/workflows/deploy.yml/badge.svg)](https://github.com/JimmyBomy/jimmybomy.fr/actions/workflows/deploy.yml)

Portfolio interactif de **Jimmy Bomy**, développeur web créatif — étudiant BUT MMI (Troyes), basé à Sedan.

Un système d'exploitation complet dans le navigateur, **en JavaScript vanilla, sans framework** :

- 🗺️ Fond d'écran vivant « Méandres » : une carte de relief dessinée en WebGL, qui réagit au pointeur
- ✨ Ouverture animée : le nom en grand, puis le bureau qui se construit (désactivée si « réduire les animations »)
- 🪟 Fenêtres draggables, redimensionnables, minimisables, maximisables
- 🖱️ Clic droit → menu contextuel · dock façon macOS · icônes de bureau
- ⌨️ Navigation clavier intégrale (Tab / Entrée / Échap) + lecteurs d'écran supportés
- 🔊 Sons d'interface WebAudio (mutables) · effet CRT optionnel
- 💻 Terminal interactif (`help`, `whoami`, `projets`, `labs`, `contact`, `cv`…)
- 📱 Sur mobile : launcher tactile avec fiches plein écran
- 🖨️ CV imprimable en PDF (`window.print` + feuille de style print)

## Structure

Le site a deux portes d'entrée :

| Adresse | Rôle | Source |
|---|---|---|
| `/` et `/en/` | Page d'accueil classique qu'on fait défiler : services, réalisations, méthode, contact | **générée** par `node tools/build-vitrine.mjs` (styles `assets/css/vitrine.css`, script `assets/js/vitrine.js`) |
| `/bomyos/` et `/en/bomyos/` | Le portfolio interactif BomyOS | `bomyos/index.html` + `assets/js/bomyos.js` + `assets/css/bomyos.css` |

Les anciens liens vers BomyOS (`jimmybomy.fr/#projet-rois`, `#visite`…) sont renvoyés automatiquement vers `/bomyos/`.
Les ancres `#services`, `#projets`, `#apropos` et `#contact` restent sur la page d'accueil.

## Modifier le contenu de BomyOS

En haut de `assets/js/bomyos.js` :

- `PROJECTS` : la vitrine
- `LABS` : les expériences
- `XP` : le parcours

## Version anglaise (/en/)

La même interface BomyOS, traduite. `en/bomyos/index.html` est **généré** : après une modification de `bomyos/index.html`,
lancer `node tools/build-en.mjs`. Les textes de l'interface sont traduits par le dictionnaire
`assets/js/i18n-en.js` (ajouter `"texte français":"English text"` pour chaque nouveau texte) ;
le contenu SEO anglais est dans `tools/en-seo.html`. Les tests échouent si `en/bomyos/index.html` ou la page d'accueil ne sont pas à jour
ou si un projet n'a pas sa traduction.

## Tests

`node --test tests/*.test.mjs` (Node 22, aucune dépendance) vérifie à chaque push et chaque pull request :
le JavaScript, les fiches projets (champs, images, liens HTTPS, études de cas), la synchro avec le contenu SEO,
les fichiers référencés, les textes alternatifs des images, le service worker et le sitemap.

## Déploiement

Hébergé sur mon VPS Linux (Apache). Chaque fusion sur `main` déclenche la GitHub Action `Déploiement VPS`,
qui se connecte en SSH et fait un `git pull` dans `/var/www/jimmybomy.fr`.
