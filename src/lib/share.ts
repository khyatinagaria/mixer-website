import { shapeFor } from './helpers';
import { SHAPES } from './pour';

export type CardView = {
  name: string; section?: string; color_hex: string; layers: { color_hex: string; ml: number; opacity: number }[];
  lines: string[]; steps: string[]; glass: string; flavor: number[]; tags?: string[];
};

/** Draws a 1080x1350 card with the full recipe on it. */
export function recipeCard(v: CardView, night: boolean): HTMLCanvasElement {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const bg = night ? '#1C120C' : '#F4EBDD', ink = night ? '#F4EBDD' : '#2B1A12', accent = night ? '#E59A3C' : '#D9622B', quiet = night ? '#B9A58F' : '#7A6450';
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // colored band in the drink's own color
  const BAND = 470;
  g.fillStyle = v.color_hex; g.fillRect(0, 0, W, BAND);
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 0, W, BAND);
  // glass: the real shape of this drink's glass, scaled to sit inside the band
  const sh = SHAPES[shapeFor(v.glass)], top = sh.rim - 8, bot = 318, sc = Math.min(1.35, 400 / (bot - top));
  g.save(); g.translate(250 - 120 * sc, 35 - top * sc); g.scale(sc, sc);
  const path = new Path2D(sh.d);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(path);
  g.save(); g.clip(path);
  const total = v.layers.reduce((s, l) => s + l.ml, 0) || 1, levelH = (sh.bottom - sh.rim) * 0.84; let y = sh.bottom + 4;
  for (const l of v.layers) { const h = (l.ml / total) * levelH; y -= h; g.globalAlpha = Math.max(0.5, l.opacity); g.fillStyle = l.color_hex; g.fillRect(0, y, 240, h + 1); }
  g.restore(); g.globalAlpha = 1;
  g.lineWidth = 5 / sc; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(path);
  if (sh.extra) g.stroke(new Path2D(sh.extra));
  g.restore();
  // title: shrink until the longest word fits and it takes at most 3 lines
  const TX = 450, TW = W - TX - 50, title = v.name.toUpperCase();
  let fs = 84; g.fillStyle = '#FFF8EC'; g.textAlign = 'left';
  for (; fs > 40; fs -= 4) { g.font = `800 ${fs}px Fraunces, Georgia, serif`; if (Math.max(...title.split(' ').map(w => g.measureText(w).width)) <= TW && lines(g, title, TW).length <= 3) break; }
  const tl = lines(g, title, TW), lh = fs * 1.1, ty = 190 - ((tl.length - 1) * lh) / 2 + fs * 0.3;
  tl.forEach((l, i) => g.fillText(l, TX, ty + i * lh));
  g.font = '500 28px "DM Sans", Arial, sans-serif'; g.fillStyle = 'rgba(255,248,236,.92)';
  g.fillText(fit(g, v.section || 'Zero-Proof Mixology Lab', TW), TX, ty + (tl.length - 1) * lh + 56);
  // ingredients
  let yy = 560; g.fillStyle = accent; g.font = '700 26px "DM Sans", Arial, sans-serif'; g.fillText('WHAT YOU NEED', 80, yy); yy += 20;
  g.fillStyle = ink; g.font = '500 32px "DM Sans", Arial, sans-serif';
  for (const l of v.lines.slice(0, 9)) { yy += 46; g.fillText(l, 80, yy); }
  // flavor bars
  const ax = ['Sweet', 'Sour', 'Bitter', 'Creamy', 'Fizzy'], bx = 640; let by = 580; const mx = Math.max(0.6, ...v.flavor);
  g.fillStyle = accent; g.font = '700 26px "DM Sans", Arial, sans-serif'; g.fillText('FLAVOR', bx, 560);
  ax.forEach((a, i) => { g.fillStyle = ink; g.font = '500 26px "DM Sans", Arial, sans-serif'; g.fillText(a, bx, by + 30);
    g.fillStyle = night ? '#3A2618' : '#E6D6BE'; g.fillRect(bx + 130, by + 10, 270, 26); g.fillStyle = accent; g.fillRect(bx + 130, by + 10, 270 * Math.min(1, v.flavor[i] / mx), 26); by += 52; });
  // steps
  let sy = Math.max(990, yy + 66); g.fillStyle = accent; g.font = '700 26px "DM Sans", Arial, sans-serif'; g.fillText('HOW TO MAKE IT', 80, sy);
  g.fillStyle = ink;
  const steps = v.steps.slice(0, 5), room = H - 90 - (sy + 20);
  let sf = 30; // shrink the method text until every step fits above the footer
  for (; sf > 20; sf -= 2) {
    g.font = `500 ${sf}px "DM Sans", Arial, sans-serif`;
    const n = steps.reduce((t, s, i) => t + lines(g, `${i + 1}. ${s}`, 920).length, 0);
    if (n * (sf + 10) + steps.length * 10 <= room) break;
  }
  g.font = `500 ${sf}px "DM Sans", Arial, sans-serif`;
  steps.forEach((s, i) => { sy += 10; sy = wrap(g, `${i + 1}. ${s}`, 80, sy + sf + 6, 920, sf + 10); });
  g.fillStyle = quiet; g.font = '500 24px "DM Sans", Arial, sans-serif'; g.fillText('Zero-Proof Mixology Lab', 80, H - 50);
  return c;
}

export type PhotoCard = { name: string; kicker: string; photo: string; colors: string[]; lines: string[]; more: number; badges: string[]; heading: string; url: string };

