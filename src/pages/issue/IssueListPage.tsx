import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import IssueCreateModal from '@/components/issue/IssueCreateModal';
import {
  DETECT_TYPE,
  ISSUE_TYPE_LABEL,
  toConflictType,
  SEVERITY,
  SOURCE_LABEL,
  STATUS,
} from '@/components/issue/issueLabels';
import IssueTable from '@/components/issue/IssueTable';
import Button from '@/components/ui/Button';
import PageSizeSelect from '@/components/ui/PageSizeSelect';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import { filterChipClass } from '@/components/ui/filterChip';
import CreateButton from '@/components/ui/CreateButton';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import MultiFilterChip from '@/components/ui/MultiFilterChip';
import { useMember } from '@/features/auth/member';
import { useCreateIssue, useIssues } from '@/features/issue/hooks';
import { useCurrentProject, useTeamMembers } from '@/features/team/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { scrollPageTop } from '@/lib/scrollPageTop';
import { usePageSize } from '@/lib/usePageSize';

import type { MultiFilterOption } from '@/components/ui/MultiFilterChip';
import type {
  IssueCreateRequest,
  IssueListTab,
  IssueSeverity,
  IssueSource,
  IssueStatus,
  IssueType,
} from '@/features/issue/types';

type IssueTab = Exclude<IssueListTab, 'MINE'>;

// 검색어는 입력을 멈추고 잠시 뒤에 보냄
const SEARCH_DELAY_MS = 300;

const SOURCES: Array<IssueSource | 'ALL'> = ['ALL', 'AI', 'FEEDBACK', 'MANUAL'];

// 필터 드롭다운 (같은 종류 여러 값, ISS-01 issueType · detectType · severity · status · assignee)
type IssueFilterKey = 'TYPE' | 'DETECT' | 'SEVERITY' | 'STATUS' | 'ASSIGNEE';
const FILTER_KEYS: IssueFilterKey[] = [
  'TYPE',
  'DETECT',
  'SEVERITY',
  'STATUS',
  'ASSIGNEE',
];
const FILTER_LABEL: Record<IssueFilterKey, string> = {
  TYPE: '타입',
  DETECT: '유형',
  SEVERITY: '심각도',
  STATUS: '상태',
  ASSIGNEE: '담당자',
};
const EMPTY_FILTERS: Record<IssueFilterKey, string[]> = {
  TYPE: [],
  DETECT: [],
  SEVERITY: [],
  STATUS: [],
  ASSIGNEE: [],
};
const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

// 유형은 서버 값으로 보냄 (화면 표기는 toConflictType으로 찾음: NUMERIC → 숫자 불일치 등)
const SERVER_DETECT_TYPES = [
  'CONTRADICTION',
  'NUMERIC',
  'PRIORITY',
  'AMBIGUOUS',
  'MISSING',
  'INFEASIBLE',
  'TEAM_RULE',
  'LEGAL',
];

// 탭마다 있을 수 있는 상태만 고르게 (결정 대기 = 논의 · 의견 요청 중 · 보류, 결정 완료 = 승인 · 반려 · 반영 · 종료, 의견 요청 중 = 의견 요청 중)
const OPEN_STATUSES: IssueStatus[] = ['DISCUSSION', 'REQUESTING', 'HELD'];
const DECIDED_STATUSES: IssueStatus[] = [
  'APPROVED',
  'REJECTED',
  'APPLIED',
  'CLOSED',
];
const statusesOf = (tab: IssueTab): IssueStatus[] =>
  tab === 'PENDING'
    ? OPEN_STATUSES
    : tab === 'DECIDED'
      ? DECIDED_STATUSES
      : tab === 'REQUESTING'
        ? ['REQUESTING']
        : (Object.keys(STATUS) as IssueStatus[]);

const TAB_LABEL: Record<IssueTab, string> = {
  REQUESTED_TO_ME: '받은 요청',
  PENDING: '결정 대기',
  DECIDED: '결정 완료',
  REQUESTING: '의견 요청 중',
  ALL: '전체',
};

