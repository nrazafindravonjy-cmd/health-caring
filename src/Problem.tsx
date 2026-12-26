import { Pressable, Text, View } from 'react-native';

/** Écran de secours, volontairement sans dépendance au reste de l’application. */
export const Problem = ({ text, onRetry }: { text: string; onRetry: () => void }) => (
  <View style={{ flex: 1, backgroundColor: '#fff', justifyContent: 'center', padding: 28, gap: 22 }}>
    <Text style={{ fontSize: 19, lineHeight: 28, color: '#23344A' }}>{text}</Text>
    <Pressable accessibilityRole="button" onPress={onRetry} style={{ minHeight: 54, borderRadius: 27, backgroundColor: '#23344A', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 17, fontWeight: '700', color: '#fff' }}>Réessayer</Text>
    </Pressable>
  </View>
);
