import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import RequirementDetailPanel from '@/components/requirement/RequirementDetailPanel';
import RequirementFilters from '@/components/requirement/RequirementFilters';
import RequirementTable from '@/components/requirement/RequirementTable';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import Pagination from '@/components/ui/Pagination';
import useToast from '@/components/ui/useToast';
import { useMember } from '@/features/auth/member';
import { useVersion, useVersions } from '@/features/document/hooks';
import {
  useRequirement,
  useRequirements,
  useUpdatePriority,
} from '@/features/requirement/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import {
  canAddRequirement,
  canChangeRequirementPriority,
} from '@/lib/permission';
import { REVIEW_FIELD_LABEL } from '@/mocks/review';

import type {
  FilterKind,
  RequirementFilterValues,
} from '@/components/requirement/requirementLabels';
import type {
  RequirementChange,
  RequirementListItem,
  RequirementListParams,
  RequirementPriority,
  RequirementSort,
} from '@/features/requirement/types';
import type { ReviewField } from '@/mocks/review';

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

const PAGE_SIZE = 6;
// 검색어는 입력을 멈추고 잠시 뒤에 보냄 (글자마다 요청하지 않게)
const SEARCH_DELAY_MS = 300;

const CHIP_CLASS =
  'flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-secondary px-3 text-[13px] leading-normal text-fg-sub aria-expanded:bg-surface aria-expanded:text-fg aria-expanded:outline-[1.5px] aria-expanded:outline-fg';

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
const RequirementListPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { jobs, isAdmin } = useMember().team;
  const viewer = { jobs, isAdmin };
  const { projectsQuery, project } = useCurrentProject();
  const projectId = project?.projectId;

  const [query, setQuery] = useState('');
  const [field, setField] = useState<ReviewField | 'ALL'>('ALL');
  const [section, setSection] = useState<string | null>(null);
  const [filters, setFilters] = useState<RequirementFilterValues>({});
  const [sort, setSort] = useState<SortKey>('RECENT');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const searchQuery = useDebouncedValue(query.trim(), SEARCH_DELAY_MS);

  const params: RequirementListParams = {
    q: searchQuery || undefined,
    field: field === 'ALL' ? undefined : field,
    section: section ?? undefined,
    change: filters.CHANGE ? [filters.CHANGE as RequirementChange] : undefined,
    priority: filters.PRIORITY
      ? [filters.PRIORITY as RequirementPriority]
      : undefined,
    sort: SORT_PARAM[sort],
    page,
    size: PAGE_SIZE,
  };
  const listQuery = useRequirements(projectId, params);
  const updatePriority = useUpdatePriority(projectId);

  // 섹션 목록은 최신 버전 원문의 최상위 섹션 제목
  const versionsQuery = useVersions(projectId);
  const latestVersionId =
    versionsQuery.data?.find((version) => version.latest)?.versionId ?? null;
  const sections = useVersion(latestVersionId).data?.sections ?? [];

  const list = listQuery.data;
  const items = list?.items ?? [];
  const totalPages = Math.max(1, list?.totalPages ?? 1);
  // 고른 요구사항이 목록에서 빠지면(필터 · 페이지) 지금 페이지 첫 요구사항을 보여 줌
  const selected =
    items.find((item) => item.requirementId === selectedId) ?? items[0];
  const detailQuery = useRequirement(selected?.requirementId);
  const detail =
    detailQuery.data?.requirementId === selected?.requirementId
      ? detailQuery.data
      : undefined;

  // 조건이 바뀌면 첫 페이지 · 첫 요구사항부터
  const resetPosition = () => {
    setPage(1);
    setSelectedId(null);
  };

  const handleFilterChange = (kind: FilterKind, value: string | undefined) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (value) next[kind] = value;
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

  // 바꾼 뒤 우선순위 필터에서 빠지면 다시 불러온 목록의 첫 요구사항을 보여 줌 (08d)
  const handlePriorityChange = (
    target: RequirementListItem,
    priority: RequirementPriority,
  ) =>
    updatePriority.mutate(
      { requirementId: target.requirementId, priority },
      {
        onError: (error) => {
          // 권한 없음은 전체 처리(ForbiddenHandler)가 알림
          if (isApiError(error, 'COMMON_403_FORBIDDEN')) return;
          showToast({ type: 'error', message: getErrorMessage(error) });
        },
      },
    );

  if (projectsQuery.isPending) return null;
  if (!project) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center leading-normal">
        <p className="text-base font-semibold">아직 요구사항이 없어요</p>
        <p className="text-[13px] text-fg-sub">
          기획서를 올리면 AI가 요구사항을 뽑아 드려요
        </p>
      </div>
    );
  }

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
        <div className="flex items-center justify-between">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            요구사항
          </h1>
          {canAddRequirement(viewer) && (
            // 요구사항은 원문에서 문장을 골라 추가함 (04e)
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/documents/review')}
            >
              요구사항 추가
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            aria-label="요구사항 검색"
            placeholder="문장, R-번호 검색"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              resetPosition();
            }}
            className="h-10 w-[200px] rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-sub focus:border-primary"
          />
          <Dropdown
            triggerLabel={`분야, 현재 ${field === 'ALL' ? '전체' : REVIEW_FIELD_LABEL[field]}`}
            triggerClassName={CHIP_CLASS}
            trigger={
              <>
                분야: {field === 'ALL' ? '전체' : REVIEW_FIELD_LABEL[field]}
                <ArrowDownIcon size={12} />
              </>
            }
          >
            {(['ALL', 'POLICY', 'UX', 'TECH'] as const).map((value) => (
              <DropdownItem
                key={value}
                isSelected={field === value}
                onClick={() => {
                  setField(value);
                  resetPosition();
                }}
              >
                {value === 'ALL' ? '전체' : REVIEW_FIELD_LABEL[value]}
              </DropdownItem>
            ))}
          </Dropdown>
          <Dropdown
            triggerLabel={`섹션, 현재 ${section ?? '전체'}`}
            triggerClassName={CHIP_CLASS}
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
          <RequirementFilters values={filters} onChange={handleFilterChange} />
          <span className="flex-1" />
          <Dropdown
            align="right"
            triggerLabel={`정렬, 현재 ${SORT_LABEL[sort]}`}
            triggerClassName="flex h-8 cursor-pointer items-center gap-1.5 px-1 text-[13px] leading-normal text-fg-sub"
            trigger={
              <>
                {SORT_LABEL[sort]}
                <ArrowDownIcon size={14} />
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
        </div>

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
            <RequirementTable
              requirements={items}
              selectedId={selected?.requirementId ?? null}
              onSelect={setSelectedId}
              empty={items.length === 0 ? emptyState : undefined}
            />
          )
        )}
        <Pagination
          page={Math.min(page, totalPages)}
          totalPages={totalPages}
          onChange={(nextPage) => {
            setPage(nextPage);
            setSelectedId(null);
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
            isPriorityUpdating={updatePriority.isPending}
            canChangePriority={canChangeRequirementPriority(viewer)}
            onPriorityChange={(priority) =>
              handlePriorityChange(selected, priority)
            }
          />
        </aside>
      )}
    </div>
  );
};

export default RequirementListPage;
