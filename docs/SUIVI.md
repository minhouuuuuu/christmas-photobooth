# Suivi du projet

L'état du projet, à lire en début de séance et à mettre à jour avant de la terminer. Le détail des changements est dans [CHANGELOG.md](../CHANGELOG.md), le fonctionnement du code dans [ARCHITECTURE.md](ARCHITECTURE.md).

**Dernière mise à jour : 28 décembre 2026.**

## Où on en est

Le parcours est complet, de l'accueil au partage, dans les trois langues.

| | Version |
| --- | --- |
| Dernier travail terminé et testé | lot 13 du tableau ci-dessous |
| En ligne et sur GitHub | lot 13, commit `56c0399`, mis en ligne le 29 décembre 2026, sans musique |
| À faire ensuite | essai sur un vrai iPhone (voir les points ouverts) |

## Ce qui a été fait

| Lot | Sujet | Commits |
| --- | --- | --- |
| 1 | Fondations : projet, polices, langues, tableaux, étapes, audio | `aa18258` |
| 2 | Cabine : accueil, rideau, zoom jusqu'au viseur, erreurs de caméra | `419aee5` |
| 3 | Séance en musique, dix pellicules, planche, impression | `6c8b02a`, `628fb59`, `8a6390d` |
| 4 | Décoration et écran de fin | `987c800`, `5401396` |
| 5 | Lien cadeau, partage sur les réseaux, première mise en ligne | `4e19143`, `e5e093f` |
| 6 | Stickers en silhouette, fonds, boutons, avis, questions, présentation, agents. Ordre des photos, cadrage, photos modèles, paroles | `3716209`, `5731086`, `8c8cc7f`, `cf988d3` |
| 7 | Passages animés entre les étapes, premier préchargement, fin de la publication automatique | `0c85aa9`, `b372dfc` |
| 8 | Décoration sur téléphone refaite, décompte plus rapide | `46cbcff`, `32d962c`, `cc4bf82`, `0cd0633` |
| 9 | Rotation sans attente, langues complètes, 3,3 s entre deux photos, préchargement de la Renaissance, documentation | `959ddf3`, `1247102`, `de57ede`, `475d62b` et suivants |
| 10 | Premier passage fluide, clavier de l'iPhone, changement de caméra, aide agrandie, partage par usage, photo à distance, aperçu du portfolio, textes vietnamiens | `60e3c48`, `b1bc7b4`, `f0ffae8`, `49f9201`, `8391eea`, `8e46493` |
| 11 | Netteté sur iPhone, une seule police, molette graduée, un seul style pour ce qui est choisi | `de6920d` |
| 12 | Vidéo de la séance en accéléré | `3140e83` |
| 13 | Le Tết : cabine, cadres, fonds, tableaux, beaucoup moins de stickers | `5bdb050`, `ff51192` |

## Décisions, et pourquoi

Une décision reste valable jusqu'à ce que Minh en change. Quand elle contredit `MEGA_PROMPT.md` ou un skill, c'est elle qui compte.

**Séance**
- 3,3 s entre deux photos. L'écart a été de 4,5 s, jugé trop lent. Le décompte 3, 2, 1 suit les temps de la musique, environ une demi-seconde par chiffre.
- La musique commence au premier couplet, et l'usage du morceau est confirmé par Minh depuis le 22 décembre 2026.
- Pas de slogan dans la cabine.
- Pas de bouton de lumière. À sa place, on change de caméra.
- La photo à distance se fait à deux, chacun une moitié. La première personne ne voit pas l'autre en direct : elle envoie un lien, l'autre complète quand elle veut.
- « Chụp lượt mới », sur l'écran final, ramène dans la cabine, pas à l'accueil.

- Le timelapse montre la composition finie qui se remplit, pas un film plein cadre : c'est ce que donnent les vraies cabines, et il garde les stickers et le film choisis. Il est muet, la musique du site n'ayant pas à partir dans un fichier.

