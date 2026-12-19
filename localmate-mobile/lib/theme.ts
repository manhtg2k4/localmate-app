import { Platform, type ViewStyle } from 'react-native';
import { Easing } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useColorScheme } from 'nativewind';

export type ThemeMode = 'light' | 'dark';

export interface PaletteTokens {
  primary: Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950, string>;
  accent: Record<50 | 100 | 400 | 500 | 600 | 700, string>;
  neutral: Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950, string>;
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceOverlay: string;
  foreground: string;
  mutedForeground: string;
  subtle: string;
  primaryRole: string;
  primaryForeground: string;
  accentRole: string;
  accentForeground: string;
  success: string;
  warning: string;
  danger: string;
  dangerForeground: string;
  info: string;
  onHero: string;
  border: string;
  borderStrong: string;
  topHighlight: string;
  glassBg: string;
  glassSolid: string;
  heroGradient: readonly [string, string, string];
  heroGlow: string;
  scrim: string;
}

const SHARED_SCALES = {
  primary: {
    50: '#ECFDF5',
    100: '#D1FAE5',
    200: '#A7F3D0',
    300: '#6EE7B7',
    400: '#34D399',
    500: '#10B981',
    600: '#059669',
    700: '#047857',
    800: '#065F46',
    900: '#064E3B',
    950: '#022C22',
  },
  accent: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    400: '#FBBF24',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
  },
  neutral: {
    50: '#F6F7F5',
    100: '#ECEEEB',
    200: '#DFE3DD',
    300: '#C7CEC6',
    400: '#94A39B',
    500: '#64746E',
    600: '#475550',
    700: '#2E3A36',
    800: '#1E2925',
    900: '#121A18',
    950: '#0B1110',
  },
} as const;

export const lightPalette: PaletteTokens = {
  ...SHARED_SCALES,
  background: '#F6F7F5',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  surfaceOverlay: '#FFFFFF',
  foreground: '#0F1714',
  mutedForeground: '#52605A',
  subtle: '#75827C',
  primaryRole: '#059669',
  primaryForeground: '#FFFFFF',
  accentRole: '#D97706',
  accentForeground: '#FFFFFF',
  success: '#059669',
  warning: '#D97706',
  danger: '#DC2626',
  dangerForeground: '#FFFFFF',
  info: '#0284C7',
  onHero: '#FFFFFF',
  border: 'rgba(15, 23, 20, 0.075)',
  borderStrong: 'rgba(15, 23, 20, 0.14)',
  topHighlight: 'rgba(255, 255, 255, 0.8)',
  glassBg: 'rgba(255, 255, 255, 0.78)',
  glassSolid: 'rgba(255, 255, 255, 0.96)',
  heroGradient: ['#064E3B', '#047857', '#059669'] as const,
  heroGlow: 'rgba(110, 231, 183, 0.28)',
  scrim: 'rgba(11, 17, 16, 0.45)',
};

export const darkPalette: PaletteTokens = {
  ...SHARED_SCALES,
  background: '#0B1110',
  surface: '#121A18',
  surfaceRaised: '#182320',
  surfaceOverlay: '#202E2A',
  foreground: '#F2F5F3',
  mutedForeground: '#A0AEA8',
  subtle: '#71807A',
  primaryRole: '#10B981',
  primaryForeground: '#022C22',
  accentRole: '#F59E0B',
  accentForeground: '#1A1102',
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  dangerForeground: '#FFFFFF',
  info: '#38BDF8',
  onHero: '#FFFFFF',
  border: 'rgba(255, 255, 255, 0.09)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  topHighlight: 'rgba(255, 255, 255, 0.055)',
  glassBg: 'rgba(18, 26, 24, 0.78)',
  glassSolid: 'rgba(24, 35, 32, 0.96)',
  heroGradient: ['#022C22', '#064E3B', '#065F46'] as const,
  heroGlow: 'rgba(52, 211, 153, 0.22)',
  scrim: 'rgba(0, 0, 0, 0.65)',
};

export const radius = {
  sm: 10,
  md: 14,
  control: 16,
  lg: 20,
  xl: 24,
  sheet: 28,
  full: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  screenX: 20,
  lg: 24,
  section: 28,
  xl: 32,
  '2xl': 40,
  cardGap: 12,
  tabBarClearance: 104,
} as const;

export const fontFamilies = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

const androidTextBase = Platform.OS === 'android' ? { includeFontPadding: false } : {};

