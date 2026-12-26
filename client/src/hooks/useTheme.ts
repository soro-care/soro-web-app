'use client';
import { useTheme as useNextTheme } from 'next-themes';
import { useMounted } from './useMounted';
export function useTheme() {
  const { resolvedTheme, setTheme } = useNextTheme();
  const mounted = useMounted();
  const theme = mounted && resolvedTheme === 'dark' ? 'dark' : 'light';
  return {
    theme,
    mounted,
    toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
    setLightTheme: () => setTheme('light'),
    setDarkTheme: () => setTheme('dark'),
  };
}
