import { DEFAULT_GROUP_COLORS, type ColorGroup } from '@capitalloop/shared';

export type ThemeMode = 'dark' | 'light';
export type VipThemePresetId = 'royal-gold' | 'cyber-neon' | 'emerald-vault';

export interface ThemeConfig {
  mode: ThemeMode;
  presetId?: string;
  mainBg: string;
  surfaceBg: string;
  boardBg: string;
  accentColor: string;
  buttonColor: string;
  groupColors: Record<ColorGroup, string>;
}

export interface VipThemePreset {
  id: VipThemePresetId;
  name: string;
  tagline: string;
  swatches: [string, string, string];
  config: ThemeConfig;
}

export const DARK_THEME_PRESET: ThemeConfig = {
  mode: 'dark',
  presetId: 'default-dark',
  mainBg: '#0E122B',
  surfaceBg: '#151A3A',
  boardBg: '#121632',
  accentColor: '#8B5CF6',
  buttonColor: '#7C3AED',
  groupColors: { ...DEFAULT_GROUP_COLORS },
};

export const LIGHT_THEME_PRESET: ThemeConfig = {
  mode: 'light',
  presetId: 'default-light',
  mainBg: '#F4EDE3',
  surfaceBg: '#FFFFFF',
  boardBg: '#FFFFFF',
  accentColor: '#6D28D9',
  buttonColor: '#6D28D9',
  groupColors: { ...DEFAULT_GROUP_COLORS },
};

export const VIP_THEME_PRESETS: readonly VipThemePreset[] = [
  {
    id: 'royal-gold',
    name: 'Royal Gold',
    tagline: 'Obsidian vault, molten gold accents & prestige deeds',
    swatches: ['#141022', '#F59E0B', '#FDE047'],
    config: {
      mode: 'dark',
      presetId: 'royal-gold',
      mainBg: '#141022',
      surfaceBg: '#1D1730',
      boardBg: '#171229',
      accentColor: '#F59E0B',
      buttonColor: '#CA8A04',
      groupColors: {
        brown: '#B47B44',
        lightBlue: '#38BDF8',
        pink: '#F472B6',
        orange: '#FB923C',
        red: '#F43F5E',
        yellow: '#FACC15',
        green: '#34D399',
        darkBlue: '#818CF8',
      },
    },
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    tagline: 'Midnight violet, electric cyan glow & vivid neon sets',
    swatches: ['#090B1E', '#06B6D4', '#E879F9'],
    config: {
      mode: 'dark',
      presetId: 'cyber-neon',
      mainBg: '#090B1E',
      surfaceBg: '#121636',
      boardBg: '#0D1029',
      accentColor: '#06B6D4',
      buttonColor: '#0891B2',
      groupColors: {
        brown: '#C084FC',
        lightBlue: '#22D3EE',
        pink: '#F43F9E',
        orange: '#FF7849',
        red: '#FF3366',
        yellow: '#FDE047',
        green: '#2DD4BF',
        darkBlue: '#60A5FA',
      },
    },
  },
  {
    id: 'emerald-vault',
    name: 'Emerald Vault',
    tagline: 'Deep banker emerald, jewel tones & crisp mint highlights',
    swatches: ['#0A1A16', '#10B981', '#FBBF24'],
    config: {
      mode: 'dark',
      presetId: 'emerald-vault',
      mainBg: '#0A1A16',
      surfaceBg: '#112721',
      boardBg: '#0D201B',
      accentColor: '#10B981',
      buttonColor: '#059669',
      groupColors: {
        brown: '#A97142',
        lightBlue: '#5EEAD4',
        pink: '#EC4899',
        orange: '#F97316',
        red: '#EF4444',
        yellow: '#FBBF24',
        green: '#22C55E',
        darkBlue: '#38BDF8',
      },
    },
  },
];
