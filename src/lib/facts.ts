import type { Drink } from './data';
import { unlistedNeeds } from './needs';

/** Things worked out from a recipe once, when the data loads. */
export type Facts = {
  /** sweet, sour, bitter, spicy, fizzy, each 0 to 1 */ taste: number[];
  sugarFree: boolean; kid: boolean; caffeine: 'none' | 'trace' | 'yes';
  /** things the recipe needs that have no pantry chip */ needs: string[];
};
export const TASTES = ['Sweet', 'Sour', 'Bitter', 'Spicy', 'Fizzy'] as const;

const HEAT: Record<string, number> = { chili: 0.7, black_pepper: 0.35, ginger: 0.35, ginger_syrup: 0.4, ginger_beer: 0.4, chai_concentrate: 0.4, chaat_masala: 0.3, mustard_seed: 0.3, clove: 0.2, cinnamon: 0.2, garlic: 0.15 };
const clamp = (v: number) => Math.max(0, Math.min(1, v));

// The dataset's diet flags come from the ingredient list. A few recipes name something in the method that has no
// ingredient of its own (chai from a tea bag, a spoon of ghee), so those flags are corrected here.
const HAS_CAFFEINE = new Set(['mexican_coffee', 'creamy_banana_chai_frappe', 'iced_oolong_tea', 'huhwang_cha_korean_yellow_tea', 'korean_plum_ginger_spritzer_plum_zest']);
const TRACE_CAFFEINE = new Set(['dalgona_milk_tea_decaf_black_tea', 'virgin_black_forest_cherry_fizz', 'cookies_cream_shake']); // decaf and chocolate
const HAS_DAIRY = new Set(['turmeric_pepper_golden_brew', 'mogra_jasmine_nectar_sharbat']);

const NOT_NUTS = /nut[- ]milk bag|coconuts?|nutmeg|nutty|chestnuts?|foxnuts?|badam pisin/g;
const NUTS = /almond|cashew|pistachio|peanut|walnut|hazelnut|pecan|\bnuts?\b|thandai/;
const LOOSE_HONEY = /without sugar or honey|or honey|honey or|honey if|if using honey|optional honey|honeydew/g;
const OPTIONAL_SWEET = /without sugar or honey|(?:sugar|honey|syrup)[^.,;]{0,25}(?:if (?:you like|desired|using|only)|optional)|optional (?:sugar|honey)/g;
const SWEET = /sugar|honey|syrup|jaggery|\bgur\b|sweeten|condensed|mishri|\bdates?\b|cordial/;
const SPIRITY = /(?:zero[- ]proof|alcohol[- ]free|non[- ]alcoholic|ritual)[^.]{0,20}(?:tequila|gin\b|vodka|whisk|spirit|agave|wine)|bitters|rum extract|liqueur/;
const NOT_FOR_KIDS = new Set(['egg_yolk', 'ginseng', 'herbal_leaf', 'tonic', 'apple_cider_vinegar', 'chili']);
const FERMENTED = new Set(['kanji_fermented_black_carrot_drink', 'fiery_ginger_beer_bug', 'neera_fresh_palm_nectar_chilled']);
const CHOCOLATE = ['cocoa', 'chocolate_syrup'];

export function addFacts(d: Drink) {
  const ids = d.ingredients.map(i => i.id);
  const text = [d.name, d.garnish, ...d.steps, ...d.extras].join(' . ').toLowerCase();
  const diet = { ...d.diet };
  const caffeine: Facts['caffeine'] = !diet.caffeine_free || HAS_CAFFEINE.has(d.id) ? 'yes' : TRACE_CAFFEINE.has(d.id) || ids.some(i => CHOCOLATE.includes(i)) ? 'trace' : 'none';
  diet.caffeine_free = caffeine === 'none';
  if (HAS_DAIRY.has(d.id)) { diet.dairy_free = false; diet.vegan = false; }
  if (NUTS.test(text.replace(NOT_NUTS, ''))) diet.nut_free = false;
  if (/honey/.test(text.replace(LOOSE_HONEY, ''))) diet.vegan = false;

  const [sweet, sour, bitter, , fizzy] = d.flavor_vector;
  const spicy = 1 - ids.reduce((left, i) => left * (1 - (HEAT[i] || 0)), 1);
  const sweetened = SWEET.test(text.replace(OPTIONAL_SWEET, ''));
  const needs = unlistedNeeds(d);
  d.diet = diet;
  d.fx = {
    taste: [clamp(sweet / 0.6), clamp(sour / 0.4), clamp(bitter / 0.45), clamp(spicy / 0.8), d.carbonated ? clamp(Math.max(fizzy, 0.45) / 0.55) : 0],
    caffeine, needs,
    sugarFree: diet.sugar_g_est <= 1 && !needs.length && !sweetened,
    kid: caffeine !== 'yes' && spicy < 0.5 && d.flavor_vector[2] < 0.4 && diet.sugar_g_est <= 40
      && !ids.some(i => NOT_FOR_KIDS.has(i)) && !FERMENTED.has(d.id) && !SPIRITY.test(text),
  };
}

/** How close a drink is to the wanted taste, 0 to 1. Only sliders that were moved count. */
export function tasteFit(d: Drink, want: (number | null)[]) {
  let off = 0, n = 0;
  want.forEach((w, i) => { if (w != null) { off += Math.abs(w - d.fx.taste[i]); n++; } });
  return n ? 1 - off / n : 0;
}
