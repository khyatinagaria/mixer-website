import type { Drink, Ingredient } from './data';

/** Pantry items that count as each other when matching drinks (the chocolate syrup chip says "/ cocoa"). */
export const SAME: Record<string, string[]> = { chocolate_syrup: ['cocoa'], cocoa: ['chocolate_syrup'] };
/** Substitutes in the data that thin a drink out rather than replace the ingredient, so they don't make a drink "ready". */
const WEAK = new Set(['sabja>black_pepper', 'yogurt>milk']);
/** One pantry chip stands for many different herbs, flowers or fruits: the recipe says which. */
const BROAD = new Set(['herbal_leaf', 'edible_flower', 'ginseng', 'dried_fruit', 'fruit_cheong']);

export type Match = {
  /** needed and not in the pantry: ingredient ids, or free text for things that have no pantry chip */ missing: string[];
  subs: { needs: string; use: string; note: string }[]; /** nice to have, not in the pantry */ optional: string[];
  /** pantry items this drink uses */ used: number; /** "herbs" and similar: check the recipe for the exact one */ broad: boolean;
};

export const has = (id: string, pantry: Set<string>) => id === 'water' || pantry.has(id) || (SAME[id] || []).some(x => pantry.has(x));

export function matchPantry(d: Drink, pantry: Set<string>, ingById: Record<string, Ingredient>, diet: string[]): Match {
  const m: Match = { missing: [], subs: [], optional: [], used: 0, broad: false };
  // a swap must not break the diet that was asked for (black tea instead of barley tea is not caffeine-free)
  const wants = (...f: string[]) => f.some(x => diet.includes(x));
  const okSub = (id: string) => {
    const i = ingById[id], is = (f: string) => i.flags.includes(f);
    return !(is('caffeine') && wants('caffeine_free', 'kid_friendly')) && !(is('dairy') && wants('dairy_free', 'vegan')) && !(is('honey') && wants('vegan'))
      && !(is('nut') && wants('nut_free')) && !(i.sugar_g_per_100ml > 5 && wants('sugar_free'));
  };
  const core = new Set(d.core_ingredients);
  for (const { id } of d.ingredients) {
    if (has(id, pantry)) { if (id !== 'water') { m.used++; if (BROAD.has(id)) m.broad = true; } continue; }
    const s = ingById[id].substitutes.find(x => pantry.has(x.id) && !WEAK.has(id + '>' + x.id) && okSub(x.id));
    if (s) { m.subs.push({ needs: id, use: s.id, note: s.note }); m.used++; continue; }
    (core.has(id) ? m.missing : m.optional).push(id);
  }
  m.missing.push(...d.fx.needs);
  return m;
}

/** Single ingredients that would unlock the most drinks. */
export function unlocks(rows: { match?: Match }[], ingById: Record<string, Ingredient>, limit = 5) {
  const n: Record<string, number> = {};
  for (const r of rows) { const id = r.match?.missing[0]; if (id && ingById[id]) n[id] = (n[id] || 0) + 1; }
  return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id, count]) => ({ id, count }));
}
