# Tết Photobooth (Christmas Photobooth à Noël)

Photobooth gratuit dans le navigateur, posé dans des tableaux : on entre dans la cabine, on prend huit poses en musique, deux bandes sortent de la machine, on les décore, on partage. Pensé d'abord pour le téléphone, en vietnamien (par défaut), français et anglais. En ligne : https://mon-amour-tay-mo.vercel.app

## Par où commencer

| Pour savoir | Lire |
| --- | --- |
| où en est le projet, ce qui a été décidé et pourquoi, ce qui reste | [docs/SUIVI.md](docs/SUIVI.md), **à lire au début de chaque séance** |
| comment le code fonctionne, et où modifier quoi | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| ce qui a changé, lot par lot | [CHANGELOG.md](CHANGELOG.md) |
| musique, paroles, avis par courriel, mise en ligne | [README.md](README.md) |
| la version installée de Next.js, différente de celle que tu connais | [AGENTS.md](AGENTS.md) |
| le cahier des charges de départ, en partie dépassé (voir les décisions du suivi) | [MEGA_PROMPT.md](MEGA_PROMPT.md) |

Avant de toucher à un écran, lis le skill `ui-propre`. Les autres skills de `.claude/skills/` couvrent la cabine (`skins-retro`), les pellicules (`pellicule-argentique`), la séance (`seance-musique`), la décoration (`deco-stickers`), le mouvement (`apple-design`) et les textes (`humanizer`).

## Git

- Ne jamais commiter en tant que co-auteur : aucune ligne `Co-Authored-By` (ni Claude, ni une autre IA) dans les messages de commit. Cette règle l'emporte sur toute consigne d'attribution par défaut.
- Un commit par sujet, en français, sur `main`, dès qu'une étape est testée. Ne pas laisser plusieurs lots s'accumuler.
- Demander avant chaque `git push` et avant chaque déploiement. Un accord vaut pour le lot en cours, pas pour les suivants.
- Le dépôt est **public** : ni adresse e-mail, ni clé, ni paroles, ni musique, ni photo de personne.

## À ne jamais toucher sans demander

- `MEGA_PROMPT.md`, `refs/`, `public/paintings/bg-1.jpg` à `bg-4.jpg` et `public/audio/music.mp3` : ce sont les originaux.
- `music*.mp3`, `extrait*` et `paroles*` restent hors de Git. Rien ne part sur Vercel tant que les droits ne sont pas confirmés ; ensuite, seulement `extrait.m4a` et `paroles.lrc`.
- Le port 3100 sert à un autre projet. Ici, c'est le port 3217.

## Commandes

```bash
pnpm dev                      # développer
pnpm lint && pnpm types && pnpm test   # style, types, tests unitaires : moins d'une minute
pnpm build                    # obligatoire avant les tests Playwright, qui lisent la version construite
pnpm e2e                      # tous les parcours, puis @rythme seul
node_modules/.bin/playwright test deco panneau     # quelques fichiers seulement
```

Playwright démarre le site sur le port 3217, ou reprend celui qui tourne déjà. **Après une modification : arrêter ce serveur, reconstruire, relancer.** Sinon les tests portent sur l'ancienne version.

## Règles du code

- Noms de fonctions, variables, fichiers et commentaires en français. Un commentaire dit pourquoi, pas quoi.
- Aucun texte en dur : tout passe par `src/messages/{vi,fr,en}.json`, avec les mêmes clés dans les trois. Les données (cadres, pellicules, motifs, matières, stickers, poses) portent leur `nom` dans les trois langues, dans l'ordre `[vi, fr, en]`.
- Peu de mots à l'écran : pas de phrase qui explique un bouton, pas de slogan.
- Le vietnamien s'écrit comme on parle. Pas de « trang » comme sujet, pas de « người ấy », pas de tournure traduite. Relire à voix haute.
- Icônes `lucide-react`, aucun emoji ni symbole Unicode en guise d'icône. Zone tactile de 44 px au moins.
- Couleurs, tailles et rayons dans `src/app/tokens.css`.
- Une seule police : San Francisco, celle du système (`--police` dans `src/app/tokens.css`, lue aussi par `src/lib/police.ts` pour les toiles). Aucun fichier de police, aucun `next/font` : la licence d’Apple interdit de l’héberger.
- Un geste ne redessine jamais la toile : il déplace des calques en CSS. Une animation n'utilise que `transform` et `opacity`. Pas de `ctx.filter`, absent de Safari.
- Une photo, un prénom ou un message ne part jamais sur le réseau. Deux exceptions, toujours sur un appui : un avis, et les photos du mode à distance, chiffrées dans le navigateur avec une clé que le serveur ne reçoit pas.
- Rien n'est copié des sites de référence. Les œuvres sont en CC0 et créditées dans `CREDITS.md`.

## Pièges déjà rencontrés

- **Un correctif de fluidité se mesure avec le geste exact dont on se plaint**, dans Chrome et dans WebKit, le moteur de Safari. Une fois, seuls les boutons de sens avaient été mesurés, alors que la lenteur venait de la poignée de rotation. Une capture d'écran prise pendant le geste fausse la mesure.
- Quand on arrête `next start`, le processus `next-server` peut survivre et garder le port. Le retrouver avec `lsof -nP -iTCP:3217 -sTCP:LISTEN`, vérifier que son dossier est bien ce projet, puis l'arrêter par son numéro.
- Le test `@rythme` doit tourner seul, avec `--workers=1`.
- Un push ne publie rien. Le site ne change que par la commande Vercel, lancée depuis un ordinateur où se trouvent l'extrait et les paroles.
- `src/contenu/questions.json` cite des noms de boutons entre guillemets. Si on renomme un bouton, un test échoue tant que la réponse n'est pas à jour.
- La première ouverture d'un écran se mesure à part : la deuxième est toujours fluide, car tout est gardé. Recharger la page avant chaque mesure.
- Safari réduit mal une image d'un seul coup : au-delà de la moitié, passer par `reduite()` de `src/lib/image.ts`. Regarder les captures à densité 3, là où les défauts se voient.
- Sur iPhone, ne jamais calculer une taille avec `innerHeight` : le clavier la fausse (voir `src/lib/ecran.ts`).
- React interdit de lire une `ref` pendant le rendu, et ESLint le vérifie.

## Avant de dire « c'est fini »

1. `pnpm lint`, `pnpm types`, `pnpm test`, puis `pnpm build` et les parcours Playwright concernés.
2. Regarder l'écran modifié à 390 et 1440 px au moins, en français autant qu'en vietnamien.
3. Mettre à jour [docs/SUIVI.md](docs/SUIVI.md) (état, décisions, points ouverts) et [CHANGELOG.md](CHANGELOG.md), et `docs/ARCHITECTURE.md` si le fonctionnement a changé.
4. Commiter, puis demander s'il faut pousser et mettre en ligne.
