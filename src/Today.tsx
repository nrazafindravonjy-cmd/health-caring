import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { MOMENTS, agenda, duration, hhmm, hm, momentOf, score, steps, type Day, type Moment } from './logic';
import { Sky, THEMES } from './Sky';
import { useStore } from './store';
import { Button, C, DayNav, F, H1, P, Tick, dayLabel, st, tap } from './ui';
import type { SectionId } from './screens';

const NAMES: Record<Moment, string> = { matin: 'Matin', midi: 'Midi', soir: 'Soir' };
const LOG: Record<string, [SectionId, string]> = {
  breakfast: ['food', 'Noter ce repas'],
  greens: ['food', 'Noter ce repas'],
  lastmeal: ['food', 'Noter ce repas'],
  workout: ['move', 'Noter la séance'],
};
const without = (list: string[] | undefined, id: string) => (list ?? []).filter((x) => x !== id);

function Quiet({ label, onPress, color = C.dim }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 14, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Text style={{ fontFamily: F.b, fontSize: 16, color }}>{label}</Text>
    </Pressable>
  );
}

export function Today({ top, moment, openSection, onSky }: { onSky: (height: number) => void; top: number; moment: Moment; openSection: (s: SectionId) => void }) {
  const { data, now, today, date, setDate, patchDay, naps, snoozed, snooze, notice } = useStore();
  const [open, setOpen] = useState<Moment | null>(null);
  const s = data.settings;
  const day: Day | undefined = data.days[date];
  const isToday = date === today;
  const list = steps(s);
  const r = score(day, s);
  const { focus, next, missed, waiting } = agenda(now.getHours() * 60 + now.getMinutes(), day, snoozed, s);
  const cur = isToday ? focus : undefined;
  const t = THEMES[moment];

  const group = cur ? list.filter((x) => momentOf(x.at, s) === momentOf(cur.at, s)) : list;
  const complete = r.done === r.total;
  let kicker = dayLabel(date, today);
  let title = `${r.done} sur ${r.total} étapes`;
  let body = 'Cochez ci-dessous les étapes que vous avez faites ce jour-là.';
  if (cur) {
    kicker = `${NAMES[momentOf(cur.at, s)]}, étape ${group.findIndex((x) => x.id === cur.id) + 1} sur ${group.length}`;
    title = cur.title;
    body = cur.detail;
  } else if (isToday) {
    const over = !next && !waiting.length;
    const late = over && moment === 'soir';
    kicker = complete || !late ? 'Aujourd’hui' : 'Fin de journée';
    title = complete ? 'Journée complète' : waiting.length ? 'Petite pause' : over ? (late ? 'Bonne nuit' : 'Journée terminée') : missed ? 'Rien à faire pour l’instant' : 'Vous êtes à jour';
    body = [
      ...waiting.map((x) => {
        const at = new Date(naps[x.id]);
        return `« ${x.title} » revient à ${hhmm(at.getHours() * 60 + at.getMinutes())}.`;
      }),
      next && `Prochaine étape à ${hhmm(next.at)} : ${next.title.toLowerCase()}.`,
      missed > 0 && (missed === 1 ? 'Une étape reste à cocher si vous l’avez faite.' : `${missed} étapes restent à cocher si vous les avez faites.`),
      complete && 'Vous avez suivi toutes les étapes du jour.',
    ].filter(Boolean).join(' ') || (late ? 'Dormez bien, à demain.' : 'Il n’y a plus d’étape prévue aujourd’hui.');
  }

  const mark = (id: string) => patchDay((d) => ({ done: [...without(d.done, id), id], skipped: without(d.skipped, id) }));
  const toggle = (id: string) => (day?.done?.includes(id) ? patchDay((d) => ({ done: without(d.done, id) })) : mark(id));
  const askNight = isToday && moment !== 'soir' && !day?.sleep;

  return (
    <>
      <View onLayout={(e) => onSky(e.nativeEvent.layout.height)}>
        <Sky moment={moment} top={top}>
        <View style={{ paddingHorizontal: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
            <Text style={{ flex: 1, fontFamily: F.m, fontSize: 16, color: t.kicker }}>{kicker}</Text>
            <DayNav color={t.ink} />
          </View>
          <H1 style={{ color: t.ink, maxWidth: '64%' }}>{title}</H1>
        </View>
        </Sky>
      </View>
      <View style={{ paddingHorizontal: 24, paddingTop: 6, paddingBottom: 28 }}>
        {notice ? <P style={{ color: C.move, marginBottom: 10 }}>{notice}</P> : null}
        <P>{body}</P>
        <View style={{ flexDirection: 'row', gap: 5, marginTop: 14, marginBottom: 18 }} accessible accessibilityLabel={`Étapes faites : ${group.filter((x) => day?.done?.includes(x.id)).length} sur ${group.length}`}>
          {group.map((x) => (
            <View key={x.id} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: day?.done?.includes(x.id) ? t.accent : t.soft }} />
          ))}
        </View>
        {cur && (
          <>
            <Button label={cur.cta ?? 'C’est fait'} color={t.accent} onPress={() => mark(cur.id)} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginVertical: 8 }}>
              <Quiet label="Plus tard" onPress={() => snooze(cur.id)} />
              <Quiet label="Passer" onPress={() => patchDay((d) => ({ skipped: [...without(d.skipped, cur.id), cur.id] }))} />
              {LOG[cur.id] && <Quiet label={LOG[cur.id][1]} color={t.accent} onPress={() => openSection(LOG[cur.id][0])} />}
            </View>
            {next && (
              <View style={[st.row, { borderTopWidth: 1, borderColor: C.line }]}>
                <P>Ensuite</P>
                <Text style={[st.label, { flex: 1 }]}>{next.title}</Text>
                <P>{hhmm(next.at)}</P>
              </View>
            )}
          </>
        )}
        {!isToday && (
          <View style={{ marginBottom: 14 }}>
            <Button quiet label="Revenir à aujourd’hui" onPress={() => setDate(today)} />
          </View>
        )}
        {askNight && (
          <View style={{ backgroundColor: '#EFEEFA', borderRadius: 24, padding: 18, gap: 12, marginTop: 6, marginBottom: 16 }}>
            <Text style={st.label}>{`Avez-vous dormi de ${hhmm(s.bed)} à ${hhmm(s.wake)} ?`}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Button label="Oui" color={C.sleep} onPress={() => patchDay(() => ({ sleep: { bed: s.bed, wake: s.wake } }))} />
              <Quiet label="Corriger les heures" color={C.sleep} onPress={() => openSection('sleep')} />
            </View>
          </View>
        )}
        {isToday && moment === 'soir' && (
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 6, marginBottom: 16 }}>
            {[['Nuit dernière', day?.sleep ? hm(duration(day.sleep.bed, day.sleep.wake)) : 'Non notée'], ['Coucher prévu', hhmm(s.bed)]].map(([a, b]) => (
              <View key={a} style={{ flex: 1, backgroundColor: '#EFEEFA', borderRadius: 20, paddingVertical: 14, paddingHorizontal: 16 }}>
                <P style={{ fontSize: 14, color: '#55517F' }}>{a}</P>
                <Text style={{ fontFamily: F.b, fontSize: 21, lineHeight: 30, color: C.text }}>{b}</Text>
              </View>
            ))}
          </View>
        )}
        {MOMENTS.map((m) => {
          const items = list.filter((x) => momentOf(x.at, s) === m);
          if (!items.length) return null;
          const n = items.filter((x) => day?.done?.includes(x.id)).length;
          const on = open === m;
          return (
            <View key={m} style={{ borderTopWidth: 1, borderColor: C.line }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: on }}
                accessibilityLabel={`${NAMES[m]}, ${n} sur ${items.length}`}
                onPress={() => {
                  tap();
                  setOpen(on ? null : m);
                }}
                style={[st.row, { minHeight: 64, gap: 14 }]}
              >
                <Tick on={n === items.length} color={THEMES[m].accent} />
                <Text style={[st.label, { flex: 1 }]}>{NAMES[m]}</Text>
                <P>{`${n} sur ${items.length}`}</P>
                <Svg width={18} height={18} viewBox="0 0 24 24">
                  <Path d={on ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'} stroke={C.dim} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </Pressable>
              {on &&
                items.map((x) => {
                  const done = !!day?.done?.includes(x.id);
                  return (
                    <Pressable
                      key={x.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: done }}
                      accessibilityLabel={`${x.title}, ${hhmm(x.at)}`}
                      onPress={() => {
                        tap();
                        toggle(x.id);
                      }}
                      style={({ pressed }) => [st.row, { minHeight: 60, paddingLeft: 16, paddingRight: 14, marginBottom: 8, borderRadius: 20, backgroundColor: C.panel, opacity: pressed ? 0.7 : 1 }]}
                    >
                      <View style={{ flex: 1, paddingVertical: 8 }}>
                        <Text style={st.label}>{x.title}</Text>
                        <P style={{ fontSize: 14, lineHeight: 19 }}>{`${hhmm(x.at)}${!done && day?.skipped?.includes(x.id) ? ', passée' : ''}`}</P>
                      </View>
                      <Tick on={done} color={THEMES[m].accent} />
                    </Pressable>
                  );
                })}
            </View>
          );
        })}
      </View>
    </>
  );
}
