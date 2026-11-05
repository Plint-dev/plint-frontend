import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';

import PostingSummary from '@/components/recruit/PostingSummary';
import { REQUIREMENT_LABEL } from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useToast from '@/components/ui/useToast';
import { MATCH_TOTAL, MOCK_TEAM_POSTS } from '@/mocks/findTeam';

// 18c 팀 찾기 · 공고 상세
const TeamPostPage = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isReportOpen, setIsReportOpen] = useState(false);
  // TODO: 공고 상세 API 연결
  const post = MOCK_TEAM_POSTS.find((item) => String(item.id) === postId);

  if (!post) return <Navigate to="/find-team" replace />;

  return (
    <div className="flex flex-col gap-5">
      <Link
        to="/find-team"
        className="self-start text-[13px] leading-normal text-fg-sub hover:text-fg"
      >
        ← 공고 목록
      </Link>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            {post.teamName} · {post.projectName}
          </h1>
          <p className="text-[13px] leading-normal text-fg-sub">
            {post.deadline} 마감 · 지금 모집 중
          </p>
        </div>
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
            disabled={post.isApplied}
            onClick={() => navigate(`/find-team/posts/${post.id}/apply`)}
          >
            {post.isApplied ? '지원함' : '지원하기'}
          </Button>
        </div>
      </div>

      <div className="flex items-start gap-4">
        <div className="flex-1 rounded-xl bg-subtle px-4 pt-5 pb-4">
          <PostingSummary posting={post} team={post.team} />
        </div>
        <div className="flex w-[330px] shrink-0 flex-col gap-4">
          <section className="flex flex-col gap-2 rounded-xl bg-subtle px-4 pt-5 pb-4 text-[13px] leading-normal">
            <h2 className="text-sm font-semibold">내 프로필과 맞는 정도</h2>
            <p className="font-medium text-primary">
              조건 {MATCH_TOTAL}개 중 {post.matched.length}개가 맞아요
            </p>
            <ul className="flex flex-col gap-1.5">
              {post.matched.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span aria-hidden="true" className="text-success">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-2 rounded-xl bg-subtle px-4 pt-5 pb-4 text-[13px] leading-normal">
            <h2 className="text-sm font-semibold">지원할 때 필요한 것</h2>
            <dl className="grid grid-cols-[90px_1fr] gap-y-1.5">
              <dt className="text-fg-sub">포트폴리오</dt>
              <dd>{REQUIREMENT_LABEL[post.portfolio]}</dd>
              <dt className="text-fg-sub">GitHub 링크</dt>
              <dd>{REQUIREMENT_LABEL[post.github]}</dd>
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
        confirmLabel="신고"
        onConfirm={() => {
          // TODO: 공고 신고 API 연결
          setIsReportOpen(false);
          showToast({ message: '신고를 접수했어요' });
        }}
        onCancel={() => setIsReportOpen(false)}
      />
    </div>
  );
};

export default TeamPostPage;
