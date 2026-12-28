---
name: skins-retro
description: Matières et décors rétro de la cabine Christmas Photobooth, en Canvas 2D (bois laqué, rideau de velours, laiton, enseigne rétroéclairée, carreaux gạch bông, cadre de musée, dentelle, papier déchiré ou dentelé, dahlia, guirlande, couronne). À utiliser dès qu'on dessine la cabine, l'accueil, le viseur, la machine d'impression, un cadre de photo, un papier ou un élément de Noël.
---

# Skins rétro

`scripts/skins.js` contient toutes les matières, sans dépendance. Elles ont été rendues et contrôlées. Ne les remplace pas par des dégradés CSS génériques, des emojis ou des images trouvées en ligne.

**Point de départ visuel validé : [references/accueil.html](references/accueil.html).** Lance `npx serve .` à la racine et ouvre-le avant de coder l'accueil. Porte-le en composants React, ne repars pas de zéro. Le résultat final doit être au moins aussi beau.

## Catalogue

| Fonction | Donne | Réglages utiles |
|---|---|---|
| `laque(ctx, w, h)` | Bois laqué vert, veines et reflet de vernis | `base`, `seed`, `lumiere` |
| `moulure(ctx, x, y, w, h)` | Panneau en creux, éclairé par la droite | `e` épaisseur, `force` |
| `rideau(ctx, w, h)` | Velours plissé, calculé au pixel | `ouvert` 0 à 1, `couleur`, `plis`, `res` |
| `laiton`, `vis`, `fente` | Plaque, vis, fente d'où sort la bande | `rayon` |
| `enseigne(ctx, x, y, w, h, texte)` | Papier rétroéclairé, texte ajusté à la largeur | `taille` |
| `gachBong(taille)` puis `sol(…, tuile)` | Carreau de ciment, puis sol en perspective | couleurs `a b c d`, `rang`, `fuite` |
| `cadreMusee(ctx, w, h)` | Cadre sculpté, perles, dahlias aux angles | `e` épaisseur, `teinte` |
| `dentelle(ctx, w, h)` | Bord de dentelle ajouré, transparent au centre | `e`, `couleur` |
| `bordDechire`, `bordDentele` | `Path2D` à passer à `papier` ou à `clip()` | `rugosite`, `pas`, `creux`, `seed` |
| `papier(ctx, w, h)` | Papier ancien avec fibres et ombre | `contour`, `teinte`, `age` |
| `dahlia(ctx, R)` | Emblème et déclencheur | `ferme` 0 à 1, `couleur` |
| `guirlande`, `couronne` | Noël | `par`, `fleche`, `eclat(n)` pour scintiller |
| `tuileGrain()` | Grain de la page, en `soft-light` à 0,45 | `force` |

## Règles

- **Trois calques pour la cabine** : derrière (caisse, intérieur, sol), rideau, devant (moulures, enseigne, guirlandes). Seul le rideau se redessine pendant l'animation.
- **Cuire ce qui ne bouge pas.** Dessine une fois à la taille d'affichage × `devicePixelRatio` (maximum 2), puis garde le bitmap. Jamais de matière recalculée à chaque image, sauf le rideau.
- Le rideau s'ouvre en se **tassant** : anime `ouvert` de 0 à 0,92 en 950 ms avec une fin ralentie. Pas de translation d'un bloc. Passe `res: .5` pendant l'animation, puis redessine une fois à `res: 1`.
- La lumière vient **de la droite et du haut**, comme dans *Argenteuil*. Ombres au sol vers la gauche. Une matière éclairée de l'autre côté casse tout.
- Aucun noir pur, aucun blanc pur en grande surface.
- Le déclencheur garde une taille tactile fixe (anneau de laiton de 72 px au moins) : seule la fleur se referme à l'intérieur.
- Pour une nouvelle matière : même signature, même graine reproductible, même direction de lumière, et une capture à côté des autres avant de l'accepter.
- Noël reste élégant : guirlande chaude, couronne de sapin, dahlias rouges. Pas de rouge et vert criards, pas de père Noël, pas de flocons en emoji. L'habillage se retire avec un seul réglage `SAISON`.

## Le Tết (`SAISON = 'tet'`, l'habillage en cours)

`references/accueil.html` et la règle ci-dessus décrivent la cabine de Noël. Au Tết, partir de :

- `src/lib/skins/tet.ts` : `TEINTES` (les couleurs de la cabine), `lampion`, `panneauMai`.
- `src/lib/skins/fleurs.ts` : `fleur`, `bouton`, `feuille`, `petale`, `branche` (`seed`, `fleurs`, `ampleur`, `taille`, `epais`).
- Palette : son `#B3321F`, hồng điều `#A3281E`, đào `#E58A9B`, mai `#F0B92E`, papier điệp `#F4EBD6`, laque cánh gián `#4A241A`, lá dong `#4F6B3A`, chàm `#2C4460`.
- Vietnamien, pas chinois : aucun caractère chinois, aucun dragon, aucun nœud chinois. Lampions de Hội An, papiers du nord, laque.
- Pétales sans encoche : une encoche au bout en fait une fleur de cerisier japonais.
- Pas de vert sapin avec du rouge en grandes surfaces : on retombe sur Noël.
- Peu d'éléments. Le vide autour fait partie du dessin.
- Regarder chaque dessin sur `/dev/catalogue`.
