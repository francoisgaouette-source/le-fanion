#!/usr/bin/env node
/* Essais de la suggestion de Samuel (src/golf/suggestion-moteur.js, suggestion.js, defi.js, notes de laboratoire.js).
   Faux objets, aucune base, aucun appel à l'IA : node outils/tests-suggestion.js */
'use strict';
const fs = require('fs'), path = require('path'), L = require('../logic.js');
const lire = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'golf', f), 'utf8').replace(/\r/g, '');
let ok = 0, ko = 0;
const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
const vrai = (nom, x) => egal(nom, !!x, true);
const J = 864e5, T = Date.now();
const course = { name: 'Essai', holes: Array.from({ length: 18 }, (_, i) => ({ par: 4, si: i + 1 })), tees: [{ name: 'Bleu', rating: 72, slope: 113 }] };
const carte = (id, jours, o = {}) => { const n = o.trous || 18, scores = {}; for (let h = 1; h <= (o.joues || n); h++) scores[h] = [h <= (o.doubles || 0) ? 6 : 4, 4];
  return { id, createdAt: T - jours * J, finishedAt: T - jours * J, status: o.status || 'terminée', course, firstHole: 1, lastHole: n, players: (o.noms || ['Toi', 'Marc']).map(name => ({ name, strokes: 0, index: 0, tee: 'Bleu' })), scores }; };
const st = (game_id, x = {}) => ({ game_id, roules: 30, chips: 4, sable: 0, perdues: 0, ...x });

// ================= Les calculs =================
const M = new Function(lire('defi-moteur.js') + lire('suggestion-moteur.js') + '\nreturn SuggestionMoteur;')();
const P3 = [carte('a', 2), carte('b', 9), carte('c', 16)], S3 = x => ['a', 'b', 'c'].map(i => st(i, x));
const ch = (s, p = P3, e = null, t = T) => M.choisir(L, s, p, 'toi', e, t), cle = r => r && r.cle;
egal('rien à suggérer : aucun sujet au-dessus du seuil', ch(S3()), null);
egal('chaque sujet a son exercice', ['perdues', 'roules', 'sable', 'chips'].map(k => cle(ch(S3({ [k]: { perdues: 2, roules: 36, sable: 3, chips: 8 }[k] })))), ['perdues', 'roules', 'sable', 'chips']);
egal('les valeurs déjà inscrites dans les questions ne déclenchent rien', ch(S3({ roules: 34, chips: 5, sable: 1, perdues: 1 })), null);
egal('le sujet qui coûte le plus d’abord', cle(ch(S3({ roules: 37, perdues: 4 }))), 'perdues');
egal('deux rondes : pas assez', ch(S3({ roules: 40 }).slice(0, 2)), null);
egal('trois rondes de 9 trous : ramenées à 18', [cle(ch(S3({ roules: 19 }), ['a', 'b', 'c'].map((i, k) => carte(i, 2 + k, { trous: 9 })))), ch(S3({ roules: 17, chips: 3 }), ['a', 'b', 'c'].map((i, k) => carte(i, 2 + k, { trous: 9 })))], ['roules', null]);
for (const [nom, o] of [['incomplète', { joues: 12 }], ['encore en cours', { status: 'en cours' }], ['mon nom deux fois', { noms: ['Toi', 'toi'] }], ['sans mon nom', { noms: ['Luc', 'Marc'] }]])
  egal(`une ronde ${nom} ne compte pas`, ch(S3({ roules: 40 }), [P3[0], P3[1], carte('c', 16, o)]), null);
egal('une ronde de plus de 60 jours ne compte pas', ch(S3({ roules: 40 }), [P3[0], P3[1], carte('c', 61)]), null);
egal('une carte inconnue ne compte pas', ch(S3({ roules: 40 }), P3.slice(0, 2)), null);
egal('la ligne qui garde seulement un défi ne compte pas', ch([...S3({ roules: 40 }).slice(0, 2), { game_id: 'c', roules: null, chips: null, sable: null, perdues: null, defi: {} }]), null);
const refuse = M.repondre(null, 'roules', 'non', T), P4 = j => [carte('d', -j), ...P3], S4 = x => [st('d', x), ...S3(x)];
egal('après une réponse : rien le jour même', ch(S3({ roules: 40, perdues: 3 }), P3, refuse), null);
egal('une semaine plus tard, sans nouvelle ronde : rien', ch(S3({ roules: 40, perdues: 3 }), P3, refuse, T + 8 * J), null);
egal('nouvelle ronde, mais moins d’une semaine : rien', ch(S4({ roules: 40, perdues: 3 }), P4(3), refuse, T + 6 * J), null);
egal('une semaine et une nouvelle ronde : un autre sujet, jamais celui refusé', [cle(ch(S4({ roules: 40, perdues: 3 }), P4(3), refuse, T + 8 * J)), ch(S4({ roules: 40 }), P4(3), refuse, T + 8 * J)], ['perdues', null]);
const frais = (j, e) => cle(ch(['x', 'y', 'z'].map(i => st(i, { roules: 40 })), [1, 2, 3].map((k, n) => carte('xyz'[n], k - j)), e, T + j * J));
egal('sujet refusé : 60 jours de repos', [frais(59, refuse), frais(61, refuse)], [null, 'roules']);
const accepte = M.repondre(null, 'roules', 'oui', T); egal('sujet accepté : 30 jours de repos', [frais(29, accepte), frais(31, accepte)], [null, 'roules']);

