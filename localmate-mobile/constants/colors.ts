import { lightPalette } from '../lib/theme';

/**
 * Legacy compatibility facade backed by design tokens in lib/theme.ts.
 * New and redesigned components should read colors from useAppTheme() or CSS variables.
 */
export const Colors = {
  primary: lightPalette.primary[600],
  primaryDark: lightPalette.primary[700],
  primaryLight: lightPalette.primary[100],
  primaryAccent: lightPalette.primary[500],
  secondary: '#E11D48',
  secondaryDark: '#BE123C',
  secondaryLight: '#FFE4E6',
  accent: lightPalette.accent[600],
  success: lightPalette.success,
  error: lightPalette.danger,
  warning: lightPalette.warning,
  info: lightPalette.info,
  white: '#FFFFFF',
  black: lightPalette.foreground,
  gray: lightPalette.mutedForeground,
  grayLight: lightPalette.background,
  grayMedium: lightPalette.neutral[200],
  text: lightPalette.foreground,
  textSecondary: lightPalette.mutedForeground,
  background: lightPalette.background,
  surface: lightPalette.surface,
  card: lightPalette.surfaceRaised,
  border: lightPalette.neutral[200],
  shadow: 'rgba(15, 23, 20, 0.07)',
  tourist: lightPalette.primary[600],
  guide: lightPalette.accent[600],
  admin: '#8B5CF6',
  online: lightPalette.success,
  offline: lightPalette.neutral[400],
};
