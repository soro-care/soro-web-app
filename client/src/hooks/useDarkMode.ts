'use client';
import { useTheme } from './useTheme';
export function useDarkMode() {
  const { theme, mounted } = useTheme();
  return { isDarkMode: theme === 'dark', mounted };
}
