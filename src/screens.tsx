import { useEffect, useState } from 'react';
import { AppState, Linking, Pressable, Share, Text, View } from 'react-native';
import { KINDS, PLAN, RECIPES } from './content';
import {
  STEP_DEFS, duration, hhmm, hm, parseData, parseKey, sleepStats, steps, hideCalories, needsDoctor, validNight, weekTotals,
  type Meal, type WorkoutKind,
} from './logic';
import { askExact, askPermission, hasPermission, isExact, syncReminders } from './reminders';
import { useStore } from './store';
import { Bar, Button, C, DayNav, Entry, F, H1, Input, Num, P, Section, Stepper, TimeStepper, Toggle, dayLabel, domainColor, st, tap, toNum } from './ui';

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function SleepScreen() {
  const { data, date, patchDay } = useStore();
  const s = data.settings;
  const cur = data.days[date]?.sleep;
  const v = cur ?? { bed: s.bed, wake: s.wake };
  const stats = sleepStats(data.days, date, s.bed);
  const set = (p: Partial<typeof v>) => patchDay((d) => ({ sleep: { ...(d.sleep ?? v), ...p } }));
  const rhr = cur?.rhr;
  const MAX = 600;
  return (
    <>
      <View style={{ alignItems: 'center', paddingVertical: 12 }}>
        <Num style={{ fontSize: 58, lineHeight: 68, color: cur ? C.text : C.dim }}>{hm(duration(v.bed, v.wake))}</Num>
        <P>{cur ? 'Nuit enregistrée' : 'Nuit prévue, à confirmer'}</P>
      </View>
      <TimeStepper label="Coucher" value={v.bed} color={C.sleep} onChange={(bed) => set({ bed })} />
      <TimeStepper label="Réveil" value={v.wake} color={C.sleep} onChange={(wake) => set({ wake })} />
      <Stepper label="Pouls au coucher" text={rhr ? `${rhr}` : '–'} color={C.sleep} onStep={(d) => set({ rhr: rhr ? Math.max(30, Math.min(150, rhr + d)) : 60 })} />
      <View style={{ marginTop: 10 }}>
        {cur ? <Button quiet label="Effacer cette nuit" onPress={() => patchDay(() => ({ sleep: undefined }))} /> : <Button label="Confirmer ces horaires" color={C.sleep} onPress={() => set({})} />}
      </View>
      <Section title="7 dernières nuits">
        <View style={{ flexDirection: 'row', height: 150, gap: 10, alignItems: 'flex-end' }}>
          {stats.nights.map((n) => {
            const m = n.sleep ? duration(n.sleep.bed, n.sleep.wake) : 0;
            const day = parseKey(n.key).toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3);
            return (
              <View key={n.key} style={{ flex: 1, alignItems: 'center', gap: 5 }} accessible accessibilityLabel={`${day} : ${m ? hm(m) : 'aucune donnée'}`}>
                <P style={{ fontSize: 12, lineHeight: 16 }}>{m ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : ''}</P>
                <View style={{ width: '100%', maxWidth: 40, height: m ? Math.max(6, (Math.min(m, MAX) / MAX) * 100) : 3, borderRadius: 10, backgroundColor: !m ? C.line : n.key === date ? C.sleep : '#B5B1DC' }} />
                <P style={{ fontSize: 12, lineHeight: 16 }}>{day}</P>
              </View>
            );
          })}
        </View>
        {stats.avg !== null && stats.drift !== null ? (
          <P>{`Vous dormez ${hm(stats.avg)} en moyenne et vous vous écartez de ${Math.round(stats.drift)} min de votre heure de coucher.`}</P>
        ) : (
          <P>Confirmez une première nuit pour voir votre moyenne et votre régularité.</P>
        )}
      </Section>
      <Section title="Ce qui compte">
        <P>Visez 7 à 9 h au lit et gardez la même heure de coucher chaque jour, car la régularité prime sur l’heure choisie.</P>
        <P>Manger tard élève le pouls au coucher et dégrade le sommeil. Finissez donc votre dernier repas au moins 4 h avant, puis suivez votre pouls pour voir l’effet.</P>
      </Section>
    </>
  );
}

