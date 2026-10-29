import { useState } from 'react';
import { useNavigate } from 'react-router';

import RequirementDetailPanel from '@/components/requirement/RequirementDetailPanel';
import RequirementFilters from '@/components/requirement/RequirementFilters';
import RequirementTable from '@/components/requirement/RequirementTable';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import Pagination from '@/components/ui/Pagination';
import {
  canAddRequirement,
  canChangeRequirementPriority,
} from '@/lib/permission';
import { MOCK_LAYOUT } from '@/mocks/layout';
import { MOCK_REQUIREMENTS, MOCK_SECTIONS } from '@/mocks/requirement';
import { REVIEW_FIELD_LABEL } from '@/mocks/review';

import type {
  FilterKind,
  RequirementFilterValues,
} from '@/components/requirement/requirementLabels';
import type { Requirement, RequirementPriority } from '@/mocks/requirement';
import type { ReviewField } from '@/mocks/review';

type SortKey = 'RECENT' | 'DOCUMENT' | 'ISSUE';

interface Criteria {
  query: string;
  field: ReviewField | 'ALL';
  section: string | null;
  filters: RequirementFilterValues;
}

const SORT_LABEL: Record<SortKey, string> = {
  RECENT: '최근 변경순',
  DOCUMENT: '문서 순',
  ISSUE: '이슈 많은 순',
};

const PAGE_SIZE = 6;

const CHIP_CLASS =
  'flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-secondary px-3 text-[13px] leading-normal text-fg-sub aria-expanded:bg-surface aria-expanded:text-fg aria-expanded:outline-[1.5px] aria-expanded:outline-fg';

const labelNumber = (label: string) => Number(label.replace(/\D/g, ''));

// TODO: 요구사항 목록 API(REQ-01) 연결. 지금은 받은 목록을 화면에서 거름
const filterRequirements = (
  requirements: Requirement[],
  { query, field, section, filters }: Criteria,
) => {
  // 띄어쓰기로 나눈 낱말이 모두 들어간 것만 (R-번호 또는 문장)
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return requirements.filter((requirement) => {
    // 삭제된 요구사항은 '변경: 삭제'를 골랐을 때만 보임
    if ((requirement.change === 'DELETED') !== (filters.CHANGE === 'DELETED'))
      return false;
    const target = `${requirement.label} ${requirement.text}`.toLowerCase();
    if (!words.every((word) => target.includes(word))) return false;
    if (field !== 'ALL' && !requirement.fields.includes(field)) return false;
    if (section && requirement.section !== section) return false;
    if (filters.ISSUE === 'WITH' && requirement.issueCount === 0) return false;
    if (filters.ISSUE === 'WITHOUT' && requirement.issueCount > 0) return false;
    if (filters.CHANGE && requirement.change !== filters.CHANGE) return false;
    if (filters.PRIORITY === 'AI') return !requirement.isPriorityConfirmed;
    // '필수'를 고르면 AI 추천 필수도 같이 보임
    if (filters.PRIORITY && requirement.priority !== filters.PRIORITY)
      return false;
    return true;
  });
};

const sortRequirements = (requirements: Requirement[], sort: SortKey) =>
  [...requirements].sort((a, b) => {
    if (sort === 'ISSUE' && a.issueCount !== b.issueCount)
      return b.issueCount - a.issueCount;
    if (sort === 'RECENT') return b.changedOrder - a.changedOrder;
    return labelNumber(a.label) - labelNumber(b.label);
  });

// 08 요구사항: 표 + 상세 패널 (08a), 필터 추가 (08b · 08d), 우선순위 고르기 (08c),
// 검색 결과 없음 (08e). 기획 직무 전용 (메뉴에서 나뉨)
const RequirementListPage = () => {
  const navigate = useNavigate();
  // TODO: authStore 연결 후 로그인 사용자 값으로 교체
  const { jobs, isAdmin } = MOCK_LAYOUT;
  const viewer = { jobs, isAdmin };

  const [requirements, setRequirements] = useState(MOCK_REQUIREMENTS);
  const [query, setQuery] = useState('');
  const [field, setField] = useState<ReviewField | 'ALL'>('ALL');
  const [section, setSection] = useState<string | null>(null);
  const [filters, setFilters] = useState<RequirementFilterValues>({});
  const [sort, setSort] = useState<SortKey>('RECENT');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const criteria: Criteria = { query, field, section, filters };
  const visible = sortRequirements(
    filterRequirements(requirements, criteria),
    sort,
  );
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  // 거른 뒤 페이지 수가 줄면 마지막 페이지로
  const currentPage = Math.min(page, totalPages);
  const pageItems = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  // 고른 요구사항이 목록에서 빠지면 지금 페이지 첫 요구사항을 보여 줌
  const selected =
    visible.find((requirement) => requirement.id === selectedId) ??
    pageItems[0];
  const hasFilter =
    field !== 'ALL' || section !== null || Object.keys(filters).length > 0;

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

  // TODO: 우선순위 변경 API(REQ-03) 연결. 실패하면 토스트 후 원래 값으로 되돌림
  const handlePriorityChange = (
    target: Requirement,
    priority: RequirementPriority,
  ) => {
    const next = requirements.map((requirement) =>
      requirement.id === target.id
        ? { ...requirement, priority, isPriorityConfirmed: true }
        : requirement,
    );
    setRequirements(next);
    // 필터에서 빠지면 그 다음 요구사항을 보여 줌 (08d)
    const nextVisible = sortRequirements(
      filterRequirements(next, criteria),
      sort,
    );
    if (!nextVisible.some((requirement) => requirement.id === target.id)) {
      const index = visible.findIndex(
        (requirement) => requirement.id === target.id,
      );
      setSelectedId(
        nextVisible[Math.min(index, nextVisible.length - 1)]?.id ?? null,
      );
    }
  };

  const emptyState = (
    <div className="flex flex-col items-center gap-3 py-16 leading-normal">
      {hasFilter ? (
        <>
          <p className="text-sm font-semibold">
            고른 조건에 맞는 요구사항이 없어요
          </p>
          <Button variant="outline" size="sm" onClick={clearFilters}>
            필터 초기화
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm font-semibold">
            &apos;{query.trim()}&apos;에 맞는 요구사항이 없어요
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
        </>
      )}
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
            {[null, ...MOCK_SECTIONS].map((value) => (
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

        <RequirementTable
          requirements={pageItems}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
          empty={visible.length === 0 ? emptyState : undefined}
        />
        <Pagination
          page={currentPage}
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
            key={selected.id}
            requirement={selected}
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
