import type { Lang } from '@/lib/preferences';

/** Head of a sketch: x, y, radius, tilt in degrees, mouth, eyes. 100 × 80 box. */
export type Head = [x: number, y: number, r: number, tilt: number, mouth: 's' | 'o' | 'k' | 't' | 'n' | 'j', eyes: 'o' | 'c' | 'w' | 'h'];
export type Pose = { id: string; name: Record<Lang, string>; heads: Head[]; strokes?: string };
export type PoseSet = 'solo' | 'duo' | 'group';

const p = (id: string, vi: string, fr: string, en: string, heads: Head[], strokes?: string): Pose => ({ id, name: { vi, fr, en }, heads, strokes });
const HEART = 'M50 34c-3-6-11-3-9 3 1 4 6 7 9 10 3-3 8-6 9-10 2-6-6-9-9-3Z';

// To add a pose: one line here, nothing else to touch.
export const POSES: Record<PoseSet, Pose[]> = {
  duo: [
    p('d1', 'Tựa đầu vào nhau', 'Tête contre tête', 'Lean your heads together', [[36, 34, 14, 16, 's', 'o'], [63, 34, 14, -16, 's', 'o']]),
    p('d2', 'Nhìn vào mắt nhau', 'Les yeux dans les yeux', 'Look into each other’s eyes', [[29, 34, 14, 8, 's', 'o'], [71, 34, 14, -8, 's', 'o']], 'M46 34h8'),
    p('d3', 'Ghép tay thành tim', 'Un cœur à deux', 'Make a heart together', [[26, 30, 13, 0, 's', 'o'], [74, 30, 13, 0, 's', 'o']], HEART + 'M32 66C36 54 40 50 45 46M68 66C64 54 60 50 55 46'),
    p('d4', 'Nói nhỏ vào tai', 'Un secret à l’oreille', 'Whisper a secret', [[36, 34, 14, 12, 'o', 'c'], [66, 34, 14, 0, 's', 'h']], 'M46 48c2-6 4-9 6-10'),
    p('d5', 'Thơm má', 'Un bisou sur la joue', 'Kiss on the cheek', [[37, 34, 14, 12, 'k', 'c'], [65, 36, 14, 0, 's', 'c']]),
    p('d6', 'Cụng trán', 'Front contre front', 'Foreheads together', [[36, 35, 14, 20, 's', 'c'], [64, 35, 14, -20, 's', 'c']]),
    p('d7', 'Làm mặt xấu', 'La pire grimace', 'Silly faces', [[33, 34, 14, -14, 't', 'w'], [67, 34, 14, 14, 'j', 'h']]),
    p('d8', 'Tự do!', 'Comme tu veux !', 'Anything goes!', [[34, 38, 13, -10, 's', 'h'], [66, 38, 13, 10, 'o', 'h']], 'M18 66C12 48 10 34 14 20M82 66C88 48 90 34 86 20'),
  ],
  solo: [
    p('s1', 'Cười thật tươi', 'Ton plus grand sourire', 'Your biggest smile', [[50, 34, 17, 0, 's', 'h']]),
    p('s2', 'Ngửi hoa', 'Sens une fleur', 'Smell a flower', [[52, 32, 16, -10, 'n', 'c']], 'M34 48m-6 0a3 3 0 1 1 6 0 3 3 0 1 1-6 0M31 42a4 4 0 1 1 .1 0M24 48a4 4 0 1 1 .1 0M37 48a4 4 0 1 1 .1 0M31 54a4 4 0 1 1 .1 0M33 56C35 64 38 68 40 74'),
    p('s3', 'Nghiêng đầu', 'Penche la tête', 'Tilt your head', [[48, 34, 17, 22, 's', 'o']]),
    p('s4', 'Giơ tay chữ V', 'Deux doigts en V', 'Peace sign', [[42, 34, 16, -6, 's', 'o']], 'M72 62V44M72 44L66 26M73 44L80 26M66 48c4-4 10-4 13 0v8c-2 5-10 6-13 0Z'),
    p('s5', 'Phồng má', 'Gonfle les joues', 'Puff your cheeks', [[50, 34, 19, 0, 'k', 'o']], 'M26 40c-3-5 2-9 6-6M74 40c3-5-2-9-6-6'),
    p('s6', 'Nháy mắt', 'Un clin d’œil', 'Wink', [[50, 34, 17, 6, 's', 'w']]),
    p('s7', 'Giả làm mèo', 'Fais le chat', 'Be a cat', [[50, 36, 16, 0, 's', 'h']], 'M36 26L35 10L46 20M64 26L65 10L54 20M22 54c0-7 11-7 11 0v6H22ZM67 54c0-7 11-7 11 0v6H67Z'),
    p('s8', 'Tự do!', 'Comme tu veux !', 'Anything goes!', [[50, 36, 16, -8, 'o', 'h']], 'M28 66C18 50 16 34 20 18M72 66C82 50 84 34 80 18'),
  ],
  group: [
    p('g1', 'Khoác vai nhau', 'Bras dessus, bras dessous', 'Arms around shoulders', [[24, 34, 11, 6, 's', 'o'], [50, 30, 11, 0, 's', 'h'], [76, 34, 11, -6, 's', 'o']], 'M30 56C38 48 62 48 70 56'),
    p('g2', 'Cùng chỉ vào một người', 'Montrez tous la même personne', 'All point at one person', [[20, 34, 10, 0, 's', 'o'], [50, 34, 12, 0, 'o', 'h'], [80, 34, 10, 0, 's', 'o']], 'M22 58L36 44M32 44h5v5M78 58L64 44M68 44h-5v5'),
    p('g3', 'Giả vờ ngạc nhiên', 'Faites les surpris', 'Act surprised', [[24, 36, 11, -8, 'o', 'h'], [50, 32, 11, 0, 'o', 'h'], [76, 36, 11, 8, 'o', 'h']]),
    p('g4', 'Xếp chồng đầu lên nhau', 'Empilez vos têtes', 'Stack your heads', [[46, 15, 10, 8, 's', 'o'], [54, 36, 10, -8, 's', 'o'], [46, 57, 10, 8, 's', 'o']]),
    p('g5', 'Cùng nhìn lên trời', 'Tous les yeux au ciel', 'Everyone look up', [[24, 38, 11, -14, 's', 'c'], [50, 36, 11, 0, 'n', 'c'], [76, 38, 11, 14, 's', 'c']], 'M50 16V7M46 10l4-4 4 4'),
    p('g6', 'Làm mặt xấu', 'La pire grimace', 'Silly faces', [[24, 34, 11, -14, 't', 'w'], [50, 34, 11, 6, 'j', 'h'], [76, 34, 11, 14, 't', 'c']]),
    p('g7', 'Ôm nhau thật chặt', 'Un gros câlin', 'Big group hug', [[36, 36, 11, 14, 's', 'c'], [51, 26, 11, 0, 's', 'c'], [66, 36, 11, -14, 's', 'c']], 'M28 58C40 50 60 50 72 58M30 64C42 57 58 57 70 64'),
    p('g8', 'Tự do!', 'Comme vous voulez !', 'Anything goes!', [[24, 38, 11, -10, 's', 'h'], [50, 32, 11, 0, 'o', 'h'], [76, 38, 11, 10, 's', 'h']], 'M10 62C6 48 6 36 10 24M90 62C94 48 94 36 90 24'),
  ],
};