export function FoodScreen() {
  const { data, date, patchDay } = useStore();
  const s = data.settings;
  const meals = data.days[date]?.meals ?? [];
  const sum = (k: 'kcal' | 'protein') => Math.round(meals.reduce((n, m) => n + m[k], 0));
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const add = (m: Omit<Meal, 'id'>) => patchDay((d) => ({ meals: [...(d.meals ?? []), { ...m, id: newId() }] }));
  const k = hideCalories(data.profile) ? 0 : toNum(kcal);
  const p = protein.trim() ? toNum(protein) : 0;
  const noKcal = hideCalories(data.profile);
  const eatEnd = steps(s).find((x) => x.id === 'lastmeal')!.at;
  return (
    <>
      <View style={{ gap: 20 }}>
        {!noKcal && <Bar label="Énergie" value={sum('kcal')} goal={s.kcalGoal} unit="kcal" color={C.food} />}
        <Bar label="Protéines" value={sum('protein')} goal={s.proteinGoal} unit="g" color={C.food} />
        <P>{`Votre fenêtre de repas va de ${hhmm(s.wake + 35)} à ${hhmm(eatEnd)}.`}</P>
      </View>
      {meals.length > 0 && (
        <View style={{ marginTop: 12 }}>
          {meals.map((m) => (
            <Entry key={m.id} title={m.name} value={noKcal ? `${Math.round(m.protein)} g` : `${Math.round(m.kcal)} kcal, ${Math.round(m.protein)} g`} onRemove={() => patchDay((d) => ({ meals: d.meals?.filter((x) => x.id !== m.id) }))} />
          ))}
        </View>
      )}
      <Section title="Recettes du protocole">
        {RECIPES.map((r) => (
          <View key={r.name} style={{ backgroundColor: C.panel, borderRadius: 24, padding: 18, gap: 10 }}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === r.name }} onPress={() => setOpen(open === r.name ? null : r.name)} style={{ minHeight: 48, justifyContent: 'center' }}>
              <Text style={[st.label, { fontFamily: F.b }]}>{r.name}</Text>
              <P style={{ fontSize: 14 }}>{noKcal ? `${r.protein} g de protéines.` : `${r.kcal} kcal, ${r.protein} g de protéines. ${r.note}.`}</P>
              <P style={{ fontSize: 14, color: C.food }}>{open === r.name ? 'Masquer les ingrédients' : 'Voir les ingrédients'}</P>
            </Pressable>
            {open === r.name && (
              <>
                <P>{r.ingredients}</P>
                <P style={{ color: C.text }}>{`Pour payer moins : ${r.saving}`}</P>
              </>
            )}
            <Button label="Ajouter ce repas" color={C.food} onPress={() => add({ name: r.name, kcal: r.kcal, protein: r.protein })} />
          </View>
        ))}
      </Section>
      <Section title="Autre repas">
        <View style={{ flexDirection: 'row' }}>
          <Input label="Nom" max={60} value={name} onChange={setName} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {!noKcal && <Input label="Énergie (kcal)" value={kcal} onChange={setKcal} numeric />}
          <Input label="Protéines (g)" value={protein} onChange={setProtein} numeric />
        </View>
        <Button
          label="Ajouter"
          color={C.food}
          disabled={k === null || p === null}
          onPress={() => {
            add({ name: name.trim() || 'Repas', kcal: k!, protein: p! });
            setName('');
            setKcal('');
            setProtein('');
          }}
        />
      </Section>
    </>
  );
}

export function MoveScreen() {
  const { data, date, patchDay } = useStore();
  const w = weekTotals(data.days, date);
  const list = data.days[date]?.workouts ?? [];
  const [kind, setKind] = useState<WorkoutKind>('strength');
  const [min, setMin] = useState(KINDS.strength.min);
  const plan = PLAN[(parseKey(date).getDay() + 6) % 7];
  return (
    <>
      <View style={{ gap: 20 }}>
        <Bar label="Force" value={w.strength} goal={3} unit="séances" color={C.move} />
        <Bar label="Zone 2" value={w.zone2} goal={150} unit="min" color={C.move} />
        <Bar label="Intense" value={w.vigorous} goal={75} unit="min" color={C.move} />
        <P>{`${hm(w.total)} cette semaine, pour un objectif de 6 h.`}</P>
      </View>
      <Section title="Séance type du jour">
        <Text style={[st.label, { fontFamily: F.b, color: C.move }]}>{`${plan.title}, ${plan.time}`}</Text>
        <P>{plan.body}</P>
      </Section>
      <Section title="Noter une séance">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} accessibilityRole="radiogroup">
          {(Object.keys(KINDS) as WorkoutKind[]).map((k) => (
            <Pressable
              key={k}
              accessibilityRole="radio"
              accessibilityState={{ checked: k === kind }}
              onPress={() => {
                tap();
                setKind(k);
                setMin(KINDS[k].min);
              }}
              style={{ minHeight: 48, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 24, backgroundColor: k === kind ? C.move : C.panel }}
            >
              <Text style={{ color: k === kind ? '#fff' : C.text, fontFamily: F.m, fontSize: 16 }}>{KINDS[k].label}</Text>
            </Pressable>
          ))}
        </View>
        <Stepper label="Durée (min)" text={`${min}`} color={C.move} onStep={(d) => setMin((m) => Math.max(5, Math.min(300, m + d * 5)))} />
        <Button
          label="Enregistrer la séance"
          color={C.move}
          onPress={() => patchDay((d) => ({ workouts: [...(d.workouts ?? []), { id: newId(), kind, min }], done: [...new Set([...(d.done ?? []), 'workout'])], skipped: d.skipped?.filter((x) => x !== 'workout') }))}
        />
        {list.map((x) => (
          <Entry key={x.id} title={KINDS[x.kind]?.label ?? x.kind} value={`${x.min} min`} onRemove={() => patchDay((d) => ({ workouts: d.workouts?.filter((y) => y.id !== x.id) }))} />
        ))}
      </Section>
    </>
  );
}

