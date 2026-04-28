import { View, Text, StyleSheet, TouchableOpacity, Platform, Image } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from './store';
import { colors, spacing, fontSizes } from './theme';

const ITEMS = [
  { href: '/(tabs)', label: 'Início', icon: 'home' },
  { href: '/(tabs)/categories', label: 'Categorias', icon: 'grid' },
  { href: '/(tabs)/cart', label: 'Carrinho', icon: 'cart' },
  { href: '/(tabs)/orders', label: 'Pedidos', icon: 'receipt' },
  { href: '/(tabs)/profile', label: 'Perfil', icon: 'person' },
];

export default function DesktopHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { cartCount, user } = useApp();

  const isActive = (href: string) => {
    if (href === '/(tabs)') return pathname === '/' || pathname === '/(tabs)' || pathname.endsWith('/(tabs)');
    return pathname.includes(href.replace('/(tabs)', ''));
  };

  return (
    <View style={styles.header} testID="desktop-header">
      <View style={styles.inner}>
        <TouchableOpacity style={styles.brand} onPress={() => router.push('/(tabs)')} testID="header-brand">
          <Image
            source={{ uri: 'https://customer-assets.emergentagent.com/job_shop-order-manager-2/artifacts/kn8m7bmv_photo_2024-07-22_15-50-07.jpg' }}
            style={styles.logoImg}
            resizeMode="contain"
          />
          <Text style={styles.brandText}>BARROS SACOLÃO E MERCADO</Text>
        </TouchableOpacity>
        <View style={styles.nav}>
          {ITEMS.map((it) => {
            const active = isActive(it.href);
            return (
              <TouchableOpacity
                key={it.href}
                style={styles.navItem}
                onPress={() => router.push(it.href as any)}
                testID={`navlink-${it.label.toLowerCase()}`}
              >
                <View style={styles.navIconWrap}>
                  <Ionicons
                    name={(it.icon + (active ? '' : '-outline')) as any}
                    size={20}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                  {it.label === 'Carrinho' && cartCount > 0 && (
                    <View style={styles.badge}><Text style={styles.badgeText}>{cartCount}</Text></View>
                  )}
                </View>
                <Text style={[styles.navText, active && styles.navActive]}>{it.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={styles.user}>
          {user ? (
            <Text style={styles.userName}>Olá, {user.name.split(' ')[0]}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    ...(Platform.OS === 'web'
      ? ({ position: 'sticky', top: 0, zIndex: 100 } as any)
      : {}),
  },
  inner: {
    maxWidth: 1280,
    alignSelf: 'center',
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.xl,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 0 },
  logoImg: { width: 44, height: 44 },
  logoBox: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  brandText: { fontSize: fontSizes.body, fontWeight: '800', color: colors.primary, letterSpacing: 0.3 },
  nav: { flexDirection: 'row', gap: spacing.lg, flex: 1, justifyContent: 'center' },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 10 },
  navIconWrap: { position: 'relative' },
  navText: { color: colors.textSecondary, fontWeight: '600', fontSize: fontSizes.small },
  navActive: { color: colors.primary },
  badge: {
    position: 'absolute', right: -6, top: -4,
    backgroundColor: colors.secondary, minWidth: 16, height: 16, borderRadius: 8,
    paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { color: '#1A1A1A', fontSize: 10, fontWeight: '700' },
  user: { minWidth: 120, alignItems: 'flex-end' },
  userName: { color: colors.textPrimary, fontWeight: '600' },
});
