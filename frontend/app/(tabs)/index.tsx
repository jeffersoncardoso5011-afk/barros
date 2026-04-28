import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  FlatList,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useApp } from '../../src/store';
import { useResponsive } from '../../src/responsive';
import DesktopHeader from '../../src/DesktopHeader';
import { colors, spacing, radius, fontSizes, formatBRL } from '../../src/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { user, addToCart } = useApp();
  const { desktop, tablet, gridCols, width } = useResponsive();
  const [banners, setBanners] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [b, c, p] = await Promise.all([
        api.listBanners(),
        api.listCategories(),
        api.listProducts({ category_id: selectedCat || undefined, q: search || undefined }),
      ]);
      setBanners(b);
      setCategories(c);
      setProducts(p);
    } catch {}
  }, [selectedCat, search]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const pad = desktop ? spacing.xl : spacing.lg;
  const bannerW = desktop ? 560 : width - pad * 2;

  const renderProduct = ({ item }: { item: any }) => (
    <TouchableOpacity
      testID={`product-card-${item.id}`}
      style={[styles.card, { flex: 1 / gridCols, margin: spacing.xs }]}
      onPress={() => router.push(`/product/${item.id}`)}
      activeOpacity={0.85}
    >
      <Image source={{ uri: item.image || 'https://via.placeholder.com/200' }} style={styles.cardImg} />
      <View style={styles.cardBody}>
        <Text style={styles.cardName} numberOfLines={2}>{item.name}</Text>
        <View style={styles.cardRow}>
          <Text style={styles.cardPrice}>{formatBRL(item.price)}</Text>
          <TouchableOpacity
            testID={`btn-quick-add-${item.id}`}
            style={styles.addBtn}
            onPress={(e) => {
              e.stopPropagation();
              addToCart({
                product_id: item.id, name: item.name, price: item.price, image: item.image,
              });
            }}
          >
            <Ionicons name="add" size={18} color={colors.surface} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const contentWrap = (node: any) =>
    desktop ? (
      <View style={{ maxWidth: 1280, width: '100%', alignSelf: 'center' }}>{node}</View>
    ) : node;

  return (
    <SafeAreaView style={styles.container} edges={desktop ? [] : ['top']}>
      {desktop && <DesktopHeader />}
      {!desktop && (
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Olá, {user?.name?.split(' ')[0] || 'cliente'} 👋</Text>
            <Text style={styles.headerSub}>O que vai levar hoje?</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/cart')} style={styles.iconBtn} testID="btn-header-cart">
            <Ionicons name="cart-outline" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      )}

      {contentWrap(
        <View style={{ paddingHorizontal: pad, paddingTop: desktop ? spacing.lg : 0, marginBottom: spacing.md }}>
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={20} color={colors.textSecondary} />
            <TextInput
              testID="input-search"
              style={styles.searchInput}
              placeholder="Buscar produtos..."
              placeholderTextColor={colors.textSecondary}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>
      )}

      <FlatList
        key={`cols-${gridCols}`}
        data={products}
        renderItem={renderProduct}
        keyExtractor={(it) => it.id}
        numColumns={gridCols}
        contentContainerStyle={{
          paddingBottom: spacing.xl,
          paddingHorizontal: pad - spacing.xs,
          alignSelf: 'center',
          width: '100%',
          maxWidth: desktop ? 1280 : undefined,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View>
            {banners.length > 0 && (
              <ScrollView
                horizontal
                pagingEnabled={!desktop}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: spacing.md, paddingHorizontal: spacing.xs }}
                style={{ marginBottom: spacing.md, marginTop: spacing.xs }}
              >
                {banners.map((b) => (
                  <View key={b.id} style={[styles.banner, { width: bannerW }]} testID={`banner-${b.id}`}>
                    <Image source={{ uri: b.image }} style={styles.bannerImg} />
                    <View style={styles.bannerOverlay} />
                    <View style={styles.bannerContent}>
                      <Text style={styles.bannerTitle}>{b.title}</Text>
                      {!!b.subtitle && <Text style={styles.bannerSub}>{b.subtitle}</Text>}
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm, marginBottom: spacing.md, paddingHorizontal: spacing.xs }}
            >
              <TouchableOpacity
                testID="chip-all"
                style={[styles.chip, !selectedCat && styles.chipActive]}
                onPress={() => setSelectedCat(null)}
              >
                <Text style={[styles.chipText, !selectedCat && styles.chipTextActive]}>Todos</Text>
              </TouchableOpacity>
              {categories.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  testID={`chip-${c.id}`}
                  style={[styles.chip, selectedCat === c.id && styles.chipActive]}
                  onPress={() => setSelectedCat(selectedCat === c.id ? null : c.id)}
                >
                  <Text style={[styles.chipText, selectedCat === c.id && styles.chipTextActive]}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.sectionTitle}>Produtos ({products.length})</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="basket-outline" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyText}>Nenhum produto encontrado</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  greeting: { fontSize: fontSizes.h3, fontWeight: '700', color: colors.textPrimary },
  headerSub: { fontSize: fontSizes.small, color: colors.textSecondary, marginTop: 2 },
  iconBtn: { padding: spacing.sm, backgroundColor: colors.surface, borderRadius: 24 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: fontSizes.body, color: colors.textPrimary, outlineWidth: 0 } as any,
  banner: { height: 180, borderRadius: radius.md, overflow: 'hidden', position: 'relative' },
  bannerImg: { width: '100%', height: '100%' },
  bannerOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  bannerContent: { position: 'absolute', bottom: spacing.md, left: spacing.md, right: spacing.md },
  bannerTitle: { color: '#fff', fontSize: fontSizes.h2, fontWeight: '700' },
  bannerSub: { color: '#fff', fontSize: fontSizes.small, marginTop: 4 },
  chip: {
    backgroundColor: colors.chipInactive,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { color: colors.textSecondary, fontSize: fontSizes.small, fontWeight: '600' },
  chipTextActive: { color: colors.surface },
  sectionTitle: {
    fontSize: fontSizes.h3,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardImg: { width: '100%', aspectRatio: 1, backgroundColor: '#eee' },
  cardBody: { padding: spacing.sm },
  cardName: { fontSize: fontSizes.small, color: colors.textPrimary, fontWeight: '600', minHeight: 36 },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  cardPrice: { fontSize: fontSizes.body, fontWeight: '700', color: colors.primary },
  addBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.md },
  emptyText: { color: colors.textSecondary, fontSize: fontSizes.body },
});
