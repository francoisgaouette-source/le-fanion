// Réglages du site Fanion : la seule chose à modifier pour ouvrir les ventes.
window.FANION = {
  // Les prix (décision du 6 décembre 2026), avant taxes, par mois : Participant 5 $ ; Organisateur 10 $ + 1 $ par joueur actif.
  // Le paiement en ligne n'est pas encore ouvert : la page d'achat montre le calcul et invite à écrire.
  offre: { participant: 5, base: 10, parJoueur: 1 },
  // Nombre de joueurs en tout dans la liste (actifs et réserve)
  maxListe: 500,
  // Adresse de l'app
  appUrl: 'https://app.lefanion.ai/',
  // Courriel de contact
  email: 'bonjour@fanion.ai'
};
