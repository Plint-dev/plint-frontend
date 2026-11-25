import { Link, useNavigate, useSearchParams } from 'react-router';

import JobPostBoard from '@/components/find-team/JobPostBoard';
import PageTop from '@/components/layout/PageTop';
import LoadingText from '@/components/recruit/LoadingText';
import PostTitle from '@/components/recruit/PostTitle';
import {
  formatDay,
  formatRoleCounts,
  POST_STATUS_LABEL,
  POST_STATUS_TONE,
  STAGES,
  STAGE_LABEL,
  stageCountText,
} from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import CreateButton from '@/components/ui/CreateButton';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Tabs from '@/components/ui/Tabs';
import { useMember } from '@/features/auth/member';
import { useTeamPosts } from '@/features/matching/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';

import type {
  ApplicantStage,
  PostStatus,
  TeamJobPost,
} from '@/features/matching/types';

const STATUS_TABS: PostStatus[] = ['OPEN', 'DRAFT', 'CLOSED'];

const EMPTY_TAB_TEXT: Record<PostStatus, string> = {
  OPEN: '게시 중인 공고가 없어요',
  DRAFT: '임시 저장한 공고가 없어요',
  CLOSED: '마감한 공고가 없어요',
};

// 카테고리: 우리 팀 공고 관리(팀원 모집) · 다른 팀 공고 보기(모집 공고)
type View = 'mine' | 'browse';

const VIEW_TABS: { value: View; label: string }[] = [
  { value: 'mine', label: '팀원 모집' },
  { value: 'browse', label: '모집 공고' },
];

const isPostStatus = (value: string | null): value is PostStatus =>
  STATUS_TABS.includes(value as PostStatus);

// 공고 상세(지원 탭). 임시 저장은 이어서 쓰기
const postPath = (post: TeamJobPost) =>
  post.status === 'DRAFT'
    ? `/recruit/new?postId=${post.postId}`
    : `/recruit/posts/${post.postId}`;

// 게시 중 공고 전체에서 한 단계 지원자 수 합
const sumOpen = (posts: TeamJobPost[], stage: ApplicantStage) =>
  posts
    .filter((post) => post.status === 'OPEN')
    .reduce((sum, post) => sum + (post.applicationCounts[stage] ?? 0), 0);

