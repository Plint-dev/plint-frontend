import {
  PHASE_LABEL,
  WORK_TYPE_LABEL,
} from '@/components/recruit/recruitLabels';
import { JOB_LABEL } from '@/types/code';

import type { RecruitPosting } from '@/mocks/recruit';

type PostingContent = Pick<
  RecruitPosting,
  'intro' | 'roles' | 'phase' | 'period' | 'workType' | 'weeklyHours' | 'skills'
>;

interface PostingSummaryProps {
  posting: PostingContent;
  // 팀 구성 (예: 6명 · 기획 1, 개발 4, 디자인 1)
  team?: string;
}

// 공고 내용: 프로젝트 소개 · 모집 역할 · 조건 (17c 미리 보기 · 18c 공고 상세)
const PostingSummary = ({ posting, team }: PostingSummaryProps) => (
  <div className="flex flex-col gap-4 text-[13px] leading-normal">
    <section className="flex flex-col gap-2 border-b border-line pb-4">
      <h3 className="text-sm font-semibold">프로젝트 소개</h3>
      <p className="whitespace-pre-wrap">{posting.intro}</p>
    </section>
    <section className="flex flex-col gap-2 border-b border-line pb-4">
      <h3 className="text-sm font-semibold">모집 역할</h3>
      <ul className="flex flex-wrap gap-3 text-xs font-medium text-primary">
        {posting.roles.map((role) => (
          <li key={role.job} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-primary"
            />
            {JOB_LABEL[role.job]} {role.count}명
          </li>
        ))}
      </ul>
    </section>
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">조건</h3>
      <dl className="grid grid-cols-[76px_1fr] gap-y-1.5">
        <dt className="text-fg-sub">진행 단계</dt>
        <dd>{PHASE_LABEL[posting.phase]}</dd>
        <dt className="text-fg-sub">기간</dt>
        <dd>{posting.period || '-'}</dd>
        <dt className="text-fg-sub">근무 형태</dt>
        <dd>
          {WORK_TYPE_LABEL[posting.workType]}
          {posting.weeklyHours && ` · ${posting.weeklyHours}`}
        </dd>
        <dt className="text-fg-sub">필요한 기술</dt>
        <dd>{posting.skills.join(', ')}</dd>
        {team && (
          <>
            <dt className="text-fg-sub">팀</dt>
            <dd>{team}</dd>
          </>
        )}
      </dl>
    </section>
  </div>
);

export default PostingSummary;
