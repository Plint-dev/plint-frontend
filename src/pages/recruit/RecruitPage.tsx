import { useNavigate, useSearchParams } from 'react-router';

import PageTop from '@/components/layout/PageTop';
import LoadingText from '@/components/recruit/LoadingText';
import PostTitle from '@/components/recruit/PostTitle';
import {
  formatDay,
  formatRoleCounts,
  POST_STATUS_LABEL,
  STAGES,
} from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import CreateButton from '@/components/ui/CreateButton';
import Tabs from '@/components/ui/Tabs';
import { useMember } from '@/features/auth/member';
import { useTeamPosts } from '@/features/matching/hooks';
import { getErrorMessage } from '@/lib/apiError';

import type { PostStatus, TeamJobPost } from '@/features/matching/types';

const STATUS_TABS: PostStatus[] = ['OPEN', 'DRAFT', 'CLOSED'];

const EMPTY_TAB_TEXT: Record<PostStatus, string> = {
  OPEN: '게시 중인 공고가 없어요',
  DRAFT: '임시 저장한 공고가 없어요',
  CLOSED: '마감한 공고가 없어요',
};

const isPostStatus = (value: string | null): value is PostStatus =>
  STATUS_TABS.includes(value as PostStatus);

const totalApplicants = (post: TeamJobPost) =>
  STAGES.reduce((sum, stage) => sum + (post.applicationCounts[stage] ?? 0), 0);

// 17 팀원 모집 · 공고 목록 (대표 관리자). 공고를 누르면 공고 상세(지원자), 임시 저장은 이어서 쓰기
const RecruitPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { team } = useMember();
  const postsQuery = useTeamPosts(team.teamId);
  const posts = postsQuery.data ?? [];
  const countOf = (status: PostStatus) =>
    posts.filter((post) => post.status === status).length;
  // 고른 탭은 주소에 남겨 상세에서 돌아와도 그대로. 없으면 게시 중, 비었으면 공고가 있는 탭
  const tabParam = searchParams.get('status');
  const tab: PostStatus = isPostStatus(tabParam)
    ? tabParam
    : (STATUS_TABS.find((status) => countOf(status) > 0) ?? 'OPEN');
  const visible = posts.filter((post) => post.status === tab);

  const title = (
    <div className="flex items-center justify-between">
      <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
        팀원 모집
      </h1>
      {posts.length > 0 && (
        <CreateButton onClick={() => navigate('/recruit/new')}>
          공고 추가
        </CreateButton>
      )}
    </div>
  );

  if (postsQuery.isPending) {
    return <LoadingText>공고를 불러오는 중이에요…</LoadingText>;
  }
  if (postsQuery.isError) {
    return (
      <div className="flex flex-col gap-6">
        <PageTop>{title}</PageTop>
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
      <div className="flex flex-col gap-6">
        <PageTop>{title}</PageTop>
        <div className="flex flex-col items-center gap-4 rounded-xl bg-subtle py-20">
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

  const openPost = (post: TeamJobPost) =>
    navigate(
      post.status === 'DRAFT'
        ? `/recruit/new?postId=${post.postId}`
        : `/recruit/posts/${post.postId}`,
    );

  return (
    <div className="flex flex-col gap-5">
      <PageTop endsWithTabs gap={5}>
        {title}
        <Tabs
          hasLine={false}
          label="공고 상태"
          items={STATUS_TABS.map((status) => ({
            value: status,
            label: `${POST_STATUS_LABEL[status]} ${countOf(status)}`,
          }))}
          value={tab}
          onChange={(value) => setSearchParams({ status: value })}
        />
      </PageTop>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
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
        <table className="w-full table-fixed text-[13px] leading-normal">
          <thead>
            <tr className="border-b border-line text-left text-xs text-fg-sub">
              <th scope="col" className="px-2 py-2.5 font-normal">
                공고
              </th>
              <th scope="col" className="w-[260px] py-2.5 font-normal">
                모집 역할
              </th>
              <th scope="col" className="w-[100px] py-2.5 font-normal">
                마감일
              </th>
              <th scope="col" className="w-[120px] py-2.5 font-normal">
                지원자
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((post) => {
              const newCount = post.applicationCounts.APPLIED ?? 0;
              return (
                <tr
                  key={post.postId}
                  className="cursor-pointer border-b border-line hover:bg-subtle"
                  onClick={() => openPost(post)}
                >
                  <td className="px-2 py-3">
                    {/* 키보드로도 열 수 있게 제목을 버튼으로 (행 전체 클릭과 같은 동작) */}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openPost(post);
                      }}
                      className="max-w-full cursor-pointer truncate text-left font-medium"
                    >
                      <PostTitle title={post.title} roles={post.roles} />
                    </button>
                  </td>
                  <td className="truncate py-3 text-fg-sub">
                    {formatRoleCounts(post.roles) || '–'}
                  </td>
                  <td className="py-3">
                    {post.deadline ? formatDay(post.deadline) : '–'}
                  </td>
                  <td className="py-3">
                    {totalApplicants(post)}명
                    {newCount > 0 && (
                      <span className="ml-1.5 font-semibold text-primary">
                        새 {newCount}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default RecruitPage;
