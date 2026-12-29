import React, { createContext, useContext, useState, useEffect } from 'react';

export const DCARE_THEMES = [
  {
    id: 'white',
    name: 'Pure White',
    tagline: 'Clean Monochrome Light',
    mode: 'light',
    swatches: ['#FAFAFA', '#FFFFFF', '#09090B']
  },
  {
    id: 'black',
    name: 'Pitch Black',
    tagline: 'Sleek Monochrome Dark',
    mode: 'dark',
    swatches: ['#09090B', '#141417', '#FAFAFA']
  },
  {
    id: 'obsidian',
    name: 'Midnight Blue',
    tagline: 'Executive Slate Dark',
    mode: 'dark',
    swatches: ['#070B14', '#152038', '#2563EB']
  },
  {
    id: 'emerald',
    name: 'Emerald',
    tagline: 'Deep Forest Dark',
    mode: 'dark',
    swatches: ['#050D0B', '#0D1F1B', '#10B981']
  }
];

const LEGACY_MAP = {
  'yrp-light': 'white',
  daylight: 'white',
  'yrp-dark': 'black',
  copper: 'black',
  aurora: 'obsidian'
};

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem('dcare_theme');
    const mapped = LEGACY_MAP[saved] || saved;
    return DCARE_THEMES.some((t) => t.id === mapped) ? mapped : 'white';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('dcare_theme', theme);
  }, [theme]);

  const activeTheme = DCARE_THEMES.find((t) => t.id === theme) || DCARE_THEMES[0];

  const setTheme = (id) => {
    const resolved = LEGACY_MAP[id] || id;
    if (DCARE_THEMES.some((t) => t.id === resolved)) {
      setThemeState(resolved);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        activeTheme,
        themes: DCARE_THEMES,
        setTheme,
        isLight: activeTheme.mode === 'light'
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
};
