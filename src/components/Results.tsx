import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lab, Drink } from '../lib/data';
import { regionsOf } from '../lib/desi';
import { label, isIndian } from '../lib/helpers';
import { useLang } from '../lib/i18n';
import type { Match } from '../lib/match';
import DrinkPic from './DrinkPic';
import artColors from '../lib/artColors.json';

const liq = artColors as Record<string, (string | number)[]>;

/** Section pictures along the top: order, short name and the drink shown for each. */
const RAIL = ['indian', 'tea', 'hot_coffee', 'iced_coffee', 'lemonade', 'classic_mocktail', 'spritz', 'smoothie', 'garden', 'wellness', 'dessert', 'japanese', 'korean'];
const RAIL_NAME: Record<string, string> = { all: 'All', indian: 'Desi', tea: 'Chai & tea', hot_coffee: 'Hot coffee', iced_coffee: 'Iced coffee', lemonade: 'Lemonade', classic_mocktail: 'Mocktails', spritz: 'Spritz', smoothie: 'Shakes', garden: 'Coolers', wellness: 'Wellness', dessert: 'Dessert', japanese: 'Japanese', korean: 'Korean' };
const RAIL_PIC: Record<string, string> = { all: 'pomegranate_rose_spritz', indian: 'mango_cardamom_lassi', tea: 'masala_chai', hot_coffee: 'mocha_latte', iced_coffee: 'cold_brew', lemonade: 'classic_lemonade', classic_mocktail: 'virgin_mojito', spritz: 'grapefruit_rosemary_spritz', smoothie: 'strawberry_milkshake', garden: 'basil_watermelon_smash', wellness: 'golden_milk_haldi_doodh', dessert: 'classic_hot_chocolate', japanese: 'iced_matcha_latte', korean: 'omija_cha_five_flavor_tea' };

export type Mode = 'browse' | 'now' | 'away' | 'uses' | 'closest';
export type Row = { drink: Drink; hit: number; match?: Match; /** taste match 0..1 when a slider is set */ taste?: number };
export type CardActions = { open: (id: string) => void; favs: string[]; toggleFav: (id: string) => void; onList: (id: string) => boolean; addToList: (ids: string[], drinkId: string) => void };

type CardProps = { r: Row; mode: Mode; total: number; active: boolean; lab: Lab; a: CardActions };
export function Card({ r, mode, total, active, lab, a }: CardProps) {
  const { t, drink, ing, lang } = useLang();
  const d = r.drink, m = r.match, fav = a.favs.includes(d.id), name = drink(d);
  const tempIcon = d.temp === 'hot' ? '♨ ' + t('Hot') : d.temp === 'blended' ? '◍ ' + t('Blended') : d.temp === 'cold' ? '❄ ' + t('Chilled') : '❄ ' + t('Iced');
  const nm = (id: string) => (lab.ingById[id] ? ing(lab.ingById[id]) : id);
  const region = regionsOf(d.id)[0], need = mode === 'away' && m ? m.missing[0] : null;
  return (
    <article className={'card' + (active ? ' active' : '')}>
      <button className="card-btn" onClick={() => a.open(d.id)} aria-label={`Open recipe for ${d.name}`}>
        <span className="card-band" style={{ background: liq[d.id] ? `linear-gradient(135deg, ${liq[d.id][0]}, ${liq[d.id][2]})` : `linear-gradient(135deg, ${d.color_hex}, ${d.layers[0]?.color_hex || d.color_hex})` }}><DrinkPic id={d.id} className="card-pic" /><span className="card-temp">{tempIcon}</span></span>
        <span className="card-body">
          <span className="card-title">{name}</span>
          <span className="card-meta">{name !== d.name ? d.name : t(d.section_label)}{region ? ' · ' + (lang === 'hi' ? region.hi : region.en) : isIndian(d) && d.section !== 'indian' ? ' · desi' : ''}</span>
          <span className="tags">{r.taste != null && <i className="count-tag">{Math.round(r.taste * 100)}% {t('match')}</i>}
            {(mode === 'uses' || mode === 'closest') && <i className="count-tag">{d.ingredients.length} ingredient{d.ingredients.length === 1 ? '' : 's'}</i>}{mode === 'closest' && <i className="count-tag warn">has {r.hit} of your {total}</i>}
          </span>
          <span className="card-facts">{[...d.mood.slice(0, 1).map(label), d.fx.sugarFree ? 'Sugar-free' : d.diet.low_sugar && 'Low sugar', d.fx.caffeine === 'yes' && 'Caffeine'].filter(Boolean).map(x => t(x as string)).join(' · ')}</span>
          {m && mode !== 'closest' && m.subs.length > 0 && <span className="card-note">{m.subs.slice(0, 2).map(s => `${nm(s.use)} → ${nm(s.needs)}`).join(', ')}</span>}
          {m && mode === 'now' && m.optional.length > 0 && <span className="card-note">{t('Nicer with')} {m.optional.slice(0, 3).map(nm).join(', ').toLowerCase()}</span>}
          {m && mode === 'now' && m.broad && <span className="card-note">{t('Check the recipe for the exact herb or fruit')}</span>}
        </span>
      </button>
      <button className={'heart' + (fav ? ' on' : '')} aria-pressed={fav} aria-label={`${fav ? 'Remove' : 'Save'} ${d.name}`} onClick={() => a.toggleFav(d.id)}>{fav ? '♥' : '♡'}</button>
      {need && <button className="card-missing" disabled={a.onList(need)} onClick={() => a.addToList([need], d.id)}>{t('Just need')} <b>{nm(need)}</b><span>{a.onList(need) ? '✓ ' + t('On your list') : '+ ' + t('Add to list')}</span></button>}
    </article>
  );
}

