import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import RequirementDetailPanel from '@/components/requirement/RequirementDetailPanel';
import RequirementFilters from '@/components/requirement/RequirementFilters';
import RequirementTable from '@/components/requirement/RequirementTable';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import PageSizeSelect from '@/components/ui/PageSizeSelect';
import Pagination from '@/components/ui/Pagination';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import PageTop from '@/components/layout/PageTop';
import { FILTER_CHIP_CLASS, filterChipClass } from '@/components/ui/filterChip';
import CreateButton from '@/components/ui/CreateButton';
import { useMember } from '@/features/auth/member';
import { useVersionSections, useVersions } from '@/features/document/hooks';
import {
  requirementKeys,
  useRequirement,
  useRequirements,
  useUpdatePriority,
} from '@/features/requirement/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import { cn } from '@/lib/cn';
import { scrollPageTop } from '@/lib/scrollPageTop';
import { usePageSize } from '@/lib/usePageSize';
import { getErrorMessage } from '@/lib/apiError';
import {
  canAddRequirement,
  canChangeRequirementPriority,
} from '@/lib/permission';
import { FIELD, FIELD_LABEL } from '@/types/code';

import type {
  FilterKind,
  RequirementFilterValues,
} from '@/components/requirement/requirementLabels';
import type {
  RequirementChange,
  RequirementListItem,
  RequirementListParams,
  RequirementListResponse,
  RequirementPriority,
  RequirementSort,
} from '@/features/requirement/types';
import type { Field } from '@/types/code';

type SortKey = 'RECENT' | 'DOCUMENT' | 'ISSUE';

const SORT_LABEL: Record<SortKey, string> = {
  RECENT: '최근 변경순',
  DOCUMENT: '문서 순',
  ISSUE: '이슈 많은 순',
};

const SORT_PARAM: Record<SortKey, RequirementSort> = {
  RECENT: 'recentChange',
  DOCUMENT: 'docOrder',
  ISSUE: 'issueCount',
};

// 검색어는 입력을 멈추고 잠시 뒤에 보냄 (글자마다 요청하지 않게)
const SEARCH_DELAY_MS = 300;

const useDebouncedValue = <T,>(value: T, delayMs: number) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
};

// 08 요구사항: 표 + 상세 패널 (08a), 필터 추가 (08b · 08d), 우선순위 고르기 (08c),
// 검색 결과 없음 (08e). 기획 직무 전용 (메뉴에서 나뉨). 거르기 · 정렬 · 페이지는 서버(REQ-01)
// 프로젝트를 바꾸면 검색어 · 필터 · 페이지를 처음부터 (key로 새로 그림)
const RequirementListPage = () => {
  const { projectsQuery, project } = useCurrentProject();

  if (projectsQuery.isPending) return null;
  if (projectsQuery.isError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm text-fg-sub">
          {getErrorMessage(projectsQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void projectsQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }
  // 프로젝트가 없거나 기획서 없이 만든 프로젝트
  if (!project?.latestVersion) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center leading-normal">
        <p className="text-base font-semibold">아직 요구사항이 없어요</p>
        <p className="text-[13px] text-fg-sub">
          기획서를 올리면 AI가 요구사항을 뽑아 드려요
        </p>
      </div>
    );
  }
  return (
    <RequirementListContent
      key={project.projectId}
      projectId={project.projectId}
    />
  );
};

