import type { Drink, Ingredient, Lab } from './data';
import { formatAmount, GLASS_ML } from './helpers';
import { drinkName, ingName, translate, type Lang } from './i18n';
import type { SpecView } from './share';

/** Ice cream, banana and the like count as a part of the drink; a handful of mint does not. */
const CREAMY_ACCENT = 15;

/** Liquid parts of a drink as a ratio (smallest pour = 1) and as a share of the glass. */
export function ratios(ings: Drink['ingredients'], ingById: Record<string, Ingredient>) {
  const main = ings.filter(i => i.ml_equiv >= 5 && !['pinch', 'dash'].includes(i.unit) && (ingById[i.id].category !== 'accent' || i.ml_equiv >= CREAMY_ACCENT && ingById[i.id].piece_ml >= 5));
  if (!main.length) return [];
  const unit = Math.min(...main.map(i => i.ml_equiv)), total = main.reduce((s, i) => s + i.ml_equiv, 0);
  return main.map(i => ({ id: i.id, parts: Math.round((i.ml_equiv / unit) * 2) / 2, share: i.ml_equiv / total })).sort((a, b) => b.parts - a.parts);
}

/** Serving temperature guide by how the drink is served. */
export const SERVE_TEMP: Record<string, { en: string; range: string }> = {
  hot: { en: 'Hot', range: '60–65 °C' }, iced: { en: 'Over ice', range: '0–4 °C' }, cold: { en: 'Chilled', range: '4–8 °C' }, blended: { en: 'Blended', range: '0–2 °C' },
};

/** Some source recipes never named a glass, and say so in the data. */
export function glassLabel(d: { glass: string }) {
  const g = d.glass.replace(/\((?=[^)]*(?:page|not specified|type))[^)]*\)/gi, '').replace(/\b(?:over ice|filled with ice|ice-filled|any)\b/gi, '').replace(/\s+/g, ' ').trim();
  return !g || g === 'glass' ? 'Any glass' : g.charAt(0).toUpperCase() + g.slice(1);
}
/** Room for the drink, its ice and a little headspace, rounded up to 50 ml. A small glass (cutting chai) is filled more than once. */
export function glassSize(d: { temp: string; glass: string }, ml: number) {
  const known = GLASS_ML[d.glass], fills = known ? Math.round(ml / known) : 1;
  return fills > 1 ? `${fills} × ${known} ml` : `${Math.ceil((ml * (d.temp === 'iced' ? 1.5 : 1.15)) / 50) * 50} ml+`;
}

export type SpecDrink = { drink: Drink; ingredients: Drink['ingredients']; steps: string[] };
/** Everything written on a spec card, for the screen, the printer and the picture. */
export function specView(lab: Lab, lang: Lang, { drink: d, ingredients, steps }: SpecDrink): SpecView {
  const t = (en: string) => translate(lang, en), name = drinkName(lang, d);
  const by = Object.fromEntries(ratios(ingredients, lab.ingById).map(x => [x.id, x]));
  const temp = SERVE_TEMP[d.temp] || SERVE_TEMP.cold, poured = Math.round(ingredients.reduce((n, i) => n + i.ml_equiv, 0));
  return {
    name, under: lang === 'hi' && name !== d.name ? d.name : undefined, kicker: t(d.section_label), photo: `/photos/${d.id}.webp`,
    facts: [[t('Glass'), glassLabel(d)], [t('Glass size'), glassSize(d, poured)], [t('Serving temperature'), `${t(temp.en)}, ${temp.range}`], [t('Method'), d.build], [t('Garnish'), d.garnish || t('None')], [t('Makes'), `~${poured} ml`]],
    head: [t('Ingredients'), 'ml', t('Ratio'), '%'],
    rows: ingredients.map(i => [ingName(lang, lab.ingById[i.id]), formatAmount(i, 'ml'), by[i.id] ? String(by[i.id].parts) : '', by[i.id] ? String(Math.round(by[i.id].share * 100)) : '']),
    needs: d.fx.needs, steps, footer: 'Zero-Proof Mixology Lab · mixmydrink.netlify.app',
  };
}
