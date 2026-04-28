import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { colors, spacing, radius, fontSizes, formatBRL } from '../../src/theme';

const STEPS = [
  { key: 'received', label: 'Recebido', icon: 'receipt-outline' },
  { key: 'preparing', label: 'Em preparação', icon: 'construct-outline' },
  { key: 'completed', label: 'Concluído', icon: 'checkmark-circle-outline' },
];

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const o = await api.getOrder(id);
      setOrder(o);
    } catch {}
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 7000);
      return () => clearInterval(t);
    }, [load])
  );

  if (!order) {
    return (
      <SafeAreaView style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === order.status);

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="order-detail">
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="btn-back">
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Pedido #{order.id.slice(0, 8).toUpperCase()}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Status</Text>
          <View>
            {STEPS.map((s, idx) => {
              const active = idx <= currentIdx;
              return (
                <View key={s.key} style={styles.stepRow}>
                  <View style={styles.stepCol}>
                    <View style={[styles.stepDot, active && styles.stepDotActive]}>
                      <Ionicons
                        name={s.icon as any}
                        size={18}
                        color={active ? colors.surface : colors.textSecondary}
                      />
                    </View>
                    {idx < STEPS.length - 1 && (
                      <View style={[styles.stepLine, idx < currentIdx && styles.stepLineActive]} />
                    )}
                  </View>
                  <View style={styles.stepBody}>
                    <Text style={[styles.stepLabel, active && { color: colors.textPrimary, fontWeight: '700' }]}>
                      {s.label}
                    </Text>
                    {idx === currentIdx && <Text style={styles.stepHint}>Status atual</Text>}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Itens</Text>
          {order.items.map((it: any, i: number) => (
            <View key={i} style={styles.itemRow}>
              <Image source={{ uri: it.image || 'https://via.placeholder.com/48' }} style={styles.itemImg} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{it.name}</Text>
                <Text style={styles.itemMeta}>
                  {it.quantity}x {formatBRL(it.price)}
                </Text>
              </View>
              <Text style={styles.itemTotal}>{formatBRL(it.price * it.quantity)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informações</Text>
          <Text style={styles.info}>
            {order.delivery_type === 'delivery' ? 'Entrega em:' : 'Retirada — endereço do cliente:'}
          </Text>
          <Text style={styles.infoText}>{order.user_address}</Text>
          <Text style={styles.info}>Pagamento</Text>
          <Text style={styles.infoText}>
            {order.payment_method === 'pix' ? 'Pix' : order.payment_method === 'card' ? 'Cartão' : 'Na retirada/entrega'}
          </Text>
          <View style={styles.totalRow}>
            <Text style={{ fontWeight: '700', fontSize: fontSizes.body }}>Total</Text>
            <Text style={{ fontWeight: '700', fontSize: fontSizes.h3, color: colors.primary }}>
              {formatBRL(order.total)}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    paddingTop: spacing.sm,
  },
  title: { fontSize: fontSizes.h3, fontWeight: '700', color: colors.textPrimary },
  section: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  sectionTitle: { fontSize: fontSizes.body, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
  stepRow: { flexDirection: 'row', gap: spacing.md },
  stepCol: { alignItems: 'center', width: 32 },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.chipInactive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: colors.success },
  stepLine: { width: 2, flex: 1, backgroundColor: colors.border, marginVertical: 4 },
  stepLineActive: { backgroundColor: colors.success },
  stepBody: { flex: 1, paddingBottom: spacing.md },
  stepLabel: { fontSize: fontSizes.body, color: colors.textSecondary },
  stepHint: { fontSize: fontSizes.small, color: colors.success, marginTop: 2 },
  itemRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', paddingVertical: spacing.xs },
  itemImg: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: '#eee' },
  itemName: { fontSize: fontSizes.small, fontWeight: '600', color: colors.textPrimary },
  itemMeta: { fontSize: fontSizes.micro, color: colors.textSecondary, marginTop: 2 },
  itemTotal: { fontWeight: '700', color: colors.primary },
  info: { color: colors.textSecondary, fontSize: fontSizes.small, marginTop: spacing.sm },
  infoText: { color: colors.textPrimary, fontWeight: '500' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
