# Christmas Photobooth

Un photobooth gratuit dans le navigateur, installé dans des tableaux de Monet et de Renoir. On tire le rideau, on prend huit poses en musique, deux bandes tombent de la machine, puis on les décore. Pensé d'abord pour le téléphone, en vietnamien, français et anglais.

Il n'y a ni compte, ni serveur, ni base de données : **aucune photo ne quitte l'appareil**.

![Accueil : la cabine devant un tableau de Monet](docs/accueil.webp)

![Décoration : deux bandes sur velours rouge, avec guirlande et dahlias](docs/deco.webp)

## Le parcours

1. **Cabine** : le rideau s'ouvre et on entre jusqu'au viseur. Sans caméra, on peut importer ses photos, HEIC compris.
2. **Séance** : huit poses calées sur la musique, ou à son rythme (trois formats, minuteur réglable). Dix pellicules au choix, visibles en direct.
3. **Planche** : les photos sont déjà dans leurs bandes. On peut refaire, échanger ou recadrer chacune.
4. **Impression** : les deux bandes sortent de la machine, une pour soi, une pour l'autre.
5. **Décoration** : cadres de Noël, stickers découpés dans les tableaux, textes, fonds, message au dos.
6. **Fin** : enregistrer l'image ou la partager. Sur téléphone, le menu de partage du système l'envoie directement à Instagram, Zalo, Messenger ou TikTok. Sur ordinateur, elle est copiée, et il reste à la coller sur le réseau choisi.

### Offrir une cabine

« Tặng bạn bè », en haut à gauche de l'accueil, fabrique un lien. La personne qui l'ouvre trouve son prénom sur l'enseigne, le tableau choisi et un mot écrit au dos de sa première bande.

Tout est contenu dans la partie de l'adresse qui suit `#t=`, que les navigateurs n'envoient jamais au serveur. En contrepartie, **quiconque a le lien peut lire le message**. Un lien abîmé ouvre simplement la cabine normale.

## Démarrer

Il faut Node 22 ou plus, et pnpm.

```bash
pnpm install
pnpm dev
```

La caméra ne fonctionne qu'en HTTPS ou sur `localhost`. Pour essayer sur un téléphone, il faut donc une adresse en HTTPS.

### La musique

Le morceau n'est pas dans le dépôt. Sans lui, la séance fonctionne avec un battement à la place. Pour l'ajouter, sur macOS :

1. Déposer le fichier dans `public/audio/music.mp3`.
2. Régler le passage dans `src/lib/audio/carte.json` : tempo, premier temps, début et durée. La page `/dev/tempo` aide à trouver le tempo à l'oreille.
3. Lancer `pnpm extrait`, qui crée `public/audio/extrait.m4a`.

L'extrait est lui aussi ignoré par Git.

## Commandes

| Commande | Rôle |
| --- | --- |
| `pnpm dev`, `pnpm build`, `pnpm start` | développer, construire, servir |
| `pnpm lint`, `pnpm types`, `pnpm test` | style, types, tests unitaires (Vitest) |
| `pnpm e2e` | tests Playwright avec caméra simulée. Lancer `pnpm build` avant |
| `pnpm tableaux` | régénère les tableaux optimisés |
| `pnpm stickers` | redécoupe les stickers dans les tableaux |
| `pnpm extrait` | coupe et encode l'extrait musical (macOS) |

Les tests marqués `@rythme` mesurent le retard des déclenchements. Ils tournent seuls, car une machine chargée fausse la mesure.

## Mise en ligne

Le site est déployé sur Vercel depuis un ordinateur où l'extrait musical est présent :

```bash
pnpm dlx vercel deploy --prod
```

`.vercelignore` laisse partir l'extrait et retient le morceau entier. **Attention** : le projet Vercel est aussi relié à GitHub, donc chaque push sur `main` publie une version sans musique. Il faut relancer la commande ci-dessus après un push.

`node scripts/partage.mjs` régénère l'image montrée quand on colle l'adresse du site dans une messagerie.

## Organisation

```
src/
  app/            page unique, crédits, polices, styles. /dev : pages de contrôle, absentes en production
  components/     boutons, tableau, grain, réglages
  features/
    booth/        la cabine : dessin, géométrie, zoom d'entrée
    capture/      caméra, séance, guide de poses, déclencheur
    review/       planche et import
    print/        la machine et la chute des bandes
    decorate/     la toile, les gestes, les panneaux
    finish/       export et partage
    dedication/   le formulaire du lien cadeau
  lib/
    audio/        horloge, tempo, bruitages
    film/         pellicules en WebGL2, avec repli sans carte graphique
    paintings/    tableaux, cadrages, découpes
    scene/        schéma, dessin, cadres, gestes, historique
    skins/        bois, velours, laiton, papier, dessinés en canvas
    cadeau.ts     encodage et validation du lien
  messages/       vi, fr, en
tests/            unitaires et de bout en bout
scripts/          préparation des images et du son, captures d'écran
```

Quatre choix expliquent le reste :

- **Une seule adresse.** Les étapes sont une petite machine à états reliée à l'historique : le bouton retour du téléphone recule d'une étape.
- **L'horloge audio commande tout.** Décompte, déclenchements et chute des bandes suivent les mêmes repères.
- **Une seule fonction dessine une composition**, `drawScene`, à l'écran comme à l'export. Les positions vont de 0 à 1, jamais en pixels.
- **Le hasard a une graine.** La même photo garde le même grain, et la même composition redonne la même image.

## Pour aller plus loin

- [CHANGELOG.md](CHANGELOG.md) : ce qui a été fait, étape par étape, et ce qui reste à vérifier.
- [CREDITS.md](CREDITS.md) : tableaux, polices et bibliothèques.

Fait par [Nguyen Minh](https://nguyen-minh.dev).