export type Guide = PoseSet | 'friends' | 'mixed' | 'noGuide';
export const GUIDES: Guide[] = ['duo', 'friends', 'solo', 'group', 'mixed', 'noGuide'];
/** Among friends: the two-person poses that do not assume a couple, completed by three others. */
const FRIENDS: Pose[] = [POSES.duo[0], POSES.duo[3], POSES.solo[3], POSES.duo[2], POSES.group[2], POSES.solo[4], POSES.duo[6], POSES.duo[7]];
const poseSet = (g: PoseSet | 'friends') => (g === 'friends' ? FRIENDS : POSES[g]);

/** The poses of a session. “Tự do!” stays last. */
export function choosePoses(guide: Guide, n: number, random: () => number = Math.random): (Pose | null)[] {
  if (guide === 'noGuide') return Array.from({ length: n }, () => null);
  if (guide !== 'mixed') { const l = poseSet(guide); return n >= l.length ? l.slice(0, n) : [...l.slice(0, n - 1), l[l.length - 1]]; }
  const pool = [...POSES.duo, ...POSES.solo, ...POSES.group].filter((x) => !x.id.endsWith('8'));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return [...pool.slice(0, n - 1), POSES.duo[7]];
}
/** Another idea, not in the session. */
export function otherPose(guide: Guide, taken: (Pose | null)[], random: () => number = Math.random): Pose | null {
  const pool = (guide === 'mixed' || guide === 'noGuide' ? [...POSES.duo, ...POSES.solo, ...POSES.group] : poseSet(guide)).filter((x) => !taken.some((y) => y?.id === x.id));
  const more = pool.length ? pool : POSES.solo.filter((x) => !taken.some((y) => y?.id === x.id));
  return more.length ? more[Math.floor(random() * more.length)] : null;
}
