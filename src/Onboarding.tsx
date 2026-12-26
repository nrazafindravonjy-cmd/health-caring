import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { advise, duration, hhmm, hm, inRange, needsDoctor, validNight, type Body, type Goal, type HealthFlag, type Profile } from './logic';
import { useStore } from './store';
import { Button, C, H1, Input, P, TimeStepper, st, tap, toNum } from './ui';

export const GOALS: Record<Goal, string> = { sleep: 'Mieux dormir', energy: 'Avoir plus d’énergie', fitness: 'Être en meilleure forme', weight: 'Perdre du poids', longevity: 'Vieillir en bonne santé' };
export const HEALTH: Record<HealthFlag, string> = { pregnant: 'Grossesse ou allaitement', diabetes: 'Diabète', heart: 'Maladie cardiaque ou hypertension', kidney: 'Maladie rénale', eating: 'Trouble alimentaire, passé ou actuel' };
const SEX = { f: 'Femme', m: 'Homme', x: 'Ne pas préciser' } as const;
const QUALITY = ['Mal', 'Moyennement', 'Bien'];
const ACTIVITY = ['Presque jamais', '1 à 2 fois par semaine', '3 à 4 fois par semaine', '5 fois ou plus'];

function Choice({ label, on, multi, onPress }: { label: string; on: boolean; multi?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: on }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={{ minHeight: 56, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 12, justifyContent: 'center', backgroundColor: on ? C.text : C.panel }}
    >
      <Text style={[st.label, { color: on ? '#fff' : C.text }]}>{label}</Text>
    </Pressable>
  );
}

