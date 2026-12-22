import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../lib/i18n';

/** A native dialog: Escape, focus trapping and the backdrop come from the browser. */
export default function Modal({ title, close, children, className = '' }: { title: string; close: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLang();
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return createPortal(
    <dialog ref={ref} className={'modal ' + className} aria-label={title} onClose={close} onClick={e => { if (e.target === ref.current) close(); }}>
      <div className="modal-in">
        <div className="modal-head"><h2>{title}</h2><button className="link" onClick={close}>{t('Close')} ✕</button></div>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
