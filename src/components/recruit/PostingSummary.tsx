import {
  formatPeriod,
  WORK_TYPE_LABEL,
} from '@/components/recruit/recruitLabels';
import { JOB_LABEL } from '@/types/code';

import type { Period, RoleCount, WorkType } from '@/features/matching/types';

interface PostingContent {
  intro: string | null;
  roles: RoleCount[];
  period: Period | null;
  workType: WorkType | null;
  skills: string[];
}

interface PostingSummaryProps {
  posting: PostingContent;
}

// 모집 역할 (파란 점 목록)
export const PostingRoles = ({ roles }: { roles: RoleCount[] }) => (
  <ul className="flex flex-wrap gap-3 text-xs font-medium text-primary">
    {roles.map((role) => (
      <li key={role.role} className="flex items-center gap-1.5">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
        {JOB_LABEL[role.role]} {role.headcount}명
      </li>
    ))}
  </ul>
);

// 조건: 기간 · 근무 형태 · 필요한 기술
export const PostingConditions = ({
  posting,
}: {
  posting: Pick<PostingContent, 'period' | 'workType' | 'skills'>;
}) => (
  <dl className="grid grid-cols-[76px_1fr] gap-y-1.5">
    <dt className="text-fg-sub">기간</dt>
    <dd>{formatPeriod(posting.period)}</dd>
    <dt className="text-fg-sub">근무 형태</dt>
    <dd>{posting.workType ? WORK_TYPE_LABEL[posting.workType] : '-'}</dd>
    <dt className="text-fg-sub">필요한 기술</dt>
    <dd>{posting.skills.join(', ') || '-'}</dd>
  </dl>
);

// 공고 내용: 프로젝트 소개 · 모집 역할 · 조건 (17c 미리 보기)
const PostingSummary = ({ posting }: PostingSummaryProps) => (
  <div className="flex flex-col gap-4 text-[13px] leading-normal">
    <section className="flex flex-col gap-2 border-b border-line pb-4">
      <h3 className="text-sm font-semibold">프로젝트 소개</h3>
      <p className="whitespace-pre-wrap">{posting.intro || '-'}</p>
    </section>
    <section className="flex flex-col gap-2 border-b border-line pb-4">
      <h3 className="text-sm font-semibold">모집 역할</h3>
      <PostingRoles roles={posting.roles} />
    </section>
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">조건</h3>
      <PostingConditions posting={posting} />
    </section>
  </div>
);

export default PostingSummary;
