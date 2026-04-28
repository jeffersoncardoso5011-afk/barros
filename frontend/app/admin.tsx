import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  Modal,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../src/api';
import { useApp } from '../src/store';
import { colors, spacing, radius, fontSizes, formatBRL } from '../src/theme';

type Tab = 'orders' | 'products' | 'categories' | 'customers' | 'banners';

const STATUS_NEXT: Record<string, string> = {
  received: 'preparing',
  preparing: 'completed',
};
const STATUS_LABEL: Record<string, string> = {
  received: 'Recebido',
  preparing: 'Em preparação',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

export default function AdminScreen() {
  const router = useRouter();
  const { isAdmin, setIsAdmin } = useApp();
  const [tab, setTab] = useState<Tab>('orders');
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    if (!isAdmin) {
      router.replace('/(tabs)/profile');
    }
  }, [isAdmin]);

  const loadStats = useCallback(() => {
    api.adminStats().then(setStats).catch(() => {});
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
      const t = setInterval(loadStats, 8000);
      return () => clearInterval(t);
    }, [loadStats])
  );

  const exitAdmin = async () => {
    await setIsAdmin(false);
    router.replace('/(tabs)/profile');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="admin-screen">
      <View style={styles.header}>
        <TouchableOpacity onPress={exitAdmin} testID="btn-admin-back">
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Painel Admin</Text>
        <TouchableOpacity onPress={exitAdmin} testID="btn-admin-exit">
          <Ionicons name="log-out-outline" size={24} color={colors.error} />
        </TouchableOpacity>
      </View>

      {stats && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsRow}>
          <StatCard label="Pedidos" value={String(stats.total_orders)} icon="receipt" />
          <StatCard label="Pendentes" value={String(stats.pending_orders)} icon="time" color={colors.warning} />
          <StatCard label="Produtos" value={String(stats.total_products)} icon="cube" />
          <StatCard label="Clientes" value={String(stats.total_users)} icon="people" />
          <StatCard label="Faturado" value={formatBRL(stats.revenue)} icon="cash" color={colors.success} />
        </ScrollView>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {[
          { k: 'orders', l: 'Pedidos', i: 'receipt-outline' },
          { k: 'products', l: 'Produtos', i: 'cube-outline' },
          { k: 'categories', l: 'Categorias', i: 'pricetags-outline' },
          { k: 'banners', l: 'Banners', i: 'image-outline' },
          { k: 'customers', l: 'Clientes', i: 'people-outline' },
        ].map((t: any) => (
          <TouchableOpacity
            key={t.k}
            testID={`admin-tab-${t.k}`}
            style={[styles.tabBtn, tab === t.k && styles.tabBtnActive]}
            onPress={() => setTab(t.k)}
          >
            <Ionicons name={t.i} size={16} color={tab === t.k ? colors.surface : colors.textSecondary} />
            <Text style={[styles.tabTxt, tab === t.k && styles.tabTxtActive]}>{t.l}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {tab === 'orders' && <OrdersAdmin />}
      {tab === 'products' && <ProductsAdmin />}
      {tab === 'categories' && <CategoriesAdmin />}
      {tab === 'banners' && <BannersAdmin />}
      {tab === 'customers' && <CustomersAdmin />}
    </SafeAreaView>
  );
}

function StatCard({ label, value, icon, color = colors.primary }: any) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// =============== ORDERS ==================
function OrdersAdmin() {
  const [orders, setOrders] = useState<any[]>([]);

  const load = () => api.listOrders().then(setOrders).catch(() => {});
  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 5000);
      return () => clearInterval(t);
    }, [])
  );

  const advance = async (id: string, current: string) => {
    const next = STATUS_NEXT[current];
    if (!next) return;
    try {
      await api.updateOrderStatus(id, next);
      load();
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    }
  };

  return (
    <FlatList
      data={orders}
      keyExtractor={(it) => it.id}
      contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
      ListEmptyComponent={<Text style={styles.empty}>Nenhum pedido ainda.</Text>}
      renderItem={({ item }) => (
        <View style={styles.itemCard} testID={`admin-order-${item.id}`}>
          <View style={styles.rowBetween}>
            <Text style={styles.itemTitle}>#{item.id.slice(0, 8).toUpperCase()}</Text>
            <Text style={styles.itemMeta}>{STATUS_LABEL[item.status]}</Text>
          </View>
          <Text style={styles.itemMeta}>{item.user_name} • {item.user_phone}</Text>
          <Text style={styles.itemMeta}>{item.items.length} itens • {formatBRL(item.total)}</Text>
          <Text style={styles.itemMeta}>
            {item.delivery_type === 'delivery' ? '🛵 Entrega' : '🏪 Retirada'} • {' '}
            {item.payment_method === 'pix' ? 'Pix' : item.payment_method === 'card' ? 'Cartão' : 'Na retirada'}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
            {STATUS_NEXT[item.status] && (
              <TouchableOpacity
                testID={`btn-advance-${item.id}`}
                style={styles.btnSm}
                onPress={() => advance(item.id, item.status)}
              >
                <Text style={styles.btnSmTxt}>Avançar → {STATUS_LABEL[STATUS_NEXT[item.status]]}</Text>
              </TouchableOpacity>
            )}
            {item.status !== 'completed' && item.status !== 'cancelled' && (
              <TouchableOpacity
                testID={`btn-cancel-${item.id}`}
                style={[styles.btnSm, { backgroundColor: colors.error }]}
                onPress={() => api.updateOrderStatus(item.id, 'cancelled').then(load)}
              >
                <Text style={styles.btnSmTxt}>Cancelar</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    />
  );
}

// =============== PRODUCTS ==================
function ProductsAdmin() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<any>(null);

  const load = () => {
    api.listProducts().then(setProducts);
    api.listCategories().then(setCategories);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEdit({ name: '', price: '', category_id: categories[0]?.id || '', stock: '', image: '', description: '' });
    setModal(true);
  };
  const openEdit = (p: any) => {
    setEdit({ ...p, price: String(p.price), stock: String(p.stock) });
    setModal(true);
  };

  const save = async () => {
    try {
      const data = {
        name: edit.name,
        description: edit.description,
        price: parseFloat(edit.price) || 0,
        category_id: edit.category_id,
        stock: parseInt(edit.stock) || 0,
        image: edit.image,
      };
      if (edit.id) await api.updateProduct(edit.id, data);
      else await api.createProduct(data);
      setModal(false);
      load();
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    }
  };

  const remove = (id: string) => {
    Alert.alert('Excluir?', 'Tem certeza?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir', style: 'destructive',
        onPress: () => api.deleteProduct(id).then(load),
      },
    ]);
  };

  return (
    <View style={{ flex: 1 }}>
      <TouchableOpacity style={styles.addFab} onPress={openNew} testID="btn-add-product">
        <Ionicons name="add" size={20} color={colors.surface} />
        <Text style={styles.addFabTxt}>Novo Produto</Text>
      </TouchableOpacity>
      <FlatList
        data={products}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: spacing.md, gap: spacing.sm, paddingBottom: 100 }}
        renderItem={({ item }) => (
          <View style={styles.itemCard}>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Image source={{ uri: item.image || 'https://via.placeholder.com/60' }} style={styles.thumb} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{item.name}</Text>
                <Text style={styles.itemMeta}>{formatBRL(item.price)} • Estoque: {item.stock}</Text>
              </View>
              <TouchableOpacity onPress={() => openEdit(item)} testID={`btn-edit-${item.id}`}>
                <Ionicons name="create-outline" size={22} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => remove(item.id)} testID={`btn-del-${item.id}`}>
                <Ionicons name="trash-outline" size={22} color={colors.error} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
      <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalCard} contentContainerStyle={{ gap: spacing.sm }}>
            <Text style={styles.modalTitle}>{edit?.id ? 'Editar' : 'Novo'} Produto</Text>
            <Input label="Nome" value={edit?.name} onChange={(v) => setEdit({ ...edit, name: v })} />
            <Input label="Preço" value={edit?.price} onChange={(v) => setEdit({ ...edit, price: v })} keyboardType="decimal-pad" />
            <Input label="Estoque" value={edit?.stock} onChange={(v) => setEdit({ ...edit, stock: v })} keyboardType="number-pad" />
            <Input label="Imagem (URL)" value={edit?.image} onChange={(v) => setEdit({ ...edit, image: v })} />
            <Input label="Descrição" value={edit?.description} onChange={(v) => setEdit({ ...edit, description: v })} multiline />
            <Text style={styles.label}>Categoria</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {categories.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.chip, edit?.category_id === c.id && styles.chipActive]}
                  onPress={() => setEdit({ ...edit, category_id: c.id })}
                >
                  <Text style={[styles.chipTxt, edit?.category_id === c.id && { color: colors.surface }]}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => setModal(false)}>
                <Text>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnPrim]} onPress={save} testID="btn-save-product">
                <Text style={{ color: colors.surface, fontWeight: '700' }}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

