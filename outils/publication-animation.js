#!/usr/bin/env node
/* Vérification d'une capsule publiée par la console d'animation (ChatGPT) avant que Claude la reprenne dans l'app.
 *
 * Le parcours (brief « Production des animations depuis la Console », 7 décembre 2026) :
 *   1. Francois clique « Publier » sur une version approuvée dans la console d'animation.
 *   2. La capsule arrive dans animations/<fichier>.html, sur la branche chatgpt-animations (jamais sur main ni beta).
 *   3. Une demande GitHub est créée (ou reprise si son marqueur existe déjà) :
 *        titre : [Animation] <titre> · <catégorie>
 *        corps : la catégorie, le lien vérifié vers le fichier, le marqueur fanion-publication:<id> et la mention @claude.
 *   4. Claude vérifie la capsule, propose l'intégration sur une branche et attend l'accord de Francois.
 *
 * Utilisation :
 *   node outils/publication-animation.js demande <numéro>   vérifie une demande GitHub réelle (lecture seulement)
 *   node outils/publication-animation.js capsule <fichier>  vérifie un fichier HTML local
 * Les tests sur données simulées : node outils/tests-publication-animation.js
 */
'use strict';
const crypto = require('crypto');

const DEPOT = 'francoisgaouette-source/le-fanion';
const BRANCHE = 'chatgpt-animations';
const CATEGORIES = ['Règles', 'Académie', 'Étiquette', 'Laboratoire'];
// Portrait officiel de Samuel (compte.letabli.ai/personnages/samuel.webp, identique à samuel.webp du dépôt), empreinte SHA-256.
const SAMUEL_SHA256 = '7dc1722e5e8a73463f6619de29ca1ffeb2c1f5b370d9e7a192864d7ac8a88aca';

const RE_TITRE = /^\[Animation\] (.+) · (Règles|Académie|Étiquette|Laboratoire)$/;
const RE_MARQUEUR = /fanion-publication:([A-Za-z0-9_-]+)/g;
const RE_FICHIER = /^[a-z0-9][a-z0-9-]*\.html$/;

/** Le titre « [Animation] <titre> · <catégorie> » : renvoie { titre, categorie } ou null. */
function lireTitre(t) {
  const m = RE_TITRE.exec(String(t || '').trim());
  return m ? { titre: m[1].trim(), categorie: m[2] } : null;
}
function titreDemande(titre, categorie) { return `[Animation] ${titre} · ${categorie}`; }

/** Les marqueurs fanion-publication:<id> trouvés dans un texte. */
function marqueurs(corps) { return [...String(corps || '').matchAll(RE_MARQUEUR)].map(m => m[1]); }

