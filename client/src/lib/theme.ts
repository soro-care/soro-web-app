// Primary brand colors
export const PRIMARY_COLORS = {
  primary: '#0759a9',
  primaryDark: '#064b90',
  primaryLight: '#e7f1fb',
  accent: '#89d4d0',
  accentDark: '#6bb8b4',
};

// Background colors for light/dark modes
export const BACKGROUNDS = {
  light: {
    primary: '#f6f8fc',
    secondary: '#f6f8fc',
    tertiary: '#e7f1fb',
    card: '#FFFFFF',
  },
  dark: {
    primary: '#0f1b2c',
    secondary: '#16253b',
    tertiary: '#203b58',
    card: '#16253b',
  },
};

// Text colors
export const TEXT_COLORS = {
  light: {
    primary: '#0f1b2c',
    secondary: '#000000',
    tertiary: '#52667c',
    muted: '#52667c',
  },
  dark: {
    primary: '#edf5ff',
    secondary: '#edf5ff',
    tertiary: '#b2c4d9',
    muted: '#b2c4d9',
  },
};

// Gradient configurations
export const GRADIENTS = {
  soroCard: {
    light: 'linear-gradient(135deg, #102e52 0%, #0759a9 100%)',
    dark: 'linear-gradient(135deg, #102e52 0%, #0f1b2c 100%)',
  },
  hero: {
    light: 'linear-gradient(to bottom, #e7f1fb 0%, #f6f8fc 100%)',
    dark: 'linear-gradient(to bottom, #16253b 0%, #203b58 100%)',
  },
  navbar: {
    light: 'transparent',
    dark: 'linear-gradient(to bottom, #16253b 0%, #203b58 100%)',
  },
};

// Button styles
export const BUTTON_STYLES = {
  primary: {
    background: '#0759a9',
    hoverBackground: '#064b90',
    text: '#FFFFFF',
    border: 'none',
  },
  outline: {
    background: 'transparent',
    hoverBackground: 'rgba(48, 69, 157, 0.1)',
    text: '#0759a9',
    border: '1px solid #0759a9',
  },
};

// Utility function to get theme values
export const getThemeValue = <T>(isDarkMode: boolean, lightValue: T, darkValue: T) => {
  return isDarkMode ? darkValue : lightValue;
};
