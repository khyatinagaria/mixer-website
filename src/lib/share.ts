export type CardView = {
  name: string; section?: string; photo: string; color_hex: string;
  lines: string[]; steps: string[]; flavor: number[]; tags?: string[];
};

/** Draws the full recipe on a 1080x1350 card. Text shrinks to fit; a very long recipe makes the card taller rather than overlapping. */
export async function recipeCard(v: CardView, night: boolean): Promise<HTMLCanvasElement> {
  const [img] = await Promise.all([load(v.photo), ...fonts(v.name + v.lines.join(''))]);
  const W = 1080, PAD = 80, BAND = 470, RIGHT = W - PAD, c = document.createElement('canvas'); c.width = W; c.height = 1350;
  let g = c.getContext('2d')!;
  const bg = night ? '#1C120C' : '#F4EBDD', ink = night ? '#F4EBDD' : '#2B1A12', accent = night ? '#E59A3C' : '#D9622B', quiet = night ? '#B9A58F' : '#7A6450';
  // measure first: ingredients on the left, flavor bars on the right, then the steps, then the footer
  const TOP = 560, HEAD = 44, FOOT = 110, FX = 660, AX = ['Sweet', 'Sour', 'Bitter', 'Creamy', 'Fizzy'], BAR = 52;
  const items = table(g, v.lines.map(amountAndName), FX - 50 - PAD, 32, 22, 420);
  const stepsY = TOP + HEAD + Math.max(items.height, AX.length * BAR) + 60;
  const steps = table(g, v.steps.map((s, i) => [`${i + 1}.`, s]), W - PAD * 2, 30, 22, 1350 - FOOT - stepsY - HEAD);
  const H = Math.max(1350, Math.ceil(stepsY + HEAD + steps.height + FOOT));
  if (H !== c.height) { c.height = H; g = c.getContext('2d')!; }

  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // colored band in the drink's own color
  g.fillStyle = v.color_hex; g.fillRect(0, 0, W, BAND);
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 0, W, BAND);
  // the real photo of the drink, on a soft light so dark drinks stand out from the band
  if (img) {
    const k = Math.min(330 / img.width, 400 / img.height), w = img.width * k, h = img.height * k, cx = PAD + 165;
    const glow = g.createRadialGradient(cx, BAND / 2, 20, cx, BAND / 2, 230); glow.addColorStop(0, 'rgba(255,250,240,.6)'); glow.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = glow; g.fillRect(0, 0, cx + 230, BAND);
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.imageSmoothingQuality = 'high';
    g.drawImage(img, cx - w / 2, (BAND - h) / 2, w, h); g.restore();
  }
  // title and section, centered on the photo: shrink until the longest word fits and it takes at most 4 lines
  const TX = 460, TW = RIGHT - TX, title = v.name.toUpperCase();
  let fs = 84;
  for (; fs > 32; fs -= 4) { g.font = `800 ${fs}px ${SERIF}`; const l = lines(g, title, TW); if (l.length <= (fs > 56 ? 3 : 4) && l.every(x => g.measureText(x).width <= TW)) break; }
  const tl = lines(g, title, TW), lh = fs * 1.08, ty = (BAND - (tl.length * lh + 50)) / 2 + fs * 0.88;
  g.textAlign = 'left'; g.fillStyle = '#FFF8EC'; tl.forEach((l, i) => g.fillText(l, TX, ty + i * lh));
  g.font = `500 28px ${SANS}`; g.fillStyle = 'rgba(255,248,236,.92)';
  g.fillText(fit(g, v.section || 'Zero-Proof Mixology Lab', TW), TX, ty + (tl.length - 1) * lh + 54);

  const head = (text: string, x: number, y: number) => { g.fillStyle = accent; g.font = `700 26px ${SANS}`; g.fillText(text, x, y); };
  head('WHAT YOU NEED', PAD, TOP); drawTable(g, items, PAD, TOP + HEAD - 14, ink);
  head('FLAVOR', FX, TOP);
  const mx = Math.max(0.6, ...v.flavor), bx = FX + 110, bw = RIGHT - bx;
  AX.forEach((a, i) => {
    const y = TOP + HEAD - 14 + i * BAR; g.fillStyle = ink; g.font = `500 26px ${SANS}`; g.fillText(a, FX, y + 27);
    g.fillStyle = night ? '#3A2618' : '#E6D6BE'; g.fillRect(bx, y + 6, bw, 26); g.fillStyle = accent; g.fillRect(bx, y + 6, bw * Math.min(1, v.flavor[i] / mx), 26);
  });
  head('HOW TO MAKE IT', PAD, stepsY); drawTable(g, steps, PAD, stepsY + HEAD - 14, ink);
  g.fillStyle = quiet; g.font = `500 24px ${SANS}`; g.fillText('Zero-Proof Mixology Lab', PAD, H - 50);
  return c;
}

