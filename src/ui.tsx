import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { hhmm, mod, parseKey, shiftKey, type Domain } from './logic';
import { useStore } from './store';

export const C = {
  bg: '#FFFFFF',
  panel: '#F3F6F9',
  line: '#DFE6ED',
  text: '#23344A',
  dim: '#4D5E73',
  sleep: '#4A4692',
  food: '#2C7449',
  move: '#B9502A',
  light: '#8A6200',
  care: '#1F6E8C',
} as const;
export const domainColor = (d: Domain) => C[d];
export const F = { r: 'Nunito_600SemiBold', m: 'Nunito_700Bold', b: 'Nunito_800ExtraBold' };

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

export const H1 = (p: TextProps) => <Text accessibilityRole="header" {...p} style={[st.h1, p.style]} />;
export const H2 = (p: TextProps) => <Text accessibilityRole="header" {...p} style={[st.h2, p.style]} />;
export const P = (p: TextProps) => <Text {...p} style={[st.p, p.style]} />;
export const Num = (p: TextProps) => <Text {...p} style={[st.num, p.style]} />;

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ marginTop: 30, gap: 12 }}>
    <H2>{title}</H2>
    {children}
  </View>
);

export function Button({ label, onPress, color = C.text, quiet, disabled }: { label: string; onPress: () => void; color?: string; quiet?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        st.btn,
        { backgroundColor: quiet ? C.panel : color, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={[st.btnText, { color: quiet ? C.text : '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Toggle({ label, detail, value, onChange, color = C.text }: { label: string; detail?: string; value: boolean; onChange: (v: boolean) => void; color?: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        tap();
        onChange(!value);
      }}
      style={st.row}
    >
      <View style={{ flex: 1 }}>
        <Text style={st.label}>{label}</Text>
        {detail ? <P style={{ fontSize: 13, lineHeight: 18 }}>{detail}</P> : null}
      </View>
      <View style={[st.track, { backgroundColor: value ? color : '#8593A5' }]}>
        <View style={[st.knob, { alignSelf: value ? 'flex-end' : 'flex-start' }]} />
      </View>
    </Pressable>
  );
}

/** Boutons − / + avec répétition lors d’un appui long. */
export function Stepper({ label, text, onStep, color = C.text }: { label: string; text: string; onStep: (dir: 1 | -1) => void; color?: string }) {
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const latest = useRef(onStep);
  latest.current = onStep;
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []); // changer d’écran pendant l’appui arrête la répétition
  const btn = (dir: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dir > 0 ? 'Augmenter' : 'Diminuer'} ${label}`}
      onPress={() => {
        tap();
        latest.current(dir);
      }}
      onLongPress={() => {
        stop();
        timer.current = setInterval(() => latest.current(dir), 90);
      }}
      onPressOut={stop}
      style={({ pressed }) => [st.step, { opacity: pressed ? 0.5 : 1 }]}
    >
      <Text style={{ color, fontSize: 24, lineHeight: 28 }}>{dir > 0 ? '+' : '−'}</Text>
    </Pressable>
  );
  return (
    <View style={st.row}>
      <Text style={[st.label, { flex: 1 }]}>{label}</Text>
      {btn(-1)}
      <Num style={{ minWidth: 74, textAlign: 'center', fontSize: 22 }}>{text}</Num>
      {btn(1)}
    </View>
  );
}

export const TimeStepper = ({ label, value, onChange, color, step = 5 }: { label: string; value: number; onChange: (v: number) => void; color?: string; step?: number }) => (
  <Stepper label={label} text={hhmm(value)} color={color} onStep={(d) => onChange(mod(value + d * step))} />
);

export function Bar({ label, value, goal, unit, color }: { label: string; value: number; goal: number; unit: string; color: string }) {
  const pct = goal > 0 ? Math.min(1, value / goal) : 0;
  return (
    <View style={{ gap: 7 }} accessible accessibilityLabel={`${label} : ${value} sur ${goal} ${unit}`}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text style={[st.label, { flex: 1 }]}>{label}</Text>
        <Num style={{ fontSize: 20 }}>{value}</Num>
        <P style={{ fontSize: 14 }}>{` / ${goal} ${unit}`}</P>
      </View>
      <View style={st.bar}>
        {pct > 0 && <View style={{ width: `${pct * 100}%`, height: 10, borderRadius: 5, backgroundColor: color }} />}
      </View>
    </View>
  );
}

export function Input({ label, value, onChange, numeric, max = numeric ? 6 : undefined, flex = 1 }: { label: string; value: string; onChange: (v: string) => void; numeric?: boolean; max?: number; flex?: number }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ flex, gap: 5 }}>
      <P style={{ fontSize: 13 }}>{label}</P>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        maxLength={max}
        style={[st.input, { borderColor: focus ? C.text : '#8593A5' }]}
      />
    </View>
  );
}
/** Accepte la virgule française. Renvoie null si la saisie n’est pas un nombre positif. */
export const toNum = (s: string) => {
  const t = s.trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
};

export const Entry = ({ title, value, onRemove }: { title: string; value: string; onRemove: () => void }) => (
  <View style={[st.row, { borderBottomWidth: 1, borderColor: C.line }]}>
    <Text style={[st.label, { flex: 1 }]}>{title}</Text>
    <P>{value}</P>
    <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer ${title}`} onPress={onRemove} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: C.dim, fontSize: 22 }}>×</Text>
    </Pressable>
  </View>
);

export const Tick = ({ on, color }: { on: boolean; color: string }) => (
  <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: on ? color : '#8593A5', backgroundColor: on ? color : '#fff', alignItems: 'center', justifyContent: 'center' }}>
    {on && (
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    )}
  </View>
);

export const dayLabel = (date: string, today: string) => {
  if (date === today) return 'Aujourd’hui';
  if (date === shiftKey(today, -1)) return 'Hier';
  const l = parseKey(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return l[0].toUpperCase() + l.slice(1);
};

export function DayNav({ color = C.text }: { color?: string }) {
  const { date, today, setDate } = useStore();
  return (
    <View style={{ flexDirection: 'row', marginRight: -12 }}>
      {([-1, 1] as const).map((dir) => {
        const off = dir > 0 && date === today;
        return (
          <Pressable
            key={dir}
            accessibilityRole="button"
            accessibilityLabel={dir < 0 ? 'Jour précédent' : 'Jour suivant'}
            accessibilityState={{ disabled: off }}
            disabled={off}
            onPress={() => {
              tap();
              setDate(shiftKey(date, dir));
            }}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.3 : 1 }}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Path d={dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} stroke={color} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
        );
      })}
    </View>
  );
}

export const st = StyleSheet.create({
  h1: { fontFamily: F.b, fontSize: 30, lineHeight: 37, color: C.text },
  h2: { fontFamily: F.b, fontSize: 20, lineHeight: 26, color: C.text },
  p: { fontFamily: F.r, fontSize: 16, lineHeight: 23, color: C.dim },
  num: { fontFamily: F.b, color: C.text, fontVariant: ['tabular-nums'] },
  label: { fontFamily: F.m, fontSize: 17, lineHeight: 23, color: C.text },
  btn: { minHeight: 54, borderRadius: 27, paddingHorizontal: 22, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: F.b, fontSize: 17, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 },
  track: { width: 54, height: 32, borderRadius: 16, padding: 4, justifyContent: 'center' },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' },
  step: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  bar: { height: 10, borderRadius: 5, backgroundColor: C.line },
  input: { minHeight: 52, borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 16, color: C.text, fontFamily: F.r, fontSize: 17, backgroundColor: '#fff' },
});
