# Comment fonctionne le code

À lire avant de modifier le site. Ce document décrit l'état du 28 décembre 2026. Pour ce qui est fait, décidé ou à faire, voir [SUIVI.md](SUIVI.md).

## En bref

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind 4, Zustand, zod, next-intl. Toutes les pages sont statiques. Deux routes s'exécutent côté serveur : `/api/avis`, qui transmet un avis par courriel, et `/api/duo`, qui garde sept jours les photos chiffrées du mode à distance. Il n'y a ni compte, ni base de données, ni brouillon : les photos vivent dans la mémoire de l'onglet, et un rechargement repart de l'accueil. La langue, le son et le lien d'une photo à distance en attente sont gardés sur l'appareil.

## Où modifier quoi

| Pour changer | Aller dans |
| --- | --- |
| un texte de l'interface | `src/messages/{vi,fr,en}.json`, mêmes clés dans les trois |
| les questions fréquentes, la présentation de l'auteur | `src/contenu/questions.json`, `auteur.json` |
| le nom du site, les liens, la saison (`SAISON`) | `src/config.ts` |
| ce que la saison propose : stickers, motifs, matières | `RAYONS` dans `silhouettes.ts`, `CHOIX` dans `motifs.ts` et `matieres.ts` |
| les teintes de la cabine et de la machine | `TEINTES` dans `src/lib/skins/tet.ts` |
| les fleurs de pêcher et d'abricotier | `src/lib/skins/fleurs.ts` |
| les dates du Tết | `TET` dans `src/lib/scene/legende.ts` |
| couleurs, tailles, rayons | `src/app/tokens.css` |
| boutons, panneaux, passages, préchargement | `src/app/globals.css` |
| l'écart entre deux photos | `RYTHME` dans `src/lib/audio/tempo.ts` |
| le passage de la chanson | `src/lib/audio/carte.json`, puis `pnpm extrait` |
| une pellicule | `src/lib/film/presets.json` |
| un cadre de bande | `src/lib/scene/cadres-tet.ts` ; ceux de Noël dans `cadres.ts` |
| un sticker | `src/lib/scene/silhouettes.ts` |
| un motif, une matière de fond | `src/lib/scene/motifs.ts`, `matieres.ts` |
| la composition proposée au départ | `creerScene`, `ASSORTIMENTS` et `garnir` dans `src/lib/scene/creer.ts` |
| les poses proposées | `src/features/capture/poses.ts` |
| un tableau | `src/lib/paintings/index.ts`, `scripts/tableaux.mjs`, `CREDITS.md` |
| la durée du préchargement | les constantes en haut de `src/components/Prelude.tsx` |
| les réseaux proposés au partage, le format de chacun | `USAGES` dans `src/features/finish/Partager.tsx` |
| la durée de vie d'un lien à distance | `JOURS` dans `src/lib/distance/lien.ts` |
| la vidéo montrée au survol du crédit | `public/credit/portfolio.mp4` et `portfolio.webp` |

## Les saisons

`SAISON`, dans `src/config.ts`, vaut `'tet'` ou `'noel'`. Un seul mot change le nom du site, la cabine, les cadres, les stickers, les fonds, la légende, le tableau de l'accueil, les pétales et le préchargement. Les couleurs CSS qui en dépendent sont dans `tokens.css`, sous `data-saison`. Un assortiment (`creer.ts`) porte un ornement, des silhouettes, un fond et un cadre : « Đổi kiểu » passe au suivant et laisse ce que la personne a choisi elle-même.

- Tout le catalogue reste dans le code, et le schéma accepte les identifiants des deux saisons. Les listes en `_VUS` ou `_VUES` disent ce que les panneaux montrent.
- Une donnée sans `saison` sert toute l'année.
- Au Tết, `garnirTet` pose un ornement et deux silhouettes au plus. Une silhouette qui n'a pas la place d'être vue en grand n'est pas posée. Si un rameau est redessiné, mettre à jour la table `RAMEAUX`, qui dit où sont ses fleurs.
- `/dev/catalogue?quoi=cadres|compositions|ornements|stickers|motifs|matieres` montre tout en grand.
- Après un changement de saison : régénérer l'image de partage (`scripts/partage.mjs`). `icon.svg` est fixe, et des tests citent des noms du Tết.

## Les étapes

`src/lib/etapes.ts` contient une petite machine à états : `home → booth → review → print → decorate → finish`. L'adresse ne change jamais. Chaque étape est une entrée de l'historique, donc le bouton retour du téléphone recule d'une étape. L'impression fait exception : elle remplace l'entrée courante, car y revenir n'aurait pas de sens.

