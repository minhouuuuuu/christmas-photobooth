# Tết Photobooth

Un photobooth gratuit dans le navigateur, installé dans quinze tableaux, de Monet à Hokusai. On tire le rideau, on prend huit poses en musique, deux bandes tombent de la machine, puis on les décore. Pensé d'abord pour le téléphone, en vietnamien, français et anglais. En ce moment, il est décoré pour le Tết, le nouvel an vietnamien.

Il n'y a ni compte ni base de données : **les photos restent sur l'appareil**. Une seule exception, choisie par la personne : la photo à deux, à distance. Ses photos passent alors par un lien, chiffrées, et s'effacent au bout de sept jours. Le serveur ne peut pas les lire. Il ne reçoit rien d'autre, sauf un avis quand quelqu'un en écrit un et appuie sur envoyer.

![Accueil : la cabine du Tết devant un verger en fleurs de Pissarro](docs/accueil.webp)

![Décoration : deux bandes sur papier rouge, avec un rameau de pêcher](docs/deco.webp)

## Le parcours

1. **Cabine** : le rideau s'ouvre et on entre jusqu'au viseur. Sans caméra, on peut importer ses photos, HEIC compris.
2. **Séance** : huit poses calées sur la musique, une toutes les 3,3 secondes, ou sans musique (trois formats, minuteur réglable). Dix pellicules au choix, visibles en direct. Si on arrête en cours de route, ou si on revient à l'accueil, les photos prises restent. On peut importer une photo modèle par pose : elle apparaît en transparence dans le viseur, jamais sur la photo.
3. **Planche** : les photos sont déjà dans leurs bandes. On les glisse pour changer l'ordre, on touche une photo pour la refaire ou la recadrer.
4. **Impression** : les deux bandes sortent de la machine, une pour soi, une pour l'autre.
5. **Décoration** : cadres du Tết, une vingtaine de stickers choisis dont on choisit la couleur, textes, message au dos. Les photos se rangent en hauteur, en largeur ou en carré, et la bande elle-même se déplace et se tourne. Côté fonds : 12 motifs, 6 matières, 15 tableaux, des couleurs unies, ou sa propre image, qu'on recadre, zoome et tourne.
6. **Fin** : enregistrer l'image ou la partager. Sur iPhone, « Lưu ảnh » passe par le menu du système, pour que l'image arrive dans Photos. « Chia sẻ » propose story, message ou publication, et donne à l'image le format qui convient. Sur téléphone, le menu de partage l'envoie à Instagram, Zalo, Messenger ou TikTok. Sur ordinateur, elle est copiée, et il reste à la coller sur le réseau choisi.

### À deux, à distance

« Chụp chung từ xa », sur l'accueil, est fait pour deux personnes qui ne sont pas au même endroit. La première choisit son côté, prend ses photos sur une moitié de l'image et envoie un lien. La seconde voit cette moitié dans son viseur et complète. Les photos réunies arrivent des deux côtés, avec le même lien, pendant sept jours.

### Offrir une cabine

« Tặng bạn bè », en haut à gauche de l'accueil, fabrique un lien. La personne qui l'ouvre trouve son prénom sur l'enseigne, le tableau choisi et un mot écrit au dos de sa première bande.

Tout est contenu dans la partie de l'adresse qui suit `#t=`, que les navigateurs n'envoient jamais au serveur. En contrepartie, **quiconque a le lien peut lire le message**. Un lien abîmé ouvre simplement la cabine normale.

### Questions, auteur, avis

« Hỏi đáp », sur l'accueil, ouvre une feuille à trois onglets : les questions fréquentes, une présentation de l'auteur, et un formulaire d'avis. Les deux premiers existent aussi en page seule, à l'adresse `/gioi-thieu`. Les textes sont dans `src/contenu/`.

## Démarrer

Il faut Node 22 ou plus, et pnpm.

```bash
pnpm install
pnpm dev
```

La caméra ne fonctionne qu'en HTTPS ou sur `localhost`. Pour essayer sur un téléphone, il faut donc une adresse en HTTPS.

### La saison

