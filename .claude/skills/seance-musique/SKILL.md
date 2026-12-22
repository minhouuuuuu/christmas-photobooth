---
name: seance-musique
description: Séance photo calée sur la musique, tempo d'un mp3, décompte, guide de poses, bruitages et impression synchronisée de deux bandes. À utiliser pour l'audio, le minuteur, les déclenchements, le son de la machine, la chute des photos, ou la page de réglage du tempo.
---

# Séance en musique

- `scripts/tempo.js` : `estimerTempo`, `tempoTape`, `calendrier`, `etat`. Fonctions pures.
- `scripts/bruitages.js` : tous les sons, synthétisés. `impression()` programme la scène entière et rend ses repères.

## Installer un morceau

1. Le fichier principal est `public/audio/music.mp3`. S'il manque, demande-le, et avance avec `top()` comme métronome.
2. Page `/dev/tempo` : décode le mp3, affiche la forme d'onde, propose le résultat de `estimerTempo`, joue la musique avec un clic superposé. J'ajuste à l'oreille : bpm, premier temps **de la mesure**, début de l'extrait. Boutons ÷2, ×2 et tempo tapé.
3. Enregistre la carte dans `tracks.ts` : `{ id, titre, fichier, bpm, tempsParMesure, premierTemps, debut, droitsConfirmes }`.

L'estimation tombe à 0,1 BPM près sur des pistes de test, mais elle peut se tromper d'un facteur 2 ou de temps dans la mesure sur un vrai morceau. **Ne la valide jamais sans mon oreille.**

## Synchronisation

- Horloge unique : `AudioContext.currentTime`. À chaque image, lis `etat(cal, maintenant - depart)`. N'accumule pas de durées, n'utilise pas `setTimeout` pour déclencher.
- Programme l'obturateur à l'avance sur l'instant exact. Capture l'image vidéo la plus proche de cet instant.
- Retire `outputLatency` quand il existe, sinon la photo part avant le son au casque Bluetooth.
- Crée ou réveille l'`AudioContext` dans le clic. Règle `navigator.audioSession.type = 'playback'` s'il existe.
- Onglet caché ou appel entrant : pause propre, puis reprise à la pose en cours.
- Tout doit rester jouable sans le son.

## Impression

`impression(ctx, sortie, t)` rend `{ reperes: [{ debut, acoups: [{ t, avance }], lacher, impact }], fin }`.

- La bande descend en suivant `acoups` : à l'instant `t`, elle est à `avance`. Entre deux à-coups, elle **s'arrête**. C'est ce saccadé qui fait croire à la machine.
- `lacher` : début de la chute. `impact` : le toc, avec la vibration et le petit rebond.
- Ne ralentis pas l'image séparément du son. Pour accélérer, reprogramme les deux.

## Niveaux

Musique 0,8. Bruitages 1. Pendant l'impression, musique à 0,3 avec une transition de 200 ms. Un limiteur (`DynamicsCompressorNode`) en sortie. Le même mixage part vers la vidéo.

Les bruitages synthétisés sont provisoires : signaux contrôlés, mais personne ne les a écoutés. S'ils sonnent faux, remplace-les par des enregistrements CC0 en gardant les mêmes fonctions et les mêmes repères.
