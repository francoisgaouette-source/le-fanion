// Serveur du bêta du Fanion (beta.lefanion.ai) : sert les fichiers de l'app tels quels et ajoute beta.js à la page,
// qui réserve l'accès aux testeurs et affiche la pastille « BÊTA ». Pas indexé par les moteurs de recherche.
// beta.js?v=<empreinte> : chaque nouvelle version de beta.js est reprise par les téléphones (sinon le cache de l'app garde l'ancienne)
let empreinte = null;
async function versionBeta(env, origine) {
  if (empreinte) return empreinte;
  const r = await env.ASSETS.fetch(new Request(new URL("/beta.js", origine)));
  const h = await crypto.subtle.digest("SHA-1", await r.arrayBuffer());
  empreinte = [...new Uint8Array(h)].slice(0, 5).map((b) => b.toString(16).padStart(2, "0")).join("");
  return empreinte;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let res = await env.ASSETS.fetch(request);
    // Adresse sans fichier (ex. /ronde) : la page de l'app
    if (res.status === 404 && request.method === "GET" && !/\.\w+$/.test(url.pathname)) {
      res = await env.ASSETS.fetch(new Request(new URL("/", url.origin), request));
    }
    if (res.status >= 300 && res.status < 400) return res;
    const type = res.headers.get("Content-Type") || "";
    const h = new Headers(res.headers);
    h.set("X-Robots-Tag", "noindex, nofollow");
    h.set("X-Content-Type-Options", "nosniff");
    h.set("Referrer-Policy", "strict-origin-when-cross-origin");
    const p = url.pathname;
    if (type.includes("text/html") || p === "/sw.js" || p === "/config.js" || p === "/beta.js") h.set("Cache-Control", "no-cache");
    const sortie = new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
    if (!type.includes("text/html")) return sortie;
    const v = await versionBeta(env, url.origin);
    return new HTMLRewriter()
      .on("head", { element(e) { e.prepend('<meta name="robots" content="noindex, nofollow">', { html: true }); } })
      .on("script[src^='holdingai.js']", { element(e) { e.after(`<script src="beta.js?v=${v}"></script>`, { html: true }); } })
      .transform(sortie);
  },
};
