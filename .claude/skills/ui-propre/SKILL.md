---
name: ui-propre
description: Règles d'interface du Christmas Photobooth (typographie vietnamienne, boutons, couleurs, mise en page mobile, crédit) et contrôle visuel avant validation. À utiliser à chaque fois qu'on crée ou modifie un écran, un bouton, un texte, un panneau ou une police.
---

# Interface propre

Le site de référence que je n'aime pas a des lettres étirées et des boutons mal finis. Ce fichier existe pour que ça n'arrive pas ici.

## Tokens

[tokens.css](tokens.css) est la seule source de couleurs, tailles et rayons. Aucune valeur en dur dans un composant.

## Typographie

- Old Standard TT pour les titres, Be Vietnam Pro pour l'interface, Pinyon Script pour l'enseigne, Xanh Mono pour les tampons.
- Avant d'ajouter une police, vérifie son subset `vietnamese`. Interdites ici, car elles ne l'ont pas : Courier Prime, Instrument Sans, Instrument Serif, DM Mono, Bodoni Moda, Gloock, Italiana.
- Phrase de test, à toutes les tailles : **« Thược dược ở Đà Lạt, trời đẹp lắm. Nắng ấm, gió nhẹ. »** Un accent coupé, décalé ou d'une autre graisse est un bug bloquant.
- Pas de police condensée, pas de `scaleX`, pas de `font-stretch`, pas d'espacement négatif sous 28 px.
- Interlignage de 1,25 au minimum sur les titres, 1,5 sur le texte.

## Boutons

- Principal (dahlia), secondaire (papier et filet), discret (texte). Un seul principal par écran.
- 48 px de haut, rayon 8 px, Be Vietnam Pro 500 à 16 px, quatre mots maximum, verbe d'action.
- Exception : posé sur le rideau rouge, le principal s'inverse, fond papier et texte encre.
- Six états dessinés : repos, survol, focus, appuyé, occupé, désactivé. Le bouton occupé garde sa largeur.

## Mise en page

- Un écran, une tâche, sans défilement vertical dès 360 × 640. Utilise `100svh` et les marges `env(safe-area-inset-*)`.
- Sur mobile, la photo reste visible pendant qu'on décore.
- Pas de carte pour regrouper deux boutons. L'espace et l'alignement suffisent.
- Icônes `lucide-react`, trait 1,5. Aucun emoji, aucun glyphe Unicode.

## Crédit

« Làm bởi Nguyen Minh », « Fait par Nguyen Minh » ou « Made by Nguyen Minh » selon la langue. Le nom est un lien vers `https://nguyen-minh.dev`, dans un nouvel onglet avec `rel="noopener"`. Présent en bas à gauche de l'accueil, sur l'écran de fin et sur la page crédits, plus `<meta name="author">`. Discret, lisible, jamais imprimé sur la photo de l'utilisateur.

## Contrôle avant de dire « fini »

1. Captures à 360 × 640, 390 × 844, 768 × 1024, 1024 × 700, 1440 × 900.
2. **Regarde-les vraiment**, une par une, et liste trois défauts. S'il n'y en a aucun, tu n'as pas assez regardé.
3. Corrige, recommence une fois.
4. Clavier seul, puis mouvement réduit, puis son coupé.
5. Enlève un élément.
