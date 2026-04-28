export const colors = {
  primary: '#206A5D',
  primaryDark: '#154A41',
  secondary: '#F1B04C',
  background: '#F8F9FA',
  surface: '#FFFFFF',
  textPrimary: '#1A1A1A',
  textSecondary: '#6B7280',
  textInverse: '#FFFFFF',
  success: '#2A9D8F',
  error: '#E63946',
  warning: '#E9C46A',
  border: '#E5E7EB',
  inputBg: '#F9FAFB',
  chipInactive: '#F3F4F6',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 24,
};

export const fontSizes = {
  h1: 32,
  h2: 24,
  h3: 20,
  body: 16,
  small: 14,
  micro: 12,
};

export const formatBRL = (v: number) =>
  `R$ ${v.toFixed(2).replace('.', ',')}`;
