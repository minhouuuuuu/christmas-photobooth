# Journal des changements

Du plus récent au plus ancien. Sauf date indiquée, tout date du 22 décembre 2026, version « avant Noël » du projet. L'état actuel, les mesures et les points ouverts sont dans [docs/SUIVI.md](docs/SUIVI.md).

## Musique du Tết (29 décembre 2026)

**Ajouté**
- La séance suit « Như Hoa Mùa Xuân » : 128 BPM, huit poses, une toutes les 3,75 s, dès le refrain. Pas encore en ligne, les droits restent à confirmer.

## Sans musique, pour l'instant (29 décembre 2026)

**Retiré**
- Le morceau, ses paroles et le choix de la musique, car la chanson parle de Noël. La séance garde ses huit poses, une toutes les quatre secondes, avec les bruits de l'appareil. Un réglage, `MUSIQUE` dans `src/config.ts`, remet tout.

## Le Tết (28 décembre 2026)

**Changé**
- Le site passe de Noël au Tết et s'appelle « Tết Photobooth ». Les bandes comptent les jours jusqu'au 6 février 2027, puis disent « Mùng 1 Tết Đinh Mùi ».
- Cabine en laque brune, rideau rouge, branche de pêcher, lampions de Hội An, panneau d'abricotier. L'accueil s'ouvre sur un verger en fleurs de Pissarro, avec quelques pétales qui tombent.
- Bien moins de stickers : un ornement et deux silhouettes au plus au départ, au lieu d'une guirlande et huit stickers. Le catalogue passe de 65 à une vingtaine, en trois rayons.
- Le préchargement remplace les anges par des rameaux et un lampion, sur un fond de laque rouge.
- « Đổi kiểu » change aussi le fond et le cadre, tant qu'on n'en a pas choisi d'autres : quatre styles bien distincts.

**Corrigé**
- Un sticker supprimé ne revient plus quand on change de format, de sens ou de disposition.

**Ajouté**
- Six cadres : cành đào, cành mai, bánh chưng, bao lì xì, tranh Đông Hồ, câu đối đỏ.
- Quatre matières, six motifs, trois tableaux de fleurs en CC0, trois ornements en couleur, neuf silhouettes.
- Noël reste dans le code : un mot à changer dans `src/config.ts`.

## Vidéo de la séance (23 décembre 2026)

**Ajouté**
- Un timelapse, comme dans les vraies cabines : la bande se remplit case par case, chacune rejoue les secondes avant sa photo, puis se fige. Il se choisit en haut de l'écran final, dans les trois formats, et s'enregistre ou se partage en mp4.
- Il se fabrique dans le navigateur, sans son. Rien ne part sur le réseau. Pas de vidéo pour les photos importées ni pour les photos à distance.

## Netteté sur iPhone, police unique, molette (23 décembre 2026)

**Changé**
- Les réglages de pellicule, le zoom du cadrage et l'opacité des photos modèles se font sur une molette graduée, comme sur un appareil photo. Elle a de l'élan, s'arrête sur la valeur d'origine, et un double appui y ramène.
- Un réglage modifié affiche sa valeur sous son nom, à la place d'un point bleu.
- « Choisi » se dit d'une seule façon sur tout le site, à l'encre. Le bleu ne sert plus qu'aux liens et au focus.
- Une seule police, San Francisco, prise dans le système. Le choix de police des textes ajoutés disparaît. Les anciennes compositions s'ouvrent toujours.

**Corrigé**
- Stickers en escalier, à l'écran et dans l'image enregistrée : Safari les réduisait d'un seul coup.
- Cabine, bandes et textes flous sur les écrans à densité 3, où tout était dessiné à densité 2.
- Grain de l'accueil en pavés de trois pixels.

## Photo à distance, partage par usage, premier passage fluide (23 décembre 2026)

