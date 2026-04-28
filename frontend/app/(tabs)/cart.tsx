import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/store';
import { useResponsive } from '../../src/responsive';
import DesktopHeader from '../../src/DesktopHeader';
import { colors, spacing, radius, fontSizes, formatBRL } from '../../src/theme';

export default function CartScreen() {
  const router = useRouter();
  const { desktop } = useResponsive();
  const { cart, updateQty, removeFromCart, cartTotal, clearCart } = useApp();

  const Wrap = ({ children }: any) =>
    desktop ? (
      <View style={{ maxWidth: 900, width: '100%', alignSelf: 'center', flex: 1 }}>{children}</View>
    ) : (
      children
    );

  if (cart.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={desktop ? [] : ['top']} testID="cart-screen">
        {desktop && <DesktopHeader />}
        <Wrap>
          <View style={styles.header}>
            <Text style={styles.title}>Carrinho</Text>
          </View>
          <View style={styles.empty}>
            <Ionicons name="cart-outline" size={80} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>Seu carrinho está vazio</Text>
            <Text style={styles.emptySub}>Adicione produtos para continuar</Text>
            <TouchableOpacity
              testID="btn-explore"
              style={styles.btnPrimary}
              onPress={() => router.push('/(tabs)')}
            >
              <Text style={styles.btnPrimaryText}>Explorar produtos</Text>
            </TouchableOpacity>
          </View>
        </Wrap>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={desktop ? [] : ['top']} testID="cart-screen">
      {desktop && <DesktopHeader />}
      <Wrap>
        <View style={styles.header}>
          <Text style={styles.title}>Carrinho</Text>
          <TouchableOpacity onPress={clearCart} testID="btn-clear-cart">
            <Text style={styles.clearText}>Limpar</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={cart}
          keyExtractor={(it) => it.product_id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          renderItem={({ item }) => (
            <View style={styles.row} testID={`cart-item-${item.product_id}`}>
              <Image source={{ uri: item.image || 'https://via.placeholder.com/80' }} style={styles.img} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.price}>{formatBRL(item.price)}</Text>
                <View style={styles.qtyWrap}>
                  <TouchableOpacity
                    testID={`btn-dec-${item.product_id}`}
                    style={styles.qtyBtn}
                    onPress={() => updateQty(item.product_id, item.quantity - 1)}
                  >
                    <Ionicons name="remove" size={18} color={colors.primary} />
                  </TouchableOpacity>
                  <Text style={styles.qty}>{item.quantity}</Text>
                  <TouchableOpacity
                    testID={`btn-inc-${item.product_id}`}
                    style={styles.qtyBtn}
                    onPress={() => updateQty(item.product_id, item.quantity + 1)}
                  >
                    <Ionicons name="add" size={18} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>
              <TouchableOpacity
                testID={`btn-remove-${item.product_id}`}
                onPress={() => removeFromCart(item.product_id)}
                style={styles.removeBtn}
              >
                <Ionicons name="trash-outline" size={20} color={colors.error} />
              </TouchableOpacity>
            </View>
          )}
        />

        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalVal} testID="cart-total">{formatBRL(cartTotal)}</Text>
          </View>
          <TouchableOpacity
            testID="btn-checkout"
            style={styles.btnPrimary}
            onPress={() => router.push('/checkout')}
            activeOpacity={0.85}
          >
            <Text style={styles.btnPrimaryText}>Finalizar Pedido</Text>
          </TouchableOpacity>
        </View>
      </Wrap>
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
  title: { fontSize: fontSizes.h1, fontWeight: '700', color: colors.textPrimary },
  clearText: { color: colors.error, fontWeight: '600' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  emptyTitle: { fontSize: fontSizes.h3, fontWeight: '700', color: colors.textPrimary, marginTop: spacing.md },
  emptySub: { color: colors.textSecondary },
  row: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.sm,
    alignItems: 'center',
  },
  img: { width: 72, height: 72, borderRadius: radius.sm, backgroundColor: '#eee' },
  name: { fontSize: fontSizes.small, fontWeight: '600', color: colors.textPrimary },
  price: { color: colors.primary, fontWeight: '700', marginTop: 2 },
  qtyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E8F3F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: { fontSize: fontSizes.body, fontWeight: '700', color: colors.textPrimary, minWidth: 20, textAlign: 'center' },
  removeBtn: { padding: spacing.sm },
  footer: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: fontSizes.body, color: colors.textSecondary },
  totalVal: { fontSize: fontSizes.h2, fontWeight: '700', color: colors.primary },
  btnPrimary: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  btnPrimaryText: { color: colors.surface, fontWeight: '700', fontSize: fontSizes.body },
});
