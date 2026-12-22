---
name: deco-stickers
description: Stickers découpés dans les tableaux de Monet et Renoir, outil ciseaux, gestes tactiles, sélection, placement automatique et export de la composition. À utiliser pour la page de décoration, les stickers, le glisser, pincer et tourner, les cadres de bande et le rendu final.
---

# Déco et stickers

- `scripts/stickers.js` : `decouper`, `simplifier`, `contourLisse`, `poser`, `toucher`, `geste`, `semer`. Fonctions pures.
- `scripts/decoupes.json` : quinze découpes prêtes, contour en coordonnées relatives. `pixels` donne la taille réelle dans un tableau de 2576 px de large.

## Découper dans un tableau

```js
const bitmap = decouper(tableau, decoupe.contour, { taille: 460 });   // bord blanc compris, sans ombre
poser(ctx, bitmap, { x: .3, y: .2, largeur: .18, rotation: -.2 }, W, H); // ombre toujours vers le bas
```

- Pars de l'image d'origine en pleine résolution. N'agrandis pas une découpe au-delà de 2,5 fois ses `pixels` : le couple, la promeneuse et les petits dahlias restent petits.
- Outil ciseaux : points du doigt, `simplifier(points, 3)`, contour fermé, `decouper`. Refuse un tracé de moins de 24 px, avec un message, jamais en silence.

## Composer

- Une composition est un objet sérialisable, dessiné par **une seule** fonction `drawScene`, à l'écran et à l'export. Aucun élément DOM par-dessus, sauf la poignée de sélection.
- Positions de 0 à 1, tailles en part de la largeur. Aucun pixel dans l'état.
- Pendant un geste, redessine un calque fixe (tout sauf l'élément saisi) et l'élément. C'est ce qui tient 60 images par seconde avec 40 stickers.

## Gestes

- Pointer Events, `touch-action: none` sur la toile seulement, `setPointerCapture`.
- Reprends un nouveau `depart` à chaque fois qu'un doigt se pose ou se lève, sinon l'élément saute.
- Un geste vaut une étape d'annulation, pas une par mouvement.
- `toucher` agrandit la zone des petits stickers à 44 px.

## Placement automatique

`semer(ids, { graine, nombre, protegees })` évite les rectangles protégés et respecte les trois tailles. Passe **tous les visages** dans `protegees`. Un sticker sur un œil ruine la photo.

## Avant de valider un cadre ou une composition

Regarde-le avec une vraie photo, en 1080 × 1920, puis en vignette de 160 px. S'il n'est pas beau aux deux tailles, il ne sort pas.
