import { applyTheme, type Theme } from '@cloudscape-design/components/theming';
import {
  applyDensity,
  applyMode,
  Density,
  Mode,
  setThemeClass,
  Theme as GlobalTheme,
} from '@cloudscape-design/global-styles';

export type ThemeMode = 'light' | 'dark';

export const MERCENTA_BRAND_COLORS = {
  black: '#000000',
  obsidian: '#000000',
  darkSurface: '#101010',
  darkMuted: '#A3A3A3',
  darkBorder: '#262626',
  white: '#FFFFFF',
  lightSurface: '#F4F4F2',
  lightMuted: '#666666',
  lightBorder: '#DCDCDC',
  orange: '#FF6B00',
  orangeHover: '#E05E00',
  orangeActive: '#C25100',
  orangeDarkHover: '#FF8429',
  orangeDarkActive: '#FF9A4D',
} as const;

// Crisp geometric white lowercase "m" + bright orange dot (#FF6B00) on a 100% transparent background
export const MERCENTA_TRANSPARENT_MARK_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 40" fill="none">` +
  `<path d="M5 35V14.2C5 9.9 7.3 7.5 11.4 7.5H13V12.6C15.1 9.1 18.6 7.2 22.9 7.2C27.5 7.2 30.8 9.2 32.5 13C34.8 9.2 38.6 7.2 43.2 7.2C49.6 7.2 53.5 11.4 53.5 18.4V35H44.4V20C44.4 16.7 42.7 14.9 39.8 14.9C36.8 14.9 34.7 17 34.7 20.6V35H25.7V20C25.7 16.7 24 14.9 21.1 14.9C18.1 14.9 16 17 16 20.6V35H5Z" fill="#FFFFFF"/>` +
  `<circle cx="59.2" cy="30.6" r="4.4" fill="#FF6B00"/>` +
  `</svg>`;

export const MERCENTA_TRANSPARENT_MARK_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  MERCENTA_TRANSPARENT_MARK_SVG
)}`;

// Crisp geometric Pulse logo ("p." + lowercase "pulse") matching Mercenta's bold geometric style
// and clean flat solid Signal Orange (#FF6B00) circular dot on a 100% transparent background.
function buildPulseLogoSvg(ink: '#FFFFFF' | '#000000'): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 44" fill="none">` +
    // Bold geometric lowercase "p" mark matching Mercenta "m" weight & curves
    `<path fill-rule="evenodd" clip-rule="evenodd" d="M2 11.4C2 8.7 4 7 6.8 7H10.6V10.6C12.8 8.2 16 6.8 19.9 6.8C27.2 6.8 32.2 12.1 32.2 20C32.2 27.9 27.2 33.2 19.9 33.2C16.2 33.2 13 31.9 10.9 29.6V42H2V11.4ZM10.9 20C10.9 23.7 13.4 26.2 17.2 26.2C20.9 26.2 23.4 23.7 23.4 20C23.4 16.3 20.9 13.8 17.2 13.8C13.4 13.8 10.9 16.3 10.9 20Z" fill="${ink}"/>` +
    // Clean flat solid #FF6B00 circular dot matching m. strictly (no glow)
    `<circle cx="39.8" cy="28.6" r="4.6" fill="#FF6B00"/>` +
    // Geometric lowercase "pulse" wordmark (pure vector primitives, zero font dependencies)
    // p
    `<line x1="60.4" y1="12.2" x2="60.4" y2="40.4" stroke="${ink}" stroke-width="4.4"/>` +
    `<circle cx="69" cy="22.6" r="8.4" stroke="${ink}" stroke-width="4.3" fill="none"/>` +
    // u
    `<path d="M87.4 12.2V23.4C87.4 28.2 90.8 31 95.6 31C100.4 31 103.8 28.2 103.8 23.4V12.2" stroke="${ink}" stroke-width="4.4" fill="none"/>` +
    `<line x1="103.8" y1="22.2" x2="103.8" y2="33.1" stroke="${ink}" stroke-width="4.4"/>` +
    // l
    `<line x1="114.2" y1="5" x2="114.2" y2="33.1" stroke="${ink}" stroke-width="4.4"/>` +
    // s
    `<path d="M139.2 16.8C137.9 14.7 135.2 13.8 131.8 13.8C127.2 13.8 124 15.6 124 18.4C124 21 126.7 22 131.9 22.7C137.1 23.4 140 24.4 140 27.3C140 30.1 136.7 31.5 131.8 31.5C127.5 31.5 124.7 30.3 123.3 28.1" stroke="${ink}" stroke-width="4.2" fill="none"/>` +
    // e
    `<path d="M168.4 23.6C168.4 17.5 164.4 13.8 158.7 13.8C153 13.8 148.9 17.6 148.9 22.7C148.9 27.8 153 31.5 159.1 31.5C163.3 31.5 166.3 29.8 167.8 27.2" stroke="${ink}" stroke-width="4.2" fill="none"/>` +
    `<line x1="149.2" y1="22.3" x2="170.3" y2="22.3" stroke="${ink}" stroke-width="4"/>` +
    `</svg>`
  );
}

