const load = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const fonts = (text: string) => ['800 80px Fraunces', '500 30px "DM Sans"', '700 30px "DM Sans"', '800 80px Mukta', '500 30px Mukta', '700 30px Mukta'].map(f => document.fonts?.load(f, text).catch(() => null));
const SANS = '"DM Sans", Mukta, Arial, sans-serif', SERIF = 'Fraunces, Mukta, Georgia, serif';

export type SpecView = { name: string; under?: string; kicker: string; photo: string; facts: [string, string][]; head: string[]; rows: string[][]; needs: string[]; steps: string[]; footer: string };

/** The spec card as a picture: the same layout as on screen, 1080 px wide and as tall as the recipe needs. */
export async function specCard(v: SpecView): Promise<HTMLCanvasElement> {
  const [img] = await Promise.all([load(v.photo), ...fonts([v.name, v.kicker, ...v.facts.flat(), ...v.head, ...v.rows.flat(), ...v.steps].join(''))]);
  const W = 1080, M = 24, L = 84, R = W - L, c = document.createElement('canvas'); c.width = W;
  const g = c.getContext('2d')!, INK = '#1d1410', QUIET = '#5d4a3c', LINE = '#d6cabb';
  // the height is only known at the end, and setting it clears the canvas, so collect the drawing first
  const ops: (() => void)[] = [];
  let y = 84;
  const type = (font: string, color: string, spacing: number) => { g.font = font; g.fillStyle = color; g.letterSpacing = spacing + 'px'; };
  /** Wrapped text with its top at `top`; returns its height. */
  const put = (s: string, x: number, top: number, w: number, size: number, o: { weight?: number; color?: string; family?: string; spacing?: number; lh?: number; right?: boolean } = {}) => {
    const { weight = 400, color = INK, family = SANS, spacing = 0, lh = 1.35, right = false } = o, font = `${weight} ${size}px ${family}`;
    type(font, color, spacing); const ls = lines(g, s, w);
    ops.push(() => { type(font, color, spacing); g.textAlign = right ? 'right' : 'left'; ls.forEach((l, i) => g.fillText(l, x, top + size + i * size * lh)); });
    return ls.length * size * lh;
  };
  const rule = (at: number, h: number, color: string) => ops.push(() => { g.fillStyle = color; g.fillRect(L, at, R - L, h); });

  const PW = 180, PH = 240, TW = R - L - PW - 40, top = y;
  y += put(v.kicker.toUpperCase(), L, y, TW, 28, { weight: 700, color: '#a84312', spacing: 3 }) + 6;
  let fs = 72; for (; fs > 44; fs -= 4) { type(`800 ${fs}px ${SERIF}`, INK, 0); if (lines(g, v.name, TW).every(l => g.measureText(l).width <= TW)) break; }
  y += put(v.name, L, y, TW, fs, { weight: 800, family: SERIF, lh: /[\u0900-\u097F]/.test(v.name) ? 1.3 : 1.12 }) + 8;
  if (v.under) y += put(v.under, L, y, TW, 30, { color: QUIET });
  if (img) {
    const k = Math.min(PW / img.width, PH / img.height), w = img.width * k, h = img.height * k;
    ops.push(() => { g.imageSmoothingQuality = 'high'; g.drawImage(img, R - PW / 2 - w / 2, top + (PH - h) / 2, w, h); });
    y = Math.max(y, top + PH);
  }
  y += 22; rule(y, 5, INK); y += 32;

  const FW = (R - L - 40) / 2;
  for (let i = 0; i < v.facts.length; i += 2) {
    y += Math.max(...v.facts.slice(i, i + 2).map(([k, val], n) => {
      const x = L + n * (FW + 40), h = put(k.toUpperCase(), x, y, FW, 24, { color: QUIET, spacing: 2 });
      return h + put(val.charAt(0).toUpperCase() + val.slice(1), x, y + h, FW, 32, { weight: 700 });
    })) + 20;
  }
  y += 14;
  const cols = [R - 210, R - 90, R], NW = 500;
  put(v.head[0].toUpperCase(), L, y, NW, 26, { weight: 700, spacing: 2 });
  v.head.slice(1).forEach((h, i) => put(h.toUpperCase(), cols[i], y, 200, 26, { weight: 700, spacing: 1, right: true }));
  y += 48; rule(y, 2, LINE);
  for (const [name, ...nums] of v.rows) {
    y += 14; nums.forEach((n, i) => put(n, cols[i], y, 230, 32, { right: true }));
    y += put(name, L, y, NW, 32) + 12; rule(y, 2, LINE);
  }
  for (const n of v.needs) { y += 14; y += put('+ ' + n, L, y, R - L, 32) + 12; rule(y, 2, LINE); }
  y += 34;
  v.steps.forEach((s, i) => { put(`${i + 1}.`, L + 44, y, 60, 32, { right: true }); y += put(s, L + 60, y, R - L - 60, 32) + 12; });
  y += 18; y += put(v.footer, L, y, R - L, 26, { color: QUIET });

  c.height = Math.ceil(y + 60);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height);
  g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(M, M, W - M * 2, c.height - M * 2, 28); g.stroke();
  ops.forEach(f => f());
  return c;
}

export const toFile = (c: HTMLCanvasElement, name: string) => new Promise<File>((ok, no) =>
  c.toBlob(b => (b ? ok(new File([b], name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png', { type: 'image/png' })) : no(new Error('no image'))), 'image/png'));
export function saveFile(f: File) {
  const a = document.createElement('a'), u = URL.createObjectURL(f);
  a.download = f.name; a.href = u; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
export const whatsappUrl = (text: string) => 'https://wa.me/?text=' + encodeURIComponent(text);
function lines(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  out.push(line); return out;
}
