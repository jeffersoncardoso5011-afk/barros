import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/store';
import { api } from '../../src/api';
import { useResponsive } from '../../src/responsive';
import DesktopHeader from '../../src/DesktopHeader';
import { colors, spacing, radius, fontSizes } from '../../src/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, setUser, setIsAdmin, clearCart } = useApp();
  const { desktop } = useResponsive();
  const [adminModal, setAdminModal] = useState(false);
  const [pwd, setPwd] = useState('');
  const [loading, setLoading] = useState(false);

  const logout = async () => {
    const doLogout = async () => {
      clearCart();
      await setIsAdmin(false);
      await setUser(null);
      router.replace('/auth');
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Deseja realmente sair?')) await doLogout();
      return;
    }
    Alert.alert('Sair', 'Deseja realmente sair?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: doLogout },
    ]);
  };

  const doAdminLogin = async () => {
    try {
      setLoading(true);
      await api.adminLogin(pwd);
      await setIsAdmin(true);
      setAdminModal(false);
      setPwd('');
      router.push('/admin');
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || 'Senha incorreta');
      } else {
        Alert.alert('Erro', e.message || 'Senha incorreta');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={desktop ? [] : ['top']} testID="profile-screen">
      {desktop && <DesktopHeader />}
      <View style={{ maxWidth: 700, width: '100%', alignSelf: 'center', flex: 1 }}>
      <View style={styles.header}>
        <Text style={styles.title}>Perfil</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTxt}>{user?.name?.[0]?.toUpperCase() || '?'}</Text>
        </View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.meta}>{user?.phone}</Text>
        <Text style={styles.meta}>{user?.address}</Text>
      </View>

      <View style={styles.menu}>
        <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/orders')} testID="menu-orders">
          <Ionicons name="receipt-outline" size={22} color={colors.primary} />
          <Text style={styles.menuText}>Meus pedidos</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => setAdminModal(true)} testID="menu-admin">
          <Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} />
          <Text style={styles.menuText}>Painel do Administrador</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={logout} testID="menu-logout">
          <Ionicons name="log-out-outline" size={22} color={colors.error} />
          <Text style={[styles.menuText, { color: colors.error }]}>Sair</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={adminModal} animationType="slide" transparent onRequestClose={() => setAdminModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Acesso do Administrador</Text>
            <Text style={styles.modalSub}>Digite a senha para entrar no painel</Text>
            <TextInput
              testID="input-admin-password"
              style={styles.input}
              placeholder="Senha"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
              value={pwd}
              onChangeText={setPwd}
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => setAdminModal(false)}>
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="btn-admin-submit"
                style={[styles.btn, styles.btnPrimary]}
                onPress={doAdminLogin}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.btnPrimaryText}>Entrar</Text>}
              </TouchableOpacity>
            </View>
            <Text style={styles.hint}>Senha padrão: admin123</Text>
          </View>
        </View>
      </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingTop: spacing.sm },
  title: { fontSize: fontSizes.h1, fontWeight: '700', color: colors.textPrimary },
  card: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarTxt: { color: '#fff', fontSize: 32, fontWeight: '700' },
  name: { fontSize: fontSizes.h3, fontWeight: '700', color: colors.textPrimary },
  meta: { color: colors.textSecondary, textAlign: 'center' },
  menu: { marginHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.md, overflow: 'hidden' },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuText: { flex: 1, fontSize: fontSizes.body, color: colors.textPrimary, fontWeight: '500' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, gap: spacing.md },
  modalTitle: { fontSize: fontSizes.h3, fontWeight: '700', color: colors.textPrimary },
  modalSub: { color: colors.textSecondary },
  input: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    fontSize: fontSizes.body,
    color: colors.textPrimary,
  },
  btn: { flex: 1, paddingVertical: spacing.md, borderRadius: radius.sm, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.chipInactive },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: colors.surface, fontWeight: '700' },
  hint: { textAlign: 'center', color: colors.textSecondary, fontSize: fontSizes.small },
});
