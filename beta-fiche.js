// La fiche bêta du Fanion : tout ce qui est propre au Fanion dans l'enveloppe bêta commune (enveloppe-beta/).
// Chargée seulement par le serveur du bêta (worker-beta.js), jamais par app.lefanion.ai. La visite : beta-visite.js.
window.BETA_FICHE = {
  // Identité
  app: "fanion", nom: "Le Fanion", tu: true,
  guide: { nom: "Samuel", portrait: "samuel.webp" },
  couleurs: { principale: "#2D562B", fond: "#f2eadb", guide: "#0C2416", action: "#C4511B", titre: "Fraunces,Georgia,serif" },
  css: "body.eb-en-visite #dbBadge,body.eb-en-visite .toast,body.eb-en-visite .cd-lanceur{display:none!important}body.eb-en-visite .sheet{max-height:calc(100dvh - var(--eb-h,0px) - 10px);overflow:auto}"
    // Au téléphone, l'en-tête n'a pas la place (le titre de l'écran était caché) : la pastille BÊTA va en bas à gauche, au-dessus du menu
    + "@media(max-width:700px){#eb-pastille{top:auto!important;bottom:calc(70px + env(safe-area-inset-bottom))!important;left:10px!important;padding:6px 12px!important;font-size:13px!important}"
    + "html[data-beta=prete] main{padding-bottom:64px}}"
    + "@media(max-width:1099px){body.eb-en-visite .bar{display:none!important}}@media(min-width:1100px){body.eb-en-visite .bar .aide-btn,body.eb-en-visite .bar .rond{visibility:hidden}body.eb-en-visite .sheet{max-height:90vh}}",
  exemples: ["Marc", "Luc", "Julie", "Simon", "Chantal", "Denis", "Sylvie"],
  // Adresses (worker-beta.js répète la base d'essai)
  adresse: "beta.lefanion.ai", vraie: "https://app.lefanion.ai/", base: "xeftjlqxiztslnpxgocz",
  // Envois à simuler, en plus de ceux que l'enveloppe connaît ; la banque de terrains de la vraie base, en lecture seulement
  envois: [/\/api\/(sms|push)$/, /\/functions\/v1\/envoyer\b/],
  lecture: ["https://iuoaiambosdpsvsymupz.supabase.co/"],
  // Liens : l'invitation à une partie, la clé du groupe commun, et les adresses qui passent avant la visite
  invitation: "offre",
  liens: { gang: /^[A-Za-z0-9]{8,40}$/ },
  sansVisite: ["partie", "code", "offre", "joueur", "apercu", "creer", "compte"],
  premierGeste: '[data-of="envoyer"]',
  // Le monde d'essai (fonctions de la base d'essai) ; avec la clé de la gang : le groupe commun des testeurs
  monde: {
    async accueillir(E, session) {
      const cle = E.garde("gang"), prenom = { p_prenom: session.nom || "" };
      const s = cle ? await E.rpc("beta_rejoindre", { p_cle: cle, ...prenom }) : null;
      if (s) { E.garde("gang", null); if (s.ok && s.change) return true; }
      const d = await E.rpc("beta_accueillir", prenom);
      return !!(d && d.nouveau);
    },
    recommencer: (E) => E.rpc("beta_recommencer"),
    // Le départ après les missions : une app vide, comme un nouvel utilisateur (Francois, 13 décembre 2026) ; base d'essai : beta_vider
    async vierge(E) { const r = await E.rpc("beta_vider"); return !!(r && r.ok); },
    // Les autres testeurs du groupe commun, jamais les joueurs fictifs du monde d'essai
    async amis(E) { const ou = await E.rpc("beta_ou"); return ou && ou.gang ? await E.rpc("beta_amis") : []; },
  },
  // Les choix de la pastille : le forfait à essayer, et le groupe
  async choix(E, t) {
    const ou = (await E.rpc("beta_ou")) || {}, mode = (t && t.mode && t.mode("fanion")) || "organisateur";
    const noms = { gratuit: "Invité", payant: "Joueur", organisateur: "Capitaine" };
    const sous = { gratuit: "Ce que voit un joueur qui ne paie pas", payant: "Le forfait Joueur", organisateur: "Celui qui organise le groupe" };
    const aller = (p) => async () => { const z = await E.rpc("beta_aller", { p_ou: p }); if (!z || !z.ok) throw new Error("Impossible de changer de groupe pour l’instant."); location.reload(); };
    return {
      etiquette: noms[mode], recommencer: ou.ici !== "gang",
      sections: [
        { titre: "Voir l’app comme", options: Object.keys(noms).map((k) => ({ nom: noms[k], sous: sous[k], actif: k === mode, faire: async () => { await HoldingAI.modeTesteur("fanion", k); location.reload(); } })) },
        { titre: "Jouer dans", options: ou.gang ? [{ nom: "La gang du bêta", sous: "Le groupe commun des testeurs", actif: ou.ici === "gang", faire: aller("gang") }, { nom: "Mon monde d’essai", sous: "Un groupe fictif juste pour toi", actif: ou.ici !== "gang", faire: aller("essai") }] : [] },
      ],
      note: ou.ici === "gang" ? "Ici, ce sont les vrais testeurs : la gang voit ce que tu fais." : "Le groupe, les joueurs et les invitations sont fictifs.",
    };
  },
  // L'app ouvre un lien : « Créer ma vraie partie » (?creer=1) mène au vrai écran de création, selon ce que la personne a le droit de faire
  prise(app, params, E) {
    E.outils = app;   // le programme bêta (beta-programme.js) vérifie les missions avec ces outils
    if (!params.has("creer")) return false;
    history.replaceState(null, "", location.pathname);
    if (app.canOrganize()) { app.go("quatuors", { rondeSel: null, rondeTab: null, orgDraft: null }); app.nouvelleInvitation(); } else app.go("setup");
    E.rpc("beta_ou").then((ou) => E.rappel("Bêta : crée ta partie pour vrai, mais aucun texto ne part." + (ou && ou.ici === "gang" ? " La gang du bêta la verra dans l’app." : "")));
    return true;
  },
};
