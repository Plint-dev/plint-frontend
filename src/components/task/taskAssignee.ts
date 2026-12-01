import type { TaskMemberOption } from '@/components/task/TaskCreatePanel';
import type { TaskDetail, TaskGroup } from '@/features/task/types';

export interface TaskAssigneeOption extends TaskMemberOption {
  // 같은 요구사항의 다른 태스크를 맡고 있는지
  isSameRequirement: boolean;
  // 고른 기간에 맡은 다른 열린 태스크 수 (기간이 없으면 열린 태스크 전체)
  openCount: number;
}

const MAX_RECOMMENDED = 3;

// 갱신안의 담당자 후보(TSK-09)와 비슷한 기준: 역할이 맞는 사람 중
// 같은 요구사항 담당 → 그 기간에 태스크가 적은 순. 고치는 태스크는 빼고 셈
export const getAssigneeOptions = (
  task: TaskDetail,
  members: TaskMemberOption[],
  groups: TaskGroup[],
  period: { start: string; end: string } | null,
) => {
  const requirementId = task.requirement?.requirementId;
  const options: TaskAssigneeOption[] = members.map((member) => {
    const assigned = groups.flatMap((group) =>
      group.tasks
        .filter(
          (item) =>
            item.taskId !== task.taskId &&
            item.assignee?.userId === member.userId,
        )
        .map((item) => ({
          item,
          requirementId: group.requirement?.requirementId,
        })),
    );
    return {
      ...member,
      isSameRequirement:
        requirementId !== undefined &&
        assigned.some((entry) => entry.requirementId === requirementId),
      openCount: assigned.filter(
        ({ item }) =>
          (item.status === 'TODO' || item.status === 'IN_PROGRESS') &&
          (!period ||
            (item.startDate !== null &&
              item.endDate !== null &&
              item.startDate <= period.end &&
              item.endDate >= period.start)),
      ).length,
    };
  });

  const { role } = task;
  const recommended = options
    .filter((option) => role === null || option.jobs.includes(role))
    .sort(
      (a, b) =>
        Number(b.isSameRequirement) - Number(a.isSameRequirement) ||
        a.openCount - b.openCount,
    )
    .slice(0, MAX_RECOMMENDED);
  return { options, recommended };
};
