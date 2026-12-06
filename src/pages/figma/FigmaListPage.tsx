import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import FigmaCard from '@/components/figma/FigmaCard';
import { DUPLICATED_NAME_ERROR } from '@/components/figma/figmaLabels';
import FigmaLinkAddModal, {
  FIGMA_URL_ERROR,
} from '@/components/figma/FigmaLinkAddModal';
import PageTop from '@/components/layout/PageTop';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import CreateButton from '@/components/ui/CreateButton';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import { useFigmaLinks, useFigmaMutations } from '@/features/figma/hooks';
import { useMember } from '@/features/auth/member';
import { useCurrentProject } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { FIGMA_KIND } from '@/types/code';

import type { FigmaLink, FigmaLinkListResponse } from '@/features/figma/types';
import type { FigmaKind } from '@/types/code';

type KindFilter = FigmaKind | 'ALL';
type SortKey = 'LATEST' | 'OLDEST' | 'NAME';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'LATEST', label: '최근 추가순' },
  { value: 'OLDEST', label: '오래된순' },
  { value: 'NAME', label: '이름순' },
];

const sortLinks = (links: FigmaLink[], sort: SortKey) => {
  const sorted = [...links];
  if (sort === 'NAME') {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  } else if (sort === 'OLDEST') {
    sorted.reverse(); // 서버는 최근 추가순으로 줌
  }
  return sorted;
};

const KIND_FILTERS: {
  value: KindFilter;
  label: string;
  count: keyof FigmaLinkListResponse['counts'];
}[] = [
  { value: 'ALL', label: '전체', count: 'all' },
  { value: FIGMA_KIND.DESIGN, label: '디자인', count: 'design' },
  { value: FIGMA_KIND.PROTOTYPE, label: '프로토타입', count: 'prototype' },
  { value: FIGMA_KIND.FIGJAM, label: 'FigJam', count: 'figjam' },
];

