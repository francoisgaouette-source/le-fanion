// L'enveloppe bêta : le serveur (Worker Cloudflare) commun. Le Worker de chaque bêta l'importe et donne sa fiche de serveur :
// { base: "<projet Supabase d'essai>", adresses: [autres adresses permises], fiches: ["/beta-fiche.js"…] }.
// - ajoute l'enveloppe à la page de l'app (juste après holdingai.js) ;
// - cran de sûreté : la page reste fermée tant que l'enveloppe n'a pas dit « prête » ;
// - la page ne peut joindre que la base d'essai, le compte commun et les adresses permises ;
// - pas indexé par les moteurs de recherche.
const MORCEAUX = ["noyau", "filet", "visite", "programme", "pastille", "avis", "porte"].map((x) => `/enveloppe-beta/${x}.js`);
const STYLE = "/enveloppe-beta/enveloppe.css";
const COMPTE = "https://wwakxuzuhmdmweluafiz.supabase.co https://compte.letabli.ai";
const CRAN = `<meta name="robots" content="noindex, nofollow"><style>html:not([data-beta="prete"]) body{visibility:hidden!important}#eb-porte,#eb-cran{visibility:visible!important}
#eb-cran{position:fixed;inset:0;z-index:2147483200;background:#fff;color:#222;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;font:18px/1.5 system-ui,sans-serif}#eb-cran button{font:inherit;min-height:48px;border-radius:12px;border:1px solid #222;background:#fff;color:#222}</style>
<script>setTimeout(function(){if(document.documentElement.dataset.beta==="prete"||document.getElementById("eb-porte"))return;var d=document.createElement("div");d.id="eb-cran";d.innerHTML='<p>Le bêta ne répond pas.<br>Un nouvel essai règle souvent tout.</p><button onclick="location.reload()">Réessayer</button>';document.documentElement.appendChild(d)},8000)</script>`;

// Chaque nouvelle version est reprise par les téléphones (?v=<empreinte> ; sinon le cache de l'app garde l'ancienne)
let empreinte = null;
async function version(env, origine, fichiers) {
  if (empreinte) return empreinte;
  let tout = "";
  for (const f of fichiers) tout += await (await env.ASSETS.fetch(new Request(new URL(f, origine)))).text();
  const h = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(tout));
  return (empreinte = [...new Uint8Array(h)].slice(0, 5).map((b) => b.toString(16).padStart(2, "0")).join(""));
}
export function serveurBeta(S) {
  const fichiers = [...S.fiches, ...MORCEAUX];
  const permises = `connect-src 'self' https://${S.base}.supabase.co wss://${S.base}.supabase.co ${COMPTE} ${(S.adresses || []).join(" ")}; form-action 'self'; base-uri 'self'; frame-ancestors 'self'`;
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      let res = await env.ASSETS.fetch(request);
      // Adresse sans fichier (ex. /ronde) : la page de l'app
      if (res.status === 404 && request.method === "GET" && !/\.\w+$/.test(url.pathname)) res = await env.ASSETS.fetch(new Request(new URL("/", url.origin), request));
      if (res.status >= 300 && res.status < 400) return res;
      const type = res.headers.get("Content-Type") || "", page = type.includes("text/html"), h = new Headers(res.headers);
      h.set("X-Robots-Tag", "noindex, nofollow");
      h.set("X-Content-Type-Options", "nosniff");
      h.set("Referrer-Policy", "strict-origin-when-cross-origin");
      if (page || ["/sw.js", "/config.js", STYLE, ...fichiers].includes(url.pathname)) h.set("Cache-Control", "no-cache");
      if (page) h.set("Content-Security-Policy", permises);
      const sortie = new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
      if (!page) return sortie;
      // Les petites pages sans connexion (fiches, aides) : pas de porte
      if (/\.html$/.test(url.pathname) && url.pathname !== "/index.html") return sortie;
      const v = await version(env, url.origin, [...fichiers, STYLE]);
      return new HTMLRewriter()
        .on("head", { element(e) { e.prepend(CRAN, { html: true }); } })
        .on("script[src^='holdingai.js']", { element(e) { e.after(`<link rel="stylesheet" href="${STYLE}?v=${v}">` + fichiers.map((f) => `<script src="${f}?v=${v}"></script>`).join(""), { html: true }); } })
        .transform(sortie);
    },
  };
}
