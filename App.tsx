import { ChakraPetch_500Medium, ChakraPetch_700Bold, useFonts } from '@expo-google-fonts/chakra-petch';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { parseKey, shiftKey } from './src/logic';
import { syncReminders } from './src/reminders';
import { FoodScreen, MeScreen, MoveScreen, SleepScreen, Today } from './src/screens';
import { StoreProvider, useStore } from './src/store';
import { C, F, H1, tap } from './src/ui';

const TABS = [
  { id: 'today', label: 'Jour', color: C.light, Screen: Today, icon: 'M12 3a9 9 0 1 0 9 9M12 7v5l4 2' },
  { id: 'sleep', label: 'Sommeil', color: C.sleep, Screen: SleepScreen, icon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z' },
  { id: 'food', label: 'Repas', color: C.food, Screen: FoodScreen, icon: 'M5 19C4 10 10 4 20 4c0 10-6 16-15 15zM5 19l8-8' },
  { id: 'move', label: 'Sport', color: C.move, Screen: MoveScreen, icon: 'M3 12h4l3-7 4 14 3-7h4' },
  { id: 'me', label: 'Réglages', color: C.care, Screen: MeScreen, icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5' },
] as const;

function DateBar() {
  const { date, today, setDate } = useStore();
  const label =
    date === today ? 'Aujourd’hui' : date === shiftKey(today, -1) ? 'Hier' : parseKey(date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const arrow = (dir: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Jour précédent' : 'Jour suivant'}
      disabled={dir > 0 && date === today}
      onPress={() => {
        tap();
        setDate(shiftKey(date, dir));
      }}
      style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: dir > 0 && date === today ? 0.25 : 1 }}
    >
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path d={dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} stroke={C.text} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
      <H1 style={{ flex: 1 }}>{label}</H1>
      {arrow(-1)}
      {arrow(1)}
    </View>
  );
}

function Shell() {
  const inset = useSafeAreaInsets();
  const { data } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('today');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { Screen } = TABS.find((t) => t.id === tab)!;

  // Le délai évite de reprogrammer les rappels à chaque pas d’un appui long.
  useEffect(() => {
    const t = setTimeout(() => syncReminders(data.settings), 600);
    return () => clearTimeout(t);
  }, [data.settings]);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab === 'today') return false;
      setTab('today');
      return true;
    });
    return () => sub.remove();
  }, [tab]);

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: inset.top + 14, paddingHorizontal: 20, paddingBottom: 36, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        {tab !== 'me' && <DateBar />}
        <Screen />
      </ScrollView>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', paddingBottom: inset.bottom, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.panel }}>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                tap();
                setTab(t.id);
              }}
              style={{ flex: 1, height: 62, alignItems: 'center', justifyContent: 'center', gap: 4 }}
            >
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
                {on && <Path d={t.icon} stroke={t.color} strokeWidth={6} strokeOpacity={0.25} />}
                <Path d={t.icon} stroke={on ? t.color : C.dim} strokeWidth={2} />
              </Svg>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: 12, fontFamily: F.m, color: on ? t.color : C.dim }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </KeyboardAvoidingView>
  );
}

const Blank = <View style={{ flex: 1, backgroundColor: C.bg }} />;

export default function App() {
  const [loaded, error] = useFonts({ ChakraPetch_500Medium, ChakraPetch_700Bold });
  return (
    <SafeAreaProvider style={{ backgroundColor: C.bg }}>
      <StatusBar style="light" />
      {loaded || error ? (
        <StoreProvider fallback={Blank}>
          <Shell />
        </StoreProvider>
      ) : (
        Blank
      )}
    </SafeAreaProvider>
  );
}
