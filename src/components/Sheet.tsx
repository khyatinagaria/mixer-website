import { useEffect, useRef, type ReactNode } from 'react';
import { useLang } from '../lib/i18n';

export type SheetName = 'filters' | 'pantry';
type Props = { name: SheetName | null; close: () => void; done: string; children: ReactNode };

/** The pantry and filters. On wide screens this is a plain sidebar; on phones it stays hidden until `name` opens it as a panel from the bottom. */
export default function Sheet({ name, close, done, children }: Props) {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const shut = useRef(close); shut.current = close;
  useEffect(() => {
    if (!name) return;
    const back = document.activeElement as HTMLElement | null, wide = window.matchMedia('(min-width: 900px)');
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') shut.current(); }, grown = () => { if (wide.matches) shut.current(); };
    // everything behind the panel is out of reach until it closes
    const rest = document.querySelectorAll('.top, .hero, .col-stage, .col-results, .foot');
    rest.forEach(x => x.setAttribute('inert', '')); document.body.style.overflow = 'hidden';
    ref.current?.querySelector<HTMLElement>('.sheet-head button')?.focus();
    window.addEventListener('keydown', key); wide.addEventListener('change', grown);
    return () => {
      rest.forEach(x => x.removeAttribute('inert')); document.body.style.overflow = '';
      window.removeEventListener('keydown', key); wide.removeEventListener('change', grown); back?.focus({ preventScroll: true });
    };
  }, [name]);
  return (
    <>
      {name && <div className="sheet-back" onClick={close} />}
      <div ref={ref} className={'col-left' + (name ? ` sheet at-${name}` : '')} {...(name ? { role: 'dialog', 'aria-modal': true, 'aria-label': t(name === 'filters' ? 'Filters' : 'Your pantry') } : {})}>
        <div className="sheet-head"><button onClick={close} aria-label={t('Close')}>✕</button></div>
        <div className="sheet-in">{children}</div>
        <div className="sheet-foot"><button className="btn" onClick={close}>{done}</button></div>
      </div>
    </>
  );
}
