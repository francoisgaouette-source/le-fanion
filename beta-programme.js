// Le programme bêta du Fanion (lot 1, pilote du lundi 4 au lundi 11 janvier 2027 (Francois, 20 décembre 2026 : rush, puis bêta le 4 janvier)) : la vidéo et son résumé, les missions et leurs vérifications.
// Le déroulement commun (journal, accueil, missions une à une, questions de sortie) est dans l’enveloppe commune (enveloppe.letabli.ai).
// Chargé seulement par le serveur du bêta (worker-beta.js), jamais par app.lefanion.ai.
// Une mission est réussie seulement quand la base le confirme (lecture de la base d'essai par les outils de l'app, EnveloppeBeta.outils),
// jamais sur un clic. Les événements ne portent aucun nom, numéro ni contenu de formulaire : seulement le nom de la mission.
(function () {
  "use strict";
  const F = window.BETA_FICHE; if (!F) return;
  const app = (ctx) => ctx.app || {};
  // Une seule lecture de la base par tour (ctx.une) ; seulement les invitations de mon coin
  const offres = (ctx) => ctx.une("offres", () => app(ctx).Store.listOffres());
  const miennes = async (ctx) => (await offres(ctx)).filter((o) => o.groupId === app(ctx).Store.gid);
  // Relire l'invitation dans la base : elle existe et se rouvre
  const rouvre = async (ctx, o, test) => { const x = await app(ctx).Store.getOffre(o.id); return !!(x && (!test || test(x))); };
  const premiere = async (ctx, liste, test) => { for (const o of liste) if (test(o) && (await rouvre(ctx, o, test))) return true; return false; };
  const LABO = "programme.labo";

  F.programme = {
    version: "pilote-1",
    trace: /^(localhost|127\.0\.0\.1)$/.test(location.hostname),   // sur l'ordinateur : chaque événement dans la console du navigateur
    roles: { organisateur: "Organiser une partie", participant: "Me joindre à une partie" },
    questionRole: "Organiser une partie pour ta gang, ou te joindre à une partie où on t’invite ?",
    // La vidéo finale de Samuel n'est pas encore livrée : sans « src », l'accueil montre le résumé écrit et laisse continuer.
    // Quand elle arrive : la déposer (ex. /videos/samuel-accueil.mp4, sous-titres .vtt) et remplir src, sousTitres et affiche.
    video: {
      src: "", sousTitres: "", affiche: "",
      titre: "Une minute avec Samuel",
      accroche: "Je suis Samuel, ton caddie. En une minute, je te montre comment Le Fanion organise ta partie, du « Qui joue samedi ? » jusqu’au 19e trou.",
      titreResume: "Le Fanion en une minute",
      resume: [
        "<b>« Qui joue samedi ? »</b> Une invitation, et les réponses arrivent toutes au même endroit, sans chaîne de textos.",
        "<b>Ta gang</b> : tes joueurs et qui a confirmé, d’un coup d’œil.",
        "<b>Le jeu et les quatuors</b> : tu choisis la formule, Samuel forme les groupes en variant les partenaires.",
        "<b>Les scores</b> font les résultats, et le règlement au 19e trou se calcule tout seul.",
        "<b>À toi d’essayer</b> avec des joueurs fictifs : rien ne part. Le Laboratoire t’attend aussi, si le cœur t’en dit.",
      ],
      invitation: "Essaie d’abord dans la Pratique (des joueurs fictifs, rien ne part), ou va droit à tes Premiers pas.",
      apres: "À toi de jouer",
    },
    // Le concept, dit par Samuel, et les 3 bénéfices (textes approuvés par Francois le 13 décembre 2026) : l'accueil de l'enveloppe commune
    concept: [
      "Salut, moi c’est Samuel, ton caddie.",
      "Le Fanion organise tes parties de golf avec ta gang, du « Qui joue samedi ? » jusqu’au 19e trou.",
      "Tu invites, tout le monde répond au même endroit, et je forme les quatuors.",
      "Après la ronde, chacun confirme sa carte et les comptes se font tout seuls.",
    ],
    // L'animation d'accueil, au lieu de la vidéo (Francois, 14 décembre 2026 : des animations plutôt que des vidéos). Textes tirés du
    // concept et des bénéfices approuvés le 13 décembre. Elle ne joue qu'une fois approuvée dans la console (table animations du
    // compte commun, ligne fanion / accueil) ; sinon, la présentation en bulles. Aperçu : beta.lefanion.ai/?apercu=accueil
    animation: {
      cle: "accueil", titre: "Le Fanion en une minute",
      scenes: [
        { texte: "Salut, moi c’est Samuel, ton caddie.", image: "/personnages/samuel-visage-parle.webp", effet: "apparait", duree: 3500 },
        { texte: "Le Fanion organise tes parties de golf avec ta gang, du « Qui joue samedi ? » jusqu’au 19e trou.", image: "/personnages/samuel-drapeau.webp", effet: "glisse", duree: 5500 },
        { texte: "Tu invites, et tout le monde répond au même endroit. <b>Fini la chaîne de textos.</b>", image: "/personnages/samuel-explique.webp", effet: "glisse", duree: 5000 },
        { texte: "Je forme les quatuors en variant les partenaires d’une semaine à l’autre.", image: "/personnages/samuel-quatuor.webp", effet: "zoom", duree: 5000 },
        { texte: "Après la ronde, chacun confirme sa carte, et <b>les comptes se font tout seuls</b>.", image: "/personnages/samuel-marque.webp", effet: "glisse", duree: 5000 },
        { texte: "À toi d’essayer : ici, les joueurs sont fictifs et rien ne part.", image: "/personnages/samuel-pouce.webp", effet: "apparait", duree: 4500 },
      ],
    },
    // Les questions de sortie (enveloppe commune : 5 au plus). Les 3 communes, plus le bénéfice immédiat (n° 4, Francois, 14 décembre 2026) :
    // on mesure si les testeurs le ressentent dès la première visite avant d'ajouter quoi que ce soit.
    questions: [
      ["expliquer", "Comment expliquerais-tu Le Fanion à un ami ?"],
      ["sourire", "Qu’est-ce qui t’a fait sourire dans les 2 premières minutes ? (Rien, c’est une réponse aussi.)"],
      ["aide", "Qu’est-ce qui t’a le plus aidé ?"],
      ["hesite", "Où as-tu hésité ou décidé d’arrêter ?"],
    ],
    benefices: [
      { titre: "Fini la chaîne de textos", texte: "Une invitation, et toutes les réponses arrivent au même endroit." },
      { titre: "Des quatuors qui se mélangent", texte: "Samuel forme les groupes en variant les partenaires d’une semaine à l’autre." },
      { titre: "Les comptes sans calculatrice", texte: "Les scores font les résultats et « Les comptes du 19e », confirmés par tous." },
    ],
    // Le parcours d'arrivée commun en 7 étapes (approuvé par Francois le 16 décembre 2026, bêta du 4 janvier 2027) : l'enveloppe commune
    // (letabli-enveloppe, parcours.js) reprend l'accueil (video), les bénéfices et la démo (animation) de cette fiche, et ajoute ces trois blocs.
    parcours: {
      objectifs: "Organiser une partie de golf avec ta gang, c’est souvent une chaîne de textos, des quatuors à refaire et des comptes à la calculatrice. Le Fanion règle tout ça au même endroit, de l’invitation jusqu’au 19e trou.",
      concepts: [
        ["Ta gang", "Le groupe de golfeurs avec qui tu joues : leurs noms, leur index et leurs coordonnées."],
        ["Une partie", "Une ronde à une date, sur un terrain, avec les joueurs qui ont dit oui."],
        ["L’invitation", "Le « Qui joue samedi ? » : chacun répond Oui ou Non, sans avoir besoin d’un compte."],
        ["Le quatuor", "Le groupe de quatre qui part ensemble ; Samuel varie les partenaires d’une semaine à l’autre."],
        ["Le jeu", "La formule de la partie (Best Ball, Skins, Vegas…) et ce que vaut chaque point."],
        ["Le 19e trou", "Le règlement d’après-ronde : qui paie qui, calculé à partir des cartes confirmées."],
      ],
      fonctions: [
        ["Inviter", "Une invitation pour ta gang ; les réponses arrivent toutes dans l’app."],
        ["Former les quatuors", "Samuel propose les groupes ; tu les changes d’un geste si tu veux."],
        ["Pointer la ronde", "Chacun entre ses scores trou par trou, puis confirme sa carte."],
        ["Régler les comptes", "L’app calcule les gains selon le jeu choisi : personne ne sort la calculatrice."],
      ],
    },
    attente: "Quand quelqu’un t’invite, l’invitation apparaît ici. En attendant, la Pratique te montre comment répondre.",
    missions: {
      organisateur: [
        { id: "profil", titre: "Complète ton profil", resultat: "Ton index est enregistré dans ton profil de golfeur.",
          indice: "Ouvre Réglage, puis Profil. Ton index suffit ; touche « Enregistrer ».", valeur: "meaningful_action", bravo: "Ton profil est enregistré.",
          async reussie(ctx) { const l = await ctx.une("moi", () => app(ctx).Store.myPlayers()); return (l || []).some((r) => String(r.index == null ? "" : r.index).trim() !== ""); } },
        { id: "gang", titre: "Prépare ta gang", resultat: "Ta gang compte au moins quatre partenaires, dont un que tu as ajouté toi-même.",
          indice: "Ouvre Joueur, puis touche « Ajouter » : un prénom et un numéro inventé (ex. 514 555-0199). Aucun texto ne part.", valeur: "meaningful_action", bravo: "Ta gang est prête.",
          async reussie(ctx) {
            const l = await ctx.une("banque", () => app(ctx).Store.listBank()), n = (l || []).length;
            const base = ctx.garderBase("banque", n);
            return n - 1 >= 4 && n > base;   // moi exclu ; le monde d'essai en a déjà : il faut en avoir ajouté un
          } },
        { id: "sortie", titre: "Prépare ta prochaine sortie", premier: true, resultat: "Une partie avec ton terrain et ta date est enregistrée, et tu la retrouves dans Ronde.",
          indice: "Ouvre Ronde, puis touche « Créer » : choisis le terrain et la date, puis « Envoyer ». Sur le bêta, rien ne part.", valeur: "outing_saved", bravo: "Ta sortie est enregistrée. C’est ton premier succès !",
          async reussie(ctx) { return premiere(ctx, await miennes(ctx), (o) => (o.createdAt || 0) >= ctx.debut - 120000 && !!o.course && (o.dates || []).length > 0); } },
        { id: "jeu", titre: "Choisis le jeu", resultat: "La formule et les montants de ta sortie sont enregistrés.",
          indice: "Dans ta ronde, section « Quatuor et départ » : touche « Répartir », choisis le jeu, puis « Enregistrer ».", valeur: "meaningful_action", bravo: "Le jeu est choisi.",
          async reussie(ctx) { return premiere(ctx, await miennes(ctx), (o) => Object.values(o.jeux || {}).some((j) => j && j.format)); } },
        { id: "quatuors", titre: "Forme les quatuors", resultat: "Les groupes de ta sortie sont enregistrés. Avec cinq joueurs, un groupe incomplet est accepté.",
          indice: "Dans ta ronde, section « Quatuor et départ » : touche « Répartir », Samuel propose les groupes, tu enregistres.", valeur: "teams_saved", bravo: "Le jeu est choisi et les quatuors sont formés.",   // « Répartir » enregistre les deux d'un coup : le rappel les nomme tous les deux (Banc d'essai, 24 décembre 2026)
          async reussie(ctx) { return premiere(ctx, await miennes(ctx), (o) => Object.values(o.foursomes || {}).some((l) => Array.isArray(l) && l.some((g) => (g.joueurs || []).length > 0))); } },
        { id: "labo", titre: "Explore le Laboratoire", facultative: true, resultat: "Tu as ouvert le Laboratoire : tes parties, ton élan et tes notes.",
          indice: "Le Laboratoire est dans le menu (au téléphone : « Plus »).", valeur: "meaningful_action", bravo: "Tu as trouvé le Laboratoire.",
          // Pas d'écriture dans la base ici : la mission est réussie quand l'écran du Laboratoire s'est ouvert
          async reussie(ctx) { if (app(ctx).S && app(ctx).S.view === "labo") window.EnveloppeBeta.garde(LABO, "1"); return !!window.EnveloppeBeta.garde(LABO); } },
      ],
      participant: [
        { id: "reponse", titre: "Réponds à une invitation", premier: true, resultat: "Ta réponse (oui ou non) est enregistrée, et l’organisateur la voit.",
          indice: "À l’accueil, ouvre l’invitation, puis touche Oui ou Non pour la date.", valeur: "attendance_confirmed", bravo: "Ta réponse est enregistrée : l’organisateur la voit. C’est ton premier succès !",
          async reussie(ctx) {
            const A = app(ctx), cle = "rep_" + A.presKey(A.ls.get("pelland.me", "") || ""); if (cle === "rep_") return false;
            const recente = (o) => { const r = o[cle]; return !!(r && (r.at || 0) >= ctx.debut - 60000 && ((r.dates || []).length || (r.non || []).length)); };
            return premiere(ctx, await offres(ctx), recente);
          } },
      ],
    },
    // Un participant sans invitation à venir ne peut pas agir : « En attente d’une invitation » (et il n'est pas compté)
    enAttente(m, ctx) {
      if (m.id !== "reponse") return false;
      const S = app(ctx).S; if (!S || !S.offres) return false;
      return !S.offres.some((o) => (o.dates || []).some((d) => d > Date.now()));
    },
    // Où va le résumé des missions : en haut de l'accueil de l'app
    ancre() { const E = window.EnveloppeBeta, A = (E && E.outils) || {}; return A.S && A.S.view === "home" && !A.Store.needLogin ? document.getElementById("view") : null; },
    vue() { const A = (window.EnveloppeBeta || {}).outils; return A && A.S ? A.S.view : ""; },
    allerAccueil() { const A = (window.EnveloppeBeta || {}).outils; if (A) A.go("home"); },
  };
})();
