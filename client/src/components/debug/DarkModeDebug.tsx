// 📁 FILE: src/components/debug/DarkModeDebug.tsx
'use client';

import { useEffect, useState } from 'react';

export function DarkModeDebug() {
  const [isDark, setIsDark] = useState(false);
  const [hasDarkClass, setHasDarkClass] = useState(false);

  useEffect(() => {
    const checkDarkMode = () => {
      const hasClass = document.documentElement.classList.contains('dark');
      setHasDarkClass(hasClass);
      setIsDark(hasClass);
    };

    checkDarkMode();

    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="fixed bottom-4 right-4 p-4 bg-white dark:bg-gray-800 border rounded-lg shadow-lg z-50">
      <h3 className="font-bold">Dark Mode Debug</h3>
      <div className="text-sm">
        <p>
          Has &quot;dark&quot; class:{' '}
          <span className={hasDarkClass ? 'text-green-600' : 'text-red-600'}>
            {hasDarkClass ? 'YES' : 'NO'}
          </span>
        </p>
        <p>
          State:{' '}
          <span className={isDark ? 'text-green-600' : 'text-red-600'}>
            {isDark ? 'DARK' : 'LIGHT'}
          </span>
        </p>
        <div className="mt-2">
          <button
            onClick={() => document.documentElement.classList.toggle('dark')}
            className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded text-xs"
          >
            Toggle Dark Mode
          </button>
        </div>
      </div>
    </div>
  );
}
