import { createContext, useContext } from 'react';
import type { Drink, Ingredient } from './data';
import { DRINK_HI, ING_HI, UI_HI } from './hindi';

export type Lang = 'en' | 'hi';
export const LangContext = createContext<Lang>('en');

/** UI text: the English string is the key. Anything without a Hindi entry stays in English. */
export const translate = (lang: Lang, en: string) => (lang === 'hi' ? UI_HI[en] || en : en);
export const shortEn = (n: string) => n.replace(/ \(.*\)/, '');
export const ingName = (lang: Lang, i: Ingredient) => (lang === 'hi' && ING_HI[i.id] ? ING_HI[i.id][0] : shortEn(i.name));
export const drinkName = (lang: Lang, d: { id: string; name: string }) => (lang === 'hi' && DRINK_HI[d.id]) || d.name;

export function useLang() {
  const lang = useContext(LangContext);
  return { lang, t: (en: string) => translate(lang, en), ing: (i: Ingredient) => ingName(lang, i), drink: (d: Pick<Drink, 'id' | 'name'>) => drinkName(lang, d) };
}

/** Finds an ingredient by its English name, its Hindi name, or the Hindi name typed in English letters ("pudina", "haldi"). */
export function ingredientMatches(i: Ingredient, q: string) {
  const hi = ING_HI[i.id];
  return i.name.toLowerCase().includes(q) || !!hi && (hi[0].includes(q) || hi[1].includes(q));
}
