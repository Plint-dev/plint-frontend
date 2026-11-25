import { useState } from 'react';
import { Link } from 'react-router';

import {
  daysUntil,
  formatPeriod,
  WORK_TYPE_LABEL,
} from '@/components/recruit/recruitLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import PageTop from '@/components/layout/PageTop';
import { useJobPosts, useProfile } from '@/features/matching/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { formatRelativeTime } from '@/lib/date';
import { JOB_LABEL } from '@/types/code';

import type {
  JobPostListParams,
  JobPostSort,
  WorkType,
} from '@/features/matching/types';
import type { Job } from '@/types/code';

const ALL = '';
const PAGE_SIZE = 20;

const toOptions = <T extends string>(
  labels: Record<T, string>,
  allLabel = '전체',
) => [
  { value: ALL, label: allLabel },
  ...(Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  })),
];

// 'YYYY-MM-DD' → 'M월 D일'
const formatMonthDayKo = (value: string) =>
  `${Number(value.slice(5, 7))}월 ${Number(value.slice(8, 10))}일`;

// 고른 필터는 검은 칩
const filterClass = (isOn: boolean) =>
  isOn ? 'bg-dark! text-white! [&+svg]:text-white!' : undefined;

// 18b 팀 찾기 · 공고 목록 (MAT-03, 내 프로필과 맞는 순)
const FindTeamPage = () => {
  const profileQuery = useProfile();
  // 역할 · 기술을 비우면 서버가 내 프로필 값으로 거름
  const [job, setJob] = useState<Job | typeof ALL>(ALL);
  const [skill, setSkill] = useState(ALL);
  const [workType, setWorkType] = useState<WorkType | typeof ALL>(ALL);
  const [sort, setSort] = useState<JobPostSort>('match');
  const [page, setPage] = useState(1);

  const params: JobPostListParams = {
    roles: job ? [job] : undefined,
    skills: skill ? [skill] : undefined,
    workType: workType || undefined,
    sort,
    page,
    size: PAGE_SIZE,
  };
  const postsQuery = useJobPosts(params);
  // 작성 시간("N시간 전")의 기준 시각: 목록을 받은 시각 (카드는 받은 뒤에만 보임)
  const now = new Date(postsQuery.dataUpdatedAt).toISOString();
  const data = postsQuery.data;
  const posts = data?.items ?? [];
  // 기술 필터: 내 프로필 기술 + 지금 보이는 공고의 기술
  const skillOptions = [
    ...new Set([
      ...(profileQuery.data?.skills ?? []),
      ...posts.flatMap((post) => post.skills),
      ...(skill ? [skill] : []),
    ]),
  ];
  const changeFilter =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };
  const needsProfile =
    profileQuery.data?.exists === false ||
    isApiError(postsQuery.error, 'MATCH_400_PROFILE_REQUIRED');

  return (
    <div className="flex flex-col gap-6">
      <PageTop gap={6} bleed>
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            모집 공고
          </h1>
          <p className="text-[13px] leading-normal text-fg-sub">
            내 프로필과 조건이 맞는 순으로 보여 드려요
            {data && ` · 공고 ${data.totalElements}개`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-[13px] leading-normal text-fg-sub">
          <span>역할</span>
          <Select
            aria-label="역할"
            value={job}
            options={toOptions(JOB_LABEL, '내 프로필 기준')}
            className={filterClass(Boolean(job))}
            onChange={(event) =>
              changeFilter(setJob)(event.target.value as Job)
            }
          />
          <span>기술</span>
          <Select
            aria-label="기술"
            value={skill}
            options={[
              { value: ALL, label: '내 프로필 기준' },
              ...skillOptions.map((value) => ({ value, label: value })),
            ]}
            className={filterClass(Boolean(skill))}
            onChange={(event) => changeFilter(setSkill)(event.target.value)}
          />
          <span>근무 형태</span>
          <Select
            aria-label="근무 형태"
            value={workType}
            options={toOptions(WORK_TYPE_LABEL)}
            className={filterClass(Boolean(workType))}
            onChange={(event) =>
              changeFilter(setWorkType)(event.target.value as WorkType)
            }
          />
          <Select
            aria-label="정렬"
            value={sort}
            options={[
              { value: 'match', label: '조건이 맞는 순' },
              { value: 'deadline', label: '마감이 가까운 순' },
              { value: 'latest', label: '최근 올라온 순' },
            ]}
            onChange={(event) =>
              changeFilter(setSort)(event.target.value as JobPostSort)
            }
          />
        </div>
      </PageTop>

      {needsProfile && (
        <div className="flex items-center gap-3 rounded-xl bg-primary-soft px-4 py-3.5 text-[13px] leading-normal">
          <p className="flex-1">
            프로필을 만들면 내 역할 · 기술과 맞는 공고를 먼저 보여 드려요
          </p>
          <Link
            to="/find-team/profile"
            className="font-medium text-primary hover:underline"
          >
            프로필 만들기
          </Link>
        </div>
      )}

      {postsQuery.isPending ? (
        <p role="status" className="py-16 text-center text-sm text-fg-sub">
          공고를 불러오는 중이에요…
        </p>
      ) : postsQuery.isError ? (
        needsProfile ? null : (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-fg-sub">
              {getErrorMessage(postsQuery.error)}
            </p>
            <Button variant="outline" onClick={() => void postsQuery.refetch()}>
              다시 시도
            </Button>
          </div>
        )
      ) : posts.length === 0 ? (
        <p className="rounded-xl bg-subtle py-16 text-center text-sm leading-normal text-fg-sub">
          조건에 맞는 공고가 없어요. 필터를 줄여 보세요
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {posts.map((post) => {
            const { matched, total } = post.match;
            const daysLeft = post.deadline ? daysUntil(post.deadline) : null;
            const isUrgent =
              daysLeft !== null && daysLeft >= 0 && daysLeft <= 3;
            const teamName = post.teamName;
            // 한 줄 요약: 진행 방식 · 기간 · 마감 M월 D일
            const summary = [
              post.workType && WORK_TYPE_LABEL[post.workType],
              formatPeriod(post.period),
              post.deadline && `마감 ${formatMonthDayKo(post.deadline)}`,
            ].filter(Boolean);
            return (
              <li
                key={post.postId}
                className="relative flex items-center gap-4 rounded-2xl border border-line bg-surface px-6 py-5 shadow-[0_1px_3px_rgb(0_0_0/0.04)] transition-colors hover:bg-subtle has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary"
              >
                {/* 왼쪽 칸: 배지 · 제목 · 요약 · 작성 시간과 맞는 조건 수 */}
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <span
                    className={cn(
                      'self-start rounded-md px-2 py-0.5 text-xs leading-normal font-medium',
                      isUrgent
                        ? 'bg-conflict-soft text-conflict'
                        : 'bg-success-soft text-success',
                    )}
                  >
                    {isUrgent ? '마감 임박' : '모집중'}
                  </span>
                  {/* 제목 링크가 카드 전체를 덮어 어디를 눌러도 상세로 */}
                  <Link
                    to={`/find-team/posts/${post.postId}`}
                    className="truncate text-lg leading-normal font-semibold tracking-[-0.01em] outline-none after:absolute after:inset-0 after:rounded-2xl"
                  >
                    {post.title?.trim() || teamName}
                  </Link>
                  {summary.length > 0 && (
                    <p className="truncate text-[13px] leading-normal text-fg-sub">
                      {summary.join(' · ')}
                    </p>
                  )}
                  {(post.createdAt || !needsProfile) && (
                    <p className="mt-1 flex flex-wrap items-center gap-x-1 text-[13px] leading-normal text-fg-sub">
                      {post.createdAt && (
                        <span>{formatRelativeTime(post.createdAt, now)}</span>
                      )}
                      {post.createdAt && !needsProfile && (
                        <span aria-hidden="true">·</span>
                      )}
                      {!needsProfile && (
                        <span
                          className={cn(
                            'font-medium',
                            total > 0 && matched >= total - 1
                              ? 'text-primary'
                              : 'text-fg-sub',
                          )}
                        >
                          조건 {total}개 중 {matched}개가 맞아요
                        </span>
                      )}
                    </p>
                  )}
                </div>
                {/* 오른쪽 칸: 팀. 카드 세로 가운데, 너비 상한 넘으면 이름 말줄임 */}
                <div className="flex max-w-28 shrink-0 items-center gap-2 text-[13px] leading-normal sm:max-w-40">
                  <Avatar name={teamName} />
                  <span className="truncate font-medium">{teamName}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-[13px] leading-normal">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            이전
          </Button>
          <span className="text-fg-sub">
            {page} / {data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.totalPages}
            onClick={() => setPage(page + 1)}
          >
            다음
          </Button>
        </div>
      )}
    </div>
  );
};

export default FindTeamPage;
