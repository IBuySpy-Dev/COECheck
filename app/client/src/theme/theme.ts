import { createTheme } from '@mui/material/styles';

// M3 Design tokens from _design-tokens.scss
const tokens = {
  colors: {
    primary: '#006387',
    onPrimary: '#ffffff',
    primaryContainer: '#c4e7ff',
    onPrimaryContainer: '#001e2c',
    secondary: '#4d616c',
    onSecondary: '#ffffff',
    secondaryContainer: '#d0e6f3',
    onSecondaryContainer: '#081e27',
    tertiary: '#5d5b7d',
    onTertiary: '#ffffff',
    tertiaryContainer: '#e3dfff',
    onTertiaryContainer: '#191836',
    error: '#ba1a1a',
    onError: '#ffffff',
    errorContainer: '#ffdad6',
    surface: '#f6fafe',
    onSurface: '#171c1f',
    surfaceVariant: '#dce3e9',
    onSurfaceVariant: '#40484d',
    outline: '#70787d',
    outlineVariant: '#c0c8cd',
    surfaceContainerLowest: '#ffffff',
    surfaceContainerLow: '#f0f4f8',
    surfaceContainer: '#eaeff2',
    surfaceContainerHigh: '#e5e9ed',
    surfaceContainerHighest: '#dfe3e7',
  },
  /** M3 dark palette for dark mode support */
  darkColors: {
    primary: '#7ed0ff',
    onPrimary: '#003549',
    primaryContainer: '#004d68',
    onPrimaryContainer: '#c4e7ff',
    secondary: '#b4cad6',
    onSecondary: '#1f333d',
    secondaryContainer: '#364954',
    onSecondaryContainer: '#d0e6f3',
    tertiary: '#c6c2ea',
    onTertiary: '#2e2d4d',
    tertiaryContainer: '#454364',
    onTertiaryContainer: '#e3dfff',
    error: '#ffb4ab',
    onError: '#690005',
    errorContainer: '#93000a',
    surface: '#0f1417',
    onSurface: '#dfe3e7',
    surfaceVariant: '#40484d',
    onSurfaceVariant: '#c0c8cd',
    outline: '#8a9297',
    outlineVariant: '#40484d',
    surfaceContainerLowest: '#0a0f12',
    surfaceContainerLow: '#171c1f',
    surfaceContainer: '#1b2023',
    surfaceContainerHigh: '#262b2e',
    surfaceContainerHighest: '#313539',
  },
  /** Semantic status colors for scores, validation, and progress */
  status: {
    error: '#d32f2f',
    warning: '#ed6c02',
    success: '#2e7d32',
    info: '#1565c0',
    accent: '#7b1fa2',
  },
  /** Ordered score level colors (L0→L4+) */
  scoreLevels: ['#d32f2f', '#ed6c02', '#2e7d32', '#1565c0', '#7b1fa2'] as readonly string[],
  typography: {
    fontFamily: "'Manrope', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontFamilyBody: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  shape: {
    borderRadiusSm: 8,
    borderRadiusMd: 12,
    borderRadiusLg: 16,
    borderRadiusXl: 28,
  },
  shadows: {
    sm: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
    md: '0 4px 12px rgba(0, 0, 0, 0.1), 0 2px 4px rgba(0, 0, 0, 0.06)',
    lg: '0 12px 32px rgba(0, 0, 0, 0.12), 0 4px 8px rgba(0, 0, 0, 0.08)',
  },
  layout: {
    navbarHeight: 60,
    sidebarWidth: 230,
    sidebarCollapsedWidth: 64,
    bottomNavHeight: 64,
  },
} as const;

/** Get a score level color by index with interpolation */
function getScoreLevelColor(index: number, total: number): string {
  if (total <= 1) return tokens.scoreLevels[2]!;
  const colorIndex = Math.round((index / (total - 1)) * 2);
  return tokens.scoreLevels[Math.min(colorIndex, tokens.scoreLevels.length - 1)] ?? tokens.scoreLevels[0]!;
}

/** Standard page header gradient (primaryContainer → surface) */
function pageHeaderGradient(from: string = tokens.colors.primaryContainer, to: string = tokens.colors.surface): string {
  return `linear-gradient(135deg, ${from} 0%, ${to} 100%)`;
}

const theme = createTheme({
  palette: {
    primary: {
      main: tokens.colors.primary,
      contrastText: tokens.colors.onPrimary,
      light: tokens.colors.primaryContainer,
      dark: '#004d6a',
    },
    secondary: {
      main: tokens.colors.secondary,
      contrastText: tokens.colors.onSecondary,
      light: tokens.colors.secondaryContainer,
    },
    error: {
      main: tokens.colors.error,
      contrastText: tokens.colors.onError,
      light: tokens.colors.errorContainer,
    },
    background: {
      default: tokens.colors.surface,
      paper: tokens.colors.surfaceContainerLowest,
    },
    text: {
      primary: tokens.colors.onSurface,
      secondary: tokens.colors.onSurfaceVariant,
    },
    divider: tokens.colors.outlineVariant,
  },
  typography: {
    fontFamily: tokens.typography.fontFamily,
    h1: { fontFamily: tokens.typography.fontFamily, fontWeight: 700, fontSize: '2.5rem', '@media (max-width:600px)': { fontSize: '2rem' } } as any,
    h2: { fontFamily: tokens.typography.fontFamily, fontWeight: 700, fontSize: '2rem', '@media (max-width:600px)': { fontSize: '1.75rem' } } as any,
    h3: { fontFamily: tokens.typography.fontFamily, fontWeight: 600, fontSize: '1.75rem', '@media (max-width:600px)': { fontSize: '1.5rem' } } as any,
    h4: { fontFamily: tokens.typography.fontFamily, fontWeight: 600, fontSize: '1.5rem', '@media (max-width:600px)': { fontSize: '1.25rem' } } as any,
    h5: { fontFamily: tokens.typography.fontFamily, fontWeight: 600 },
    h6: { fontFamily: tokens.typography.fontFamily, fontWeight: 600 },
    body1: { fontFamily: tokens.typography.fontFamilyBody },
    body2: { fontFamily: tokens.typography.fontFamilyBody },
    button: { fontFamily: tokens.typography.fontFamily, fontWeight: 600, textTransform: 'none' as const },
  },
  shape: {
    borderRadius: tokens.shape.borderRadiusMd,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // Respect user motion preferences
        '@media (prefers-reduced-motion: reduce)': {
          '*': {
            animationDuration: '0.01ms !important',
            animationIterationCount: '1 !important',
            transitionDuration: '0.01ms !important',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: tokens.shape.borderRadiusXl,
          padding: '10px 24px',
          fontWeight: 600,
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          // Ensure 44x44px minimum touch target (WCAG 2.5.8)
          minWidth: 44,
          minHeight: 44,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontVariantNumeric: 'tabular-nums',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          fontVariantNumeric: 'tabular-nums',
        },
        head: {
          fontWeight: 600,
          fontFamily: tokens.typography.fontFamily,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: tokens.shape.borderRadiusLg,
          boxShadow: tokens.shadows.sm,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          height: tokens.layout.navbarHeight,
          backgroundColor: 'rgba(247, 249, 255, 0.85)',
          backdropFilter: 'blur(24px)',
          boxShadow: tokens.shadows.sm,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          width: tokens.layout.sidebarWidth,
          borderRight: 'none',
          boxShadow: tokens.shadows.md,
        },
      },
    },
  },
});

export { tokens, getScoreLevelColor, pageHeaderGradient };
export default theme;