export const PULSE_LOGO_DARK_BG_SVG = buildPulseLogoSvg('#FFFFFF');
export const PULSE_LOGO_LIGHT_BG_SVG = buildPulseLogoSvg('#000000');

export const PULSE_LOGO_DARK_BG_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  PULSE_LOGO_DARK_BG_SVG
)}`;
export const PULSE_LOGO_LIGHT_BG_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  PULSE_LOGO_LIGHT_BG_SVG
)}`;

export const MERCENTA_ASSETS = {
  logoDarkBg: '/assets/aistudio/Mercenta-Logo-Master-dark_TR_65e9cf88.png',
  logoLightBg: '/assets/aistudio/Mercenta-Logo-Master-light_TR_7a6ad35f.png',
  markWhiteTransparent: MERCENTA_TRANSPARENT_MARK_DATA_URI,
  pulseLogoDarkBg: PULSE_LOGO_DARK_BG_DATA_URI,
  pulseLogoLightBg: PULSE_LOGO_LIGHT_BG_DATA_URI,
} as const;

const THEME_STORAGE_KEY = 'pulse_mercenta_theme_mode';

export const mercentaCloudscapeTheme: Theme = {
  tokens: {
    colorBackgroundLayoutMain: {
      light: MERCENTA_BRAND_COLORS.lightSurface,
      dark: MERCENTA_BRAND_COLORS.black,
    },
    colorBackgroundContainerContent: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.darkSurface,
    },
    colorBackgroundContainerHeader: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.darkSurface,
    },
    colorBackgroundLayoutPanelContent: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.darkSurface,
    },
    colorBackgroundInputDefault: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.obsidian,
    },
    colorBackgroundInputDisabled: {
      light: MERCENTA_BRAND_COLORS.lightSurface,
      dark: MERCENTA_BRAND_COLORS.darkSurface,
    },
    colorTextHeadingDefault: {
      light: MERCENTA_BRAND_COLORS.black,
      dark: MERCENTA_BRAND_COLORS.white,
    },
    colorTextHeadingSecondary: {
      light: MERCENTA_BRAND_COLORS.lightMuted,
      dark: MERCENTA_BRAND_COLORS.darkMuted,
    },
    colorTextBodyDefault: {
      light: MERCENTA_BRAND_COLORS.black,
      dark: MERCENTA_BRAND_COLORS.white,
    },
    colorTextBodySecondary: {
      light: MERCENTA_BRAND_COLORS.lightMuted,
      dark: MERCENTA_BRAND_COLORS.darkMuted,
    },
    colorTextInputPlaceholder: {
      light: MERCENTA_BRAND_COLORS.lightMuted,
      dark: MERCENTA_BRAND_COLORS.darkMuted,
    },
    colorTextTopNavigationTitle: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.white,
    },
    colorBorderDividerDefault: {
      light: MERCENTA_BRAND_COLORS.lightBorder,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorBorderDividerSecondary: {
      light: MERCENTA_BRAND_COLORS.lightBorder,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorBorderInputDefault: {
      light: MERCENTA_BRAND_COLORS.lightBorder,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorBorderInputFocused: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorBorderItemFocused: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorBorderLayoutSideNavigation: {
      light: MERCENTA_BRAND_COLORS.lightBorder,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorBackgroundButtonPrimaryDefault: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorBackgroundButtonPrimaryHover: {
      light: MERCENTA_BRAND_COLORS.orangeHover,
      dark: MERCENTA_BRAND_COLORS.orangeDarkHover,
    },
    colorBackgroundButtonPrimaryActive: {
      light: MERCENTA_BRAND_COLORS.orangeActive,
      dark: MERCENTA_BRAND_COLORS.orangeDarkActive,
    },
    colorBorderButtonPrimaryDefault: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorBorderButtonPrimaryHover: {
      light: MERCENTA_BRAND_COLORS.orangeHover,
      dark: MERCENTA_BRAND_COLORS.orangeDarkHover,
    },
    colorBorderButtonPrimaryActive: {
      light: MERCENTA_BRAND_COLORS.orangeActive,
      dark: MERCENTA_BRAND_COLORS.orangeDarkActive,
    },
    colorTextButtonPrimaryDefault: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.black,
    },
    colorTextButtonPrimaryHover: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.black,
    },
    colorTextButtonPrimaryActive: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.black,
    },
    colorBackgroundButtonNormalDefault: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.darkSurface,
    },
    colorBackgroundButtonNormalHover: {
      light: MERCENTA_BRAND_COLORS.lightSurface,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorBorderButtonNormalDefault: {
      light: MERCENTA_BRAND_COLORS.lightBorder,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorBorderButtonNormalHover: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorTextButtonNormalDefault: {
      light: MERCENTA_BRAND_COLORS.black,
      dark: MERCENTA_BRAND_COLORS.white,
    },
    colorTextButtonNormalHover: {
      light: MERCENTA_BRAND_COLORS.black,
      dark: MERCENTA_BRAND_COLORS.white,
    },
    colorTextAccent: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorTextInteractiveDefault: {
      light: MERCENTA_BRAND_COLORS.black,
      dark: MERCENTA_BRAND_COLORS.white,
    },
    colorTextInteractiveHover: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorBackgroundControlChecked: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorBackgroundControlDefault: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.black,
    },
    colorBorderControlDefault: {
      light: MERCENTA_BRAND_COLORS.lightMuted,
      dark: MERCENTA_BRAND_COLORS.darkMuted,
    },
    colorBackgroundSegmentActive: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorBackgroundSegmentDefault: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.darkSurface,
    },
    colorBackgroundSegmentHover: {
      light: MERCENTA_BRAND_COLORS.lightSurface,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorBorderSegmentActive: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorBorderSegmentDefault: {
      light: MERCENTA_BRAND_COLORS.lightBorder,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorBorderSegmentDivider: {
      light: MERCENTA_BRAND_COLORS.lightBorder,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorTextSegmentActive: {
      light: MERCENTA_BRAND_COLORS.white,
      dark: MERCENTA_BRAND_COLORS.black,
    },
    colorTextSegmentDefault: {
      light: MERCENTA_BRAND_COLORS.black,
      dark: MERCENTA_BRAND_COLORS.white,
    },
    colorTextSegmentHover: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorBackgroundSideNavigationItemActive: {
      light: MERCENTA_BRAND_COLORS.lightSurface,
      dark: MERCENTA_BRAND_COLORS.darkBorder,
    },
    colorTextSideNavigationItemActive: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorTextSideNavigationItemDefault: {
      light: MERCENTA_BRAND_COLORS.black,
      dark: MERCENTA_BRAND_COLORS.white,
    },
    colorChartsPaletteCategorical1: {
      light: MERCENTA_BRAND_COLORS.orange,
      dark: MERCENTA_BRAND_COLORS.orange,
    },
    colorChartsPaletteCategorical2: {
      light: MERCENTA_BRAND_COLORS.black,
      dark: MERCENTA_BRAND_COLORS.white,
    },
    colorChartsPaletteCategorical3: {
      light: MERCENTA_BRAND_COLORS.lightMuted,
      dark: MERCENTA_BRAND_COLORS.darkMuted,
    },
    colorChartsPaletteCategorical4: {
      light: '#CC5500',
      dark: '#FF9A4D',
    },
  },
};

let resetActiveTheme: (() => void) | null = null;

export function getSavedThemeMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export function applyMercentaTheme(themeMode: ThemeMode): void {
  setThemeClass(GlobalTheme.VisualRefresh);
  applyDensity(Density.Compact);
  applyMode(themeMode === 'dark' ? Mode.Dark : Mode.Light);
  if (resetActiveTheme) {
    resetActiveTheme();
  }
  const result = applyTheme({ theme: mercentaCloudscapeTheme });
  resetActiveTheme = result.reset;
  document.documentElement.setAttribute('data-mercenta-theme', themeMode);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
  } catch {
    // Ignore storage errors
  }
}

export function applyDarkTopNavScope(element: Element | null): void {
  if (!element) return;
  applyMode(Mode.Dark, element);
  applyDensity(Density.Compact, element);
}
