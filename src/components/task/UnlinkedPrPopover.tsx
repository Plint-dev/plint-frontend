import { useCallback, useState } from 'react';

import Button from '@/components/ui/Button';
import Popover from '@/components/ui/Popover';

import type { ProjectPullRequest } from '@/features/task/types';

interface LinkTarget {
  taskId: number;
  label: string;
  title: string;
}

interface UnlinkedPrPopoverProps {
  pullRequests: ProjectPullRequest[];
  // 연결할 수 있는 태스크 (번호 · 제목)
  tasks: LinkTarget[];
  onLink: (pr: ProjectPullRequest, task: LinkTarget) => void;
}

// 10f 번호 없는 PR: 커밋 · PR 제목에 T-번호가 없어 자동으로 못 묶은 PR
const UnlinkedPrPopover = ({
  pullRequests,
  tasks,
  onLink,
}: UnlinkedPrPopoverProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pickingNumber, setPickingNumber] = useState<number | null>(null);
  const close = useCallback(() => {
    setIsOpen(false);
    setPickingNumber(null);
  }, []);

  return (
    <Popover
      isOpen={isOpen}
      onClose={close}
      panelClassName="left-0 w-[320px] p-1.5"
      trigger={
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => (isOpen ? close() : setIsOpen(true))}
          className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-secondary px-3 text-[13px] leading-normal text-fg-sub aria-expanded:bg-surface aria-expanded:outline-[1.5px] aria-expanded:outline-fg"
        >
          번호 없는 PR
          <span className="font-semibold text-primary">
            {pullRequests.length}
          </span>
        </button>
      }
    >
      <ul className="flex flex-col">
        {pullRequests.map((pr) => (
          <li key={pr.number} className="flex flex-col gap-1 px-2.5 py-2">
            <div className="flex items-center gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 leading-normal">
                <p className="truncate font-mono text-xs">
                  <span className="mr-2 font-semibold text-primary">
                    PR #{pr.number}
                  </span>
                  {pr.title}
                </p>
                <p className="truncate text-[11px] text-fg-muted">
                  {pr.suggestedTask
                    ? `추천 ${pr.suggestedTask.label} ${pr.suggestedTask.title}`
                    : '태스크 번호가 없어요'}
                </p>
              </div>
              <Button
                variant="secondary"
                size="xs"
                aria-expanded={pickingNumber === pr.number}
                onClick={() =>
                  setPickingNumber(
                    pickingNumber === pr.number ? null : pr.number,
                  )
                }
              >
                태스크 고르기
              </Button>
            </div>
            {pickingNumber === pr.number && (
              <ul className="flex max-h-[200px] flex-col overflow-y-auto rounded-lg bg-subtle p-1">
                {[
                  // 추천 태스크를 맨 위로
                  ...tasks.filter(
                    (task) => task.taskId === pr.suggestedTask?.taskId,
                  ),
                  ...tasks.filter(
                    (task) => task.taskId !== pr.suggestedTask?.taskId,
                  ),
                ].map((task) => (
                  <li key={task.taskId}>
                    <button
                      type="button"
                      onClick={() => {
                        onLink(pr, task);
                        close();
                      }}
                      className="w-full cursor-pointer truncate rounded-md px-2 py-1.5 text-left text-[13px] leading-normal hover:bg-surface"
                    >
                      {task.label} {task.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </Popover>
  );
};

export default UnlinkedPrPopover;
