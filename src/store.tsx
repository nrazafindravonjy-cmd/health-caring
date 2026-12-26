import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { Problem } from './Problem';
import { DEFAULTS, logicalToday, parseData, type Data, type Day, type Settings } from './logic';

const KEY = 'health-caring'; // ancien nom, conservé pour garder les données existantes

type Store = {
  data: Data;
  now: Date;
  today: string;
  date: string; // jour affiché
  setDate: (k: string) => void;
  patchDay: (f: (d: Day) => Partial<Day>, on?: string) => void;
  patchSettings: (p: Partial<Settings>) => void;
  replace: (d: Data) => void;
  notice: string; // problème de stockage à signaler
  naps: Record<string, number>; // étape -> heure de retour (ms)
  snoozed: string[];
  snooze: (id: string) => void; // 30 min
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [picked, setPicked] = useState<{ date: string; on: string } | null>(null);
  const [notice, setNotice] = useState('');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [naps, setNaps] = useState<Record<string, number>>({});
  const saved = useRef<Data | null>(null);
  const writing = useRef(false);

  useEffect(() => {
    (async () => {
      let raw: string | null;
      try {
        raw = await AsyncStorage.getItem(KEY);
      } catch {
        // Ne jamais repartir de zéro ici : la prochaine écriture effacerait les vraies données.
        setFailed(true);
        return;
      }
      setFailed(false);
      let d = DEFAULTS;
      if (raw) {
        try {
          d = parseData(raw);
        } catch {
          // On garde une copie des données illisibles au lieu de les écraser.
          await AsyncStorage.setItem(`${KEY}-corrompu-${Date.now()}`, raw).catch(() => {});
          setNotice('Vos données étaient illisibles. Une copie est gardée et l’application repart de zéro.');
        }
      }
      saved.current = d;
      setData(d);
    })();
  }, [attempt]);

  useEffect(() => {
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
    if (writing.current) return; // la boucle en cours écrira la dernière version
    writing.current = true;
    (async () => {
      let done: Data | null = null;
      try {
        while (done !== saved.current) {
          const d: Data = saved.current!;
          await AsyncStorage.setItem(KEY, JSON.stringify(d));
          done = d;
        }
        setNotice('');
      } catch {
        setNotice('L’enregistrement a échoué. Libérez de l’espace sur le téléphone, puis refaites votre dernière action.');
      } finally {
        writing.current = false;
      }
    })();
  }, [data]);

  if (failed) return <Problem text="Vos données n’ont pas pu être lues. Elles n’ont pas été modifiées." onRetry={() => setAttempt((n) => n + 1)} />;
  if (!data) return fallback;

  const today = logicalToday(now, data.settings);
  // Un jour choisi hier n’est plus valable aujourd’hui : on revient au jour courant.
  const date = picked && picked.on === today && picked.date < today ? picked.date : today;
  return (
    <Ctx.Provider
      value={{
        data,
        now,
        today,
        date,
        setDate: (k) => setPicked(k >= today ? null : { date: k, on: today }),
        patchDay: (f, on = date) =>
          setData((d) => {
            const day = d!.days[on] ?? {};
            return { ...d!, days: { ...d!.days, [on]: { ...day, ...f(day) } } };
          }),
        patchSettings: (p) => setData((d) => ({ ...d!, settings: { ...d!.settings, ...p } })),
        replace: (d) => setData((old) => ({ ...d, settings: { ...d.settings, reminders: old!.settings.reminders } })),
        notice,
        naps,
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
