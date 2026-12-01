import { useState } from 'react';
import type { ReactNode } from 'react';

import { formatTaskPeriod } from '@/components/task/taskDays';
import TaskEditModal from '@/components/task/TaskEditModal';
import { TASK_STATUS } from '@/components/task/taskLabels';
import Button from '@/components/ui/Button';
import { JOB_LABEL } from '@/types/code';

import type { TaskMemberOption } from '@/components/task/TaskCreatePanel';
import type {
  TaskDetail,
  TaskGroup,
  TaskPatchRequest,
} from '@/features/task/types';

interface TaskInfoPanelProps {
  task: TaskDetail;
  // 담당으로 고를 수 있는 개발 직무 멤버
  members: TaskMemberOption[];
  // 담당 추천에 쓰는 프로젝트 전체 태스크
  groups: TaskGroup[];
  // 상위 태스크로 고를 수 있는 태스크 (자기 자신 제외는 여기서)
  parentOptions: { taskId: number; label: string; title: string }[];
  // 바뀐 칸만 보냄. 실패하면 수정 창 유지
  onSave: (request: TaskPatchRequest) => Promise<unknown>;
  isSaving: boolean;
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-h-9 items-center gap-3 text-[13px] leading-normal">
    <dt className="w-[88px] shrink-0 text-fg-sub">{label}</dt>
    <dd className="min-w-0 flex-1">{children}</dd>
  </div>
);

// 11a 오른쪽 정보 (수정은 창으로) · 11d 세부 작업
const TaskInfoPanel = ({
  task,
  members,
  groups,
  parentOptions,
  onSave,
  isSaving,
}: TaskInfoPanelProps) => {
  const [isEditOpen, setIsEditOpen] = useState(false);

  const { connected: isGithubConnected, pullRequests } = task.github;
  const mergedCount = pullRequests.filter((pr) => pr.state === 'MERGED').length;
  const commitCount = pullRequests.reduce(
    (sum, pr) => sum + pr.commits.length,
    0,
  );
  const doneChildren = task.children.filter(
    (child) => child.status === 'DONE',
  ).length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] leading-normal font-semibold">정보</h2>
        <Button variant="outline" size="xs" onClick={() => setIsEditOpen(true)}>
          수정
        </Button>
      </div>

      <dl className="flex flex-col gap-1.5 border-b border-line pb-4">
        <Row label="담당">
          {task.assignee?.name ?? <span className="text-fg-faint">없음</span>}
        </Row>
        <Row label="역할">
          {task.role ? (
            JOB_LABEL[task.role]
          ) : (
            <span className="text-fg-faint">없음</span>
          )}
        </Row>
        <Row label="기간">
          {task.startDate && task.endDate ? (
            formatTaskPeriod(task.startDate, task.endDate)
          ) : (
            <span className="text-fg-faint">없음</span>
          )}
        </Row>
        <Row label="상위 태스크">
          {task.parent ? (
            `${task.parent.label} ${task.parent.title}`
          ) : (
            <span className="text-fg-faint">없음</span>
          )}
        </Row>
        {isGithubConnected && (
          <>
            <Row label="PR 머지">
              {mergedCount} / {pullRequests.length}
            </Row>
            <Row label="커밋">{commitCount}개</Row>
          </>
        )}
      </dl>

      {task.children.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-[13px] leading-normal">
            <h3 className="font-semibold">세부 작업</h3>
            <span className="text-xs text-fg-sub">
              {doneChildren} / {task.children.length}
            </span>
          </div>
          <ul className="flex flex-col gap-2">
            {task.children.map((child) => (
              <li
                key={child.taskId}
                className="flex items-center gap-2 text-[13px] leading-normal"
              >
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-dot-gray"
                />
                <span className="text-xs text-fg-sub">{child.label}</span>
                <span className="flex-1 truncate">{child.title}</span>
                <span className="text-xs text-fg-sub">
                  {TASK_STATUS[child.status].label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isEditOpen && (
        <TaskEditModal
          task={task}
          members={members}
          groups={groups}
          parentOptions={parentOptions}
          onSave={onSave}
          isSaving={isSaving}
          onClose={() => setIsEditOpen(false)}
        />
      )}
    </div>
  );
};

export default TaskInfoPanel;