**Décoration**
- Peu de stickers, demandé par Minh le 28 décembre 2026 : au départ, un ornement et deux silhouettes au plus, et une vingtaine au catalogue. Sans place pour être vu en grand, un sticker n'est pas posé.
- Stickers en silhouette d'une seule couleur, sauf les ornements. Les découpes de tableaux du début ne plaisaient pas.
- Sur téléphone, une seule rangée par sujet, et les réglages juste sous les pellicules.
- Peu de grain par défaut : trop de bruit au premier essai.

**Saison**
- Le Tết remplace Noël depuis le 28 décembre 2026. Noël est gardé dans le code, pour l'an prochain.
- Un Tết vietnamien, pas un nouvel an chinois : pêcher et abricotier, bánh chưng, lampions de Hội An, papier điều, chèvre (dê) pour Đinh Mùi. Pas de caractères chinois, pas de dragon.
- Pas de vert sapin et de rouge ensemble en grand : c'est ce qui faisait Noël.

**Interface**
- Une seule police, celle d'Apple, partout, enseigne et légendes comprises. Sa licence interdit de l'héberger : le site prend celle du système, donc Roboto ou Segoe UI hors des appareils Apple.
- Les réglages passent par une molette graduée (`components/Molette.tsx`). Le trait avec un bouton rond et le point bleu ont été jugés laids. Pas de curseur natif visible.
- Ce qui est choisi est à l'encre : anneau de 2 px autour d'une image, fond clair dans une rangée, filet sous un mot. Le bleu reste aux liens et au focus.
- Le moins d'explications possible : pas de phrase sous les titres, deux boutons sur la planche.
- Boutons arrondis à filet gravé, à la place du rayon de 8 px demandé par le skill `ui-propre`. Les photos et le papier gardent leurs angles droits.
- Le vietnamien s'écrit comme on parle. Les premières versions sonnaient traduites. À éviter : « trang » comme sujet, « người ấy », « người làm », qui veut aussi dire employé de maison.
- Les textes restent écrits à la main dans les trois langues. DeepL a été proposé et n'est pas nécessaire : tout est fixe, et une traduction automatique ramènerait le ton qu'on vient d'enlever.
- Une pastille suit le curseur partout où l'on choisit dans une rangée ou une liste.
- Partager demande d'abord l'usage : story, message ou publication. Un site ne peut pas ouvrir lui-même la story d'Instagram avec l'image dedans, le menu du téléphone s'en charge.
- Pas de crédit sur l'écran final. Les options y sont au-dessus des boutons.
- Le préchargement s'inspire du mouvement d'un site choisi par Minh (Shopify Editions, hiver 2026), sans rien en reprendre. Les œuvres viennent de la National Gallery of Art, en CC0.

**Vie privée et droits**
- Aucune photo, aucun prénom, aucun message ne part sur le réseau, sauf avec la photo à distance. Celle-ci passe par le serveur parce qu'un lien ne peut pas contenir huit photos. Elle est chiffrée dans le navigateur, la clé reste dans le lien, et tout s'efface au bout de sept jours. Un test surveille les requêtes.
- La musique et les paroles restent hors du dépôt, qui est public.
- Un push ne publie plus le site : la version construite depuis GitHub n'avait ni musique ni paroles, et remplaçait la bonne.

## Mesures

Prises le 23 décembre 2026 sur un Mac, avec le lot 12 pour les trois premières lignes et le lot 11 pour la quatrième. Le premier passage date du lot 10, celui de la rotation du lot 9.

| Mesure | Résultat | Limite |
| --- | --- | --- |
| Tests unitaires | 188 passent | tous |
| Parcours Playwright | 119 passent, 8 sautés car sans objet pour l'écran testé | tous |
| Retard maximal d'une photo en musique | 19,3 ms | 50 ms |
| Pixels différents entre l'écran et l'export, téléphone | 0,09 % | 1 % |
| Requêtes contenant une photo, un prénom ou un message, hors photo à distance | 0 | 0 |

