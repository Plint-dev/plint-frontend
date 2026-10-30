import { useState } from 'react';

import StatusDot from '@/components/ui/StatusDot';
import { cn } from '@/lib/cn';

import type { TaskPullRequest } from '@/mocks/task';

interface PullRequestListProps {
  pullRequests: TaskPullRequest[];
}

// TODO: GitHub 저장소 주소를 연결 정보(TSK-12)에서 받아 교체
const prUrl = (number: number) =>
  `https://github.com/Plint-dev/plint-frontend/pull/${number}`;

// 11a PR 목록: 줄을 누르면 리뷰 · 빌드 결과와 커밋이 펼쳐짐 (최신 커밋이 맨 위)
const PullRequestList = ({ pullRequests }: PullRequestListProps) => {
  const [openNumber, setOpenNumber] = useState<number | null>(
    pullRequests[0]?.number ?? null,
  );

  return (
    <ul className="overflow-hidden rounded-xl border border-line">
      {pullRequests.map((pr) => {
        const isOpen = openNumber === pr.number;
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
                color={pr.state === 'MERGED' ? 'green' : 'blue'}
                label={pr.state === 'MERGED' ? '머지됨' : '열림'}
              />
              <span className="text-xs text-fg-muted">
                {pr.author} · 커밋 {pr.commits.length} · {pr.date}
              </span>
              <a
                href={prUrl(pr.number)}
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
                <div className="flex gap-2 text-xs font-medium text-success">
                  {pr.review && (
                    <span className="rounded-full bg-success-soft px-2.5 py-1">
                      ✓ 리뷰 승인 · {pr.review}
                    </span>
                  )}
                  {pr.isCheckPassed && (
                    <span className="rounded-full bg-success-soft px-2.5 py-1">
                      ✓ 빌드 · 테스트 통과
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-2 rounded-lg bg-subtle px-4 py-3">
                  <p className="text-xs text-fg-sub">
                    커밋 {pr.commits.length}
                  </p>
                  <ul className="flex flex-col gap-2">
                    {pr.commits.map((commit, index) => (
                      <li
                        key={`${commit.time} ${commit.message}`}
                        className="flex items-center gap-3"
                      >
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
                          {commit.time}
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
