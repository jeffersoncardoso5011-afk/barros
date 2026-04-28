import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useResponsive } from '../../src/responsive';
import DesktopHeader from '../../src/DesktopHeader';
import { colors, spacing, radius, fontSizes } from '../../src/theme';

const iconMap: Record<string, any> = {
  nutrition: 'nutrition',
  cafe: 'cafe',
  wine: 'wine',
  egg: 'egg',
  restaurant: 'restaurant',
  sparkles: 'sparkles',
};

export default function CategoriesScreen() {
  const router = useRouter();
  const { desktop, gridCols } = useResponsive();
  const cols = desktop ? 4 : 2;
  const [cats, setCats] = useState<any[]>([]);

  useEffect(() => {
    api.listCategories().then(setCats).catch(() => {});
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={desktop ? [] : ['top']} testID="categories-screen">
      {desktop && <DesktopHeader />}
      <View style={{ maxWidth: 1280, width: '100%', alignSelf: 'center', flex: 1 }}>
        <View style={styles.header}>
          <Text style={styles.title}>Categorias</Text>
          <Text style={styles.sub}>Navegue pelos departamentos</Text>
        </View>
        <FlatList
          key={`cc-${cols}`}
          data={cats}
          keyExtractor={(it) => it.id}
          numColumns={cols}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
          columnWrapperStyle={cols > 1 ? { gap: spacing.md } : undefined}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`category-card-${item.id}`}
              style={styles.card}
              onPress={() => router.push('/(tabs)')}
              activeOpacity={0.85}
            >
              <View style={styles.iconWrap}>
                <Ionicons name={iconMap[item.icon] || 'pricetag'} size={32} color={colors.primary} />
              </View>
              <Text style={styles.name}>{item.name}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  title: { fontSize: fontSizes.h1, fontWeight: '700', color: colors.textPrimary },
  sub: { fontSize: fontSizes.small, color: colors.textSecondary, marginTop: 4 },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E8F3F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: fontSizes.body, fontWeight: '600', color: colors.textPrimary, textAlign: 'center' },
});
