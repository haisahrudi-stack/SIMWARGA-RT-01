import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
export type FontSizeScale = 'normal' | 'large' | 'xlarge';

interface PreferencesContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  fontScale: FontSizeScale;
  increaseFont: () => void;
  decreaseFont: () => void;
  fontScaleLabel: string;
}

const FONT_PX_MAP: Record<FontSizeScale, string> = {
  normal: '16px',
  large: '18px',
  xlarge: '20px',
};

const FONT_LABEL_MAP: Record<FontSizeScale, string> = {
  normal: 'Standar',
  large: 'Besar',
  xlarge: 'Sangat Besar',
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem('siwarga_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [fontScale, setFontScale] = useState<FontSizeScale>(() => {
    if (typeof window === 'undefined') return 'normal';
    const saved = window.localStorage.getItem('siwarga_font_size');
    if (saved === 'large' || saved === 'xlarge') return saved;
    return 'normal';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('siwarga_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.fontSize = FONT_PX_MAP[fontScale];
    window.localStorage.setItem('siwarga_font_size', fontScale);
  }, [fontScale]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const increaseFont = () => {
    setFontScale((prev) =>
      prev === 'normal' ? 'large' : prev === 'large' ? 'xlarge' : 'xlarge'
    );
  };

  const decreaseFont = () => {
    setFontScale((prev) =>
      prev === 'xlarge' ? 'large' : prev === 'large' ? 'normal' : 'normal'
    );
  };

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        toggleTheme,
        fontScale,
        increaseFont,
        decreaseFont,
        fontScaleLabel: FONT_LABEL_MAP[fontScale],
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
};

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used inside PreferencesProvider');
  }
  return ctx;
}
