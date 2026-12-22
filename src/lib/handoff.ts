/**
 * Browsers built into apps (Instagram, Facebook and other Android web views) cannot save files, print, or open the share sheet.
 * There the share and spec dialogs offer a link that opens the same card in a real browser instead.
 */
const UA = navigator.userAgent;
export const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|; wv\)/.test(UA);
export const ANDROID = /Android/i.test(UA);

export type Handoff = { open?: 'share' | 'spec'; drink?: string; cards?: string[]; swap?: string[]; format?: string };
const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : undefined);
const SETTINGS = ['lang', 'units', 'night'] as const;
const VALID: Record<(typeof SETTINGS)[number], unknown[]> = { lang: ['en', 'hi'], units: ['ml', 'spoons'], night: [true, false] };

/** Reads ?open=... once at startup, carries the settings over, and cleans the address bar. */
function readHandoff(): Handoff {
  const q = new URLSearchParams(location.search), open = q.get('open');
  if (open !== 'share' && open !== 'spec') return {};
  const drink = q.get('drink') || undefined;
  try {
    for (const k of SETTINGS) { const v = VALID[k].find(x => String(x) === q.get(k)); if (v !== undefined) localStorage.setItem('zpl-' + k, JSON.stringify(v)); }
    history.replaceState(null, '', location.pathname + (drink ? '#drink=' + encodeURIComponent(drink) : ''));
  } catch { /* private mode */ }
  return { open, drink, cards: list(q.get('cards')), swap: list(q.get('swap')), format: q.get('format') || undefined };
}
export const handoff = readHandoff();

/** The address that reopens this dialog in another browser, with the same swaps, language and units. */
export function handoffUrl(h: Handoff): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(h)) if (v?.length) q.set(k, String(v));
  for (const k of SETTINGS) { try { const v = localStorage.getItem('zpl-' + k); if (v) q.set(k, String(JSON.parse(v))); } catch { /* private mode */ } }
  return `${location.origin}${location.pathname}?${q}`;
}
/** Android's way of asking an in-app browser to hand a page to Chrome. */
export const chromeUrl = (url: string) =>
  `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=${location.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
