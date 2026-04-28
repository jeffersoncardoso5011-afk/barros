import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { useApp } from '../../src/store';
import { useResponsive } from '../../src/responsive';
import DesktopHeader from '../../src/DesktopHeader';
import { colors, spacing, radius, fontSizes, formatBRL } from '../../src/theme';

const STATUS_LABEL: Record<string, string> = {
  received: 'Recebido',
  preparing: 'Em preparação',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};
const STATUS_COLOR: Record<string, string> = {
  received: '#3B82F6',
  preparing: '#F59E0B',
  completed: '#10B981',
  cancelled: '#EF4444',
};

export default function OrdersScreen() {
  const { user } = useApp();
  const router = useRouter();
  const { desktop } = useResponsive();
  const [orders, setOrders] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const o = await api.listOrders(user.id);
      setOrders(o);
    } catch {}
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
      const id = setInterval(load, 10000); // poll
      return () => clearInterval(id);
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={desktop ? [] : ['top']} testID="orders-screen">
      {desktop && <DesktopHeader />}
      <View style={{ maxWidth: 1000, width: '100%', alignSelf: 'center', flex: 1 }}>
      <View style={styles.header}>
        <Text style={styles.title}>Meus Pedidos</Text>
      </View>
      <FlatList
        data={orders}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={64} color={colors.textSecondary} />
            <Text style={styles.emptyText}>Você ainda não fez pedidos</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            testID={`order-card-${item.id}`}
            style={styles.card}
            onPress={() => router.push(`/order/${item.id}`)}
            activeOpacity={0.85}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.orderId}>#{item.id.slice(0, 8).toUpperCase()}</Text>
              <View style={[styles.badge, { backgroundColor: STATUS_COLOR[item.status] + '22' }]}>
                <View style={[styles.dot, { backgroundColor: STATUS_COLOR[item.status] }]} />
                <Text style={[styles.badgeText, { color: STATUS_COLOR[item.status] }]}>
                  {STATUS_LABEL[item.status]}
                </Text>
              </View>
            </View>
            <Text style={styles.items}>{item.items.length} {item.items.length === 1 ? 'item' : 'itens'}</Text>
            <View style={styles.rowBetween}>
              <Text style={styles.meta}>
                {item.delivery_type === 'delivery' ? 'Entrega' : 'Retirada'} •{' '}
                {item.payment_method === 'pix' ? 'Pix' : item.payment_method === 'card' ? 'Cartão' : 'Na retirada'}
              </Text>
              <Text style={styles.total}>{formatBRL(item.total)}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingTop: spacing.sm },
  title: { fontSize: fontSizes.h1, fontWeight: '700', color: colors.textPrimary },
  empty: { alignItems: 'center', padding: spacing.xxl, gap: spacing.md },
  emptyText: { color: colors.textSecondary, fontSize: fontSizes.body },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: fontSizes.small, color: colors.textSecondary, fontWeight: '600' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.lg,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: fontSizes.micro, fontWeight: '700' },
  items: { color: colors.textSecondary },
  meta: { color: colors.textSecondary, fontSize: fontSizes.small },
  total: { fontSize: fontSizes.body, fontWeight: '700', color: colors.primary },
});
