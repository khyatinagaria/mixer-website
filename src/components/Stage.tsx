import { useEffect, useMemo, useRef, useState } from 'react';
import PourGlass from './PourGlass';
import artColors from '../lib/artColors.json';
import photoIds from '../lib/photos.json';
import { buildSequence } from '../lib/sequencer.js';
import { withMethod } from '../lib/kitchen';
import Radar from './Radar';
import SpecCards from './SpecCards';
import ShareDialog from './ShareDialog';
import type { Lab, Drink } from '../lib/data';
import { applySwaps, regionsOf, swapsFor } from '../lib/desi';
import { formatAmount, label } from '../lib/helpers';
import { handoff, handoffUrl } from '../lib/handoff';
import { useLang } from '../lib/i18n';
import { matchPantry } from '../lib/match';
import { glassLabel, SERVE_TEMP } from '../lib/spec';

// Drinks added later have no illustration: end the pour on their photo instead.
const LIQUID = artColors as Record<string, (string | number)[]>;
const PHOTO_SET = new Set(photoIds as string[]);
const finalArt = (key: string) => LIQUID[key] ? `/art/${key}.svg` : PHOTO_SET.has(key) ? `/photos/${key}.webp` : undefined;

const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
type Props = {
  lab: Lab; drink: Drink; pantry: string[]; diet: string[]; units: 'ml' | 'spoons'; setUnits: (u: 'ml' | 'spoons') => void; close: () => void; night: boolean;
  fav: boolean; toggleFav: () => void; onList: (id: string) => boolean; addToList: (ids: string[], drinkId: string) => void;
};

