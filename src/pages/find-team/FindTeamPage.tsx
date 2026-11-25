import JobPostBoard from '@/components/find-team/JobPostBoard';
import PageTop from '@/components/layout/PageTop';

// 18b 팀 찾기 · 공고 목록 (MAT-03, 내 프로필과 맞는 순)
const FindTeamPage = () => (
  <JobPostBoard
    postPath={(postId) => `/find-team/posts/${postId}`}
    renderHeader={(filters, total) => (
      <PageTop gap={6} bleed>
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            모집 공고
          </h1>
          <p className="text-[13px] leading-normal text-fg-sub">
            내 프로필과 조건이 맞는 순으로 보여 드려요
            {total !== undefined && ` · 공고 ${total}개`}
          </p>
        </div>
        {filters}
      </PageTop>
    )}
  />
);

export default FindTeamPage;
