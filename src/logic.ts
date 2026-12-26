// Logique pure (aucune dépendance React Native) : testée par `npm test`.

export type Domain = 'sleep' | 'food' | 'move' | 'light' | 'care';

export type Settings = {
  bed: number; // minutes depuis minuit
  wake: number;
  strictFasting: boolean; // dernier repas 7 h après le réveil, comme dans le protocole (réveil 5 h, repas à midi)
  extras: string[]; // étapes payantes activées
  reminders: boolean;
  kcalGoal: number;
  proteinGoal: number;
};

export type Sleep = { bed: number; wake: number; rhr?: number };
export type Meal = { id: string; name: string; kcal: number; protein: number };
export type WorkoutKind = 'strength' | 'zone2' | 'vigorous' | 'mobility';
export type Workout = { id: string; kind: WorkoutKind; min: number };
export type Day = {
  done?: string[];
  skipped?: string[];
  sleep?: Sleep;
  meals?: Meal[];
  workouts?: Workout[];
  weight?: number;
};
export type Goal = 'sleep' | 'energy' | 'fitness' | 'weight' | 'longevity';
export type HealthFlag = 'pregnant' | 'diabetes' | 'heart' | 'kidney' | 'eating';
export type Body = { sex: 'f' | 'm' | 'x'; age: number; height: number; weight: number };
export type Profile = {
  goal: Goal;
  body?: Body;
  health: HealthFlag[] | null; // null : préfère ne pas répondre
  sleepQuality: number; // 0 mal, 1 moyen, 2 bien
  activity: number; // 0 presque jamais … 3 cinq fois ou plus
};
/** profile : absent = jamais demandé, null = questionnaire passé. */
export type Data = { v: 1; settings: Settings; days: Record<string, Day>; profile?: Profile | null };

export const DEFAULTS: Data = {
  v: 1,
  settings: {
    bed: 22 * 60,
    wake: 6 * 60,
    strictFasting: false,
    extras: [],
    reminders: false,
    kcalGoal: 2250,
    proteinGoal: 130,
  },
  days: {},
};

export const DAY = 1440;
export const mod = (m: number) => ((m % DAY) + DAY) % DAY;
export const hhmm = (m: number) =>
  `${String(Math.floor(mod(m) / 60)).padStart(2, '0')}:${String(mod(m) % 60).padStart(2, '0')}`;
export const duration = (bed: number, wake: number) => mod(wake - bed);
export const hm = (min: number) => {
  const m = Math.round(min);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
};
/** Entre 3 h et 14 h au lit : au-delà, les étapes de la journée se chevaucheraient. */
export const validNight = (bed: number, wake: number) => duration(bed, wake) >= 180 && duration(bed, wake) <= 840;

export type Step = {
  id: string;
  domain: Domain;
  title: string;
  detail: string;
  at: number;
  extra?: boolean;
  remind?: boolean;
  cta?: string;
};

type Def = Omit<Step, 'at'> & { at: (s: Settings) => number };

export const lastMeal = (s: Settings) => mod(s.strictFasting ? s.wake + 7 * 60 : s.bed - 4 * 60);
const fromWake = (d: number) => (s: Settings) => mod(s.wake + d);
const beforeBed = (d: number) => (s: Settings) => mod(s.bed - d);

