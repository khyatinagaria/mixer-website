import type { Taxonomy } from '../lib/data';
import { REGIONS } from '../lib/desi';
import { label } from '../lib/helpers';
import { useLang } from '../lib/i18n';
import { SCENES, sceneById } from '../lib/scenes';
import Section from './Section';
import TasteSliders from './TasteSliders';

export type FilterState = {
  season: string | null; mood: string | null; vibe: string | null; diet: string[]; indianFirst: boolean; temp?: 'hot' | 'cold' | null;
  /** weather mood, see scenes.ts */ scene: string | null; /** degrees outside, or null for any */ outside: number | null; region: string | null; taste: (number | null)[]; /** bumped when saved filters need a repair */ v?: number;
};
type SetProps = { f: FilterState; set: (f: FilterState) => void };
type Props = { tax: Taxonomy; f: FilterState; set: (f: FilterState) => void; reset: () => void };
const DIETS = ['sugar_free', 'low_sugar', 'caffeine_free', 'dairy_free', 'kid_friendly', 'vegan', 'nut_free', 'no_spice'];
const DIET_HELP: Record<string, string> = {
  sugar_free: 'No added sugar and 1 g or less in the glass', low_sugar: '12 g of sugar or less in the glass',
  caffeine_free: 'No tea, coffee, cola or chocolate', kid_friendly: 'No caffeine, chilli, alcohol-style spirits, medicinal herbs or raw egg, and not very sugary. Check allergies yourself, and no honey under age 1.',
};

/** How many filters are narrowing the list, not counting Hot/Cold, which is always on show. */
export const countFilters = (f: FilterState) => [f.season, f.mood, f.vibe, f.scene, f.region, f.outside].filter(x => x != null).length + f.diet.length + f.taste.filter(x => x != null).length;

/** Hot and Cold: tap one to filter, tap it again to see both. */
export function HotCold({ f, set }: SetProps) {
  const { t } = useLang();
  return <div className="hotcold" role="group" aria-label={t('Hot or cold')}>{(['hot', 'cold'] as const).map(x => (
    <button key={x} className={'pill ' + x + (f.temp === x ? ' on' : '')} aria-pressed={f.temp === x} onClick={() => set({ ...f, temp: f.temp === x ? null : x })}>{x === 'hot' ? '♨ ' + t('Hot') : '❄ ' + t('Cold')}</button>
  ))}</div>;
}

/** One-tap diet filters for the phone bar. */
export function QuickDiet({ f, set }: SetProps) {
  const { t } = useLang();
  return <>{['caffeine_free', 'sugar_free', 'kid_friendly', 'dairy_free'].map(d => (
    <button key={d} className={'pill diet' + (f.diet.includes(d) ? ' on' : '')} aria-pressed={f.diet.includes(d)} onClick={() => set({ ...f, diet: f.diet.includes(d) ? f.diet.filter(x => x !== d) : [...f.diet, d] })}>{t(label(d))}</button>
  ))}</>;
}

export default function Filters({ tax, f, set, reset }: Props) {
  const { t, lang } = useLang();
  const scene = sceneById(f.scene), region = REGIONS.find(r => r.id === f.region);
  const pill = (k: 'season' | 'mood' | 'vibe' | 'region' | 'scene', v: string, text: string) => (
    <button key={v} className={'pill' + (f[k] === v ? ' on' : '')} aria-pressed={f[k] === v} onClick={() => set({ ...f, [k]: f[k] === v ? null : v })}>{text}</button>
  );
  return (
    <section className="panel filters" aria-label="Weather, mood and diet">
      <div className="panel-head"><h2>{t('Set the mood')}</h2><button className="link" onClick={reset}>{t('Reset filters')}</button></div>
      <div className="folds">
        <Section title={t("What's it like outside?")} picked={[scene && t(scene.en), f.outside != null && `${f.outside} °C`].filter(Boolean).join(', ')}>
          <div className="pills">{SCENES.map(s => pill('scene', s.id, `${s.icon} ${t(s.en)}`))}</div>
          <label className={'slide wide' + (f.outside == null ? ' off' : '')}>
            <span>{t('Outside temperature')}</span>
            <input type="range" min={5} max={45} value={f.outside ?? 25} aria-valuetext={f.outside == null ? t('Any') : `${f.outside} °C`} onChange={e => set({ ...f, outside: Number(e.target.value) })} />
            <b>{f.outside == null ? t('Any') : `${f.outside} °C`}</b>
            {f.outside != null && <button className="link" onClick={e => { e.preventDefault(); set({ ...f, outside: null }); }} aria-label="Clear outside temperature">✕</button>}
          </label>
        </Section>
        <Section title={t('Mood')} picked={f.mood && t(label(f.mood))}><div className="pills">{tax.moods.map(m => pill('mood', m, t(label(m))))}</div></Section>
        <Section title={t('Dietary')} picked={f.diet.length === 1 ? t(label(f.diet[0])) : f.diet.length}>
          <div className="pills">{DIETS.map(d => (
            <button key={d} className={'pill diet' + (f.diet.includes(d) ? ' on' : '')} aria-pressed={f.diet.includes(d)} title={DIET_HELP[d]}
              onClick={() => set({ ...f, diet: f.diet.includes(d) ? f.diet.filter(x => x !== d) : [...f.diet, d] })}>{t(label(d))}</button>
          ))}</div>
          {f.diet.filter(d => DIET_HELP[d]).map(d => <p key={d} className="muted tiny help"><b>{t(label(d))}:</b> {DIET_HELP[d]}</p>)}
        </Section>
        <TasteSliders taste={f.taste} set={taste => set({ ...f, taste })} />
        <Section title={t('From which region?')} picked={region && (lang === 'hi' ? region.hi : region.en)}><div className="pills">{REGIONS.map(r => pill('region', r.id, lang === 'hi' ? r.hi : r.en))}</div></Section>
        <Section title={t('Season')} picked={f.season && t(label(f.season))}><div className="pills">{tax.seasons.filter(s => s !== 'spring').concat('spring').map(s => pill('season', s, t(label(s))))}</div></Section>
        <Section title={t('Vibe')} picked={f.vibe && t(label(f.vibe))}><div className="pills">{tax.vibes.map(v => pill('vibe', v, t(label(v))))}</div></Section>
      </div>
      <label className="toggle"><input type="checkbox" checked={f.indianFirst} onChange={e => set({ ...f, indianFirst: e.target.checked })} /> {t('Show desi favourites first')}</label>
    </section>
  );
}
