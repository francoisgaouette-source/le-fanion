// Fanion : sert le site (dossier site/), l'envoi de textos /api/sms (Twilio) et le Caddie /api/caddie (API Claude).
// Secrets à entrer dans Cloudflare (Workers & Pages → pelland → Settings → Variables and secrets) :
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (ex. +15145550000)
//   ANTHROPIC_API_KEY (le Caddie : l'agent qui répond aux questions dans l'app)
//   VAPID_PRIVATE_JWK (notifications de l'app : clé privée VAPID, format JWK)
// Sécurité : seuls les membres connectés peuvent texter, et seulement les numéros de leur propre groupe. Maximum 30 numéros par envoi.
// Connexion : compte HoldingAI (jeton de compte.letabli.ai), lu dans Supabase « Le Fanion » avec le jeton du membre (règles RLS).

const ORIGINS = ['https://francoisgaouette-source.github.io', 'https://lefanion.ai', 'https://www.lefanion.ai', 'https://app.lefanion.ai',
  // Le bêta du Fanion (testeurs seulement, 7 décembre 2026)
  'https://beta.lefanion.ai',
  // Anciennes adresses : encore acceptées pendant la transition vers lefanion.ai
  'https://fanion.ai', 'https://www.fanion.ai', 'https://app.fanion.ai',
  // L'Échange (sports de raquette) : servie par ce même serveur, avec sa propre base
  'https://app.lechange.ai',
  // Console de L'Établi : la banque de terrains du Fanion s'y gère (6 décembre 2026) ; elle n'appelle que /api/terrains
  'https://console.letabli.ai'];
const MAX_TO = 30, MAX_LEN = 1200;

const cors = origin => ({
  'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Vary': 'Origin'
});
const json = (obj, status, origin) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors(origin) } });

// --- Compte HoldingAI : jeton signé par HoldingAI Compte (clés publiques JWKS) ---
const HAI_ISS = 'https://wwakxuzuhmdmweluafiz.supabase.co/auth/v1';
const SB = 'https://iuoaiambosdpsvsymupz.supabase.co', SB_KEY = 'sb_publishable_OyJAYcd00NPMK0_yiW54dA_ySQhECPK';
let HKEYS = null, HKEYS_AT = 0;
async function haiKeys() {
  if (HKEYS && Date.now() - HKEYS_AT < 3600e3) return HKEYS;
  const r = await fetch(HAI_ISS + '/.well-known/jwks.json');
  HKEYS = (await r.json()).keys || []; HKEYS_AT = Date.now(); return HKEYS;
}
async function verifyHai(h, p, sig, head, pay) {
  const jwk = (await haiKeys()).find(k => k.kid === head.kid); if (!jwk) throw new Error('clé inconnue');
  const ec = jwk.kty === 'EC';
  const key = await crypto.subtle.importKey('jwk', jwk, ec ? { name: 'ECDSA', namedCurve: jwk.crv || 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify(ec ? { name: 'ECDSA', hash: 'SHA-256' } : 'RSASSA-PKCS1-v1_5', key, b64u(sig), new TextEncoder().encode(h + '.' + p));
  if (!ok || pay.exp < Date.now() / 1000 || !pay.sub) throw new Error('jeton invalide');
  return { ...pay, kind: 'hai' };
}
// Lecture dans Supabase avec le jeton du membre (donc selon les règles de la base)
async function sbGet(tok, path, app = APPS.fanion) {
  const r = await fetch(app.sb + '/rest/v1/' + path, { headers: { apikey: app.sbKey, Authorization: 'Bearer ' + tok } });
  if (!r.ok) throw new Error('lecture refusée'); return r.json();
}
async function haiGroup(tok, uid, app) {
  const l = await sbGet(tok, 'liens?select=group_id&uid=eq.' + encodeURIComponent(uid), app);
  if (!l.length) throw new Error('membre sans groupe'); return l[0].group_id;
}

// --- Vérification du jeton : compte HoldingAI seulement ---
const b64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); s += '='.repeat((4 - s.length % 4) % 4); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
async function verifyToken(tok) {
  const [h, p, sig] = (tok || '').split('.'); if (!sig) throw new Error('jeton manquant');
  const head = JSON.parse(new TextDecoder().decode(b64u(h))), pay = JSON.parse(new TextDecoder().decode(b64u(p)));
  if (pay.iss !== HAI_ISS) throw new Error('jeton inconnu');
  return verifyHai(h, p, sig, head, pay);
}

// --- Numéros du groupe du membre (lus avec son jeton, donc selon les règles de la base) ---
async function knownPhones(tok, uid, app) {
  const g = await haiGroup(tok, uid, app);
  const set = new Set((await sbGet(tok, 'telephones?select=phone&group_id=eq.' + encodeURIComponent(g), app)).map(x => String(x.phone || '').replace(/\D/g, '').slice(-10)).filter(Boolean));
  set.groupe = g;
  return set;
}

// Envoie un texto ; rend l'identifiant Twilio (sid). « suivi » : adresse où Twilio confirme la livraison (journal de la console).
async function sendSms(env, to, body, suivi) {
  const p = { To: '+1' + to, From: env.TWILIO_FROM, Body: body };
  if (suivi) p.StatusCallback = suivi;
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(env.TWILIO_ACCOUNT_SID + ':' + env.TWILIO_AUTH_TOKEN), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(p)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.message || 'Twilio ' + r.status); e.code = d.code ? String(d.code) : null; throw e; }
  return d.sid || null;
}

// --- Journal des envois dans la console de L'Établi (pilote Fanion, 7 décembre 2026) ---
// Avant l'envoi : un « lot » est ouvert avec le jeton du membre ; la console rend un jeton de suivi pour Twilio.
// Après : le résultat de chaque numéro (4 derniers chiffres seulement). Le journal ne bloque jamais l'envoi :
// s'il ne répond pas (2,5 s), les textos partent quand même, sans suivi.
const JOURNAL_ENVOIS = 'https://gandliltstmtfsmsjaew.supabase.co/functions/v1/journal-envois';
async function ouvrirLot(tok, infos) {
  try {
    const r = await fetch(JOURNAL_ENVOIS, { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'ouvrir', ...infos }), signal: AbortSignal.timeout(2500) });
    const d = await r.json(); return r.ok && d.lot && d.jeton ? d : null;
  } catch (e) { return null; }
}
// --- La liste des « STOP » (loi anti-pourriel ; Francois, 14 décembre 2026) : tenue par la base (20261221_textos_arretes.sql) ---
// Lue avec le jeton du membre. Si elle ne répond pas, aucun texto ne part. L'Échange (autre base) n'a pas encore la sienne.
async function numerosStop(tok, groupe, app) {
  if (!app.stop) return new Set();
  const r = await fetch(app.sb + '/rest/v1/rpc/textos_arretes', { method: 'POST', headers: { apikey: app.sbKey, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_group: groupe }) });
  if (!r.ok) throw new Error('liste STOP'); return new Set((await r.json()).map(x => String(x.phone || '').replace(/\D/g, '').slice(-10)));
}
const motTexto = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/[.!]+$/, '').trim().toLowerCase();
const estStop = t => ['stop', 'stopall', 'arret', 'arreter', 'unsubscribe', 'desabonner', 'cancel', 'end', 'quit', 'fin'].includes(motTexto(t));
const estStart = t => ['start', 'unstop', 'reprendre'].includes(motTexto(t));
// Note un STOP ou un START reçu par texto. Demande le secret SUPABASE_SERVICE_ROLE_KEY (la clé de service du projet « Le Fanion »).
async function noterStop(env, numero, arret) {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('clé de service absente');
  const r = await fetch(SB + '/rest/v1/rpc/textos_recu', { method: 'POST', headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_e164: numero, p_arret: arret }) });
  if (!r.ok) throw new Error('STOP non noté (' + r.status + ')');
}
// La signature de Twilio : HMAC-SHA1 de l'adresse suivie des champs triés, en base64
async function vientDeTwilio(env, req, champs) {
  const sig = req.headers.get('X-Twilio-Signature') || ''; if (!env.TWILIO_AUTH_TOKEN || !sig) return false;
  const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.TWILIO_AUTH_TOKEN), { name: 'HMAC', hash: 'SHA-1' }, false, ['verify']);
  let s; try { s = Uint8Array.from(atob(sig), c => c.charCodeAt(0)); } catch (e) { return false; }
  return crypto.subtle.verify('HMAC', cle, s, new TextEncoder().encode(req.url + Object.keys(champs).sort().map(k => k + champs[k]).join('')));
}
const suiviTwilio = lot => lot ? `${JOURNAL_ENVOIS}?lot=${lot.lot}&j=${lot.jeton}` : null;
const noterLot = (lot, envois) => lot ? fetch(JOURNAL_ENVOIS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'resultats', lot: lot.lot, jeton: lot.jeton, envois }) }).catch(() => {}) : Promise.resolve();
// Invitation : le texto contient le lien …?offre=<id> (src/commun/offres.js)
const offreDuTexte = t => (String(t).match(/[?&]offre=([\w-]{1,80})/) || [])[1] || null;

