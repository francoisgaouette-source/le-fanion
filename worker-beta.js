// Serveur du bêta du Fanion (beta.lefanion.ai) : l'app telle quelle, entourée de l'enveloppe bêta commune.
// L'enveloppe est servie par enveloppe.letabli.ai (dépôt letabli-enveloppe), jamais copiée ici. enveloppe-serveur.js est son petit
// serveur, copié tel quel (il ne change presque jamais) : il ajoute les fiches, puis l'enveloppe, à la page de l'app.
import { serveurBeta } from "./enveloppe-serveur.js";
export default serveurBeta({
  base: "xeftjlqxiztslnpxgocz",
  // La banque de terrains de la vraie base (lecture seulement, src/golf/donnees.js) : cette adresse-là, rien d'autre
  // + Samuel (l'IA : questions et analyse de l'élan), qui n'envoie rien à personne (Francois, 17 décembre 2026), et l'outil
  // qui repère le corps dans la vidéo de l'élan (MediaPipe : son code et son modèle, chargés par le téléphone)
  // + les fiches de jeux publiées et la boucle de retour (réponses aux idées, nouveautés) : Banc d'essai CF7, 19 décembre 2026
  adresses: ["https://iuoaiambosdpsvsymupz.supabase.co/rest/v1/terrains", "https://lefanion.ai/api/elan", "https://lefanion.ai/api/caddie",
    "https://lefanion.ai/api/caddie/status", "https://lefanion.ai/api/terrains", "https://lefanion.ai/api/jeux", "https://lefanion.ai/api/retour", "https://cdn.jsdelivr.net/npm/@mediapipe/", "https://storage.googleapis.com/mediapipe-models/"],
  fiches: ["/beta-fiche.js", "/beta-visite.js", "/beta-programme.js"],
});