export const STEP_DEFS: Def[] = [
  { id: 'breathe', domain: 'care', title: 'Respiration ou méditation', detail: '5 min, avant tout écran.', at: fromWake(5) },
  { id: 'light', domain: 'light', title: 'Lumière du matin', detail: 'Sortez dans la demi-heure qui suit le réveil. La lumière règle votre horloge interne.', at: fromWake(15), remind: true },
  { id: 'creatine', extra: true, domain: 'food', title: 'Créatine', detail: '5 g dans un verre d’eau. La version générique convient.', at: fromWake(25) },
  { id: 'breakfast', domain: 'food', title: 'Petit-déjeuner', detail: 'Protéines, noix, baies et 1 c. à s. d’huile d’olive.', at: fromWake(35) },
  { id: 'workout', domain: 'move', title: 'Entraînement', detail: '60 à 90 min dans l’idéal, mais 20 min suffisent pour commencer.', at: fromWake(60), remind: true },
  { id: 'sauna', extra: true, domain: 'care', title: 'Sauna sec', detail: '15 à 20 min entre 80 et 90 °C, 3 à 5 fois par semaine.', at: fromWake(150) },
  { id: 'redlight', extra: true, domain: 'light', title: 'Lumière rouge', detail: '6 min, corps entier.', at: fromWake(180) },
  { id: 'skin', domain: 'care', title: 'Visage et protection solaire', detail: 'Nettoyant, hydratant, écran minéral si l’indice UV est élevé.', at: fromWake(210) },
  { id: 'greens', domain: 'food', title: 'Super Veggie', detail: 'Lentilles, brocoli, chou-fleur, champignons.', at: fromWake(360) },
  { id: 'moves', domain: 'move', title: 'Pauses actives', detail: '2 à 3 min de mouvement toutes les 30 min, 5 à 10 min après chaque repas.', at: fromWake(390) },
  { id: 'caffeine', domain: 'sleep', title: 'Dernière caféine', detail: 'Plus de café ni d’alcool dans les 8 à 10 h avant le coucher.', at: beforeBed(600), remind: true },
  { id: 'fluids', domain: 'sleep', title: 'Réduire les boissons', detail: 'Le protocole arrête les boissons 4 h 30 avant le coucher. Buvez si vous avez soif.', at: beforeBed(270) },
  { id: 'lastmeal', domain: 'food', title: 'Dernier repas terminé', detail: 'Au moins 4 h avant le coucher.', at: lastMeal, remind: true },
  { id: 'screens', domain: 'sleep', title: 'Éteignez les écrans', cta: 'Commencer le retour au calme', detail: 'Lisez, étirez-vous ou parlez avec vos proches, sous une lumière tamisée.', at: beforeBed(60), remind: true },
  { id: 'walk', domain: 'move', title: 'Marche du soir', detail: '10 min dehors, sans téléphone.', at: beforeBed(55) },
  { id: 'teeth', domain: 'care', title: 'Dents et visage', detail: 'Fil dentaire, brosse souple, gratte-langue, nettoyant.', at: beforeBed(30) },
  { id: 'bed', domain: 'sleep', title: 'Au lit', detail: 'Chambre sombre, silencieuse, 18 à 21 °C.', at: beforeBed(0), remind: true },
];

/** Étapes actives, triées depuis le réveil (le coucher peut tomber après minuit). */
export function steps(s: Settings): Step[] {
  return STEP_DEFS.filter((d) => !d.extra || s.extras.includes(d.id))
    .map((d) => ({ ...d, at: d.at(s) }))
    .sort((a, b) => mod(a.at - s.wake) - mod(b.at - s.wake));
}

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Midi évite les décalages lors des changements d’heure. */
export const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};
export const shiftKey = (k: string, n: number) => {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};

/** Le jour change à 4 h, ou 2 h après un coucher tardif, mais toujours au moins une heure avant le réveil. */
export function rollover(s: Settings): number {
  const late = s.bed < s.wake ? s.bed + 120 : 0;
  return Math.max(0, Math.min(Math.max(240, late), s.wake - 60));
}
export function logicalToday(now: Date, s: Settings): string {
  const k = dateKey(now);
  return now.getHours() * 60 + now.getMinutes() < rollover(s) ? shiftKey(k, -1) : k;
}

export type Moment = 'matin' | 'midi' | 'soir';
export const MOMENTS: Moment[] = ['matin', 'midi', 'soir'];

/** Le soir commence 4 h 30 avant le coucher et dure jusqu’au réveil ; le matin couvre les 6 h après le réveil. */
export function momentOf(at: number, s: Settings): Moment {
  if (mod(at - s.bed) < duration(s.bed, s.wake) || mod(s.bed - at) <= 270) return 'soir';
  return mod(at - s.wake) < 360 ? 'matin' : 'midi';
}

/** Minutes depuis le réveil. Négatif entre le changement de jour et le réveil : tout reste à venir. */
const position = (minute: number, s: Settings) =>
  minute >= rollover(s) && minute < s.wake ? minute - s.wake : mod(minute - s.wake);

