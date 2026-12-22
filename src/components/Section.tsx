import type { ReactNode } from 'react';

/** A titled block that folds away. The heading shows what is picked inside, so nothing is hidden when it is closed. */
export default function Section({ title, note, picked, open, children }: { title: string; note?: string; picked?: string | number | null; open?: boolean; children: ReactNode }) {
  return (
    <details className="fold" open={open}>
      <summary><h3>{title}</h3>{note && <small>{note}</small>}{!!picked && <b className="picked">{picked}</b>}</summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}