export function WeightScreen() {
  const { data, patchDay } = useStore();
  const [weight, setWeight] = useState('');
  const w = toNum(weight);
  const history = Object.entries(data.days)
    .flatMap(([k, d]) => (d.weight ? [{ k, w: d.weight }] : []))
    .sort((a, b) => b.k.localeCompare(a.k))
    .slice(0, 5);
  return (
    <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
          <Input label="Poids (kg)" value={weight} onChange={setWeight} numeric />
          <Button
            label="Enregistrer"
            color={C.care}
            disabled={w === null || w < 20 || w > 400}
            onPress={() => {
              patchDay(() => ({ weight: w! }));
              setWeight('');
            }}
          />
        </View>
        {history.map((h) => (
          <Entry key={h.k} title={parseKey(h.k).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} value={`${String(h.w).replace('.', ',')} kg`} onRemove={() => patchDay(() => ({ weight: undefined }), h.k)} />
        ))}
      {history.length === 0 && <P>Notez votre poids une fois par semaine, le matin, pour suivre la tendance.</P>}
    </View>
  );
}

export function MeScreen() {
  const { data, patchSettings, replace, askProfile } = useStore();
  const s = data.settings;
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState('');
  const [denied, setDenied] = useState(false);
  const [exact, setExact] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const night = (p: { bed?: number; wake?: number }) => {
    if (validNight(p.bed ?? s.bed, p.wake ?? s.wake) || !validNight(s.bed, s.wake)) patchSettings(p);
  };
  // L’autorisation peut être retirée dans les réglages d’Android, sans que l’application le sache.
  useEffect(() => {
    if (!s.reminders) return;
    const check = () => {
      hasPermission().then((ok) => setDenied(!ok)).catch(() => {});
      isExact().then(setExact).catch(() => {});
    };
    check();
    const sub = AppState.addEventListener('change', (x) => x === 'active' && check());
    return () => sub.remove();
  }, [s.reminders]);
  const strict = s.bed === 1230 && s.wake === 300 && s.strictFasting;
  return (
    <>
      <H1>Réglages</H1>
      <Section title="Mon profil">
        <P>{data.profile ? 'Vos horaires et vos objectifs partent de vos réponses.' : 'Répondez à six questions pour adapter l’application à votre situation.'}</P>
        <Button quiet label={data.profile ? 'Modifier mes réponses' : 'Répondre aux questions'} onPress={askProfile} />
        {needsDoctor(data.profile) && <P style={{ color: C.move }}>Selon vos réponses, demandez un avis médical avant le jeûne strict, le sauna ou le sport intense.</P>}
      </Section>
      <Section title="Mon rythme">
        <TimeStepper label="Coucher" value={s.bed} step={15} onChange={(bed) => night({ bed })} />
        <TimeStepper label="Réveil" value={s.wake} step={15} onChange={(wake) => night({ wake })} />
        <P>{`Vous prévoyez ${hm(duration(s.bed, s.wake))} au lit. Toutes les étapes suivent ces deux heures, qui doivent laisser 3 à 14 h au lit.`}</P>
        <Toggle label="Jeûne strict" detail="Dernier repas 7 h après le réveil. Sinon, 4 h avant le coucher." value={s.strictFasting} color={C.food} onChange={(strictFasting) => patchSettings({ strictFasting })} />
        <Button label={strict ? 'Horaires du protocole appliqués' : 'Prendre les horaires du protocole'} disabled={strict} onPress={() => patchSettings({ bed: 1230, wake: 300, strictFasting: true })} />
        <Toggle
          label="Rappels"
          detail="10 min avant les étapes clés."
          value={s.reminders}
          onChange={async (on) => {
            const ok = !on || (await askPermission().catch(() => false));
            setDenied(!ok);
            patchSettings({ reminders: on && ok });
          }}
        />
        {s.reminders && !denied && !exact && (
          <>
            <P>Android peut retarder ces rappels d’une heure. Autorisez « Alarmes et rappels » pour les recevoir à l’heure.</P>
            <Button
              quiet
              label="Recevoir les rappels à l’heure"
              onPress={() =>
                void askExact()
                  .then((ok) => {
                    setExact(ok);
                    if (ok) syncReminders(s);
                  })
                  .catch(() => {})
              }
            />
          </>
        )}
        {denied && (
          <>
            <P style={{ color: C.move }}>Android bloque les notifications. Autorisez-les dans les réglages du téléphone.</P>
            <Button quiet label="Ouvrir les réglages Android" onPress={() => void Linking.openSettings().catch(() => {})} />
          </>
        )}
      </Section>
      <Section title="Étapes payantes">
        <P>Le protocole de base est gratuit, donc ces étapes restent facultatives.</P>
        {STEP_DEFS.filter((d) => d.extra).map((d) => (
          <Toggle key={d.id} label={d.title} detail={d.detail} value={s.extras.includes(d.id)} color={domainColor(d.domain)} onChange={(on) => patchSettings({ extras: on ? [...s.extras, d.id] : s.extras.filter((x) => x !== d.id) })} />
        ))}
      </Section>
      <Section title="Objectifs quotidiens">
        {!hideCalories(data.profile) && <Stepper label="Énergie (kcal)" text={`${s.kcalGoal}`} color={C.food} onStep={(d) => patchSettings({ kcalGoal: Math.max(1200, Math.min(5000, s.kcalGoal + d * 50)) })} />}
        <Stepper label="Protéines (g)" text={`${s.proteinGoal}`} color={C.food} onStep={(d) => patchSettings({ proteinGoal: Math.max(30, Math.min(300, s.proteinGoal + d * 5)) })} />
        <P>{hideCalories(data.profile) ? 'Adaptez cet objectif avec un professionnel de santé.' : 'Ce sont des estimations. Adaptez-les à votre corps et à votre activité.'}</P>
      </Section>
      <Section title="Sauvegarde">
        <P>Toutes vos données restent sur ce téléphone. Exportez-les avant d’en changer ou de désinstaller l’application, car il n’existe aucune autre copie.</P>
        <Button quiet label="Exporter mes données" onPress={() => void Share.share({ message: JSON.stringify(data) }).catch(() => setMsg('Le partage a échoué. Réessayez.'))} />
        <View style={{ flexDirection: 'row' }}>
          <Input label="Coller une sauvegarde" value={paste} onChange={(x) => {
            setPaste(x);
            setConfirm(false);
          }} />
        </View>
        <Button
          quiet
          label={confirm ? 'Confirmer : effacer et remplacer' : 'Remplacer mes données'}
          disabled={!paste.trim()}
          onPress={() => {
            try {
              const d = parseData(paste);
              if (!confirm) {
                setConfirm(true);
                setMsg(`Sauvegarde valide de ${Object.keys(d.days).length} jours. Elle remplacera vos données actuelles.`);
                return;
              }
              replace(d);
              setConfirm(false);
              setPaste('');
              setMsg('Sauvegarde restaurée.');
            } catch {
              setMsg('Ce texte n’est pas une sauvegarde valide. Vos données n’ont pas changé.');
            }
          }}
        />
        {msg ? <P style={{ color: C.text }}>{msg}</P> : null}
      </Section>
      <Section title="À savoir">
        <P>Cette application s’inspire d’un protocole de longévité public, sans lien avec son auteur. Elle n’est pas un avis médical et n’inclut aucun médicament sur ordonnance. Consultez un médecin avant un jeûne, un sauna ou un entraînement intense, surtout en cas de grossesse, de diabète, de trouble alimentaire ou de maladie cardiaque.</P>
      </Section>
    </>
  );
}