// =============== CATEGORIES ==================
function CategoriesAdmin() {
  const [cats, setCats] = useState<any[]>([]);
  const [name, setName] = useState('');

  const load = () => api.listCategories().then(setCats);
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!name.trim()) return;
    await api.createCategory({ name: name.trim() });
    setName('');
    load();
  };

  const remove = (id: string) =>
    Alert.alert('Excluir?', 'Tem certeza?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => api.deleteCategory(id).then(load) },
    ]);

  return (
    <View style={{ flex: 1, padding: spacing.md }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <TextInput
          style={[styles.inputBox, { flex: 1 }]}
          placeholder="Nome da categoria"
          placeholderTextColor={colors.textSecondary}
          value={name}
          onChangeText={setName}
          testID="input-cat-name"
        />
        <TouchableOpacity style={styles.btnPrim} onPress={add} testID="btn-add-cat">
          <Ionicons name="add" size={20} color={colors.surface} />
        </TouchableOpacity>
      </View>
      <FlatList
        data={cats}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ paddingTop: spacing.md, gap: spacing.sm }}
        renderItem={({ item }) => (
          <View style={styles.itemCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{item.name}</Text>
              <TouchableOpacity onPress={() => remove(item.id)}>
                <Ionicons name="trash-outline" size={22} color={colors.error} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

// =============== BANNERS ==================
function BannersAdmin() {
  const [banners, setBanners] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [image, setImage] = useState('');

  const load = () => api.listBanners().then(setBanners);
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!title.trim() || !image.trim()) return;
    await api.createBanner({ title, subtitle, image });
    setTitle(''); setSubtitle(''); setImage('');
    load();
  };

  return (
    <View style={{ flex: 1, padding: spacing.md }}>
      <TextInput style={styles.inputBox} placeholder="Título" placeholderTextColor={colors.textSecondary} value={title} onChangeText={setTitle} />
      <TextInput style={styles.inputBox} placeholder="Subtítulo" placeholderTextColor={colors.textSecondary} value={subtitle} onChangeText={setSubtitle} />
      <TextInput style={styles.inputBox} placeholder="URL da imagem" placeholderTextColor={colors.textSecondary} value={image} onChangeText={setImage} />
      <TouchableOpacity style={[styles.btnPrim, { marginTop: spacing.sm }]} onPress={add}>
        <Text style={{ color: colors.surface, fontWeight: '700' }}>Adicionar Banner</Text>
      </TouchableOpacity>
      <FlatList
        data={banners}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ paddingTop: spacing.md, gap: spacing.sm }}
        renderItem={({ item }) => (
          <View style={styles.itemCard}>
            <Image source={{ uri: item.image }} style={{ width: '100%', height: 100, borderRadius: 8 }} />
            <Text style={styles.itemTitle}>{item.title}</Text>
            <Text style={styles.itemMeta}>{item.subtitle}</Text>
            <TouchableOpacity
              style={{ alignSelf: 'flex-end' }}
              onPress={() => api.deleteBanner(item.id).then(load)}
            >
              <Ionicons name="trash-outline" size={22} color={colors.error} />
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

// =============== CUSTOMERS ==================
function CustomersAdmin() {
  const [users, setUsers] = useState<any[]>([]);
  useEffect(() => { api.listUsers().then(setUsers); }, []);
  return (
    <FlatList
      data={users}
      keyExtractor={(it) => it.id}
      contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
      ListEmptyComponent={<Text style={styles.empty}>Nenhum cliente.</Text>}
      renderItem={({ item }) => (
        <View style={styles.itemCard}>
          <Text style={styles.itemTitle}>{item.name}</Text>
          <Text style={styles.itemMeta}>📱 {item.phone}</Text>
          <Text style={styles.itemMeta}>📍 {item.address}</Text>
        </View>
      )}
    />
  );
}

function Input({ label, value, onChange, ...rest }: any) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.inputBox, rest.multiline && { height: 70, textAlignVertical: 'top' }]}
        value={value}
        onChangeText={onChange}
        placeholderTextColor={colors.textSecondary}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: { fontSize: fontSizes.h3, fontWeight: '700', color: colors.textPrimary },
  statsRow: { paddingHorizontal: spacing.md, gap: spacing.sm, paddingBottom: spacing.sm },
  statCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    minWidth: 110,
    borderLeftWidth: 4,
  },
  statValue: { fontSize: fontSizes.h3, fontWeight: '700', color: colors.textPrimary, marginTop: 4 },
  statLabel: { fontSize: fontSizes.micro, color: colors.textSecondary },
  tabs: { paddingHorizontal: spacing.md, gap: spacing.xs, paddingBottom: spacing.sm },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabTxt: { fontSize: fontSizes.small, color: colors.textSecondary, fontWeight: '600' },
  tabTxtActive: { color: colors.surface },
  itemCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    gap: 4,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontSize: fontSizes.body, fontWeight: '700', color: colors.textPrimary },
  itemMeta: { fontSize: fontSizes.small, color: colors.textSecondary },
  thumb: { width: 50, height: 50, borderRadius: 8, backgroundColor: '#eee' },
  empty: { textAlign: 'center', color: colors.textSecondary, padding: spacing.xl },
  btnSm: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  btnSmTxt: { color: colors.surface, fontSize: fontSizes.small, fontWeight: '600' },
  addFab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    margin: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    justifyContent: 'center',
  },
  addFabTxt: { color: colors.surface, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', padding: spacing.md, justifyContent: 'center' },
  modalCard: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, maxHeight: '85%' },
  modalTitle: { fontSize: fontSizes.h3, fontWeight: '700', marginBottom: spacing.sm },
  label: { color: colors.textSecondary, fontSize: fontSizes.small, marginTop: spacing.xs },
  inputBox: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    fontSize: fontSizes.body,
    color: colors.textPrimary,
    marginTop: 4,
  },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: 16, backgroundColor: colors.chipInactive },
  chipActive: { backgroundColor: colors.primary },
  chipTxt: { fontSize: fontSizes.small, color: colors.textSecondary, fontWeight: '600' },
  btn: { flex: 1, paddingVertical: spacing.md, borderRadius: radius.sm, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.chipInactive },
  btnPrim: { backgroundColor: colors.primary, padding: spacing.md, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
