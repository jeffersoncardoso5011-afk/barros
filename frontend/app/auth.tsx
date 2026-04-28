import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../src/store';
import { api } from '../src/api';
import { colors, spacing, radius, fontSizes } from '../src/theme';

export default function AuthScreen() {
  const router = useRouter();
  const { setUser } = useApp();
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!phone.trim()) {
      Alert.alert('Atenção', 'Informe seu telefone');
      return;
    }
    try {
      setLoading(true);
      if (mode === 'signup') {
        if (!name.trim() || !address.trim()) {
          Alert.alert('Atenção', 'Preencha todos os campos');
          setLoading(false);
          return;
        }
        const u = await api.signup({ name: name.trim(), phone: phone.trim(), address: address.trim() });
        await setUser(u);
      } else {
        const u = await api.loginPhone(phone.trim());
        await setUser(u);
      }
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Erro', e.message || 'Falha ao autenticar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} testID="auth-screen">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Image
              source={{ uri: 'https://customer-assets.emergentagent.com/job_shop-order-manager-2/artifacts/kn8m7bmv_photo_2024-07-22_15-50-07.jpg' }}
              style={styles.logoImg}
              resizeMode="contain"
            />
            <Text style={styles.title}>BARROS SACOLÃO E MERCADO</Text>
            <Text style={styles.subtitle}>Seu mercado do bairro, na palma da mão</Text>
          </View>

          <View style={styles.tabs}>
            <TouchableOpacity
              testID="tab-signup"
              style={[styles.tab, mode === 'signup' && styles.tabActive]}
              onPress={() => setMode('signup')}
            >
              <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>
                Cadastrar
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="tab-login"
              style={[styles.tab, mode === 'login' && styles.tabActive]}
              onPress={() => setMode('login')}
            >
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                Entrar
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            {mode === 'signup' && (
              <>
                <Text style={styles.label}>Nome</Text>
                <TextInput
                  testID="input-name"
                  style={styles.input}
                  placeholder="Seu nome completo"
                  placeholderTextColor={colors.textSecondary}
                  value={name}
                  onChangeText={setName}
                />
              </>
            )}

            <Text style={styles.label}>Telefone</Text>
            <TextInput
              testID="input-phone"
              style={styles.input}
              placeholder="(11) 99999-9999"
              placeholderTextColor={colors.textSecondary}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            {mode === 'signup' && (
              <>
                <Text style={styles.label}>Endereço</Text>
                <TextInput
                  testID="input-address"
                  style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                  placeholder="Rua, número, bairro..."
                  placeholderTextColor={colors.textSecondary}
                  multiline
                  value={address}
                  onChangeText={setAddress}
                />
              </>
            )}

            <TouchableOpacity
              testID="btn-submit-auth"
              style={styles.button}
              onPress={submit}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text style={styles.buttonText}>
                  {mode === 'signup' ? 'Criar conta' : 'Entrar'}
                </Text>
              )}
            </TouchableOpacity>

            <Text style={styles.hint}>
              {mode === 'signup'
                ? 'Já possui conta? Use a aba Entrar.'
                : 'Acesso rápido apenas com seu telefone.'}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.xl },
  logoImg: {
    width: 140,
    height: 140,
    marginBottom: spacing.md,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { fontSize: fontSizes.h2, fontWeight: '800', color: colors.primary, textAlign: 'center', letterSpacing: 0.5 },
  subtitle: {
    fontSize: fontSizes.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.chipInactive,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: spacing.lg,
  },
  tab: { flex: 1, paddingVertical: 12, borderRadius: radius.sm, alignItems: 'center' },
  tabActive: { backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  tabText: { fontSize: fontSizes.body, color: colors.textSecondary, fontWeight: '500' },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  form: { gap: spacing.sm },
  label: { fontSize: fontSizes.small, color: colors.textSecondary, marginTop: spacing.sm, fontWeight: '500' },
  input: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    fontSize: fontSizes.body,
    color: colors.textPrimary,
  },
  button: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  buttonText: { color: colors.surface, fontWeight: '700', fontSize: fontSizes.body },
  hint: { textAlign: 'center', color: colors.textSecondary, fontSize: fontSizes.small, marginTop: spacing.md },
});
