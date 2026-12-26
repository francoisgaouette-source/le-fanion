/* Pelland — application (interface, voix, base de données). */
(function () {
  'use strict';
  if (window.PELLAND_FRAMED) return; // l'app tourne dans le cadre iPhone (ordinateur)
  const L = window.PellandLogic;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Adresse d'image qu'on peut afficher (sécurité, 23 décembre 2026) : https: sans guillemets, < > ni espaces, ou une image data:
  // (les photos prises dans l'app). Sinon '' : pas d'image. Le résultat passe quand même par esc() dans le HTML.
  const imageSure = u => { const s = String(u == null ? '' : u).trim();
    return (s.length < 2000 && /^https:\/\/[^\s"'<>`\\]+$/i.test(s)) || /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(s) ? s : ''; };
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  };