/** Étape à faire maintenant (de 15 min avant à 2 h après son heure) et prochaine étape à venir. */
export function agenda(minute: number, day: Day | undefined, snoozed: string[], s: Settings) {
  const pos = position(minute, s);
  const open = steps(s).filter((x) => !day?.done?.includes(x.id) && !day?.skipped?.includes(x.id));
  const off = (x: Step) => mod(x.at - s.wake);
  const focus = open.find((x) => off(x) - 15 <= pos && pos <= off(x) + 120 && !snoozed.includes(x.id));
  return {
    focus,
    // Étapes repoussées dont l’heure est encore bonne : elles vont revenir.
    waiting: open.filter((x) => off(x) - 15 <= pos && pos <= off(x) + 120 && snoozed.includes(x.id)),
    next: open.find((x) => x !== focus && (off(x) - 15 > pos || (focus && off(x) >= off(focus) && !snoozed.includes(x.id)))),
    missed: open.filter((x) => off(x) + 120 < pos).length,
  };
}

export function score(day: Day | undefined, s: Settings) {
  const list = steps(s);
  const done = list.filter((x) => day?.done?.includes(x.id)).length;
  return { done, total: list.length, pct: Math.round((done / list.length) * 100) };
}

/** Les 7 jours, du lundi au dimanche, qui contiennent `key`. */
export function weekOf(key: string): string[] {
  const monday = shiftKey(key, -((parseKey(key).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => shiftKey(monday, i));
}

export function weekTotals(days: Data['days'], key: string) {
  const w = weekOf(key).flatMap((k) => days[k]?.workouts ?? []);
  const sum = (k: WorkoutKind) => w.filter((x) => x.kind === k).reduce((n, x) => n + x.min, 0);
  return {
    strength: w.filter((x) => x.kind === 'strength').length,
    zone2: sum('zone2'),
    vigorous: sum('vigorous'),
    total: w.reduce((n, x) => n + x.min, 0),
  };
}

/** Écart le plus court entre deux heures, à travers minuit. */
export const gap = (a: number, b: number) => Math.min(mod(a - b), mod(b - a));

export function sleepStats(days: Data['days'], key: string, target: number) {
  const nights = Array.from({ length: 7 }, (_, i) => shiftKey(key, i - 6)).map((k) => ({ key: k, sleep: days[k]?.sleep }));
  const logged = nights.flatMap((n) => (n.sleep ? [n.sleep] : []));
  const avg = (f: (s: Sleep) => number) => (logged.length ? logged.reduce((n, x) => n + f(x), 0) / logged.length : null);
  return {
    nights,
    avg: avg((x) => duration(x.bed, x.wake)),
    drift: avg((x) => gap(x.bed, target)),
  };
}

const between = (x: number | null, a: number, b: number) => x !== null && Number.isFinite(x) && x >= a && x <= b;
export const inRange = (b: { age: number | null; height: number | null; weight: number | null }) =>
  between(b.age, 13, 110) && between(b.height, 120, 230) && between(b.weight, 30, 300);

const minor = (p: Profile) => !!p.body && p.body.age < 18;
/** Un objectif de calories serait inadapté, voire nocif. */
export const hideCalories = (p?: Profile | null) => !!p && (minor(p) || !!p.health?.some((x) => x === 'eating' || x === 'pregnant'));
export const needsDoctor = (p?: Profile | null) => !!p && (minor(p) || !!p.health?.length);

/**
 * Point de départ. Énergie : Mifflin-St Jeor × niveau d’activité (1,4 à 1,75).
 * Protéines : 1 à 1,6 g/kg selon le sport (0,83 au minimum selon l’EFSA, 1,4 à 2 pour les sportifs selon l’ISSN), 0,8 en cas de maladie rénale.
 */
export function advise(p: Profile) {
  const b = p.body;
  const hidden = hideCalories(p);
  const bmi = b ? b.weight / (b.height / 100) ** 2 : 0;
  // Déficit réservé aux adultes en surpoids, sans situation de santé déclarée ni réponse manquante.
  const deficit = !!b && p.goal === 'weight' && p.health?.length === 0 && !minor(p) && b.age < 70 && bmi >= 25;
  let kcal: number | undefined;
  let protein: number | undefined;
  if (b && !hidden) {
    const rest = 10 * b.weight + 6.25 * b.height - 5 * b.age + { m: 5, f: -161, x: -78 }[b.sex];
    const need = rest * [1.4, 1.5, 1.6, 1.75][p.activity] * (deficit ? 0.9 : 1);
    kcal = Math.min(5000, Math.max(1200, Math.round(need / 50) * 50));
    // Au-delà d’un IMC de 25, le poids correspondant à 25 évite de surestimer.
    const ref = Math.min(b.weight, 25 * (b.height / 100) ** 2);
    protein = Math.min(300, Math.max(30, Math.round((ref * (p.health?.includes('kidney') ? 0.8 : [1, 1.2, 1.4, 1.6][p.activity])) / 5) * 5));
  }
  const priority =
    p.sleepQuality === 0 || p.goal === 'sleep'
      ? 'Commencez par le sommeil : gardez la même heure de coucher chaque soir et éteignez les écrans une heure avant.'
      : p.activity === 0
        ? 'Commencez par bouger : 10 minutes de marche après un repas suffisent les premiers jours.'
        : p.goal === 'energy'
          ? 'Commencez par la lumière : sortez dans la demi-heure qui suit votre réveil.'
          : p.goal === 'fitness'
            ? 'Commencez par la force : visez deux à trois séances par semaine, puis ajoutez de l’endurance.'
            : p.goal === 'weight' && !hidden
              ? 'Commencez par le dîner : terminez-le au moins 4 h avant le coucher et notez vos repas.'
              : 'Commencez par la régularité : mêmes heures de coucher, de réveil et de repas chaque jour.';
  return { kcal, protein, deficit, hideCalories: hidden, priority };
}

const isProfile = (p: unknown): p is Profile =>
  isObj(p) &&
  ['sleep', 'energy', 'fitness', 'weight', 'longevity'].includes(p.goal) &&
  (p.health === null || (Array.isArray(p.health) && p.health.every((x: unknown) => ['pregnant', 'diabetes', 'heart', 'kidney', 'eating'].includes(x as string)))) &&
  [0, 1, 2].includes(p.sleepQuality) &&
  [0, 1, 2, 3].includes(p.activity) &&
  (p.body === undefined || (isObj(p.body) && ['f', 'm', 'x'].includes(p.body.sex) && inRange(p.body as Body)));

const isObj = (x: unknown): x is Record<string, any> => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isTime = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) < DAY;
const strings = (x: unknown) => Array.isArray(x) && x.every((y) => typeof y === 'string');
const isDate = (k: string) => /^\d{4}-\d\d-\d\d$/.test(k) && dateKey(parseKey(k)) === k;
const entry = (x: unknown): x is Record<string, any> => isObj(x) && typeof x.id === 'string';

/** Valide une sauvegarde. Lève une erreur plutôt que de charger des données corrompues. */
export function parseData(json: string): Data {
  const d = JSON.parse(json);
  if (!isObj(d) || d.v !== 1 || !isObj(d.settings) || !isObj(d.days)) throw new Error('format');
  const s = { ...DEFAULTS.settings, ...d.settings };
  if (!isTime(s.bed) || !isTime(s.wake) || !num(s.kcalGoal) || s.kcalGoal <= 0 || !num(s.proteinGoal) || s.proteinGoal <= 0 || !strings(s.extras)) throw new Error('settings');
  if (typeof s.strictFasting !== 'boolean' || typeof s.reminders !== 'boolean') throw new Error('settings');
  for (const [k, day] of Object.entries(d.days)) {
    if (!isDate(k) || !isObj(day)) throw new Error('day');
    for (const f of ['done', 'skipped']) if (day[f] !== undefined && !strings(day[f])) throw new Error(f);
    for (const f of ['meals', 'workouts']) if (day[f] !== undefined && !(Array.isArray(day[f]) && day[f].every(entry))) throw new Error(f);
    if (day.meals?.some((m: any) => typeof m.name !== 'string' || !num(m.kcal) || !num(m.protein) || m.kcal < 0 || m.protein < 0)) throw new Error('meals');
    if (day.workouts?.some((w: any) => typeof w.kind !== 'string' || !num(w.min) || w.min < 0)) throw new Error('workouts');
    if (day.sleep !== undefined && (!isObj(day.sleep) || !isTime(day.sleep.bed) || !isTime(day.sleep.wake) || (day.sleep.rhr !== undefined && !num(day.sleep.rhr)))) throw new Error('sleep');
    if (day.weight !== undefined && !(num(day.weight) && day.weight > 0)) throw new Error('weight');
  }
  if (d.profile !== undefined && d.profile !== null && !isProfile(d.profile)) throw new Error('profile');
  return { v: 1, settings: s as Settings, days: d.days, ...(d.profile === undefined ? {} : { profile: d.profile }) };
}