**Ajouté**
- « Chụp chung từ xa » : deux personnes éloignées font la même photo, chacune une moitié. La première envoie un lien, la seconde voit l'autre moitié dans son viseur et complète. Les photos réunies arrivent des deux côtés. Elles sont chiffrées dans le navigateur et s'effacent au bout de sept jours.
- Partage en story, en message ou en publication : l'image prend le bon format à chaque fois. Sur téléphone, le menu du système s'ouvre avec le fichier. Sur ordinateur, on choisit ensuite où la coller.
- Bouton pour passer de la caméra avant à la caméra arrière, à la place de la lumière.
- Au survol de « Nguyen Minh », une petite fenêtre montre le portfolio en vidéo.
- Une pastille suit le curseur dans l'aide, les questions, les onglets de décoration et les formats.

**Changé**
- Fenêtre « Hỏi đáp » plus grande, onglets plus grands. Les volets glissent, et une réponse se découvre au lieu d'apparaître d'un coup.
- Textes vietnamiens réécrits comme on parle, questions et présentation comprises. « Người làm » devient « Về Minh ».
- Sur l'écran final, un format chasse l'autre en fondu, et le panneau ne bouge plus.

**Corrigé**
- Le premier passage vers la décoration ou vers l'écran final, et le premier changement de format, se figeaient. Leur contenu se prépare maintenant à l'avance.
- Sur iPhone, ajouter un texte laissait la composition minuscule et le panneau au milieu de la page.

| Temps perdu en images figées, premier passage | Safari avant | Safari après | Chrome avant | Chrome après |
| --- | --- | --- | --- | --- |
| Machine vers décoration | 1204 ms | 131 ms | 800 ms | 231 ms |
| Décoration vers écran final | 606 ms | 223 ms | 678 ms | 71 ms |
| Premier passage en 9:16 | 643 ms | 45 ms | 799 ms | 0 ms |
| Premier passage en carré | 368 ms | 50 ms | 432 ms | 0 ms |

Mesuré à 1440 × 900 sur un Mac, avec le moteur de Safari et avec Chrome. Dans les deux premières lignes, l'essentiel de ce qui reste tombe après le mouvement, quand l'écran est immobile.

## Rotation sans attente, langues, rythme et préchargement (23 décembre 2026)

**Ajouté**
- Préchargement animé : quatre portraits de la Renaissance sortent des cases d'une bande photo, éclair après éclair, et trois anges musiciens arrivent de derrière. Un appui l'écourte. Sans animations si la personne les a réduites. Les cinq œuvres sont en CC0 et créditées, sur le site aussi.
- Documentation : `CLAUDE.md` comme point d'entrée, `docs/ARCHITECTURE.md` et `docs/SUIVI.md`.

**Changé**
- 3,3 secondes entre deux photos en musique, au lieu de 4,5 environ. Les photos tombent sur un début ou un milieu de mesure. La photo prise s'affiche une seconde.
- Les quarts de tour, les flèches et l'annulation font glisser la bande au lieu de la faire sauter.

**Corrigé**
- Tourner, agrandir ou glisser une bande suivait le doigt avec un fort retard : la composition entière était redessinée à chaque image. Seuls des calques bougent maintenant, et la toile se redessine au relâchement.
- En français et en anglais, les cadres, les pellicules et l'exemple d'écriture gardaient leur nom vietnamien. La légende automatique suit aussi la langue. Un test parcourt tout le site dans les deux langues.
- Un vers qui commençait juste avant la fin de la séance s'affichait sans qu'on ait le temps de le lire.

| Temps par image en tournant une bande, moteur de Safari sur Mac | Avant | Après |
| --- | --- | --- |
| Médiane | 298 ms | 17 ms |
| Pire image | 471 ms | 20 ms |

## Décoration sur téléphone : panneau refait, gestes sans attente

