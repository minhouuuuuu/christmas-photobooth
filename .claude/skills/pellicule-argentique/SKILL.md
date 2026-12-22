---
name: pellicule-argentique
description: Moteur de grain et de rendu argentique WebGL2 du photobooth, avec dix pellicules réglées (grain, halation, fuites de lumière, poussières, noirs relevés). À utiliser pour tout ce qui touche aux filtres photo, au viseur en direct, aux vignettes de filtres, à l'intensité du grain ou à l'export des photos.
---

# Pellicule argentique

- `scripts/film.frag` : le shader. Ne le réécris pas, ajuste les réglages.
- `scripts/presets.json` : les dix pellicules.
- `scripts/film.js` : `creerFilm(frag)`, puis `rendre()` et `copier()`.

Vérifié : même photo et même graine donnent le même pixel, et un export au double de la taille garde le même grain. Testé sur des photos d'objet et d'animal, **pas encore sur des visages** : c'est à faire en premier.

## Usage

```js
const film = await creerFilm(frag);                        // null sans WebGL2 : passer au repli
film.rendre(photo, presets['nang-san'], { largeur: 1056, hauteur: 792, graine: photoId, force: 1, grain: 1, exposition: 0, fuite: 1, poussiere: 1, miroir: true });
film.copier(ctx, x, y, w, h);                              // applique l'intensité, à appeler tout de suite
```

## Règles

- **Un seul contexte WebGL** pour le viseur, les vignettes et l'export. Le canvas est réutilisé : copie le résultat avant le rendu suivant.
- La graine vient de l'identifiant de la photo. Elle ne change jamais entre l'écran et l'export. Dans le viseur seulement, change-la 12 fois par seconde.
- Viseur : rends à 640 px de large sur mobile, 960 sur desktop, puis agrandis. Descends d'un palier si le rendu dépasse 24 ms. Jamais de grain en gros carrés : l'agrandissement doit être lissé.
- Vignettes : la première photo de l'utilisateur, 160 px, rendues une par une entre deux images.
- Pas de `ctx.filter` (support incomplet sur Safari).
- Sans WebGL2 : courbe et virage par table de correspondance, plus une tuile de grain, dans un worker.
- Peau : ni grise, ni orange, ni plastique. Contrôle au moins trois carnations, de jour, au néon et le soir. Si une pellicule échoue, baisse d'abord `split`, puis `saturation`.
- Nouvelle pellicule : elle doit être reconnaissable au premier coup d'œil à côté des dix autres. Sinon, elle ne sert à rien. Aucune marque de film dans les noms.
