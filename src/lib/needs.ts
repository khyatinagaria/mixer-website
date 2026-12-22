import type { Drink } from './data';

/** Real extra ingredients; the import also left a few stray words here ("Dabarah", "INFUSIONS Ingredients"). */
const realExtras = (d: Drink) => d.extras.filter(x => /^[\d½¼¾⅓]/.test(x) && !/optional|soaked$/i.test(x) || /^(melon seeds|whole lychee|fresh grapefruit slice)$/.test(x)).map(x => x.replace(/ \(#\d+\)/, ''));

// Ingredients some recipes call for that have no pantry chip of their own. Without this list the matcher would say
// "Make now" for a rhubarb soda to somebody with only sugar and soda water.
const UNLISTED: [RegExp, string][] = [
  [/rhubarb/, 'rhubarb'], [/tarragon/, 'tarragon'], [/kiwi/, 'kiwi'], [/papaya/, 'papaya'], [/lychees?\b/, 'lychee'], [/jackfruit/, 'jackfruit'], [/muskmelon|cantaloupe|honeydew|(?:korean|oriental|ripe) melon\b(?! seeds)/, 'muskmelon (kharbuja)'],
  [/muscat|kyoho|green grapes/, 'fresh grapes'], [/purple sweet potato|sweet potato/, 'sweet potato'], [/pumpkin(?! spice)|kabocha/, 'pumpkin'], [/sweet corn|corn kernels/, 'sweet corn'], [/chestnuts?\b(?![- ](?:brown|colou?r))/, 'chestnuts'],
  [/biscoff|cookie butter/, 'Biscoff cookies'], [/sandwich cookies/, 'chocolate sandwich cookies'], [/tapioca pearls|\bboba\b/, 'tapioca pearls'], [/mulethi|licorice root/, 'mulethi (licorice root)'],
  [/umeboshi|salted plum/, 'umeboshi (salted plum)'], [/apricots?\b/, 'apricots'], [/\bplums\b|(?:fresh|ripe|sliced|chopped) plum\b/, 'fresh plums'], [/fresh persimmon|ripe persimmon|persimmon (?:flesh|pulp)/, 'fresh persimmon'],
  [/mulberr(?:y|ies)(?! lea)/, 'mulberries (shahtoot)'], [/phalsa|falsa/, 'phalsa berries'], [/karonda/, 'karonda'], [/starfruit/, 'starfruit (kamrakh)'], [/rasbhari|cape gooseberr/, 'rasbhari'], [/sandalwood/, 'sandalwood powder'],
  [/dragon ?fruit/, 'dragonfruit'], [/\bsage\b/, 'sage'], [/celery/, 'celery'], [/kefir/, 'kefir'], [/shrikhand/, 'shrikhand'], [/rabri/, 'rabri'], [/betel lea|paan lea/, 'paan (betel) leaves'], [/paan syrup/, 'paan syrup'],
  [/\beggnog\b(?=[^.]*\b(?:pour|heat|froth|steam|ml|cup))|(?:pour|heat|froth|steam|ml|cup)[^.]*\beggnog\b/, 'eggnog'], [/butterscotch/, 'butterscotch syrup'], [/barley malt|malted barley|yeotgireum/, 'barley malt'], [/kombu\b|kelp/, 'kombu (dried kelp)'],
  [/shiitake/, 'dried shiitake'], [/(?:zero[- ]proof|alcohol[- ]free|non[- ]alcoholic|ritual)[^.,]{0,20}(?:tequila|gin\b|vodka|whiskey|spirit|agave)/, 'alcohol-free spirit'], [/peppermint (?:extract|syrup)/, 'peppermint extract'],
  [/gingerbread syrup/, 'gingerbread syrup'], [/misu[t]?garu/, 'misutgaru powder'], [/kudzu|arrowroot/, 'kudzu starch'], [/anardana/, 'anardana'], [/makhana|foxnuts?/, 'makhana (foxnuts)'], [/thandai (?:powder|paste|masala)/, 'thandai powder'],
  [/pathimugam/, 'pathimugam'], [/protein powder/, 'protein powder'], [/buransh/, 'buransh squash'], [/\bneem\b/, 'neem leaves'], [/quince/, 'quince'], [/custard apple|sitaphal/, 'sitaphal'], [/\bbel\b(?! lea)|wood apple/, 'bel (wood apple) pulp'], [/mogra|jasmine (?:buds?|flowers?|blossoms?|concentrate)/, 'jasmine (mogra) flowers'], [/cream of coconut/, 'cream of coconut'], [/cooked buckwheat/, 'cooked buckwheat'],
];
const COFFEE = ['espresso', 'cold_brew', 'instant_coffee'];
const word = (s: string) => s.toLowerCase().replace(/\(.*\)/, '').replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 3).map(w => w.slice(0, 5));

/** What a drink needs beyond its listed ingredients, as plain text. */
export function unlistedNeeds(d: Drink): string[] {
  const extras = realExtras(d), known = new Set(extras.flatMap(word));
  const text = d.steps.join(' . ').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\bor (?:a |some |fresh )?\w+/g, ' ')
    .split(/[.;]/).filter(s => !/optional|if you like|if desired|if using|garnish|decorate/.test(s)).join(' . ');
  const out = [...extras];
  for (const [re, name] of UNLISTED) if (re.test(text) && !word(name).some(w => known.has(w))) out.push(name);
  const ids = d.ingredients.map(i => i.id);
  if (/\bcoffee\b(?! filter)/.test(text) && !ids.some(i => COFFEE.includes(i))) out.push('coffee');
  return out;
}
