import { create } from 'zustand';

// 화면 테마. 사람마다 고르고 이 브라우저에만 저장
export type Theme = 'light' | 'dark' | 'system';

// index.html의 첫 화면 스크립트와 같은 이름
const STORAGE_KEY = 'plint.theme';
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

const readTheme = (): Theme => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'dark' || saved === 'system' ? saved : 'light';
  } catch {
    return 'light';
  }
};

const applyTheme = (theme: Theme) => {
  const isDark = theme === 'dark' || (theme === 'system' && darkQuery.matches);
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
};

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>()((set) => ({
  theme: readTheme(),
  setTheme: (theme) => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // 저장하지 못해도 지금 화면에는 적용
    }
    applyTheme(theme);
    set({ theme });
  },
}));

// 앱을 열 때 한 번: 테마를 적용하고, 기기 설정 · 다른 탭에서 바뀐 테마를 따라감
export const initTheme = () => {
  applyTheme(useThemeStore.getState().theme);
  darkQuery.addEventListener('change', () =>
    applyTheme(useThemeStore.getState().theme),
  );
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    const theme = readTheme();
    applyTheme(theme);
    useThemeStore.setState({ theme });
  });
};
