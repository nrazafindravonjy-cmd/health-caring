import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, useFonts } from '@expo-google-fonts/nunito';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { momentOf } from './src/logic';
import { syncReminders } from './src/reminders';
import { MeScreen, Progress, type SectionId } from './src/screens';
import { THEMES } from './src/Sky';
import { StoreProvider, useStore } from './src/store';
import { Today } from './src/Today';
import { C, F, tap } from './src/ui';

const TABS = [
  { id: 'today', label: 'Ma journée', icon: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5' },
  { id: 'progress', label: 'Mes progrès', icon: 'M12 20S4 15 4 9a4.2 4.2 0 0 1 8-2 4.2 4.2 0 0 1 8 2c0 6-8 11-8 11z' },
  { id: 'me', label: 'Réglages', icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5' },
] as const;

function Shell() {
  const inset = useSafeAreaInsets();
  const { data, now, date, today } = useStore();
  const s = data.settings;
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('today');
  const [section, setSection] = useState<SectionId>('sleep');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const moment = date === today ? momentOf(now.getHours() * 60 + now.getMinutes(), s) : 'midi';
  const accent = tab === 'today' ? THEMES[moment].accent : C.text;

  // Le délai évite de reprogrammer les rappels à chaque pas d’un appui long.
  useEffect(() => {
    const t = setTimeout(() => syncReminders(s), 600);
    return () => clearTimeout(t);
  }, [s]);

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
      <StatusBar style={tab === 'today' && moment === 'soir' ? 'light' : 'dark'} />
      <ScrollView ref={scroll} overScrollMode="never" keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        {tab === 'today' ? (
          <Today
            top={inset.top + 8}
            moment={moment}
            openSection={(x) => {
              setSection(x);
              setTab('progress');
            }}
          />
        ) : (
          <View style={{ paddingTop: inset.top + 18, paddingHorizontal: 24, paddingBottom: 36 }}>{tab === 'me' ? <MeScreen /> : <Progress section={section} setSection={setSection} />}</View>
        )}
      </ScrollView>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', paddingBottom: inset.bottom, borderTopWidth: 1, borderColor: C.line }}>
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

const Blank = <View style={{ flex: 1, backgroundColor: C.bg }} />;

export default function App() {
  const [loaded, error] = useFonts({ Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  return (
    <SafeAreaProvider style={{ backgroundColor: C.bg }}>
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
