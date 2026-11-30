// Source unique des projets : PROJECTS et LABS dans assets/js/bomyos.js.
// BomyOS les affiche, et l'accueil (tools/build-vitrine.mjs) les lit ici pour les lister aussi.
// Ajouter un projet dans bomyos.js suffit : il apparaît dans les deux après node tools/build-vitrine.mjs.
import { readFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url);

// Extrait un objet de données du script sans exécuter le reste.
function data(js, name) {
  const start = js.indexOf(`const ${name}=`);
  if (start < 0) throw new Error(`${name} introuvable dans bomyos.js`);
  let depth = 0, i = start + name.length + 7, inStr = null;
  for (; i < js.length; i++) {
    const c = js[i];
    if (inStr) { if (c === "\\") i++; else if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'" || c === "`") inStr = c;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) break;
  }
  return vm.runInNewContext("(" + js.slice(start + name.length + 7, i + 1) + ")");
}

export function loadProjets() {
  const js = readFileSync(new URL("assets/js/bomyos.js", root), "utf8");
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(new URL("assets/js/i18n-en.js", root), "utf8"), ctx);
  const EN = ctx.window.BOMY_EN || {};
  return { PROJECTS: data(js, "PROJECTS"), LABS: data(js, "LABS"), en: (s) => EN[s] ?? s };
}
