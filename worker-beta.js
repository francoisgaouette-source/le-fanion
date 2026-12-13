// Serveur du bêta du Fanion (beta.lefanion.ai) : l'app telle quelle, entourée de l'enveloppe bêta commune (enveloppe-beta/).
import { serveurBeta } from "./enveloppe-beta/serveur.js";
export default serveurBeta({
  base: "xeftjlqxiztslnpxgocz",
  // La banque de terrains de la vraie base (lecture seulement, src/golf/donnees.js) : cette adresse-là, rien d'autre
  adresses: ["https://iuoaiambosdpsvsymupz.supabase.co/rest/v1/terrains"],
  fiches: ["/beta-fiche.js", "/beta-visite.js", "/beta-programme.js"],
});
