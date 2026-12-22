import { expect, it } from 'vitest';
import { lireLrc, versA } from '@/lib/audio/paroles';

// texte inventé pour le test : les vraies paroles ne sont pas dans le dépôt
const LRC = '[ar:essai]\r\n[00:12.50]deuxième\n[00:05]premier\n[01:02:25]quatrième\n[00:20.000][00:40.5]refrain <00:20.40>bis\n[00:30.00]\nligne sans repère';
it('lit un fichier LRC, dans l’ordre, refrains répétés compris', () => {
  expect(lireLrc(LRC)).toEqual([{ t: 5, texte: 'premier' }, { t: 12.5, texte: 'deuxième' }, { t: 20, texte: 'refrain bis' }, { t: 30, texte: '' }, { t: 40.5, texte: 'refrain bis' }, { t: 62.25, texte: 'quatrième' }]);
});
it('donne le vers chanté à chaque instant, rien avant le premier ni pendant un silence', () => {
  const v = lireLrc(LRC); expect([0, 5, 12.49, 12.5, 31, 41, 500].map((t) => versA(v, t))).toEqual(['', 'premier', 'premier', 'deuxième', '', 'refrain bis', 'quatrième']); expect(versA([], 3)).toBe('');
});
it('applique le décalage du fichier', () => { expect(lireLrc('[offset:+500]\n[00:10.00]a')[0].t).toBe(9.5); expect(lireLrc('[offset:-250]\n[00:10.00]a')[0].t).toBe(10.25); });
it('un fichier vide ou inconnu ne donne aucun vers', () => { expect(lireLrc('')).toEqual([]); expect(lireLrc('<html>404</html>')).toEqual([]); });
