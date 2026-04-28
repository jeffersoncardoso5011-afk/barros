import { useWindowDimensions, Platform } from 'react-native';

export function useResponsive() {
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;
  // show desktop layout only on web wide screens
  const desktop = isWeb && width >= 1024;
  const tablet = isWeb && width >= 768 && width < 1024;
  const gridCols = desktop ? 5 : tablet ? 3 : 2;
  const contentMaxWidth = desktop ? 1280 : undefined;
  return { width, isWeb, isMobile, isTablet, isDesktop, desktop, tablet, gridCols, contentMaxWidth };
}
