import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { C, F } from './ui';

export const INTRO_BG = '#FFF1E3';
const W = 160; // même taille que l’écran de démarrage natif (app.json), pour un passage sans saut
const H = (W * 28) / 84.5;
const native = Platform.OS !== 'web';

const SUNS = [
  <Circle key="matin" cx={21} cy={50} r={14} fill="#EE7A35" />,
  <Path key="midi" d="M36 64A14 14 0 0 1 64 64Z" fill="#C74A67" />,
  <Path key="soir" d="M66.5 64A14 14 0 0 1 91.5 64Z" fill="#4A4692" />,
];

/** Ouverture : les trois soleils se lèvent l’un après l’autre, puis le nom apparaît. Un appui la passe. */
export function Intro({ onDone }: { onDone: () => void }) {
  const [suns] = useState(() => SUNS.map(() => new Animated.Value(0)));
  const [name] = useState(() => new Animated.Value(0));
  const [out] = useState(() => new Animated.Value(1));
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let run: Animated.CompositeAnimation | undefined;
    let alive = true;
    const to = (v: Animated.Value, toValue: number, duration: number, easing = Easing.out(Easing.cubic)) =>
      Animated.timing(v, { toValue, duration, easing, useNativeDriver: native });
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((still) => {
        if (!alive) return;
        run = Animated.sequence([
          Animated.delay(still ? 0 : 200),
          Animated.parallel([
            ...(still ? [] : [Animated.stagger(130, suns.map((v) => Animated.sequence([to(v, 1, 260), to(v, 0, 420, Easing.bounce)])))]),
            Animated.sequence([Animated.delay(still ? 0 : 560), to(name, 1, still ? 1 : 420)]),
          ]),
          Animated.delay(800),
          to(out, 0, 280),
        ]);
        run.start(({ finished }) => finished && done.current());
      });
    return () => {
      alive = false;
      run?.stop();
    };
  }, [suns, name, out]);

  return (
    <Animated.View testID="intro" style={[StyleSheet.absoluteFill, { opacity: out, backgroundColor: INTRO_BG }]} onLayout={() => SplashScreen.hide()}>
      <Pressable accessibilityLabel="Sanitory" onPress={onDone} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: W, height: H }}>
          {SUNS.map((sun, i) => (
            <Animated.View key={sun.key} style={[StyleSheet.absoluteFill, { transform: [{ translateY: suns[i].interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) }] }]}>
              <Svg width={W} height={H} viewBox="7 36 84.5 28">
                {sun}
              </Svg>
            </Animated.View>
          ))}
          {/* Hors du flux, pour que le logo reste exactement au centre. */}
          <Animated.Text
            allowFontScaling={false}
            style={{ position: 'absolute', top: H + 18, left: -60, right: -60, textAlign: 'center', fontFamily: F.b, fontSize: 36, lineHeight: 46, color: C.text, opacity: name, transform: [{ translateY: name.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}
          >
            Sanitory
          </Animated.Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
