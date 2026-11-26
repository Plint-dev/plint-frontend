import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';

import TeamRuleFormModal from '@/components/team-rule/TeamRuleFormModal';
import TeamRuleTable from '@/components/team-rule/TeamRuleTable';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import CreateButton from '@/components/ui/CreateButton';
import { useMember } from '@/features/auth/member';
import { useProjectsWithHidden } from '@/features/team/hooks';
import { teamRuleApi } from '@/features/team-rule/api';
import { teamRuleKeys, useTeamRules } from '@/features/team-rule/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { canManageTeamRules } from '@/lib/permission';
import { useRuleRecheckStore } from '@/store/ruleRecheckStore';

import type { TeamRuleDraft } from '@/components/team-rule/TeamRuleFormModal';
import type { TeamRuleRow } from '@/components/team-rule/TeamRuleTable';
import type {
  TeamRule,
  TeamRuleRequest,
  TeamRuleSaveResponse,
} from '@/features/team-rule/types';

// 저장 전 새 규칙 (ruleId는 음수 임시 번호: 겹침 검사 · 줄 구분용)
interface AddedRule {
  ruleId: number;
  content: string;
  category: TeamRule['category'];
  active: boolean;
  allProjects: boolean;
  projects: TeamRule['projects'];
}

// 저장된 규칙에서 바꾼 칸만 (원래 값과 같아지면 지움)
type RuleEdit = Pick<TeamRuleRequest, 'content' | 'category' | 'active'> &
  Partial<Pick<TeamRule, 'allProjects' | 'projects'>>;

const projectKey = (projects: TeamRule['projects']) =>
  projects
    .map((project) => project.projectId)
    .sort((a, b) => a - b)
    .join(',');

const isSameValue = (field: keyof RuleEdit, a: unknown, b: unknown) =>
  field === 'projects'
    ? projectKey(a as TeamRule['projects']) ===
      projectKey(b as TeamRule['projects'])
    : a === b;

// 서버에는 고른 프로젝트를 ID로 보냄
const toRequest = ({ projects, ...rest }: RuleEdit): TeamRuleRequest => ({
  ...rest,
  ...(projects && {
    projectIds: projects.map((project) => project.projectId),
  }),
});

const omit = <T,>(record: Record<number, T>, key: number) =>
  Object.fromEntries(
    Object.entries(record).filter(([id]) => Number(id) !== key),
  ) as Record<number, T>;

const withoutUnchanged = (rule: TeamRule, edit: RuleEdit): RuleEdit =>
  Object.fromEntries(
    Object.entries(edit).filter(
      ([field, value]) =>
        !isSameValue(
          field as keyof RuleEdit,
          rule[field as keyof RuleEdit],
          value,
        ),
    ),
  );

