/* Pelland — application (interface, voix, base de données). */
(function () {
  'use strict';
  if (window.PELLAND_FRAMED) return; // l'app tourne dans le cadre iPhone (ordinateur)
  const L = window.PellandLogic;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Visite guidée (?visite=1, bêta et essais locaux seulement) : tout vit en mémoire, et rien ne sort de la page
  const VISITE = /[?&]visite=1\b/.test(location.search) && /^beta\.|^localhost$/.test(location.hostname);
  if (VISITE) { const avant = window.fetch.bind(window);
    window.fetch = (x, o) => { const u = new URL(String((x && x.url) || x), location.href), m = ((o && o.method) || (x && x.method) || 'GET').toUpperCase();
      // Seuls les fichiers de l'app et le compte (qui es-tu ?) répondent
      return (u.origin === location.origin && m === 'GET' && !/\/api\//.test(u.pathname)) || u.hostname === 'wwakxuzuhmdmweluafiz.supabase.co' ? avant(x, o) : Promise.reject(new Error('Visite : aucun envoi')); }; }
  const memoire = new Map();
  const ls = VISITE ? { get(k, d) { return memoire.has(k) ? JSON.parse(memoire.get(k)) : d; }, set(k, v) { memoire.set(k, JSON.stringify(v)); } } : {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  };