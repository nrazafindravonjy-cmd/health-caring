import * as Haptics from 'expo-haptics';
import { useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextProps } from 'react-native';
import { hhmm, mod, type Domain } from './logic';

export const C = {
  bg: '#07060F',
  panel: '#110F1E',
  line: '#2A2640',
  text: '#F1EFFF',
  dim: '#A39EC4',
  sleep: '#9D7BFF',
  food: '#B6FF3C',
  move: '#FF4D8D',
  light: '#2DE2E6',
  care: '#FFB13D',
} as const;
export const domainColor = (d: Domain) => C[d];
export const F = { m: 'ChakraPetch_500Medium', b: 'ChakraPetch_700Bold' };

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};
const glow = (c: string, r = 14) => ({ boxShadow: `0 0 ${r}px ${c}66, inset 0 0 ${r / 2}px ${c}33` });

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

export function Button({ label, onPress, color = C.light, quiet, disabled }: { label: string; onPress: () => void; color?: string; quiet?: boolean; disabled?: boolean }) {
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
        { borderColor: quiet ? C.line : color, opacity: disabled ? 0.4 : pressed ? 0.6 : 1 },
        !quiet && !disabled && glow(color),
      ]}
    >
      <Text style={[st.btnText, { color: quiet ? C.text : color }]}>{label}</Text>
    </Pressable>
  );
}

export function Toggle({ label, detail, value, onChange, color = C.light }: { label: string; detail?: string; value: boolean; onChange: (v: boolean) => void; color?: string }) {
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
      <View style={[st.track, { borderColor: value ? color : C.dim }, value && glow(color, 10)]}>
        <View style={[st.knob, { backgroundColor: value ? color : C.dim, alignSelf: value ? 'flex-end' : 'flex-start' }]} />
      </View>
    </Pressable>
  );
}

/** Boutons − / + avec répétition lors d’un appui long. */
export function Stepper({ label, text, onStep, color = C.light }: { label: string; text: string; onStep: (dir: 1 | -1) => void; color?: string }) {
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const latest = useRef(onStep);
  latest.current = onStep;
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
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
      style={({ pressed }) => [st.step, { borderColor: color, opacity: pressed ? 0.5 : 1 }]}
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
        {pct > 0 && <View style={[{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: color }, glow(color, 12)]} />}
      </View>
    </View>
  );
}

export function Input({ label, value, onChange, numeric, flex = 1 }: { label: string; value: string; onChange: (v: string) => void; numeric?: boolean; flex?: number }) {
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
        maxLength={numeric ? 6 : undefined}
        style={[st.input, { borderColor: focus ? C.light : C.line }]}
      />
    </View>
  );
}
/** Accepte la virgule française. Renvoie null si la saisie n’est pas un nombre positif. */
export const toNum = (s: string) => {
  const n = Number(s.trim().replace(',', '.'));
  return s.trim() && Number.isFinite(n) && n >= 0 ? n : null;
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

export const st = StyleSheet.create({
  h1: { fontFamily: F.b, fontSize: 30, color: C.text },
  h2: { fontFamily: F.b, fontSize: 20, color: C.text },
  p: { fontSize: 15, lineHeight: 22, color: C.dim },
  num: { fontFamily: F.b, color: C.text, fontVariant: ['tabular-nums'] },
  label: { fontSize: 16, lineHeight: 22, color: C.text },
  btn: { minHeight: 48, borderWidth: 1.5, borderRadius: 24, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: F.b, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 },
  track: { width: 52, height: 30, borderRadius: 15, borderWidth: 1.5, padding: 4, justifyContent: 'center' },
  knob: { width: 19, height: 19, borderRadius: 10 },
  step: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  bar: { height: 6, borderRadius: 3, backgroundColor: C.line },
  input: { minHeight: 48, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, color: C.text, fontSize: 16, backgroundColor: C.panel },
});
