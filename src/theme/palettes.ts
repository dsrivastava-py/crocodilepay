import { CardSkinId, ThemeId } from '../types';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  canvas: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  primaryText: string;
  warning: string;
  ink: string;
  mutedInk: string;
  alert: string;
  fortunerWhite: string;
  daggerObsidian: string;
  mudTrack: string;
  isDark: boolean;
}

export const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  swamp_mint: {
    id: 'swamp_mint',
    name: 'Classic Swamp Mint',
    canvas: '#EBF7EE',
    surface: '#FFFFFF',
    surfaceAlt: '#D8F1DF',
    primary: '#2ECC71',
    primaryText: '#14241B',
    warning: '#F1C40F',
    ink: '#14241B',
    mutedInk: '#4A6355',
    alert: '#FF5E57',
    fortunerWhite: '#F8FAF9',
    daggerObsidian: '#0F1419',
    mudTrack: '#7D5A3B',
    isDark: false,
  },
  midnight_bayou: {
    id: 'midnight_bayou',
    name: 'Midnight Bayou',
    canvas: '#0F1713',
    surface: '#1A2821',
    surfaceAlt: '#24382E',
    primary: '#39E58C',
    primaryText: '#0F1713',
    warning: '#F39C12',
    ink: '#EBF7EE',
    mutedInk: '#9BB5A6',
    alert: '#FF6B6B',
    fortunerWhite: '#F8FAF9',
    daggerObsidian: '#0F1419',
    mudTrack: '#5C4028',
    isDark: true,
  },
  fortuner_sand: {
    id: 'fortuner_sand',
    name: 'Fortuner Off-Road Sand',
    canvas: '#F7F1E3',
    surface: '#FFFDF9',
    surfaceAlt: '#EFE5CE',
    primary: '#E67E22',
    primaryText: '#FFFFFF',
    warning: '#F1C40F',
    ink: '#2C221E',
    mutedInk: '#6E5D54',
    alert: '#E74C3C',
    fortunerWhite: '#F8FAF9',
    daggerObsidian: '#0F1419',
    mudTrack: '#8B623D',
    isDark: false,
  },
};

export interface CardSkinConfig {
  id: CardSkinId;
  name: string;
  gradient: [string, string, string];
  accent: string;
  textColor: string;
  badgeBg: string;
}

export const CARD_SKINS: Record<CardSkinId, CardSkinConfig> = {
  dagger_obsidian: {
    id: 'dagger_obsidian',
    name: 'Dagger Obsidian',
    gradient: ['#0F1419', '#1B2836', '#0A0E12'],
    accent: '#2ECC71',
    textColor: '#F8FAF9',
    badgeBg: '#2ECC71',
  },
  swamp_emerald: {
    id: 'swamp_emerald',
    name: 'Swamp Emerald',
    gradient: ['#103A24', '#1E6B42', '#0D291A'],
    accent: '#F1C40F',
    textColor: '#EBF7EE',
    badgeBg: '#F1C40F',
  },
  mud_gold: {
    id: 'mud_gold',
    name: 'Off-Road Gold',
    gradient: ['#3B2B14', '#7A5922', '#261B0C'],
    accent: '#F1C40F',
    textColor: '#FFFDF9',
    badgeBg: '#2ECC71',
  },
};

export const NEO_STYLE = {
  borderWidth: 2.5,
  radius: 20,
  pillRadius: 999,
  shadowOffset: 4,
};

export const FONTS = {
  display: 'Fredoka_700Bold',
  displaySemi: 'Fredoka_600SemiBold',
  body: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
  bodyExtra: 'PlusJakartaSans_800ExtraBold',
};