// ================= L'écran, l'interrupteur et les notes =================
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function app(o = {}) {
  const mem = o.mem || {}, clics = [], envois = [], toasts = [], notes = o.notes || [], stats = o.stats || S3({ roules: 40 });
  let rendus = 0;
  const table = nom => { let op = 'lire', charge = null;
    const q = new Proxy({}, { get: (_, k) => k === 'then' ? (res, rej) => { envois.push([nom, op, charge]);
      return Promise.resolve().then(() => { if (o.panne && o.panne(nom, op)) return { error: { message: 'réseau' } };
        if (nom === 'notes_labo' && op === 'insert') { const n = { id: 'n' + notes.length, cree_le: new Date().toISOString(), ...charge }; notes.push(n); return { data: n }; }
        return { data: nom === 'notes_labo' ? notes.slice() : [] }; }).then(res, rej); }
      : (...a) => { if (['insert', 'upsert', 'update', 'delete'].includes(k)) { op = k; charge = a[0]; } return q; } });
    return q; };
  const env = { S: { view: 'home', defi: o.defi === undefined ? null : o.defi }, L, esc, MARQUE: { personnage: 'Samuel' },
    Store: { mode: o.mode || 'cloud', uid: o.uid === undefined ? 'u1' : o.uid, gid: 'g', sb: { from: table, rpc: (...a) => { envois.push(['rpc', a[0]]); return Promise.resolve({}); } } },
    ls: { get: (k, d) => k in mem ? JSON.parse(mem[k]) : d, set: (k, v) => { mem[k] = JSON.stringify(v); } },
    laboOuvert: () => o.labo !== false, aParticipant: () => o.labo !== false, monNomDans: () => 'Toi', lireStats: async () => stats, court: x => x, toast: m => toasts.push(m), render: () => { rendus++; },
    document: { addEventListener: (t, f) => { if (t === 'click') clics.push(f); } }, fetch: () => { envois.push(['fetch']); throw new Error('réseau interdit'); } };
  const vide = () => '', prox = new Proxy(env, { has: (e, k) => typeof k === 'string' && (k in e || !(k in globalThis)), get: (e, k) => k === Symbol.unscopables ? undefined : k in e ? e[k] : vide, set: (e, k, v) => { e[k] = v; return true; } });
  const f = new Function('env', `with (env) {\n${['defi-moteur.js', 'suggestion-moteur.js', 'suggestion.js', 'defi.js', 'laboratoire.js'].map(lire).join('\n')}\nreturn { carteDefi, suggestionReglage };\n}`)(prox);
  const toucher = async (attr, data) => { for (const c of clics) await c({ target: { closest: s => s === `[${attr}]` ? { dataset: data } : null }, preventDefault() {} }); };
  return { ...f, env, mem, envois, toasts, notes, toucher, rendus: () => rendus,
    voir: async (p = P3) => { f.carteDefi(p); await new Promise(r => setImmediate(r)); return f.carteDefi(p); },
    repondre: (a, c = 'roules') => toucher('data-suggestion', { suggestion: a, sujet: c }) };
}
const ecrits = a => a.envois.filter(e => e[1] !== 'lire');
(async () => {
  let a = app(), h = await a.voir();
  vrai('la carte : l’exercice, la raison, deux boutons', /Suggestion de Samuel[\s\S]*Les longs roulés[\s\S]*Tes 3 dernières rondes : 40 roulés en moyenne sur 18 trous[\s\S]*Ajouter à mes notes[\s\S]*Refuser/.test(h));
  egal('la montrer n’écrit rien et n’appelle rien', [a.envois, a.mem], [[], {}]);
  await a.repondre('ajouter');
  egal('« Ajouter » écrit une seule note, dans la table privée', ecrits(a).map(e => [e[0], e[1], e[2].etiquettes]), [['notes_labo', 'insert', ['exercice']]]);
  vrai('la note contient l’exercice', /^Exercice : Les longs roulés\nFais 10 roulés/.test(a.notes[0].texte));
  egal('la carte part', await a.voir(), ''); egal('le message dit où est l’exercice', a.toasts, ['Exercice ajouté dans Laboratoire, Mes notes.']);

  a = app(); await a.voir(); await Promise.all([a.repondre('ajouter'), a.repondre('ajouter')]); egal('deux touches rapides : une seule note, aucun message d’erreur', [a.notes.length, a.toasts.length], [1, 1]);
  a = app(); await a.voir(); await a.repondre('refuser'); egal('« Refuser » n’écrit rien en ligne et ferme la carte', [ecrits(a), await a.voir()], [[], '']);

  // Pannes : la carte reste, on peut réessayer
  let panne = true; a = app({ panne: (t, op) => panne && op === 'insert' }); await a.voir(); await a.repondre('ajouter');
  vrai('note refusée par le réseau : la carte reste', /data-suggestion="ajouter"/.test(await a.voir())); vrai('… et c’est dit', /pas pu/.test(a.toasts[0]));
  panne = false; await a.repondre('ajouter'); egal('… le deuxième essai réussit', [a.notes.length, await a.voir()], [1, '']);
  a = app({ panne: (t, op) => op === 'lire' }); await a.voir(); await a.repondre('ajouter');
  egal('notes illisibles : rien d’écrit, et la liste sera relue', [ecrits(a), a.env.S.notesLabo], [[], null]);
  // Déjà accepté sur un autre appareil : pas de deuxième note
  a = app({ notes: [{ id: 'z', texte: `Exercice : Les longs roulés\n${M.EXERCICES[1].texte}`, cree_le: new Date().toISOString() }] }); await a.voir(); await a.repondre('ajouter'); egal('déjà dans mes notes : pas de double', [ecrits(a), await a.voir()], [[], '']);
  // Sans compte en ligne : les notes de l'appareil sont gardées
  a = app({ mode: 'local', uid: null, mem: { 'fanion.notesLabo': JSON.stringify([{ id: 'v', texte: 'Ma vieille note', etiquettes: [] }]) } }); await a.voir(); await a.repondre('ajouter');
  egal('mode local : l’ancienne note reste', JSON.parse(a.mem['fanion.notesLabo']).map(n => n.texte.split('\n')[0]), ['Exercice : Les longs roulés', 'Ma vieille note']);

  // L'interrupteur
  a = app(); await a.voir(); await a.toucher('data-sug-active', { sugActive: 'non' });
  egal('coupée : aucune carte', await a.voir(), ''); vrai('coupée : le Réglage le montre', /data-sug-active="non" aria-pressed="true"/.test(a.suggestionReglage()));
  egal('coupée : mes chiffres ne sont même pas lus', await (async () => { const b = app({ mem: a.mem }); b.env.lireStats = async () => { throw new Error('lu'); }; const r = await b.voir(); return [r, b.env.S.sugStats === undefined]; })(), ['', true]);
  vrai('un autre compte sur le même appareil garde son choix', /Les longs roulés/.test(await app({ mem: a.mem, uid: 'u2' }).voir()));
  await a.toucher('data-sug-active', { sugActive: 'oui' }); vrai('réactivée : la carte revient', /Les longs roulés/.test(await a.voir()));

  // Le défi passe avant ; jamais deux cartes, ni une carte qui saute pendant que le défi se charge
  a = app({ defi: { ref: 'a', refDate: T, trous: 18, doubles: 6, cible18: 5, cible9: 2, cree: T, etat: 'ouvert' } }); h = await a.voir();
  egal('un défi ouvert : le défi seul', [/Défi de Samuel/.test(h), /Suggestion de/.test(h)], [true, false]);
  a = app(); a.env.S.defi = undefined; egal('le défi se charge : rien encore', a.carteDefi(P3), '');
  a = app({ labo: false }); egal('invité : ni carte ni réglage', [await a.voir(), a.suggestionReglage()], ['', '']);
  // Jamais d'invitation, de présence, d'envoi ni d'IA dans ce code
  egal('aucun envoi, aucune présence, aucune IA dans le code', /fetch|rpc|invit\w*\(|presence_maj|confEcrire|Push|sms|\/api\//i.test((lire('suggestion.js') + lire('suggestion-moteur.js')).replace(/^\s*\/\/.*$/gm, '')), false);
  console.log(ko ? `${ko} échec(s), ${ok} réussis.` : `${ok} essais réussis.`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