**Changé**
- « Màu phim » : les pellicules sur une seule ligne, les réglages juste en dessous. Un seul curseur à la fois, celui du réglage choisi. Un point marque ceux qu'on a modifiés.
- « Nền » et « Sticker » : des rayons, puis une seule rangée de dessins. Le format et la disposition sont dessinés et tiennent sur une ligne. Le panneau garde la même hauteur d'un onglet à l'autre, sans vide en dessous.
- Le fond de l'onglet choisi glisse jusqu'au suivant. Ce qui est choisi se place au milieu de sa rangée.
- Derrière la barre de Safari, la page a la couleur de la feuille du bas : plus de bande sombre.
- Décompte plus rapide : 3, 2, 1 sur les temps de la musique, environ une demi-seconde par chiffre au lieu d'une seconde. Le temps entre deux poses ne change pas, il suit les paroles. Sans musique, le minuteur est à trois secondes par défaut au lieu de cinq, et la photo s'affiche une seconde.

**Corrigé**
- Sur iPhone, les cases de « Nền » étaient séparées par de grands vides.
- Changer le sens des photos figeait l'écran, comme revenir sur l'onglet « Khung ». Les photos développées, le papier des bandes et les vignettes sont maintenant gardés, et les autres sens se préparent pendant que rien ne bouge. L'ancienne composition passe à la nouvelle en fondu.
- Changer de pellicule ne bloque plus : les photos se développent une par une.
- Passages entre les étapes : la peinture et ce qui est posé dessus sont deux images séparées, que le téléphone déplace sans rien repeindre.

| Plus long arrêt de l'image, moteur de Safari sur Mac | Avant | Après |
| --- | --- | --- |
| Changer le sens des photos | 218 ms | 19 ms |
| Revenir sur « Khung » | 245 ms | 19 ms |

## Passages entre les étapes et préchargement

**Mise en ligne**
- Un push sur GitHub ne publie plus le site : la version construite là-bas n'avait ni musique ni paroles.

**Ajouté**
- Chaque étape prolonge le zoom de l'entrée dans la cabine : on avance dans l'écran quitté, qui grossit vers son sujet puis s'efface, et le suivant attend derrière. Le bouton retour fait le mouvement inverse. Les navigateurs sans passage animé gardent un fondu, et le mouvement est retiré si la personne a réduit les animations.
- Préchargement : une petite bande photo se révèle, case par case, tant que le tableau, la cabine et la vitrine ne sont pas peints. Une seconde au moins, sept au plus.

**Changé**
- L'écran final montre tout de suite la composition, pendant que l'image à enregistrer se prépare.
- Les dessins lourds attendent que le mouvement soit parti, pour ne pas le figer sur un téléphone lent.
- Importer huit photos modèles prenait une dizaine de secondes sur un appareil lent, contre un peu plus d'une maintenant : le viseur se fige pendant la lecture.

## Ordre des photos, cadrage, photos modèles et paroles

**Ajouté**
- Glisser une photo pour changer l'ordre, au doigt, à la souris ou avec les flèches. Dans une bande, les autres se poussent ; d'une bande à l'autre, les deux s'échangent.
- Sens de la bande dans la décoration : en hauteur, en largeur ou en carré. La bande se saisit aussi comme un sticker, pour la déplacer, la tourner ou l'agrandir.
- Cadrage des images de fond importées : glisser, pincer, zoomer, tourner, centrer. Il s'ouvre dès l'import, puis d'un appui sur la case choisie. Les photos utilisent le même outil.
- « Ảnh mẫu » dans la cabine : une photo modèle par pose, en transparence dans le viseur, avec opacité réglable. Pendant le 3-2-1 elle s'efface presque, et reste nette dans une petite carte. Elle n'entre pas dans la photo et ne quitte pas l'appareil.
- Paroles au rythme de la chanson, si `public/audio/paroles.lrc` est présent. Le fichier reste hors du dépôt.
- À la première visite, une photo se soulève et glisse un peu pour montrer qu'on peut la déplacer.

