  // =====================================================================
  // Animations dont Samuel est le personnage, en grand dans le décor (demande de Francois, 10 décembre 2026).
  // Cachées tant que Francois ne les a pas acceptées dans la console : voir aApprouver et leconVue (apprendre.js).
  // Aperçu : ?apercu=regle-balle-eraflee et ?apercu=regle-quel-fer
  // =====================================================================
  // L'autre joueur : le golfeur au polo orange de l'image de groupe, seul
  const AS_AUTRE = (x, h = 170) => `<ellipse cx="${x + h * .21}" cy="${AS_SOL - 3}" rx="34" ry="6" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><svg x="${x}" y="${AS_SOL - h * .97}" width="${h * 225 / 580}" height="${h}" viewBox="625 20 225 580"><clipPath id="as-autre"><path d="M673 20H850V600H625V520L662 335Z"/></clipPath><g clip-path="url(#as-autre)"><image href="personnages/samuel-quatuor.webp" width="900" height="600"/></g></svg>`;
  const AS_FOND = AN_COTE(`<path d="M0 150 C60 118 120 140 180 128 S310 112 400 138 V152 H0Z" fill="#8bb46c" opacity=".8"/>${[[18, 134, 15], [44, 140, 12], [372, 130, 16]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#an-arbre-g)"/>`).join('')}<ellipse cx="205" cy="160" rx="52" ry="6" fill="#9ccb72"/>${AN_DRAPEAU(205, 159, 34, 15)}`);
  // La balle vue de près, dans une loupe ; etat : 'eraflee' ou 'fendue'
  const AS_BALLE = (etat, r = 34, debut = 0) => `<circle r="${r}" fill="url(#an-balle-g)" stroke="#8d9488" stroke-width="1.5"/>${[[-.5, -.35], [0, -.55], [.5, -.35], [-.65, .1], [-.2, -.1], [.25, -.1], [.65, .1], [-.4, .45], [.05, .35], [.45, .5]].map(([x, y]) => `<circle cx="${x * r}" cy="${y * r}" r="${r * .09}" fill="#d3d6ca"/>`).join('')}<g opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}${etat === 'fendue'
    ? `<path d="M${-r * .25} ${-r * .95} L${r * .08} ${-r * .4} L${-r * .16} ${-r * .05} L${r * .16} ${r * .4} L0 ${r * .97}" fill="none" stroke="#1b211d" stroke-width="${r * .13}" stroke-linejoin="round"/>`
    : etat === 'eraflee' ? `<g stroke="#8b8f86" stroke-width="${r * .07}" stroke-linecap="round"><path d="M${-r * .15} ${-r * .3}L${r * .5} ${-r * .55}M${-r * .05} ${-r * .12}L${r * .6} ${-r * .33}M${r * .1} ${r * .02}L${r * .55} ${-r * .12}"/></g>` : ''}</g>`;
  const AS_LOUPE = (x, y, r, svg, coul = '#fff') => `<circle cx="${x + 2}" cy="${y + 4}" r="${r}" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#9ccb72" stroke="${coul}" stroke-width="5"/><g transform="translate(${x} ${y})">${svg}</g>`;
  const AS_OK = (x, y, debut = 0) => `<g opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}<circle cx="${x}" cy="${y}" r="13" fill="#2D562B" stroke="#fff" stroke-width="2"/><path d="M${x - 6} ${y}l4 5 8-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const AS_BULLE = (x, y, l, t, pointe) => `<path d="M${pointe} ${y + 30}l8 20 14-20z" fill="#fff" stroke="#22402a" stroke-width="2"/><rect x="${x}" y="${y}" width="${l}" height="34" rx="14" fill="#fff" stroke="#22402a" stroke-width="2"/><path d="M${pointe + 2} ${y + 33}h18" stroke="#fff" stroke-width="5"/><text x="${x + l / 2}" y="${y + 23}" text-anchor="middle" font-family="var(--body)" font-size="16" font-weight="700" fill="#22402a">${t}</text>`;
  const AS_X = (x, y, t, debut) => `<g opacity="0" stroke="#c8372d" stroke-width="6" stroke-linecap="round"><set attributeName="opacity" to="1" begin="${debut}s"/><path d="M${x - t} ${y - t * .6}L${x + t} ${y + t * .6}M${x + t} ${y - t * .6}L${x - t} ${y + t * .6}"/></g>`;

  // Le trait entre la vraie balle, aux pieds de Samuel, et la loupe qui la montre de près
  const AS_LIEN = (x, y) => `<path d="M${x} ${y} L238 156" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" opacity=".9"/>`;

  // Contenu retiré le 10 décembre 2026 (demande de Francois : on recommence). Copie : docs/contenu-retire-2026-12-10/
  // Les règles qui ont une animation
  REGLES_CANADA.forEach((r, i) => { if (r.anim) ANIMS_REGLES[i] = { titre: r.titre, vue: '0 0 400 230', ...r.anim }; });