const load = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const SANS = '"DM Sans", Mukta, Arial, sans-serif', SERIF = 'Fraunces, Mukta, Georgia, serif';

/** A photo-led card: 'post' is 1080x1350 (Instagram feed, WhatsApp chat), 'story' is 1080x1920 (Instagram story, WhatsApp status). */
export async function photoCard(v: PhotoCard, format: 'post' | 'story'): Promise<HTMLCanvasElement> {
  const W = 1080, H = format === 'story' ? 1920 : 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const [img] = await Promise.all([load(v.photo), document.fonts?.load('800 80px Fraunces').catch(() => null), document.fonts?.load(`800 80px Mukta`, v.name).catch(() => null)]);
  const INK = '#2B1A12', CREAM = '#F4EBDD', ORANGE = '#D9622B', PAD = 80;
  const top = format === 'story' ? 210 : 90; // stories keep the top and bottom clear for the app's own buttons
  g.fillStyle = CREAM; g.fillRect(0, 0, W, H);
  g.textAlign = 'left'; g.fillStyle = ORANGE; g.font = `700 30px ${SANS}`; g.fillText(fit(g, v.kicker.toUpperCase(), W - PAD * 2), PAD, top);
  let fs = 104; const title = v.name;
  for (; fs > 48; fs -= 4) { g.font = `800 ${fs}px ${SERIF}`; const l = lines(g, title, W - PAD * 2); if (l.length <= 2 && l.every(x => g.measureText(x).width <= W - PAD * 2)) break; }
  g.fillStyle = INK; const tl = lines(g, title, W - PAD * 2); tl.forEach((l, i) => g.fillText(l, PAD, top + 30 + fs * (i + 0.95)));
  const headEnd = top + 30 + fs * (tl.length + 0.15);

  // the ingredient block sits at the bottom; the photo takes whatever is left
  const rows = v.lines.slice(0, format === 'story' ? 9 : 7), left = v.more + v.lines.length - rows.length;
  const foot = H - (format === 'story' ? 230 : 70), lh = 50;
  const story = format === 'story', panelTop = story ? foot - 90 - (rows.length + (left ? 1 : 0)) * lh - 80 : headEnd + 30;
  const box = story ? { x: PAD, y: headEnd + 30, w: W - PAD * 2, h: panelTop - headEnd - 60 } : { x: W * 0.5, y: headEnd + 20, w: W * 0.5 - 50, h: foot - headEnd - 110 };
  const cx = box.x + box.w / 2, cy = box.y + box.h * 0.56, r = Math.min(box.w * (story ? 0.44 : 0.54), box.h * 0.46);
  const gr = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gr.addColorStop(0, v.colors[0]); gr.addColorStop(1, v.colors[1]);
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  if (img) {
    const k = Math.min(box.w / img.width, box.h / img.height), w = img.width * k, h = img.height * k;
    g.save(); g.shadowColor = 'rgba(43,26,18,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 18; g.imageSmoothingQuality = 'high';
    g.drawImage(img, cx - w / 2, box.y + (box.h - h) / 2, w, h); g.restore();
  }
  let y = panelTop + (story ? 40 : 60); const tw = story ? W - PAD * 2 : W * 0.5 - PAD - 10;
  g.fillStyle = ORANGE; g.font = `700 30px ${SANS}`; g.fillText(v.heading, PAD, y); y += 14;
  g.fillStyle = INK; g.font = `500 34px ${SANS}`;
  for (const l of rows) for (const part of lines(g, l, tw).slice(0, 2)) { y += lh; g.fillText(fit(g, part, tw), PAD, y); }
  if (left > 0) { y += lh; g.fillStyle = '#7A6450'; g.fillText(`+ ${left}`, PAD, y); }
  if (!story && v.badges.length) { y += 40; g.font = `700 26px ${SANS}`;
    for (const b of v.badges.slice(0, 3)) { const w = g.measureText(b).width + 44; if (y + 54 > foot - 60) break; g.fillStyle = '#E9DAC2'; g.beginPath(); g.roundRect(PAD, y, w, 50, 25); g.fill(); g.fillStyle = INK; g.fillText(b, PAD + 22, y + 34); y += 62; } }
  g.fillStyle = INK; g.fillRect(PAD, foot - 52, W - PAD * 2, 3);
  g.font = `700 32px ${SANS}`; g.fillText('Zero-Proof Mixology Lab', PAD, foot);
  g.textAlign = 'right'; g.font = `500 30px ${SANS}`; g.fillText(fit(g, v.url, 500), W - PAD, foot); g.textAlign = 'left';
  return c;
}

export const toFile = (c: HTMLCanvasElement, name: string) => new Promise<File>((ok, no) =>
  c.toBlob(b => (b ? ok(new File([b], name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png', { type: 'image/png' })) : no(new Error('no image'))), 'image/png'));
export function saveFile(f: File) {
  const a = document.createElement('a'), u = URL.createObjectURL(f);
  a.download = f.name; a.href = u; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
export const whatsappUrl = (text: string) => 'https://wa.me/?text=' + encodeURIComponent(text);
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); line = w; y += lh; } else line = t; }
  g.fillText(line, x, y); return y;
}

function lines(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  out.push(line); return out;
}
function fit(g: CanvasRenderingContext2D, text: string, maxW: number) { while (g.measureText(text).width > maxW && text.length > 4) text = text.slice(0, -2); return text; }