**Changé**
- Écran des photos : deux boutons, plus de phrase. Avant l'impression automatique, le bouton « In ảnh » se remplit pendant 8 s ; toucher l'écran l'arrête.
- Écran final : les options sont au-dessus des boutons, sans crédit ni phrase sur la vie privée. Sur ordinateur, l'image et les réglages sont côte à côte.
- Moins d'explications partout : séance, avis, lien cadeau, nouvelle séance.
- Au téléphone, le décompte est au-dessus du viseur, près de l'objectif, et ne couvre plus un visage.
- « Chụp lại từ đầu » demande confirmation dans le bouton lui-même tant que rien n'est enregistré. Un double appui n'efface rien.
- Au téléphone, la légende prend toute la ligne pendant qu'on l'écrit.
- Sur iPhone, « Lưu ảnh » ouvre le menu du système : l'image va dans Photos et non dans Fichiers.
- Seuls les dos où un mot est écrit sont enregistrés.
- Stickers de Noël en premier, et plus deux fois le même côte à côte.
- Sur un motif ou une image, la mention « Christmas Photobooth » est posée sur une étiquette de papier.
- Refaire ou déplacer une photo ne fait plus perdre la décoration.

**Corrigé**
- Une bande déplacée ou tournée passait sous l'autre, sans moyen de la ramener. La dernière touchée reste devant.
- La poignée d'une bande agrandie pouvait sortir de l'image. Elle change de coin pour rester accessible.
- Changer d'onglet gardait la barre d'outils de la bande.
- Bande tenue en main : « Đóng » et « Xem mặt trước » étaient illisibles, et se superposaient aux boutons du dessous.
- Revenir à l'accueil effaçait les photos non enregistrées.
- Sur ordinateur, les formats de l'onglet « Nền » défilaient de côté et sortaient du panneau.
- « Lưu rồi chụp tiếp » effaçait les photos même si l'image n'était pas encore prête.
- Cadre « Len đan » au format six cases : la légende se perdait dans les mailles claires.

## Stickers, fonds, boutons et avis

**Ajouté**
- 65 stickers en silhouette, dessinés pour ce site : fleurs, cœurs, nœuds, dentelle, animaux, pinces, Noël, Vietnam. Une seule couleur par sticker, choisie dans une palette ou accordée toute seule au fond. « Đổi kiểu » passe par quatre assortiments. Ils remplacent les découpes de tableaux.
- 22 motifs (vichy, nœuds, pois, damiers, carreaux de ciment…), 9 matières, 13 couleurs unies.
- Huit tableaux du Met : Sisley, Pissarro, Van Gogh, Manet, Hokusai. « Đổi nền » les montre tous et change le décor dès qu'on touche une case.
- Son propre fond, derrière la cabine comme dans la décoration. L'image reste dans l'onglet.
- Questions fréquentes, présentation de l'auteur, formulaire d'avis par Instagram, et par courriel si une clé Resend est définie.
- Un guide de poses « Bạn thân », pour les amis.
- Deux agents dans `.claude/agents/` : un regard Gen Z vietnamien, et un rédacteur pour les questions et la présentation.

**Changé**
- Boutons, onglets, panneaux et feuilles redessinés. Le bouton est une plaque émaillée avec un filet gravé à l'intérieur du bord. Il répond dès que le doigt se pose, et le survol n'existe plus au doigt, où il restait collé. Cette forme arrondie remplace la règle « rayon de 8 px » du skill `ui-propre` ; les photos et le papier gardent leurs angles droits.
- Sur téléphone, les fenêtres montent du bas et se ferment en les tirant.
- Vocabulaire vietnamien revu après la relecture Gen Z.
- La machine démarre toute seule après 8 s au lieu de 3.
- « Chụp lượt mới » demande avant d'effacer des photos qui ne sont pas enregistrées.

**Corrigé**
- Une peau claire sortait jaune et sans relief : le rouge arrivait à 255. Les hautes lumières sont maintenant adoucies en gardant leur teinte. « Đà Lạt sớm » verdissait les visages, elle est un peu réchauffée.
- Arrêter la séance effaçait les photos prises.
- Un cadre blanc vide apparaissait un instant au début de la séance.
- Sur ordinateur, sans musique, le déclencheur sortait de l'écran.
- La mention « Christmas Photobooth » était illisible sur un fond clair.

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
