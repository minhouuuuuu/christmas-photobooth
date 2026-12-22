# Christmas Photobooth : une cabine photo posée dans un tableau

Tu es le lead produit, design et front de ce projet. Tu construis un photobooth web gratuit, d'abord pour ma copine, ensuite pour mes potes, avec des utilisateurs surtout vietnamiens et sur téléphone. Pas de compte, pas de paiement, pas de backend. Le niveau attendu : un objet qu'on a envie d'envoyer à quelqu'un, pas une démo technique.

Le nom est **Christmas Photobooth**, dans les trois langues, dans une seule constante `APP_NAME`.

Le crédit est **« Fait par Nguyen Minh »**, avec un lien vers **https://nguyen-minh.dev** (détails dans le skill `ui-propre`).

**Comment travailler avec moi**
- Je suis développeur full-stack (React, Next.js, TypeScript, Tailwind, Vitest, Vercel) et vietnamien natif. Parle-moi en français, sans m'expliquer les bases.
- Commence par lire ce document en entier, regarder `refs/` et `public/paintings/`, puis me proposer un plan court. Ne code rien avant mon accord sur ce plan.
- Avance phase par phase (section 13). Un commit propre par étape cohérente. Arrête-toi et montre-moi des captures à la fin des phases 2, 3 et 5 : ce sont les phases où l'œil compte plus que les tests.
- Si une décision n'est pas couverte ici, choisis, dis-le en une ligne, continue.
- **Cinq skills sont déjà dans `.claude/skills/`, avec du code testé. Lis-les avant la phase 1 et pars de leur code, ne le réinvente pas.** Convertis-le en TypeScript en gardant le comportement.

| Skill | Contient |
|---|---|
| `skins-retro` | Toutes les matières de la cabine, et **`references/accueil.html`, l'accueil de référence qui marche déjà** |
| `pellicule-argentique` | Le shader de grain, dix pellicules réglées, le moteur WebGL2 |
| `seance-musique` | Détection du tempo d'un mp3, calendrier des poses, bruitages, scène d'impression |
| `deco-stickers` | Quinze découpes prêtes dans les tableaux, ciseaux, gestes, placement automatique |
| `ui-propre` | Tokens, typographie vietnamienne, boutons, crédit, contrôle visuel |

---

## 1. Les quatre références, et ce qu'on en garde

Je les ai fait auditer. Reprends les mécaniques, jamais le code, les images, les textes ni les noms.

| | Ce qui marche, à garder | Ce qui manque, à faire mieux |
|---|---|---|
| **N°1, la référence principale** christmas-photobooth-lemon.vercel.app | Une vraie cabine : enseigne, vitrine, rideau, sol en damier. Clic, le rideau s'ouvre, on voit déjà la caméra au fond, puis on zoome dedans. Tout tient dans un écran. Pendant le décompte, la photo précédente apparaît quelques instants, déjà développée, au centre du viseur. La bande sort d'une fente (environ 4 s). Vidéo 9:16 du moment. Bande au vrai format 2 × 6 pouces, 300 DPI. Légende vivante (« 3 days until Christmas »). | Aucune décoration. Deux rendus seulement (N&B, couleur). On refait tout ou rien. Pas de partage natif. Fond noir, sans décor autour. |
| **N°2, la séance en musique et le tirage** mistletoephotobooth.org | La musique mène la séance : trois tops, puis huit poses prises sur les temps de la chanson, une toutes les 2 à 3 s. Un guide annonce chaque pose (« Hands on cheeks »), une barre se remplit jusqu'au flash. Ensuite la machine imprime **deux bandes de quatre** avec un vrai bruit de moteur, et chacune tombe dans le bac avec un « toc ». Le viseur est encadré de dentelle. 74 cadres, prévisualisés avec tes propres photos. La vidéo garde la musique. | Une grande partie des cadres est payante (3,99 $), avec un filigrane « VIP / PREVIEW » sur ton visage. Compte à créer. Pas de stickers à poser soi-même. Grain en gros pixels carrés dans le viseur. Titres condensés en capitales. Machine en aluminium posée sur du vide. |
| **N°3, les stickers et le grain** cyanotypeme.vercel.app | Fond texturé et grainé qui donne une matière à toute la page. 50 stickers posés un par un, déplacés, tournés, agrandis avec une seule poignée. Texte libre en 4 écritures. Sur mobile, tout tient dans un écran avec des onglets sous la photo. | Une seule couleur. Les stickers sont des silhouettes à plat, sans matière. Ses polices d'interface (Instrument Sans, DM Mono) n'ont pas les caractères vietnamiens. |
| **N°4, le système de déco** celfstudiobooth.com | L'étape « final touches » : format, disposition, cadre, rendu, papier de fond, finition. Les papiers photographiques (denim, velours côtelé, satin). Le résultat a tout de suite l'air fini. | Voir ci-dessous. |

**Pourquoi celfstudio fait « vibe codé », pour ne pas refaire pareil**
- La typo étirée vient de deux lignes de CSS : `font-family: "Arial Narrow"` en premier choix, plus un `letter-spacing` négatif (−3,3 px sur le titre de 60 px). C'est une police système condensée, puis écrasée.
- Des glyphes Unicode servent d'icônes (▯ ▦ ↶ ✦), donc leur taille et leur graisse changent selon l'appareil.
- Six cartes numérotées 01 à 06 alors que l'ordre n'a aucune importance, avec un trou à droite de la carte 02.
- Les pastilles de papier font 24 px sur desktop.
- Sur mobile, la page de déco fait 2,2 écrans : quand on choisit une finition en bas, on ne voit plus la photo.
- Les finitions sont des semis tout faits. On peut bouger une gemme, pas en ajouter une de son choix.
- Quatre rendus photo, sans réglage d'intensité.
- Trois secondes par pose, aucune possibilité de refaire une seule photo.
- Sur un écran de 768 px de haut, le bouton déclencheur est sous la ligne de flottaison.

---

## 2. Le concept

**Une cabine photo plantée dans un tableau impressionniste, au bord de la Seine, et tenue par un vieux tiệm ảnh vietnamien.**

Le lien entre les deux mondes existe déjà : le dahlia que Monet peint à Argenteuil en 1873, c'est le *thược dược*, la fleur des bouquets de Tết à Hanoï. Le dahlia est donc l'emblème du site : favicon, déclencheur, sceau au dos des photos.