export default function Stage({ lab, drink: d, pantry, diet, units, setUnits, close, night, fav, toggleFav, onList, addToList }: Props) {
  const { t, ing, drink: dName, lang } = useLang();
  // a card sent over from an app's built-in browser opens straight away, once
  const [from] = useState(() => (handoff.drink === d.id ? { ...handoff } : {}));
  const [swapped, setSwapped] = useState<string[]>(from.swap || []);
  const [dialog, setDialog] = useState<'spec' | 'share' | null>(from.open || null);
  const shown = useRef(d.id);
  useEffect(() => { delete handoff.drink; if (shown.current !== d.id) { shown.current = d.id; setSwapped([]); setDialog(null); } }, [d.id]);

  const now = useMemo(() => applySwaps(d, swapped, lab.ingById), [d, swapped, lab]);
  // the glass build from the sequencer, preceded by every preparation step of the recipe's own method
  const seq = useMemo(() => {
    const items = now.ingredients.map(i => ({ id: i.id, ml: i.ml_equiv, unit: i.unit, amount: i.amount }));
    const glassOnly = buildSequence({
      glass: d.glass, items, temp: d.temp, build: d.build, carbonated: d.carbonated,
      garnish: d.garnish, stepsText: now.steps.join(' '), ingById: lab.ingById, learned: lab.order,
    });
    return withMethod(glassOnly, { steps: now.steps, ingById: lab.ingById, items, glass: d.glass, temp: d.temp });
  }, [d, now, lab]);

  const nm = (id: string) => (lab.ingById[id] ? ing(lab.ingById[id]) : id);
  const match = useMemo(() => matchPantry({ ...d, ingredients: now.ingredients, core_ingredients: now.ingredients.filter(i => d.core_ingredients.includes(i.id) || swapped.length && !d.ingredients.some(x => x.id === i.id)).map(i => i.id) }, new Set(pantry), lab.ingById, diet), [d, now, swapped, pantry, lab, diet]);
  const toBuy = [...match.missing, ...match.optional], allListed = toBuy.length > 0 && toBuy.every(onList);
  const swaps = swapsFor(d), regions = regionsOf(d.id), name = dName(d);

  const badges: string[] = [];
  if (d.diet.vegan) badges.push('Vegan'); else if (d.diet.dairy_free) badges.push('Dairy-free');
  if (d.diet.caffeine_free) badges.push('Caffeine-free'); else if (d.fx.caffeine === 'trace') badges.push('Trace of caffeine');
  if (d.fx.sugarFree) badges.push('Sugar-free'); else if (now.sugar <= 12) badges.push('Low sugar');
  if (d.fx.kid) badges.push('Kid-friendly'); if (d.diet.spicy) badges.push('Spicy');

  const link = `${location.origin}${location.pathname}#drink=${d.id}`;
  const lines = now.ingredients.map(i => `${formatAmount(i, units)}  ${nm(i.id)}`);
  const tint = LIQUID[d.id], photo = PHOTO_SET.has(d.id) ? `/photos/${d.id}.webp` : `/art/${d.id}.svg`;
  return (
    <section className="stage guide" aria-label="Pour guide">
      <div className="guide-top"><button className="link" onClick={close}>← {t('Back to drinks')}</button>
        <div className="seg" role="group" aria-label="Units"><button className={units === 'ml' ? 'on' : ''} onClick={() => setUnits('ml')}>ml</button><button className={units === 'spoons' ? 'on' : ''} onClick={() => setUnits('spoons')}>cups & spoons</button></div></div>
      <div className="glass-wrap">
        <PourGlass seq={seq} art={finalArt(d.id)} finalColor={tint} replayKey={d.id + swapped.join()} glass={d.glass} temp={d.temp} carbonated={d.carbonated} garnish={d.garnish} ingredientIds={now.ingredients.map(i => i.id)} />
      </div>
      <div className="stage-body">
        <div className="drink-head">
          <div className="head-title">
            <p className="kicker">{t(d.section_label)}{regions.map(r => ' · ' + (lang === 'hi' ? r.hi : r.en)).join('')}</p>
            <h2 className="drink-name">{name}</h2>
            {name !== d.name && <p className="muted">{d.name}</p>}
          </div>
          {PHOTO_SET.has(d.id) && <figure className="real-look"><img src={photo} alt={`Photo of ${d.name}`} /></figure>}
          <div className="head-rest">
            <div className="quick">
              <button className={'btn small' + (fav ? '' : ' ghost')} aria-pressed={fav} onClick={toggleFav}>{fav ? '♥ ' + t('Saved') : '♡ ' + t('Save')}</button>
              <button className="btn small ghost" onClick={() => setDialog('share')}>↗ {t('Share')}</button>
              <button className="btn small ghost" onClick={() => setDialog('spec')}>🖨 {t('Spec card')}</button>
            </div>
            <div className="badges">{badges.map(b => <span key={b} className="badge">{t(b)}</span>)}<span className="badge sugar">~{Math.round(now.sugar)} g sugar</span></div>
          </div>
        </div>
        {d.warnings.includes('acid_dairy') && <div className="warn" role="alert"><b>Heads up:</b> Acid and milk can curdle. <span>Add the acid last and stir gently, or use oat milk.</span></div>}
        <div className="two">
          <div><h3>{t('Ingredients')}</h3>
            <ul className="ings">{now.ingredients.map(i => <li key={i.id}><b>{formatAmount(i, units)}</b> {nm(i.id)}</li>)}{d.fx.needs.map(x => <li key={x} className="extra"><b>{t('Also')}</b> {x}</li>)}</ul>
            {match.subs.length > 0 && <div className="subs"><h4>{t('Your swaps')}</h4>{match.subs.map(s => <p key={s.needs}><b>{nm(s.use)}</b> {t('for')} {nm(s.needs).toLowerCase()}. {s.note}</p>)}</div>}
            {pantry.length > 0 && (toBuy.length
              ? <div className="need"><p><b>{t('Still to buy')}:</b> {toBuy.map(nm).join(', ')}</p><button className="btn small" disabled={allListed} onClick={() => addToList(toBuy, d.id)}>{allListed ? '✓ ' + t('All on your list') : '🛒 ' + t('Add missing to list')}</button></div>
              : <p className="need ok">✓ {t('You have everything')}</p>)}
            {!pantry.length && <button className="btn small ghost" disabled={allListed} onClick={() => addToList(toBuy, d.id)}>{allListed ? '✓ ' + t('All on your list') : '🛒 ' + t('Add to list')}</button>}
          </div>
          <div><h3>{t('Flavor profile')}</h3><Radar v={d.flavor_vector} /></div>
        </div>
        {swaps.length > 0 && <div className="swaps"><h3>{t('Desi swaps')}</h3>{swaps.map(s => {
          const on = swapped.includes(s.from);
          return <div key={s.from} className={'swap' + (on ? ' on' : '')}><button className={'pill' + (on ? ' on' : '')} aria-pressed={on} onClick={() => setSwapped(x => (on ? x.filter(y => y !== s.from) : [...x, s.from]))}>{on ? '✓ ' : ''}{nm(s.from)} → {nm(s.to)}</button><p className="muted tiny">{s.note}</p></div>;
        })}</div>}
        <h3>{t('How to make it')}</h3>
        <ol className="steps">{now.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        {d.verified === 'house' && <p className="muted tiny verified">✓ House recipe</p>}
        {d.verified && d.verified !== 'house' && <p className="muted tiny verified">✓ Recipe checked against <a href={d.verified} target="_blank" rel="noreferrer">{hostOf(d.verified)}</a>{d.verified_note ? `. ${d.verified_note}` : ''}</p>}
        {seq.steps.length > 0 && <details className="pour-list"><summary>{t('Every step shown in the animation')}</summary>
          <ol className="steps gen">{seq.prep && <li>{seq.prep}</li>}{seq.steps.map((s: any, i: number) => <li key={i}>{s.detail || s.label}</li>)}</ol></details>}
        <dl className="meta"><div><dt>{t('Glass')}</dt><dd>{glassLabel(d)}</dd></div><div><dt>{t('Method')}</dt><dd>{d.build}</dd></div><div><dt>{t('Serve')}</dt><dd>{t((SERVE_TEMP[d.temp] || SERVE_TEMP.cold).en)}</dd></div>{d.garnish && <div><dt>{t('Garnish')}</dt><dd>{d.garnish}</dd></div>}</dl>
        <div className="tags">{[...d.season.slice(0, 2), ...d.vibe.slice(0, 3)].map(x => <i key={x}>{t(label(x))}</i>)}</div>
      </div>
      {dialog === 'spec' && <SpecCards lab={lab} drinks={[{ drink: d, ingredients: now.ingredients, steps: now.steps }]} url={handoffUrl({ open: 'spec', drink: d.id, swap: swapped })} close={() => setDialog(null)} />}
      {dialog === 'share' && <ShareDialog id={d.id} swap={swapped} startFormat={from.format} name={name} link={link} night={night} close={() => setDialog(null)}
        photo={{ name, kicker: t(d.section_label), photo, colors: tint ? [String(tint[0]), String(tint[2])] : [d.color_hex, d.layers[0]?.color_hex || d.color_hex], lines, more: d.fx.needs.length, badges: badges.map(t), heading: t('Ingredients'), url: location.host }}
        recipe={{ name: d.name, section: d.section_label, color_hex: d.color_hex, photo, lines, steps: now.steps, flavor: d.flavor_vector }} />}
    </section>
  );
}
