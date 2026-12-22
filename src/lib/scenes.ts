import type { Drink } from './data';

const has = (list: string[], ...x: string[]) => x.some(v => list.includes(v));
const creamy = (d: Drink) => d.flavor_vector[3];

/** Weather moods. `fits` decides which drinks are shown, `score` (0 to 1) which come first. */
export const SCENES: { id: string; en: string; icon: string; fits: (d: Drink) => boolean; score: (d: Drink) => number }[] = [
  { id: 'rain', en: "Cozy, it's raining", icon: '🌧', fits: d => d.temp === 'hot' && has(d.mood, 'cozy', 'relax', 'indulge'),
    score: d => (has(d.season, 'monsoon') ? 0.4 : 0) + (has(d.mood, 'cozy') ? 0.3 : 0) + (has(d.vibe, 'chai_break') ? 0.2 : 0) + d.fx.taste[3] * 0.1 },
  { id: 'summer', en: 'Bright & refreshing summer', icon: '☀️', fits: d => d.temp !== 'hot' && has(d.season, 'summer') && has(d.mood, 'refresh', 'hydrate') && creamy(d) < 0.35,
    score: d => (has(d.mood, 'refresh') ? 0.4 : 0) + d.fx.taste[1] * 0.35 + d.fx.taste[4] * 0.25 },
  { id: 'heat', en: 'Scorching hot', icon: '🥵', fits: d => d.temp !== 'hot' && has(d.vibe, 'hot_day_rescue') && !(d.fx.caffeine === 'yes'),
    score: d => (has(d.mood, 'hydrate') ? 0.45 : 0) + (d.ingredients.some(i => i.id === 'black_salt') ? 0.3 : 0) + (creamy(d) < 0.35 ? 0.15 : 0) + (d.diet.low_sugar ? 0.1 : 0) },
  { id: 'humid', en: 'Sticky & humid', icon: '💦', fits: d => d.temp !== 'hot' && creamy(d) < 0.3 && (d.carbonated || d.fx.taste[1] > 0.4),
    score: d => (d.carbonated ? 0.35 : 0) + d.fx.taste[1] * 0.35 + (has(d.season, 'monsoon') ? 0.15 : 0) + (d.ingredients.some(i => ['mint', 'black_salt', 'ginger'].includes(i.id)) ? 0.15 : 0) },
  { id: 'cold', en: 'Cold winter night', icon: '🧣', fits: d => d.temp === 'hot' && has(d.season, 'winter', 'autumn'),
    score: d => (has(d.season, 'winter') ? 0.4 : 0) + (has(d.mood, 'cozy') ? 0.3 : 0) + (has(d.mood, 'indulge') ? 0.2 : 0) + d.fx.taste[3] * 0.1 },
  { id: 'breezy', en: 'Breezy evening', icon: '🍃', fits: d => has(d.season, 'spring', 'autumn') && has(d.mood, 'relax', 'celebrate', 'refresh'),
    score: d => (has(d.mood, 'relax') ? 0.4 : 0) + (has(d.season, 'spring') ? 0.3 : 0) + (has(d.vibe, 'date_night', 'sunday_slowdown') ? 0.3 : 0) },
];
export const sceneById = (id?: string | null) => SCENES.find(s => s.id === id) || null;

/** How well a drink suits the temperature outside: hot drinks fade out by 32°C, cold ones come in from 12°C. */
export function outsideFit(d: Drink, celsius: number) {
  const v = d.temp === 'hot' ? (32 - celsius) / 14 : (celsius - 12) / 12;
  return Math.max(0, Math.min(1, v));
}