type Tab = { mode: Mode; label: string; count: number };
type Props = {
  lab: Lab; rows: Row[]; mode: Mode; tabs: Tab[]; setMode: (m: Mode) => void; pantry: string[]; activeId?: string; a: CardActions; ranked: boolean;
  unlock: { id: string; count: number }[]; addToPantry: (id: string) => void; /** quick filters, shown under the section pictures on phones */ bar?: ReactNode; section: string; setSection: (s: string) => void;
};

export default function Results({ lab, rows, mode, tabs, setMode, pantry, activeId, a, ranked, unlock, addToPantry, bar, section, setSection }: Props) {
  const { t, ing } = useLang();
  const [limit, setLimit] = useState(24);
  useEffect(() => { setLimit(24); }, [mode, section]);
  const shown = useMemo(() => (section === 'all' ? rows : rows.filter(r => r.drink.section === section)), [rows, section]);
  const say: Record<Mode, string> = {
    browse: ranked ? 'Closest to your sliders first.' : 'Pick what you have at home and we will list what you can make.',
    now: 'You have everything these need. We assume you have water and ice.',
    away: 'You are missing exactly one thing for each of these.',
    uses: 'Every drink here uses all of what you picked. The ones with the fewest ingredients come first.',
    closest: `No drink uses all ${pantry.length} of your ingredients together. These use the most of them.`,
  };
  const none: Record<Mode, string> = {
    browse: 'No drink fits all of those filters. Try removing one.', now: 'Nothing yet with only these. Look at "One item away", or add a few more things.',
    away: 'Nothing is one item away. Add a few more things you have.', uses: 'No drink here uses all of them.', closest: 'No drink here uses those ingredients.',
  };
  return (
    <section className="results" aria-label="Drink suggestions">
      <div className="rail" role="group" aria-label="Browse by section">
        {[['all', 'All sections'], ...RAIL.filter(k => lab.tax.sections[k]).map(k => [k, lab.tax.sections[k]])].map(([k, full]) => (
          <button key={k} className={section === k ? 'on' : ''} aria-pressed={section === k} aria-label={t(full)} onClick={() => setSection(k)}><DrinkPic id={RAIL_PIC[k]} />{t(RAIL_NAME[k])}</button>
        ))}
      </div>
      {bar}
      {tabs.length > 0
        ? <div className="match-tabs" role="tablist" aria-label="What you can make">{tabs.map(x => <button key={x.mode} role="tab" aria-selected={mode === x.mode} className={mode === x.mode ? 'on' : ''} onClick={() => setMode(x.mode)}>{t(x.label)} <span className="count">{x.count}</span></button>)}</div>
        : <h2 className="tier">{t(ranked ? 'Best taste match' : 'For your vibe')} <span className="count">{shown.length}</span></h2>}
      <p className="muted tiny">{t(say[mode])}</p>
      {mode === 'away' && unlock.length > 0 && <div className="unlock"><b>{t('Buy one thing, unlock more')}</b>
        <div className="chips">{unlock.map(u => <button key={u.id} className="chip hint" onClick={() => addToPantry(u.id)} title="Add to my pantry"><span className="dot" style={{ background: lab.ingById[u.id].color_hex }} />{ing(lab.ingById[u.id])} <small>+{u.count}</small></button>)}</div></div>}
      {shown.length
        ? <div className="grid">{shown.slice(0, limit).map(r => <Card key={r.drink.id} r={r} mode={mode} total={pantry.length} active={activeId === r.drink.id} lab={lab} a={a} />)}</div>
        : <p className="muted empty">{t(none[mode])}{section !== 'all' && ' Or try "All sections".'}</p>}
      {shown.length > limit && <button className="btn ghost" onClick={() => setLimit(l => l + 24)}>{t('Show 24 more')}</button>}
    </section>
  );
}
