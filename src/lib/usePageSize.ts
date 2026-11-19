import { useState } from 'react';

// 목록 한 쪽에 보여 줄 개수. 화면마다 따로 기억 (저장이 막힌 브라우저 · 다른 값이면 기본값)
export const PAGE_SIZE_OPTIONS = [20, 30, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];
const DEFAULT_PAGE_SIZE: PageSize = 20;

const storageKey = (screen: string) => `plint:page-size:${screen}`;

const readPageSize = (screen: string): PageSize => {
  try {
    const saved = Number(localStorage.getItem(storageKey(screen)));
    return (
      PAGE_SIZE_OPTIONS.find((size) => size === saved) ?? DEFAULT_PAGE_SIZE
    );
  } catch {
    return DEFAULT_PAGE_SIZE;
  }
};

export const usePageSize = (screen: string) => {
  const [pageSize, setPageSizeState] = useState<PageSize>(() =>
    readPageSize(screen),
  );
  const setPageSize = (size: PageSize) => {
    setPageSizeState(size);
    try {
      localStorage.setItem(storageKey(screen), String(size));
    } catch {
      // 저장이 막혀도 이번 화면에서는 바뀐 값으로
    }
  };
  return [pageSize, setPageSize] as const;
};
