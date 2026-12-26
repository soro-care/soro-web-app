'use client';

import { BUTTON_STYLES } from '@/lib/theme';
import { ButtonHTMLAttributes, ReactNode } from 'react';

interface ThemeButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline';
  children: ReactNode;
  fullWidth?: boolean;
  icon?: ReactNode;
}

export function ThemeButton({
  variant = 'primary',
  children,
  fullWidth = false,
  icon,
  className = '',
  ...props
}: ThemeButtonProps) {
  const style = BUTTON_STYLES[variant];

  return (
    <button
      className={`
        rounded-full font-medium transition-all duration-300 
        hover:scale-[1.02] active:scale-[0.98]
        flex items-center justify-center gap-2
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      style={{
        background: style.background,
        color: style.text,
        border: style.border,
        padding: '10px 24px',
      }}
      onMouseEnter={(e) => {
        if (variant === 'primary') {
          e.currentTarget.style.background = style.hoverBackground;
        } else {
          e.currentTarget.style.background = style.hoverBackground;
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = style.background;
      }}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
