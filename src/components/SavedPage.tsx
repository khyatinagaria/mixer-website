import { useState } from 'react';
import type { Lab } from '../lib/data';
import { handoffUrl } from '../lib/handoff';
import { shortEn, useLang } from '../lib/i18n';
import { whatsappUrl } from '../lib/share';
import { addItems, type ShopItem } from '../lib/store';
import { Card, type CardActions } from './Results';
import SpecCards from './SpecCards';

type Props = { lab: Lab; a: CardActions; list: ShopItem[]; setList: (f: (l: ShopItem[]) => ShopItem[]) => void; stock: (ids: string[]) => void; back: () => void };

/** Saved drinks and the shopping list, side by side. */
export default function SavedPage({ lab, a, list, setList, stock, back }: Props) {
  const { t, ing, drink, lang } = useLang();
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const [printing, setPrinting] = useState(false);
  const favs = a.favs.map(id => lab.drinkById[id]).filter(Boolean);
  const name = (id: string) => (lab.ingById[id] ? ing(lab.ingById[id]) : id);
  const both = (id: string) => (lang === 'hi' && lab.ingById[id] ? `${name(id)} (${shortEn(lab.ingById[id].name)})` : name(id));
  const plain = `${t('Shopping list')}\n` + list.filter(i => !i.got).map(i => `• ${both(i.id)}`).join('\n');
  const got = list.filter(i => i.got && lab.ingById[i.id]);
  const copy = async () => { try { await navigator.clipboard.writeText(plain); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ } };

  return (
    <main className="saved">
      <button className="link" onClick={back}>← {t('Back to drinks')}</button>
      <div className="saved-cols">
        <section aria-label="Saved drinks">
          <div className="panel-head"><h2 className="tier">♥ {t('Saved drinks')} <span className="count">{favs.length}</span></h2>
            {favs.length > 0 && <button className="btn small" onClick={() => setPrinting(true)}>🖨 {t('Print spec cards')}</button>}</div>
          {favs.length ? <div className="grid">{favs.map(d => <Card key={d.id} r={{ drink: d, hit: 0 }} mode="browse" total={0} active={false} lab={lab} a={a} />)}</div>
            : <p className="muted empty">{t('Nothing saved yet. Tap the heart on any drink.')}</p>}
        </section>
        <section className="panel shop" aria-label="Shopping list">
          <div className="panel-head"><h2>🛒 {t('Shopping list')}</h2>{list.length > 0 && <button className="link" onClick={() => setList(() => [])}>{t('Clear list')}</button>}</div>
          {list.length ? <ul>{list.map(i => (
            <li key={i.id} className={i.got ? 'got' : ''}>
              <label><input type="checkbox" checked={i.got} onChange={() => setList(l => l.map(x => (x.id === i.id ? { ...x, got: !x.got } : x)))} />
                <span><b>{both(i.id)}</b>{i.for.length > 0 && <small>{t('for')} {i.for.map(d => lab.drinkById[d]).filter(Boolean).map(drink).join(', ')}</small>}</span></label>
              <button className="link" aria-label={`Remove ${name(i.id)}`} onClick={() => setList(l => l.filter(x => x.id !== i.id))}>✕</button>
            </li>))}</ul>
            : <p className="muted empty">{t('Your list is empty. Open a drink and add what you are missing.')}</p>}
          <form onSubmit={e => { e.preventDefault(); const v = text.trim(); if (v) { setList(l => addItems(l, [v])); setText(''); } }}>
            <input className="search" value={text} onChange={e => setText(e.target.value)} placeholder={t('Add something else')} aria-label={t('Add something else')} maxLength={60} /><button className="btn small">{t('Add')}</button>
          </form>
          {got.length > 0 && <button className="btn" onClick={() => { stock(got.map(i => i.id)); setList(l => l.filter(i => !got.some(x => x.id === i.id))); }}>{t('Move ticked items to my pantry')} ({got.length})</button>}
          {list.some(i => !i.got) && <div className="modal-actions"><a className="btn small wa" href={whatsappUrl(plain)} target="_blank" rel="noreferrer">{t('Send on WhatsApp')}</a><button className="btn small ghost" onClick={copy}>{copied ? '✓ ' + t('Copied') : t('Copy')}</button></div>}
        </section>
      </div>
      {printing && <SpecCards lab={lab} drinks={favs.map(d => ({ drink: d, ingredients: d.ingredients, steps: d.steps }))} url={handoffUrl({ open: 'spec', cards: favs.map(d => d.id) })} close={() => setPrinting(false)} />}
    </main>
  );
}
