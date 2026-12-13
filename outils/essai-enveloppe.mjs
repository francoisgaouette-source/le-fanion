// Essai de l'enveloppe bêta sur l'ordinateur, sans base ni compte : node outils/essai-enveloppe.mjs
//   http://localhost:8742/            Le Fanion, dans l'enveloppe, avec un faux compte de testeur
//   http://localhost:8742/commis/     une fausse app « Commis », au vous, dans la même enveloppe (aucun fichier du dossier changé)
// Cas du faux compte, dans l'adresse : &cas=ok | deconnecte | code (pas testeur) | panne (compte en panne)
// Pannes exprès : &brise=noyau (l'app doit rester fermée) ou &brise=visite (l'app doit s'ouvrir quand même)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json", ".json": "application/json" };

// Le minimum de HTMLRewriter (Cloudflare) dont le serveur de l'enveloppe se sert
globalThis.HTMLRewriter = class {
  constructor() { this.r = []; }
  on(s, h) { this.r.push([s, h]); return this; }
  transform(res) {
    const fait = res.text().then((html) => { for (const [s, h] of this.r) h.element({ prepend: (x) => { html = html.replace(/<head[^>]*>/, (m) => m + x); }, after: (x) => { html = html.replace(/<script src=["']\/?holdingai\.js[^>]*><\/script>/, (m) => m + x); } }); return html; });
    return { status: res.status, headers: res.headers, arrayBuffer: async () => new TextEncoder().encode(await fait) };
  }
};
// serveur.js est un module : on le charge par une copie .mjs en mémoire
const { serveurBeta } = await import("data:text/javascript;base64," + fs.readFileSync(path.join(RACINE, "enveloppe-beta/serveur.js")).toString("base64"));

const FAUX_COMPTE = `(() => {
  const cas = new URLSearchParams(location.search).get("cas") || sessionStorage.getItem("cas") || "ok"; sessionStorage.setItem("cas", cas);
  const panne = () => { if (cas === "panne" && window.EnveloppeBeta) EnveloppeBeta.compte.panne = true; };
  window.HoldingAI = { jeton: async () => null, estRetour: () => false, session: async () => cas === "deconnecte" ? null : { uid: "essai", nom: "Camille Tremblay" },
    testeur: async () => { panne(); return { testeur: cas === "ok", modes: {}, mode: () => null }; }, connecter: async () => alert("Connexion (faux compte)"),
    activerTesteur: async (c) => { panne(); if (cas === "panne") throw new Error("Le compte ne répond pas."); if (c !== "BETA-OK") throw new Error("Ce code n'existe pas."); sessionStorage.setItem("cas", "ok"); return { testeur: true }; },
    modeTesteur: async () => ({}), noterVisite() {}, deconnexion() {}, demarrer: async () => ({ session: null }) };
})();`;
const COMMIS_PAGE = `<!DOCTYPE html><html lang="fr-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Commis (essai)</title></head><body style="font:16px system-ui;margin:0;padding:70px 16px">
<header style="position:fixed;top:0;left:0;right:0;height:52px;background:#7a3b69;color:#fff;padding:14px">Commis</header><main><h1>Épicerie</h1><div data-visite="liste"><p>Pâtes, sauce</p><button data-visite="comparer" id="cmp">Comparer les prix</button></div><p id="rep"></p><a href="sms:5145550100">Texto</a> <a href="https://wa.me/1">WhatsApp</a></main>
<script src="config.js"></script><script src="holdingai.js"></script><script>document.getElementById("cmp").onclick=()=>{document.getElementById("rep").textContent="Chez Maxi : 8,40 $";localStorage.setItem("commis.compare","1")};if(window.EnveloppeBeta)EnveloppeBeta.prise({},new URLSearchParams(location.search));</script></body></html>`;
const COMMIS_FICHE = `window.BETA_FICHE={app:"commis",nom:"Le Commis",tu:false,guide:{nom:"Le guide",portrait:"/favicon.svg"},couleurs:{principale:"#7a3b69",fond:"#f6eef4"},exemples:["Marc"],adresse:"beta.lecommis.ai",vraie:"https://app.lecommis.ai/",base:"essai",premierGeste:"#cmp",
visite:{combien:1,monde:()=>({}),suites:{organisateur:{fin:"",etapes:[
{titre:"Votre liste",async jouer(v){await v.dire({texte:"<b>Bonjour "+v.esc(v.n(0))+".</b> Voici votre liste.",bouton:"Continuer",cible:'[data-visite="liste"]'})}},
{titre:"Repère disparu",async jouer(v){v.dire({texte:"Ce repère n’existe pas.",cible:'[data-visite="rien"]'});await v.attendre(()=>false)}},
{titre:"Comparez",async jouer(v){v.dire({texte:"Touchez « Comparer ».",cible:'[data-visite="comparer"]'});await v.attendre(()=>document.getElementById("rep").textContent);await v.dire({texte:"C’est fait.",bouton:"Terminer"})}}]}}}};`;

const actifs = (commis) => ({ ASSETS: { async fetch(req) {
  let p = decodeURIComponent(new URL(req.url).pathname); if (p === "/") p = "/index.html";
  const rep = (t, x) => new Response(x, { headers: { "Content-Type": TYPES[t] } });
  if (p === "/config.js") return rep(".js", "window.APP_CONFIG=window.FANION_CONFIG={HOLDINGAI:{app:'essai'}};");
  if (p === "/holdingai.js") return rep(".js", FAUX_COMPTE);
  if (commis && p === "/index.html") return rep(".html", COMMIS_PAGE);
  if (commis && p === "/beta-fiche.js") return rep(".js", COMMIS_FICHE);
  const f = path.join(RACINE, path.normalize(p)); if (!f.startsWith(RACINE) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return new Response("Introuvable", { status: 404 });
  return rep(path.extname(f), fs.readFileSync(f));
} } });
const fanion = serveurBeta({ base: "essai", fiches: ["/beta-fiche.js", "/beta-visite.js", "/beta-programme.js"] }), commis = serveurBeta({ base: "essai", fiches: ["/beta-fiche.js"] });
let brise = "";
http.createServer(async (q, r) => {
  let u = new URL(q.url, "http://localhost:8742"); const b = u.searchParams.get("brise"); if (b !== null) brise = b;
  if (brise && u.pathname.endsWith(`enveloppe-beta/${brise}.js`)) { r.writeHead(200, { "Content-Type": TYPES[".js"], "Cache-Control": "no-store" }); return r.end("throw new Error('brisé exprès')"); }
  const c = u.hostname === "localhost" && (/^\/commis(\/|$)/.test(u.pathname) || /\/commis\//.test(q.headers.referer || "")); if (c) u = new URL((u.pathname.replace(/^\/commis/, "") || "/") + u.search, u);
  const rep = await (c ? commis : fanion).fetch(new Request(u), actifs(c));
  const h = Object.fromEntries(rep.headers); h["cache-control"] = "no-store"; delete h["content-length"];
  r.writeHead(rep.status, h); r.end(Buffer.from(await rep.arrayBuffer()));
}).listen(8742, "127.0.0.1", () => console.log("http://localhost:8742/ et http://localhost:8742/commis/"));
