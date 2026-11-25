import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import { darkPalette, lightPalette, radius } from '../lib/theme';

export const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: lightPalette.primaryRole,
    secondary: lightPalette.accentRole,
    background: lightPalette.background,
    surface: lightPalette.surface,
    error: lightPalette.danger,
  },
  roundness: radius.md,
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: darkPalette.primaryRole,
    secondary: darkPalette.accentRole,
    background: darkPalette.background,
    surface: darkPalette.surface,
    error: darkPalette.danger,
  },
  roundness: radius.md,
};
