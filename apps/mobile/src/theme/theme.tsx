import {
  borderWidth,
  colors,
  control,
  elevation,
  iconSize,
  iconStroke,
  layout,
  motion,
  radius,
  space,
  typography,
  type ColorScheme,
  type ColorTokens,
} from '@tuny/tokens';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useAppWidth } from '@/lib/layout';
import { usePreferences } from '@/lib/preferences';

/**
 * Tema = token'ların çalışma anındaki hâli. Bileşenler renk/boşluk/tipografiyi YALNIZCA
 * buradan alır (spec §16.4: ham hex veya piksel yasak).
 */
export interface Theme {
  scheme: ColorScheme;
  colors: ColorTokens;
  space: typeof space;
  radius: typeof radius;
  typography: typeof typography;
  borderWidth: typeof borderWidth;
  iconSize: typeof iconSize;
  iconStroke: typeof iconStroke;
  control: typeof control;
  motion: typeof motion;
  elevation: typeof elevation;
  layout: typeof layout;
  /** Ekran kenar boşluğu: küçük telefon 16, büyük telefon 20 (spec §6.4). */
  gutter: number;
}

export function buildTheme(scheme: ColorScheme, windowWidth: number): Theme {
  return {
    scheme,
    colors: colors[scheme],
    space,
    radius,
    typography,
    borderWidth,
    iconSize,
    iconStroke,
    control,
    motion,
    elevation,
    layout,
    gutter: windowWidth >= layout.regularBreakpoint ? layout.gutterRegular : layout.gutterCompact,
  };
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const preference = usePreferences((s) => s.theme);
  const width = useAppWidth();
  const scheme: ColorScheme =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;

  const theme = useMemo(() => buildTheme(scheme, width), [scheme, width]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme, ThemeProvider içinde kullanılmalı');
  return t;
}