// 17 팀원 모집 (대표 관리자). 카테고리 탭 두 개
// - 팀원 모집: 우리 팀 공고 목록. 공고를 누르면 공고 상세(지원자), 임시 저장은 이어서 쓰기
// - 모집 공고: 다른 팀이 올린 공고 (팀 찾기 공고 목록과 같은 목록, 상세도 팀 화면 안에서)
const RecruitPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { team } = useMember();
  const postsQuery = useTeamPosts(team.teamId);
  const posts = postsQuery.data ?? [];
  const countOf = (status: PostStatus) =>
    posts.filter((post) => post.status === status).length;
  // 고른 탭은 주소에 남겨 상세에서 돌아와도 그대로. 없으면 게시 중, 비었으면 공고가 있는 탭
  // 고른 카테고리 · 공고 상태는 주소에 남김 (?view=browse · ?status=)
  const view: View = searchParams.get('view') === 'browse' ? 'browse' : 'mine';
  const tabParam = searchParams.get('status');
  const tab: PostStatus = isPostStatus(tabParam)
    ? tabParam
    : (STATUS_TABS.find((status) => countOf(status) > 0) ?? 'OPEN');
  const visible = posts.filter((post) => post.status === tab);
  // 맨 위 요약: 게시 중 공고 전체의 새 지원 · 면접 (0인 쪽은 뺌)
  const toReview = sumOpen(posts, 'APPLIED');
  const interviewing = sumOpen(posts, 'INTERVIEW');

  const top = (
    <PageTop endsWithTabs gap={5}>
      <div className="flex items-center justify-between">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          팀원 모집
        </h1>
        {view === 'mine' && posts.length > 0 && (
          <CreateButton onClick={() => navigate('/recruit/new')}>
            공고 추가
          </CreateButton>
        )}
      </div>
      {view === 'mine' && (toReview > 0 || interviewing > 0) && (
        <p className="-mt-2 text-sm leading-normal text-fg-sub">
          {toReview > 0 && (
            <>
              확인할 지원{' '}
              <span
                className={cn(
                  'font-semibold',
                  stageCountText('APPLIED', toReview),
                )}
              >
                {toReview}명
              </span>
            </>
          )}
          {toReview > 0 && interviewing > 0 && ' · '}
          {interviewing > 0 && (
            <>
              면접 예정{' '}
              <span className="font-semibold text-fg">{interviewing}명</span>
            </>
          )}
        </p>
      )}
      <Tabs
        hasLine={false}
        label="팀원 모집 메뉴"
        items={VIEW_TABS}
        value={view}
        onChange={(value) =>
          setSearchParams(value === 'browse' ? { view: 'browse' } : {})
        }
      />
    </PageTop>
  );

  if (view === 'browse') {
    return (
      <div className="flex flex-col gap-5">
        {top}
        <JobPostBoard
          postPath={(postId) => `/recruit/browse/${postId}`}
          renderHeader={(filters, total) => (
            <div className="flex flex-col gap-3">
              <p className="text-[13px] leading-normal text-fg-sub">
                다른 팀이 올린 공고예요. 내 프로필과 조건이 맞는 순으로 보여
                드려요
                {total !== undefined && ` · 공고 ${total}개`}
              </p>
              {filters}
            </div>
          )}
        />
      </div>
    );
  }

  if (postsQuery.isPending) {
    return (
      <div className="flex flex-col gap-5">
        {top}
        <LoadingText>공고를 불러오는 중이에요…</LoadingText>
      </div>
    );
  }
  if (postsQuery.isError) {
    return (
      <div className="flex flex-col gap-5">
        {top}
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <p className="text-sm text-fg-sub">
            {getErrorMessage(postsQuery.error)}
          </p>
          <Button variant="outline" onClick={() => void postsQuery.refetch()}>
            다시 시도
          </Button>
        </div>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        {top}
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-line bg-surface py-20">
          <p className="text-[15px] leading-normal font-semibold">
            아직 모집 공고가 없어요
          </p>
          <Button size="lg" onClick={() => navigate('/recruit/new')}>
            공고 작성
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {top}
      <SegmentedControl
        label="공고 상태"
        options={STATUS_TABS.map((status) => ({
          value: status,
          label: `${POST_STATUS_LABEL[status]} ${countOf(status)}`,
        }))}
        value={tab}
        onChange={(value) => setSearchParams({ status: value })}
      />

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface py-16 text-center">
          <p className="text-sm leading-normal text-fg-sub">
            {EMPTY_TAB_TEXT[tab]}
          </p>
          {tab === 'OPEN' && (
            <Button variant="outline" onClick={() => navigate('/recruit/new')}>
              공고 추가
            </Button>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((post) => {
            const isDraft = post.status === 'DRAFT';
            const roleSummary = formatRoleCounts(post.roles);
            return (
              <li
                key={post.postId}
                className="relative flex flex-col gap-4 rounded-2xl border border-line bg-surface px-5 py-5 shadow-[0_1px_3px_rgb(0_0_0/0.04)] transition-colors hover:bg-subtle has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary sm:px-6"
              >
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex items-center gap-2 text-[13px] leading-normal text-fg-sub">
                    <span
                      className={cn(
                        'shrink-0 rounded-md px-2 py-0.5 text-xs leading-normal font-medium whitespace-nowrap',
                        POST_STATUS_TONE[post.status].badge,
                      )}
                    >
                      {POST_STATUS_LABEL[post.status]}
                    </span>
                    {post.deadline && (
                      <span>{formatDay(post.deadline)} 마감</span>
                    )}
                  </div>
                  {/* 제목 링크가 카드 전체를 덮어 어디를 눌러도 공고 상세(지원 탭) · 임시 저장은 이어서 쓰기 */}
                  <Link
                    to={postPath(post)}
                    className="truncate text-lg leading-normal font-semibold tracking-[-0.01em] outline-none after:absolute after:inset-0 after:rounded-2xl"
                  >
                    <PostTitle title={post.title} roles={post.roles} />
                  </Link>
                  {roleSummary && (
                    <p className="truncate text-[13px] leading-normal text-fg-sub">
                      {roleSummary} 모집
                    </p>
                  )}
                </div>

                {isDraft ? (
                  <p className="border-t border-line pt-4 text-[13px] leading-normal text-fg-sub">
                    게시하면 지원을 받을 수 있어요
                  </p>
                ) : (
                  // 단계별 지원자 수. 숫자를 누르면 그 단계 탭이 열린 공고 상세로 (카드 덮개 위에 올림)
                  <div className="border-t border-line pt-3">
                    <ul
                      aria-label="단계별 지원자"
                      className="-mx-2 flex flex-wrap gap-x-1 gap-y-1 text-[13px] leading-normal"
                    >
                      {STAGES.map((stage) => {
                        const count = post.applicationCounts[stage] ?? 0;
                        return (
                          <li key={stage}>
                            <Link
                              to={`/recruit/posts/${post.postId}?stage=${stage}`}
                              aria-label={`${STAGE_LABEL[stage]} ${count}명 보기`}
                              className={cn(
                                'relative z-10 flex h-8 items-center gap-1 rounded-lg px-2 whitespace-nowrap hover:bg-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                                count === 0 ? 'text-fg-faint' : 'text-fg-sub',
                              )}
                            >
                              {STAGE_LABEL[stage]}
                              <span
                                className={cn(
                                  'font-semibold tabular-nums',
                                  stageCountText(stage, count),
                                )}
                              >
                                {count}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default RecruitPage;