**L'idée signature : on découpe ses stickers dans le tableau.** Un dahlia de Monet, le couple qui se promène au fond du jardin, un canotier de Renoir, un voilier. Des stickers prêts à coller, et un outil ciseaux pour découper soi-même n'importe quel morceau de peinture. C'est là que va l'audace. Tout le reste de l'interface reste calme.

**Le moment qu'on raconte à ses potes : la séance en musique.** La chanson démarre, la cabine te dit quoi faire, elle te photographie sur les temps, puis tu entends la machine imprimer et tu vois tomber deux bandes. **Une pour toi, une pour l'autre.**

**Noël, sans caricature.** Guirlande d'ampoules chaudes, couronne de sapin aux dahlias rouges, velours rouge, enseigne éclairée. C'est un jardin de Monet le soir du réveillon, pas une vitrine de supermarché : pas de père Noël, pas de flocons en emoji, pas de rouge et vert criards. Légende par défaut de la bande : « Còn 3 ngày nữa là Giáng sinh », puis la date une fois Noël passé. Tout l'habillage se retire avec un réglage `SAISON`, pour que le site vive toute l'année.

Trois mots pour trancher en cas de doute : **minimal, élégant, tactile.** La richesse est dans la matière (peinture, grain, papier), jamais dans l'interface.

---

## 3. Les tableaux, fond du site

Quatre fichiers dans `public/paintings/`. Tous viennent de la National Gallery of Art (Washington), en accès libre CC0.

| Fichier | Œuvre | Rôle | `object-position` mobile |
|---|---|---|---|
| `bg-3.jpg` | Claude Monet, *Argenteuil*, vers 1872 | **Accueil et cabine.** Grand ciel vide, et une allée au premier plan : la cabine est posée dessus. | `80% 60%` |
| `bg-4.jpg` | Claude Monet, *The Artist's Garden in Argenteuil (A Corner of the Garden with Dahlias)*, 1873 | **Développement et tirage.** | `47% 50%` |
| `bg-1.jpg` | Claude Monet, *The Seine at Giverny*, 1897 | **Déco.** C'est le plus calme, il ne se bat pas avec la photo. | `70% 50%` |
| `bg-2.jpg` | Auguste Renoir, *Oarsmen at Chatou*, 1879 | **Au choix** via « Đổi tranh ». Trop chargé pour être un fond par défaut. | `40% 50%` |

**Règles**
- Plein écran, `object-fit: cover`, hauteur en `100svh`. Jamais flouté, jamais recouvert d'un dégradé violet ou d'un voile blanc : le tableau reste un tableau.
- À l'ouverture de la cabine, le tableau passe au crépuscule (couche encre `#26281D` à 55 %, mode multiply, 700 ms) pour que le viseur soit la seule source de lumière.
- « Đổi tranh » change de tableau en fondu de 900 ms et recolore les accents (voir tokens).
- Un vrai cartel de musée en bas à droite : artiste, titre, date. C'est le seul texte posé là, et il est utile.
- **Lisibilité.** Mesures faites sur les images réelles : seuls les ciels de `bg-1` et `bg-4` supportent un grand titre en encre directement sur la peinture (3,6:1 au pire). Sur `bg-2` et `bg-3`, ou pour tout texte courant, le texte va sur un support : enseigne, étiquette, papier.
- **Grain de la page.** Une tuile de bruit monochrome de 256 px, générée une fois, répétée, en `mix-blend-mode: soft-light`, opacité 0,45. Elle couvre le tableau et la cabine ensemble, pour qu'ils aient l'air de la même matière. Elle ne couvre ni les panneaux d'interface, ni les photos (elles ont leur propre grain). Pas de `feTurbulence` plein écran, trop lourd sur mobile.
- Script `sharp` : chaque tableau en AVIF et WebP, largeurs 900, 1600, 2560, plus un placeholder flou de 24 px en base64. Garde l'original pour la découpe de stickers.

---

## 4. Direction artistique

### Couleurs
Prélevées dans les tableaux. Pas d'autre couleur sans raison.

```css
:root {
  --encre:      #26281D; /* ombre des arbres d'Argenteuil. Remplace le noir partout */
  --papier:     #F3F5EC; /* blanc légèrement vert, nuages du jardin. Pas de crème, pas de beige */
  --nuage:      #D9DCC8; /* surfaces secondaires, séparateurs */
  --feuillage:  #3F4A34; /* bois laqué de la cabine */
  --dahlia:     #9A2F22; /* action principale, rideau */
  --seine:      #326384; /* sélection, liens, focus */
  --canot:      #C4552F; /* rare : point d'enregistrement, chiffres de la date incrustée */
}
```
Contrastes vérifiés sur `--papier` : encre 13,6, feuillage 8,5, dahlia 6,8, seine 5,9. `--canot` est à 4,1 : jamais pour du petit texte. Une seule couleur d'accent visible à la fois par écran.

### Typographie
La contrainte n°1 est le vietnamien. **Vérifie que chaque police a le subset `vietnamese` avant de l'utiliser.** N'ont pas les caractères : Courier Prime, Instrument Sans, Instrument Serif, DM Mono, Bodoni Moda, Gloock, Italiana. Avec elles, « Nắng » s'affiche avec deux polices mélangées.

| Rôle | Police | Pourquoi |
|---|---|---|
| Titres, cartel | **Old Standard TT** 400 et italique | Dessinée d'après les livres imprimés à l'époque de ces tableaux |
| Interface | **Be Vietnam Pro** 400, 500 | Conçue pour le vietnamien, large, nette |
| Enseigne seulement | **Pinyon Script** | L'anglaise des vieux studios photo |
| Tampon et légende de la bande | **Xanh Mono** | Machine à écrire dessinée au Vietnam |

Polices proposées pour le texte décoratif : Pinyon Script, WindSong, Dancing Script, Patrick Hand, Yeseva One, Old Standard TT italique, Xanh Mono. Charge-les seulement à l'ouverture de l'onglet texte, et attends `document.fonts.load()` avant de dessiner dans le canvas.

Échelle : 13, 16, 20, 28, 40, 56. Corps minimum 16 px, 13 px uniquement pour le cartel.