- `aller(vers)` avance. Les passages permis sont dans `SUITES`.
- Le mouvement entre deux étapes utilise les View Transitions du navigateur, vers l'élément marqué `data-foyer`. Entre l'accueil et la cabine, c'est la cabine elle-même qui fait le zoom.
- `quandParti(f)` repousse un dessin lourd jusqu'à ce que le mouvement soit lancé. À utiliser pour tout ce qui dessine à l'arrivée sur un écran.
- Le mieux reste de ne rien dessiner à l'arrivée : voir « Préparer l'écran suivant ».

`src/features/Experience.tsx` est le composant racine. Il monte l'écran de l'étape en cours, tient la caméra, lit le lien cadeau et renvoie à l'accueil s'il manque des photos.

## Préparer l'écran suivant

La première fois qu'on ouvrait un écran ou qu'on changeait de format, tout se dessinait pendant le mouvement. La deuxième fois, tout était déjà prêt. Le site fait donc le travail de la première fois à l'avance, pendant que rien ne bouge.

- `lib/avance.ts` : `enAvance` déroule une liste de petits travaux, un par un, et s'arrête dès qu'un doigt se pose, qu'un passage commence ou que la machine imprime. Un travail lourd s'écrit comme un générateur (`function*`) dont chaque `yield` rend la main.
- `features/decorate/prevoir.ts` : `usePrevoirAtelier`, sur la planche et la machine, compose la décoration entière et ses vignettes. `usePrevoirExport`, dans l'atelier, prépare les onglets pas encore ouverts, puis les photos à la taille du fichier.
- `features/finish/images.ts` : le magasin des images finies, une par format. L'écran final et la feuille de partage y prennent les leurs, et fabriquent les autres formats en avance.
- `lib/encoder.ts` : l'encodage JPEG se fait dans un *worker*, donc sans arrêter la page.

Ajouter un élément à une composition ne demande rien de plus : il passe par `drawScene`, que ces travaux appellent. Ajouter un écran lourd demande de prévoir son contenu depuis l'écran précédent.

## Où vit l'état

| Magasin | Contenu | Gardé sur l'appareil |
| --- | --- | --- |
| `lib/studio.ts` | la séance : photos, format, pellicule, modèles, mode | non |
| `lib/deco.ts` | la composition et son historique, la sélection | non |
| `lib/etapes.ts` | l'étape | non |
| `lib/fonds.ts` | les images de fond importées, six au plus | non |
| `lib/cadeau.ts` | le cadeau lu dans l'adresse | non |
| `lib/preferences.ts` | langue, son, tableau de l'accueil | langue et son seulement |
| `lib/distance/duo.ts` | la photo à distance : le côté, le rôle, le lien | oui, sans les photos |

## Le préchargement

`src/components/Prelude.tsx`, présent dans le HTML avant tout script. Quatre portraits sortent des cases d'une bande photo, en CSS pur. Autour, deux rameaux et un lampion au Tết, trois anges musiciens à Noël.

Il s'efface quand le tableau et la cabine sont peints **et** que la scène a joué (2,3 s, ou 0,8 s si la personne a réduit les animations). Si les personnages ne chargent pas, il cesse de les attendre après 3 s. Quoi qu'il arrive, il part au bout de 7 s. Un appui l'écourte dès que la page est prête. Il ne se montre qu'une fois par chargement du site.

`node scripts/decoupes.mjs` refait les découpes, sur Mac seulement. Si le compilateur Swift refuse le SDK par défaut, indiquer une version antérieure avec la variable `SDK`.

## La cabine et la caméra

`features/booth/` dessine la cabine en canvas (`dessin.ts`), calcule sa place (`geometrie.ts`) et fait l'avancée jusqu'au viseur. `features/capture/camera.ts` ouvre la caméra et range chaque erreur dans une des cinq catégories connues. Chacune a son message et une issue, l'import en dernier recours. `cameraSuivante` passe de l'avant à l'arrière sur un téléphone, ou à la webcam suivante sur un ordinateur.

Une photo est un canvas brut, **sans pellicule**. Elle est développée au moment d'être montrée, ce qui permet de changer de film plus tard.

## La séance

- `lib/audio/tempo.ts` : fonctions pures. `calendrier` place les photos sur un début ou un milieu de mesure, au plus près de l'écart visé (3,3 s, jamais moins de 2,8). Avec le morceau actuel, cela donne 3,33 s.
- `features/capture/seance.ts` : `planMusique` et `planLibre` préparent les instants, `jouer` les exécute. **L'horloge audio est la seule horloge**, aucun `setTimeout` ne décide d'une photo. Sans audio, l'horloge du navigateur la remplace.
- `priorite.photo` fige le viseur juste avant chaque photo, pour que le déclenchement parte à l'heure.
- `lib/audio/pistes.ts` cherche l'extrait, puis le morceau entier, puis se contente d'un métronome.
- `lib/audio/paroles.ts` lit les paroles si le fichier existait à la construction. Un vers qui commence moins de 1,5 s avant la fin n'est pas affiché.
- `lib/audio/bruitages.ts` fabrique tous les bruits, sans fichier.

