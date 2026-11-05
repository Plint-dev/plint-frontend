import { useState } from 'react';
import { Link } from 'react-router';

import {
  PHASE_LABEL,
  WORK_TYPE_LABEL,
} from '@/components/recruit/recruitLabels';
import Select from '@/components/ui/Select';
import { cn } from '@/lib/cn';
import {
  MATCH_TOTAL,
  MOCK_SEEKER_PROFILE,
  MOCK_TEAM_POSTS,
  MOCK_TEAM_POST_TOTAL,
} from '@/mocks/findTeam';
import { JOB_LABEL } from '@/types/code';

import type { ProjectPhase, WorkType } from '@/mocks/recruit';
import type { Job } from '@/types/code';

type SortKey = 'MATCH' | 'DEADLINE';

const ALL = '';

const toOptions = <T extends string>(labels: Record<T, string>) => [
  { value: ALL, label: '전체' },
  ...(Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  })),
];

const SKILLS = [...new Set(MOCK_TEAM_POSTS.flatMap((post) => post.skills))];

// 고른 필터는 검은 칩
const filterClass = (isOn: boolean) =>
  isOn ? 'bg-dark! text-white! [&+svg]:text-white!' : undefined;

// 18b 팀 찾기 · 공고 목록 (내 프로필과 맞는 순)
const FindTeamPage = () => {
  const profile = MOCK_SEEKER_PROFILE;
  // TODO: 공고 목록 API 연결. 필터 · 정렬은 서버에서
  const [job, setJob] = useState<Job | typeof ALL>(profile.jobs[0] ?? ALL);
  const [skill, setSkill] = useState(ALL);
  const [workType, setWorkType] = useState<WorkType | typeof ALL>(
    profile.workType,
  );
  const [phase, setPhase] = useState<ProjectPhase | typeof ALL>(ALL);
  const [sort, setSort] = useState<SortKey>('MATCH');

  const visible = MOCK_TEAM_POSTS.filter(
    (post) =>
      (!job || post.roles.some((role) => role.job === job)) &&
      (!skill || post.skills.includes(skill)) &&
      (!workType || post.workType === workType) &&
      (!phase || post.phase === phase),
  ).sort((a, b) =>
    sort === 'MATCH'
      ? b.matched.length - a.matched.length
      : a.daysLeft - b.daysLeft,
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          팀 찾기
        </h1>
        <p className="text-[13px] leading-normal text-fg-sub">
          내 프로필과 조건이 맞는 순으로 보여 드려요 · 공고{' '}
          {MOCK_TEAM_POST_TOTAL}개 중 {visible.length}개
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-[13px] leading-normal text-fg-sub">
        <span>역할</span>
        <Select
          aria-label="역할"
          value={job}
          options={toOptions(JOB_LABEL)}
          className={filterClass(Boolean(job))}
          onChange={(event) => setJob(event.target.value as Job)}
        />
        <span>기술</span>
        <Select
          aria-label="기술"
          value={skill}
          options={[
            { value: ALL, label: '전체' },
            ...SKILLS.map((value) => ({ value, label: value })),
          ]}
          className={filterClass(Boolean(skill))}
          onChange={(event) => setSkill(event.target.value)}
        />
        <span>근무 형태</span>
        <Select
          aria-label="근무 형태"
          value={workType}
          options={toOptions(WORK_TYPE_LABEL)}
          className={filterClass(Boolean(workType))}
          onChange={(event) => setWorkType(event.target.value as WorkType)}
        />
        <span>진행 단계</span>
        <Select
          aria-label="진행 단계"
          value={phase}
          options={toOptions(PHASE_LABEL)}
          className={filterClass(Boolean(phase))}
          onChange={(event) => setPhase(event.target.value as ProjectPhase)}
        />
        <Select
          aria-label="정렬"
          value={sort}
          options={[
            { value: 'MATCH', label: '조건이 맞는 순' },
            { value: 'DEADLINE', label: '마감이 가까운 순' },
          ]}
          onChange={(event) => setSort(event.target.value as SortKey)}
        />
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl bg-subtle py-16 text-center text-sm leading-normal text-fg-sub">
          조건에 맞는 공고가 없어요. 필터를 줄여 보세요
        </p>
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-xl bg-subtle">
          {visible.map((post) => {
            const isFullMatch = post.matched.length === MATCH_TOTAL;
            return (
              <li
                key={post.id}
                className="flex items-center gap-6 border-b border-line px-4 py-4 last:border-b-0"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm leading-normal font-semibold">
                      {post.teamName} · {post.projectName}
                    </span>
                    {post.roles.map((role) => (
                      <span
                        key={role.job}
                        className="flex items-center gap-1 text-xs leading-normal font-medium text-primary"
                      >
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-primary"
                        />
                        {JOB_LABEL[role.job]} {role.count}명
                      </span>
                    ))}
                    {post.isApplied && (
                      <span className="flex items-center gap-1 text-xs leading-normal font-medium text-success">
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-success"
                        />
                        지원함
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] leading-normal">
                    {PHASE_LABEL[post.phase]} · {WORK_TYPE_LABEL[post.workType]}{' '}
                    · {post.weeklyHours} ·{' '}
                    {post.period.replaceAll('2026-', '').replaceAll('-', '/')}
                  </p>
                  <p className="text-xs leading-normal text-fg-sub">
                    필요한 기술: {post.skills.join(', ')}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                  <span
                    className={cn(
                      'text-[13px] leading-normal font-medium',
                      isFullMatch || post.matched.length >= 3
                        ? 'text-primary'
                        : 'text-fg',
                    )}
                  >
                    조건 {MATCH_TOTAL}개 중 {post.matched.length}개가 맞아요
                  </span>
                  <span
                    className={cn(
                      'text-xs leading-normal',
                      post.daysLeft <= 3 ? 'text-conflict' : 'text-fg-sub',
                    )}
                  >
                    {post.deadline} 마감
                    {post.daysLeft <= 3 && ` · ${post.daysLeft}일 남음`}
                  </span>
                </div>
                <Link
                  to={`/find-team/posts/${post.id}`}
                  className="shrink-0 text-[13px] leading-normal font-medium text-primary hover:underline"
                >
                  공고 보기
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default FindTeamPage;