/** Questionnaire de départ. Rien n’est enregistré avant le bilan, donc on peut revenir ou quitter sans effet. */
export function Onboarding() {
  const { data, finishProfile, closeProfile } = useStore();
  const inset = useSafeAreaInsets();
  const old = data.profile || undefined;
  const text = (n?: number) => (n === undefined ? '' : String(n).replace('.', ','));
  const [i, setI] = useState(0);
  const [goal, setGoal] = useState(old?.goal);
  const [sex, setSex] = useState<Body['sex']>(old?.body?.sex ?? 'x');
  const [age, setAge] = useState(text(old?.body?.age));
  const [height, setHeight] = useState(text(old?.body?.height));
  const [weight, setWeight] = useState(text(old?.body?.weight));
  // undefined : pas encore répondu ; null : préfère ne pas répondre
  const [health, setHealth] = useState<HealthFlag[] | null | undefined>(old ? old.health : undefined);
  const [bed, setBed] = useState(data.settings.bed);
  const [wake, setWake] = useState(data.settings.wake);
  const [quality, setQuality] = useState(old?.sleepQuality);
  const [activity, setActivity] = useState(old?.activity);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const nums = { age: toNum(age), height: toNum(height), weight: toNum(weight) };
  const empty = !age.trim() && !height.trim() && !weight.trim();
  const valid = inRange(nums);
  const profile: Profile = {
    goal: goal ?? 'longevity',
    body: valid ? { sex, age: nums.age!, height: nums.height!, weight: nums.weight! } : undefined,
    health: health ?? null,
    sleepQuality: quality ?? 1,
    activity: activity ?? 0,
  };
  const plan = advise(profile);
  const night = (b: number, w: number) => {
    if (!validNight(b, w) && validNight(bed, wake)) return;
    setBed(b);
    setWake(w);
  };
  // Tout décocher revient à ne pas avoir répondu, et non à répondre « Aucune ».
  const toggle = (k: HealthFlag) =>
    setHealth((h) => {
      const next = h?.includes(k) ? h.filter((x) => x !== k) : [...(h ?? []), k];
      return next.length ? next : undefined;
    });

  const pages: { title: string; ok: boolean; next?: string; body: ReactNode }[] = [
    {
      title: 'Faisons connaissance',
      ok: true,
      next: 'Commencer',
      body: (
        <>
          <P>Six questions suffisent pour adapter vos horaires, vos objectifs et vos conseils. Comptez une minute.</P>
          <P>Vos réponses et toutes vos données restent sur ce téléphone. Personne d’autre ne les reçoit.</P>
        </>
      ),
    },
    {
      title: 'Que voulez-vous améliorer en premier ?',
      ok: !!goal,
      body: (Object.keys(GOALS) as Goal[]).map((k) => <Choice key={k} label={GOALS[k]} on={goal === k} onPress={() => setGoal(k)} />),
    },
    {
      title: 'Êtes-vous dans l’une de ces situations ?',
      ok: health !== undefined,
      body: (
        <>
          <P>Plusieurs réponses sont possibles. Elles servent à écarter les conseils risqués pour vous.</P>
          {(Object.keys(HEALTH) as HealthFlag[]).map((k) => (
            <Choice key={k} multi label={HEALTH[k]} on={!!health?.includes(k)} onPress={() => toggle(k)} />
          ))}
          <Choice multi label="Aucune" on={health?.length === 0} onPress={() => setHealth([])} />
          <Choice multi label="Je préfère ne pas répondre" on={health === null} onPress={() => setHealth(null)} />
        </>
      ),
    },
    {
      title: 'Quel est votre profil ?',
      ok: empty || valid,
      next: empty ? 'Passer cette question' : undefined,
      body: (
        <>
          <P>Ces mesures servent à estimer vos besoins.</P>
          <View style={{ gap: 10 }}>{(Object.keys(SEX) as Body['sex'][]).map((k) => <Choice key={k} label={SEX[k]} on={sex === k} onPress={() => setSex(k)} />)}</View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Input label="Âge" value={age} onChange={setAge} numeric />
            <Input label="Taille (cm)" value={height} onChange={setHeight} numeric />
            <Input label="Poids (kg)" value={weight} onChange={setWeight} numeric />
          </View>
          {!empty && !valid && <P style={{ color: C.move }}>Remplissez les trois champs : âge de 13 à 110 ans, taille de 120 à 230 cm, poids de 30 à 300 kg.</P>}
        </>
      ),
    },
    {
      title: 'À quelle heure dormez-vous d’habitude ?',
      ok: validNight(bed, wake),
      body: (
        <View>
          <TimeStepper label="Coucher" value={bed} step={15} onChange={(b) => night(b, wake)} />
          <TimeStepper label="Réveil" value={wake} step={15} onChange={(w) => night(bed, w)} />
          <P>{`Vous passez ${hm(duration(bed, wake))} au lit.`}</P>
        </View>
      ),
    },
    {
      title: 'Comment dormez-vous en ce moment ?',
      ok: quality !== undefined,
      body: QUALITY.map((x, k) => <Choice key={x} label={x} on={quality === k} onPress={() => setQuality(k)} />),
    },
    {
      title: 'À quelle fréquence faites-vous du sport ?',
      ok: activity !== undefined,
      body: ACTIVITY.map((x, k) => <Choice key={x} label={x} on={activity === k} onPress={() => setActivity(k)} />),
    },
    {
      title: 'Votre point de départ',
      ok: true,
      next: 'Voir ma journée',
      body: (
        <>
          <View style={{ backgroundColor: C.panel, borderRadius: 24, padding: 20, gap: 6 }}>
            <Text style={st.label}>Votre priorité</Text>
            <P>{plan.priority}</P>
          </View>
          <P>{`Vos étapes suivront un coucher à ${hhmm(bed)} et un réveil à ${hhmm(wake)}.`}</P>
          {plan.kcal ? (
            <P>{`Objectifs estimés : ${plan.kcal} kcal${plan.deficit ? ', soit 10 % sous vos besoins,' : ''} et ${plan.protein} g de protéines par jour. Vous pourrez les ajuster dans Réglages.`}</P>
          ) : plan.hideCalories ? (
            <P>L’application n’affichera pas d’objectif de calories, car il ne serait pas adapté à votre situation.</P>
          ) : (
            <P>Vos objectifs de repas restent inchangés, faute de mesures pour les estimer.</P>
          )}
          {needsDoctor(profile) && <P style={{ color: C.move }}>Demandez un avis médical avant de suivre ce protocole, surtout pour le jeûne, le sauna et le sport intense. Le jeûne strict est désactivé.</P>}
        </>
      ),
    },
  ];
  const page = pages[i];
  const last = i === pages.length - 1;

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (i === 0) return false;
      setI(i - 1);
      return true;
    });
    return () => sub.remove();
  }, [i]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: inset.top + 12, paddingHorizontal: 24, height: inset.top + 64, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {i > 0 && (
          <>
            <Pressable accessibilityRole="button" accessibilityLabel="Question précédente" onPress={() => setI(i - 1)} style={{ width: 48, height: 48, marginLeft: -14, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 30, lineHeight: 34, color: C.text }}>‹</Text>
            </Pressable>
            <View accessible accessibilityLabel={`Étape ${i} sur ${pages.length - 1}`} style={[st.bar, { flex: 1 }]}>
              <View style={{ width: `${(i / (pages.length - 1)) * 100}%`, height: 10, borderRadius: 5, backgroundColor: C.sleep }} />
            </View>
          </>
        )}
      </View>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 16, paddingBottom: 24, gap: 14 }}>
        <H1>{page.title}</H1>
        {page.body}
      </ScrollView>
      <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 10, paddingBottom: inset.bottom + 14, gap: 8 }}>
        <Button label={page.next ?? 'Continuer'} disabled={!page.ok} onPress={() => (last ? finishProfile(profile, { bed, wake }) : setI(i + 1))} />
        {i === 0 && <Button quiet label={data.profile ? 'Annuler' : 'Plus tard'} onPress={closeProfile} />}
      </View>
    </KeyboardAvoidingView>
  );
}