| Temps perdu en images figées, premier passage | Safari avant | Safari après | Chrome avant | Chrome après |
| --- | --- | --- | --- | --- |
| Machine vers décoration | 1204 ms | 131 ms | 800 ms | 231 ms |
| Décoration vers écran final | 606 ms | 223 ms | 678 ms | 71 ms |
| Premier passage en 9:16 | 643 ms | 45 ms | 799 ms | 0 ms |
| Premier passage en carré | 368 ms | 50 ms | 432 ms | 0 ms |

| Temps par image en tournant une bande par sa poignée | Avant | Après |
| --- | --- | --- |
| Moteur de Safari, médiane | 298 ms | 17 ms |
| Moteur de Safari, pire image | 471 ms | 20 ms |
| Chrome, pire image | 769 ms | 18 ms |

## Points ouverts

**Décisions ou actions de Minh**
- [ ] Photo à distance : le magasin privé `photobooth-duo` est créé et relié à la production, et le parcours à deux a été joué en ligne. Reste à vérifier, dans le tableau de bord Vercel, que les fichiers portent bien une date d'effacement à sept jours.
- [ ] Avis par courriel : créer une clé Resend et définir `RESEND_API_KEY` et `AVIS_EMAIL` dans Vercel (voir le README). En attendant, le formulaire passe par Instagram.
- [ ] Paroles affichées en ligne : elles ont leurs propres droits, distincts de ceux de l'enregistrement. Seul l'usage du morceau a été confirmé.

- [ ] Musique : « Như Hoa Mùa Xuân » remplace la chanson de Noël depuis le 29 décembre 2026, en local seulement. 128 BPM, départ au refrain (2 min 44). Restent les droits à confirmer et le calage à vérifier à l'oreille.
- [ ] Après les trois jours du Tết (8 février 2027), la légende redevient la date : décider de l'habillage suivant.

**À vérifier sur de vrais appareils**
- [ ] iPhone, lot 12 : fabriquer la vidéo, l'enregistrer dans Photos, la partager en story. Safari 16.4 au moins ; en dessous, le bouton n'apparaît pas.
- [ ] iPhone, lot 11 : netteté de l'accueil et des stickers, molette au doigt (élan, double appui, départ près du bord de l'écran), mémoire avec les toiles à densité 3.
- [ ] iPhone, lot 10 : fermer le clavier après avoir ajouté un texte, caméra avant et arrière, story et message Instagram depuis « Chia sẻ », photo à distance entre deux téléphones.
- [ ] iPhone : caméra, son avec l'interrupteur silencieux, partage, enregistrement dans Photos, cases de l'onglet « Nền », bande derrière la barre de Safari, fluidité de la rotation. Les tests utilisent le moteur de Safari sur un Mac, pas un téléphone.
- [ ] Navigateurs intégrés de Zalo, Messenger, Instagram et TikTok, avec un lien cadeau.
- [ ] Une vraie photo HEIC.
- [ ] Les pellicules sur plusieurs carnations, avec de vraies photos.

**Idées prévues, pas commencées**
- Impression en PDF, ciseaux pour découper ses propres stickers, brouillon gardé sur l'appareil.

## Tenir ce document à jour

À la fin de chaque lot :

1. Ajouter une ligne au tableau des lots, avec les commits.
2. Corriger « Où on en est ». Après une mise en ligne, changer aussi le commit en ligne.
3. Noter toute décision de Minh et sa raison. Si elle remplace une ancienne, modifier l'ancienne au lieu d'en ajouter une.
4. Cocher ou retirer les points réglés, ajouter les nouveaux.
5. Refaire les mesures touchées par le changement, et noter la date.
6. Écrire la section correspondante du CHANGELOG.

Le dépôt est public : aucune adresse e-mail, aucun détail personnel, aucune parole de chanson ici.
