import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import IssueCreateModal from '@/components/issue/IssueCreateModal';
import { SOURCE_LABEL } from '@/components/issue/issueLabels';
import IssueTable from '@/components/issue/IssueTable';
import Button from '@/components/ui/Button';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import useToast from '@/components/ui/useToast';
import { useMember } from '@/features/auth/member';
import { useCreateIssue, useIssues } from '@/features/issue/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';

import type {
  IssueCreateRequest,
  IssueListTab,
  IssueSource,
} from '@/features/issue/types';

type IssueTab = Exclude<IssueListTab, 'MINE'>;

const PAGE_SIZE = 10;
// 검색어는 입력을 멈추고 잠시 뒤에 보냄
const SEARCH_DELAY_MS = 300;

const SOURCES: Array<IssueSource | 'ALL'> = ['ALL', 'AI', 'FEEDBACK', 'MANUAL'];

const TAB_LABEL: Record<IssueTab, string> = {
  REQUESTED_TO_ME: '받은 요청',
  PENDING: '결정 대기',
  REQUESTING: '의견 요청 중',
  ALL: '전체',
};

// 09a 이슈 · 결정 목록 (관리자) · 09g (관리자 아닌 멤버: 받은 요청 탭)
// 거르기 · 정렬(결정 기한이 가까운 순) · 페이지는 서버(ISS-01)
const IssueListPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const { team } = useMember();
  const { projectsQuery, project } = useCurrentProject();
  const projectId = project?.projectId;

  const [tab, setTab] = useState<IssueTab>('PENDING');
  const [source, setSource] = useState<IssueSource | 'ALL'>('ALL');
  // 요구사항 화면의 이슈 수(/issues?q=R-43)로 들어오면 그 번호로 검색
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [searchQuery, setSearchQuery] = useState(query.trim());
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // 검색어는 실제로 보낼 때(입력을 멈춘 뒤) 첫 페이지로
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(query.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  const listQuery = useIssues(projectId, {
    tab,
    source: source === 'ALL' ? undefined : source,
    q: searchQuery || undefined,
    page,
    size: PAGE_SIZE,
  });
  const createIssue = useCreateIssue(projectId);

  const list = listQuery.data;
  const totalPages = Math.max(1, list?.totalPages ?? 1);
  // 마지막 페이지가 비면(결정 · 필터 변경) 남은 마지막 페이지로
  if (list && list.page === page && page > totalPages) {
    setPage(totalPages);
  }

  const tabs: IssueTab[] = team.isAdmin
    ? ['PENDING', 'REQUESTING', 'ALL']
    : ['REQUESTED_TO_ME', 'PENDING', 'ALL'];

  // 새 이슈는 결정 대기에 보이도록 첫 페이지 · 조건 없이
  const handleCreate = async (request: IssueCreateRequest) => {
    const created = await createIssue.mutateAsync(request);
    setTab('PENDING');
    setSource('ALL');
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
        : '이슈가 없어요';

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
        이슈·결정
      </h1>

      <Tabs
        items={tabs.map((value) => ({
          value,
          label: list
            ? `${TAB_LABEL[value]} ${list.tabs[value]}`
            : TAB_LABEL[value],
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
          onChange={(event) => setQuery(event.target.value)}
          className="h-10 w-[260px] rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-sub focus:border-primary"
        />
        <Button
          size="md"
          // 프로젝트가 정해져야 올릴 수 있음 (불러오는 중 · 기획서 없음)
          disabled={projectId === undefined}
          onClick={() => setIsCreateOpen(true)}
        >
          이슈 올리기
        </Button>
      </div>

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
          )
        )}
        {!projectsQuery.isPending && projectId === undefined && (
          <p className="py-16 text-center text-sm leading-normal text-fg-sub">
            기획서를 올리면 AI가 찾은 이슈가 여기에 보여요
          </p>
        )}
        {totalPages > 1 && (
          <Pagination
            page={Math.min(page, totalPages)}
            totalPages={totalPages}
            onChange={setPage}
            className="justify-center"
          />
        )}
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