`SAISON`, dans `src/config.ts`, vaut `'tet'` ou `'noel'`. Ce mot change le nom du site, la cabine, la légende imprimée, et ce qui est proposé en cadres, stickers et fonds. Les deux habillages restent dans le code. Le nom du site est aussi écrit en toutes lettres dans `src/contenu/questions.json`, `src/app/opengraph-image.alt.txt` et l'image de partage : un test signale l'oubli pour les questions.

En saison du Tết, la légende compte les soixante derniers jours, puis les trois premiers de l'année lunaire. Les dates sont dans `src/lib/scene/legende.ts`, jusqu'en 2036.

### La musique

`MUSIQUE`, dans `src/config.ts`, l'allume ou l'éteint. Le site en ligne ne joue le morceau que si `DROITS_CONFIRMES` vaut `true` dans `src/lib/audio/pistes.ts` et si l'extrait n'est plus écarté par `.vercelignore`.

Le morceau n'est pas dans le dépôt. Sans lui, la séance fonctionne avec un battement à la place. Pour l'ajouter, sur macOS :

1. Déposer le fichier dans `public/audio/`, et écrire son nom dans `source`, dans `src/lib/audio/carte.json`.
2. Régler le passage dans le même fichier : tempo, premier temps, début et durée. La page `/dev/tempo` aide à trouver le tempo à l'oreille.
3. Lancer `pnpm extrait`, qui crée `public/audio/extrait.m4a`.

L'extrait est lui aussi ignoré par Git.

### Les paroles

Elles s'affichent au rythme de la chanson pendant la séance, si le fichier `public/audio/paroles.lrc` existe au moment de la construction. Sans lui, la séance annonce la pose suivante. C'est un fichier texte au format LRC, avec un instant par ligne, compté depuis le début du morceau complet :

```
[01:12.74]premier vers chanté dans l'extrait
[01:16.20]vers suivant
[01:20.00]
```

Une ligne vide efface le texte. Mieux vaut un quart de seconde d'avance sur la voix, le temps de lire. `[offset:+500]` avance toutes les paroles d'une demi-seconde. Ce fichier est ignoré par Git comme la musique : les paroles ont leurs propres droits, distincts de ceux de l'enregistrement.

### Les avis par courriel

Sans réglage, le formulaire copie le message et ouvre la conversation Instagram de l'auteur. Pour recevoir aussi les avis par courriel :

