import { useState } from 'react';
import { Linking, Pressable, Share, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { KINDS, PLAN, RECIPES } from './content';
import { Dial } from './Dial';
import {
  STEP_DEFS, duration, hhmm, hm, nextStep, parseData, parseKey, score, sleepStats, steps, weekTotals,
  type Meal, type WorkoutKind,
} from './logic';
import { askPermission } from './reminders';
import { useStore } from './store';
import { Bar, Button, C, Entry, F, H1, Input, Num, P, Section, Stepper, TimeStepper, Toggle, domainColor, st, tap, toNum } from './ui';

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function Today() {
  const { data, now, today, date, patchDay } = useStore();
  const s = data.settings;
  const list = steps(s);
  const done = data.days[date]?.done ?? [];
  const r = score(data.days[date], s);
  const isToday = date === today;
  const minute = now.getHours() * 60 + now.getMinutes();
  const next = isToday ? nextStep(minute, done, s) : undefined;
  const caption = r.done === r.total ? 'Journée complète' : next ? `${hhmm(next.at)}\n${next.title}` : `${r.done} étapes sur ${r.total}`;
  const toggle = (id: string) => {
    tap();
    patchDay((d) => ({ done: d.done?.includes(id) ? d.done.filter((x) => x !== id) : [...(d.done ?? []), id] }));
  };
  return (
    <>
      <Dial s={s} steps={list} done={done} now={isToday ? minute : null} pct={r.pct} caption={caption} />
      <View style={{ marginTop: 14 }}>
        {list.map((x) => {
          const on = done.includes(x.id);
          const c = domainColor(x.domain);
          return (
            <Pressable
              key={x.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${hhmm(x.at)}, ${x.title}`}
              onPress={() => toggle(x.id)}
              style={({ pressed }) => ({ flexDirection: 'row', gap: 14, paddingVertical: 13, opacity: pressed ? 0.6 : 1 })}
            >
              <Num style={{ width: 50, fontSize: 16, lineHeight: 24, color: x.id === next?.id ? c : on ? C.dim : C.text }}>{hhmm(x.at)}</Num>
              <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: c, backgroundColor: on ? c : 'transparent', alignItems: 'center', justifyContent: 'center', boxShadow: on || x.id === next?.id ? `0 0 14px ${c}88` : undefined }}>
                {on && (
                  <Svg width={14} height={14} viewBox="0 0 14 14">
                    <Path d="M2.5 7.5l3 3 6-7" stroke={C.bg} strokeWidth={2.4} fill="none" />
                  </Svg>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[st.label, { fontFamily: F.b, color: on ? C.dim : C.text }]}>{x.title}</Text>
                {!on && <P style={{ fontSize: 14, lineHeight: 20 }}>{x.detail}</P>}
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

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
        <Num style={{ fontSize: 58, lineHeight: 68, color: cur ? C.text : C.dim, textShadowColor: C.sleep, textShadowRadius: 20 }}>{hm(duration(v.bed, v.wake))}</Num>
        <P>{cur ? 'Nuit enregistrée' : 'Nuit prévue, à confirmer'}</P>
      </View>
      <TimeStepper label="Endormissement" value={v.bed} color={C.sleep} onChange={(bed) => set({ bed })} />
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
                <View style={{ width: '70%', maxWidth: 26, height: m ? Math.max(6, (Math.min(m, MAX) / MAX) * 100) : 3, borderRadius: 6, backgroundColor: m ? C.sleep : C.line, boxShadow: m ? `0 0 14px ${C.sleep}77` : undefined }} />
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
        <P>le protocole se couche vers 20 h 30 et se réveille vers 4 h 30 ou 5 h. Son pouls au coucher descend à environ 39 s’il finit de manger à midi, mais il reste à 56 s’il mange une heure avant.</P>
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
  const k = toNum(kcal);
  const p = protein.trim() ? toNum(protein) : 0;
  const eatEnd = steps(s).find((x) => x.id === 'lastmeal')!.at;
  return (
    <>
      <View style={{ gap: 20 }}>
        <Bar label="Énergie" value={sum('kcal')} goal={s.kcalGoal} unit="kcal" color={C.food} />
        <Bar label="Protéines" value={sum('protein')} goal={s.proteinGoal} unit="g" color={C.food} />
        <P>{`Votre fenêtre de repas va de ${hhmm(s.wake + 35)} à ${hhmm(eatEnd)}.`}</P>
      </View>
      {meals.length > 0 && (
        <View style={{ marginTop: 12 }}>
          {meals.map((m) => (
            <Entry key={m.id} title={m.name} value={`${Math.round(m.kcal)} kcal, ${Math.round(m.protein)} g`} onRemove={() => patchDay((d) => ({ meals: d.meals?.filter((x) => x.id !== m.id) }))} />
          ))}
        </View>
      )}
      <Section title="Recettes du protocole">
        {RECIPES.map((r) => (
          <View key={r.name} style={{ backgroundColor: C.panel, borderRadius: 18, padding: 16, gap: 10 }}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === r.name }} onPress={() => setOpen(open === r.name ? null : r.name)} style={{ minHeight: 48, justifyContent: 'center' }}>
              <Text style={[st.label, { fontFamily: F.b }]}>{r.name}</Text>
              <P style={{ fontSize: 14 }}>{`${r.kcal} kcal, ${r.protein} g de protéines. ${r.note}.`}</P>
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
          <Input label="Nom" value={name} onChange={setName} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Énergie (kcal)" value={kcal} onChange={setKcal} numeric />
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
              style={{ minHeight: 48, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 24, borderWidth: 1.5, borderColor: k === kind ? C.move : C.line, backgroundColor: k === kind ? `${C.move}22` : 'transparent' }}
            >
              <Text style={{ color: k === kind ? C.text : C.dim, fontSize: 16 }}>{KINDS[k].label}</Text>
            </Pressable>
          ))}
        </View>
        <Stepper label="Durée (min)" text={`${min}`} color={C.move} onStep={(d) => setMin((m) => Math.max(5, Math.min(300, m + d * 5)))} />
        <Button
          label="Enregistrer la séance"
          color={C.move}
          onPress={() => patchDay((d) => ({ workouts: [...(d.workouts ?? []), { id: newId(), kind, min }], done: [...new Set([...(d.done ?? []), 'workout'])] }))}
        />
        {list.map((x) => (
          <Entry key={x.id} title={KINDS[x.kind]?.label ?? x.kind} value={`${x.min} min`} onRemove={() => patchDay((d) => ({ workouts: d.workouts?.filter((y) => y.id !== x.id) }))} />
        ))}
      </Section>
    </>
  );
}

export function MeScreen() {
  const { data, date, patchDay, patchSettings, replace } = useStore();
  const s = data.settings;
  const [weight, setWeight] = useState('');
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState('');
  const [denied, setDenied] = useState(false);
  const w = toNum(weight);
  const history = Object.entries(data.days)
    .flatMap(([k, d]) => (d.weight ? [{ k, w: d.weight }] : []))
    .sort((a, b) => b.k.localeCompare(a.k))
    .slice(0, 5);
  const strict = s.bed === 1230 && s.wake === 300 && s.strictFasting;
  return (
    <>
      <H1>Réglages</H1>
      <Section title="Mon rythme">
        <TimeStepper label="Coucher" value={s.bed} step={15} onChange={(bed) => patchSettings({ bed })} />
        <TimeStepper label="Réveil" value={s.wake} step={15} onChange={(wake) => patchSettings({ wake })} />
        <P>{`Vous prévoyez ${hm(duration(s.bed, s.wake))} au lit. Toutes les étapes suivent ces deux heures.`}</P>
        <Toggle label="Jeûne strict" detail="Dernier repas 7 h après le réveil, comme le protocole. Sinon, 4 h avant le coucher." value={s.strictFasting} color={C.food} onChange={(strictFasting) => patchSettings({ strictFasting })} />
        <Button label={strict ? 'Horaires de le protocole appliqués' : 'Prendre les horaires de le protocole'} disabled={strict} onPress={() => patchSettings({ bed: 1230, wake: 300, strictFasting: true })} />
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
        {denied && <P style={{ color: C.care }}>Android bloque les notifications. Autorisez-les dans les réglages du téléphone, puis réessayez.</P>}
      </Section>
      <Section title="Étapes payantes">
        <P>Le protocole de base est gratuit, donc ces étapes restent facultatives.</P>
        {STEP_DEFS.filter((d) => d.extra).map((d) => (
          <Toggle key={d.id} label={d.title} detail={d.detail} value={s.extras.includes(d.id)} color={domainColor(d.domain)} onChange={(on) => patchSettings({ extras: on ? [...s.extras, d.id] : s.extras.filter((x) => x !== d.id) })} />
        ))}
      </Section>
      <Section title="Objectifs quotidiens">
        <Stepper label="Énergie (kcal)" text={`${s.kcalGoal}`} color={C.food} onStep={(d) => patchSettings({ kcalGoal: Math.max(1200, Math.min(5000, s.kcalGoal + d * 50)) })} />
        <Stepper label="Protéines (g)" text={`${s.proteinGoal}`} color={C.food} onStep={(d) => patchSettings({ proteinGoal: Math.max(30, Math.min(300, s.proteinGoal + d * 5)) })} />
        <P>2 250 kcal et 130 g sont les valeurs de le protocole. Adaptez-les à votre corps et à votre activité.</P>
      </Section>
      <Section title="Poids">
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
          <Input label="Poids (kg)" value={weight} onChange={setWeight} numeric />
          <Button
            label="Enregistrer"
            disabled={!w}
            onPress={() => {
              patchDay(() => ({ weight: w! }));
              setWeight('');
            }}
          />
        </View>
        {history.map((h) => (
          <P key={h.k}>{`${parseKey(h.k).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}${h.k === date ? ' (jour affiché)' : ''} : ${String(h.w).replace('.', ',')} kg`}</P>
        ))}
      </Section>
      <Section title="Sauvegarde">
        <P>Vos données restent sur ce téléphone. Exportez-les avant d’en changer.</P>
        <Button quiet label="Exporter mes données" onPress={() => void Share.share({ message: JSON.stringify(data) }).catch(() => setMsg('Le partage a échoué. Réessayez.'))} />
        <View style={{ flexDirection: 'row' }}>
          <Input label="Coller une sauvegarde" value={paste} onChange={setPaste} />
        </View>
        <Button
          quiet
          label="Remplacer mes données"
          disabled={!paste.trim()}
          onPress={() => {
            try {
              replace(parseData(paste));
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
        <P>Cette application est indépendante de un protocole public et de du protocole. Elle n’est pas un avis médical. Les médicaments sur ordonnance de le protocole en sont exclus volontairement. Consultez un médecin avant un jeûne, un sauna ou un entraînement intense, surtout en cas de grossesse, de diabète, de trouble alimentaire ou de maladie cardiaque.</P>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('https://example.com/').catch(() => {})} style={{ minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ color: C.light, fontSize: 16 }}>Lire le protocole d’origine</Text>
        </Pressable>
      </Section>
    </>
  );
}
