import type { Drink, Ingredient } from './data';

/** Regions a drink is known from. Only drinks with a clear home are listed; the rest simply count as Indian. */
export const REGIONS: { id: string; en: string; hi: string; drinks: string[] }[] = [
  { id: 'punjab', en: 'Punjab', hi: 'पंजाब', drinks: ['sweet_lassi', 'salted_mint_lassi', 'punjabi_sweet_malai_lassi', 'namkeen_pudina_lassi', 'lahori_zeera_soda', 'kanji_fermented_black_carrot_drink', 'doodh_patti_chai', 'gur_wali_chai_jaggery_tea_simmered'] },
  { id: 'delhi_up', en: 'Delhi & UP', hi: 'दिल्ली और यूपी', drinks: ['banta_street_goli_soda', 'mohabbat_ka_sharbat_old_delhi_watermelon_milk', 'masala_shikanji', 'jaljeera', 'awadhi_mattha', 'spiced_hing_mattha', 'thandai', 'banarasi_thandai', 'banarasi_paan_shot', 'aam_panna', 'bel_ka_sharbat_wood_apple_tonic', 'falsa_sharbat_sherbet_berry_juice', 'ganne_ka_ras_spiced_sugarcane_juice', 'kanji_fermented_black_carrot_drink'] },
  { id: 'rajasthan', en: 'Rajasthan', hi: 'राजस्थान', drinks: ['imli_ka_amlana_rajasthani_tamarind_cooler', 'khus_sharbat_vetiver_grass_cooler', 'gulkand_rose_lassi', 'masala_chaas'] },
  { id: 'himalaya', en: 'Kashmir & hills', hi: 'कश्मीर और पहाड़', drinks: ['kashmiri_kahwa', 'kashmiri_noon_chai_pink_salt_tea', 'kashmiri_rose_kahwa_infused', 'kashmiri_pink_salt_ginger_tea_salted', 'buransh_juice_himalayan_rhododendron'] },
  { id: 'gujarat', en: 'Gujarat', hi: 'गुजरात', drinks: ['variyali_sharbat_gujarati_fennel_cooler', 'masala_chaas', 'piyush', 'basundi_drink_with_cardamom_poured', 'chikoo_sapota_milkshake'] },
  { id: 'maharashtra', en: 'Maharashtra & Goa', hi: 'महाराष्ट्र और गोवा', drinks: ['kokum_sharbat', 'sol_kadhi', 'piyush', 'mango_mastani', 'pune_mango_mastani_layered_shake', 'dry_fruit_mastani_nut_shake', 'strawberry_mastani_layered', 'masala_doodh', 'cutting_masala_chai', 'kala_khatta_sharbat', 'alphonso_mango_lassi', 'basundi_drink_with_cardamom_poured', 'neera_fresh_palm_nectar_chilled', 'rose_falooda', 'kokum_ginger_sparkling_mule'] },
  { id: 'bihar', en: 'Bihar & East', hi: 'बिहार और पूर्व', drinks: ['namkeen_sattu_sharbat_savory_gram_cooler', 'meetha_sattu_sharbat_sweet_roasted_gram', 'bel_ka_sharbat_wood_apple_tonic', 'makhana_foxnut_milkshake_roasted'] },
  { id: 'tamil_nadu', en: 'Tamil Nadu', hi: 'तमिलनाडु', drinks: ['madurai_jigarthanda', 'nannari_sharbat_sarsaparilla_root_cooler', 'south_indian_filter_coffee', 'south_indian_filter_kaapi', 'cold_filter_coffee_milkshake_blended', 'sambharam_neer_mor_south_indian_buttermilk', 'panakam_south_indian_jaggery_tonic', 'chukku_kappi_dry_ginger_coffee'] },
  { id: 'kerala', en: 'Kerala', hi: 'केरल', drinks: ['fuljar_soda_kerala_spiced_drop_shot', 'sambharam_neer_mor_south_indian_buttermilk', 'karikku_tender_coconut_cooler', 'elaneer_shake_tender_coconut_milkshake', 'pathimugam_kerala_herbal_pink_water_boiled', 'sulaimani_tea_kerala_spiced_black_tea_boiled', 'chukku_kappi_dry_ginger_coffee', 'nannari_sharbat_sarsaparilla_root_cooler', 'jackfruit_kathal_nectar_blended'] },
  { id: 'deccan', en: 'Karnataka & Andhra', hi: 'कर्नाटक और आंध्र', drinks: ['panakam_south_indian_jaggery_tonic', 'south_indian_filter_coffee', 'south_indian_filter_kaapi', 'nannari_sharbat_sarsaparilla_root_cooler', 'sambharam_neer_mor_south_indian_buttermilk'] },
];
export const regionsOf = (id: string) => REGIONS.filter(r => r.drinks.includes(id));

