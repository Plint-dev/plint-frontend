import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';

import LoadingText from '@/components/recruit/LoadingText';
import PostingSummary from '@/components/recruit/PostingSummary';
import { formatDay } from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import BackLink from '@/components/ui/BackLink';
import { useJobPost, useReportPost } from '@/features/matching/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';

import type { JobPostDetail } from '@/features/matching/types';

// 맞는 정도를 보는 조건 (MAT-04 matchDetail)
const MATCH_LABEL: Record<keyof JobPostDetail['matchDetail'], string> = {
  role: '역할',
  skills: '기술',
  workType: '근무 형태',
};

const STATUS_TEXT: Record<JobPostDetail['status'], string> = {
  DRAFT: '임시 저장',
  OPEN: '지금 모집 중',
  CLOSED: '모집 마감',
};

interface TeamPostPageProps {
  // 팀 화면(17 팀원 모집 › 모집 공고) 안에서 열면 true: 목록은 팀원 모집으로, 윗부분은 사이드바 옆 너비로
  isInTeam?: boolean;
}

// 18c 팀 찾기 · 공고 상세 (MAT-04)
const TeamPostPage = ({ isInTeam = false }: TeamPostPageProps) => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const reportPost = useReportPost();
  const [isReportOpen, setIsReportOpen] = useState(false);
  const id = Number(postId);
  const postQuery = useJobPost(Number.isNaN(id) ? undefined : id);
  const post = postQuery.data;
  const listPath = isInTeam ? '/recruit?view=browse' : '/find-team';

  if (Number.isNaN(id)) return <Navigate to={listPath} replace />;
  if (postQuery.isPending) {
    return <LoadingText>공고를 불러오는 중이에요…</LoadingText>;
  }
  if (!post) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-sm text-fg-sub">
          {getErrorMessage(postQuery.error)}
        </p>
        <Button variant="outline" onClick={() => navigate(listPath)}>
          공고 목록으로
        </Button>
      </div>
    );
  }
  // 라벨이 있는 조건만 (역할 · 기술 · 근무 형태)
  const matchItems = (
    Object.keys(MATCH_LABEL) as (keyof JobPostDetail['matchDetail'])[]
  ).map((key) => [key, Boolean(post.matchDetail[key])] as const);
  const matchedCount = matchItems.filter(([, isMatched]) => isMatched).length;
  const canApply = post.status === 'OPEN' && !post.applied;

  return (
    <div className="flex flex-col gap-5">
      <PageTop gap={5} bleed={!isInTeam}>
        <BackLink to={listPath}>공고 목록</BackLink>
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
              {post.title?.trim() || post.teamName}
            </h1>
            <p className="text-[13px] leading-normal text-fg-sub">
              {post.title?.trim() && `${post.teamName} · `}
              {post.deadline && `${formatDay(post.deadline)} 마감 · `}
              {STATUS_TEXT[post.status]}
            </p>
          </div>
          {/* 우리 팀 공고는 신고 · 지원할 수 없어 버튼을 숨김 */}
          {!post.isMyTeamPost && (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => setIsReportOpen(true)}
              >
                신고
              </Button>
              <Button
                size="lg"
                disabled={!canApply}
                onClick={() =>
                  navigate(`/find-team/posts/${post.postId}/apply`)
                }
              >
                {post.applied ? '지원함' : '지원하기'}
              </Button>
            </div>
          )}
        </div>
      </PageTop>

      <div className="flex items-start gap-4">
        <div className="flex-1 rounded-xl bg-subtle px-4 pt-5 pb-4">
          <PostingSummary posting={post} />
        </div>
        <div className="flex w-[330px] shrink-0 flex-col gap-4">
          <section className="flex flex-col gap-2 rounded-xl bg-subtle px-4 pt-5 pb-4 text-[13px] leading-normal">
            <h2 className="text-sm font-semibold">내 프로필과 맞는 정도</h2>
            <p className="font-medium text-primary">
              조건 {matchItems.length}개 중 {matchedCount}개가 맞아요
            </p>
            <ul className="flex flex-col gap-1.5">
              {matchItems.map(([key, isMatched]) => (
                <li
                  key={key}
                  className={cn(
                    'flex items-center gap-2',
                    !isMatched && 'text-fg-sub',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={isMatched ? 'text-success' : 'text-fg-disabled'}
                  >
                    {isMatched ? '✓' : '–'}
                  </span>
                  {MATCH_LABEL[key]}
                </li>
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-2 rounded-xl bg-subtle px-4 pt-5 pb-4 text-[13px] leading-normal">
            <h2 className="text-sm font-semibold">지원할 때 필요한 것</h2>
            <dl className="grid grid-cols-[90px_1fr] gap-y-1.5">
              <dt className="text-fg-sub">프로필</dt>
              <dd>지원용 프로필이 그대로 붙어요</dd>
              <dt className="text-fg-sub">질문</dt>
              <dd>
                {post.questions.length > 0
                  ? `${post.questions.length}개`
                  : '없음'}
              </dd>
              <dt className="text-fg-sub">면접</dt>
              <dd>{post.hasInterview ? '있음' : '없음'}</dd>
              <dt className="text-fg-sub">동의</dt>
              <dd>개인정보 수집·이용 (필수)</dd>
            </dl>
          </section>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isReportOpen}
        type="danger"
        title="이 공고를 신고할까요?"
        description="허위 · 부적절한 공고로 운영팀에 알려요. 신고한 사실은 팀에 알리지 않아요."
        confirmLabel={reportPost.isPending ? '신고하는 중…' : '신고'}
        isConfirmDisabled={reportPost.isPending}
        onConfirm={() =>
          // 사유 입력칸이 없어 reason은 null. 이미 신고함(409) · 없는 공고(404) · 우리 팀 공고(403)는 서버 문구로
          reportPost.mutate(post.postId, {
            onSuccess: () => {
              setIsReportOpen(false);
              showToast({ message: '신고를 접수했어요' });
            },
            onError: (error) => {
              setIsReportOpen(false);
              showApiError(error);
            },
          })
        }
        onCancel={() => {
          if (!reportPost.isPending) setIsReportOpen(false);
        }}
      />
    </div>
  );
};

export default TeamPostPage;
