import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomePlaceholderScreen() {
  return (
    <SafeAreaView className="flex-1 bg-bg px-6 justify-center">
      <View className="bg-surface border border-border rounded-2xl p-6 gap-3">
        <Text className="text-accent font-mono-medium text-xs tracking-widest uppercase">
          Expo SDK 58 · Offline-First
        </Text>
        <Text className="text-text-primary font-heading text-3xl">
          MAGNAnakaw
        </Text>
        <Text className="text-text-muted font-sans text-sm leading-5">
          Project setup complete. Ready for database schema, GWA Calculator, and
          Path to 4.60 Solver.
        </Text>
      </View>
    </SafeAreaView>
  );
}