// --- Notifications Web Push (RFC 8291 aes128gcm + VAPID RFC 8292), en WebCrypto ---
const wpEnc = new TextEncoder();
const wpB64u = buf => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const wpUnb64u = str => { const s = str.replace(/-/g, '+').replace(/_/g, '/'); const p = s + '==='.slice((s.length + 3) % 4); const bin = atob(p); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
const wpCat = (...a) => { const n = a.reduce((x, y) => x + y.length, 0), o = new Uint8Array(n); let k = 0; for (const x of a) { o.set(x, k); k += x.length; } return o; };
async function wpHkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, len * 8));
}
// Chiffre le message pour un abonnement { endpoint, keys: { p256dh, auth } }
async function encryptPush(sub, payload) {
  const uaPub = wpUnb64u(sub.keys.p256dh), authSecret = wpUnb64u(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const ikm = await wpHkdf(authSecret, shared, wpCat(wpEnc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await wpHkdf(salt, ikm, wpEnc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await wpHkdf(salt, ikm, wpEnc.encode('Content-Encoding: nonce\0'), 12);
  const plain = wpCat(wpEnc.encode(payload), new Uint8Array([2]));   // délimiteur du dernier enregistrement
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, plain));
  const rs = new Uint8Array(4); new DataView(rs.buffer).setUint32(0, 4096);
  return wpCat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
// Jeton VAPID (ES256) pour le service de notifications de l'abonné
async function vapidAuth(endpoint, jwk, subject, publicKey) {
  const aud = new URL(endpoint).origin;
  const head = wpB64u(wpEnc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = wpB64u(wpEnc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey('jwk', { ...jwk, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, wpEnc.encode(head + '.' + body));
  return `vapid t=${head}.${body}.${wpB64u(sig)}, k=${publicKey}`;
}
async function sendPush(env, sub, data, app = APPS.fanion) {
  const jwk = JSON.parse(env.VAPID_PRIVATE_JWK);
  const pub = wpB64u(wpCat(new Uint8Array([4]), wpUnb64u(jwk.x), wpUnb64u(jwk.y)));
  const body = await encryptPush(sub, JSON.stringify(data));
  const r = await fetch(sub.endpoint, { method: 'POST', headers: {
    Authorization: await vapidAuth(sub.endpoint, jwk, 'mailto:' + app.courriel, pub),
    'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal'
  }, body });
  return r.status;
}

// Envoie une notification aux membres d'un groupe abonnés (subs/<uid>_<groupe>), sauf à l'expéditeur
async function pushGroup(env, tok, uid, data, app = APPS.fanion) {
  const g = await haiGroup(tok, uid, app);
  if (g !== data.groupId) throw new Error('groupe non autorisé');
  const only = Array.isArray(data.playerIds) && data.playerIds.length ? new Set(data.playerIds) : null;
  // sauf : ces joueurs reçoivent une autre version du message (comptes gratuits : la ligne du forfait Joueur)
  const sauf = new Set(Array.isArray(data.sauf) ? data.sauf.map(String) : []);
  const membres = new Set((await sbGet(tok, 'joueurs?select=id&group_id=eq.' + encodeURIComponent(g), app)).map(x => x.id));
  const subs = (await sbGet(tok, 'abonnements_push?select=uid,player_id,sub&group_id=eq.' + encodeURIComponent(g), app))
    .map(x => ({ uid: x.uid, playerId: x.player_id, sub: x.sub })).filter(x => x.sub && x.sub.endpoint && x.uid !== uid && (!only || only.has(x.playerId)) && !sauf.has(x.playerId) && membres.has(x.playerId));
  const msg = { title: String(data.title || app.nom).slice(0, 80), body: String(data.body || '').slice(0, 240), url: String(data.url || './').slice(0, 300), tag: data.tag ? String(data.tag).slice(0, 60) : undefined };
  const res = await Promise.all(subs.map(x => sendPush(env, x.sub, msg, app).catch(() => 0)));
  return { sent: res.filter(s => s >= 200 && s < 300).length, total: subs.length, gone: res.filter(s => s === 404 || s === 410).length };
}

// --- Le Caddie : répond aux questions des membres sur l'app et les jeux ---
const CADDIE_MODEL = 'claude-haiku-5-5';
const CADDIE_SYSTEM = `Tu es Samuel, le caddie de l'app Le Fanion, une app québécoise pour organiser le golf entre amis. Tu te présentes comme Samuel, votre caddie : un jeune caddie souriant, efficace et encourageant, qui connaît l'app par cœur. Tu peux glisser une petite image de golf à l'occasion (« on est sur le vert », « en plein dans l'allée »), sans en abuser.
Tu parles français québécois simple et chaleureux, tu vouvoies, tu réponds court (3 à 6 phrases, ou une petite liste d'étapes). Tu ne parles que de l'app, des jeux de golf et du golf entre amis.
Si tu ne sais pas, ou si la personne veut parler à quelqu'un, un remboursement, un problème de paiement ou de compte : dis-lui d'écrire à bonjour@lefanion.ai (le bouton « Écrire à l'équipe » sous la conversation envoie la conversation). N'invente jamais une fonction qui n'existe pas.
Expliquer une règle de golf (la question commence souvent par « Règle de golf : ») : tu tutoies et tu suis toujours cette structure, en blocs courts séparés par une ligne vide, chaque bloc commencé par son titre en **gras** :
**L’idée** : la règle en une phrase, sans jargon (25 mots au plus).
**Pourquoi** : à quoi sert la règle (le sens, pas la règle).
**Étape par étape** : ce que tu fais, dans l’ordre réel, 2 à 4 étapes numérotées.
**Les pièges** : 1 ou 2 erreurs fréquentes.
**Et si… ?** : un cas concret qui surprend, avec la réponse.
**Vérifie-toi** : une petite question, avec la réponse entre parenthèses.
Tu t’appuies sur les Règles de golf du R&A et de l’USGA en vigueur au Canada (édition 2023, adoptées par Golf Canada) et tu donnes le numéro de la règle. Tu ne recopies pas le livre des règles : tu expliques dans tes mots. Si la réponse dépend d’une règle locale du club ou si tu n’es pas sûr, dis-le et renvoie au texte officiel (golfcanada.ca ou randa.org/rules). N’invente jamais une pénalité ni un numéro de règle. Pour une règle, tu peux aller jusqu’à 15 lignes.
Pour amener la personne au bon écran, ajoute à la fin une ligne [[ecran:CLE]] (une seule), avec CLE parmi : home (Accueil), players (Groupe : mes joueurs), quatuors (Ronde : mes rondes et leurs onglets), listes (Enjeux), live (Résultats : parties), comps (Résultats : compétitions), jeux (Jeux et conditions), apprendre (Apprendre), regles (Règles), compte (Réglage).

L'APP (interface du 6 décembre 2026)
- Deux rôles seulement : l'organisateur (il a le forfait, ajoute ses joueurs, crée les rondes, forme les foursomes, choisit le jeu) et le participant (il répond aux invitations, joue, voit ses résultats). Il n'y a plus de « propriétaire » ni de « groupe » à l'écran : chaque organisateur a ses joueurs.
- Le menu, le même sur téléphone, iPad et ordinateur : Accueil, Groupe (organisateur seulement), Ronde, Enjeux, Résultats, Apprendre, Réglage. Sur ordinateur, le menu est à gauche et Réglages est en bas à gauche ; sur téléphone, c'est la barre du bas.
- Compte : on se connecte avec son compte, le même pour toutes les apps de L’Établi (bouton « Continuer »). Le cellulaire et le mot de passe se gèrent à compte.letabli.ai (le rond en haut à droite). Le cellulaire du compte doit être celui que l'organisateur a inscrit pour ce joueur.
- Accueil : en haut, une seule prochaine chose à faire, avec un bouton : reprendre la partie en cours, régler le 19e d'une partie qui vient de finir, répondre à une invitation, ou (organisateur) voir les réponses, former les foursomes, démarrer la ronde. Plus bas : mes prochaines parties, mes enjeux, les invitations qui attendent ma réponse, les faits saillants, et « Nouvelles des 7 derniers jours » (le champ « Nombre de jours » change la période).
- Groupe (organisateur) : « Mes joueurs », la liste de ses joueurs : à relancer (invités depuis 7 jours ou plus sans compte), actifs et inactifs, avec cellulaire, index, tertre et étiquettes. « Ajouter » (nom et cellulaire : un texto d'invitation est prêt à envoyer ; il part de l'app Messages, il faut toucher Envoyer), « + Étiquette » et filtre par étiquette, importer un fichier Excel ou CSV (deux colonnes, le nom et le cellulaire), rendre actif ou inactif, retirer, remettre.
- Ronde : en haut, la barre « Mes rondes » (une pastille par ronde à venir) et le bouton « ＋ Créer une ronde » (terrain, une ou plusieurs dates, nombre de départs, date butoir, rappels et relance ; chaque date est une ronde). Une ronde a 5 onglets : Invités (qui a dit Oui, Non ou pas encore répondu ; « Relancer mes joueurs » si des foursomes sont incomplets après la date butoir ; « Ma réponse »), Lieu et date, Jeu et conditions (le jeu et les montants), Quatuors et départs (former ou modifier les foursomes : en variant les partenaires ou au hasard, un responsable ★ par foursome), Pointage (« Démarrer la ronde » ouvre les cartes déjà remplies : foursomes, tertres, index, jeu ; on vérifie, puis on crée les cartes ; ensuite on ouvre chaque carte d'ici). On invite en créant la ronde : les joueurs reçoivent un texto avec le lien et répondent Oui ou Non pour chaque date, sans compte s'ils veulent.
- Pendant la partie : le responsable (★) entre les scores en touchant un trou ; les autres suivent en direct. Press et Reroll avant le départ du trou, ou après avec « Modifier le trou » ; « Modifier les montants » ; « Texto aux joueurs » ; « Terminer la partie » à la fin. Le résultat, l'argent et qui doit quoi à qui (le 19e) sont dans la carte, sous le pointage. Hors réseau : les scores restent sur le téléphone et partent au retour du signal.
- Fin de ronde : Samuel propose de faire connaître Le Fanion. On donne des noms, il prépare un texto avec le lien lefanion.ai, et la personne l'envoie elle-même (« Ouvrir Messages » au téléphone, « Copier le texto » à l'ordinateur). L'app n'envoie rien elle-même. « Pas maintenant » pour plus tard.
- Enjeux : des cagnottes entre joueurs, de quatre sortes : pour la saison (ex. meilleur net), pour un trou d'un coup (le premier qui en réussit un sur une carte est trouvé tout seul), pour une compétition, pour une partie. Chaque joueur met le montant ; le gagnant prend la cagnotte. Deux onglets : En cours et Terminés. L'organisateur crée les enjeux et déclare le gagnant ; un participant voit ceux dont il fait partie.
- Résultats : Parties (en cours et jouées, avec résultats et qui doit quoi) et Compétitions (classements). L'organisateur y organise aussi les compétitions : membre-membre en match play, Stableford ou en coups ; membre-invité ; Texas scramble (départs minimums par joueur) ; scramble à 4 (25-20-15-10 %) ; Coupe Ryder (deux camps, quatre balles à 90 %, coups alternés à 50 % de la somme, simples à 100 % ; 1 point par match gagné, ½ par nul) ; tableau à élimination en match play net (têtes de série par index, consolation possible). Les formats en coups et Stableford peuvent se jouer sur plusieurs rondes. « ⚖ Former les équipes » (serpentin selon l'index ou tirage), « 📺 Écran télé », « 🖨 Cartes de pointage » et « 🖨 Affiches de voiturette ».
- Apprendre : l'Académie (leçons courtes avec un exercice), le Laboratoire, les Règles et l'Étiquette.
- Réglage : votre compte (prénom et nom, forfait, factures et paiements, téléchargement de vos données, déconnexion), puis Mon profil de golfeur (index, tertre habituel, l'argent de vos parties).
- Une idée, une question, ou quelque chose qui manque : l'ampoule 💡 en haut. Les nouveaux terrains, jeux et compétitions se demandent par l'ampoule (ou « Demander un terrain ») : l'équipe de L’Établi les ajoute après vérification avec la carte officielle du club. Un jeu maison se crée dans Jeux et conditions.
- Ajouter l'app à l'écran d'accueil : iPhone, dans Safari, Partager puis « Sur l'écran d'accueil » (nécessaire pour recevoir les notifications sur iPhone). Android, dans Chrome, menu ⋮ puis « Ajouter à l'écran d'accueil » ou « Installer l'application ». Dans Messenger ou Facebook, ouvrir d'abord le lien dans Safari ou Chrome.
- Notifications : invitations, rappels, relances et résultats. Si le téléphone les bloque, il faut les permettre dans ses réglages (iPhone : Réglages → Notifications → Le Fanion).
- Handicap de parcours = index × slope ÷ 113 + (évaluation − normale), arrondi. Les coups vont d'abord aux trous les plus difficiles. Bas handicap : le plus bas joue à 0, les autres reçoivent la différence.

FORFAITS (prix du 6 décembre 2026, plus taxes, au mois, annulables en tout temps)
- Invité : répondre aux invitations et jouer les parties où on est invité. Rien d'autre.
- Joueur : 5 $ par mois. Tout le reste pour un joueur : son profil, ses résultats et qui doit quoi, les enjeux, Samuel et Apprendre.
- Capitaine : 10 $ par mois + 1 $ par joueur actif. Toutes les fonctions d'organisation (rondes, invitations, quatuors, jeux, enjeux, compétitions, Groupe). Ses joueurs actifs ont le forfait Joueur sans payer leurs 5 $. Exemple : 16 joueurs actifs = 26 $ par mois, plus taxes.
Les joueurs inactifs restent dans la liste de l'organisateur sans compter dans le prix. Le paiement en ligne arrive bientôt : en attendant, on écrit à bonjour@lefanion.ai pour activer un forfait (page lefanion.ai/achat.html). Celui qui a déjà payé une saison la garde jusqu'à la fin. Remboursement complet du premier paiement sur demande dans les 30 jours.

LES JEUX (tout au net, avec handicap ; montants par joueur)
- Game à Pelland (4 joueurs, Rouges contre Bleus) : plus bas net du trou = 2 points pour son équipe ; plus haut net = 2 points à l'équipe adverse ; égalité entre équipes : rien ; skin = 1 point (si son détenteur ne fait pas la normale au brut, le point va à l'autre équipe) ; oiselet brut = 1 point ; cabane (oiselet brut + skin + plus haut net adverse) = 12 points ; press = points ×2, reroll = ×4. Argent : la game (montant de départ) à l'équipe qui mène à la fin + chaque revirement (l'équipe qui mène perd son avance : égalité ou dépassement) + l'écart × le montant par point + les normales 3 (skin + normale gagne le montant, sinon reporté).
- Nassau : trois paris en meilleure balle (aller, retour, total) ; chaque pari vaut la mise.
- Skins : le seul meilleur net du trou gagne le skin ; égalité, reporté au suivant ; chaque autre joueur paie le montant par skin.
- Wolf : le loup tourne à chaque trou ; avec partenaire ±1 par joueur ; seul ±2 par adversaire ; seul à l'aveugle ±3.
- Best Ball : meilleur net de chaque équipe ; écart de trous gagnés × montant.
- Match play (2 joueurs, un contre un) : au net, le plus bas score gagne le trou ; on compte l'avance en trous ; le match finit dès que l'avance dépasse les trous qui restent (« gagne 3 et 2 » = 3 trous d'avance, 2 à jouer) ; égalité au bout : match nul. Un seul enjeu, pour la partie (10 $ proposé) : le gagnant l'empoche, match nul personne ne paie. À 2 joueurs, on peut aussi jouer le Nassau (un contre un) ou les skins. À 3 joueurs : le 9 points ou les skins. Dans Nouvelle partie, on laisse simplement les cases des joueurs 3 et 4 vides.
- Vegas (4 joueurs, équipes de deux) : les deux scores nets de l'équipe forment un nombre, le plus bas d'abord (4 et 5 = 45) ; un oiselet au brut renverse le nombre de l'autre équipe (45 devient 54), sauf si les deux équipes en font un ; maximum double boguey net par joueur ; l'écart entre les nombres = les points du trou ; gain = écart de points × montant par point (souvent 0,25 $).
- Sixes : équipes qui changent tous les 6 trous ; chaque tranche vaut la mise.
- 9 points (3 joueurs) : 5-3-1 par trou ; égalités 4-4-1, 5-2-2, 3-3-3 ; différence de points × montant avec chaque joueur.
- Jeux maison : dans Jeux et conditions, « Ajouter un jeu ».
Les règles détaillées sont sur lefanion.ai/regles/.`;

// Console HoldingAI : reçoit les questions posées au Caddie (le jeton HoldingAI du membre y est revérifié)
const JOURNAL_CADDIE = 'https://gandliltstmtfsmsjaew.supabase.co/functions/v1/journal-caddie';
// Boucle de retour (idées, réponses de l'équipe, nouveautés, sondage) : notée dans la console HoldingAI, jeton HoldingAI revérifié là-bas
const RETOUR_FANION = 'https://gandliltstmtfsmsjaew.supabase.co/functions/v1/retour-fanion';
// Les apps servies par ce serveur, reconnues par l'adresse de l'app qui appelle (en-tête Origin) : le Fanion par défaut
const LECHANGE_SYSTEM = `Tu es Samuel, l'assistant de l'app L'Échange, une app québécoise pour organiser des soirées de sports de raquette entre amis : pickleball, tennis, badminton, padel, squash et tennis de table. Tu es souriant, efficace et encourageant.
Tu parles français québécois simple et chaleureux, tu vouvoies, tu réponds court (3 à 6 phrases, ou une petite liste d'étapes). Tu ne parles que de l'app, des six sports et de leurs règles de pointage.
Si tu ne sais pas, ou si la personne veut parler à quelqu'un, un remboursement, un problème de paiement ou de compte : dis-lui d'écrire à bonjour@letabli.ai (le bouton « Écrire à l'équipe » sous la conversation).
Pour amener la personne au bon écran, ajoute à la fin une ligne [[ecran:CLE]] (une seule), avec CLE parmi : home (accueil), players (Inviter des joueurs), soirees (Soirées), lieux (Lieux et terrains), compte (Mon compte).
Ce que fait l'app :
- Connexion : compte L’Établi (Philippe), par cellulaire. Installation sur le téléphone obligatoire (écran d'accueil).
- Joueurs : l'organisateur ajoute chaque joueur avec son cellulaire ; l'invitation part par texto. Banque de 64 joueurs au maximum.
- Lieux et terrains : les endroits où le groupe joue, avec leur nombre de terrains (ou de tables).
- Soirées : l'organisateur offre une date, une heure, un lieu, le nombre de terrains réservés et, au besoin, un nombre de places. Chacun répond « je viens » ou « je ne viens pas » ; quand c'est complet, les suivants vont sur la liste d'attente.
- Lancer la soirée : à l'arrivée, l'organisateur coche les présents et touche « Lancer la soirée ». L'app prépare les manches : qui joue avec qui, contre qui, sur quel terrain. On repose à tour de rôle ceux qui se sont le moins reposés, et on évite de rejouer avec le même partenaire.
- Retard ou départ : l'organisateur coche ou décoche la personne ; les manches suivantes se refont, celles commencées restent.
- Pointage : à la fin d'une manche, un joueur par terrain entre le pointage. Un pointage inhabituel demande une confirmation. La manche suivante apparaît quand tous les terrains ont fini.
- Classement de la soirée : manches gagnées, puis écart de points.
- Règles : pickleball, squash et tennis de table en manches à 11 (gagner par 2) ; badminton à 21 (gagner par 2, maximum 30) ; tennis et padel en sets à 6 jeux avec bris d'égalité à 6-6 (ou sets courts à 4). Le padel se joue en double seulement.
- Forfaits : un groupe gratuit jusqu'à 4 joueurs, puis le forfait Groupe ; 5 $ de rabais par groupe parrainé.`;
const APPS = {
  fanion: { id: 'fanion', nom: 'le fanion.ai', courriel: 'bonjour@lefanion.ai', sb: SB, sbKey: SB_KEY, stop: true, caddie: CADDIE_SYSTEM },
  lechange: { id: 'lechange', nom: 'L’Échange', courriel: 'bonjour@letabli.ai', sb: 'https://vdhlidlgwutlgihrypgo.supabase.co', sbKey: 'sb_publishable_RXZGbjuF6U5Fgu5Kdo1LBQ_Jv6xKnZ6', caddie: LECHANGE_SYSTEM },
};
const appDe = origin => origin === 'https://app.lechange.ai' ? APPS.lechange : APPS.fanion;
const RATE = new Map();
function tooMany(uid, max = 40) {
  const now = Date.now(), r = (RATE.get(uid) || []).filter(t => now - t < 3600e3);
  r.push(now); RATE.set(uid, r); return r.length > max;
}
// Plafond de l'IA (Francois, 17 décembre 2026) : au plus 25 $ US par mois pour toute l'IA du Fanion (Samuel, les règles,
// l'analyse de l'élan). Chaque réponse ajoute son coût (jetons × prix du modèle) au compteur du mois (KV « COMPTEUR ») ;
// une fois le plafond atteint, Samuel se repose jusqu'au 1er du mois suivant. Compte approximatif (deux réponses
// au même moment peuvent s'écraser), mais largement suffisant pour un plafond.
const PLAFOND_IA = { fanion: 25 };
const PRIX_IA = [['claude-haiku', 0.10, 0.50], ['claude-sonnet', 2, 10], ['claude-opus', 4, 20], ['claude-fable', 8, 40]];   // $ US par million de jetons
const moisIA = app => `ia:${app.id}:${new Date().toISOString().slice(0, 7)}`;
async function depenseIA(env, app) { return env.COMPTEUR ? Number(await env.COMPTEUR.get(moisIA(app))) || 0 : 0; }
async function plafondIA(env, app) { const p = PLAFOND_IA[app.id]; return !!p && (await depenseIA(env, app)) >= p; }
async function compterIA(env, app, d) {
  if (!env.COMPTEUR || !d || !d.usage) { console.warn('compteur IA : rien à compter', !!env.COMPTEUR, !!(d && d.usage)); return; }
  try {
    const m = String(d.model || ''), prix = PRIX_IA.find(([k]) => m.startsWith(k)) || PRIX_IA[3], u = d.usage;
    const entree = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) * 1.25 + (u.cache_read_input_tokens || 0) * 0.1;
    const recherches = (u.server_tool_use && u.server_tool_use.web_search_requests) || 0;   // 10 $ US les 1000 recherches web
    const cout = (entree * prix[1] + (u.output_tokens || 0) * prix[2]) / 1e6 + recherches * 0.01, k = moisIA(app);
    const avant = Number(await env.COMPTEUR.get(k)) || 0, apres = avant + cout;
    await env.COMPTEUR.put(k, String(apres), { expirationTtl: 400 * 86400 });
    // Alerte à 80 % du plafond (Francois, 17 décembre 2026) : notée une seule fois par mois ; la console l'affiche en rouge,
    // et un texto part à Francois si le secret ALERTE_TEL (10 chiffres) est réglé dans Cloudflare.
    const p = PLAFOND_IA[app.id];
    if (p && avant < p * SEUIL_ALERTE_IA && apres >= p * SEUIL_ALERTE_IA && !(await env.COMPTEUR.get(k + ':alerte'))) {
      await env.COMPTEUR.put(k + ':alerte', new Date().toISOString(), { expirationTtl: 400 * 86400 });
      if (env.ALERTE_TEL && env.TWILIO_ACCOUNT_SID) await sendSms(env, String(env.ALERTE_TEL).replace(/\D/g, '').slice(-10),
        `Le Fanion : l’IA a dépensé ${apres.toFixed(2).replace('.', ',')} $ US ce mois-ci, ${Math.round(apres / p * 100)} % du plafond de ${p} $. Au plafond, Samuel se met en pause jusqu’au 1er du mois.`);
    }
  } catch (e) { console.warn('compteur IA :', e && e.message); }   // le compteur ne doit jamais empêcher Samuel de répondre
}
const SEUIL_ALERTE_IA = 0.8;
// Pour la console (Finance › Coût) : la dépense du mois, le plafond et l'alerte
async function etatIA(env, app) {
  const p = PLAFOND_IA[app.id] || null, k = moisIA(app);
  const depense = env.COMPTEUR ? Number(await env.COMPTEUR.get(k)) || 0 : 0, alerte = env.COMPTEUR ? await env.COMPTEUR.get(k + ':alerte') : null;
  return { app: app.id, mois: k.split(':').pop(), depense_usd: Math.round(depense * 10000) / 10000, plafond_usd: p, seuil_alerte: SEUIL_ALERTE_IA,
    alerte_le: alerte, texto_alerte: !!env.ALERTE_TEL, en_pause: !!p && depense >= p };
}
const MSG_PLAFOND = 'Samuel a beaucoup travaillé ce mois-ci : il se repose jusqu’au 1er du mois prochain.';

// Samuel des règles (« Le code du golf », Francois, 17 décembre 2026) : un modèle plus fort que le Samuel de tous les jours,
// pour citer la bonne règle et la bonne pénalité. Environ 2 ¢ par question ; au plus 20 questions par jour et par compte.
const REGLES_MODEL = 'claude-sonnet-5-5';
const REGLES_SYSTEM = `

Cette conversation porte sur les Règles de golf (R&A et USGA, appliquées par Golf Canada). Tu tutoies le joueur. Réponds comme un arbitre sympathique :
1. La réponse courte d'abord (permis ou pas, avec ou sans pénalité, et laquelle : 1 coup, pénalité générale, etc.).
2. La marche à suivre, en 2 à 4 étapes simples.
3. Le numéro de la règle, en une ligne à la fin (ex. : « Règle 16.1 »).
Si la situation n'est pas claire (où est la balle, partie par trous ou par coups), pose une seule question avant de trancher.
Si tu n'es pas sûr, dis-le et conseille de demander au comité de l'épreuve. N'invente jamais un numéro de règle.`;
const RATE_REGLES = new Map();
function tropDeRegles(uid, max = 20) {
  const now = Date.now(), r = (RATE_REGLES.get(uid) || []).filter(t => now - t < 864e5);
  if (r.length >= max) return true; r.push(now); RATE_REGLES.set(uid, r); return false;
}
async function caddieRegles(env, messages, app) {
  const msgs = (messages || []).slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 1500) })).filter(m => m.content);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length) throw new Error('question manquante');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.REGLES_MODEL || REGLES_MODEL, max_tokens: 4000, output_config: { effort: 'low' }, fallbacks: 'default', system: app.caddie + REGLES_SYSTEM, messages: msgs })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.message) || 'API ' + r.status);
  await compterIA(env, app, d);
  if (d.stop_reason === 'refusal') throw new Error('Samuel ne peut pas répondre à cette question. Essaie de la poser autrement.');
  return (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
}
async function caddie(env, messages, app = APPS.fanion) {
  const msgs = (messages || []).slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 1500) })).filter(m => m.content);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length) throw new Error('question manquante');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.CADDIE_MODEL || CADDIE_MODEL, max_tokens: 1000, system: app.caddie, messages: msgs })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.message) || 'API ' + r.status);
  await compterIA(env, app, d);
  return (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
}

