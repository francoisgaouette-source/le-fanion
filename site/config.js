// Réglages du site Fanion : la seule chose à modifier pour ouvrir les ventes.
window.FANION = {
  // Les forfaits payants : prix de la saison (avant taxes), joueurs actifs et lien de paiement Stripe (Payment Link).
  // Laisser stripe vide tant que les ventes d'un forfait ne sont pas ouvertes : le bouton Payer reste désactivé.
  forfaits: {
    groupe: { nom: 'Groupe', prix: 49, joueurs: 32, stripe: '' },
    club: { nom: 'Club', prix: 89, joueurs: 64, stripe: '' },
    ligue: { nom: 'Ligue', prix: 149, joueurs: 128, stripe: '' }
  },
  // Nombre de joueurs en tout dans la liste (actifs et réserve)
  maxListe: 500,
  // Adresse de l'app
  appUrl: 'https://app.lefanion.ai/',
  // Courriel de contact
  email: 'bonjour@fanion.ai'
};
