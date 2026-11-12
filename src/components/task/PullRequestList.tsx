import { useState } from 'react';

import StatusDot from '@/components/ui/StatusDot';
import { cn } from '@/lib/cn';

import type { PullRequestState, TaskPullRequest } from '@/features/task/types';

interface PullRequestListProps {
  pullRequests: TaskPullRequest[];
  // 연결 끊기 (TSK-17)
  onUnlink: (pr: TaskPullRequest) => void;
}

const STATE_DOT: Record<
  PullRequestState,
  { color: 'green' | 'blue' | 'gray'; label: string }
> = {
  MERGED: { color: 'green', label: '머지됨' },
  OPEN: { color: 'blue', label: '열림' },
  CLOSED: { color: 'gray', label: '닫힘' },
};

const REVIEW_LABEL: Record<string, { label: string; isOk: boolean }> = {
  APPROVED: { label: '✓ 리뷰 승인', isOk: true },
  CHANGES_REQUESTED: { label: '리뷰 수정 요청', isOk: false },
};

const CHECKS_LABEL: Record<string, { label: string; isOk: boolean }> = {
  SUCCESS: { label: '✓ 빌드 · 테스트 통과', isOk: true },
  FAILURE: { label: '빌드 · 테스트 실패', isOk: false },
  PENDING: { label: '빌드 · 테스트 중', isOk: false },
};

// 2026-10-20T14:05:00+09:00 → 10/20 14:05
const formatTime = (value: string) => {
  const date = new Date(value);
  const time = date.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${date.getMonth() + 1}/${date.getDate()} ${time}`;
};

// 11a PR 목록: 줄을 누르면 리뷰 · 빌드 결과와 커밋이 펼쳐짐 (최신 커밋이 맨 위)
const PullRequestList = ({ pullRequests, onUnlink }: PullRequestListProps) => {
  const [openNumber, setOpenNumber] = useState<number | null>(
    pullRequests[0]?.number ?? null,
  );

  return (
    <ul className="overflow-hidden rounded-xl border border-line">
      {pullRequests.map((pr) => {
        const isOpen = openNumber === pr.number;
        // 최신 커밋이 맨 위
        const commits = [...pr.commits].sort((a, b) =>
          b.committedAt.localeCompare(a.committedAt),
        );
        const badges = [
          pr.review ? REVIEW_LABEL[pr.review] : undefined,
          pr.checks ? CHECKS_LABEL[pr.checks] : undefined,
        ].filter((badge) => badge !== undefined);
        return (
          <li
            key={pr.number}
            className="border-line text-[13px] leading-normal [&:not(:last-child)]:border-b"
          >
            <div className="flex items-center gap-3 px-4 py-3">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenNumber(isOpen ? null : pr.number)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'text-[10px] text-fg-sub transition-transform',
                    isOpen && 'rotate-90',
                  )}
                >
                  ▶
                </span>
                <span className="text-fg-muted">#{pr.number}</span>
                <span className="truncate text-sm font-semibold">
                  {pr.title}
                </span>
              </button>
              <StatusDot
                color={STATE_DOT[pr.state].color}
                label={STATE_DOT[pr.state].label}
              />
              <span className="text-xs text-fg-muted">
                {pr.author && `${pr.author} · `}커밋 {pr.commits.length}
                {commits[0] && ` · ${formatTime(commits[0].committedAt)}`}
              </span>
              <a
                href={pr.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`#${pr.number} GitHub에서 열기`}
                className="text-fg-sub hover:text-fg"
              >
                <span aria-hidden="true">↗</span>
              </a>
            </div>
            {isOpen && (
              <div className="flex flex-col gap-3 px-4 pb-4 pl-11">
                <div className="flex items-center gap-2 text-xs font-medium">
                  {badges.map((badge) => (
                    <span
                      key={badge.label}
                      className={cn(
                        'rounded-full px-2.5 py-1',
                        badge.isOk
                          ? 'bg-success-soft text-success'
                          : 'bg-subtle text-fg-sub',
                      )}
                    >
                      {badge.label}
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => onUnlink(pr)}
                    className="ml-auto cursor-pointer text-fg-sub hover:text-fg"
                  >
                    연결 끊기
                  </button>
                </div>
                <div className="flex flex-col gap-2 rounded-lg bg-subtle px-4 py-3">
                  <p className="text-xs text-fg-sub">
                    커밋 {pr.commits.length}
                  </p>
                  <ul className="flex flex-col gap-2">
                    {commits.map((commit, index) => (
                      <li key={commit.sha} className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'size-2 shrink-0 rounded-full border border-fg',
                            index === 0 && 'bg-fg',
                          )}
                        />
                        <span className="flex-1 truncate">
                          {commit.message}
                        </span>
                        <span className="font-mono text-xs text-fg-muted">
                          {formatTime(commit.committedAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default PullRequestList;