const RequirementListContent = ({ projectId }: { projectId: number }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showApiError = useApiErrorToast();
  const { jobs, isAdmin } = useMember().team;
  const viewer = { jobs, isAdmin };

  const [query, setQuery] = useState('');
  const [field, setField] = useState<Field | 'ALL'>('ALL');
  const [section, setSection] = useState<string | null>(null);
  const [filters, setFilters] = useState<RequirementFilterValues>({});
  const [sort, setSort] = useState<SortKey>('RECENT');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePageSize('requirements');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // 사용자가 상세 패널을 닫았으면 페이지 · 개수 · 조건이 바뀌어도 닫힌 채로 (목록에서 다시 누르면 열림)
  const [isPanelClosed, setIsPanelClosed] = useState(false);
  const searchQuery = useDebouncedValue(query.trim(), SEARCH_DELAY_MS);
  // 검색어는 실제로 보낼 때(입력을 멈춘 뒤) 첫 페이지로 (글자마다 이전 검색어로 한 번 더 부르지 않게)
  const [lastSearch, setLastSearch] = useState(searchQuery);
  if (searchQuery !== lastSearch) {
    setLastSearch(searchQuery);
    setPage(1);
    setSelectedId(null);
  }

  const params: RequirementListParams = {
    q: searchQuery || undefined,
    field: field === 'ALL' ? undefined : field,
    section: section ?? undefined,
    // 같은 종류의 여러 값은 change=A&change=B (api의 paramsSerializer)
    change: filters.CHANGE?.length
      ? (filters.CHANGE as RequirementChange[])
      : undefined,
    priority: filters.PRIORITY?.length
      ? (filters.PRIORITY as RequirementPriority[])
      : undefined,
    sort: SORT_PARAM[sort],
    page,
    size: pageSize,
  };
  const listQuery = useRequirements(projectId, params);
  const updatePriority = useUpdatePriority(projectId);

  // 섹션 목록은 최신 버전 원문의 최상위 섹션 제목
  const versionsQuery = useVersions(projectId);
  const latestVersionId =
    versionsQuery.data?.find((version) => version.latest)?.versionId ?? null;
  const sections = useVersionSections(latestVersionId).data ?? [];

  const list = listQuery.data;
  const items = list?.items ?? [];
  const totalPages = Math.max(1, list?.totalPages ?? 1);
  // 우선순위를 바꿔 마지막 페이지가 비면 남은 마지막 페이지로 (빈 페이지에 갇히지 않게)
  if (list && list.page === page && page > totalPages) {
    setPage(totalPages);
  }
  // 고른 요구사항이 목록에서 빠지면(필터 · 페이지) 지금 페이지 첫 요구사항을 보여 줌 (패널을 닫았으면 없음)
  const selected = isPanelClosed
    ? undefined
    : (items.find((item) => item.requirementId === selectedId) ?? items[0]);
  const isPanelOpen = Boolean(selected);

  const closePanel = () => {
    setIsPanelClosed(true);
    setSelectedId(null);
  };
  const openRequirement = (requirementId: number) => {
    setSelectedId(requirementId);
    setIsPanelClosed(false);
  };

  // Esc로 패널 닫기. 열린 창 · 펼친 목록이 있으면 그쪽이 먼저 닫히게 둠
  useEffect(() => {
    if (!isPanelOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector('dialog[open], [aria-expanded="true"]')) {
        return;
      }
      setIsPanelClosed(true);
      setSelectedId(null);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isPanelOpen]);
  const detailQuery = useRequirement(selected?.requirementId);
  const detail =
    detailQuery.data?.requirementId === selected?.requirementId
      ? detailQuery.data
      : undefined;

  // 조건이 바뀌면 첫 페이지 · 첫 요구사항부터, 본문 맨 위로
  const resetPosition = () => {
    setPage(1);
    setSelectedId(null);
    scrollPageTop();
  };

  const handleFilterChange = (kind: FilterKind, values: string[]) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (values.length > 0) next[kind] = values;
      else delete next[kind];
      return next;
    });
    resetPosition();
  };

  const clearFilters = () => {
    setField('ALL');
    setSection(null);
    setFilters({});
    resetPosition();
  };

  // 바꾼 뒤 우선순위 필터에서 빠지면 같은 자리의 다음 요구사항을 보여 줌 (08d)
  const handlePriorityChange = (
    target: RequirementListItem,
    priority: RequirementPriority,
  ) => {
    if (updatePriority.isPending) return;
    const index = items.findIndex(
      (item) => item.requirementId === target.requirementId,
    );
    updatePriority.mutate(
      { requirementId: target.requirementId, priority },
      {
        // 목록을 다시 불러온 뒤에 불림
        onSuccess: () => {
          const fresh = queryClient.getQueryData<RequirementListResponse>(
            requirementKeys.list(projectId, params),
          );
          if (
            !fresh ||
            fresh.items.some(
              (item) => item.requirementId === target.requirementId,
            )
          ) {
            return;
          }
          const next =
            fresh.items[Math.min(index, fresh.items.length - 1)] ?? null;
          setSelectedId(next?.requirementId ?? null);
        },
        onError: showApiError,
      },
    );
  };

  const emptyState =
    list?.emptyReason === 'FILTER' ? (
      <div className="flex flex-col items-center gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          고른 조건에 맞는 요구사항이 없어요
        </p>
        <Button variant="outline" size="sm" onClick={clearFilters}>
          필터 초기화
        </Button>
      </div>
    ) : list?.emptyReason === 'SEARCH' ? (
      <div className="flex flex-col items-center gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          &apos;{searchQuery}&apos;에 맞는 요구사항이 없어요
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setQuery('');
            resetPosition();
          }}
        >
          검색 지우기
        </Button>
      </div>
    ) : (
      <div className="flex flex-col items-center gap-1 py-16 text-center leading-normal">
        <p className="text-sm font-semibold">아직 요구사항이 없어요</p>
        <p className="text-[13px] text-fg-sub">
          기획서 AI 분석이 끝나면 여기에 보여요
        </p>
      </div>
    );

  return (
    // 오른쪽 패널을 화면 끝까지 붙이려고 레이아웃 여백을 상쇄
    <div className="-mx-8 -my-10 flex min-h-[calc(100vh-3.5rem)]">
      <div className="flex min-w-0 flex-1 flex-col gap-5 px-8 py-10">
        <PageTop>
          <div className="flex items-center justify-between">
            <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
              요구사항
            </h1>
            {canAddRequirement(viewer) && (
              // 요구사항은 원문에서 문장을 골라 추가함 (04e)
              <CreateButton onClick={() => navigate('/documents/review')}>
                요구사항 추가
              </CreateButton>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Dropdown
              triggerLabel={`분야, 현재 ${field === 'ALL' ? '전체' : FIELD_LABEL[field]}`}
              triggerClassName={filterChipClass(field !== 'ALL')}
              trigger={
                <>
                  {/* 고르기 전에는 '분야'만, 고르면 섹션처럼 '분야: 정책' */}
                  {field === 'ALL' ? '분야' : `분야: ${FIELD_LABEL[field]}`}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              {(['ALL', ...Object.values(FIELD)] as const).map((value) => (
                <DropdownItem
                  key={value}
                  isSelected={field === value}
                  onClick={() => {
                    setField(value);
                    resetPosition();
                  }}
                >
                  {value === 'ALL' ? '전체' : FIELD_LABEL[value]}
                </DropdownItem>
              ))}
            </Dropdown>
            {/* 정렬은 분야 바로 뒤, 값만 (예: ID 순) */}
            <Dropdown
              triggerLabel={`정렬, 현재 ${SORT_LABEL[sort]}`}
              triggerClassName={FILTER_CHIP_CLASS}
              trigger={
                <>
                  {SORT_LABEL[sort]}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              {(Object.keys(SORT_LABEL) as SortKey[]).map((value) => (
                <DropdownItem
                  key={value}
                  isSelected={sort === value}
                  onClick={() => {
                    setSort(value);
                    resetPosition();
                  }}
                >
                  {SORT_LABEL[value]}
                </DropdownItem>
              ))}
            </Dropdown>
            <Dropdown
              triggerLabel={`섹션, 현재 ${section ?? '전체'}`}
              triggerClassName={filterChipClass(section !== null)}
              trigger={
                <>
                  {section ? `섹션: ${section}` : '섹션'}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              {[null, ...sections].map((value) => (
                <DropdownItem
                  key={value ?? 'ALL'}
                  isSelected={section === value}
                  onClick={() => {
                    setSection(value);
                    resetPosition();
                  }}
                >
                  {value ?? '전체'}
                </DropdownItem>
              ))}
            </Dropdown>
            <RequirementFilters
              values={filters}
              onChange={handleFilterChange}
            />
            {/* 필터 다음 검색 (남는 폭을 채움, 최소 320px) */}
            <input
              type="search"
              aria-label="요구사항 검색"
              placeholder="문장, R-번호 검색"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-10 min-w-[320px] flex-1 rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-sub focus:border-primary"
            />
            {/* 한 쪽 개수는 필터 줄 오른쪽 끝 */}
            <PageSizeSelect
              value={pageSize}
              onChange={(size) => {
                setPageSize(size);
                resetPosition();
              }}
            />
          </div>
        </PageTop>

        {listQuery.isError ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-fg-sub">
              {getErrorMessage(listQuery.error)}
            </p>
            <Button variant="outline" onClick={() => void listQuery.refetch()}>
              다시 시도
            </Button>
          </div>
        ) : (
          list && (
            // 새 쪽을 받는 동안 이전 목록을 살짝 흐리게 (keepPreviousData)
            <div
              aria-busy={listQuery.isPlaceholderData}
              className={cn(
                'transition-opacity',
                listQuery.isPlaceholderData && 'opacity-60',
              )}
            >
              <RequirementTable
                requirements={items}
                selectedId={selected?.requirementId ?? null}
                onSelect={openRequirement}
                empty={items.length === 0 ? emptyState : undefined}
              />
            </div>
          )
        )}
        <Pagination
          page={Math.min(page, totalPages)}
          totalPages={totalPages}
          onChange={(nextPage) => {
            setPage(nextPage);
            setSelectedId(null);
            scrollPageTop();
          }}
          className="justify-center pt-2"
        />
      </div>

      {selected && (
        <aside
          aria-label={`${selected.label} 상세`}
          className="sticky top-14 h-[calc(100vh-3.5rem)] w-[360px] shrink-0 overflow-y-auto border-l border-line bg-surface p-5"
        >
          <RequirementDetailPanel
            key={selected.requirementId}
            requirement={selected}
            detail={detail}
            isDetailError={detailQuery.isError}
            onDetailRetry={() => void detailQuery.refetch()}
            isPriorityUpdating={
              updatePriority.isPending &&
              updatePriority.variables.requirementId === selected.requirementId
            }
            canChangePriority={canChangeRequirementPriority(viewer)}
            onPriorityChange={(priority) =>
              handlePriorityChange(selected, priority)
            }
            onClose={closePanel}
          />
        </aside>
      )}
    </div>
  );
};

export default RequirementListPage;