/** Swaps for things an Indian kitchen is more likely to have. `say` finds the ingredient in the method text so it can be rewritten. */
export type Swap = { from: string; to: string; ratio: number; note: string; say?: RegExp; as?: string };
const SUGAR = /\b(?:(?:brown|white|caster|powdered|cane|granulated|raw)\s+)?(?:simple syrup|sugar syrup|sugar)\b/gi;
export const SWAPS: Swap[] = [
  { from: 'simple_syrup', to: 'jaggery', ratio: 1, note: 'Same amount. Grate it and melt it in a splash of warm water first; the drink turns golden and tastes like caramel.', say: SUGAR, as: 'jaggery' },
  { from: 'brown_sugar_syrup', to: 'jaggery', ratio: 1, note: 'Same amount, melted in a little warm water.', say: /\bbrown sugar(?: syrup)?\b/gi, as: 'jaggery' },
  { from: 'kuromitsu', to: 'jaggery', ratio: 1, note: 'Same amount, melted in a little warm water.', say: /\bkuromitsu\b/gi, as: 'jaggery syrup' },
  { from: 'maple_syrup', to: 'jaggery', ratio: 1, note: 'Same amount, melted in a little warm water.', say: /\bmaple syrup\b/gi, as: 'jaggery syrup' },
  { from: 'agave', to: 'jaggery', ratio: 1, note: 'Same amount, melted in a little warm water.', say: /\bagave(?: nectar| syrup)?\b/gi, as: 'jaggery syrup' },
  { from: 'honey', to: 'jaggery', ratio: 1, note: 'Same amount, melted in a little warm water. Also makes the drink vegan if honey was the only issue.', say: /\bhoney\b/gi, as: 'jaggery syrup' },
  { from: 'mint', to: 'tulsi', ratio: 0.6, note: 'Tulsi is stronger, so use a little over half as many leaves. More peppery, less cooling.', say: /\bmint\b/gi, as: 'tulsi' },
  { from: 'basil', to: 'tulsi', ratio: 0.75, note: 'Use three leaves for every four. Tulsi is more clove-like.', say: /\bbasil\b/gi, as: 'tulsi' },
  { from: 'grapefruit_juice', to: 'sweet_lime', ratio: 1, note: 'Mosambi is sweeter and less bitter; add a squeeze of nimbu.', say: /\bgrapefruit juice\b/gi, as: 'mosambi juice' },
  { from: 'yuzu', to: 'lemon_juice', ratio: 1, note: 'Same amount of nimbu; a little orange zest brings back the perfume.', say: /\byuzu juice\b/gi, as: 'nimbu juice' },
  { from: 'berries', to: 'jamun', ratio: 1, note: 'Same weight, seeds removed. Darker and a little drying, which suits fizz and yogurt.', say: /\b(?:mixed berries|blueberries|blackberries|raspberries)\b/gi, as: 'jamun' },
  { from: 'cranberry_juice', to: 'kokum', ratio: 0.3, note: 'Use about a third as much kokum concentrate and top up with water.', say: /\bcranberry juice\b/gi, as: 'kokum' },
  { from: 'elderflower_cordial', to: 'rose_syrup', ratio: 0.7, note: 'Rose syrup is sweeter, so use a bit less.', say: /\belderflower (?:cordial|syrup)\b/gi, as: 'rose syrup' },
  { from: 'peach_puree', to: 'mango_pulp', ratio: 1, note: 'Same amount; thicker, so stir well.', say: /\bpeach (?:pur[eé]e|nectar)\b/gi, as: 'mango pulp' },
  { from: 'passionfruit_puree', to: 'mango_pulp', ratio: 1, note: 'Same amount plus an extra squeeze of nimbu for the sharpness.', say: /\bpassion ?fruit (?:pur[eé]e|pulp)\b/gi, as: 'mango pulp' },
  { from: 'kinako', to: 'sattu', ratio: 1, note: 'Same amount of sattu; also roasted and nutty.', say: /\bkinako\b/gi, as: 'sattu' },
];

/** The desi swaps that apply to one drink (never one it already contains). */
export const swapsFor = (d: Drink): Swap[] => {
  const ids = new Set(d.ingredients.map(i => i.id));
  return SWAPS.filter(s => ids.has(s.from) && !ids.has(s.to));
};

/** A drink with the chosen swaps made: amounts, sugar and method text all follow. */
export function applySwaps(d: Drink, chosen: string[], ingById: Record<string, Ingredient>) {
  const on = swapsFor(d).filter(s => chosen.includes(s.from));
  if (!on.length) return { ingredients: d.ingredients, steps: d.steps, sugar: d.diet.sugar_g_est };
  const by = Object.fromEntries(on.map(s => [s.from, s]));
  let sugar = d.diet.sugar_g_est;
  const merged: Drink['ingredients'] = [];
  for (const i of d.ingredients) {
    const s = by[i.id];
    let next = i;
    if (s) {
      const ml = i.ml_equiv * s.ratio, whole = i.unit === 'pcs' || i.unit === 'leaves';
      next = { id: s.to, unit: i.unit, ml_equiv: Math.round(ml * 10) / 10, amount: whole ? Math.max(1, Math.round(i.amount * s.ratio)) : Math.round(i.amount * s.ratio * 100) / 100 };
      sugar += (ml * ingById[s.to].sugar_g_per_100ml - i.ml_equiv * ingById[i.id].sugar_g_per_100ml) / 100;
    }
    // honey and sugar both becoming jaggery is one line, not two
    const same = merged.find(x => x.id === next.id && x.unit === next.unit);
    if (same && s) { same.amount = Math.round((same.amount + next.amount) * 100) / 100; same.ml_equiv += next.ml_equiv; } else merged.push({ ...next });
  }
  const steps = d.steps.map(t => on.reduce((x, s) => (s.say ? x.replace(s.say, s.as!) : x), t));
  return { ingredients: merged, steps, sugar: Math.max(0, sugar) };
}

/** Lets the pantry matcher and "Your swaps" know about the desi swaps too. */
export function addDesiSubstitutes(ingredients: Ingredient[]) {
  const by = Object.fromEntries(ingredients.map(i => [i.id, i]));
  for (const s of SWAPS) {
    const i = by[s.from];
    if (i && by[s.to] && !i.substitutes.some(x => x.id === s.to)) i.substitutes = [...i.substitutes, { id: s.to, note: s.note }];
  }
}
