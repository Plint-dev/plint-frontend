import { useSearchParams } from 'react-router';

import type { AdminListSearch } from '@/features/admin/types';

// 운영 콘솔 목록의 쪽 · 검색 조건을 주소에 남김 (새로고침 · 뒤로 가기에도 그대로)
// 조건을 바꾸면 1쪽으로
const useAdminListParams = () => {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const search: AdminListSearch = {
    keyword: params.get('q') ?? '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
  };

  // 값이 빈 문자열 · null이면 주소에서 지움
  const update = (changes: Record<string, string | null>, keepPage = false) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) => {
          if (value) next.set(key, value);
          else next.delete(key);
        });
        if (!keepPage) next.delete('page');
        return next;
      },
      { replace: true },
    );

  return {
    page,
    search,
    get: (key: string) => params.get(key),
    setPage: (next: number) =>
      update({ page: next > 1 ? String(next) : null }, true),
    setKeyword: (keyword: string) => update({ q: keyword.trim() }),
    setPeriod: (from: string, to: string) => update({ from, to }),
    set: (key: string, value: string | null) => update({ [key]: value }),
    // 검색어 · 기간 · 다른 거르기를 모두 지움 (정렬은 남김)
    clear: (keys: string[]) =>
      update(
        Object.fromEntries(['q', 'from', 'to', ...keys].map((k) => [k, null])),
      ),
    hasSearch: Boolean(search.keyword || search.from || search.to),
  };
};

export default useAdminListParams;