const SECTIONS = {
  sleep: { label: 'Sommeil', color: C.sleep, Screen: SleepScreen },
  food: { label: 'Repas', color: C.food, Screen: FoodScreen },
  move: { label: 'Sport', color: C.move, Screen: MoveScreen },
  weight: { label: 'Poids', color: C.care, Screen: WeightScreen },
};
export type SectionId = keyof typeof SECTIONS;

export function Progress({ section, setSection }: { section: SectionId; setSection: (s: SectionId) => void }) {
  const { date, today } = useStore();
  const { Screen } = SECTIONS[section];
  return (
    <>
      <H1>Mes progrès</H1>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <P style={{ flex: 1 }}>{dayLabel(date, today)}</P>
        <DayNav />
      </View>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4, marginBottom: 24 }}>
        {(Object.keys(SECTIONS) as SectionId[]).map((k) => {
          const on = k === section;
          return (
            <Pressable
              key={k}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                tap();
                setSection(k);
              }}
              style={{ flexGrow: 1, minHeight: 48, paddingHorizontal: 10, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? SECTIONS[k].color : C.panel }}
            >
              <Text style={{ fontFamily: F.m, fontSize: 15, color: on ? '#fff' : C.text }}>{SECTIONS[k].label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Screen key={section} />
    </>
  );
}