1. Créer un compte sur [Resend](https://resend.com) avec l'adresse qui doit recevoir les avis, puis une clé d'API. Sans domaine vérifié, Resend n'accepte d'écrire qu'à l'adresse du compte, ce qui suffit ici.
2. Définir ces variables dans Vercel (ou dans `.env.local`, ignoré par Git), puis reconstruire le site : la présence du bouton « envoyer » se décide à la construction.

| Variable | Rôle |
| --- | --- |
| `RESEND_API_KEY` | clé d'API Resend |
| `AVIS_EMAIL` | adresse qui reçoit les avis. Elle ne figure nulle part dans le code ni dans les pages |
| `AVIS_EXPEDITEUR` | facultatif, expéditeur sur un domaine vérifié |

La route `/api/avis` n'accepte que les envois venus du site, cinq par heure et par adresse IP, et ne garde rien.

### Les photos à distance

En local, rien à régler : les photos chiffrées dorment dans un dossier temporaire. En ligne, il faut un magasin privé Vercel Blob, créé une fois depuis le dossier du projet :

```bash
pnpm dlx vercel blob create-store photobooth-duo --access private
```

La commande ajoute elle-même les variables au projet. Il faut ensuite remettre le site en ligne. Le forfait gratuit a des limites mensuelles, décrites sur la [page des tarifs](https://vercel.com/docs/vercel-blob/usage-and-pricing). Au-delà, le magasin se bloque sans rien facturer, et seule la photo à distance s'arrête.

## Commandes

| Commande | Rôle |
| --- | --- |
| `pnpm dev`, `pnpm build`, `pnpm start` | développer, construire, servir |
| `pnpm lint`, `pnpm types`, `pnpm test` | style, types, tests unitaires (Vitest) |
| `pnpm e2e` | tests Playwright avec caméra simulée. Lancer `pnpm build` avant |
| `pnpm tableaux` | télécharge les tableaux du Met et régénère les images optimisées |
| `pnpm extrait` | coupe et encode l'extrait musical (macOS) |
| `node scripts/decoupes.mjs` | redécoupe les personnages du préchargement (macOS) |

Les tests marqués `@rythme` mesurent le retard des déclenchements. Ils tournent seuls, car une machine chargée fausse la mesure.

## Mise en ligne

Le site est déployé sur Vercel depuis un ordinateur où l'extrait musical est présent :

```bash
pnpm dlx vercel deploy --prod
```

`.vercelignore` retient le morceau entier. Il retient aussi l'extrait et les paroles tant que la musique est retirée du site.

Un push sur GitHub ne publie rien : `vercel.json` coupe les déploiements automatiques, qui mettraient en ligne une version sans musique. Le site ne change donc que par la commande ci-dessus.

`node scripts/partage.mjs` régénère l'image montrée quand on colle l'adresse du site dans une messagerie.

## Organisation

```
src/
  app/            page unique, présentation, crédits, envoi des avis, dépôt des photos à distance, styles. /dev : pages de contrôle, absentes en production
  components/     boutons, feuilles, tuiles, tableau, choix du fond, préchargement
  features/
    booth/        la cabine : dessin, géométrie, zoom d'entrée
    capture/      caméra, séance, guide de poses, déclencheur
    review/       planche et import
    print/        la machine et la chute des bandes
    decorate/     la toile, les gestes, les panneaux
    finish/       export et partage
    dedication/   le formulaire du lien cadeau
    distance/     la photo à deux, chacun chez soi
    about/        questions, auteur, avis
  contenu/        textes des questions et de la présentation
  lib/
    audio/        horloge, tempo, bruitages
    film/         pellicules en WebGL2, avec repli sans carte graphique
    paintings/    tableaux et cadrages
    scene/        schéma, dessin, silhouettes, motifs, matières, cadres, gestes, historique
    skins/        bois, velours, laiton, papier, dessinés en canvas
    distance/     chiffrement, lien, moitiés, dépôt
    avance.ts     prépare l'écran suivant pendant que rien ne bouge
    cadeau.ts     encodage et validation du lien
    avis.ts       validation et mise en forme d'un avis
  messages/       vi, fr, en
tests/            unitaires et de bout en bout
scripts/          préparation des images et du son, captures d'écran
docs/             fonctionnement du code, suivi du projet
```

Quatre choix expliquent le reste :

- **Une seule adresse.** Les étapes sont une petite machine à états reliée à l'historique : le bouton retour du téléphone recule d'une étape. Le mouvement entre deux étapes utilise les View Transitions du navigateur (`src/lib/etapes.ts`).
- **L'horloge audio commande tout.** Décompte, déclenchements et chute des bandes suivent les mêmes repères.
- **Une seule fonction dessine une composition**, `drawScene`, à l'écran comme à l'export. Les positions vont de 0 à 1, jamais en pixels.
- **Le hasard a une graine.** La même photo garde le même grain, et la même composition redonne la même image.

## Deux relecteurs

`.claude/agents/` contient deux agents pour Claude Code :

- `regard-genz` regarde les captures comme une étudiante vietnamienne de 21 ans sur son téléphone, et dit ce qui bloque, ce qui vieillit et ce qui sonne faux.
- `faq-portfolio` tient à jour les questions et la présentation. Il n'affirme que ce qui se lit dans le code ou sur le portfolio.

## Pour aller plus loin

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) : comment fonctionne le code, et où modifier quoi.
- [docs/SUIVI.md](docs/SUIVI.md) : où en est le projet, les décisions prises, ce qui reste à faire ou à vérifier.
- [CHANGELOG.md](CHANGELOG.md) : ce qui a changé, étape par étape.
- [CREDITS.md](CREDITS.md) : tableaux et bibliothèques.

Fait par [Nguyen Minh](https://nguyen-minh.dev).