## Les pellicules

`lib/film/film.ts` développe une photo en WebGL2, avec un seul contexte pour tout le site. `repli.ts` refait le même calcul sans carte graphique : **une modification du shader se reporte dans les deux**, un test compare leurs hautes lumières.

Le grain vient d'une graine tirée de l'identifiant de la photo : même photo, même grain, du viseur à l'export. `tirage` garde les photos développées à quelques largeurs fixes, dans une limite de mémoire. `tirageVoisin` rend une version approchante à montrer en attendant la bonne.

## La composition

Une composition est un objet `Scene`, décrit et validé dans `lib/scene/schema.ts`. Elle est sérialisable, et ses positions vont de 0 à 1, jamais en pixels.

- `drawScene` (`dessiner.ts`) est la **seule** fonction qui dessine une composition, à l'écran comme à l'export. Tout nouvel élément passe par elle, sinon l'image enregistrée ne ressemble plus à l'écran.
- `lib/deco.ts` modifie la scène. `modifier(f, cle)` compte une étape d'annulation ; une même `cle` regroupe une rafale, comme une frappe ou un curseur.
- `disposition.ts` place les bandes, et délimite les visages et les légendes que les stickers posés automatiquement doivent éviter.
- `formats.ts` : quatre formats, chacun en hauteur, en largeur, et parfois en carré.
- `ressources.ts` prépare les images. Ce qui manque encore est sauté au dessin, puis ajouté.

### Ce qui rend les gestes fluides

Dessiner toute la composition prend plusieurs centaines de millisecondes dans le moteur de Safari. `features/decorate/Toile.tsx` l'évite ainsi :

1. À la sélection, trois calques se préparent : ce qui est derrière l'élément, l'élément et son ombre, ce qui est devant.
2. Pendant le geste ou la molette, seule la position des calques change, en CSS. **Aucun dessin.** Un test compte les appels et échoue au premier.
3. Au relâchement, la scène est modifiée une fois, donc une seule étape d'annulation, puis redessinée.
4. Un quart de tour, une flèche ou une annulation fait glisser la bande par le même moyen.

Le papier des cadres est gardé par paliers de taille, les photos par largeur, et les vignettes des panneaux une fois pour toutes. Ce qui n'est pas prêt est montré dans une version voisine, puis affiné image par image.

### La taille de l'écran

`lib/ecran.ts` mesure une boîte cachée haute de `100svh`, jamais `innerHeight`. Sur iPhone, `innerHeight` perd la hauteur du clavier et Safari ne prévient pas quand le clavier se referme : la composition restait minuscule.

### Les panneaux

`Panneaux.tsx` et `Vignettes.tsx`. Sur téléphone, un seul rayon est ouvert et ses dessins tiennent sur une rangée. Sur ordinateur, le panneau est à côté de la toile.

## L'impression et la fin

`features/print/Machine.tsx` fait sortir les bandes. Son et image suivent les mêmes repères, donnés par `impression` dans les bruitages.

`features/finish/Fin.tsx` prépare les fichiers **avant** l'appui : Safari refuse d'ouvrir le partage si le geste a expiré. `Vue.tsx` superpose les formats et passe de l'un à l'autre en fondu, sans que rien d'autre ne bouge. Sur iPhone, l'enregistrement passe par le menu du système, pour que l'image arrive dans Photos.

`Partager.tsx` propose trois usages, chacun avec son format : story (9:16), message (le format choisi), publication (4:5). Sur téléphone, l'appui ouvre le menu du système avec le bon fichier. Un site ne peut pas ouvrir lui-même la story d'Instagram avec l'image dedans, seules les applications y ont droit. Sur ordinateur, l'image est copiée, puis on choisit où la coller.

## Le lien cadeau

`lib/cadeau.ts`. Tout est dans la partie de l'adresse qui suit `#t=`, que les navigateurs n'envoient pas au serveur. À la lecture, le contenu est considéré comme hostile : au moindre écart, la cabine normale s'ouvre.

## La photo à distance

Deux personnes éloignées font la même séance, chacune une moitié de l'image.

1. La première choisit son côté et prend ses photos : `Cabine` et `Studio` ne gardent que sa moitié.
2. `lib/distance/paquet.ts` réunit les moitiés et les réglages dans un paquet, chiffré dans le navigateur (AES-GCM). Le serveur le range, et le lien est créé : `#d=<identifiant>.<clé>`. La clé est après le `#`, elle n'arrive donc jamais au serveur.
3. La seconde ouvre le lien, voit l'autre moitié dans son viseur (`MoitieEnFace.tsx`) et complète. `moities.ts` recolle les deux.
4. À l'impression, les photos réunies repartent chiffrées. La page de la première les reçoit (`Retour.tsx`), tout de suite si elle est ouverte, sinon à sa prochaine visite.

