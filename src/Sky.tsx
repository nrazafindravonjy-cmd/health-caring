import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { Moment } from './logic';
import { C } from './ui';

export const THEMES: Record<Moment, { sky: [string, string]; hills: [string, string]; orb: string; orbY: number; accent: string; soft: string; ink: string; kicker: string }> = {
  matin: { sky: ['#FFD9B8', '#FFEEDD'], hills: ['#F5B48C', '#E9966F'], orb: '#FFF6E6', orbY: 88, accent: '#B9502A', soft: '#F5DCCD', ink: C.text, kicker: '#6B4330' },
  midi: { sky: ['#BFE3F2', '#E6F5F7'], hills: ['#A3D3B4', '#74B48D'], orb: '#FFFBE4', orbY: 58, accent: '#2C7449', soft: '#D8EADF', ink: C.text, kicker: '#275468' },
  soir: { sky: ['#2C3566', '#5A5598'], hills: ['#4A4A8C', '#383A72'], orb: '#FBF3D6', orbY: 66, accent: '#4A4692', soft: '#DEDCF2', ink: '#FFFFFF', kicker: '#DCDCFF' },
};

/** Paysage qui suit la journée. La hauteur dépend du texte, donc un titre long ou une grande police ne débordent pas. */
export function Sky({ moment, top, children }: { moment: Moment; top: number; children: ReactNode }) {
  const t = THEMES[moment];
  return (
    <View style={{ paddingTop: top, paddingBottom: 118, minHeight: 284 + top, backgroundColor: t.sky[1] }}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 1 1">
        <Defs>
          <LinearGradient id={`sky-${moment}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t.sky[0]} />
            <Stop offset="1" stopColor={t.sky[1]} />
          </LinearGradient>
        </Defs>
        <Rect width={1} height={1} fill={`url(#sky-${moment})`} />
      </Svg>
      <Svg width={84} height={84} style={{ position: 'absolute', right: 34, top: top + t.orbY }}>
        <Circle cx={42} cy={42} r={42} fill={t.orb} />
      </Svg>
      <Svg style={{ position: 'absolute', left: 0, right: 0, bottom: -1 }} width="100%" height={122} preserveAspectRatio="none" viewBox="0 0 390 150">
        <Path d="M0 60C80 10 150 40 220 60S340 40 390 20V150H0z" fill={t.hills[0]} />
        <Path d="M0 95C70 60 140 100 230 90S350 70 390 85V150H0z" fill={t.hills[1]} />
        <Path d="M0 130C90 105 190 130 270 122S360 118 390 125V151H0z" fill={C.bg} />
      </Svg>
      {children}
    </View>
  );
}