// 14a 팀 규칙 · 14b 관리 열림 · 14c 추가 · 14f 보기 전용 (팀 설정의 탭)
// 추가 · 수정 · 켜고 끄기 · 삭제는 바로 보내지 않고 모아 두었다가 아래 저장 바에서 한 번에 저장
// 저장하면 원문 검토로 옮겨 재검사가 끝날 때까지 화면 전체를 잠금 (RuleRecheckLock)
const TeamRuleSection = () => {
  const { team } = useMember();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showApiError = useApiErrorToast();
  const startRecheck = useRuleRecheckStore((state) => state.start);
  const canManage = canManageTeamRules(team);

  const rulesQuery = useTeamRules(team.teamId);
  const projectsQuery = useProjectsWithHidden(team.teamId);
  const [isEditing, setIsEditing] = useState(false);
  const [formTarget, setFormTarget] = useState<
    { mode: 'add' } | { mode: 'edit'; row: TeamRuleRow } | null
  >(null);
  const [added, setAdded] = useState<AddedRule[]>([]);
  const [edits, setEdits] = useState<Record<number, RuleEdit>>({});
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const nextTempId = useRef(-1);
  // 저장을 마치고 원문 검토로 옮길 때는 나가기 확인을 건너뜀
  const isLeavingAfterSave = useRef(false);

  const editedIds = Object.keys(edits)
    .map(Number)
    .filter((ruleId) => !deletedIds.includes(ruleId));
  const changeCount = added.length + editedIds.length + deletedIds.length;
  const hasChanges = changeCount > 0;

  // 저장하지 않고 다른 화면으로 가면 확인 (같은 화면 안 탭 이동은 그대로)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges &&
      !isLeavingAfterSave.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasChanges]);

  if (rulesQuery.isPending) return null;
  if (rulesQuery.isError && !rulesQuery.data) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {getErrorMessage(rulesQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void rulesQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  const savedRules = rulesQuery.data;
  const rows: TeamRuleRow[] = [
    ...savedRules.map((rule) => {
      const edit = edits[rule.ruleId];
      const isDeleted = deletedIds.includes(rule.ruleId);
      return {
        key: String(rule.ruleId),
        rule: { ...rule, ...edit },
        change: isDeleted
          ? ('DELETED' as const)
          : edit
            ? ('EDITED' as const)
            : null,
      };
    }),
    ...added.map((rule) => ({
      key: `new${rule.ruleId}`,
      rule: { ...rule, violationCount: 0, violationIssueIds: [] },
      change: 'NEW' as const,
    })),
  ];
  // 겹침 검사는 저장 전 모습 기준 (삭제 예정은 빼고)
  const draftRules = rows
    .filter((row) => row.change !== 'DELETED')
    .map((row) => row.rule);

  const editSaved = (ruleId: number, patch: RuleEdit) => {
    const original = savedRules.find((rule) => rule.ruleId === ruleId);
    if (!original) return;
    setEdits((current) => {
      const next = withoutUnchanged(original, { ...current[ruleId], ...patch });
      const rest = omit(current, ruleId);
      return Object.keys(next).length > 0 ? { ...rest, [ruleId]: next } : rest;
    });
  };

  const editAdded = (ruleId: number, patch: Partial<AddedRule>) =>
    setAdded((current) =>
      current.map((rule) =>
        rule.ruleId === ruleId ? { ...rule, ...patch } : rule,
      ),
    );

  const handleToggle = (row: TeamRuleRow) => {
    const active = !row.rule.active;
    if (row.change === 'NEW') editAdded(row.rule.ruleId, { active });
    else editSaved(row.rule.ruleId, { active });
  };

  const handleDelete = (row: TeamRuleRow) => {
    if (row.change === 'NEW') {
      setAdded((current) =>
        current.filter((rule) => rule.ruleId !== row.rule.ruleId),
      );
    } else {
      setDeletedIds((ids) => [...ids, row.rule.ruleId]);
    }
  };

  const handleFormSubmit = (draft: TeamRuleDraft) => {
    if (formTarget?.mode === 'edit') {
      const { rule, change } = formTarget.row;
      if (change === 'NEW') editAdded(rule.ruleId, draft);
      else editSaved(rule.ruleId, draft);
    } else {
      const ruleId = nextTempId.current;
      nextTempId.current -= 1;
      setAdded((current) => [...current, { ruleId, ...draft, active: true }]);
    }
    setFormTarget(null);
  };

  const resetChanges = () => {
    setAdded([]);
    setEdits({});
    setDeletedIds([]);
  };

  // 삭제 → 수정 → 추가 순서로 하나씩 보냄. 실패하면 거기서 멈추고, 보낸 것만 바뀐 목록에서 뺌
  const save = async () => {
    setIsSaving(true);
    const jobIds: number[] = [];
    let closedIssues = 0;
    const collect = (saved: TeamRuleSaveResponse) => {
      jobIds.push(...saved.recheckJobs.map((job) => job.jobId));
      closedIssues += saved.closedIssues;
    };
    let isAllSaved = false;
    try {
      for (const ruleId of deletedIds) {
        collect(await teamRuleApi.deleteRule(ruleId));
        setDeletedIds((ids) => ids.filter((id) => id !== ruleId));
        setEdits((current) => omit(current, ruleId));
      }
      for (const ruleId of editedIds) {
        collect(await teamRuleApi.updateRule(ruleId, toRequest(edits[ruleId])));
        setEdits((current) => omit(current, ruleId));
      }
      for (const rule of added) {
        const created = await teamRuleApi.createRule(team.teamId, {
          content: rule.content,
          category: rule.category,
          allProjects: rule.allProjects,
          ...(!rule.allProjects && {
            projectIds: rule.projects.map((project) => project.projectId),
          }),
        });
        collect(created);
        // 꺼 둔 채로 추가했으면 만든 뒤 바로 끔
        if (!rule.active) {
          collect(
            await teamRuleApi.updateRule(created.ruleId, { active: false }),
          );
        }
        setAdded((current) =>
          current.filter((item) => item.ruleId !== rule.ruleId),
        );
      }
      isAllSaved = true;
    } catch (error) {
      showApiError(error);
    } finally {
      setIsSaving(false);
      void queryClient.invalidateQueries({
        queryKey: teamRuleKeys.list(team.teamId),
      });
    }

    // 저장한 게 있으면 늘 원문 검토로 옮겨 결과를 보여 줌 (재검사가 있으면 끝날 때까지 잠금)
    const isSomethingSaved =
      isAllSaved || jobIds.length > 0 || closedIssues > 0;
    if (!isSomethingSaved) return;
    startRecheck({ teamId: team.teamId, jobIds, closedIssues });
    if (isAllSaved) {
      isLeavingAfterSave.current = true;
      setIsEditing(false);
      navigate('/documents/review');
    }
  };

  const editingRow = formTarget?.mode === 'edit' ? formTarget.row : undefined;

  return (
    <div className="flex flex-col gap-6">
      {canManage && (
        <div className="flex items-center justify-end gap-2">
          {rows.length > 0 && (
            <Button
              variant={isEditing ? 'dark' : 'secondary'}
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
            >
              {isEditing ? '완료' : '관리'}
            </Button>
          )}
          <CreateButton onClick={() => setFormTarget({ mode: 'add' })}>
            규칙 추가
          </CreateButton>
        </div>
      )}

      {rows.length === 0 ? (
        <p className="py-20 text-center text-sm leading-normal text-fg-sub">
          아직 등록한 규칙이 없어요. 규칙을 넣으면 기획서를 올릴 때 자동으로
          확인해요
        </p>
      ) : (
        <TeamRuleTable
          rows={rows}
          canManage={canManage}
          isEditing={canManage && isEditing}
          onToggle={handleToggle}
          onEdit={(row) => setFormTarget({ mode: 'edit', row })}
          onDelete={handleDelete}
          onRestore={(row) =>
            setDeletedIds((ids) => ids.filter((id) => id !== row.rule.ruleId))
          }
        />
      )}

      {/* 저장 바: 바꾼 게 있으면 화면 맨 아래에 고정 (사이드바 w-66 오른쪽). 아래 빈 칸은 표 마지막 줄이 가려지지 않게 */}
      {canManage && hasChanges && <div aria-hidden="true" className="h-16" />}
      {canManage && hasChanges && (
        <div
          role="region"
          aria-label="저장하지 않은 변경"
          className="fixed right-0 bottom-0 left-66 z-[5] flex items-center justify-between gap-4 border-t border-frame-line bg-surface px-8 py-4 shadow-[0_-4px_12px_rgb(0_0_0/0.04)]"
        >
          <p className="text-sm leading-normal">
            저장하지 않은 변경{' '}
            <span className="font-semibold text-primary">{changeCount}</span>건
            <span className="ml-2 text-[13px] text-fg-sub">
              저장하면 바뀐 규칙으로 기획서를 다시 검토해요
            </span>
          </p>
          <div className="flex shrink-0 gap-2">
            <Button
              variant="secondary"
              disabled={isSaving}
              onClick={resetChanges}
            >
              되돌리기
            </Button>
            <Button isLoading={isSaving} onClick={() => void save()}>
              저장
            </Button>
          </div>
        </div>
      )}

      {formTarget && (
        <TeamRuleFormModal
          rule={editingRow?.rule}
          rules={draftRules}
          projects={projectsQuery.data ?? []}
          onClose={() => setFormTarget(null)}
          onSubmit={handleFormSubmit}
        />
      )}

      <ConfirmDialog
        isOpen={blocker.state === 'blocked'}
        title="저장하지 않은 변경이 있어요"
        description="나가면 바꾼 팀 규칙이 사라져요."
        confirmLabel="나가기"
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      />
    </div>
  );
};

export default TeamRuleSection;
