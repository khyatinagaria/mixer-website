import { useEffect, useState } from 'react';

const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };

/** State that survives a reload (kept in this browser only). `fix` repairs values saved by an older version. */
export function useStored<T>(key: string, initial: T, fix: (v: T) => T = v => v) {
  const [v, set] = useState<T>(() => fix(read(key, initial)));
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } }, [key, v]);
  return [v, set] as const;
}

/** One line of the shopping list. `id` is an ingredient id, or the text itself for anything without a pantry chip. */
export type ShopItem = { id: string; for: string[]; got: boolean };

export function addItems(list: ShopItem[], ids: string[], drinkId?: string): ShopItem[] {
  const out = list.map(i => ({ ...i }));
  for (const id of ids) {
    const old = out.find(i => i.id === id);
    if (!old) out.push({ id, for: drinkId ? [drinkId] : [], got: false });
    else { old.got = false; if (drinkId && !old.for.includes(drinkId)) old.for = [...old.for, drinkId]; }
  }
  return out;
}