Interdits :
- toute police condensée, tout `font-stretch`, tout `scaleX` sur du texte ;
- tout `letter-spacing` négatif en dessous de 28 px, et jamais plus de −0,01em au-dessus ;
- les étiquettes en capitales espacées ;
- un `line-height` sous 1,25 sur un titre, ou un `overflow: hidden` serré : les accents doubles (ắ, ề, ỗ) seraient coupés.

### Boutons et contrôles
Un seul système, trois variantes. Seule exception : posé sur le rideau rouge, le bouton principal s'inverse, fond papier et texte encre.
- **Principal** : fond dahlia, texte papier. Un seul par écran.
- **Secondaire** : fond papier, filet encre 1 px, texte encre.
- **Discret** : texte encre souligné au survol.

Hauteur 48 px (44 minimum pour une icône seule), rayon 8 px, Be Vietnam Pro 500 à 16 px, espacement normal, quatre mots maximum. Pas de boutons pilule. Les choix visuels (papier, pellicule, cadre) se présentent en vignettes d'au moins 64 px qui montrent le vrai résultat, avec leur nom dessous.

Icônes : `lucide-react`, trait 1,5, ou SVG maison. Aucun glyphe Unicode, aucun emoji, aucune étoile décorative dans l'interface.

### Ce qui fait « généré par IA » et que je refuse
Fond crème avec accent terracotta, cartes toutes identiques à coins très arrondis, ombre grise uniforme, verre dépoli, étapes numérotées sans raison, petites capitales mono au-dessus de chaque titre, flèches collées à chaque bouton, apparition en fondu vers le haut de chaque bloc.

### Mouvement et son
- Le mouvement répond à un geste : le rideau, le tirage, le papier qu'on retourne. Courbe `cubic-bezier(.2,.7,.2,1)`, 200 ms pour l'interface, 700 à 900 ms pour les moments forts.
- `prefers-reduced-motion` : tout devient un fondu de 150 ms, aucune étape n'est perdue.
- Le son fait partie du produit, voir 5.4 et la section 7. Bouton muet toujours visible, préférence mémorisée, aucun son avant un geste.

---

## 5. Le parcours

Une seule route, une seule machine à états : `home → booth → review → print → decorate → finish`. **Ne change pas de chemin d'URL entre les étapes** : WebKit a eu des bugs qui redemandent ou coupent la caméra à la navigation. Utilise `history.pushState` sur le même chemin pour que le bouton retour du téléphone recule d'une étape au lieu de quitter. Un seul flux caméra, coupé proprement en sortant de `review`.