export type PhotoCard = { name: string; kicker: string; photo: string; colors: string[]; lines: string[]; more: number; badges: string[]; heading: string; url: string };

const load = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const fonts = (text: string) => ['800 80px Fraunces', '500 30px "DM Sans"', '700 30px "DM Sans"', '800 80px Mukta', '500 30px Mukta', '700 30px Mukta'].map(f => document.fonts?.load(f, text).catch(() => null));
const SANS = '"DM Sans", Mukta, Arial, sans-serif', SERIF = 'Fraunces, Mukta, Georgia, serif';

/** A photo-led card: 'post' is 1080x1350 (Instagram feed, WhatsApp chat), 'story' is 1080x1920 (Instagram story, WhatsApp status). */
export async function photoCard(v: PhotoCard, format: 'post' | 'story'): Promise<HTMLCanvasElement> {
  const W = 1080, H = format === 'story' ? 1920 : 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const [img] = await Promise.all([load(v.photo), ...fonts(v.name + v.kicker + v.heading + v.lines.join('') + v.badges.join(''))]);
  const INK = '#2B1A12', CREAM = '#F4EBDD', ORANGE = '#D9622B', PAD = 80;
  const top = format === 'story' ? 210 : 90; // stories keep the top and bottom clear for the app's own buttons
  g.fillStyle = CREAM; g.fillRect(0, 0, W, H);
  g.textAlign = 'left'; g.fillStyle = ORANGE; g.font = `700 30px ${SANS}`; g.fillText(fit(g, v.kicker.toUpperCase(), W - PAD * 2), PAD, top);
  let fs = 104; const title = v.name, TL = /[\u0900-\u097F]/.test(title) ? 1.25 : 1.12; // Hindi letters are taller
  for (; fs > 48; fs -= 4) { g.font = `800 ${fs}px ${SERIF}`; const l = lines(g, title, W - PAD * 2); if (l.length <= 2 && l.every(x => g.measureText(x).width <= W - PAD * 2)) break; }
  g.fillStyle = INK; const tl = lines(g, title, W - PAD * 2); tl.forEach((l, i) => g.fillText(l, PAD, top + 30 + fs * (i * TL + 0.95)));
  const headEnd = top + 30 + fs * ((tl.length - 1) * TL + 1.15);

  // the ingredient block sits at the bottom; the photo takes whatever is left
  const rows = v.lines.slice(0, format === 'story' ? 9 : 7), left = v.more + v.lines.length - rows.length;
  const foot = H - (format === 'story' ? 230 : 70);
  const story = format === 'story', tw = story ? W - PAD * 2 : W * 0.5 - PAD - 10, MORE = left > 0 ? 50 : 0;
  // the footer rule is at foot - 52, so the ingredients have to end above that
  const items = table(g, rows.map(amountAndName), tw, 34, 22, story ? 560 : foot - 90 - (headEnd + 104) - MORE);
  const panelTop = story ? foot - 90 - items.height - MORE - 54 : headEnd + 30;
  const box = story ? { x: PAD, y: headEnd + 30, w: W - PAD * 2, h: panelTop - headEnd - 60 } : { x: W * 0.5, y: headEnd + 20, w: W * 0.5 - 50, h: foot - headEnd - 110 };
  const cx = box.x + box.w / 2, cy = box.y + box.h * 0.56, r = Math.min(box.w * (story ? 0.44 : 0.54), box.h * 0.46);
  const gr = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gr.addColorStop(0, v.colors[0]); gr.addColorStop(1, v.colors[1]);
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  if (img) {
    const k = Math.min(box.w / img.width, box.h / img.height), w = img.width * k, h = img.height * k;
    g.save(); g.shadowColor = 'rgba(43,26,18,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 18; g.imageSmoothingQuality = 'high';
    g.drawImage(img, cx - w / 2, box.y + (box.h - h) / 2, w, h); g.restore();
  }
  let y = panelTop + (story ? 40 : 60);
  g.fillStyle = ORANGE; g.font = `700 30px ${SANS}`; g.fillText(v.heading, PAD, y); y += 14;
  drawTable(g, items, PAD, y, INK); y += items.height;
  if (left > 0) { y += MORE; g.fillStyle = '#7A6450'; g.font = `500 30px ${SANS}`; g.fillText(`+ ${left}`, PAD, y - 12); }
  if (!story && v.badges.length) { y += 30; g.font = `700 26px ${SANS}`;
    for (const b of v.badges.slice(0, 3)) { const w = g.measureText(b).width + 44; if (y + 54 > foot - 60) break; g.fillStyle = '#E9DAC2'; g.beginPath(); g.roundRect(PAD, y, w, 50, 25); g.fill(); g.fillStyle = INK; g.fillText(b, PAD + 22, y + 34); y += 62; } }
  g.fillStyle = INK; g.fillRect(PAD, foot - 52, W - PAD * 2, 3);
  g.font = `700 32px ${SANS}`; g.fillText('Zero-Proof Mixology Lab', PAD, foot);
  g.textAlign = 'right'; g.font = `500 30px ${SANS}`; g.fillText(fit(g, v.url, 500), W - PAD, foot); g.textAlign = 'left';
  return c;
}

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
type Table = { size: number; lh: number; gap: number; col: number; rows: { key: string; text: string[] }[]; height: number };
/** Ingredient lines arrive as "22 ml  Lemon juice": the amount, two spaces, the name. */
const amountAndName = (l: string): [string, string] => { const i = l.indexOf('  '); return i < 0 ? ['', l] : [l.slice(0, i), l.slice(i).trim()]; };
/** Lays out rows as a narrow key column and a wrapped text column, at the largest size from `max` down to `min` that fits `maxH`. */
function table(g: CanvasRenderingContext2D, rows: [string, string][], w: number, max: number, min: number, maxH: number): Table {
  for (let size = max; ; size -= 1) {
    const lh = Math.round(size * 1.28), gap = Math.round(size * 0.4);
    g.font = `700 ${size}px ${SANS}`; const col = Math.max(0, ...rows.map(r => (r[0] ? g.measureText(r[0]).width + size * 0.5 : 0)));
    g.font = `500 ${size}px ${SANS}`; const out = rows.map(([key, text]) => ({ key, text: lines(g, text, w - col) }));
    const height = out.reduce((t, r) => t + r.text.length * lh + gap, 0);
    if (size <= min || (height <= maxH && out.every(r => r.text.every(l => g.measureText(l).width <= w - col)))) return { size, lh, gap, col, rows: out, height };
  }
}
/** Draws a table with its top edge at y. */
function drawTable(g: CanvasRenderingContext2D, t: Table, x: number, y: number, ink: string) {
  g.fillStyle = ink;
  for (const r of t.rows) {
    g.font = `700 ${t.size}px ${SANS}`; g.fillText(r.key, x, y + t.size);
    g.font = `500 ${t.size}px ${SANS}`; for (const l of r.text) { g.fillText(l, x + t.col, y + t.size); y += t.lh; }
    y += t.gap;
  }
}

function lines(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  out.push(line); return out;
}
function fit(g: CanvasRenderingContext2D, text: string, maxW: number) { while (g.measureText(text).width > maxW && text.length > 4) text = text.slice(0, -2); return text; }
