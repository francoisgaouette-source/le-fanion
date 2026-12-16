// Serveur du bêta du Fanion (beta.lefanion.ai) : l'app telle quelle, entourée de l'enveloppe bêta commune.
// L'enveloppe est servie par enveloppe.letabli.ai (dépôt letabli-enveloppe), jamais copiée ici. enveloppe-serveur.js est son petit
// serveur, copié tel quel (il ne change presque jamais) : il ajoute les fiches, puis l'enveloppe, à la page de l'app.
import { serveurBeta } from "./enveloppe-serveur.js";
export default serveurBeta({
  base: "xeftjlqxiztslnpxgocz",
  // La banque de terrains de la vraie base (lecture seulement, src/golf/donnees.js) : cette adresse-là, rien d'autre
  adresses: ["https://iuoaiambosdpsvsymupz.supabase.co/rest/v1/terrains"],
  fiches: ["/beta-fiche.js", "/beta-visite.js", "/beta-programme.js"],
});