### 5.1 Accueil
```
┌──────────────────────────────────────────────────────┐
│ ·  ·  ·  ·  guirlande  ·  ·  ·  ·  ·  ·  ·    VI ▾  ♪ │
│                              ┌ Christmas Photobooth ┐ │
│   ciel d'Argenteuil,         ├──────┬──────┬────────┤ │
│   laissé vide                │vitrine│rideau│couronne│ │
│                              │ bande │      │ papier │ │
│   voiliers sur la Seine      │ fente │[Vào  │ 8 kiểu │ │
│                              │  bac  │ chụp]│        │ │
│                              └──────┴gạch bông───────┘ │
│ Làm bởi Nguyen Minh   Đổi tranh       Monet, Argenteuil│
└──────────────────────────────────────────────────────┘
```
- **Pars de `skins-retro/references/accueil.html`.** La cabine est à droite, posée sur l'allée. Le ciel et la Seine restent libres à gauche : c'est ce vide qui rend l'écran élégant, n'y mets rien.
- La cabine : bois laqué vert feuillage (esprit *sơn mài*, reflets doux), enseigne en papier rétroéclairée, rideau de velours dahlia avec de vrais plis, vitrine avec une bande d'exemple. **Le sol n'est pas un damier mais du *gạch bông*,** le carreau de ciment à motif des maisons vietnamiennes, en perspective.
- Elle doit avoir l'air d'être *dans* le tableau : couleurs prélevées, aucun noir pur, grain commun, ombre au sol qui part vers la gauche comme celle des arbres sur l'allée.
- Mobile (390 × 844) : on ne garde que l'enseigne et la porte. Les panneaux latéraux disparaissent, le bouton tombe sous le pouce.
- Action principale « Vào chụp ». Action discrète « Tải ảnh lên ». Le crédit et le cartel. Rien d'autre.
- Au clic : demande caméra, rideau qui se resserre sur les côtés (les plis se tassent, il ne glisse pas d'un bloc), on aperçoit son propre visage au fond de la cabine, puis zoom continu jusqu'au viseur plein cadre.

### 5.2 Cabine
- **Le viseur est un cadre de musée** accroché au fond de la cabine, en bois sculpté patiné : pendant la séance, c'est toi le tableau. Image en miroir, avec **la pellicule choisie appliquée en direct** (WebGL sur la vidéo, 30 i/s visés, 24 minimum, grain fin et jamais en gros pixels).
- Deux façons de se photographier :
  - **Theo nhạc** (en musique), par défaut : 8 poses, 2 bandes de 4.
  - **Thong thả** (à son rythme) : 4 poses, 3 carrées ou 6 en planche, retardateur de 3, 5 ou 10 s.
- Avant de commencer, sur une seule ligne : le mode, avec qui (Một mình, Hai đứa, Cả nhóm), la musique, flash écran, caméra avant ou arrière. Les choix par défaut sont bons, on peut démarrer sans rien toucher.
- **Le déclencheur est un dahlia.** À chaque temps, une couronne de pétales se ferme. Le chiffre s'affiche aussi en grand : la fleur ne porte jamais l'information seule.
- Comme sur la référence n°1 : après chaque pose, la photo développée apparaît brièvement au centre du viseur (1,4 s à son rythme, 0,7 s en musique pour laisser le temps de changer de pose).
- Le flash écran passe tout l'écran en blanc chaud à la prise de vue. Utile le soir, sur téléphone.
- Le déclencheur et le viseur tiennent toujours ensemble à l'écran, dès 360 × 640 et 1024 × 700.
- Pas de mode à distance dans cette version. Garde seulement `CaptureSource` comme interface, pour pouvoir brancher autre chose plus tard.

**Déroulé en musique**
1. Trois tops de métronome en bois, dans le tempo du morceau.
2. La musique part. Le nom de la première pose est déjà affiché.
3. Une photo tous les 2,2 à 3 s, toujours sur un premier temps. Huit segments sous le viseur, le segment en cours se remplit jusqu'au flash.
4. Dernière pose, la musique se résout sur sa cadence au lieu d'être coupée, puis on enchaîne sur la planche-contact.

**Le guide de poses**
- Le nom de la pose en grand sous le viseur, plus un petit croquis au trait dans un coin, comme une étude au crayon de peintre. La pose suivante s'annonce en petit dès que la photo est prise.
- Trois jeux de huit, dans un fichier de données facile à compléter. On peut mélanger, passer, ou couper le guide.

| Hai đứa (à deux) | Một mình (solo) | Cả nhóm (en groupe) |
|---|---|---|
| Tựa đầu vào nhau | Cười thật tươi | Khoác vai nhau |
| Nhìn vào mắt nhau | Ngửi một bông hoa | Cùng chỉ vào một người |
| Ghép trái tim | Nghiêng đầu | Giả vờ ngạc nhiên |
| Thì thầm bí mật | Giơ hai ngón tay | Xếp chồng đầu lên nhau |
| Thơm má | Phồng má | Nhìn hết lên trời |
| Cụng trán | Nháy mắt | Làm mặt xấu |
| Làm mặt xấu | Làm mèo | Ôm nhau thật chặt |
| Tự do! | Tự do! | Tự do! |

### 5.3 Choix des poses
- Planche-contact des photos. En musique elle s'affiche 3 s puis la machine démarre seule, sauf si on y touche.
- **On peut refaire une seule pose**, les réordonner, passer une photo d'une bande à l'autre, recadrer.
- L'import suit le même écran : plusieurs fichiers, HEIC accepté (`heic-to`, chargé à la demande), orientation EXIF respectée.

### 5.4 Tirage : la machine imprime devant toi
C'est la scène la plus importante du site après l'accueil. Elle doit donner envie de monter le son.

- Le mur de la cabine côté rue : laque verte, fente en laiton, voyant, bac en bois dessous. Pas une machine en aluminium sur fond vide, on reste dans le tableau (`bg-4`, le jardin de dahlias).
- **Chronologie** par bande : déclic, moteur 2,8 s pendant que la bande descend **par petits à-coups synchronisés avec le bruit**, coupe, chute, « toc » dans le bac. La deuxième bande suit et tombe sur la première, de travers.
- La chute est une vraie petite physique : gravité, légère rotation, rebond de 2 à 4 px, frottement contre l'autre bande. Position finale tirée de la graine, donc reproductible.
- L'image sort encore pâle et monte pendant la chute, comme dans un bain de révélateur.
- Vibration courte au moment du « toc » si l'appareil le permet.
- Un appui accélère, un second passe directement à la suite. En mouvement réduit : les deux bandes apparaissent dans le bac, avec le son.
- En fin de scène, on peut toucher une bande pour la prendre en main. Libellés : « Một cho bạn » et « Một cho người ấy ».

### 5.5 Déco
Le cœur du produit, section 8.

### 5.6 Fin
Trois gestes : **Lưu ảnh**, **Chia sẻ**, **In**. Puis « Lưu video » et « Chụp tiếp ». Section 9.

---

## 6. Le moteur argentique

Il me faut du vrai grain, pas un filtre CSS. Le skill `pellicule-argentique` contient le shader, les réglages et le moteur, rendus et contrôlés en WebGL2 sur des photos d'objet et d'animal, pas encore sur des visages : pars de là, n'invente pas une autre recette.

**Ce qui rend ce grain crédible**
- Il dépend de la lumière : fort dans les demi-tons, discret dans les blancs.
- Sa taille est relative à l'image (référence 1200 px de large), donc identique à l'écran et à l'export.
- Il est stable pour une photo donnée (graine fixe), et animé seulement dans le viseur (nouvelle graine à 12 i/s).
- Il vient avec ses accidents : halation orangée autour des lumières, noirs relevés, virage partiel, fuites de lumière, poussières.

**Dix pellicules** (`lib/film/presets.ts`), avec des noms à nous, aucune marque de film :

| Nom | Caractère |
|---|---|
| Nắng sân | Soleil d'après-midi, chaud, grain fin. **Par défaut** |
| Sông Seine | Bleu lilas, contraste doux |
| Thược dược | Couleurs pleines, rouges profonds |
| Đà Lạt sớm | Brume, vert froid, délavé |
| Sài Gòn đêm | Ombres vertes, halation forte, gros grain |
| Album 1998 | Tirage de labo de quartier, orangé, fuite de lumière |
| Hết hạn | Pellicule périmée, magenta, sale |
| Tiệm ảnh | N&B de studio, ton chaud |
| Phố cổ 3200 | N&B poussé, très granuleux |
| Xanh lam | Cyanotype |

Réglages fins, cinq curseurs et pas un de plus : intensité de la pellicule, grain, exposition, fuite de lumière, poussière. Plus l'interrupteur « date incrustée » : chiffres à sept segments dessinés en SVG, couleur `--canot`, léger halo, format `22 12 '26`.

Appui long sur la photo : voir l'original. Chaque pellicule s'affiche en vignette avec **la première photo de l'utilisateur**, pas une image d'exemple.

Règles techniques :
- un seul contexte WebGL2 partagé, réutilisé pour le viseur, les vignettes et l'export ;
- n'utilise pas `ctx.filter`, absent ou incomplet selon les versions de Safari. Le flou de halation vient d'une réduction par paliers (1/4, 1/16, 1/32) relue en linéaire ;
- gère `webglcontextlost` ;
- sans WebGL2, repli sur un traitement par LUT et tuile de grain dans un worker, jamais un écran cassé ;
- teste sur des visages de carnations différentes, de jour et sous néon : la peau ne doit devenir ni grise ni orange. Ajuste les réglages si besoin, pas la structure du shader.

---

## 7. Musique et bruitages

**Le morceau principal est mon fichier mp3.** Je le dépose dans `public/audio/music.mp3`. S'il n'y est pas encore, demande-le-moi et avance avec le métronome du skill. Ne suppose ni son titre, ni son tempo : utilise la page `/dev/tempo` décrite dans `seance-musique`, et fais-moi valider à l'oreille.

| Morceau | Rôle |
|---|---|
| **Mon mp3** | Par défaut |
| **Je te veux**, Erik Satie, vers 1900 | Valse libre de droits, de l'époque des tableaux. Le remplaçant tout prêt |
| **Jingle Bells**, 1857, en boîte à musique | Au choix, en décembre |
| **Nhạc của bạn** | L'utilisateur choisit un fichier sur son appareil. Il n'est jamais envoyé |

**Droits.** Avoir un mp3 ne donne pas le droit de le diffuser en ligne. Donc :
- ajoute `public/audio/music.mp3` au `.gitignore`, pour qu'il ne parte pas dans un dépôt public ;
- chaque morceau porte un champ `droitsConfirmes`. Avant la mise en ligne, demande-moi confirmation pour le mien. Sans confirmation, la version publique joue *Je te veux* ;
- pour les morceaux du domaine public, la partition est libre mais pas forcément l'enregistrement : notre propre interprétation, ou un enregistrement CC0.

Extrait de 25 à 30 s, moins de 500 Ko, chargé seulement en entrant dans la cabine. La carte de tempo décide du rythme : une photo toutes les 2,1 à 3 s, toujours sur un premier temps.

**Bruitages** : tissu du rideau, bascule de l'interrupteur, métronome en bois, obturateur mécanique, moteur d'impression, papier qui frotte, coupe, papier qui tombe dans le bois, ciseaux, papier retourné. Commence avec `bruitages.js`, qui les synthétise tous et varie à chaque fois. Fais-les-moi écouter à la phase 3 : ceux qui sonnent faux seront remplacés par des enregistrements CC0.

**Synchronisation**
- L'horloge audio (`AudioContext.currentTime`) est la seule horloge de la séance. Aucun `setTimeout` ne décide d'une photo.
- Chaque morceau a sa carte : `{ bpm, tempsParMesure, premierTemps, debut }`. `calendrier()` en déduit tout le reste.
- Compense `outputLatency` quand il est disponible : un casque Bluetooth peut avoir 200 ms de retard.
- Débloque l'audio dans le clic « Vào chụp ». Sur iPhone, l'interrupteur silencieux peut couper WebAudio : règle `navigator.audioSession.type = 'playback'` quand il existe.
- **La séance doit rester parfaitement jouable sans le son** : pose écrite, segments, pétales, chiffre.
- La musique baisse de 8 dB pendant l'impression pour laisser parler la machine.

---

## 8. La déco

### 8.1 Mise en page
- **Desktop** : la composition à gauche, sur le tableau, avec une ombre de papier posé. Un panneau papier opaque à droite, 420 px, un onglet actif à la fois.
- **Mobile** : la composition occupe le haut et **reste toujours visible**. Onglets dessous, contenu en rangée défilante. Rien à faire défiler verticalement : `scrollHeight` égale la hauteur de l'écran.
- Onglets : **Phim** (pellicule), **Nền** (fond), **Khung** (cadres), **Sticker**, **Chữ** (texte), **Bút** (dessin). Sur la composition elle-même : annuler, rétablir, retourner la photo.

### 8.2 Gợi ý, les compositions toutes prêtes
On arrive en déco avec une composition déjà jolie. Une rangée « Gợi ý » en propose neuf, qui règlent pellicule, fond, cadre et stickers d'un coup. Tout reste modifiable, et un bouton relance la disposition.

1. **Giáng sinh bên sông**, par défaut en décembre : velours rouge, guirlande, couronne, dahlias découpés dans Monet
2. **Vườn thược dược** : dahlias découpés dans Monet, fond jardin
3. **Bên sông** : voiliers, canotier, fond Giverny
4. **Tiệm ảnh cũ** : N&B, bord dentelé, coins photo, tampon
5. **Hà Nội tháng Chạp** : hoa đào, giấy dó, rouge
6. **Cà phê vỉa hè** : tabouret rouge, phin, gạch bông
7. **Thư tay** : enveloppe, timbre, cachet, ruban
8. **Hẹn hò** : satin, nœuds, perles, le couple du tableau
9. **Tối giản** : la bande seule, ombre douce, une date

Le placement automatique suit des règles : densité plus forte dans deux coins opposés, tailles en trois paliers, rotation de ±18°, **jamais sur un visage**. Utilise `FaceDetector` s'il existe, sinon considère le tiers central haut de chaque pose comme zone protégée.

### 8.3 Stickers
**Collection « Cắt từ tranh ».** Quinze découpes prêtes dans `deco-stickers/scripts/decoupes.json` : le couple du jardin, la maison aux volets bleus, un bouquet et cinq dahlias, deux voiliers, le manoir, la promeneuse, la dame au chapeau, l'homme au canotier, le grand arbre. Ajoutes-en d'autres avec l'outil ciseaux.

**Outil ciseaux.** On ouvre un tableau en grand, on zoome, on trace au doigt autour de ce qu'on veut, le contour se ferme et se lisse (Douglas-Peucker puis Catmull-Rom), et le morceau devient un sticker avec son bord blanc et un petit son de papier. Rangé dans « Của mình ». L'utilisateur peut aussi importer un PNG.

**Collections dessinées**, en SVG original, environ 8 à 12 formes chacune :
- **Hoa** : thược dược, sen, đào, mai, cúc họa mi, phượng, hoa sữa, loa kèn
- **Giáng sinh** : branche de sapin, houx, gui, boule de verre, sucre d'orge, bonhomme en pain d'épices, cloche, bas de laine, bougie, étoile de papier
- **Nơ và ren** : nœuds satin, ruban long, napperon, dentelle d'angle, volant
- **Lấp lánh** : étoiles gonflées, éclats, perles, gemmes, cœurs
- **Giấy tờ** : washi, scotch jauni, timbres, cachet postal, ticket, trombone, pince, épingle, cire à cacheter, coins photo
- **Việt Nam** : nón lá, phin, đèn lồng Hội An, đèn ông sao, ghế nhựa đỏ, xe máy, quạt con cóc, tò he, bao lì xì, bánh chưng
- **Bạn nhỏ** : chat, lapin, bufflon, poisson rouge, papillon, libellule
- **Chữ** : « nhớ em », « của mình », « trời đẹp ghê », « đi chơi không? », « thương »

**Une forme, sept matières.** C'est ce qui multiplie le catalogue et le sort du simple clipart. Chaque forme dessinée peut être rendue en : papier découpé, **peinture** (la forme est remplie par un morceau du tableau choisi), broderie, chrome, émail, velours, cyanotype. Rendu une fois en bitmap, mis en cache par clé `forme + matière + couleur`.

**Manipulation**
- Un doigt déplace, deux doigts tournent et agrandissent. À la souris : une poignée unique pour tourner et agrandir, molette pour la taille.
- Zone tactile d'au moins 44 px, même pour un sticker minuscule.
- Barre contextuelle : dupliquer, retourner, matière, avancer, reculer, supprimer. Clavier : flèches, `[` et `]`, `Suppr`, `Cmd+Z`, `Cmd+Maj+Z`.
- Aimantation légère au centre et aux bords, vibration courte si disponible.
- Un sticker peut passer **derrière** la bande : c'est ce qui donne de la profondeur.
- Annulation illimitée dans la session. Aucune confirmation pour supprimer, puisqu'on peut annuler.

### 8.4 Fonds
- Les quatre tableaux, recadrables.
- Matières générées ou photographiées en CC0 : giấy dó, gạch bông (quatre motifs), denim, satin, velours côtelé, vichy, dentelle, papier kraft plié, papier millimétré, liège, bois clair.
- Couleur unie prise à la pipette **dans le tableau**.
- Tout fond reçoit une ombre portée cohérente de la bande : lumière en haut à gauche, deux couches d'ombre.

### 8.5 Cadres et formats
Rendu interne au double des 300 DPI :

| Format | Toile | Photos | Marges |
|---|---|---|---|
| Dải 4 poses (2 × 6 po), en musique : deux fois | 1200 × 3600 | 4 × 1056 × 792 | haut et côtés 72, entre 36, bas 252 |
| Dải 3 carrées (2 × 6 po) | 1200 × 3600 | 3 × 1056 × 1056 | haut et côtés 72, entre 54, bas 252 |
| Planche 6 poses (4 × 6 po) | 2400 × 3600 | 6 × 1092 × 1092 | haut et côtés 72, colonnes 72, lignes 36, bas 180 |

- **Avec deux bandes** (le résultat par défaut en musique) : côte à côte, croisées, en éventail, ou une devant et une derrière. Chaque bande peut avoir son cadre et son verso, et s'enregistrer seule.
- Avec une bande : droite, inclinée, photos éparpillées.
- Bords : fin noir de cabine, blanc large, dentelé (tirage des années 60), arrondi, sans bord, négatif perforé, déchiré à la main.
- Légende en bas de bande : date, prénom, phrase libre, ou compte à rebours (Noël, Tết, anniversaire). Pour Tết, écris une table de dates vérifiée pour le Vietnam, ne calcule pas le calendrier lunaire.

**Les cadres.** Gros point fort de la référence n°2, chez nous tous gratuits, sans filigrane ni cadenas. Un cadre n'est pas une image collée par-dessus : c'est une donnée (`FrameDef`) qui combine papier, bord, ornements ancrés, légende et couleurs, pour qu'on puisse en ajouter dix en une soirée. Rangée « Thử khung » avec les vraies photos dedans, et une galerie plein écran filtrable.

Vingt-neuf au lancement :
- **Giáng sinh**, en premier : Vòng lá thông (couronne), Dây đèn (guirlande), Bánh gừng (pain d'épices), Len đan (tricot), Đêm tuyết (nuit de neige), Thiệp Noel cũ (vieille carte de vœux)
- **Tranh** (les tableaux) : Vườn Argenteuil, Sông Seine, Người chèo thuyền, Khung bảo tàng
- **Giấy** : Xé tay (déchiré), Răng cưa 1960 (dentelé), Giấy dó, Kraft và băng dính, Trắng triển lãm, Nửa đêm
- **Ren và lụa** : Ren trắng, Nơ hồng, Nhung đỏ, Lụa Hà Đông
- **Việt Nam** : Gạch bông, Thư máy bay (enveloppe avion), Tem thư, Vé xe khách, Lịch bloc (le calendrier à effeuiller)
- **Mùa** : Tết, Trung thu, Valentine, Sinh nhật

Chacun est testé avec un visage clair, un visage mat et une photo sombre. Un cadre moyen se retire, il ne se garde pas pour faire nombre.

### 8.6 Texte et dessin
- Texte libre, accents vietnamiens parfaits, sept écritures, couleur prise dans le tableau, courbure réglable, effet encre, tampon ou broderie.
- Bút : trois outils (feutre blanc, encre, crayon gras), pression simulée par la vitesse.

### 8.7 Le verso
On retourne la bande comme une vraie photo. Au dos : papier photo jauni, filigrane au dahlia, tampon du photobooth, date, et un espace pour écrire à la main ou au clavier. À l'export, on choisit recto, verso ou les deux. C'est la fonction qui fera garder la photo.

---

## 9. Sortir l'image

- **Lưu ảnh** : bande seule (PNG transparent), 4:5 (1080 × 1350), 9:16 (1080 × 1920), 1:1. Export au double de la taille, sans dépasser 16 millions de pixels par canvas (limite iOS).
- **Chia sẻ** : `navigator.canShare({ files })` puis `navigator.share`. **Prépare le fichier avant le clic**, sinon Safari refuse le partage car le geste utilisateur a expiré. Repli : téléchargement, puis image plein écran avec la consigne d'appui long.
- **In** : PDF à taille réelle, une ou deux bandes, repères de coupe, verso optionnel.
- **Lưu video** : 9:16, 30 s maximum. La séance avec la musique, les photos qui apparaissent sur les temps, les deux bandes qui tombent avec leur bruit, la composition finale. `canvas.captureStream`, `MediaRecorder` et la piste son mixée par `MediaStreamAudioDestinationNode`. MP4 si `isTypeSupported`, sinon WebM. Avec un morceau dont les droits ne sont pas confirmés, la vidéo sort avec les bruitages mais sans musique, et on lui propose d'ajouter le son dans TikTok ou Instagram. Si l'appareil ne suit pas, le bouton n'apparaît pas.
- Petite signature « Christmas Photobooth » en bas de l'image, désactivable en un geste. Mon nom reste sur le site, jamais sur la photo des gens.

---

## 10. Dédicace : le cadeau, puis le produit

La même mécanique sert à ma copine et à tout le monde.

- « Tặng bạn bè » : on entre un prénom, un message, un tableau, une date. Le site donne un lien.
- Celui qui l'ouvre trouve son prénom sur l'enseigne (« Photobooth của Linh »), le tableau choisi, une composition par défaut, et **le message déjà écrit au dos de sa première bande**.
- Tout est encodé dans le **fragment d'URL** (`#t=…`, JSON puis base64url). Le fragment n'est jamais envoyé au serveur : aucun message ne passe par nous, rien dans le dépôt, rien dans les logs. Dis-le aussi clairement dans l'interface : quiconque a le lien peut lire le message.
- Traite ce contenu comme hostile : validation `zod`, prénom 24 caractères, message 280, texte brut uniquement, identifiants en liste blanche. Un lien abîmé ouvre la cabine normale, sans erreur.

---

## 11. Technique

**Stack** : Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4 avec les tokens en variables CSS, Zustand, zod, next-intl, Vitest, Playwright. Déploiement Vercel. Application 100 % côté client, pages statiques.

Pas de Konva, Fabric ni Three.js. Le moteur de composition est petit, et on veut une parité parfaite entre l'écran et l'export.

**La règle d'architecture qui compte** : une composition est un objet sérialisable, et une seule fonction pure la dessine, à l'écran comme à l'export.

```ts
type Scene = {
  v: 1;
  format: 'pair4' | 'strip4' | 'strip3' | 'sheet6';  // pair4 : 8 poses, 2 bandes
  canvas: 'alone' | '4:5' | '9:16' | '1:1';
  layout: 'straight' | 'tilted' | 'scattered' | 'sideBySide' | 'crossed' | 'fan';
  film: { id: FilmId; strength: number; grain: number; exposure: number; leak: number; dust: number; dateStamp: boolean };
  background: { kind: 'painting' | 'texture' | 'color'; id: string; crop?: Rect };
  strips: { photoIds: string[]; frame: FrameId; caption: Caption | null; back: Back }[];
  items: Item[];            // stickers, textes, traits. L'ordre du tableau est l'ordre d'affichage
  seed: number;             // tout hasard en dérive, donc tout est reproductible
};

type Item = {
  id: string; kind: 'sticker' | 'text' | 'stroke';
  x: number; y: number;     // 0 à 1, relatif à la toile
  scale: number; rotation: number; flip: boolean;
  behindStrip: boolean;
  /* … selon kind */
};

declare function drawScene(ctx: CanvasRenderingContext2D, scene: Scene, assets: Assets, scale: number): void;
```

```
public/paintings/         les quatre tableaux
public/audio/music.mp3    mon morceau, hors de Git
.claude/skills/           les cinq skills
src/
  app/                    page unique, page crédits, layout, polices
  features/
    booth/                cabine, rideau, zoom d'entrée
    capture/              caméra, minuteur, séance en musique, guide de poses, CaptureSource
    print/                machine, chute des bandes, révélation
    decorate/             panneaux, gestes, ciseaux
    finish/               export, partage, impression, vidéo
    dedication/           lien cadeau
  lib/
    film/                 shader, presets, renderer WebGL2
    scene/                schéma zod, drawScene, hit-test, historique, placement auto
    paintings/            métadonnées, points focaux, palettes, découpes
    audio/                horloge, cartes de tempo, bruitages, mixage
    frames/               FrameDef et catalogue
    storage/
  messages/               vi.json, fr.json, en.json
refs/                     captures de référence, exclues du build
```

**Stockage** : session en cours et douze dernières bandes dans IndexedDB, avec un bouton pour tout effacer. Si l'écriture échoue (navigation privée, quota), l'app continue, sans laisser croire que c'est sauvegardé.

**Navigateurs intégrés.** Au Vietnam le lien circulera par Zalo, Messenger, Instagram et TikTok, dont le navigateur intégré peut bloquer la caméra. Détecte par capacité, pas par user-agent : si `mediaDevices` manque ou si l'appel échoue, propose dans l'ordre « ouvrir dans Safari ou Chrome » avec un bouton copier le lien, puis `<input type="file" accept="image/*" capture="user">`, puis l'import. **Aucun utilisateur ne doit finir dans une impasse.**

**Erreurs caméra** à traiter séparément : refus, aucune caméra, caméra déjà utilisée, flux coupé en pleine séance (les poses déjà prises sont gardées).

**Performance** : LCP sous 2,5 s en 4G simulée sur un Android moyen, JS initial sous 170 Ko gzip, thread principal jamais bloqué plus de 50 ms pendant un geste, 60 i/s en déplaçant un sticker avec 40 éléments. Traitement lourd en worker ou en WebGL. Libère les `ImageBitmap` et révoque les URL d'objet.

**Accessibilité** : tout au clavier, focus visible en `--seine`, décompte annoncé en `aria-live`, contrastes AA. Pas d'information portée uniquement par la couleur ou le son.

**Vie privée** : aucune photo ne quitte l'appareil. Aucune requête réseau ne contient d'image, de texte ou de prénom. Un test le vérifie.

---

## 12. Les mots

Vietnamien par défaut, français et anglais au choix. Ton : un ami qui tient la cabine. Tutoiement en français, phrases courtes, aucun jargon, pas de points d'exclamation en série. Je relirai le vietnamien.

| Clé | vi | fr | en |
|---|---|---|---|
| enter | Vào chụp | Entrer | Step in |
| upload | Tải ảnh lên | Importer des photos | Upload photos |
| swapPainting | Đổi tranh | Changer de tableau | Change painting |
| look | Nhìn vào đây | Regarde ici | Look here |
| nextPose | Đổi dáng! | Change de pose ! | New pose! |
| withMusic | Theo nhạc | En musique | With music |
| ownPace | Thong thả | À mon rythme | At my pace |
| printing | Máy đang in ảnh… | La machine imprime… | Printing… |
| oneEach | Một cho bạn, một cho người ấy | Une pour toi, une pour l'autre | One for you, one for them |
| tryFrame | Thử khung | Essayer un cadre | Try a frame |
| retakeOne | Chụp lại tấm này | Refaire celle-ci | Retake this one |
| developing | Đang tráng ảnh… | Développement… | Developing… |
| decorate | Trang trí | Décorer | Decorate |
| cutOut | Cắt từ tranh | Découper dans le tableau | Cut from the painting |
| flip | Viết mặt sau | Écrire au dos | Write on the back |
| save | Lưu ảnh | Enregistrer | Save photo |
| share | Chia sẻ | Partager | Share |
| print | In ra giấy | Imprimer | Print |
| gift | Tặng bạn bè | Offrir une cabine | Gift a booth |
| credit | Làm bởi Nguyen Minh | Fait par Nguyen Minh | Made by Nguyen Minh |
| daysLeft | Còn {n} ngày nữa là Giáng sinh | Noël dans {n} jours | {n} days until Christmas |
| privacy | Ảnh chỉ nằm trên máy của bạn | Tes photos restent sur ton appareil | Your photos stay on your device |
| camDenied | Chưa mở được camera. Hãy cho phép camera trong cài đặt trình duyệt, hoặc tải ảnh lên. | La caméra est bloquée. Autorise-la dans les réglages du navigateur, ou importe des photos. | The camera is blocked. Allow it in your browser settings, or upload photos. |
| inApp | Trình duyệt này không mở được camera. Hãy mở trang bằng Safari hoặc Chrome. | Ce navigateur n'ouvre pas la caméra. Ouvre la page dans Safari ou Chrome. | This browser can't open the camera. Open the page in Safari or Chrome. |

---

## 13. Phases

**0. Cadrage.** Lis tout, regarde les images, propose un plan et tes questions bloquantes. Attends mon accord.

**1. Fondations.** Projet, tokens, polices avec subset vietnamien, i18n, tableaux optimisés, composant tableau et grain, machine à états, CI (lint, types, tests).
*Fini quand* : le crédit et le nom sont en place, et une page de contrôle `/dev` affiche les quatre tableaux recadrés à 360, 390, 768, 1024 et 1440 px, et les trois boutons dans tous leurs états.

**2. La cabine et l'entrée.** Portage de l'accueil de référence, rideau, zoom jusqu'à la caméra. **Arrêt : captures et validation.**
*Fini quand* : la cabine a l'air d'être dans le tableau, et tout tient dans un écran, mobile et desktop.

**3. Séance, pellicules et tirage.** Shader, dix pellicules en direct, séance en musique, guide de poses, mode à son rythme, reprise d'une seule photo, import, machine et chute des deux bandes avec leurs bruits. **Arrêt : captures, plus une vidéo avec le son, et validation.**
*Fini quand* : la même photo donne le même grain dans le viseur figé, la vignette et l'export ; les huit déclenchements tombent à moins de 50 ms du temps prévu ; et on a envie de relancer l'impression juste pour l'entendre.

**4. Moteur de composition.** `Scene`, `drawScene`, historique, gestes, hit-test, formats, bords, fonds.
*Fini quand* : écran et export du même objet `Scene` ne diffèrent pas de plus de 1 % des pixels.

**5. Déco.** Cadres, stickers, matières, découpes, ciseaux, texte, dessin, verso, « Gợi ý ». **Arrêt : captures et validation.**
*Fini quand* : une personne qui découvre le site obtient une image qu'elle a envie d'envoyer en moins de 90 secondes, sans rien régler.

**6. Sortie.** Enregistrement, partage, impression, brouillon local.

**7. Dédicace.** Lien cadeau. **À ce stade, on met en ligne et je l'offre à ma copine.**

**8. Vidéo.**

**9. Finitions.** Enregistrements définitifs des morceaux libres, eau du tableau qui ondule très légèrement (shader de déplacement masqué sur la Seine, coupé dès que la caméra tourne et en mouvement réduit), image de partage, page crédits, audit final.

Si le temps manque, coupe par la fin : 9, puis 8. Ne rogne jamais sur 2, 3 et 5.

**Raccourci « avant Noël »**, si je te dis d'aller vite : phases 1 à 3 en entier. Puis une déco réduite : les six cadres de Noël, les quinze stickers découpés, le texte, les dix pellicules. Puis enregistrer, partager et le lien cadeau. Tout le reste arrive après le 25, sans refaire ce qui existe.

---

## 14. Contrôle qualité

**Tests unitaires** : schéma de scène, historique, transformations et hit-test (tourné, retourné, minuscule), placement hors visages, calcul des temps de déclenchement pour chaque carte de tempo, encodage et validation du lien cadeau, table de Tết. Pour chaque test de sécurité ou de confidentialité, casse volontairement la règle et vérifie que le test passe au rouge.

**Playwright** avec caméra simulée (`--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`) : parcours complet sur mobile et desktop, séance en musique puis séance muette, refus de caméra, import, lien cadeau valide puis abîmé, aucune requête sortante contenant une image ou un texte.

**Avant de me dire que c'est fini**, prends des captures à 360 × 640, 390 × 844, 768 × 1024, 1024 × 700 et 1440 × 900, regarde-les, et réponds honnêtement :
1. Un texte est-il étiré, coupé, ou affiché dans une police de secours ? Teste « Thược dược ở Đà Lạt, trời đẹp lắm ».
2. Le tableau est-il encore beau, ou est-il devenu un papier peint derrière des cartes ?
3. Y a-t-il plus d'une action principale à l'écran ?
4. Sur mobile, voit-on toujours la photo pendant qu'on décore ?
5. Son coupé, comprend-on toujours quand la photo va partir ?
6. Qu'est-ce qu'on peut enlever ? Enlève-le.

Signale-moi ce que tu n'as pas pu vérifier, en particulier sur un vrai iPhone (caméra, son avec l'interrupteur silencieux, partage). Ne le présente pas comme acquis.

**Propriété intellectuelle** : aucun asset, code ou texte des sites de référence. Aucune marque, aucun personnage connu, aucune marque de pellicule, aucune chanson en ligne sans droits confirmés. Stickers dessinés par nous ou découpés dans les quatre tableaux CC0. Textures, sons et enregistrements externes sont en CC0 (ou en licence libre créditée) et listés dans `CREDITS.md`, avec les quatre œuvres créditées à la National Gallery of Art.
