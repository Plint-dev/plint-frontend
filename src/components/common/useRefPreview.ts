import { useQuery } from '@tanstack/react-query';
import { createContext } from 'react';

import { issueApi } from '@/features/issue/api';
import { requirementApi } from '@/features/requirement/api';
import { taskApi } from '@/features/task/api';
import { useCurrentProject } from '@/features/team/hooks';

// 번호(R-07 · I-02 · T-15) 위에 올렸을 때 보여 줄 내용
export interface RefPreview {
  title: string;
  // 누르면 갈 곳 (요구사항은 상세 주소가 없어 없음)
  to?: string;
}

// 화면이 이미 아는 번호 내용. 감싸 두면 안쪽 RefText가 따로 부르지 않음
export const RefKnownContext = createContext<Record<string, RefPreview>>({});

export type RefKind = 'R' | 'I' | 'T';

export const REF_PATTERN = /\b([RIT])-\d+\b/g;

const findPreview = async (
  projectId: number,
  kind: RefKind,
  label: string,
): Promise<RefPreview | null> => {
  if (kind === 'R') {
    const { items } = await requirementApi.searchRequirements(projectId, label);
    const found = items.find((item) => item.label === label);
    return found ? { title: found.text } : null;
  }
  if (kind === 'I') {
    const { items } = await issueApi.getIssues(projectId, {
      tab: 'ALL',
      page: 1,
      size: 20,
      q: label,
    });
    const found = items.find((item) => item.label === label);
    return found
      ? { title: found.title, to: `/issues/${found.issueId}` }
      : null;
  }
  const { groups } = await taskApi.getTasks(projectId, { mine: false });
  const found = groups
    .flatMap((group) => group.tasks)
    .flatMap((task) => [task, ...task.children])
    .find((task) => task.label === label);
  return found ? { title: found.title, to: `/tasks/${found.taskId}` } : null;
};

// 내용을 모르는 번호만, 처음 올렸을 때 한 번 찾아 둠 (같은 번호는 다시 부르지 않음)
export const useRefPreview = (label: string, isEnabled: boolean) => {
  const { project } = useCurrentProject();
  const projectId = project?.projectId;
  const kind = label[0] as RefKind;

  return useQuery({
    queryKey: ['ref-preview', projectId ?? 0, label],
    queryFn: () => findPreview(projectId ?? 0, kind, label),
    enabled: isEnabled && projectId !== undefined,
    staleTime: 5 * 60 * 1000,
  });
};