`/api/duo/[id]/[part]` n'accepte que les envois venus du site : 4,2 Mo au plus, vingt par heure et par adresse IP. Une moitié envoyée ne se remplace pas. `depot.ts` écrit dans un magasin privé Vercel Blob qui efface après sept jours, ou dans un dossier temporaire quand le site tourne sur un ordinateur. En ligne et sans magasin, la route répond 503 et la personne lit que le lien n'a pas pu être créé.

## Les fenêtres et les pastilles

`components/Feuille.tsx` est la fenêtre commune. `components/Pilules.tsx` fait glisser deux pastilles dans une rangée ou une liste : l'une suit le curseur ou le clavier, l'autre se pose sur ce qui est choisi. Un élément y entre avec `data-pilule`, qui vaut `"oui"` s'il est choisi. Elle sert aux onglets de l'aide et de la décoration, aux questions et aux formats.

`components/Molette.tsx` est le seul curseur du site : une règle qui glisse sous une aiguille fixe, avec un `input range` invisible pour le clavier et les lecteurs d'écran. L'aimant et le double appui visent `origine`, qui n'est pas toujours zéro.

La densité des toiles vient de `densite()`, dans `lib/image.ts` : 3 au plus, 2 au-delà de 4 millions de pixels. Pour réduire une image de plus de moitié, passer par `reduite()` : Safari saute des pixels et laisse des escaliers, même avec `imageSmoothingQuality = 'high'`.

**Le timelapse** (`lib/timelapse/`). Pendant la séance, `clips.ts` garde dix petites images par seconde, encodées dans un worker et rangées par identifiant de photo ; une image en retard est sautée, la photo passe avant. `video.ts` dessine la composition deux fois, cases noires puis blanches (`aplat` dans `Ressources`) : la différence donne la part de photo à chaque pixel. Chaque image du film ne redessine donc que les photos. `mediabunny` l'encode en mp4 avec l'encodeur du navigateur, chargé seulement à ce moment.

`components/Credit.tsx` montre une courte vidéo du portfolio quand le curseur passe sur le nom. Elle ne se charge que là où il y a un curseur, une fois la page tranquille.

## Les langues

Le vietnamien est inclus dans la page, les deux autres langues se chargent à la demande (`lib/i18n/Langues.tsx`). Les données dessinées portent un `nom` dans l'ordre `[vi, fr, en]`, celui de `LANGUES`. La légende écrite automatiquement suit la langue tant que personne ne l'a réécrite.

Deux tests veillent : `messages.test.ts` refuse un caractère vietnamien dans les textes français et anglais, `langues.spec.ts` parcourt le site de l'accueil à la fin dans ces deux langues.

## Les tests

| Suite | Contenu |
| --- | --- |
| `tests/unit/` | 16 fichiers Vitest : calculs, schémas, textes |
| `tests/e2e/` | 12 fichiers Playwright, sur ordinateur (1440 × 900) et téléphone (390 × 844) |
| `panneau.spec.ts` | joué aussi avec le moteur de Safari |
| `seance.spec.ts`, test `@rythme` | mesure le retard de chaque photo. Toujours seul |
| `son.spec.ts` | sauté si la musique n'est pas sur l'ordinateur |

La caméra est simulée par Chrome. GitHub lance le style, la construction, les types et les tests unitaires à chaque push, mais pas Playwright.

Les tests s'appuient sur des attributs du HTML : `data-etape`, `data-composition`, `data-fini`, `data-resultat`, entre autres. En retirer un casse des parcours.

## Les scripts

| Script | Rôle |
| --- | --- |
| `captures*.mjs` | captures des écrans aux tailles de contrôle, dans `captures/` (hors de Git). Le site doit tourner sur le port 3217 |
| `planche-captures.mjs` | assemble plusieurs captures côte à côte |
| `tableaux.mjs` | télécharge et décline les tableaux |
| `decoupes.mjs`, `detoure.swift` | personnages du préchargement |
| `extrait.mjs` | extrait musical (macOS) |
| `prelude-tet.mjs` | rameaux et lampion du préchargement, tirés des dessins du site |
| `partage.mjs` | image d'aperçu du site dans les messageries |

Les pages `/dev`, `/dev/film`, `/dev/tempo` et `/dev/catalogue` montrent les boutons, les pellicules sur dix tons de peau, l'outil de tempo, et les dessins de la saison. Elles n'existent pas en production.
