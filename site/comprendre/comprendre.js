// « Comprendre en une minute » : schéma pas à pas et question pour vérifier. Même code pour le site et l’app.
(function () {
  function aller(pas, i) {
    var etapes = pas.querySelectorAll('.pas-etape'), n = etapes.length;
    pas.querySelectorAll('.calque').forEach(function (g) { var k = +g.getAttribute('data-i'); g.classList.toggle('actif', k === i); g.classList.toggle('vu', k < i); });
    etapes.forEach(function (e) { var k = +e.getAttribute('data-i'); e.classList.toggle('actif', k === i); e.classList.toggle('vue', k < i); });
    pas.querySelectorAll('.pas-points i').forEach(function (p, k) { p.classList.toggle('on', k === i); });
    var b = pas.querySelector('.pas-btn'); if (b) b.textContent = i >= n - 1 ? 'Recommencer' : 'Étape suivante';
    pas.setAttribute('data-cur', i);
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('.pas-btn, .pas-etape, .pas-quiz button') : null;
    if (!t) return;
    var quiz = t.closest('.pas-quiz');
    if (quiz) {
      var bonne = +quiz.getAttribute('data-bonne'), choisi = +t.getAttribute('data-i');
      quiz.querySelectorAll('button').forEach(function (x) { var k = +x.getAttribute('data-i'); x.classList.toggle('bon', k === bonne); x.classList.toggle('faux', k === choisi && k !== bonne); });
      var e = quiz.querySelector('.expl'); if (e) { e.hidden = false; e.setAttribute('data-texte', e.getAttribute('data-texte') || e.textContent); e.textContent = (choisi === bonne ? 'Exact ! ' : 'Pas tout à fait. ') + e.getAttribute('data-texte'); }
      return;
    }
    var pas = t.closest('.pas'); if (!pas) return;
    var n = pas.querySelectorAll('.pas-etape').length, cur = +(pas.getAttribute('data-cur') || 0);
    if (t.classList.contains('pas-btn')) aller(pas, cur >= n - 1 ? 0 : cur + 1); else aller(pas, +t.getAttribute('data-i'));
  });
})();
