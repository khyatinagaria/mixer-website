import { useEffect, useRef, useState } from 'react';
import { clock, type StepTimer as T } from '../lib/timers';
import { useLang } from '../lib/i18n';

let audio: AudioContext | null = null;
/** Browsers only allow sound after a tap, so the tap that starts the timer also opens the audio. */
const openAudio = () => { try { audio ||= new AudioContext(); void audio.resume(); } catch { /* no sound */ } };
function chime() {
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* not supported */ }
  if (!audio) return;
  [0, 0.25, 0.5].forEach((at, i) => {
    const o = audio!.createOscillator(), g = audio!.createGain(), t = audio!.currentTime + at;
    o.frequency.value = [660, 880, 1100][i]; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g).connect(audio!.destination); o.start(t); o.stop(t + 0.24);
  });
}

/** Countdown for one waiting step. It runs against the clock, so a sleeping tab does not slow it down. */
export default function StepTimer({ timer }: { timer: T }) {
  const { t } = useLang();
  const [left, setLeft] = useState(timer.seconds);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const lock = useRef<any>(null);
  const running = endsAt != null, done = left <= 0;

  useEffect(() => {
    if (endsAt == null) return;
    const tick = () => { const s = (endsAt - Date.now()) / 1000; if (s <= 0) { setLeft(0); setEndsAt(null); chime(); } else setLeft(s); };
    const h = setInterval(tick, 200); tick();
    let live = true;
    (navigator as any).wakeLock?.request('screen').then((l: any) => { if (live) lock.current = l; else l.release(); }).catch(() => {});
    return () => { live = false; clearInterval(h); lock.current?.release().catch(() => {}); lock.current = null; };
  }, [endsAt]);

  const toggle = () => { openAudio(); if (running) setEndsAt(null); else { const s = done ? timer.seconds : left; setLeft(s); setEndsAt(Date.now() + s * 1000); } };
  return (
    <div className={'timer' + (running ? ' run' : '') + (done ? ' done' : '')}>
      <span className="timer-bar" style={{ transform: `scaleX(${1 - left / timer.seconds})` }} aria-hidden />
      <span className="timer-time" role="timer">{done ? t("Time's up") : clock(left)}</span>
      <span className="timer-label">{timer.label}</span>
      <button className="btn small" onClick={toggle}>{running ? t('Pause') : done ? '↻' : left < timer.seconds ? t('Resume') : t('Start timer')}</button>
      {!running && left < timer.seconds && !done && <button className="link" onClick={() => setLeft(timer.seconds)}>{t('Reset')}</button>}
    </div>
  );
}
