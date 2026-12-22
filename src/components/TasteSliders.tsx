import { TASTES } from '../lib/facts';
import { useLang } from '../lib/i18n';
import Section from './Section';

type Props = { taste: (number | null)[]; set: (t: (number | null)[]) => void };
const WORD = ['None', 'A little', 'Medium', 'A lot'];
const word = (v: number) => WORD[v < 0.1 ? 0 : v < 0.45 ? 1 : v < 0.75 ? 2 : 3];

export default function TasteSliders({ taste, set }: Props) {
  const { t } = useLang();
  const on = taste.filter(v => v != null).length;
  return (
    <Section title={t('Taste sliders')} picked={on}>
      <p className="muted tiny">{t('Move a slider to rank drinks by taste.')} {on > 0 && <button className="link" onClick={() => set(TASTES.map(() => null))}>{t('Reset')}</button>}</p>
      {TASTES.map((name, i) => {
        const v = taste[i];
        return (
          <label key={name} className={'slide' + (v == null ? ' off' : '')}>
            <span>{t(name)}</span>
            <input type="range" min={0} max={10} step={1} value={v == null ? 5 : Math.round(v * 10)} aria-valuetext={v == null ? t('Any') : t(word(v))}
              onChange={e => set(taste.map((x, k) => (k === i ? Number(e.target.value) / 10 : x)))}
              onClick={e => { if (v == null) set(taste.map((x, k) => (k === i ? Number((e.target as HTMLInputElement).value) / 10 : x))); }} />
            <b>{v == null ? t('Any') : t(word(v))}</b>
          </label>
        );
      })}
    </Section>
  );
}
