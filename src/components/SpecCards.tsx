import { useState } from 'react';
import { createPortal } from 'react-dom';
import { IN_APP } from '../lib/handoff';
import type { Lab } from '../lib/data';
import { useLang } from '../lib/i18n';
import { specView, type SpecDrink } from '../lib/spec';
import { saveFile, specCard, toFile, type SpecView } from '../lib/share';
import DrinkPic from './DrinkPic';
import Modal from './Modal';
import OpenInBrowser from './OpenInBrowser';

function SpecCard({ id, v }: { id: string; v: SpecView }) {
  return (
    <article className="spec">
      <header>
        <div><p className="kicker">{v.kicker}</p><h3>{v.name}</h3>{v.under && <p className="muted">{v.under}</p>}</div>
        <DrinkPic id={id} className="spec-pic" />
      </header>
      <dl className="spec-facts">{v.facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
      <table>
        <thead><tr>{v.head.map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {v.rows.map((r, i) => <tr key={i}>{r.map((x, n) => <td key={n}>{x}</td>)}</tr>)}
          {v.needs.map(x => <tr key={x}><td colSpan={4}>+ {x}</td></tr>)}
        </tbody>
      </table>
      <ol>{v.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>
      <footer>{v.footer}</footer>
    </article>
  );
}

/** Preview of one or more spec cards; `url` reopens them in another browser. Printing (or "Save as PDF") prints only the cards. */
export default function SpecCards({ lab, drinks, url, close }: { lab: Lab; drinks: SpecDrink[]; url: string; close: () => void }) {
  const { t, lang } = useLang();
  const [stuck, setStuck] = useState(false);
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  const many = drinks.length > 1;
  const views = drinks.map(s => ({ id: s.drink.id, file: s.drink.name, v: specView(lab, lang, s) }));
  const cards = views.map(x => <SpecCard key={x.id} id={x.id} v={x.v} />);
  const save = async (x: (typeof views)[number]) => {
    if (IN_APP) { setStuck(true); return; }
    try { saveFile(await toFile(await specCard(x.v), x.file + '-spec')); setNote({ id: x.id, text: 'Picture saved to your downloads.' }); } catch { setNote({ id: x.id, text: 'Could not make the picture. Please try again.' }); }
  };
  const said = (id: string) => note?.id === id && <p className="muted tiny" role="status">{note.text}</p>;
  return (
    <>
      <Modal title={many ? `${t('Spec card')} (${drinks.length})` : t('Spec card')} close={close} className="spec-modal">
        <div className="modal-actions"><button className="btn" onClick={() => (IN_APP ? setStuck(true) : window.print())}>🖨 {t('Print')} / PDF</button>{!many && <button className="btn" onClick={() => void save(views[0])}>↓ Download PNG</button>}<span className="muted tiny">Ratio counts the smallest pour as 1 part. Temperatures are a serving guide.</span></div>
        {stuck && <OpenInBrowser url={url} />}
        {!many && said(views[0].id)}
        <div className="spec-list">{many ? views.map((x, i) => <div key={x.id}>{cards[i]}<button className="btn small ghost" onClick={() => void save(x)}>↓ Download PNG</button>{said(x.id)}</div>) : cards}</div>
      </Modal>
      {createPortal(<div className="print-root" aria-hidden>{cards}</div>, document.body)}
    </>
  );
}