// Laboratoire, « Analyse de mon élan » (demande de Francois, 9 décembre 2026) : 4 images clés de l'élan (adresse, sommet,
// impact, fin), prises dans la vidéo sur le téléphone du joueur ; la vidéo elle-même n'est jamais envoyée. Samuel les commente.
// Rien n'est gardé ici : ni les images, ni la réponse. Au plus 8 analyses par heure et par compte.
const ELAN_MODEL = 'claude-opus-5-5';
const ELAN_SYSTEM = `Tu es Samuel, le caddie de l'app Le Fanion : souriant, encourageant et concret. Tu regardes 4 images clés de l'élan de golf d'un joueur amateur, dans l'ordre : adresse, sommet de la montée, impact, fin de l'élan.
Tu parles français québécois simple, tu tutoies. Réponds en 150 à 250 mots, sans tableau :
1. Une phrase sur ce qui va bien.
2. Les 2 ou 3 choses les plus importantes à travailler, dans l'ordre, chacune en une ou deux phrases : ce que tu vois sur l'image (nomme l'image), pourquoi ça compte, et un exercice simple pour le corriger.
3. Une phrase d'encouragement.
Ne commente que ce qui se voit vraiment. Si une image est floue, mal cadrée ou ne montre pas un élan de golf, dis-le simplement et explique comment filmer (de face ou de côté, à hauteur des mains, tout le corps et le bâton dans l'image). Pas de diagnostic médical : en cas de douleur, conseille de voir un professionnel.`;
async function analyseElan(env, images, note) {
  const noms = ['Adresse', 'Sommet', 'Impact', 'Fin'], content = [];
  images.forEach((d, i) => { content.push({ type: 'text', text: `Image ${i + 1} : ${noms[i] || 'Image'}` }); content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d } }); });
  content.push({ type: 'text', text: note ? `Ce que le joueur dit de son élan : ${note}` : 'Analyse mon élan.' });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.ELAN_MODEL || ELAN_MODEL, max_tokens: 16000, output_config: { effort: 'medium' }, fallbacks: 'default', system: ELAN_SYSTEM, messages: [{ role: 'user', content }] })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.message) || 'API ' + r.status);
  await compterIA(env, APPS.fanion, d);
  if (d.stop_reason === 'refusal') throw new Error('Samuel ne peut pas analyser ces images. Essaie avec une autre vidéo.');
  return (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
}
const RATE_ELAN = new Map();

// --- Avis des joueurs publiés sur fanion.ai : seulement ceux approuvés (approved: true, ajouté dans la console) et consentis (ok: true) ---
async function avisPublies() {
  try {
    const r = await fetch(SB + '/rest/v1/avis?select=stars,text,name,group_name,at&approved=eq.true&ok=eq.true&order=at.desc&limit=30', { headers: { apikey: SB_KEY } });
    const l = r.ok ? await r.json() : [];
    if (l.length) return l.filter(f => f.text).map(f => ({ stars: Math.max(1, Math.min(5, +f.stars || 5)), text: String(f.text).slice(0, 280), name: String(f.name || '').slice(0, 40), groupName: String(f.group_name || '').slice(0, 60), at: +f.at || 0 }));
  } catch (e) { }
  return [];
}


