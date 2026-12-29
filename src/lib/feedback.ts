import { z } from 'zod';

export const NOTE_MAX = 1500, CONTACT_MAX = 120;
export const MOODS = ['love', 'ok', 'bad'] as const;
export type Mood = (typeof MOODS)[number];
const NO_CONTROLS = /^[^\p{Cc}\u202A-\u202E\u2066-\u2069]*$/u;

/** What the form sends, and nothing else: no photo, no name from the gift link, no measurement of the device. */
export const Feedback = z.strictObject({
  note: z.string().max(NOTE_MAX),
  mood: z.enum(MOODS).nullable(),
  contact: z.string().max(CONTACT_MAX).regex(NO_CONTROLS),
  lang: z.enum(['vi', 'fr', 'en']),
  site: z.string().max(200),                 // hidden field: only a bot fills it in
}).refine((a) => a.note.trim() !== '' || a.mood !== null);
export type Feedback = z.infer<typeof Feedback>;

const LABEL: Record<Mood, string> = { love: 'loves it', ok: 'it’s okay', bad: 'needs work' };
/** The email, in plain text: nothing a visitor writes is interpreted. */
export function letter(a: Feedback) {
  const contact = a.contact.trim(), mail = z.email().safeParse(contact);
  return {
    subject: `Photobooth, some feedback${a.mood ? `: ${LABEL[a.mood]}` : ''}`,
    text: [a.note.trim() || '(no message)', '', `Mood: ${a.mood ? LABEL[a.mood] : 'not given'}`, `Contact: ${contact || 'not left'}`, `Language: ${a.lang}`].join('\n'),
    ...(mail.success ? { reply_to: mail.data } : {}),
  };
}

/** Slows bursts down: `max` sends per `duration` and per address. In memory, so per instance: a speed bump, not a wall. */
export function limiter(max: number, duration: number) {
  const seen = new Map<string, number[]>();
  return (who: string, now = Date.now()) => {
    const l = (seen.get(who) ?? []).filter((t) => now - t < duration); if (l.length >= max) { seen.set(who, l); return false; }
    l.push(now); seen.delete(who); seen.set(who, l); if (seen.size > 500) seen.delete(seen.keys().next().value!); return true;
  };
}