export const typography = {
  display: {
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -0.5,
    fontFamily: fontFamilies.bold,
    ...androidTextBase,
  },
  title1: {
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.35,
    fontFamily: fontFamilies.bold,
    ...androidTextBase,
  },
  title2: {
    fontSize: 22,
    lineHeight: 30,
    letterSpacing: -0.2,
    fontFamily: fontFamilies.bold,
    ...androidTextBase,
  },
  headline: {
    fontSize: 17,
    lineHeight: 25,
    letterSpacing: 0,
    fontFamily: fontFamilies.semibold,
    ...androidTextBase,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
    fontFamily: fontFamilies.regular,
    ...androidTextBase,
  },
  callout: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
    fontFamily: fontFamilies.medium,
    ...androidTextBase,
  },
  caption: {
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: 0,
    fontFamily: fontFamilies.medium,
    ...androidTextBase,
  },
  overline: {
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
    fontFamily: fontFamilies.semibold,
    ...androidTextBase,
  },
  numericLarge: {
    fontFamily: fontFamilies.bold,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
    letterSpacing: -0.5,
    ...androidTextBase,
  },
  numeric: {
    fontFamily: fontFamilies.bold,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
    ...androidTextBase,
  },
} as const;

export const motion = {
  duration: {
    fast: 120,
    base: 220,
    slow: 360,
  },
  easing: {
    in: Easing.bezier(0.2, 0, 0, 1),
    out: Easing.bezier(0.4, 0, 1, 1),
  },
  spring: {
    press: { damping: 18, stiffness: 320, mass: 0.6 },
    layout: { damping: 20, stiffness: 180 },
  },
  staggerDelay: 48,
  maxStaggerItems: 8,
  entryOffsetY: 10,
} as const;

export type ShadowLevel = 'none' | 'sm' | 'md' | 'lg';

interface ShadowPair {
  near: ViewStyle;
  far: ViewStyle;
}

const SHADOW_SPECS: Record<Exclude<ShadowLevel, 'none'>, { light: ShadowPair; dark: ShadowPair }> = {
  sm: {
    light: {
      near: {
        shadowColor: '#0F1714',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 2,
      },
      far: {
        shadowColor: '#0F1714',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
      },
    },
    dark: {
      near: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.22,
        shadowRadius: 2,
      },
      far: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.14,
        shadowRadius: 8,
        elevation: 2,
      },
    },
  },
  md: {
    light: {
      near: {
        shadowColor: '#0F1714',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.07,
        shadowRadius: 4,
      },
      far: {
        shadowColor: '#0F1714',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.08,
        shadowRadius: 20,
        elevation: 5,
      },
    },
    dark: {
      near: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.28,
        shadowRadius: 4,
      },
      far: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 14,
        elevation: 4,
      },
    },
  },
  lg: {
    light: {
      near: {
        shadowColor: '#0F1714',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      far: {
        shadowColor: '#0F1714',
        shadowOffset: { width: 0, height: 16 },
        shadowOpacity: 0.12,
        shadowRadius: 28,
        elevation: 10,
      },
    },
    dark: {
      near: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.34,
        shadowRadius: 6,
      },
      far: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.24,
        shadowRadius: 20,
        elevation: 8,
      },
    },
  },
};

export function getLayeredShadow(level: ShadowLevel, isDark: boolean): ShadowPair {
  if (level === 'none') return { near: {}, far: {} };
  const spec = SHADOW_SPECS[level][isDark ? 'dark' : 'light'];
  if (Platform.OS === 'android') {
    return {
      near: {},
      far: { elevation: spec.far.elevation },
    };
  }
  return spec;
}

/**
 * Hex color with custom alpha (0..1) for subtle semantic icon tints (12-16%).
 */
export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export type HapticType = 'light' | 'medium' | 'selection' | 'success' | 'warning' | 'error' | 'none';

export async function triggerHaptic(type: HapticType): Promise<void> {
  if (type === 'none' || Platform.OS === 'web') return;
  try {
    switch (type) {
      case 'light':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'medium':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'selection':
        await Haptics.selectionAsync();
        break;
      case 'success':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'warning':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      case 'error':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;
    }
  } catch {
    // Simulator or unsupported device silently ignores haptics
  }
}

export function useAppTheme() {
  const { colorScheme, setColorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const palette = isDark ? darkPalette : lightPalette;

  return {
    colorScheme: (isDark ? 'dark' : 'light') as ThemeMode,
    isDark,
    palette,
    radius,
    spacing,
    typography,
    motion,
    setColorScheme,
    toggleColorScheme,
    shadow: (level: ShadowLevel) => getLayeredShadow(level, isDark),
  };
}
