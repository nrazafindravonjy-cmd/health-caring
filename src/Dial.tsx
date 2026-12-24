import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { DAY, lastMeal, mod, type Settings, type Step } from './logic';
import { C, F, Num, P, domainColor } from './ui';

const R = 132;
const O = 170;
// Midi en haut, minuit en bas : le cadran suit la course du soleil.
const pt = (min: number, r: number) => {
  const a = (mod(min + DAY / 2) / DAY) * 2 * Math.PI - Math.PI / 2;
  return [O + r * Math.cos(a), O + r * Math.sin(a)] as const;
};
const arc = (from: number, to: number, r: number) => {
  const [x, y] = pt(from, r);
  const [u, v] = pt(to, r);
  return `M${x} ${y}A${r} ${r} 0 ${mod(to - from) > DAY / 2 ? 1 : 0} 1 ${u} ${v}`;
};
const Tube = ({ from, to, color, r = R }: { from: number; to: number; color: string; r?: number }) => (
  <G fill="none" stroke={color} strokeLinecap="round">
    <Path d={arc(from, to, r)} strokeWidth={26} strokeOpacity={0.09} />
    <Path d={arc(from, to, r)} strokeWidth={17} strokeOpacity={0.18} />
    <Path d={arc(from, to, r)} strokeWidth={8} />
    <Path d={arc(from, to, r)} strokeWidth={2} stroke="#fff" strokeOpacity={0.75} />
  </G>
);

export function Dial({ s, steps, done, now, pct, caption }: { s: Settings; steps: Step[]; done: string[]; now: number | null; pct: number; caption: string }) {
  const hand = now === null ? null : [pt(now, R - 46), pt(now, R + 16)];
  return (
    <View style={{ width: '100%', maxWidth: 380, aspectRatio: 1, alignSelf: 'center', justifyContent: 'center' }} accessible accessibilityLabel={`${pct} % du protocole accompli. ${caption}`}>
      <Svg viewBox="0 0 340 340" style={{ position: 'absolute', width: '100%', height: '100%' }}>
        <Circle cx={O} cy={O} r={R} stroke={C.line} strokeWidth={8} fill="none" />
        <Tube from={s.bed} to={s.wake} color={C.sleep} />
        <Tube from={mod(s.wake + 35)} to={lastMeal(s)} color={C.food} />
        <Tube from={mod(s.wake + 60)} to={mod(s.wake + 120)} color={C.move} r={R - 22} />
        {[0, 6, 12, 18].map((h) => {
          const [x, y] = pt(h * 60, R + 27);
          return (
            <SvgText key={h} x={x} y={y + 4.5} fill={C.dim} fontSize={13} fontFamily={F.m} textAnchor="middle">
              {h}
            </SvgText>
          );
        })}
        {steps.map((x) => {
          const [cx, cy] = pt(x.at, R - 38);
          const on = done.includes(x.id);
          const c = domainColor(x.domain);
          return (
            <G key={x.id}>
              {on && <Circle cx={cx} cy={cy} r={7} fill={c} fillOpacity={0.25} />}
              <Circle cx={cx} cy={cy} r={3.2} fill={on ? c : C.bg} stroke={c} strokeWidth={1.3} />
            </G>
          );
        })}
        {hand && (
          <G stroke="#fff" strokeLinecap="round">
            <Line x1={hand[0][0]} y1={hand[0][1]} x2={hand[1][0]} y2={hand[1][1]} strokeWidth={9} strokeOpacity={0.18} />
            <Line x1={hand[0][0]} y1={hand[0][1]} x2={hand[1][0]} y2={hand[1][1]} strokeWidth={2.5} />
          </G>
        )}
      </Svg>
      <View style={{ alignItems: 'center' }}>
        <Num style={{ fontSize: 54, lineHeight: 62, textShadowColor: C.light, textShadowRadius: 18 }}>
          {pct}
          <Num style={{ fontSize: 24 }}> %</Num>
        </Num>
        <P style={{ fontSize: 14, textAlign: 'center', width: 130 }}>{caption}</P>
      </View>
    </View>
  );
}
