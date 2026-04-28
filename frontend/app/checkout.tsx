import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../src/store';
import { api } from '../src/api';
import { colors, spacing, radius, fontSizes, formatBRL } from '../src/theme';

export default function CheckoutScreen() {
  const router = useRouter();
  const { user, cart, cartTotal, clearCart } = useApp();
  const [delivery, setDelivery] = useState<'delivery' | 'pickup'>('delivery');
  const [payment, setPayment] = useState<'pix' | 'card' | 'on_pickup'>('pix');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!user) return;
    if (cart.length === 0) return;
    try {
      setLoading(true);
      const order = await api.createOrder({
        user_id: user.id,
        items: cart.map((c) => ({
          product_id: c.product_id,
          name: c.name,
          price: c.price,
          quantity: c.quantity,
          image: c.image || '',
        })),
        delivery_type: delivery,
        payment_method: payment,
      });
      clearCart();
      Alert.alert('Pedido confirmado!', 'Acompanhe o status na aba Pedidos.', [
        { text: 'OK', onPress: () => router.replace(`/order/${order.id}`) },
      ]);
    } catch (e: any) {
      Alert.alert('Erro', e.message || 'Falha ao criar pedido');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="checkout-screen">
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="btn-back">
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Finalizar Pedido</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Entrega</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              testID="opt-delivery"
              style={[styles.optBtn, delivery === 'delivery' && styles.optBtnActive]}
              onPress={() => setDelivery('delivery')}
            >
              <Ionicons
                name="bicycle"
                size={20}
                color={delivery === 'delivery' ? colors.surface : colors.primary}
              />
              <Text style={[styles.optText, delivery === 'delivery' && styles.optTextActive]}>
                Entrega em casa
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="opt-pickup"
              style={[styles.optBtn, delivery === 'pickup' && styles.optBtnActive]}
              onPress={() => setDelivery('pickup')}
            >
              <Ionicons
                name="storefront"
                size={20}
                color={delivery === 'pickup' ? colors.surface : colors.primary}
              />
              <Text style={[styles.optText, delivery === 'pickup' && styles.optTextActive]}>
                Retirar na loja
              </Text>
            </TouchableOpacity>
          </View>
          {delivery === 'delivery' && (
            <View style={styles.addrBox}>
              <Ionicons name="location-outline" size={20} color={colors.primary} />
              <Text style={styles.addrText}>{user?.address}</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pagamento</Text>
          {[
            { k: 'pix', label: 'Pix', icon: 'qr-code-outline' },
            { k: 'card', label: 'Cartão', icon: 'card-outline' },
            { k: 'on_pickup', label: 'Pagar na retirada/entrega', icon: 'cash-outline' },
          ].map((p: any) => (
            <TouchableOpacity
              key={p.k}
              testID={`payment-${p.k}`}
              style={[styles.payRow, payment === p.k && styles.payRowActive]}
              onPress={() => setPayment(p.k)}
            >
              <Ionicons name={p.icon} size={22} color={colors.primary} />
              <Text style={styles.payLabel}>{p.label}</Text>
              <View style={[styles.radio, payment === p.k && styles.radioOn]}>
                {payment === p.k && <View style={styles.radioDot} />}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumo</Text>
          {cart.map((c) => (
            <View key={c.product_id} style={styles.summaryRow}>
              <Text style={styles.summaryText} numberOfLines={1}>
                {c.quantity}x {c.name}
              </Text>
              <Text style={styles.summaryVal}>{formatBRL(c.price * c.quantity)}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalVal} testID="checkout-total">{formatBRL(cartTotal)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.submitBtn} onPress={submit} disabled={loading} testID="btn-confirm-order">
          {loading ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.submitTxt}>Confirmar Pedido</Text>}
        </TouchableOpacity>
      </View>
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
  sectionTitle: { fontSize: fontSizes.body, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.xs },
  toggleRow: { flexDirection: 'row', gap: spacing.sm },
  optBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  optBtnActive: { backgroundColor: colors.primary },
  optText: { color: colors.primary, fontWeight: '600' },
  optTextActive: { color: colors.surface },
  addrBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.inputBg,
    padding: spacing.md,
    borderRadius: radius.sm,
    marginTop: spacing.sm,
  },
  addrText: { flex: 1, color: colors.textPrimary },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  payRowActive: { borderColor: colors.primary, backgroundColor: '#E8F3F0' },
  payLabel: { flex: 1, fontSize: fontSizes.body, color: colors.textPrimary, fontWeight: '500' },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  summaryText: { flex: 1, color: colors.textSecondary, marginRight: spacing.sm },
  summaryVal: { color: colors.textPrimary, fontWeight: '600' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  totalLabel: { fontSize: fontSizes.body, fontWeight: '700', color: colors.textPrimary },
  totalVal: { fontSize: fontSizes.h3, fontWeight: '700', color: colors.primary },
  footer: { padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  submitBtn: { backgroundColor: colors.primary, paddingVertical: spacing.md, borderRadius: radius.sm, alignItems: 'center' },
  submitTxt: { color: colors.surface, fontWeight: '700', fontSize: fontSizes.body },
});