// Figma 목록 (시안 A). 팀이 쓰는 피그마 파일 링크를 모아 두고 카드를 누르면 보기 화면
// 파일 이름 검색은 서버(FIG-02). 추가한 사람 · 종류 · 정렬은 받은 목록에서 (쪽 나눔이 없어 한 번에 다 받음)
const FigmaListPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { projectsQuery, project } = useCurrentProject();
  const projectId = project?.projectId;

  const { me } = useMember();
  const [kind, setKind] = useState<KindFilter>('ALL');
  const [sort, setSort] = useState<SortKey>('LATEST');
  // 추가한 사람: 'ALL' 또는 사용자 ID
  const [creator, setCreator] = useState('ALL');
  const [query, setQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [urlError, setUrlError] = useState('');
  const [nameError, setNameError] = useState('');

  // 입력이 멈추고 0.3초 뒤에 검색
  useEffect(() => {
    const timer = window.setTimeout(() => setKeyword(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const listQuery = useFigmaLinks(projectId, {
    keyword: keyword || undefined,
  });
  const allLinks = listQuery.data?.links;
  // 추가한 사람 목록: 나를 맨 앞에, 나머지는 이름순
  const creatorOptions = [
    { value: 'ALL', label: '추가한 사람: 전체' },
    ...[
      ...new Map(
        (allLinks ?? []).map((link) => [link.createdById, link.createdByName]),
      ),
    ]
      .sort(
        ([aId, aName], [bId, bName]) =>
          Number(bId === me.id) - Number(aId === me.id) ||
          aName.localeCompare(bName, 'ko'),
      )
      .map(([id, name]) => ({
        value: String(id),
        label: `추가한 사람: ${id === me.id ? `${name} (나)` : name}`,
      })),
  ];
  const byCreator = allLinks?.filter(
    (link) => creator === 'ALL' || String(link.createdById) === creator,
  );
  const counts = byCreator && {
    all: byCreator.length,
    design: byCreator.filter((link) => link.kind === 'DESIGN').length,
    prototype: byCreator.filter((link) => link.kind === 'PROTOTYPE').length,
    figjam: byCreator.filter((link) => link.kind === 'FIGJAM').length,
  };
  const shownLinks =
    byCreator &&
    sortLinks(
      byCreator.filter((link) => kind === 'ALL' || link.kind === kind),
      sort,
    );
  const list = listQuery.data;
  const { createLink } = useFigmaMutations(projectId);

  const openAdd = () => {
    setUrlError('');
    setNameError('');
    setIsAddOpen(true);
  };

  const handleAdd = async (body: { url: string; name?: string }) => {
    setUrlError('');
    setNameError('');
    try {
      const { figmaLinkId } = await createLink.mutateAsync(body);
      setIsAddOpen(false);
      showToast({
        message: '링크를 추가했어요',
        action: {
          label: '보기',
          onClick: () => navigate(`/figma/${figmaLinkId}`),
        },
      });
    } catch (error) {
      if (isApiError(error, 'FIGMA_409_DUPLICATED_NAME')) {
        setNameError(DUPLICATED_NAME_ERROR);
      } else if (isApiError(error, 'FIGMA_409_DUPLICATED')) {
        setUrlError('이미 추가한 링크예요');
      } else if (isApiError(error, 'FIGMA_400_INVALID_URL')) {
        setUrlError(FIGMA_URL_ERROR);
      } else {
        showApiError(error);
      }
    }
  };

  if (projectsQuery.isError && !project) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {getErrorMessage(projectsQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void projectsQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  const emptyMessage = keyword
    ? `'${keyword}'에 맞는 파일이 없어요`
    : kind !== 'ALL' || creator !== 'ALL'
      ? '조건에 맞는 파일이 없어요'
      : '아직 추가한 피그마 링크가 없어요';

  return (
    <div className="flex flex-col gap-6">
      <PageTop gap={6}>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            Figma
          </h1>
          <CreateButton disabled={projectId === undefined} onClick={openAdd}>
            링크 추가
          </CreateButton>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="종류" className="flex gap-1.5">
            {KIND_FILTERS.map((filter) => {
              const isSelected = kind === filter.value;
              const count = counts?.[filter.count];
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setKind(filter.value)}
                  className={cn(
                    'h-8 cursor-pointer rounded-full border px-3 text-[13px] leading-normal font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                    isSelected
                      ? 'border-dark bg-dark text-white'
                      : 'border-line bg-surface text-fg hover:bg-secondary',
                  )}
                >
                  {filter.label}
                  {count !== undefined && ` ${count}`}
                </button>
              );
            })}
          </div>
          <span className="flex-1" />
          <Select
            aria-label="정렬"
            variant="filter"
            value={sort}
            options={SORT_OPTIONS}
            onChange={(value) => setSort(value as SortKey)}
          />
          <Select
            aria-label="추가한 사람"
            variant="filter"
            value={creator}
            options={creatorOptions}
            onChange={setCreator}
          />
          <input
            type="search"
            aria-label="파일 이름 검색"
            placeholder="파일 이름으로 찾기"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-9 w-[240px] rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-sub focus:border-primary"
          />
        </div>
      </PageTop>

      {listQuery.isError && !list ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-sm text-fg-sub">
            {getErrorMessage(listQuery.error)}
          </p>
          <Button variant="outline" onClick={() => void listQuery.refetch()}>
            다시 시도
          </Button>
        </div>
      ) : (
        list &&
        (!shownLinks || shownLinks.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center leading-normal">
            <p className="text-sm text-fg-sub">{emptyMessage}</p>
            {!keyword && kind === 'ALL' && creator === 'ALL' && (
              <Button variant="outline" size="sm" onClick={openAdd}>
                링크 추가
              </Button>
            )}
          </div>
        ) : (
          <div
            aria-busy={listQuery.isPlaceholderData}
            className={cn(
              'grid grid-cols-3 gap-4 transition-opacity',
              listQuery.isPlaceholderData && 'opacity-60',
            )}
          >
            {shownLinks.map((link) => (
              <FigmaCard key={link.figmaLinkId} link={link} />
            ))}
          </div>
        ))
      )}
      {!projectsQuery.isPending && projectId === undefined && (
        <p className="py-16 text-center text-sm leading-normal text-fg-sub">
          프로젝트를 만들면 피그마 링크를 모아 둘 수 있어요
        </p>
      )}

      {isAddOpen && (
        <FigmaLinkAddModal
          projectId={projectId}
          isSubmitting={createLink.isPending}
          urlError={urlError}
          nameError={nameError}
          onClose={() => setIsAddOpen(false)}
          onSubmit={(body) => void handleAdd(body)}
        />
      )}
    </div>
  );
};

export default FigmaListPage;
