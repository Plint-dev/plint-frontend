import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import {
  daysUntil,
  formatDayWithWeekday,
  formatPeriod,
  WORK_TYPE_LABEL,
} from '@/components/recruit/recruitLabels';
import SkillFilterChip from '@/components/find-team/SkillFilterChip';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import MultiFilterChip from '@/components/ui/MultiFilterChip';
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

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 300;

const SORT_OPTIONS: { value: JobPostSort; label: string }[] = [
  { value: 'latest', label: '최신순' },
  { value: 'oldest', label: '오래된순' },
  { value: 'views', label: '조회순' },
  { value: 'deadline', label: '마감 가까운 순' },
  { value: 'match', label: '내 조건과 맞는 순' },
];

const ROLE_OPTIONS = (Object.keys(JOB_LABEL) as Job[]).map((value) => ({
  value,
  label: JOB_LABEL[value],
}));

// 온 · 오프라인 모두인 공고는 어느 쪽을 골라도 보임
const WORK_TYPE_OPTIONS = (['ONLINE', 'OFFLINE'] as WorkType[]).map(
  (value) => ({ value, label: WORK_TYPE_LABEL[value] }),
);

// 18b 팀 찾기 · 공고 목록 (MAT-03). 기본은 모든 공고 최신순, 고른 조건으로만 거름
const FindTeamPage = () => {
  const profileQuery = useProfile();
  const [sort, setSort] = useState<JobPostSort>('latest');
  const [roles, setRoles] = useState<Job[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  // 검색어는 입력을 멈춘 뒤 보내고 첫 페이지로
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(query.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  const params: JobPostListParams = {
    q: searchQuery || undefined,
    roles: roles.length > 0 ? roles : undefined,
    skills: skills.length > 0 ? skills : undefined,
    workTypes: workTypes.length > 0 ? workTypes : undefined,
    sort,
    page,
    size: PAGE_SIZE,
  };
  const postsQuery = useJobPosts(params);
  // 작성 시간("N시간 전")의 기준 시각: 목록을 받은 시각 (카드는 받은 뒤에만 보임)
  const now = new Date(postsQuery.dataUpdatedAt).toISOString();
  const data = postsQuery.data;
  const posts = data?.items ?? [];
  // 기술 필터의 '기타' 묶음: 내 프로필 기술 + 지금 보이는 공고의 기술 (기본 목록에 없는 것만 보임)
  const extraSkills = [
    ...(profileQuery.data?.skills ?? []),
    ...posts.flatMap((post) => post.skills),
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
          {data && (
            <p className="text-[13px] leading-normal text-fg-sub">
              공고 {data.totalElements}개
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 정렬은 맨 왼쪽 */}
          <Select
            aria-label="정렬"
            variant="filter"
            value={sort}
            options={SORT_OPTIONS}
            onChange={(value) => changeFilter(setSort)(value as JobPostSort)}
          />
          <MultiFilterChip
            label="역할"
            options={ROLE_OPTIONS}
            values={roles}
            onChange={(values) => changeFilter(setRoles)(values as Job[])}
          />
          <SkillFilterChip
            values={skills}
            extraSkills={extraSkills}
            onChange={changeFilter(setSkills)}
          />
          <MultiFilterChip
            label="근무 형태"
            options={WORK_TYPE_OPTIONS}
            values={workTypes}
            onChange={(values) =>
              changeFilter(setWorkTypes)(values as WorkType[])
            }
          />
          {/* 검색은 남는 폭 전부 (좁으면 줄바꿈) */}
          <input
            type="search"
            aria-label="공고 검색"
            placeholder="제목, 팀 이름 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-10 min-w-[240px] flex-1 rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-sub focus:border-primary"
          />
        </div>
      </PageTop>

      {needsProfile && (
        <div className="flex items-center gap-3 rounded-xl bg-primary-soft px-4 py-3.5 text-[13px] leading-normal">
          <p className="flex-1">
            프로필을 만들면 공고마다 내 역할 · 기술과 얼마나 맞는지 보여 드려요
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
          조건에 맞는 공고가 없어요. 필터나 검색어를 줄여 보세요
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {posts.map((post) => {
            const { matched, total } = post.match;
            const daysLeft = post.deadline ? daysUntil(post.deadline) : null;
            const isUrgent =
              daysLeft !== null && daysLeft >= 0 && daysLeft <= 3;
            const teamName = post.teamName;
            // 한 줄 요약: 진행 방식 · 기간 (마감은 오른쪽 칸)
            const summary = [
              post.workType && WORK_TYPE_LABEL[post.workType],
              formatPeriod(post.period),
            ].filter(Boolean);
            return (
              <li
                key={post.postId}
                className="relative flex items-stretch gap-4 rounded-2xl border border-line bg-surface px-6 py-5 shadow-[0_1px_3px_rgb(0_0_0/0.04)] transition-colors hover:bg-subtle has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary"
              >
                {/* 왼쪽 칸: 배지 · 제목 · 요약 · 작성 시간 · 조회 수 · 맞는 조건 수 */}
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  {/* 모집중 라벨 + D-day. 3일 이하 남으면 둘 다 빨간색 */}
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'rounded-md px-2 py-0.5 text-xs leading-normal font-medium',
                        isUrgent
                          ? 'bg-danger-soft text-danger'
                          : 'bg-success-soft text-success',
                      )}
                    >
                      모집중
                    </span>
                    {daysLeft !== null && (
                      <span
                        className={cn(
                          'text-[15px] leading-normal font-semibold',
                          isUrgent ? 'text-danger' : 'text-fg',
                        )}
                      >
                        {daysLeft === 0 ? '오늘 마감' : `D-${daysLeft}`}
                      </span>
                    )}
                  </div>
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
                  <p className="mt-1 flex flex-wrap items-center gap-x-1 text-[13px] leading-normal text-fg-sub">
                    {post.createdAt && (
                      <>
                        <span>{formatRelativeTime(post.createdAt, now)}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span>조회 {post.viewCount ?? 0}</span>
                    {!needsProfile && (
                      <>
                        <span aria-hidden="true">·</span>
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
                      </>
                    )}
                  </p>
                </div>
                {/* 오른쪽 칸: 위 팀, 아래 마감 날짜. 너비 상한 넘으면 팀 이름 말줄임 */}
                <div className="flex max-w-40 shrink-0 flex-col items-end justify-between gap-3 text-[13px] leading-normal">
                  <div className="flex max-w-full items-center gap-2">
                    <Avatar name={teamName} />
                    <span className="truncate font-medium">{teamName}</span>
                  </div>
                  <span className="text-fg-sub">
                    {post.deadline
                      ? `~${formatDayWithWeekday(post.deadline)}`
                      : '마감일 없음'}
                  </span>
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
