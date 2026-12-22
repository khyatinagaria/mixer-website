import { useState } from 'react';
import { createPortal } from 'react-dom';
import { IN_APP } from '../lib/handoff';
import type { Drink, Lab } from '../lib/data';
import { formatAmount } from '../lib/helpers';
import { useLang } from '../lib/i18n';
import { glassLabel, glassSize, ratios, SERVE_TEMP } from '../lib/spec';
import DrinkPic from './DrinkPic';
import Modal from './Modal';
import OpenInBrowser from './OpenInBrowser';

export type SpecDrink = { drink: Drink; ingredients: Drink['ingredients']; steps: string[] };

function SpecCard({ lab, s }: { lab: Lab; s: SpecDrink }) {
  const { t, ing, drink, lang } = useLang();
  const d = s.drink, r = ratios(s.ingredients, lab.ingById), by = Object.fromEntries(r.map(x => [x.id, x]));
  const temp = SERVE_TEMP[d.temp] || SERVE_TEMP.cold;
  const poured = Math.round(s.ingredients.reduce((n, i) => n + i.ml_equiv, 0));
  return (
    <article className="spec">
      <header>
        <div><p className="kicker">{t(d.section_label)}</p><h3>{drink(d)}</h3>{lang === 'hi' && drink(d) !== d.name && <p className="muted">{d.name}</p>}</div>
        <DrinkPic id={d.id} className="spec-pic" />
      </header>
      <dl className="spec-facts">
        <div><dt>{t('Glass')}</dt><dd>{glassLabel(d)}</dd></div>
        <div><dt>{t('Glass size')}</dt><dd>{glassSize(d, poured)}</dd></div>
        <div><dt>{t('Serving temperature')}</dt><dd>{t(temp.en)}, {temp.range}</dd></div>
        <div><dt>{t('Method')}</dt><dd>{d.build}</dd></div>
        <div><dt>{t('Garnish')}</dt><dd>{d.garnish || t('None')}</dd></div>
        <div><dt>{t('Makes')}</dt><dd>~{poured} ml</dd></div>
      </dl>
      <table>
        <thead><tr><th>{t('Ingredients')}</th><th>ml</th><th>{t('Ratio')}</th><th>%</th></tr></thead>
        <tbody>
          {s.ingredients.map(i => <tr key={i.id}><td>{ing(lab.ingById[i.id])}</td><td>{formatAmount(i, 'ml')}</td><td>{by[i.id] ? by[i.id].parts : ''}</td><td>{by[i.id] ? Math.round(by[i.id].share * 100) : ''}</td></tr>)}
          {d.fx.needs.map(x => <tr key={x}><td colSpan={4}>+ {x}</td></tr>)}
        </tbody>
      </table>
      <ol>{s.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>
      <footer>Zero-Proof Mixology Lab · mixmydrink.netlify.app</footer>
    </article>
  );
}

/** Preview of one or more spec cards; `url` reopens them in another browser. Printing (or "Save as PDF") prints only the cards. */
export default function SpecCards({ lab, drinks, url, close }: { lab: Lab; drinks: SpecDrink[]; url: string; close: () => void }) {
  const { t } = useLang();
  const [stuck, setStuck] = useState(false);
  const cards = drinks.map(s => <SpecCard key={s.drink.id} lab={lab} s={s} />);
  return (
    <>
      <Modal title={drinks.length > 1 ? `${t('Spec card')} (${drinks.length})` : t('Spec card')} close={close} className="spec-modal">
        <div className="modal-actions"><button className="btn" onClick={() => (IN_APP ? setStuck(true) : window.print())}>🖨 {t('Print')} / PDF</button><span className="muted tiny">Ratio counts the smallest pour as 1 part. Temperatures are a serving guide.</span></div>
        {stuck && <OpenInBrowser url={url} />}
        <div className="spec-list">{cards}</div>
      </Modal>
      {createPortal(<div className="print-root" aria-hidden>{cards}</div>, document.body)}
    </>
  );
}
