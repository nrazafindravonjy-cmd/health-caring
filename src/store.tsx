import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { DEFAULTS, logicalToday, parseData, type Data, type Day, type Settings } from './logic';

const KEY = 'health-caring'; // ancien nom, conservé pour garder les données existantes

type Store = {
  data: Data;
  now: Date;
  today: string;
  date: string; // jour affiché
  setDate: (k: string) => void;
  patchDay: (f: (d: Day) => Partial<Day>) => void;
  patchSettings: (p: Partial<Settings>) => void;
  replace: (d: Data) => void;
  snoozed: string[];
  snooze: (id: string) => void; // 30 min
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [picked, setPicked] = useState<string | null>(null);
  const [naps, setNaps] = useState<Record<string, number>>({});
  const saved = useRef<Data | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(KEY).catch(() => null);
      let d = DEFAULTS;
      if (raw) {
        try {
          d = parseData(raw);
        } catch {
          // On garde une copie des données illisibles au lieu de les écraser.
          await AsyncStorage.setItem(`${KEY}-corrompu`, raw).catch(() => {});
        }
      }
      saved.current = d;
      setData(d);
    })();
    const tick = () => setNow(new Date());
    const t = setInterval(tick, 30_000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') tick();
    });
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (!data || data === saved.current) return;
    saved.current = data;
    const json = JSON.stringify(data);
    queue.current = queue.current.then(() => AsyncStorage.setItem(KEY, json)).catch(() => {});
  }, [data]);

  if (!data) return fallback;

  const today = logicalToday(now, data.settings);
  const date = picked ?? today;
  return (
    <Ctx.Provider
      value={{
        data,
        now,
        today,
        date,
        setDate: (k) => setPicked(k >= today ? null : k),
        patchDay: (f) =>
          setData((d) => {
            const day = d!.days[date] ?? {};
            return { ...d!, days: { ...d!.days, [date]: { ...day, ...f(day) } } };
          }),
        patchSettings: (p) => setData((d) => ({ ...d!, settings: { ...d!.settings, ...p } })),
        replace: setData,
        snoozed: Object.keys(naps).filter((id) => naps[id] > now.getTime()),
        snooze: (id) => {
          setNow(new Date());
          setNaps((n) => ({ ...n, [id]: Date.now() + 30 * 60_000 }));
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