/** Les liens vers un fichier de la branche, sous forme blob/raw. Renvoie [{ branche, chemin }]. */
function liens(corps) {
  const re = /https:\/\/(?:github\.com\/([\w.-]+\/[\w.-]+)\/blob|raw\.githubusercontent\.com\/([\w.-]+\/[\w.-]+))\/([\w.\/-]+?)\/(animations\/[^\s)"'>\]]+)/g;
  return [...String(corps || '').matchAll(re)].map(m => ({ depot: m[1] || m[2], branche: m[3], chemin: decodeURIComponent(m[4]) }));
}

/** Avant d'en créer une, la demande existante qui porte déjà ce marqueur (ouverte ou fermée), sinon null. */
function demandeExistante(demandes, id) {
  return demandes.find(d => marqueurs(d.body).includes(id)) || null;
}

/** Vérifie une demande GitHub : { ok, erreurs, avertissements, titre, categorie, id, chemin }. */
function verifierDemande(demande, toutes = []) {
  const erreurs = [], avert = [];
  const t = lireTitre(demande.title);
  if (!t) erreurs.push(`Titre hors format : « ${demande.title} » (attendu : [Animation] <titre> · <Règles|Académie|Étiquette|Laboratoire>).`);
  const ids = [...new Set(marqueurs(demande.body))];
  if (ids.length === 0) erreurs.push('Marqueur fanion-publication:<id> absent : impossible d’éviter les doublons.');
  if (ids.length > 1) erreurs.push(`Plusieurs marqueurs différents : ${ids.join(', ')}.`);
  const id = ids[0] || null;
  if (id) {
    const autres = toutes.filter(d => d.number !== demande.number && marqueurs(d.body).includes(id));
    if (autres.length) erreurs.push(`Doublon : le marqueur ${id} est déjà dans la demande nº ${autres.map(d => d.number).join(', ')}.`);
  }
  if (t && !String(demande.body || '').includes(t.categorie)) erreurs.push(`La catégorie « ${t.categorie} » n’est pas écrite dans le corps.`);
  const ls = liens(demande.body);
  let chemin = null;
  if (!ls.length) erreurs.push(`Aucun lien vers animations/<fichier> sur la branche ${BRANCHE}.`);
  for (const l of ls) {
    if (l.depot !== DEPOT) erreurs.push(`Le lien vise un autre dépôt : ${l.depot}.`);
    if (l.branche !== BRANCHE) erreurs.push(`Le lien vise la branche « ${l.branche} » au lieu de ${BRANCHE}.`);
    const nom = l.chemin.slice('animations/'.length);
    if (!RE_FICHIER.test(nom)) erreurs.push(`Nom de fichier refusé : « ${l.chemin} » (attendu : animations/<nom-en-minuscules>.html, sans sous-dossier).`);
    chemin = chemin || l.chemin;
  }
  if (!/@claude\b/.test(String(demande.body || ''))) avert.push('La mention @claude manque : la vérification ne partira pas toute seule.');
  return { ok: !erreurs.length, erreurs, avertissements: avert, titre: t && t.titre, categorie: t && t.categorie, id, chemin };
}

/** Vérifie le fichier HTML d'une capsule : autonome, lecteur complet, portrait officiel de Samuel. */
function verifierCapsule(html) {
  const erreurs = [], avert = [];
  const h = String(html || '');
  if (!/^\s*<!doctype html>/i.test(h)) erreurs.push('Ne commence pas par <!DOCTYPE html>.');
  // Autonome : aucune ressource chargée d'ailleurs (scripts, styles, images, vidéos, polices).
  const externes = [...h.matchAll(/<(?:script|img|video|audio|source|link|iframe)\b[^>]*\b(?:src|href)\s*=\s*["'](?!data:|#)([^"']+)["']/gi)].map(m => m[1])
    .concat([...h.matchAll(/url\(\s*["']?(?!data:|#)(https?:[^"')]+)/gi)].map(m => m[1]))
    .concat([...h.matchAll(/@import\s+["'](?!data:)([^"']+)/gi)].map(m => m[1]));
  if (externes.length) erreurs.push(`Pas autonome : ${externes.length} ressource(s) externe(s), dont ${externes.slice(0, 3).join(', ')}.`);
  for (const [mot, re] of [['Pause', /\bPause\b/], ['Rejouer', /\bRejouer\b/], ['Étape suivante', /[ÉE]tape suivante/]])
    if (!re.test(h)) erreurs.push(`Commande « ${mot} » absente du lecteur.`);
  // Portrait : une image webp intégrée doit être exactement le portrait officiel.
  const images = [...h.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)].map(m => crypto.createHash('sha256').update(Buffer.from(m[1], 'base64')).digest('hex'));
  if (!images.includes(SAMUEL_SHA256)) erreurs.push('Le portrait officiel de Samuel n’est pas intégré (image webp identique à samuel.webp).');
  if (/\bvous\b/i.test(h.replace(/<[^>]+>/g, ' '))) avert.push('Vouvoiement trouvé : le Fanion tutoie.');
  if (/\b(\d+)\s*(m|mètres?)\b/.test(h.replace(/<[^>]+>/g, ' '))) avert.push('Distance en mètres trouvée : le Fanion parle en verges.');
  return { ok: !erreurs.length, erreurs, avertissements: avert };
}

module.exports = { DEPOT, BRANCHE, CATEGORIES, SAMUEL_SHA256, lireTitre, titreDemande, marqueurs, liens, demandeExistante, verifierDemande, verifierCapsule };

// ---------- Ligne de commande (lecture seulement : n'écrit rien sur GitHub) ----------
if (require.main === module) {
  const { execFileSync } = require('child_process');
  const fs = require('fs');
  const gh = args => JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 << 20 }));
  const afficher = (nom, r) => {
    console.log(`${r.ok ? 'OK ' : 'ÉCHEC'} ${nom}`);
    r.erreurs.forEach(e => console.log('  - ' + e));
    (r.avertissements || []).forEach(e => console.log('  ! ' + e));
  };
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'capsule' && arg) {
    const r = verifierCapsule(fs.readFileSync(arg, 'utf8')); afficher(arg, r); process.exitCode = r.ok ? 0 : 1;
  } else if (cmd === 'demande' && arg) {
    const toutes = gh(['issue', 'list', '-R', DEPOT, '--state', 'all', '--limit', '500', '--json', 'number,title,body']);
    const d = toutes.find(x => String(x.number) === String(arg));
    if (!d) { console.log(`Demande nº ${arg} introuvable.`); process.exit(1); }
    const r = verifierDemande(d, toutes); afficher(`demande nº ${arg} : ${d.title}`, r);
    if (r.chemin && r.ok) {
      let html = null;
      try { html = execFileSync('gh', ['api', '-H', 'Accept: application/vnd.github.raw', `repos/${DEPOT}/contents/${r.chemin}?ref=${BRANCHE}`], { encoding: 'utf8', maxBuffer: 64 << 20 }); }
      catch { console.log(`  - Le fichier ${r.chemin} n’existe pas sur ${BRANCHE}.`); process.exitCode = 1; }
      if (html != null) { const c = verifierCapsule(html); afficher(r.chemin, c); if (!c.ok) process.exitCode = 1; }
    }
    if (!r.ok) process.exitCode = 1;
  } else {
    console.log('Utilisation : node outils/publication-animation.js demande <numéro> | capsule <fichier.html>');
    process.exitCode = 2;
  }
}
