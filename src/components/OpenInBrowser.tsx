import { useEffect, useRef, useState } from 'react';
import { ANDROID, chromeUrl } from '../lib/handoff';
import { useLang } from '../lib/i18n';

/** Shown when a button needs something the app's built-in browser cannot do. */
export default function OpenInBrowser({ url }: { url: string }) {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState('');
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest' }); }, []);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied('✓ ' + t('Copied')); } catch { setCopied(url); } };
  return (
    <div className="in-app" role="alert" ref={ref}>
      <p><b>{t("This app's built-in browser can't save, share or print.")}</b> {t(ANDROID ? 'Open this card in Chrome and the buttons will work.' : 'Open this card in your phone browser and the buttons will work.')}</p>
      <div className="modal-actions">{ANDROID && <a className="btn" href={chromeUrl(url)}>{t('Open in Chrome')}</a>}<button className="btn ghost" onClick={copy}>{t('Copy')} link</button></div>
      {copied && <p className="tiny" role="status">{copied}</p>}
      <p className="muted tiny">{t("If it doesn't open, tap the menu (three dots) at the top of the screen and choose to open in your browser.")}</p>
    </div>
  );
}
