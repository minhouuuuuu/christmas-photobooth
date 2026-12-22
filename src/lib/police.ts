/** Nom réel d'une police next/font, utilisable dans un canvas. */
export const famille = (v: '--police-titre' | '--police-enseigne' | '--police-tampon' | '--police-ui') =>
  getComputedStyle(document.documentElement).getPropertyValue(v).split(',')[0].trim().replace(/^["']|["']$/g, '');