// 09a 이슈 · 결정 목록 (관리자) · 09g (관리자 아닌 멤버: 받은 요청 탭)
// 거르기 · 정렬(결정 기한이 가까운 순) · 페이지는 서버(ISS-01)
const IssueListPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const { me, team } = useMember();
  const { projectsQuery, project } = useCurrentProject();
  const projectId = project?.projectId;

  const [tab, setTab] = useState<IssueTab>('PENDING');
  const [source, setSource] = useState<IssueSource | 'ALL'>('ALL');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  // 담당자 고르기: 팀 멤버
  const membersQuery = useTeamMembers(team.teamId);
  // 요구사항 화면의 이슈 수(/issues?q=R-43)로 들어오면 그 번호로 검색
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [searchQuery, setSearchQuery] = useState(query.trim());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePageSize('issues');
  // 쪽 · 개수 · 탭 · 출처를 바꾸면 본문 맨 위로
  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    scrollPageTop();
  };
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // 검색어는 실제로 보낼 때(입력을 멈춘 뒤) 첫 페이지로
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(query.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  const filterOptions: Record<IssueFilterKey, MultiFilterOption[]> = {
    TYPE: toOptions(ISSUE_TYPE_LABEL),
    DETECT: SERVER_DETECT_TYPES.map((value) => ({
      value,
      label: DETECT_TYPE[toConflictType(value) ?? 'AMBIGUOUS'].label,
    })),
    SEVERITY: Object.entries(SEVERITY).map(([value, { label }]) => ({
      value,
      label,
    })),
    STATUS: statusesOf(tab).map((value) => ({
      value,
      label: STATUS[value].label,
    })),
    // 팀 멤버 (TEAM-03), 맨 끝 담당자 없음. 본인도 '나' 대신 이름으로, 멤버 중 맨 앞
    ASSIGNEE: [
      ...(membersQuery.data ?? [])
        .toSorted(
          (a, b) => Number(b.userId === me.id) - Number(a.userId === me.id),
        )
        .map((member) => ({
          value: String(member.userId),
          label: member.name,
        })),
      { value: 'none', label: '담당자 없음' },
    ],
  };
  const listOrUndefined = <T,>(values: string[]) =>
    values.length > 0 ? (values as T[]) : undefined;

  const listQuery = useIssues(projectId, {
    tab,
    source: source === 'ALL' ? undefined : source,
    q: searchQuery || undefined,
    issueType: listOrUndefined<IssueType>(filters.TYPE),
    detectType: listOrUndefined<string>(filters.DETECT),
    severity: listOrUndefined<IssueSeverity>(filters.SEVERITY),
    status: listOrUndefined<IssueStatus>(filters.STATUS),
    assignee: listOrUndefined<string>(filters.ASSIGNEE),
    page,
    size: pageSize,
  });
  const createIssue = useCreateIssue(projectId);

  const list = listQuery.data;
  const totalPages = Math.max(1, list?.totalPages ?? 1);
  // 마지막 페이지가 비면(결정 · 필터 변경) 남은 마지막 페이지로
  if (list && list.page === page && page > totalPages) {
    setPage(totalPages);
  }

  const tabs: IssueTab[] = team.isAdmin
    ? ['PENDING', 'DECIDED', 'REQUESTING', 'ALL']
    : ['REQUESTED_TO_ME', 'PENDING', 'DECIDED', 'ALL'];

  // 새 이슈는 결정 대기에 보이도록 첫 페이지 · 조건 없이
  const handleCreate = async (request: IssueCreateRequest) => {
    const created = await createIssue.mutateAsync(request);
    setTab('PENDING');
    setSource('ALL');
    setFilters(EMPTY_FILTERS);
    setQuery('');
    setPage(1);
    setIsCreateOpen(false);
    showToast({
      message: `${created.label} 이슈를 올렸어요`,
      action: {
        label: '보기',
        onClick: () => navigate(`/issues/${created.issueId}`),
      },
    });
  };

  const emptyMessage = searchQuery
    ? `'${searchQuery}'에 맞는 이슈가 없어요`
    : tab === 'REQUESTED_TO_ME'
      ? '나에게 도착한 의견 요청이 없어요'
      : tab === 'REQUESTING'
        ? '의견을 요청한 이슈가 없어요'
        : tab === 'DECIDED'
          ? '결정한 이슈가 없어요'
          : '이슈가 없어요';

  return (
    <div className="flex flex-col gap-6">
      <PageTop gap={6}>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            이슈 · 결정
          </h1>
          <CreateButton
            // 프로젝트가 정해져야 올릴 수 있음 (불러오는 중 · 기획서 없음)
            disabled={projectId === undefined}
            onClick={() => setIsCreateOpen(true)}
          >
            이슈 추가
          </CreateButton>
        </div>

        <Tabs
          items={tabs.map((value) => ({
            value,
            label: list
              ? `${TAB_LABEL[value]} ${list.tabs[value]}`
              : TAB_LABEL[value],
          }))}
          value={tab}
          onChange={(value) => {
            const nextTab = value as IssueTab;
            setTab(nextTab);
            // 새 탭에 없는 상태 값은 해제
            setFilters((prev) => ({
              ...prev,
              STATUS: prev.STATUS.filter((status) =>
                statusesOf(nextTab).includes(status as IssueStatus),
              ),
            }));
            goToPage(1);
          }}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Dropdown
            triggerLabel={`출처, 현재 ${source === 'ALL' ? '전체' : SOURCE_LABEL[source]}`}
            triggerClassName={filterChipClass(source !== 'ALL')}
            trigger={
              <>
                {/* 고르기 전엔 '출처'만, 고르면 '출처: AI' (다른 필터 칩과 같게) */}
                {source === 'ALL' ? '출처' : `출처: ${SOURCE_LABEL[source]}`}
                <ArrowDownIcon size={12} />
              </>
            }
          >
            {SOURCES.map((value) => (
              <DropdownItem
                key={value}
                isSelected={source === value}
                onClick={() => {
                  setSource(value);
                  goToPage(1);
                }}
              >
                {value === 'ALL' ? '전체' : SOURCE_LABEL[value]}
              </DropdownItem>
            ))}
          </Dropdown>
          {FILTER_KEYS.map((key) => (
            <MultiFilterChip
              key={key}
              label={FILTER_LABEL[key]}
              options={filterOptions[key]}
              values={filters[key]}
              onChange={(values) => {
                setFilters((prev) => ({ ...prev, [key]: values }));
                goToPage(1);
              }}
            />
          ))}
          {/* 검색은 남는 폭 전부 (좁으면 줄바꿈) */}
          <input
            type="search"
            aria-label="이슈 검색"
            placeholder="제목, I-번호 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-10 min-w-[240px] flex-1 rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-sub focus:border-primary"
          />
          {/* 한 쪽 개수: 필터 줄 오른쪽 끝 */}
          <PageSizeSelect
            value={pageSize}
            onChange={(size) => {
              setPageSize(size);
              goToPage(1);
            }}
          />
        </div>
        {(filters.DETECT.length > 0 || filters.SEVERITY.length > 0) && (
          <p className="-mt-3 text-xs leading-normal text-fg-sub">
            유형 · 심각도로 거르면 직접 올린 이슈는 빠져요 (AI가 찾은 이슈에만
            있어요)
          </p>
        )}
      </PageTop>

      <div className="flex flex-col gap-5">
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
              <IssueTable
                issues={list.items}
                onSelect={(id) => navigate(`/issues/${id}`)}
                empty={
                  <p className="py-16 text-center text-sm leading-normal text-fg-sub">
                    {projectId === undefined
                      ? '기획서를 올리면 AI가 찾은 이슈가 여기에 보여요'
                      : emptyMessage}
                  </p>
                }
              />
            </div>
          )
        )}
        {!projectsQuery.isPending && projectId === undefined && (
          <p className="py-16 text-center text-sm leading-normal text-fg-sub">
            기획서를 올리면 AI가 찾은 이슈가 여기에 보여요
          </p>
        )}
        <Pagination
          page={Math.min(page, totalPages)}
          totalPages={totalPages}
          onChange={goToPage}
          className="justify-center"
        />
      </div>

      <IssueCreateModal
        isOpen={isCreateOpen}
        projectId={projectId}
        teamId={team.teamId}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
};

export default IssueListPage;
