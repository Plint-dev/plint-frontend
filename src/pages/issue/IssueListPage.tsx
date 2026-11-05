import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import IssueCreateModal from '@/components/issue/IssueCreateModal';
import { SOURCE_LABEL, isPendingStatus } from '@/components/issue/issueLabels';
import IssueTable from '@/components/issue/IssueTable';
import Button from '@/components/ui/Button';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';
import { MOCK_ISSUES, MOCK_ME, addMockIssue } from '@/mocks/issue';
import { MOCK_LAYOUT } from '@/mocks/layout';

import type { IssueDraft } from '@/components/issue/IssueCreateModal';
import type { IssueListItem, IssueSource } from '@/mocks/issue';

type IssueTab = 'REQUESTED_TO_ME' | 'PENDING' | 'REQUESTING' | 'ALL';

const PAGE_SIZE = 10;

const SOURCES: Array<IssueSource | 'ALL'> = ['ALL', 'AI', 'FEEDBACK', 'MANUAL'];

const TAB_FILTER: Record<IssueTab, (issue: IssueListItem) => boolean> = {
  REQUESTED_TO_ME: (issue) =>
    issue.isRequestedToMe && isPendingStatus(issue.status),
  PENDING: (issue) => isPendingStatus(issue.status),
  REQUESTING: (issue) => issue.status === 'REQUESTING',
  ALL: () => true,
};

const TAB_LABEL: Record<IssueTab, string> = {
  REQUESTED_TO_ME: '받은 요청',
  PENDING: '결정 대기',
  REQUESTING: '의견 요청 중',
  ALL: '전체',
};

// 09a 이슈 · 결정 목록 (관리자) · 09g (관리자 아닌 멤버: 받은 요청 탭)
const IssueListPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  // TODO: authStore 연결 후 로그인 사용자 값으로 교체
  const { isAdmin } = MOCK_LAYOUT;

  // TODO: 이슈 목록 API(ISS-01) 연결. 지금은 받은 목록을 화면에서 거름
  const [issues, setIssues] = useState(() => [...MOCK_ISSUES]);
  const [tab, setTab] = useState<IssueTab>('PENDING');
  const [source, setSource] = useState<IssueSource | 'ALL'>('ALL');
  // 요구사항 화면의 이슈 수(/issues?q=R-43)로 들어오면 그 번호로 검색
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const tabs: IssueTab[] = isAdmin
    ? ['PENDING', 'REQUESTING', 'ALL']
    : ['REQUESTED_TO_ME', 'PENDING', 'ALL'];

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible = issues.filter((issue) => {
    if (!TAB_FILTER[tab](issue)) return false;
    if (source !== 'ALL' && issue.source !== source) return false;
    const target =
      `${issue.label} ${issue.title} ${issue.requirementLabels.join(' ')}`.toLowerCase();
    return words.every((word) => target.includes(word));
  });
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const handleCreate = (draft: IssueDraft) => {
    const nextNo = Math.max(...issues.map((issue) => issue.id)) + 1;
    const created: IssueListItem = {
      id: nextNo,
      label: `I-${String(nextNo).padStart(2, '0')}`,
      title: draft.title,
      description: draft.description,
      issueType: draft.issueType,
      severity: 'LOW',
      status: 'DISCUSSION',
      source: 'MANUAL',
      assignee: draft.assignee,
      requester: MOCK_ME.name,
      dDay: draft.dDay,
      requirementLabels: draft.requirementLabels,
      isRequestedToMe: false,
    };
    // 새 이슈는 결정 대기 맨 위에 보임
    addMockIssue(created);
    setIssues([created, ...issues]);
    setTab('PENDING');
    setSource('ALL');
    setQuery('');
    setPage(1);
    setIsCreateOpen(false);
    showToast({ message: '이슈를 올렸어요' });
  };

  const emptyMessage =
    words.length > 0
      ? `'${query.trim()}'에 맞는 이슈가 없어요`
      : tab === 'REQUESTED_TO_ME'
        ? '나에게 도착한 의견 요청이 없어요'
        : '이슈가 없어요';

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
        이슈·결정
      </h1>

      <Tabs
        items={tabs.map((value) => ({
          value,
          label: `${TAB_LABEL[value]} ${issues.filter(TAB_FILTER[value]).length}`,
        }))}
        value={tab}
        onChange={(value) => {
          setTab(value as IssueTab);
          setPage(1);
        }}
      />

      <div className="flex items-center gap-2">
        <p className="mr-1 text-[13px] leading-normal text-fg-sub">출처</p>
        {SOURCES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={source === value}
            onClick={() => {
              setSource(value);
              setPage(1);
            }}
            className={cn(
              'h-8 cursor-pointer rounded-lg px-3 text-[13px] leading-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              source === value
                ? 'bg-dark font-medium text-white'
                : 'bg-secondary text-fg-sub',
            )}
          >
            {value === 'ALL' ? '전체' : SOURCE_LABEL[value]}
          </button>
        ))}
        <span className="flex-1" />
        <input
          type="search"
          aria-label="이슈 검색"
          placeholder="제목, R-번호 검색"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          className="h-10 w-[260px] rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-sub focus:border-primary"
        />
        <Button size="md" onClick={() => setIsCreateOpen(true)}>
          이슈 올리기
        </Button>
      </div>

      <div className="flex flex-col gap-5">
        <IssueTable
          issues={pageItems}
          onSelect={(id) => navigate(`/issues/${id}`)}
          empty={
            <p className="py-16 text-center text-sm leading-normal text-fg-sub">
              {emptyMessage}
            </p>
          }
        />
        {visible.length > PAGE_SIZE && (
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onChange={setPage}
            className="justify-center"
          />
        )}
      </div>

      <IssueCreateModal
        isOpen={isCreateOpen}
        issues={issues}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
};

export default IssueListPage;
