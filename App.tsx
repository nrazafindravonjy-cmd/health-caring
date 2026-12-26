import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, useFonts } from '@expo-google-fonts/nunito';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Component, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Intro, INTRO_BG } from './src/Intro';
import { momentOf } from './src/logic';
import { Onboarding } from './src/Onboarding';
import { syncReminders } from './src/reminders';
import { Problem } from './src/Problem';
import { MeScreen, Progress, type SectionId } from './src/screens';
import { THEMES } from './src/Sky';
import { StoreProvider, useStore } from './src/store';
import { Today } from './src/Today';
import { C, F, tap } from './src/ui';

void SplashScreen.preventAutoHideAsync().catch(() => {}); // l’animation prend le relais

const TABS = [
  { id: 'today', label: 'Ma journée', icon: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5' },
  { id: 'progress', label: 'Mes progrès', icon: 'M12 20S4 15 4 9a4.2 4.2 0 0 1 8-2 4.2 4.2 0 0 1 8 2c0 6-8 11-8 11z' },
  { id: 'me', label: 'Réglages', icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5' },
] as const;

function Shell({ intro }: { intro: boolean }) {
  const inset = useSafeAreaInsets();
  const { data, now, date, today, asking } = useStore();
  const s = data.settings;
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('today');
  const [section, setSection] = useState<SectionId>('sleep');
  const [typing, setTyping] = useState(false);
  const [past, setPast] = useState(false); // le ciel est sorti de l’écran
  const sky = useRef(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const moment = date === today ? momentOf(now.getHours() * 60 + now.getMinutes(), s) : 'midi';
  const accent = tab === 'today' ? THEMES[moment].accent : C.text;

  // Pendant la saisie, la barre d’onglets laisse sa place au contenu.
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setTyping(true)), Keyboard.addListener('keyboardDidHide', () => setTyping(false))];
    return () => subs.forEach((x) => x.remove());
  }, []);

  // Le délai évite de reprogrammer les rappels à chaque pas d’un appui long.
  useEffect(() => {
    const t = setTimeout(() => syncReminders(s), 600);
    return () => clearTimeout(t);
  }, [s]);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    setPast(false);
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (asking || tab === 'today') return false;
      setTab('today');
      return true;
    });
    return () => sub.remove();
  }, [tab, asking]);

  if (asking)
    return (
      <>
        <StatusBar style="dark" />
        <Onboarding />
      </>
    );
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style={tab === 'today' && moment === 'soir' && !past && !intro ? 'light' : 'dark'} />
      <ScrollView
        ref={scroll}
        scrollEventThrottle={32}
        onScroll={(e) => setPast(e.nativeEvent.contentOffset.y > sky.current - inset.top - 24)}
        overScrollMode="never" keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        {tab === 'today' ? (
          <Today
            top={inset.top + 8}
            moment={moment}
            onSky={(h) => (sky.current = h)}
            openSection={(x) => {
              setSection(x);
              setTab('progress');
            }}
          />
        ) : (
          <View style={{ paddingTop: inset.top + 18, paddingHorizontal: 24, paddingBottom: 36 }}>{tab === 'me' ? <MeScreen /> : <Progress section={section} setSection={setSection} />}</View>
        )}
      </ScrollView>
      {/* Le contenu défile sous l’horloge du téléphone sans la recouvrir. */}
      {(tab !== 'today' || past) && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: inset.top, backgroundColor: C.bg }} />}
      <View accessibilityRole="tablist" style={{ display: typing ? 'none' : 'flex', flexDirection: 'row', paddingBottom: inset.bottom, borderTopWidth: 1, borderColor: C.line }}>
        {TABS.map((t) => {
          const color = t.id === tab ? accent : C.dim;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: t.id === tab }}
              onPress={() => {
                tap();
                setTab(t.id);
              }}
              style={{ flex: 1, height: 66, alignItems: 'center', justifyContent: 'center', gap: 4 }}
            >
              <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <Path d={t.icon} stroke={color} strokeWidth={t.id === tab ? 2.6 : 2} />
              </Svg>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontSize: 13, fontFamily: t.id === tab ? F.b : F.m, color }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </KeyboardAvoidingView>
  );
}

/** Dernier filet : une erreur d’affichage propose de recharger au lieu de fermer l’application. */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? <Problem text="Cet écran a rencontré une erreur. Vos données sont enregistrées." onRetry={() => this.setState({ failed: false })} /> : this.props.children;
  }
}

const Blank = <View style={{ flex: 1, backgroundColor: INTRO_BG }} />;

export default function App() {
  const [loaded, error] = useFonts({ Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  const [intro, setIntro] = useState(true);
  return (
    <SafeAreaProvider style={{ backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      {loaded || error ? (
        <>
        <Boundary>
          <StoreProvider fallback={Blank}>
            <Shell intro={intro} />
          </StoreProvider>
        </Boundary>
        {intro && <Intro onDone={() => setIntro(false)} />}
        </>
      ) : (
        Blank
      )}
    </SafeAreaProvider>
  );
}
