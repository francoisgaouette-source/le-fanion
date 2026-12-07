// Réglages publics du Fanion (app.lefanion.ai).
// Projet Supabase « Le Fanion ». La clé publique peut être dans le code : la sécurité vient des règles de la base.
window.FANION_CONFIG = window.APP_CONFIG = {
  supabaseUrl: "https://iuoaiambosdpsvsymupz.supabase.co",
  supabaseKey: "sb_publishable_OyJAYcd00NPMK0_yiW54dA_ySQhECPK",
  // Compte HoldingAI (compte.letabli.ai) : client OAuth du Fanion dans le projet Supabase « HoldingAI Compte »
  HOLDINGAI: {
    clientId: "e075c09b-a84c-453b-9ca1-19c3800af8ae",
    app: "fanion",
    // Le bêta (beta.lefanion.ai, testeurs seulement) revient sur sa propre adresse après la connexion
    retour: location.hostname === "beta.lefanion.ai" ? "https://beta.lefanion.ai/" : "https://app.lefanion.ai/"
  }
};
