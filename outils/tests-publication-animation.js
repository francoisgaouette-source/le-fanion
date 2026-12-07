#!/usr/bin/env node
/* Tests du parcours de publication des capsules, sur données simulées seulement : node outils/tests-publication-animation.js
 * Rien n'est lu ni écrit sur GitHub. */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const P = require('./publication-animation.js');
let n = 0; const t = (nom, f) => { try { f(); n++; } catch (e) { console.error('ÉCHEC : ' + nom); throw e; } };

const samuel = fs.readFileSync(path.join(__dirname, '..', 'samuel.webp')).toString('base64');
const lien = f => `https://github.com/${P.DEPOT}/blob/${P.BRANCHE}/animations/${f}`;
const corps = (cat, f, id, claude = true) => `Catégorie : ${cat}\n\nFichier vérifié : ${lien(f)}\n\n<!-- fanion-publication:${id} -->\n\n${claude ? '@claude, vérifie la capsule dans la section choisie…' : ''}`;
const capsule = (extra = '') => `<!DOCTYPE html><html lang="fr-CA"><head><meta charset="utf-8"><style>.s{aspect-ratio:400/230}</style></head><body>
<div class="commandes"><button>Pause</button><button>Rejouer</button><button>Étape suivante</button></div>
<div class="scene"><img alt="Samuel, ton caddie" src="data:image/webp;base64,${samuel}"></div>
<p class="legende">Ta balle est à 150 verges du vert.</p>${extra}<script>/* lecture au chargement */</script></body></html>`;

// Demandes simulées
const D1 = { number: 101, title: P.titreDemande('Les pieds dans la flaque', 'Règles'), body: corps('Règles', 'les-pieds-dans-la-flaque.html', 'cap-0001') };
const D2 = { number: 102, title: P.titreDemande('Le vent', 'Laboratoire'), body: corps('Laboratoire', 'le-vent.html', 'cap-0002') };

t('le titre suit le format', () => {
  assert.strictEqual(D1.title, '[Animation] Les pieds dans la flaque · Règles');
  assert.deepStrictEqual(P.lireTitre(D1.title), { titre: 'Les pieds dans la flaque', categorie: 'Règles' });
  assert.strictEqual(P.lireTitre('[Animation] Le vent · Golf'), null);          // catégorie inconnue
  assert.strictEqual(P.lireTitre('Les pieds dans la flaque · Règles'), null);   // préfixe absent
  assert.strictEqual(P.lireTitre('[Animation] Titre · avec voix · Laboratoire').titre, 'Titre · avec voix'); // « · » dans le titre
});
t('une demande correcte passe', () => {
  const r = P.verifierDemande(D1, [D1, D2]);
  assert.ok(r.ok, r.erreurs.join(' / '));
  assert.strictEqual(r.id, 'cap-0001'); assert.strictEqual(r.chemin, 'animations/les-pieds-dans-la-flaque.html');
});
t('le marqueur évite un doublon : on reprend la demande existante', () => {
  assert.strictEqual(P.demandeExistante([D1, D2], 'cap-0002').number, 102);
  assert.strictEqual(P.demandeExistante([D1, D2], 'cap-9999'), null);
  const copie = { ...D1, number: 103 };
  const r = P.verifierDemande(copie, [D1, D2, copie]);
  assert.ok(!r.ok && r.erreurs.some(e => /Doublon/.test(e)));
});
t('un marqueur absent est refusé (cas des demandes nº 7, 8 et 9)', () => {
  const r = P.verifierDemande({ number: 7, title: '[Animation] Les pieds dans la flaque · Règles', body: 'Ajouter l’animation approuvée à la section **Règles**.\n\nFichier : joindre la capsule…\n\n@claude' });
  assert.ok(!r.ok && r.erreurs.some(e => /Marqueur/.test(e)) && r.erreurs.some(e => /Aucun lien/.test(e)));
});
t('un lien vers main ou beta est refusé', () => {
  for (const b of ['main', 'beta']) {
    const r = P.verifierDemande({ ...D1, body: D1.body.replace(`/blob/${P.BRANCHE}/`, `/blob/${b}/`) });
    assert.ok(!r.ok && r.erreurs.some(e => /branche/.test(e)), b);
  }
});
t('un fichier hors animations/ ou mal nommé est refusé', () => {
  for (const f of ['a-revoir/vieux.html', 'Majuscule.html', 'capsule.mp4', '../app.js']) {
    const r = P.verifierDemande({ ...D1, body: corps('Règles', f, 'cap-0001') });
    assert.ok(!r.ok, f);
  }
});
t('le lien raw.githubusercontent est aussi lu', () => {
  const r = P.verifierDemande({ ...D1, body: D1.body.replace(lien('les-pieds-dans-la-flaque.html'), `https://raw.githubusercontent.com/${P.DEPOT}/${P.BRANCHE}/animations/les-pieds-dans-la-flaque.html`) });
  assert.ok(r.ok, r.erreurs.join(' / '));
});
t('sans @claude : un avertissement', () => {
  const r = P.verifierDemande({ ...D1, body: corps('Règles', 'les-pieds-dans-la-flaque.html', 'cap-0001', false) });
  assert.ok(r.avertissements.some(e => /@claude/.test(e)));
});
t('une capsule complète passe', () => { const r = P.verifierCapsule(capsule()); assert.ok(r.ok, r.erreurs.join(' / ')); assert.deepStrictEqual(r.avertissements, []); });
t('une capsule qui charge une vidéo ou une police externe est refusée', () => {
  assert.ok(!P.verifierCapsule(capsule('<video src="/animations/02.mp4"></video>')).ok);
  assert.ok(!P.verifierCapsule(capsule('<link rel="stylesheet" href="https://fonts.googleapis.com/css2">')).ok);
  assert.ok(P.verifierCapsule(capsule('<video src="data:video/mp4;base64,AAAA"></video>')).ok); // vidéo intégrée : permise
});
t('une commande manquante est refusée', () => {
  const r = P.verifierCapsule(capsule().replace('<button>Rejouer</button>', ''));
  assert.ok(!r.ok && r.erreurs.some(e => /Rejouer/.test(e)));
});
t('un autre portrait que le portrait officiel est refusé', () => {
  const r = P.verifierCapsule(capsule().replace(samuel, Buffer.from('autre image').toString('base64')));
  assert.ok(!r.ok && r.erreurs.some(e => /Samuel/.test(e)));
});
t('vouvoiement et mètres : avertissements', () => {
  const r = P.verifierCapsule(capsule('<p>Vous êtes à 40 mètres.</p>'));
  assert.ok(r.avertissements.length === 2);
});
console.log(`${n} tests réussis (données simulées).`);
