# Journal des changements

Du plus récent au plus ancien. Tout ce qui suit date du 22 décembre 2026, version « avant Noël » du projet.

## Partage et mise en ligne

**Ajouté**
- « Chia sẻ » est toujours présent sur l'écran de fin. Sur téléphone, il ouvre le menu de partage du système avec l'image jointe.
- Sur ordinateur, aucun réseau n'accepte une image envoyée par un site. L'image est donc copiée, puis on choisit : Facebook, Messenger, Zalo, Threads, WhatsApp, X ou Instagram. Pour Instagram, qui demande un fichier, elle est enregistrée. Si la copie est refusée, on propose de l'enregistrer.
- Les liens vers les réseaux ne contiennent ni photo, ni texte, ni lien cadeau.
- L'adresse du site montre un aperçu avec image quand on la colle dans une messagerie.
- Mise en ligne sur Vercel, avec l'extrait musical et sans le morceau entier.

## Lien cadeau et documentation

**Ajouté**
- « Tặng bạn bè » sur l'accueil : prénom, mot, tableau et date facultative. L'enseigne du formulaire se met à jour pendant la saisie. On copie le lien, on le partage ou on l'essaie.
- À l'ouverture du lien : prénom sur l'enseigne, tableau choisi, date dans la légende et sur le tampon.
- Après l'impression, une note posée sur le bac annonce le mot. Elle ouvre le dos de la première bande, qu'on peut retourner et enregistrer.
- Dans la décoration, le mot est déjà au dos de la première bande et part avec l'export.
- `README.md`, `CHANGELOG.md`, `CREDITS.md`.

**Sécurité et vie privée**
- Tout est dans le fragment de l'adresse (`#t=`), que les navigateurs n'envoient pas au serveur. Rien n'est gardé sur l'appareil.
- Le contenu du lien est considéré comme hostile : longueurs limitées (24 et 280 caractères), tableau pris dans une liste fermée, date réelle, aucun champ en trop, aucun caractère caché. Au moindre écart, la cabine normale s'ouvre.
- Chaque règle de validation a été cassée volontairement pour vérifier qu'un test échoue. Deux ne faisaient échouer aucun test (taille du lien, UTF-8 invalide) : leurs tests ont été renforcés.

**Corrigé**
- Sur téléphone, les boutons de la bande tenue en main débordaient de l'écran.
- Un sticker posé automatiquement pouvait cacher la légende, donc le prénom d'un cadeau. Cette zone est maintenant protégée, comme les visages.

## Décoration (`987c800`)

**Ajouté**
- Après l'impression, « Trang trí » ouvre une composition déjà décorée : velours, guirlande, dahlias.
- Six cadres de Noël et un blanc, quinze stickers découpés dans les tableaux et trois dessinés, sept écritures, dix pellicules réglables.
- Fonds (tableaux, velours, laque, papier, couleurs), quatre formats d'image, plusieurs dispositions.
- Gestes : glisser, pincer, tourner, poignée unique, molette et clavier. Un geste vaut une étape d'annulation.
- Un message au dos de chaque bande.
- Écran de fin : enregistrer, partager si le navigateur sait partager des fichiers, signature et dos en option.

**Changé après essai**
- La musique démarre au premier couplet au lieu du passage choisi au départ. Tempo recalé à 108,25.
- Grain réduit sur les dix pellicules, et adouci sur les petites images, où il gardait toute sa force.
- La planche montre les photos dans leurs bandes au lieu d'une grille.
- « Chụp tiếp » ramène dans la cabine au lieu de l'accueil.

## Séance ralentie (`8a6390d`)

- Une pose toutes les 4,5 secondes environ, au lieu de 2,6 visées au départ. Cinq secondes par défaut sans musique.
- Le contour des listes ne reste plus après un choix à la souris. Il reste au clavier.
- Quinze stickers découpés dans les tableaux, 428 Ko au total.

## Séance, pellicules et impression (`6c8b02a`, `628fb59`)

**Ajouté**
- Séance de huit poses calée sur la musique, avec guide de poses dessiné, ou séance à son rythme.
- Dix pellicules en WebGL2, visibles en direct dans le viseur, avec un repli sans carte graphique.
- Planche : refaire une photo, échanger, recadrer.
- Import de photos, HEIC compris, avec un format adapté au nombre d'images.
- La machine : deux bandes sortent et tombent, son et image sur les mêmes repères.
- Pages de contrôle `/dev/tempo` et `/dev/film`.

**Corrigé**
- Des photos partaient jusqu'à 144 ms en retard sur une machine chargée. Le viseur se fige désormais un instant avant chaque déclenchement, pour laisser passer la photo.

## Cabine (`419aee5`)

- Accueil : la cabine devant un tableau, le rideau qui s'ouvre, l'avancée jusqu'au viseur.
- Chaque erreur de caméra a son message et une issue : réessayer, prendre une photo ou importer. Dans un navigateur intégré qui bloque la caméra, un bouton copie le lien.
- Mouvement réduit respecté.

## Fondations (`aa18258`)

- Next.js 16, React 19, TypeScript strict, Tailwind 4. Pages statiques, sans serveur.
- Couleurs et tailles en variables, polices vérifiées pour le vietnamien, trois langues.
- Quatre tableaux en trois tailles, AVIF et WebP.
- Intégration continue : style, construction, types, tests unitaires.

## État des tests

À la fin de ce journal : 95 tests unitaires et 49 parcours Playwright, sur écran d'ordinateur et de téléphone simulés.

| Mesure | Résultat | Limite fixée |
| --- | --- | --- |
| Retard maximal d'un déclenchement en musique | 19,1 ms | 50 ms |
| Pixels différents entre l'écran et l'export | 0,06 % | 1 % |
| Requêtes contenant une photo, un prénom ou un message | 0 | 0 |

## Pas encore vérifié

- Un vrai iPhone : caméra, son avec l'interrupteur silencieux, partage, enregistrement.
- Safari, sur ordinateur comme sur téléphone.
- Les navigateurs intégrés de Zalo, Messenger, Instagram et TikTok, y compris le passage du lien cadeau par ces applications.
- Une vraie photo HEIC.
- Le rendu des pellicules sur plusieurs carnations.

## Prévu ensuite

- Impression en PDF, vidéo de la séance, ciseaux pour découper ses propres stickers, historique des bandes, saison du Tết.
