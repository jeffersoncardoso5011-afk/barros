import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { useApp } from '../../src/store';
import { colors, spacing, radius, fontSizes, formatBRL } from '../../src/theme';

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addToCart } = useApp();
  const [product, setProduct] = useState<any>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (id) api.getProduct(id).then(setProduct).catch(() => {});
  }, [id]);

  if (!product) {
    return (
      <SafeAreaView style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }

  const handleAdd = () => {
    addToCart(
      { product_id: product.id, name: product.name, price: product.price, image: product.image },
      qty
    );
    Alert.alert('Sucesso', 'Produto adicionado ao carrinho', [
      { text: 'Continuar comprando', onPress: () => router.back() },
      { text: 'Ver carrinho', onPress: () => router.push('/(tabs)/cart') },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="product-detail">
      <ScrollView>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="btn-back">
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <Image source={{ uri: product.image || 'https://via.placeholder.com/400' }} style={styles.img} />
        <View style={styles.body}>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>{formatBRL(product.price)}</Text>
          {product.stock > 0 ? (
            <Text style={styles.stock}>{product.stock} em estoque</Text>
          ) : (
            <Text style={[styles.stock, { color: colors.error }]}>Sem estoque</Text>
          )}
          <Text style={styles.descTitle}>Descrição</Text>
          <Text style={styles.desc}>{product.description || 'Sem descrição.'}</Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <View style={styles.qtyWrap}>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty(Math.max(1, qty - 1))} testID="btn-dec-qty">
            <Ionicons name="remove" size={20} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.qty} testID="qty-value">{qty}</Text>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty(qty + 1)} testID="btn-inc-qty">
            <Ionicons name="add" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd} testID="btn-add-cart" disabled={product.stock === 0}>
          <Ionicons name="cart-outline" size={20} color={colors.surface} />
          <Text style={styles.addTxt}>Adicionar - {formatBRL(product.price * qty)}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: { position: 'absolute', top: spacing.md, left: spacing.md, zIndex: 10 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  img: { width: '100%', height: 320, backgroundColor: '#eee' },
  body: { padding: spacing.lg, gap: spacing.sm },
  name: { fontSize: fontSizes.h2, fontWeight: '700', color: colors.textPrimary },
  price: { fontSize: fontSizes.h1, fontWeight: '700', color: colors.primary },
  stock: { color: colors.success, fontWeight: '600' },
  descTitle: { fontSize: fontSizes.body, fontWeight: '700', color: colors.textPrimary, marginTop: spacing.md },
  desc: { color: colors.textSecondary, lineHeight: 22 },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  qtyWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: '#E8F3F0', borderRadius: radius.sm, paddingHorizontal: spacing.sm },
  qtyBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  qty: { fontSize: fontSizes.body, fontWeight: '700', minWidth: 20, textAlign: 'center' },
  addBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTxt: { color: colors.surface, fontWeight: '700', fontSize: fontSizes.body },
});