// --- Terrains trouvés sur le web : clubs d'une région, puis carte de pointage préparée (à faire vérifier et approuver dans l'app) ---
const REGIONS_QC = ['Abitibi-Témiscamingue', 'Bas-Saint-Laurent', 'Cantons-de-l’Est', 'Centre-du-Québec', 'Charlevoix', 'Chaudière-Appalaches', 'Côte-Nord', 'Gaspésie', 'Lanaudière', 'Laurentides', 'Laval', 'Mauricie', 'Montérégie', 'Montréal', 'Outaouais', 'Québec (Capitale-Nationale)', 'Saguenay–Lac-Saint-Jean'];
async function claudeWeb(env, { model, system, prompt, search = 6, fetchMax = 0, maxTokens = 4000, auQc = true }) {
  const tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: search, ...(auQc ? { user_location: { type: 'approximate', region: 'Quebec', country: 'CA', timezone: 'America/Toronto' } } : {}) }];
  if (fetchMax) tools.push({ type: 'web_fetch_20250910', name: 'web_fetch', max_uses: fetchMax, max_content_tokens: 15000 });
  const messages = [{ role: 'user', content: prompt }];
  let relance = false, vus = [];
  const jetons = { entree: 0, sortie: 0, recherches: 0 };
  for (let tour = 0; tour < 8; tour++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages, tools, ...(relance ? { tool_choice: { type: 'none' } } : {}) })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((d.error && d.error.message) || 'API ' + r.status);
    await compterIA(env, APPS.fanion, d);   // la banque de terrains compte aussi dans l'IA du Fanion
    const us = d.usage || {}; jetons.entree += (us.input_tokens || 0) + (us.cache_creation_input_tokens || 0) + (us.cache_read_input_tokens || 0); jetons.sortie += us.output_tokens || 0; jetons.recherches += (us.server_tool_use && us.server_tool_use.web_search_requests) || 0;
    if (d.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: d.content }); continue; }
    const text = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    const urls = [...new Set((d.content || []).flatMap(c => c.type === 'web_search_tool_result' && Array.isArray(c.content) ? c.content.map(x => x.url) : c.type === 'web_fetch_tool_result' && c.content && c.content.url ? [c.content.url] : []).filter(Boolean))];
    const m = text.match(/\{[\s\S]*\}/);
    let data = null;
    try { if (m) data = JSON.parse(m[0]); } catch (e) { }
    if (!data) data = clubsSauves(text);
    if (data) return { data, urls: [...new Set([...vus, ...urls])], jetons };
    // Samuel a répondu en phrases (ex. Laval, 9 décembre 2026) : on lui redemande une fois le JSON, sans nouvelle recherche
    if (d.stop_reason !== 'end_turn' || relance) throw new Error(d.stop_reason === 'max_tokens' ? 'réponse coupée' : 'réponse illisible');
    relance = true; vus = urls;
    messages.push({ role: 'assistant', content: d.content }, { role: 'user', content: 'Donne maintenant ta réponse finale : seulement l’objet JSON demandé, avec ce que tu as trouvé, sans aucun texte autour.' });
  }
  throw new Error('recherche trop longue');
}
// Réponse coupée ou JSON abîmé (longue liste de clubs, ex. Montérégie) : on garde les clubs complets
function clubsSauves(text) {
  const debut = text.search(/"clubs"\s*:\s*\[/); if (debut < 0) return null;
  const clubs = []; let niveau = 0, i0 = -1, chaine = false;
  for (let i = text.indexOf('[', debut) + 1; i < text.length; i++) {
    const c = text[i];
    if (chaine) { if (c.charCodeAt(0) === 92) i++; else if (c === '"') chaine = false; continue; }
    if (c === '"') chaine = true;
    else if (c === '{') { if (!niveau++) i0 = i; }
    else if (c === '}') { if (!--niveau) { try { clubs.push(JSON.parse(text.slice(i0, i + 1))); } catch (e) { } } }
    else if (c === ']' && !niveau) break;
  }
  return clubs.length ? { clubs } : null;
}
const TERRAINS_SYS = 'Tu es un recherchiste golf pour une app québécoise. Tu cherches sur le web et tu réponds UNIQUEMENT par un objet JSON valide, sans texte autour. Tu n’inventes jamais une donnée : ce que tu ne trouves pas reste null et tu le dis dans "notes".';
// Accès d'un club : public, semi-privé ou privé ('' si on ne sait pas)
const accesValide = (a, prive) => ['public', 'semi_prive', 'prive'].includes(a) ? a : (a === 'semi-prive' || a === 'semi-privé') ? 'semi_prive' : prive === true ? 'prive' : '';
// Sites où Samuel cherche en premier l'information sur les terrains (liste donnée par Francois, 7 décembre 2026)
let SOURCES_GOLF_QC = 'Golf Québec (golfquebec.org), GolfPass (golfpass.com), Chronogolf (chronogolf.ca), 18Birdies (18birdies.com) et SCOREGolf (scoregolf.com)';
let SOURCES_GOLF_MONDE = 'GolfPass (golfpass.com), Chronogolf (chronogolf.com), 18Birdies (18birdies.com) et la fédération de golf du pays';
// Depuis le 8 décembre 2026, la liste se modifie dans la console (Le Fanion › Sources de Samuel) : relue toutes les 10 minutes,
// la liste ci-dessus sert seulement si la console ne répond pas.
let SOURCES_LUES = 0;
async function chargerSourcesGolf() {
  if (Date.now() - SOURCES_LUES < 600e3) return;
  SOURCES_LUES = Date.now();
  try {
    const r = await fetch('https://gandliltstmtfsmsjaew.supabase.co/rest/v1/rpc/sources_golf', { method: 'POST',
      headers: { apikey: 'sb_publishable_8b0VbS6YyEf5vrsn5u9m4Q_JJZ1vkmP', 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(4000) });
    const l = r.ok ? await r.json() : null; if (!Array.isArray(l)) return;
    const nom = x => String(x.nom || '').replace(/[^\p{L}\p{N} .'’&-]/gu, '').slice(0, 60) + ' (' + String(x.site || '').replace(/[^a-z0-9./-]/g, '').slice(0, 120) + ')';
    const liste = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1] : a.join('');
    const qc = l.filter(x => x.portee !== 'monde').map(nom), monde = l.filter(x => x.portee !== 'quebec').map(nom);
    SOURCES_GOLF_QC = qc.length ? liste(qc) : 'les sites officiels des clubs';
    SOURCES_GOLF_MONDE = liste([...monde, 'la fédération de golf du pays']);
  } catch (e) { }
}
// Adresse web reçue de Samuel (carte, photo, page) : http(s) sans espaces, guillemets, < > ni ` \ (sécurité, 23 décembre 2026).
// Essayée par outils/tests-securite.js (qui lit cette ligne telle quelle).
const urlPropre = (u, vide) => (typeof u === 'string' && /^https?:\/\/[^\s"'<>`\\]+$/i.test(u) && u.length < 600 ? u : vide);
const siteValide = u => (typeof u === 'string' && /^https?:\/\/[^\s<>"]+$/i.test(u.trim()) && u.length < 200 ? u.trim() : '');
// Répertoire des terrains du Québec (console) : la liste complète des clubs d'une région administrative.
// 9 décembre 2026 : Haiku ratait des clubs (Pinegrove), mêlait le grand Montréal aux régions voisines et laissait
// des régions vides (Laurentides). Sonnet, plus de recherches, la région administrative exigée club par club.
async function clubsRegion(env, region) {
  await chargerSourcesGolf();
  const auQc = REGIONS_QC.includes(region);
  const { data, urls } = await claudeWeb(env, {
    model: env.TERRAINS_MODEL_LISTE || 'claude-sonnet-5-5', system: TERRAINS_SYS, search: 15, fetchMax: 6, maxTokens: 32000, auQc,
    prompt: `Dresse la liste COMPLÈTE des clubs et terrains de golf (publics, semi-privés et privés) ${auQc ? `situés dans la région administrative « ${region} » du Québec (bonnes sources : les sites des clubs, ${SOURCES_GOLF_QC})` : `dans la région « ${region} » (n’importe quel pays : cherche aussi dans la langue locale; bonnes sources : les sites des clubs, ${SOURCES_GOLF_MONDE})`}.
Méthode : ${auQc ? `parcours la région MRC par MRC et ville par ville (fais plusieurs recherches, par exemple « golf » + le nom de chaque MRC ou grande ville), ouvre les répertoires de clubs et compare avec ce que tu connais déjà. Une région comme la Montérégie compte près d’une centaine de clubs, les Laurentides une cinquantaine : ne t’arrête pas aux premiers résultats.` : `fais plusieurs recherches par ville ou par secteur, et ouvre les répertoires de clubs.`}
${auQc ? `Très important : seulement les clubs physiquement situés dans la région administrative « ${region} ». ${region === 'Montréal' ? 'Montréal = l’île de Montréal seulement (pas Laval, ni la Rive-Sud, ni les Laurentides). ' : region === 'Laval' ? 'Laval = l’île Jésus seulement. ' : ''}Pour chaque club, donne dans "region" sa région administrative telle que tu la vérifies (une de : ${REGIONS_QC.join(', ')}). La ville est la municipalité actuelle (ex. Saint-Luc fait partie de Saint-Jean-sur-Richelieu).` : ''}
Pour chaque club, donne ses parcours (un club peut en avoir plusieurs : « Le Champêtre », « Parcours bleu »…). Un même club une seule fois. Ignore les terrains d’exercice et de mini-golf.
"acces" : "public" (tout le monde peut réserver), "semi_prive" (des membres, mais aussi des parties ouvertes au public) ou "prive" (membres et leurs invités seulement); null si tu ne sais pas. "adresse" : l’adresse civique complète si tu l’as vue, sinon null. "site" : l’adresse du site officiel du club si tu l’as vue, sinon null.
Écris le JSON le plus court possible : une ligne par club, sans indentation; saute les champs inconnus et "parcours" quand il n’y a qu’un seul parcours de 18 trous.
Réponds par : {"clubs":[{"nom":"Club de golf …","ville":"…","region":"…","adresse":"…","site":"https://…","acces":"public","parcours":[{"nom":"…","trous":18}]}]}`
  });
  const clubs = (Array.isArray(data.clubs) ? data.clubs : []).filter(c => c && c.nom).slice(0, 150).map(c => ({
    nom: String(c.nom).slice(0, 90), ville: String(c.ville || '').slice(0, 60), acces: accesValide(c.acces, c.prive), prive: accesValide(c.acces, c.prive) === 'prive',
    region: auQc && REGIONS_QC.includes(c.region) ? c.region : region,
    adresse: c.adresse ? String(c.adresse).replace(/\s+/g, ' ').trim().slice(0, 160) : '', site: siteValide(c.site),
    parcours: (Array.isArray(c.parcours) && c.parcours.length ? c.parcours : [{ nom: '', trous: 18 }]).slice(0, 6).map(p => ({ nom: String((p && p.nom) || '').slice(0, 60), trous: Number(p && p.trous) || 18 }))
  })).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  return { region, clubs, sources: urls.slice(0, 8) };
}
async function typeCarte(u) {
  try {
    const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FanionBot/1.0; +https://lefanion.ai)', Accept: 'image/*,application/pdf' }, redirect: 'follow', cf: { cacheTtl: 86400 } });
    const t = (r.headers.get('content-type') || '').toLowerCase(); try { r.body && r.body.cancel(); } catch (e) { }
    if (!r.ok) return null;
    return /^image\/(jpeg|png|webp|gif)/.test(t) ? 'image' : /application\/pdf/.test(t) ? 'pdf' : null;
  } catch (e) { return null; }
}
// Adresse signée pour afficher la carte source dans l'app (beaucoup de sites bloquent l'affichage direct depuis un autre site)
// Console de L'Établi : son jeton vient du projet du Commis ; on demande à ce projet si la personne gère la console
// (rôle « proprio » ou « gestion », comme le pont console-pont des autres apps).
async function equipeConsole(tk) {
  if (!tk) return null;
  try {
    const r = await fetch('https://gandliltstmtfsmsjaew.supabase.co/rest/v1/rpc/console_suis_admin', { method: 'POST',
      headers: { apikey: 'sb_publishable_8b0VbS6YyEf5vrsn5u9m4Q_JJZ1vkmP', Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: '{}' });
    const role = r.ok ? await r.json() : null;
    if (role !== 'proprio' && role !== 'gestion') return null;
    const p = JSON.parse(atob(tk.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return { sub: 'console:' + (p.sub || ''), console: true };
  } catch (e) { return null; }
}
async function signe(env, u) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('carte:' + (env.ANTHROPIC_API_KEY || '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(u)));
  return btoa(String.fromCharCode(...s.slice(0, 18))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function carteVue(env, u) { return 'https://lefanion.ai/api/terrains/carte?u=' + encodeURIComponent(u) + '&s=' + await signe(env, u); }
// Le lieu d'un club (terrains partout, 14 décembre 2026) : sans région ou dans une des 17 régions, le Québec ; sinon la région libre
// (« Ontario », « Floride, États-Unis », « Guanacaste, Costa Rica »), avec les sources du monde
function lieuClub(region) {
  const r = String(region || '').trim(), auQc = !r || REGIONS_QC.includes(r);
  return { auQc, lieu: auQc ? 'Québec' : r, sources: auQc ? SOURCES_GOLF_QC : SOURCES_GOLF_MONDE };
}
async function carteClub(env, { nom, ville, parcours, region, site }) {
  await chargerSourcesGolf();
  const { auQc, lieu } = lieuClub(region);
  const qui = `${nom}${parcours ? ' – parcours « ' + parcours + ' »' : ''}${ville ? ' (' + ville + ', ' + lieu + ')' : ' (' + lieu + ')'}`;
  const { data, urls } = await claudeWeb(env, {
    model: env.TERRAINS_MODEL_CARTE || 'claude-sonnet-5-5', system: TERRAINS_SYS, search: 6, fetchMax: 5, maxTokens: 3000, auQc,
    prompt: `Trouve la carte de pointage officielle de : ${qui}.${site ? ` Site web du club : ${site} (ouvre-le d’abord).` : ''} Cherche le site du club et les sites de cartes de pointage (${auQc ? SOURCES_GOLF_QC : SOURCES_GOLF_MONDE}, puis golfingrecord.com, bluegolf, golflink…) et ouvre les pages pour lire les chiffres.
Il faut : la normale (par) et le handicap (stroke index, 1 = trou le plus difficile) de chaque trou, et pour chaque tertre son nom (couleur), son évaluation (course rating) et son slope, pour les hommes de préférence.
Très important pour la vérification : donne l’adresse exacte du fichier de la carte de pointage elle-même (image .jpg/.png/.webp ou PDF) telle que vue dans les pages ouvertes — souvent sur le site du club (« carte de pointage », « scorecard ») — dans "carte_fichier", et l’adresse de la page web qui montre la carte dans "carte_page". N’invente jamais une adresse : null si tu ne l’as pas vue.
Réponds par : {"name":"…","city":"…","holes":[{"par":4,"si":7}, … 18 trous dans l’ordre],"tees":[{"name":"Bleu","rating":71.2,"slope":128}],"carte_fichier":"https://…","carte_page":"https://…","confiance":"haute|moyenne|basse","notes":"ce qui manque ou semble douteux"}`
  });
  const n = v => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));
  const holes = (Array.isArray(data.holes) ? data.holes : []).slice(0, 18).map(h => ({ par: n(h && h.par), si: n(h && h.si) }));
  while (holes.length < 18) holes.push({ par: null, si: null });
  const tees = (Array.isArray(data.tees) ? data.tees : []).filter(t => t && t.name).slice(0, 8).map(t => ({ name: String(t.name).slice(0, 30), rating: n(t.rating), slope: n(t.slope) }));
  const alertes = [];
  const pars = holes.map(h => h.par);
  if (pars.some(p => p === null || p < 3 || p > 6)) alertes.push('Des normales manquent ou semblent fausses.');
  const si = holes.map(h => h.si);
  if (si.some(x => x === null) || new Set(si).size !== 18 || si.some(x => x < 1 || x > 18)) alertes.push('Les handicaps des trous ne vont pas de 1 à 18 sans doublon.');
  if (!tees.length || tees.some(t => !t.rating || !t.slope || t.slope < 55 || t.slope > 155 || t.rating < 50 || t.rating > 80)) alertes.push('Vérifiez l’évaluation et le slope des tertres.');
  // La carte de pointage source, jointe pour la vérification : on confirme que l'adresse donne bien une image ou un PDF
  const http = u => urlPropre(u, null);
  let carte = null;
  const f = http(data.carte_fichier);
  if (f) { const t = await typeCarte(f); if (t) carte = { url: f, type: t }; }
  const page = http(data.carte_page) || (carte ? null : urls[0] || null);
  if (!carte) alertes.push('Carte de pointage du club introuvable en image : ouvrez la page source pour vérifier.');
  return { name: String(data.name || nom).slice(0, 90), city: String(data.city || ville || '').slice(0, 60), holes, tees, carte, cartePage: page, confiance: ['haute', 'moyenne', 'basse'].includes(data.confiance) ? data.confiance : 'basse', notes: String(data.notes || '').slice(0, 600), alertes, sources: urls.slice(0, 6) };
}

// ---------- Préparation des cartes de pointage du répertoire (9 décembre 2026, demande de Francois) ----------
// 1. Chronogolf (site de réservation de beaucoup de clubs du Québec) : sa recherche publique donne la carte complète
//    (normale, verges, handicap, évaluation et slope par tertre). Gratuit, exact, sans IA.
// 2. Le site du club : on cherche le fichier de la carte (image ou PDF) et Samuel le lit (Sonnet, vision), pour compléter
//    ce qui manque (souvent les handicaps des trous) ou faire toute la carte.
// La recherche web générale (carteClub) reste un geste de la console, club par club : elle coûte plus cher.
const UA_BOT = { 'User-Agent': 'Mozilla/5.0 (compatible; FanionBot/1.0; +https://lefanion.ai)' };
const CHRONO = 'https://www.chronogolf.ca/marketplace';
const normNom = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const MOTS_VIDES = /\b(club|de|du|des|la|le|les|golf|et|country|cc|g|l|d|inc|the|st|ste|saint|sainte)\b/g;
const coeurNom = s => normNom(String(s || '').replace(/\(.*?\)/g, ' ')).replace(MOTS_VIDES, ' ').replace(/\s+/g, ' ').trim();
const motsDe = s => s.split(' ').filter(w => w.length > 2);
async function jsonDe(u) {
  const r = await fetch(u, { headers: { ...UA_BOT, Accept: 'application/json' }, signal: AbortSignal.timeout(15000), cf: { cacheTtl: 3600 } });
  if (!r.ok) throw new Error('Chronogolf ' + r.status); return r.json();
}
// Le club Chronogolf qui correspond : le nom doit avoir un mot en commun, la ville départage;
// un seul mot en commun ne suffit pas sans la même ville (ex. « Baie-Comeau » n'est pas « Baie-Saint-Paul »)
async function clubChronogolf(nom, ville, auQc = true) {
  const c = coeurNom(nom), v = normNom(String(ville || '').replace(/\(.*?\)/g, ' '));
  const qs = [...new Set([c || normNom(nom), v.split(' ').slice(0, 3).join(' '), [...motsDe(c)].sort((a, b) => b.length - a.length)[0]].filter(q => q && q.length > 2))];
  const vus = new Map();
  for (const q of qs) for (const x of await jsonDe(`${CHRONO}/clubs/search?q=${encodeURIComponent(q)}`).catch(() => [])) if (x && (!auQc || (x.province && x.province.code === 'QC'))) vus.set(x.id, x);   // hors Québec : le nom et la ville départagent
  let meilleur = null, max = 0;
  for (const x of vus.values()) {
    const a = coeurNom(x.name), com = motsDe(c).filter(w => motsDe(a).includes(w)).length, vx = normNom(x.city);
    const memeVille = !!(v && vx && (v.includes(vx) || vx.includes(v.split(' ')[0])));
    let s = a === c ? 6 : (c && (a.includes(c) || c.includes(a)) && a) ? 4 : com * 2;
    if (!s || (com < 2 && a !== c && !(c && a && (a.includes(c) || c.includes(a))) && !memeVille)) continue;
    if (!auQc && !memeVille && a !== c) continue;   // ailleurs dans le monde, sans filtre de province : la même ville ou le même nom
    if (memeVille) s += 2;
    if (s > max) { max = s; meilleur = x; }
  }
  return max >= 4 ? meilleur : null;
}
const entier = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; };
const decimal = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null; };
// Un parcours au format de la banque : holes [{par, si}], tees [{name, rating, slope, yards:[…]}]
function parcoursDeChronogolf(co, sc) {
  const boites = (sc.tee_boxes || []).filter(t => Array.isArray(t.holes) && t.holes.length);
  if (!boites.length) return null;
  const n = co.holes || boites[0].holes.length;
  // Normale et handicap : le tertre qui en donne le plus (souvent le blanc ou le bleu)
  const ref = [...boites].sort((a, b) => b.holes.filter(h => h.handicap).length - a.holes.filter(h => h.handicap).length)[0];
  const trous = [...ref.holes].sort((a, b) => a.hole_number - b.hole_number).slice(0, n);
  const holes = trous.map(h => ({ par: entier(h.par), si: entier(h.handicap) }));
  const tees = boites.slice(0, 10).map(t => { const hs = [...t.holes].sort((a, b) => a.hole_number - b.hole_number).slice(0, n);
    return { name: String(t.name || t.color || 'Tertre').slice(0, 30), rating: decimal(t.rating), slope: entier(t.slope), yards: hs.map(h => entier(h.yards)) }; });
  return { nom: String(co.name || '').slice(0, 60), trous: n, holes, tees };
}
async function carteChronogolf(nom, ville, auQc = true) {
  const club = await clubChronogolf(nom, ville, auQc);
  if (!club) return null;
  const courses = await jsonDe(`${CHRONO}/clubs/${club.id}/courses`).catch(() => []);
  const parcours = [];
  for (const co of (courses || []).slice(0, 6)) {
    if (!co.scorecard_id) continue;
    const sc = await jsonDe(`${CHRONO}/scorecards/${co.scorecard_id}`).catch(() => null);
    const p = sc && parcoursDeChronogolf(co, sc); if (p) parcours.push(p);
  }
  return { club: { id: club.id, nom: club.name, ville: club.city, page: club.slug ? 'https://www.chronogolf.ca/fr/club/' + club.slug : '' }, parcours };
}
// Fichiers de carte de pointage sur le site du club : l'accueil, puis les pages « parcours », « carte », « tarifs »…
const MOT_CARTE = /carte[-_ ]?(de[-_ ]?)?pointage|scorecard|score[-_ ]?card|pointage|carte[-_ ]?du[-_ ]?parcours|carte[-_]golf/i;
async function pageDe(u) {
  try {
    const r = await fetch(u, { headers: { ...UA_BOT, Accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(12000), cf: { cacheTtl: 86400 } });
    const t = r.headers.get('content-type') || ''; if (!r.ok || !/html/i.test(t)) { try { r.body && r.body.cancel(); } catch (e) { } return null; }
    return { url: r.url || u, html: (await r.text()).slice(0, 900000) };
  } catch (e) { return null; }
}
function liensDe(p) {
  const out = []; const re = /<(a|img|iframe|embed|object)\b[^>]*?(?:href|src|data)\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]{0,200}?)(?=<\/a>|<)/gi; let m;
  while ((m = re.exec(p.html))) { try { out.push({ u: new URL(m[2].replace(/&amp;/g, '&'), p.url).href, txt: (m[0] + ' ' + m[3]).replace(/<[^>]+>/g, ' ') }); } catch (e) { } }
  return out;
}
// Page « carte de pointage » du site (9 décembre 2026) : la carte y est souvent un tableau dans la page (ex. Golf Chicoutimi)
// ou une image au nom sans mot-clé (ex. sites Wix) : on garde alors le texte de la page et ses grandes images
const estPageCarte = (p) => { try { const c = new URL(p.url).pathname; return /carte|pointage|score/i.test(c) && !/cadeau|gift/i.test(c); } catch (e) { return false; } };
const texteDe = html => html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(td|th)>/gi, ' | ').replace(/<\/(tr|p|div|li|h\d)>|<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ').replace(/\s*\n[\s\n]*/g, '\n').trim();
const TABLEAU_CARTE = /(trou|hole)s?[\s|:#]*1[\s|]+2[\s|]+3[\s|]+4[\s|]+5/i;
function imagesCarte(p) {
  const out = new Map();
  for (const m of p.html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0], src = (tag.match(/\b(?:data-src|src)\s*=\s*["']([^"']+)["']/i) || [])[1]; if (!src) continue;
    let u; try { u = new URL(src.replace(/&amp;/g, '&'), p.url).href; } catch (e) { continue; }
    if (/logo|favicon|icon|avatar|sprite|facebook|instagram|commandit|partenaire|sponsor|cadeau|gift|warning/i.test(u + ' ' + tag)) continue;
    const wix = u.match(/^(https:\/\/static\.wixstatic\.com\/media\/[^/]+?\.(?:png|jpe?g|webp))\/v1\/[^/]+\/w_(\d+),h_(\d+)/i);
    if (wix) { const t = Number(wix[2]) * Number(wix[3]); if (Math.max(Number(wix[2]), Number(wix[3])) >= 250) out.set(wix[1], Math.max(out.get(wix[1]) || 0, t)); continue; }
    const w = Number((tag.match(/\bwidth\s*=\s*["']?(\d+)/i) || [])[1] || 0), h = Number((tag.match(/\bheight\s*=\s*["']?(\d+)/i) || [])[1] || 0);
    if (/\.(png|jpe?g|webp)(\?|$)/i.test(u) && !/-\d{2,3}x\d{2,3}\.(png|jpe?g|webp)/i.test(u) && (!w || w >= 250)) out.set(u, w * (h || w) || 1);
  }
  return [...out.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2);
}
// Ce que Samuel peut lire sur le site du club, dans l'ordre : textes de pages « carte » (peu coûteux), fichiers nommés « carte… », grandes images des pages « carte »
async function fichiersCarte(site) {
  if (!site) return [];
  const accueil = await pageDe(site); if (!accueil) return [];
  const hote = new URL(accueil.url).hostname.replace(/^www\./, '');
  const fichiers = new Map(), pages = [], textes = [], images = new Map();
  const trier = (p) => {
    if (estPageCarte(p)) { const t = texteDe(p.html); if (TABLEAU_CARTE.test(t) && textes.length < 2) textes.push({ page: p.url, texte: t.slice(0, 30000) });
      for (const u of imagesCarte(p)) images.set(u, 1); }
    for (const l of liensDe(p)) {
    const fichier = /\.(pdf|png|jpe?g|webp)(\?|$)/i.test(l.u);
    if (fichier && (MOT_CARTE.test(l.u) || MOT_CARTE.test(l.txt)) && !/cadeau|gift/i.test(l.u)) fichiers.set(l.u, 1);
    else if (!fichier && l.u.includes(hote) && !pages.includes(l.u)) { let chemin = ''; try { chemin = new URL(l.u).pathname; } catch (e) { }
      const rang = /carte|pointage|score/i.test(chemin) ? 0 : /parcours|course|terrain/i.test(chemin) ? 1 : /tarif|golf|trou/i.test(chemin) ? 2 : -1;
      if (rang >= 0 && pages.length < 40) pages.push(l.u), rangs.set(l.u, rang); }
  } };
  const rangs = new Map();
  trier(accueil);
  pages.sort((a, b) => rangs.get(a) - rangs.get(b));
  const assez = () => fichiers.size || textes.length || images.size;
  if (!assez()) for (const u of pages.slice(0, 5)) { const p = await pageDe(u); if (p) trier(p); if (assez()) break; }
  // Les plus récents d'abord (une année plus grande dans l'adresse), les grandes images avant les vignettes (-300x200)
  const an = u => Math.max(0, ...(u.match(/20\d\d/g) || []).map(Number));
  const nommes = [...fichiers.keys()].filter(u => !/-\d{2,4}x\d{2,4}\.(png|jpe?g|webp)/i.test(u) || fichiers.size === 1).sort((a, b) => an(b) - an(a)).slice(0, 2);
  return [...textes, ...nommes, ...[...images.keys()].filter(u => !fichiers.has(u)).slice(0, 2)].slice(0, 4);
}
// Les parcours écrits par Samuel, remis au format de la banque (9 ou 18 trous, distances en verges)
function parcoursLus(data) {
  const parcours = (data && data.meme_club !== false && Array.isArray(data.parcours) ? data.parcours : []).slice(0, 4).map(p => {
    const holes = (Array.isArray(p.holes) ? p.holes : []).slice(0, 18).map(h => ({ par: entier(h && h.par), si: entier(h && h.si) }));
    const k = p.metres ? 1.0936 : 1;
    const tees = (Array.isArray(p.tees) ? p.tees : []).filter(t => t && t.name).slice(0, 10).map(t => ({ name: String(t.name).slice(0, 30), rating: decimal(t.rating), slope: entier(t.slope),
      yards: holes.map((_, i) => { const y = entier(Array.isArray(t.yards) ? t.yards[i] : null); return y ? Math.round(y * (t.metres ? 1.0936 : k)) : null; }) }));
    return { nom: String(p.nom || '').slice(0, 60), trous: holes.length, holes, tees };
  }).filter(p => p.trous === 9 || p.trous === 18);
  return parcours;
}
// Samuel lit une carte de pointage (image ou PDF) : rien d'inventé, null si illisible
async function lireCarte(env, fichier, qui) {
  let bloc;
  if (typeof fichier === 'object') bloc = { type: 'text', text: `Texte de la page ${fichier.page} du site du club :\n${fichier.texte}` };
  else { const type = await typeCarte(fichier); if (!type) return null;
    bloc = type === 'pdf' ? { type: 'document', source: { type: 'url', url: fichier } } : { type: 'image', source: { type: 'url', url: fichier } }; }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.TERRAINS_MODEL_CARTE || 'claude-sonnet-5-5', max_tokens: 3000, system: TERRAINS_SYS,
      messages: [{ role: 'user', content: [bloc, { type: 'text', text: `Voici (peut-être) la carte de pointage de ${qui}. Lis-la exactement. Pour chaque parcours (souvent un seul, de 9 ou 18 trous) : la normale (par) et le handicap (HCP, stroke index; ligne des hommes si deux lignes) de chaque trou dans l'ordre, et pour chaque tertre (couleur) son évaluation (rating), son slope et la distance de chaque trou en verges (si en mètres, mets "metres": true). N'invente rien : null pour ce qui n'est pas écrit. Si ce n'est pas une carte de pointage de golf, réponds {"parcours":[]}. "meme_club" : false si le nom écrit sur la carte est clairement celui d'un autre club.
Réponds par : {"meme_club":true,"parcours":[{"nom":"…","holes":[{"par":4,"si":7}],"tees":[{"name":"Bleu","rating":71.2,"slope":128,"yards":[380,…],"metres":false}]}]}` }] }]
    })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.message) || 'API ' + r.status);
  await compterIA(env, APPS.fanion, d);
  const texte = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join(''), m = texte.match(/\{[\s\S]*\}/);
  let data; try { data = m ? JSON.parse(m[0]) : null; } catch (e) { data = null; }
  const u = d.usage || {};
  const parcours = parcoursLus(data);
  return { parcours, jetons: { entree: u.input_tokens || 0, sortie: u.output_tokens || 0 } };
}
// Qualité d'un parcours : ce qui manque, en mots simples
function manquesParcours(p) {
  const m = [], n = p.holes.length;
  if (p.holes.some(h => !h.par || h.par < 3 || h.par > 6)) m.push('normales');
  const si = p.holes.map(h => h.si);
  if (si.some(x => !x || x < 1 || x > 18) || new Set(si).size !== n) m.push('handicaps des trous');
  const bons = p.tees.filter(t => t.rating >= 50 && t.rating <= 90 && t.slope >= 55 && t.slope <= 155);
  if (!bons.length) m.push('évaluation et slope');
  if (!p.tees.some(t => (t.yards || []).every(y => y > 0))) m.push('verges');
  return m;
}
// Compléter un parcours avec un autre (même nombre de trous, mêmes normales) : handicaps, tertres manquants, verges
function completer(a, b) {
  if (!b || a.holes.length !== b.holes.length || a.holes.some((h, i) => h.par && b.holes[i].par && h.par !== b.holes[i].par)) return false;
  let ok = false;
  const siB = b.holes.map(h => h.si);
  if (manquesParcours(a).includes('handicaps des trous') && !manquesParcours(b).includes('handicaps des trous')) { a.holes = a.holes.map((h, i) => ({ par: h.par || b.holes[i].par, si: siB[i] })); ok = true; }
  for (const t of b.tees) {
    const x = a.tees.find(y => normNom(y.name) === normNom(t.name));
    if (!x) { a.tees.push(t); ok = true; continue; }
    if (!x.rating && t.rating) { x.rating = t.rating; ok = true; } if (!x.slope && t.slope) { x.slope = t.slope; ok = true; }
    if ((x.yards || []).some(y => !y) && (t.yards || []).every(y => y)) { x.yards = t.yards; ok = true; }
  }
  return ok;
}
// Le site du club inscrit sur sa fiche Chronogolf, quand le répertoire n'en a pas (9 décembre 2026)
async function siteChronogolf(page) {
  const r = await fetch(page, { headers: { ...UA_BOT, Accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(12000), cf: { cacheTtl: 86400 } });
  if (!r.ok) return null;
  const m = (await r.text()).match(/"website"\s*:\s*"(https?:\/\/[^"]+)"/);
  const u = m ? m[1].replace(/\\\//g, '/') : null;
  return u && !/chronogolf|lightspeed|facebook\.com|instagram\.com/i.test(u) ? u : null;
}
async function preparerClub(env, { nom, ville, site, region }) {
  const { auQc, lieu } = lieuClub(region);
  const qui = `${nom}${ville ? ' (' + ville + ', ' + lieu + ')' : auQc ? '' : ' (' + lieu + ')'}`;
  const carte = { le: Date.now(), parcours: [], sources: [] };
  let jetons = { entree: 0, sortie: 0 }, note = '';
  const ch = await carteChronogolf(nom, ville, auQc).catch(e => { note = 'Chronogolf ne répond pas (' + e.message + ').'; return null; });
  if (ch && ch.parcours.length) { carte.parcours = ch.parcours; carte.chronogolf = ch.club; carte.sources.push('chronogolf'); }
  const incomplets = () => !carte.parcours.length || carte.parcours.some(p => manquesParcours(p).some(x => x !== 'verges'));
  if (!site && incomplets() && ch && ch.club && ch.club.page) { site = await siteChronogolf(ch.club.page).catch(() => null); if (site) carte.site = site; }
  if (incomplets() && site && env.ANTHROPIC_API_KEY) {
    const fichiers = await fichiersCarte(site).catch(() => []);
    for (const f of fichiers) {
      const lu = await lireCarte(env, f, qui).catch(e => { note = 'Lecture de la carte du club impossible (' + e.message + ').'; return null; });
      if (!lu) continue;
      jetons.entree += lu.jetons.entree; jetons.sortie += lu.jetons.sortie;
      if (!lu.parcours.length) continue;
      let utile = false;
      if (!carte.parcours.length) { carte.parcours = lu.parcours; utile = true; }
      else for (const p of carte.parcours) for (const q of lu.parcours) if (completer(p, q)) utile = true;
      if (utile) { carte.fichier = typeof f === 'object' ? { url: f.page, type: 'page', vue: f.page } : { url: f, type: /\.pdf(\?|$)/i.test(f) ? 'pdf' : 'image', vue: await carteVue(env, f) };
        if (!carte.sources.includes('site')) carte.sources.push('site'); }
      if (!incomplets()) break;
    }
  }
  const manques = carte.parcours.map(p => manquesParcours(p));
  const etat = !carte.parcours.length ? 'introuvable' : manques.some(m => !m.filter(x => x !== 'verges').length) ? 'complete' : 'partielle';
  // Sonnet : 3 $ US par million de jetons en entrée, 15 $ en sortie
  const cout = Math.round((jetons.entree * 3 + jetons.sortie * 15) / 1e6 * 10000) / 10000;
  return { carte: carte.parcours.length ? carte : null, prep: { etat, le: Date.now(), manque: [...new Set(manques.flat())], note: note.slice(0, 300), cout } };
}
// L'équipe a vu la fiche et demande des corrections (Contenu › Terrains, 10 décembre 2026) : Samuel reprend la fiche avec la note,
// cherche sur le web au besoin et rend la carte au complet. Ce qu'il ne peut pas vérifier reste comme avant.
async function corrigerClub(env, club) {
  await chargerSourcesGolf();
  const avant = club.carte && Array.isArray(club.carte.parcours) ? club.carte : { parcours: [], sources: [] };
  const fiche = { nom: club.nom, ville: club.ville, site: club.site, adresse: club.adresse, descriptif: club.descriptif };
  const { auQc, lieu, sources } = lieuClub(club.region);
  const { data, jetons } = await claudeWeb(env, {
    model: env.TERRAINS_MODEL_CARTE || 'claude-sonnet-5-5', system: TERRAINS_SYS, search: 5, fetchMax: 5, maxTokens: 10000, auQc,
    prompt: `Voici la fiche d'un terrain de golf ${auQc ? 'du Québec' : 'situé ici : ' + lieu} : ${JSON.stringify(fiche)}
Sa carte de pointage actuelle : ${JSON.stringify(avant.parcours)}
L'équipe de l'app l'a regardée et demande ces corrections : « ${String(club.note).slice(0, 1500)} »
Fais ces corrections. Cherche sur le web si tu as besoin de chiffres : ${club.site ? `le site du club (${club.site}), puis ` : ''}${sources}, bluegolf, golfingrecord.com. Ne change que ce qui est demandé ou clairement faux; garde tout le reste tel quel, y compris "yards". N'invente rien : null pour ce que tu ne trouves pas.
Réponds par : {"fiche":{"nom":"…","ville":"…","site":"…","adresse":"…","descriptif":"…"},"parcours":[{"nom":"…","holes":[{"par":4,"si":7}],"tees":[{"name":"Bleu","rating":71.2,"slope":128,"yards":[380]}]}],"notes":"en une ou deux phrases simples : ce que tu as corrigé, d'où viennent les chiffres, ce que tu n'as pas trouvé"}
"fiche" : seulement les champs que l'équipe demande de changer, sinon {}. "parcours" : tous les parcours au complet (9 ou 18 trous chacun), corrigés ou non.`
  });
  const lus = parcoursLus({ parcours: data.parcours });
  const parcours = lus.length ? lus : avant.parcours;
  const manques = parcours.map(p => manquesParcours(p));
  const etat = !parcours.length ? 'introuvable' : manques.some(m => !m.filter(x => x !== 'verges').length) ? 'complete' : 'partielle';
  const cout = Math.round(((jetons.entree * 3 + jetons.sortie * 15) / 1e6 + jetons.recherches * 0.01) * 10000) / 10000;
  const f = data.fiche && typeof data.fiche === 'object' ? data.fiche : {}, change = {};
  for (const k of ['nom', 'ville', 'adresse', 'descriptif']) if (typeof f[k] === 'string' && f[k].trim().length > 1) change[k] = f[k].trim().slice(0, k === 'descriptif' ? 400 : 160);
  if (siteValide(f.site)) change.site = siteValide(f.site);
  return { carte: parcours.length ? { ...avant, le: Date.now(), parcours, sources: [...new Set([...(avant.sources || []), ...(lus.length ? ['correction'] : [])])] } : null,
    prep: { etat, le: Date.now(), manque: [...new Set(manques.flat())], note: String(data.notes || '').slice(0, 300), cout, fiche: change } };
}
// La base (tâche de chaque minute) réveille le Worker avec sa clé interne; le Worker lit le club suivant et écrit le résultat
async function rpcFanion(fn, args) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  const d = await r.json().catch(() => null); if (!r.ok) throw new Error((d && d.message) || 'base ' + r.status); return d;
}
async function preparerSuivant(env, cle) {
  const club = await rpcFanion('terrains_prep_suivant', { p_cle: cle });
  if (!club) return { fait: 0 };
  let out;
  try { out = club.note ? await corrigerClub(env, club) : await preparerClub(env, club); }
  catch (e) { out = { carte: null, prep: { etat: 'erreur', le: Date.now(), note: String(e.message || e).slice(0, 300) } }; }
  // La photo et le descriptif viennent avec la carte (Francois, 17 décembre 2026 : plus de bouton pour les demander)
  if (!club.note && !club.ficheLe && out.prep.etat !== 'erreur') {
    try { const f = await ficheClub(env, club); out.prep.fiche_auto = { descriptif: f.descriptif, photo: f.photo, acces: f.acces, adresse: f.adresse }; }
    catch (e) { /* la fiche se refera à la prochaine préparation */ }
  }
  await rpcFanion('terrains_prep_ecrire', { p_cle: cle, p_id: club.id, p_carte: out.carte, p_prep: out.prep });
  return { fait: 1, id: club.id, etat: out.prep.etat };
}

// ---------------------------------------------------------------------------------------------------------------
// Banque des jeux (Francois, 17 décembre 2026) : comme les terrains. Samuel cherche le jeu sur le web et écrit sa fiche
// au format des animations : le but, des étapes simples, un exemple, l'argent. Ce que l'app compte (club.app) reste
// la référence : Samuel n'invente pas d'autre façon de compter, il signale les écarts avec l'usage habituel.
const JEUX_SYS = 'Tu es Samuel, le caddie du Fanion, une app de golf québécoise. Tu expliques les jeux de golf à des golfeurs ordinaires, en français du Québec, '
  + 'en tutoyant. Tes explications sont simples, courtes, faciles à suivre et vraies : tu vérifies sur le web et tu n’inventes rien. '
  + 'Tu réponds UNIQUEMENT par un objet JSON valide, sans texte autour.';
async function ficheJeu(env, jeu) {
  const app = jeu.app && typeof jeu.app === 'object' ? jeu.app : null;
  const ref = app ? `Voici comment l’app du Fanion compte ce jeu (c’est la référence : ta fiche doit dire exactement la même chose) :
Joueurs : ${app.joueurs || '?'}
Règles : ${(app.regles || []).map(x => '- ' + x).join('\n')}
L’argent : ${(app.argent || []).map(x => '- ' + x).join('\n')}${app.handicap ? '\nHandicap : ' + app.handicap : ''}` : `Ce jeu n’est pas encore dans l’app : un joueur l’a demandé.${jeu.site ? ' Site donné : ' + jeu.site + '.' : ''}${jeu.texte ? ' Ses explications : ' + String(jeu.texte).slice(0, 1500) : ''}`;
  const corr = jeu.correction && jeu.correction.note ? `\nL’équipe du Fanion demande ceci pour cette nouvelle version : ${String(jeu.correction.note).slice(0, 1500)}` : '';
  const avant = jeu.fiche && jeu.fiche.etapes ? `\nTa fiche précédente (à améliorer, pas à jeter) : ${JSON.stringify(jeu.fiche).slice(0, 4000)}` : '';
  const { data, urls } = await claudeWeb(env, {
    model: env.JEUX_MODEL || 'claude-sonnet-5-5', system: JEUX_SYS, search: 5, fetchMax: 3, maxTokens: 16000, auQc: false,
    prompt: `Le jeu : « ${jeu.nom} ».
${ref}${corr}${avant}

1. Cherche ce jeu sur le web (sites de golf reconnus : USGA, Golf Digest, Golf Monthly, Golfpass, Golf Canada…) pour vérifier les règles et le vocabulaire. Une « game » maison peut ne pas exister sur le web : dis-le, et appuie-toi sur la référence de l’app.
2. Écris la fiche au format des animations du Fanion :
- "joueurs" : combien de joueurs et comment (ex. « 4 joueurs, en équipes de deux »).
- "but" : une phrase, ce qu’on cherche à faire pour gagner.
- "etapes" : 3 à 6 étapes, dans l’ordre où on les vit sur le terrain. Chacune : "titre" (2 à 4 mots) et "texte" (une ou deux phrases courtes, 30 mots au plus).
- "exemple" : un trou raconté avec des prénoms (Marc, Julie, Simon et toi) et des scores, pour montrer le calcul. Trois phrases au plus.
- "argent" : 1 à 3 phrases courtes : comment l’argent se règle à la fin.
- "handicap" : une phrase sur le handicap, ou null.
Mots simples, phrases courtes. Termes de golf du Québec : normale (par), oiselet (birdie), vert (green), roulé (putt), tertre (tee), coup de départ. Un mot anglais du jeu (skin, press, wolf…) s’explique la première fois.
Ne contredis jamais la référence de l’app. Si l’usage habituel sur le web est différent, écris-le dans "ecarts" (et pas dans la fiche).
3. "anim" : l’animation du jeu, que l’app joue scène par scène (bouton « Regarder »). 5 à 8 scènes qui suivent la fiche : qui joue, le but, les étapes, l’exemple raconté coup par coup, l’argent. Chaque scène :
  "texte" : ce que Samuel dit, une ou deux phrases courtes (25 mots au plus), en tutoyant;
  "joueurs" : 0 à 4 joueurs dessinés, [{"nom":"Toi"|"Marc"|"Julie"|"Simon","note":"un score, des points ou un mot court (8 caractères au plus)"}];
  "equipes" : true si les deux premiers joueurs forment une équipe (Rouges) contre les deux derniers (Bleus);
  "boites" : 0 à 2 étiquettes courtes (20 caractères au plus), ex. "Toi + Julie : 4";
  "gros" : un mot ou un chiffre à mettre en gros (25 caractères au plus), ex. "+6 points".
  Les chiffres des dessins doivent être exactement ceux du texte et de l’exemple.
4. "verifie" : 2 à 5 points de la fiche confirmés sur le web, chacun avec l’adresse de la page. "confiance" : "haute" (la fiche est juste et complète), "moyenne" (un détail reste incertain) ou "basse" (on ne peut pas expliquer ce jeu correctement).
Réponds par : {"joueurs":"…","but":"…","etapes":[{"titre":"…","texte":"…"}],"exemple":"…","argent":["…"],"handicap":null,"anim":{"scenes":[{"texte":"…","joueurs":[{"nom":"Toi","note":"4"}],"equipes":false,"boites":["…"],"gros":"…"}]},"verifie":[{"point":"…","source":"https://…"}],"ecarts":"…","confiance":"haute","notes":"ce qui manque ou semble douteux"}`
  });
  const t = (x, n) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n);
  const http = u => urlPropre(u, '');
  const etapes = (Array.isArray(data.etapes) ? data.etapes : []).map(e => ({ titre: t(e && e.titre, 60), texte: t(e && e.texte, 320) })).filter(e => e.titre && e.texte).slice(0, 7);
  const fiche = { joueurs: t(data.joueurs, 120), but: t(data.but, 260), etapes, exemple: t(data.exemple, 600),
    argent: (Array.isArray(data.argent) ? data.argent : [data.argent]).map(x => t(x, 300)).filter(Boolean).slice(0, 4), handicap: data.handicap ? t(data.handicap, 200) : '',
    verifie: (Array.isArray(data.verifie) ? data.verifie : []).map(v => ({ point: t(v && v.point, 200), source: http(v && v.source) })).filter(v => v.point).slice(0, 6),
    anim: { scenes: (data.anim && Array.isArray(data.anim.scenes) ? data.anim.scenes : []).map(x => x && ({ texte: t(x.texte, 260), equipes: !!x.equipes,
      joueurs: (Array.isArray(x.joueurs) ? x.joueurs : []).slice(0, 4).map(j => ({ nom: t(j && j.nom, 10), note: t(j && j.note, 8) })).filter(j => j.nom),
      boites: (Array.isArray(x.boites) ? x.boites : []).map(b => t(b, 26)).filter(Boolean).slice(0, 2), gros: t(x.gros, 28) })).filter(x => x && x.texte).slice(0, 9) },
    ecarts: t(data.ecarts, 600), confiance: ['haute', 'moyenne', 'basse'].includes(data.confiance) ? data.confiance : 'basse', sources: urls.slice(0, 8), le: Date.now() };
  const complete = fiche.confiance !== 'basse' && fiche.but && etapes.length >= 3 && fiche.argent.length && fiche.anim.scenes.length >= 4;
  return { fiche, prep: { etat: complete ? 'complete' : 'partielle', le: Date.now(), note: t(data.notes, 300) } };
}
async function preparerJeuSuivant(env, cle) {
  const jeu = await rpcFanion('jeux_prep_suivant', { p_cle: cle });
  if (!jeu) return { fait: 0 };
  let out;
  try { out = await ficheJeu(env, jeu); }
  catch (e) { out = { fiche: null, prep: { etat: 'erreur', le: Date.now(), note: String(e.message || e).slice(0, 300) } }; }
  await rpcFanion('jeux_prep_ecrire', { p_cle: cle, p_id: jeu.id, p_fiche: out.fiche, p_prep: out.prep });
  return { fait: 1, id: jeu.id, etat: out.prep.etat };
}
let JEUX_PUBLIES = null;   // { le, fiches } : les fiches publiées, gardées 5 minutes

// Fiche d'un terrain approuvé : un petit descriptif et une photo du parcours, avec leur source. Rien ne s'affiche
// avant que l'équipe du Fanion accepte (app : Terrains).
async function ficheClub(env, { nom, ville, site, region }) {
  await chargerSourcesGolf();
  const { auQc, lieu, sources } = lieuClub(region);
  const qui = `${nom}${ville ? ' (' + ville + (auQc ? '' : ', ' + lieu) + ')' : auQc ? '' : ' (' + lieu + ')'}${site ? ', site : ' + site : ''}`;
  const { data, urls } = await claudeWeb(env, {
    model: env.TERRAINS_MODEL_CARTE || 'claude-sonnet-5-5', system: TERRAINS_SYS, search: 4, fetchMax: 4, maxTokens: 2000, auQc,
    prompt: `Prépare la fiche du terrain de golf : ${qui}. Ouvre le site officiel du club, puis au besoin une autre source fiable (${sources}).
1. "descriptif" : deux phrases au plus, 300 caractères au plus, en français du Québec, ton chaleureux et factuel. Seulement ce que tu as lu : type de parcours (boisé, links, vallonné, au bord de l'eau…), paysage, nombre de trous, ce qui le distingue. Pas de prix, pas de superlatif inventé.
2. "photo_fichier" : l'adresse exacte d'une image (.jpg, .png, .webp) qui montre le parcours lui-même (allée, vert, paysage), vue dans les pages ouvertes, de préférence sur le site officiel du club. Pas de logo, pas de carte de pointage, pas de personne en gros plan. "photo_page" : la page où elle paraît. "photo_credit" : le photographe ou le titulaire s'il est indiqué. N'invente jamais une adresse : null si tu ne l'as pas vue.
3. "acces" : "public" (tout le monde peut réserver), "semi_prive" (club de membres qui ouvre aussi des parties au public) ou "prive" (membres et invités seulement), d'après le site du club; null si ce n'est pas clair. "adresse" : l'adresse civique complète du club (numéro, rue, ville, code postal). "site" : l'adresse du site officiel.
Réponds par : {"descriptif":"…","photo_fichier":"https://…","photo_page":"https://…","photo_credit":null,"acces":"public","adresse":"…","site":"https://…","notes":"ce qui manque ou semble douteux"}`
  });
  const http = u => urlPropre(u, null);
  let photo = null;
  const f = http(data.photo_fichier);
  if (f && await typeCarte(f) === 'image') {
    const page = http(data.photo_page) || f;
    photo = { url: f, page, domaine: page.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0], credit: data.photo_credit ? String(data.photo_credit).slice(0, 80) : '' };
  }
  const descriptif = String(data.descriptif || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  return { descriptif, photo, acces: accesValide(data.acces), adresse: data.adresse ? String(data.adresse).replace(/\s+/g, ' ').trim().slice(0, 160) : '', site: siteValide(data.site),
    notes: String(data.notes || '').slice(0, 400), sources: urls.slice(0, 6) };
}

// Service worker de déménagement, servi seulement sur app.fanion.ai (voir fetch plus bas).
const NOUVELLE_APP = 'https://app.lefanion.ai/';
const PAGE_DEMENAGEMENT = `<!doctype html><html lang="fr-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Le Fanion a déménagé</title>
<style>body{margin:0;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#FAF6EF;color:#1D1B18;display:flex;min-height:100vh;align-items:center;justify-content:center}main{max-width:420px;padding:32px 24px}h1{font-size:26px;line-height:1.2;margin:0 0 12px}a.b{display:block;text-align:center;background:#B3302A;color:#fff;text-decoration:none;font-weight:600;padding:14px 20px;border-radius:999px;margin:20px 0}ol{padding-left:20px;color:#6B665E}</style></head>
<body><main><h1>Le Fanion a déménagé</h1><p>L'app est maintenant à <b>app.lefanion.ai</b>. Ton compte, tes groupes et tes parties y sont déjà : tu n'as qu'à te reconnecter.</p>
<a class="b" href="https://app.lefanion.ai/">Ouvrir app.lefanion.ai</a>
<ol><li>Ouvre le lien ci-dessus dans Safari (iPhone) ou Chrome (Android).</li><li>Installe l'app sur ton écran d'accueil, comme la première fois.</li><li>Supprime l'ancienne icône du Fanion.</li></ol></main></body></html>`;
const SW_DEMENAGEMENT = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))).then(() => self.clients.claim())));
const PAGE = ${JSON.stringify(PAGE_DEMENAGEMENT)};
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') e.respondWith(new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Le Fanion', { body: d.body || '', icon: '${NOUVELLE_APP}icon-192.png', tag: d.tag || undefined, data: { url: '${NOUVELLE_APP}' }, lang: 'fr-CA' }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.openWindow('${NOUVELLE_APP}')); });
`;

export default {
  async fetch(req, env, ctx) {
    // Déménagement vers lefanion.ai (même structure que les autres apps de L'Établi) :
    // les pages de l'ancien domaine redirigent pour de bon; l'API /api/ répond encore sur les deux.
    {
      const u = new URL(req.url), h = u.hostname;
      // Les apps déjà installées depuis app.fanion.ai : leur service worker ne suit pas les redirections.
      // On leur sert un service worker de déménagement qui affiche « Le Fanion a déménagé » et garde les notifications.
      if (h === 'app.fanion.ai' && u.pathname.endsWith('/sw.js')) {
        return new Response(SW_DEMENAGEMENT, { headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache' } });
      }
      const cible = h === 'app.fanion.ai' ? 'app.lefanion.ai' : (h === 'fanion.ai' || h === 'www.fanion.ai') ? 'lefanion.ai' : h === 'www.lefanion.ai' ? 'lefanion.ai' : null;
      if (cible && (h === 'app.fanion.ai' || !u.pathname.startsWith('/api/'))) return Response.redirect('https://' + cible + u.pathname + u.search, 301);
    }
    const url = new URL(req.url), origin = req.headers.get('Origin') || '', app = appDe(origin);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (url.pathname === '/api/avis') {
      const cache = caches.default, key = new Request(url.origin + '/api/avis');
      let res = await cache.match(key);
      if (!res) { res = new Response(JSON.stringify(await avisPublies().catch(() => [])), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600' } }); await cache.put(key, res.clone()); }
      return res;
    }
    if (url.pathname === '/api/push/status') return json({ ready: !!env.VAPID_PRIVATE_JWK }, 200, origin);
    if (url.pathname === '/api/push' && req.method === 'POST') {
      if (!env.VAPID_PRIVATE_JWK) return json({ error: 'Notifications pas encore configurées.' }, 503, origin);
      const tk = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      let who; try { who = await verifyToken(tk); } catch (e) { return json({ error: 'Connexion requise.' }, 401, origin); }
      const uid = who.user_id || who.sub;
      if (tooMany('push:' + uid)) return json({ error: 'Trop de notifications d’un coup.' }, 429, origin);
      let data; try { data = await req.json(); } catch (e) { return json({ error: 'requête invalide' }, 400, origin); }
      try { return json(await pushGroup(env, tk, uid, data, app), 200, origin); } catch (e) { return json({ error: e.message }, 403, origin); }
    }
    if (url.pathname === '/api/retour' && req.method === 'POST') {
      const tk = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      let who; try { who = await verifyToken(tk); } catch (e) { return json({ error: 'Connexion requise.' }, 401, origin); }
      if (tooMany('retour:' + (who.user_id || who.sub))) return json({ error: 'Beaucoup d’envois d’un coup : réessayez plus tard.' }, 429, origin);
      let body = (await req.text()).slice(0, 8000);
      // Console des idées : partagée avec le Fanion pour l'instant ; l'app est notée devant le nom du groupe
      if (app.id !== 'fanion') { try { const b = JSON.parse(body); b.groupe = (app.nom + ' · ' + (b.groupe || '')).slice(0, 80); body = JSON.stringify(b); } catch (e) { } }
      const r = await fetch(RETOUR_FANION, { method: 'POST', headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body }).catch(() => null);
      if (!r) return json({ error: 'Service indisponible.' }, 502, origin);
      const d = await r.json().catch(() => ({}));
      return json(r.ok ? d : { error: d.erreur || 'Erreur ' + r.status }, r.ok ? 200 : r.status, origin);
    }
    // Carte de pointage source, servie depuis fanion.ai : seulement une adresse signée par ce serveur, et seulement une image ou un PDF
    if (url.pathname === '/api/terrains/carte' && req.method === 'GET') {
      const u = url.searchParams.get('u') || '', s = url.searchParams.get('s') || '';
      if (!/^https?:\/\//i.test(u) || !s || s !== await signe(env, u)) return new Response('Lien invalide', { status: 403 });
      const cache = caches.default, ck = new Request('https://lefanion.ai/__carte/' + encodeURIComponent(u).slice(0, 900));
      const hit = await cache.match(ck); if (hit) return hit;
      let r; try { r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FanionBot/1.0; +https://lefanion.ai)', Accept: 'image/*,application/pdf' }, redirect: 'follow' }); } catch (e) { return new Response('Carte introuvable', { status: 502 }); }
      const t = (r.headers.get('content-type') || '').toLowerCase(), n = Number(r.headers.get('content-length') || 0);
      if (!r.ok || !/^(image\/(jpeg|png|webp|gif)|application\/pdf)/.test(t) || n > 15e6) return new Response('Carte introuvable', { status: 404 });
      const buf = await r.arrayBuffer(); if (buf.byteLength > 15e6) return new Response('Trop gros', { status: 413 });
      const res = new Response(buf, { headers: { 'Content-Type': t.split(';')[0], 'Cache-Control': 'public, max-age=604800', 'Content-Disposition': 'inline', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*' } });
      if (ctx) ctx.waitUntil(cache.put(ck, res.clone()));
      return res;
    }
    // Préparation en arrière-plan : seulement la base du Fanion (tâche de chaque minute), avec sa clé interne
    if (url.pathname === '/api/terrains/preparer' && req.method === 'POST') {
      const cle = req.headers.get('x-cle') || '';
      if (cle.length < 40) return json({ error: 'Clé requise.' }, 401, origin);
      try { return json(await preparerSuivant(env, cle), 200, origin); }
      catch (e) { return json({ error: String(e.message || e).slice(0, 200) }, /cle/.test(e.message) ? 401 : 502, origin); }
    }
    if (url.pathname === '/api/jeux/preparer' && req.method === 'POST') {
      const cle = req.headers.get('x-cle') || '';
      if (cle.length < 40) return json({ error: 'Clé requise.' }, 401, origin);
      try { return json(await preparerJeuSuivant(env, cle), 200, origin); }
      catch (e) { return json({ error: String(e.message || e).slice(0, 200) }, /cle/.test(e.message) ? 401 : 502, origin); }
    }
    // Les fiches de jeux publiées (page Jeu de l'app, aussi celle du bêta) et « Demander un jeu »
    if (url.pathname === '/api/jeux' && req.method === 'GET' && url.searchParams.get('apercu')) {
      // Aperçu de l'animation d'une fiche, publiée ou pas encore (bouton « Revoir » de la console) : seulement le nom et l'animation
      const r = await fetch(`${SB}/rest/v1/rpc/jeux_fiche_apercu`, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: url.searchParams.get('apercu').slice(0, 90) }) });
      const d = r.ok ? await r.json().catch(() => null) : null;
      return d ? json({ fiche: d }, 200, origin) : json({ error: 'Fiche introuvable.' }, 404, origin);
    }
    if (url.pathname === '/api/jeux' && req.method === 'GET') {
      if (!JEUX_PUBLIES || Date.now() - JEUX_PUBLIES.le > 300000) {
        const r = await fetch(`${SB}/rest/v1/jeux_repertoire?select=id,data&statut=eq.publie&limit=200`, { headers: { apikey: SB_KEY } });
        const l = r.ok ? await r.json().catch(() => []) : [];
        JEUX_PUBLIES = { le: Date.now(), fiches: l.map(x => ({ id: x.id, f: x.data.f || '', nom: x.data.nom, extra: !!x.data.extra, ordre: x.data.ordre ?? 99, ...(x.data.fiche || {}), verifie: undefined, ecarts: undefined, sources: undefined })) };
      }
      return json({ fiches: JEUX_PUBLIES.fiches }, 200, origin);
    }
    if (url.pathname === '/api/jeux' && req.method === 'POST') {
      const tk = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      let who; try { who = await verifyToken(tk); } catch (e) { who = null; }
      if (!who) return json({ error: 'Connexion requise.' }, 401, origin);
      let data; try { data = await req.json(); } catch (e) { return json({ error: 'requête invalide' }, 400, origin); }
      if (data.action !== 'demande') return json({ error: 'Action inconnue.' }, 400, origin);
      const r = await fetch(`${SB}/rest/v1/rpc/jeux_demande_ajouter`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_nom: String(data.nom || ''), p_site: String(data.site || ''), p_texte: String(data.texte || ''), p_par: String(data.par || ''), p_groupe: String(data.groupe || '') }) });
      const d = await r.json().catch(() => null);
      if (!r.ok) { const m = String((d && d.message) || ''); if (!['trop', 'site', 'nom'].includes(m)) console.warn('demande de jeu :', r.status, JSON.stringify(d).slice(0, 300));
        return json({ error: m === 'trop' ? 'Tu as fait 5 demandes aujourd’hui. On reprend demain !' : m === 'site' ? 'Vérifie l’adresse du site.' : m === 'nom' ? 'Donne le nom du jeu.' : 'Demande impossible pour l’instant.' }, m === 'trop' ? 429 : 400, origin); }
      return json(d || {}, 200, origin);
    }
    // Console de L'Établi : dépense d'IA du mois du Fanion et son plafond (équipe de la console seulement)
    if (url.pathname === '/api/ia/depense' && req.method === 'POST') {
      const who = await equipeConsole((req.headers.get('Authorization') || '').replace(/^Bearer /, ''));
      if (!who) return json({ error: 'Réservé à l’équipe de la console.' }, 401, origin);
      let data = {}; try { data = await req.json(); } catch (e) { }
      // « Texto d'essai » : vérifie que l'alerte arrive bien au cellulaire réglé dans ALERTE_TEL
      if (data.essai) {
        if (!env.ALERTE_TEL || !env.TWILIO_ACCOUNT_SID) return json({ error: 'Le texto d’alerte n’est pas branché.' }, 503, origin);
        try { await sendSms(env, String(env.ALERTE_TEL).replace(/\D/g, '').slice(-10), 'Le Fanion : texto d’essai. C’est ici que tu recevras l’alerte quand l’IA aura dépensé 80 % de son plafond du mois.'); }
        catch (e) { return json({ error: e.message }, 502, origin); }
        return json({ envoye: true }, 200, origin);
      }
      return json(await etatIA(env, APPS.fanion), 200, origin);
    }
    if (url.pathname === '/api/terrains' && req.method === 'POST') {
      if (!env.ANTHROPIC_API_KEY) return json({ error: 'La recherche de terrains n’est pas encore configurée.' }, 503, origin);
      const tk = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      let who; try { who = await verifyToken(tk); } catch (e) { who = await equipeConsole(tk); }
      if (!who) return json({ error: 'Connexion requise.' }, 401, origin);
      let data; try { data = await req.json(); } catch (e) { return json({ error: 'requête invalide' }, 400, origin); }
      // « Demander un autre terrain » (app, Francois, 17 décembre 2026) : le nom et le site entrent dans la banque, à la création ;
      // Samuel prépare la carte, la photo et le descriptif (tâche de chaque minute). Avec le jeton du joueur : au plus 5 par jour.
      if (data.action === 'demande') {
        if (who.console) return json({ error: 'Réservé aux joueurs.' }, 403, origin);
        const r = await fetch(`${SB}/rest/v1/rpc/terrains_demande_ajouter`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_nom: String(data.nom || ''), p_site: String(data.site || ''), p_par: String(data.par || ''), p_groupe: String(data.groupe || '') }) });
        const d = await r.json().catch(() => null);
        if (!r.ok) { const m = String((d && d.message) || ''); if (!['trop', 'site', 'nom'].includes(m)) console.warn('demande de terrain :', r.status, JSON.stringify(d).slice(0, 300)); return json({ error: m === 'trop' ? 'Tu as fait 5 demandes aujourd’hui. On reprend demain !' : m === 'site' ? 'Donne le site web du club.' : m === 'nom' ? 'Donne le nom du terrain.' : 'Demande impossible pour l’instant.' }, m === 'trop' ? 429 : 400, origin); }
        return json(d || {}, 200, origin);
      }
      // Région : une des 17 régions du Québec, ou un lieu libre ailleurs (« Guanacaste, Costa Rica ») trouvé d'après la position du joueur ou tapé
      data.region = String(data.region || '').replace(/[\u0000-\u001f<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
      const cle = data.action === 'region' ? 'region:' + data.region.toLowerCase() : (data.action === 'fiche' ? 'fiche:' : 'carte:') + [data.nom, data.parcours, data.ville, data.region].map(x => String(x || '').trim().toLowerCase()).join('|');
      if (data.action === 'region' && data.region.length < 2) return json({ error: 'Région manquante.' }, 400, origin);
      if (['carte', 'fiche'].includes(data.action) && String(data.nom || '').trim().length < 3) return json({ error: 'Nom du club manquant.' }, 400, origin);
      if (data.action === 'preparer') {
        if (!who.console) return json({ error: 'Réservé à l’équipe.' }, 403, origin);
        if (String(data.nom || '').trim().length < 3) return json({ error: 'Nom du club manquant.' }, 400, origin);
        if (tooMany('terrains:' + who.sub, 250)) return json({ error: 'Beaucoup de recherches d’un coup : réessayez dans quelques minutes.' }, 429, origin);
        try { return json(await preparerClub(env, { nom: String(data.nom).slice(0, 90), ville: String(data.ville || '').slice(0, 60), site: siteValide(String(data.site || '')), region: data.region }), 200, origin); }
        catch (e) { return json({ error: 'Préparation impossible (' + e.message + ').' }, 502, origin); }
      }
      if (!['region', 'carte', 'fiche'].includes(data.action)) return json({ error: 'Action inconnue.' }, 400, origin);
      // La fiche (photo et descriptif) : l'équipe du Fanion et, depuis le 3 décembre 2026, les organisateurs (bouton
      // « Samuel : description » ; la proposition attend l'approbation de l'équipe dans l'app)
      if (data.action === 'fiche') {
        let permis = !!who.console;
        if (!permis) try { permis = (await sbGet(tk, 'admins?select=uid&uid=eq.' + encodeURIComponent(who.user_id || who.sub))).length > 0; } catch (e) { }
        if (!permis) try {
          const r = await fetch(APPS.fanion.sb + '/rest/v1/rpc/mes_groupes', { method: 'POST', headers: { apikey: APPS.fanion.sbKey, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: '{}' });
          const l = r.ok ? await r.json() : [];
          permis = l.some(x => x.player_id && (x.owner === x.player_id || (x.organizers || []).includes(x.player_id)));
        } catch (e) { }
        if (!permis) return json({ error: 'Réservé aux organisateurs.' }, 403, origin);
      }
      // Mémoire de 14 jours : la même région ou la même carte ne relance pas la recherche
      const cache = caches.default, ck = new Request('https://lefanion.ai/__terrains/' + encodeURIComponent(cle.slice(0, 200)));
      if (!data.frais) { const hit = await cache.match(ck); if (hit) return json(await hit.json(), 200, origin); }
      // L'équipe de la console fait le répertoire des terrains du Québec (des centaines de fiches) : plafond plus haut
      if (tooMany('terrains:' + (who.user_id || who.sub), who.console ? 250 : 40)) return json({ error: 'Beaucoup de recherches d’un coup : réessayez dans quelques minutes.' }, 429, origin);
      try {
        const out = data.action === 'region' ? await clubsRegion(env, data.region) : data.action === 'fiche' ? await ficheClub(env, { nom: String(data.nom).slice(0, 90), ville: String(data.ville || '').slice(0, 60), site: String(data.site || '').replace(/[\s<>]/g, '').slice(0, 120), region: data.region }) : await carteClub(env, { nom: String(data.nom).slice(0, 90), ville: String(data.ville || '').slice(0, 60), parcours: String(data.parcours || '').slice(0, 60), region: data.region, site: String(data.site || '').replace(/[\s<>`]/g, '').slice(0, 120) });
        if (out.carte) out.carte.vue = await carteVue(env, out.carte.url);
        if (out.photo) out.photo.vue = await carteVue(env, out.photo.url);
        if (ctx) ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=1209600' } })));
        return json(out, 200, origin);
      } catch (e) { return json({ error: 'Recherche impossible pour l’instant (' + e.message + ').' }, 502, origin); }
    }
    if (url.pathname === '/api/caddie/status') return json({ ready: !!env.ANTHROPIC_API_KEY }, 200, origin);
    if (url.pathname === '/api/caddie' && req.method === 'POST') {
      if (!env.ANTHROPIC_API_KEY) return json({ error: 'Samuel, le caddie, n’est pas encore configuré.' }, 503, origin);
      const tk = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      let who; try { who = await verifyToken(tk); } catch (e) { return json({ error: 'Connexion requise.' }, 401, origin); }
      if (tooMany(who.user_id || who.sub)) return json({ error: 'Beaucoup de questions d’un coup : réessayez dans quelques minutes.' }, 429, origin);
      let data; try { data = await req.json(); } catch (e) { return json({ error: 'requête invalide' }, 400, origin); }
      if (await plafondIA(env, app)) return json({ error: MSG_PLAFOND }, 429, origin);
      const regles = data.sujet === 'regles' && app.id === 'fanion';
      if (regles && tropDeRegles(who.user_id || who.sub)) return json({ error: 'Tu as posé 20 questions aujourd’hui. On reprend demain !' }, 429, origin);
      try {
        const text = regles ? await caddieRegles(env, data.messages, app) : await caddie(env, data.messages, app);
        // La question et la réponse sont notées dans la console HoldingAI (sans retarder la réponse au joueur)
        const q = [...(data.messages || [])].reverse().find(m => m && m.role !== 'assistant');
        if (ctx && q) ctx.waitUntil(fetch(JOURNAL_CADDIE, { method: 'POST', headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify({ question: (regles ? '[Règle] ' : app.id === 'fanion' ? '' : '[' + app.nom + '] ') + String(q.content || '').slice(0, 2000 - (regles ? 8 : app.id === 'fanion' ? 0 : app.nom.length + 3)), reponse: text.slice(0, 4000) }) }).catch(() => {}));
        return json({ text }, 200, origin);
      } catch (e) { return json({ error: e.message }, 502, origin); }
    }
    if (url.pathname === '/api/elan' && req.method === 'POST') {
      if (!env.ANTHROPIC_API_KEY) return json({ error: 'Samuel n’est pas encore configuré.' }, 503, origin);
      const tk = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      let who; try { who = await verifyToken(tk); } catch (e) { return json({ error: 'Connexion requise.' }, 401, origin); }
      const uid = who.user_id || who.sub, now = Date.now(), r = (RATE_ELAN.get(uid) || []).filter(t => now - t < 3600e3);
      if (r.length >= 8) return json({ error: 'Beaucoup d’analyses d’un coup : réessaie dans une heure.' }, 429, origin);
      let data; try { data = await req.json(); } catch (e) { return json({ error: 'requête invalide' }, 400, origin); }
      const images = Array.isArray(data.images) ? data.images.filter(x => typeof x === 'string' && /^[A-Za-z0-9+/=]+$/.test(x) && x.length < 1.5e6).slice(0, 4) : [];
      if (images.length < 2) return json({ error: 'Choisis au moins deux images de ton élan.' }, 400, origin);
      if (await plafondIA(env, APPS.fanion)) return json({ error: MSG_PLAFOND }, 429, origin);
      r.push(now); RATE_ELAN.set(uid, r);
      try { return json({ text: await analyseElan(env, images, String(data.note || '').slice(0, 500)) }, 200, origin); }
      catch (e) { return json({ error: e.message }, 502, origin); }
    }
    const ready = !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM);
    if (url.pathname === '/api/sms/status') return json({ ready }, 200, origin);
    // Un texto reçu (adresse à donner à Twilio : https://lefanion.ai/api/sms/recu). Une erreur 503 reste visible chez Twilio.
    if (url.pathname === '/api/sms/recu' && req.method === 'POST') {
      const champs = Object.fromEntries(new URLSearchParams(await req.text()));
      if (!await vientDeTwilio(env, req, champs)) return new Response('', { status: 403 });
      const arret = estStop(champs.Body);
      if (arret || estStart(champs.Body)) try { await noterStop(env, champs.From, arret); } catch (e) { console.error('texto reçu :', e.message); return new Response('', { status: 503 }); }
      return new Response('<Response/>', { headers: { 'Content-Type': 'text/xml' } });
    }
    if (url.pathname !== '/api/sms' || req.method !== 'POST') return json({ error: 'introuvable' }, 404, origin);
    if (!ready) return json({ error: 'Service de textos pas encore configuré.' }, 503, origin);
    const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    let who; try { who = await verifyToken(tok); } catch (e) { return json({ error: 'Connexion requise : ' + e.message }, 401, origin); }
    // Chaque texto coûte (Twilio) : au plus 10 envois par heure et par personne.
    if (tooMany('sms:' + (who.user_id || who.sub), 10)) return json({ error: 'Beaucoup de textos d’un coup : réessayez dans une heure.' }, 429, origin);
    let data; try { data = await req.json(); } catch (e) { return json({ error: 'requête invalide' }, 400, origin); }
    const body = String(data.text || '').slice(0, MAX_LEN).trim();
    const to = [...new Set((data.to || []).map(n => String(n).replace(/\D/g, '').slice(-10)).filter(n => n.length === 10))];
    if (!body || !to.length) return json({ error: 'message ou numéros manquants' }, 400, origin);
    if (to.length > MAX_TO) return json({ error: `maximum ${MAX_TO} numéros par envoi` }, 400, origin);
    let known; try { known = await knownPhones(tok, who.user_id || who.sub, app); } catch (e) { return json({ error: e.message }, 403, origin); }
    let stop; try { stop = await numerosStop(tok, known.groupe, app); } catch (e) { return json({ error: 'la liste des STOP ne répond pas, aucun texto envoyé', listeStop: false }, 503, origin); }
    const texte = app.stop && !/\bSTOP\b/.test(body) ? body + '\nSTOP pour ne plus recevoir de textos.' : body;
    // Essai (simuler: true) : tout se passe comme un vrai envoi (vérifications, journal), mais aucun texto ne part
    const simule = data.simuler === true;
    const offre = offreDuTexte(body);
    const lot = await ouvrirLot(tok, { app: app.id, sorte: offre ? 'invitation' : 'texto', groupe: known.groupe, offre, nb: to.length, simule });
    const sent = [], failed = [], envois = [];
    for (const n of to) {
      if (!known.has(n)) { failed.push({ to: n, error: 'numéro hors du groupe' }); envois.push({ dest: n.slice(-4), statut: 'echoue', raison: 'Numéro qui n’est pas dans le groupe' }); continue; }
      if (stop.has(n)) { failed.push({ to: n, stop: true, error: 'ne veut plus de textos' }); envois.push({ dest: n.slice(-4), statut: 'echoue', raison: 'A dit STOP' }); continue; }
      if (simule) { sent.push(n); envois.push({ dest: n.slice(-4), statut: 'simule' }); continue; }
      try { const sid = await sendSms(env, n, texte, suiviTwilio(lot)); sent.push(n); envois.push({ dest: n.slice(-4), statut: 'envoye', sid }); }
      catch (e) {
        // 21610 : ce numéro a dit STOP chez Twilio ; il entre aussi dans notre liste
        if (e.code === '21610' && app.stop) { await noterStop(env, '+1' + n, true).catch(x => console.warn(x.message)); e.message = 'ne veut plus de textos'; e.stop = true; }
        failed.push({ to: n, ...(e.stop ? { stop: true } : {}), error: e.message }); envois.push({ dest: n.slice(-4), statut: 'echoue', raison: e.message, code: e.code }); }
    }
    if (ctx) ctx.waitUntil(noterLot(lot, envois)); else await noterLot(lot, envois);
    return json({ sent: sent.length, failed, ...(simule ? { simule: true } : {}) }, 200, origin);
  }
};
