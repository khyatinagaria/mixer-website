import { useCallback, useEffect, useMemo, useState } from 'react';
import SearchBox from './components/SearchBox';
import { loadLab, type Lab, type Drink } from './lib/data';
import { TASTES, tasteFit } from './lib/facts';
import { handoff } from './lib/handoff';
import { isIndian, label, passesDiet } from './lib/helpers';
import { LangContext, translate, type Lang } from './lib/i18n';
import { matchPantry, SAME, unlocks } from './lib/match';
import { regionsOf } from './lib/desi';
import { outsideFit, sceneById } from './lib/scenes';
import { addItems, useStored, type ShopItem } from './lib/store';
import Pantry from './components/Pantry';
import Filters, { countFilters, HotCold, QuickDiet, type FilterState } from './components/Filters';
import Sheet, { type SheetName } from './components/Sheet';
import Results, { type CardActions, type Row, type Mode } from './components/Results';
import SavedPage from './components/SavedPage';
import SpecCards from './components/SpecCards';
import Stage from './components/Stage';

const freshFilters = (): FilterState => ({ season: null, mood: null, vibe: null, diet: [], indianFirst: false, temp: null, scene: null, outside: null, region: null, taste: TASTES.map(() => null) });
const hashDrink = () => { try { return new URLSearchParams(location.hash.slice(1)).get('drink'); } catch { return null; } };
/** A fixed shuffle for equally good drinks, so the list opens with a mix instead of everything starting with A. */
const mix = (id: string) => { let h = 7; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

export default function App() {
  const [lab, setLab] = useState<Lab | null>(null);
  const [err, setErr] = useState('');
  const [pantry, setPantry] = useStored<string[]>('zpl-pantry', []);
  // filters are not remembered between visits, so the page always opens with nothing chosen
  const [f, setF] = useState<FilterState>(freshFilters);
  const [units, setUnits] = useStored<'ml' | 'spoons'>('zpl-units', 'ml');
  const [night, setNight] = useStored<boolean>('zpl-night', false);
  const [lang, setLang] = useStored<Lang>('zpl-lang', 'en');
  const [favs, setFavs] = useStored<string[]>('zpl-favs', []);
  const [list, setList] = useStored<ShopItem[]>('zpl-list', []);
  const [tab, setTab] = useState<Mode | null>(null);
  const [page, setPage] = useState<'find' | 'saved'>('find');
  const [section, setSection] = useState('all');
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [cards, setCards] = useState(handoff.cards || []); // saved spec cards sent over from an app's built-in browser
  const [openId, setOpenId] = useState<string | null>(hashDrink);

  useEffect(() => { try { localStorage.removeItem('zpl-filters'); } catch { /* private mode */ } }, []); // saved by older versions
  useEffect(() => { loadLab().then(setLab).catch(e => setErr(String(e))); }, []);
  useEffect(() => { try { history.replaceState(null, '', openId ? '#drink=' + openId : location.pathname + location.search); } catch { /* ignore */ } }, [openId]);
  useEffect(() => { const h = () => { const id = hashDrink(); if (id) { setOpenId(id); setPage('find'); } }; window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
  useEffect(() => { document.documentElement.dataset.theme = night ? 'night' : 'day'; }, [night]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const ranked = f.taste.some(v => v != null);
  const results = useMemo(() => {
    if (!lab) return null;
    const scene = sceneById(f.scene);
    const base: { score: number; drink: Drink }[] = lab.engine.recommend({ pantry: [], season: f.season, mood: f.mood, vibe: f.vibe, limit: 9999 }).forYou;
    const fits = (d: Drink) => passesDiet(d, f.diet)
      && (!f.temp || (f.temp === 'hot') === (d.temp === 'hot'))
      && (!scene || scene.fits(d)) && (!f.mood || d.mood.includes(f.mood))
      && (f.outside == null || !!f.temp || outsideFit(d, f.outside) > 0.2)
      && (!f.region || regionsOf(d.id).some(r => r.id === f.region));
    // best first by context, then by taste when a slider is set
    const pool = base.filter(r => fits(r.drink)).map(({ drink: d, score }) => ({
      drink: d, taste: ranked ? tasteFit(d, f.taste) : undefined,
      rank: score + (f.indianFirst && isIndian(d) ? 0.08 : 0) + (scene ? scene.score(d) * 0.6 : 0) + (f.outside != null ? outsideFit(d, f.outside) * 0.4 : 0),
    })).sort((a, b) => (b.taste ?? 0) - (a.taste ?? 0) || b.rank - a.rank || mix(a.drink.id) - mix(b.drink.id));
    if (!pantry.length) return { browse: pool.map(r => ({ ...r, hit: 0 })) as Row[] };

    const have = new Set(pantry);
    const rows: Row[] = pool.map(r => {
      const ids = new Set(r.drink.ingredients.map(i => i.id));
      return { drink: r.drink, taste: r.taste, hit: pantry.filter(p => ids.has(p) || (SAME[p] || []).some(x => ids.has(x))).length, match: matchPantry(r.drink, have, lab.ingById, f.diet) };
    });
    // sort() is stable, so equal rows keep the context and taste order from above
    const by = (key: (r: Row) => number) => (a: Row, b: Row) => (b.taste ?? 0) - (a.taste ?? 0) || key(a) - key(b);
    const size = (r: Row) => r.drink.ingredients.length;
    const now = rows.filter(r => !r.match!.missing.length && r.match!.used > 0).sort(by(r => r.match!.optional.length - r.match!.used * 0.5 + r.match!.subs.length * 0.6));
    const away = rows.filter(r => r.match!.missing.length === 1 && r.match!.used > 0).sort(by(r => r.match!.optional.length - r.match!.used * 0.5 + r.match!.subs.length * 0.6));
    const uses = rows.filter(r => r.hit === pantry.length).sort(by(size));
    const closest = uses.length ? [] : rows.filter(r => r.hit > 0).sort(by(r => size(r) - r.hit * 100)).slice(0, 24);
    return { now, away, uses, closest };
  }, [lab, pantry, f, ranked]);

  const hints = useMemo(() => (lab && pantry.length ? lab.engine.pairsWith(pantry[pantry.length - 1], 8).map((p: any) => p.id) : []), [lab, pantry]);
  const open = useCallback((id: string) => { setOpenId(id); setPage('find'); toTop(); }, []);

  const t = (en: string) => translate(lang, en);
  if (err) return <main className="center"><p>Could not load the drink data. {err}</p></main>;
  if (!lab || !results) return <main className="center"><div className="loader" aria-label="Loading" /><p>Mixing the data…</p></main>;

  const lists = results as Partial<Record<Mode, Row[]>>;
  const last: Mode = lists.closest?.length ? 'closest' : 'uses';
  const tabs = pantry.length ? ([['now', 'Make now'], ['away', 'One item away'], [last, last === 'uses' ? 'Uses all my picks' : 'Closest matches']] as [Mode, string][]).map(([mode, l]) => ({ mode, label: l, count: lists[mode]!.length })) : [];
  // the tab the person chose, or the first one with something in it
  const mode: Mode = !pantry.length ? 'browse' : tabs.find(x => x.mode === tab || (tab === 'uses' && x.mode === 'closest') || (tab === 'closest' && x.mode === 'uses'))?.mode || tabs.find(x => x.count)?.mode || 'now';
  const rows = lists[mode] || [], inView = section === 'all' ? rows.length : rows.filter(r => r.drink.section === section).length;

  const toggle = (id: string) => setPantry(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  const drink = openId ? lab.drinkById[openId] : null;
  const actions: CardActions = {
    open, favs, toggleFav: id => setFavs(x => (x.includes(id) ? x.filter(y => y !== id) : [id, ...x])),
    onList: id => list.some(i => i.id === id && !i.got), addToList: (ids, d) => setList(l => addItems(l, ids, d)),
  };
  const toPrint = cards.map(id => lab.drinkById[id]).filter(Boolean);
  const toBuy = list.filter(i => !i.got).length;

  return (
    <LangContext.Provider value={lang}>
      <div className="app">
        <header className="top">
          <button className="brand" onClick={() => { setPage('find'); setOpenId(null); }}><span className="brand-mark" aria-hidden>◐</span><span><strong role="heading" aria-level={1}>Zero-Proof Mixology Lab</strong><small>{t("Tell us what's in your kitchen. We'll find the drinks.")}</small></span></button>
          <SearchBox drinks={lab.drinks} open={open} />
          <div className="top-btns">
            <button className={'theme' + (page === 'saved' ? ' on' : '')} onClick={() => { setPage(p => (p === 'saved' ? 'find' : 'saved')); toTop(); }} aria-pressed={page === 'saved'} aria-label={`Saved drinks (${favs.length}) and shopping list (${toBuy})`}>♥ {favs.length} · 🛒 {toBuy}</button>
            <button className="theme" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} lang={lang === 'en' ? 'hi' : 'en'} aria-label={lang === 'en' ? 'हिंदी में देखें' : 'Switch to English'}>{lang === 'en' ? 'हिंदी' : 'English'}</button>
            <button className="theme" onClick={() => setNight(n => !n)} aria-pressed={night} aria-label="Toggle day and night theme">{night ? '☀ ' + t('Day') : '☾ ' + t('Night')}</button>
          </div>
        </header>
        {page === 'saved'
          ? <SavedPage lab={lab} a={actions} list={list} setList={setList} stock={ids => setPantry(p => [...new Set([...p, ...ids])])} back={() => setPage('find')} />
          : <>
            <div className="hero">{f.season && <span>{t(label(f.season))} {t('in India')}</span>}<h2>{t("What's in your fridge?")}</h2><p>{lab.drinks.length} {t('non-alcoholic drinks from chai and shikanji to cold brew tonics, matched to what you already have.')}</p></div>
            <main className={'layout' + (drink ? ' with-stage' : '')}>
              <Sheet name={sheet} close={() => setSheet(null)} done={lang === 'hi' ? `${inView} ड्रिंक देखें` : `See ${inView} drink${inView === 1 ? '' : 's'}`}>
                <HotCold f={f} set={setF} />
                <Pantry lab={lab} pantry={pantry} toggle={toggle} suggested={hints} clear={() => { setPantry([]); setTab(null); setOpenId(null); }} />
                <Filters tax={lab.tax} f={f} set={setF} reset={() => setF(freshFilters())} />
              </Sheet>
              {drink && <div className="col-stage">
                <Stage lab={lab} drink={drink} pantry={pantry} diet={f.diet} night={night} units={units} setUnits={setUnits} close={() => setOpenId(null)}
                  fav={favs.includes(drink.id)} toggleFav={() => actions.toggleFav(drink.id)} onList={actions.onList} addToList={actions.addToList} />
              </div>}
              <div className="col-results">
                <Results lab={lab} rows={rows} mode={mode} tabs={tabs} setMode={setTab} pantry={pantry} activeId={openId || undefined} a={actions} ranked={ranked}
                  unlock={mode === 'away' ? unlocks(rows, lab.ingById) : []} addToPantry={toggle} section={section} setSection={setSection}
                  bar={<div className="quickbar">
                    <button className={'pill open' + (countFilters(f) ? ' has' : '')} aria-haspopup="dialog" onClick={() => setSheet('filters')}><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M3 7h10M19 7h2M3 17h2M11 17h10" /><circle cx="16" cy="7" r="2.6" /><circle cx="8" cy="17" r="2.6" /></svg>{t('Filters')}{countFilters(f) > 0 && <b>{countFilters(f)}</b>}</button>
                    <HotCold f={f} set={setF} />
                    <button className={'pill open' + (pantry.length ? ' has' : '')} aria-haspopup="dialog" onClick={() => setSheet('pantry')}>{t('Your pantry')}{pantry.length > 0 && <b>{pantry.length}</b>}</button>
                    <QuickDiet f={f} set={setF} />
                  </div>} />
              </div>
            </main>
          </>}
        {toPrint.length > 0 && <SpecCards lab={lab} drinks={toPrint.map(d => ({ drink: d, ingredients: d.ingredients, steps: d.steps }))} url={location.href} close={() => setCards([])} />}
        <footer className="foot">Zero-proof means no alcohol. Where a recipe shows "Recipe checked against", it follows that published page, scaled to one glass. Recipes marked "House recipe" are our own. Diet labels are a guide; check the packet if you have an allergy.</footer>
      </div>
    </LangContext.Provider>
  );
}
