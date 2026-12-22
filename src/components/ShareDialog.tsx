import { useEffect, useRef, useState } from 'react';
import { handoffUrl, IN_APP } from '../lib/handoff';
import { useLang } from '../lib/i18n';
import { photoCard, recipeCard, saveFile, toFile, whatsappUrl, type CardView, type PhotoCard } from '../lib/share';
import Modal from './Modal';
import OpenInBrowser from './OpenInBrowser';

type Format = 'post' | 'story' | 'recipe';
const FORMATS: { id: Format; name: string; hint: string }[] = [
  { id: 'post', name: 'Post', hint: 'WhatsApp chat, Instagram feed' }, { id: 'story', name: 'Story', hint: 'WhatsApp status, Instagram story' }, { id: 'recipe', name: 'Full recipe', hint: 'with the method' },
];

export default function ShareDialog({ id, swap, startFormat, name, link, photo, recipe, night, close }: { id: string; swap: string[]; startFormat?: string; name: string; link: string; photo: PhotoCard; recipe: CardView; night: boolean; close: () => void }) {
  const { t } = useLang();
  const [format, setFormat] = useState<Format>(() => FORMATS.find(f => f.id === startFormat)?.id || 'post');
  const [img, setImg] = useState<{ file: File; url: string } | null>(null);
  const [note, setNote] = useState('');
  const [stuck, setStuck] = useState(false);
  const noteRef = useRef<HTMLParagraphElement>(null);
  // the dialog scrolls on a phone, and the note sits below the buttons
  useEffect(() => { if (note) noteRef.current?.scrollIntoView({ block: 'nearest' }); }, [note]);
  const text = `${name} 🍹 ${link}`;

  // drawn as soon as the dialog opens, so the share button can hand the finished file to the phone straight away
  useEffect(() => {
    let live = true, url = ''; setImg(null);
    (async () => {
      const c = format === 'recipe' ? await recipeCard(recipe, night) : await photoCard(photo, format);
      const file = await toFile(c, `${recipe.name}-${format}`);
      if (live) { url = URL.createObjectURL(file); setImg({ file, url }); }
    })().catch(() => live && setNote('Could not draw the card. Try another format.'));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
    // the dialog is opened for one drink and closed again, so only the format can change here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format]);

  const canShare = !!img && !!navigator.canShare?.({ files: [img.file] });
  // downloads do nothing inside an app's built-in browser, so offer a real one there
  const save = (done: string) => { if (IN_APP) setStuck(true); else { saveFile(img!.file); setNote(done); } };
  const sheet = async (data: ShareData) => { try { await navigator.share({ ...data, files: [img!.file] }); } catch (e: any) { if (e?.name !== 'AbortError') save('Saved the picture to your device instead.'); } };
  const whatsapp = () => { if (canShare) void sheet({ text, title: name }); else window.open(whatsappUrl(text), '_blank', 'noopener'); };
  const instagram = () => { if (canShare) void sheet({}); else save('Picture saved. Open Instagram, start a new post or story, and choose it.'); };
  const copy = async () => { try { await navigator.clipboard.writeText(link); setNote(t('Copied')); } catch { setNote(link); } };

  return (
    <Modal title={`${t('Share')}: ${name}`} close={close} className="share-modal">
      <div className="pills">{FORMATS.map(f => <button key={f.id} className={'pill' + (format === f.id ? ' on' : '')} aria-pressed={format === f.id} onClick={() => setFormat(f.id)}>{f.name} <small>{f.hint}</small></button>)}</div>
      <div className={'share-preview ' + format}>{img ? <img src={img.url} alt={`Share card for ${name}`} /> : <div className="loader" />}</div>
      <div className="modal-actions">
        <button className="btn wa" disabled={!img} onClick={whatsapp}>WhatsApp</button>
        <button className="btn ig" disabled={!img} onClick={instagram}>Instagram</button>
        <button className="btn ghost" disabled={!img} onClick={() => save('Picture saved to your downloads.')}>↓ PNG</button>
        <button className="btn ghost" onClick={copy}>{t('Copy')} link</button>
      </div>
      {stuck && <OpenInBrowser key={format} url={handoffUrl({ open: 'share', drink: id, swap, format })} />}
      {!canShare && img && !IN_APP && <p className="muted tiny">On a phone, these buttons open the share sheet with the picture attached. Here, WhatsApp gets the link and Instagram gets a saved picture.</p>}
      {note && <p ref={noteRef} className="muted tiny" role="status">{note}</p>}
    </Modal>
  );
}
