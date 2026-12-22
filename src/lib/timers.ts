export type StepTimer = { seconds: number; label: string };

const WORDS: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30, 'a few': 3, 'a couple of': 2 };
const N = '(?:\\d+\\s+\\d/\\d|\\d/\\d|\\d+(?:\\.\\d+)?|a few|a couple of|one|two|three|four|five|ten|fifteen|twenty|thirty|a)';
const TIME = new RegExp(`(every\\s+)?\\b(${N})(?:\\s*(?:to|or|-|–)\\s*(${N}))?[\\s-]*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\\b`, 'gi');
const num = (s: string) => {
  const w = WORDS[s.toLowerCase()]; if (w) return w;
  return s.split(/\s+/).reduce((t, p) => { const [a, b] = p.split('/').map(Number); return t + (b ? a / b : a); }, 0);
};

/** The waiting time a step asks for. A range starts at its shorter end, so nothing over-steeps. */
export function timersIn(text: string): { timers: StepTimer[]; long: string | null } {
  const timers: StepTimer[] = []; let long: string | null = /overnight/i.test(text) ? 'overnight' : null;
  for (const m of text.replace(/½/g, '1/2').replace(/¼/g, '1/4').replace(/¾/g, '3/4').matchAll(TIME)) {
    if (m[1]) continue; // "stirring every 5 minutes" is a rhythm, not a wait
    const u = m[4].toLowerCase(), k = u[0] === 's' ? 1 : u[0] === 'm' ? 60 : 3600, unit = k === 1 ? 'sec' : k === 60 ? 'min' : 'hr';
    const seconds = Math.round(num(m[2]) * k), pretty = (s: string) => (WORDS[s.toLowerCase()] ? String(num(s)) : s);
    const label = `${pretty(m[2])}${m[3] ? '–' + pretty(m[3]) : ''} ${unit}`;
    if (seconds > 3600) { long = long || label; continue; }
    if (seconds >= 5 && !timers.some(t => t.seconds === seconds)) timers.push({ seconds, label });
  }
  return { timers: timers.slice(0, 3), long };
}

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.ceil(s) % 60)).padStart(2, '0')}`;
