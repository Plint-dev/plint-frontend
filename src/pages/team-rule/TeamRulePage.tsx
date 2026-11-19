import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import TeamRuleFormModal from '@/components/team-rule/TeamRuleFormModal';
import TeamRuleTable from '@/components/team-rule/TeamRuleTable';
import { TEAM_RULE_CATEGORY_LABEL } from '@/components/team-rule/teamRuleLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import CreateButton from '@/components/ui/CreateButton';
import { useMember } from '@/features/auth/member';
import { useAiJob } from '@/features/document/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import {
  refreshRuleViolations,
  type TeamRuleSaveVariables,
  teamRuleKeys,
  useRetryRuleRecheck,
  useSaveTeamRule,
  useTeamRules,
} from '@/features/team-rule/hooks';
import { getErrorMessage, isApiError, toApiError } from '@/lib/apiError';
import { canManageTeamRules } from '@/lib/permission';

import type { TeamRuleDraft } from '@/components/team-rule/TeamRuleFormModal';
import type {
  TeamRule,
  TeamRuleSaveResponse,
} from '@/features/team-rule/types';

type FormTarget = { mode: 'add' } | { mode: 'edit'; rule: TeamRule };

interface PendingEdit {
  rule: TeamRule;
  draft: TeamRuleDraft;
}

const ChangeRow = ({
  label,
  from,
  to,
}: {
  label: string;
  from: string;
  to: string;
}) => (
  <div className="flex flex-col gap-1">
    <span className="text-xs text-fg-muted">{label}</span>
    <dl className="flex flex-col gap-0.5">
      <div className="flex gap-3">
        <dt className="shrink-0 text-xs text-fg-muted">전</dt>
        <dd className="whitespace-pre-wrap text-fg-muted line-through">
          {from}
        </dd>
      </div>
      <div className="flex gap-3">
        <dt className="shrink-0 text-xs text-fg-muted">후</dt>
        <dd className="whitespace-pre-wrap">{to}</dd>
      </div>
    </dl>
  </div>
);

// 14d 수정 확인: 바뀐 항목(문장 · 분류)만 전 / 후로 보여 줌
const RuleChanges = ({ rule, draft }: PendingEdit) => (
  <div className="flex flex-col gap-3 text-[13px]">
    {rule.content !== draft.content && (
      <ChangeRow label="규칙 문장" from={rule.content} to={draft.content} />
    )}
    {rule.category !== draft.category && (
      <ChangeRow
        label="분류"
        from={TEAM_RULE_CATEGORY_LABEL[rule.category]}
        to={TEAM_RULE_CATEGORY_LABEL[draft.category]}
      />
    )}
  </div>
);

// 14a 팀 규칙 · 14b 관리 열림 · 14c 추가 · 14d 수정 확인 · 14e 삭제 확인 · 14f 보기 전용
const TeamRulePage = () => {
  const { team } = useMember();
  const { project } = useCurrentProject();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const canManage = canManageTeamRules(team);

  const rulesQuery = useTeamRules(team.teamId);
  const saveRule = useSaveTeamRule(team.teamId);
  const retryRecheck = useRetryRuleRecheck();
  const [isEditing, setIsEditing] = useState(false);
  const [formTarget, setFormTarget] = useState<FormTarget | null>(null);
  const [pendingEdit, setPendingEdit] = useState<PendingEdit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeamRule | null>(null);
  // 켜고 끄는 중인 규칙들 (줄마다 따로 막음)
  const [togglingRuleIds, setTogglingRuleIds] = useState<number[]>([]);
  // 추가 · 수정 · 삭제 창의 보내는 중 (켜고 끄기와 따로)
  const [isSubmitting, setIsSubmitting] = useState(false);
  // 헤더에서 고른 프로젝트의 재검사 작업만 진행 상태로 보여 줌 (프로젝트를 바꾸면 안내를 숨김)
  const [recheck, setRecheck] = useState<{
    jobId: number;
    projectId: number;
    // 이 작업을 만든 규칙 (그 규칙을 끄거나 지우면 실패 안내도 지움)
    ruleId: number;
  }>();
  const isOtherProject =
    recheck !== undefined &&
    project !== null &&
    recheck.projectId !== project.projectId;
  const recheckJobId = isOtherProject ? undefined : recheck?.jobId;
  const recheckQuery = useAiJob(recheckJobId);
  const recheckStatus = recheckQuery.data?.status;
  // 볼 수 없는 작업이면(권한 없음 · 지워진 작업 등 4xx) 진행 · 오류 안내를 띄우지 않음
  const recheckErrorStatus = recheckQuery.isError
    ? toApiError(recheckQuery.error).status
    : 0;
  const isRecheckUnavailable =
    recheckErrorStatus >= 400 && recheckErrorStatus < 500;
  const isRechecking =
    recheckJobId !== undefined &&
    recheckStatus !== 'DONE' &&
    recheckStatus !== 'FAILED' &&
    !recheckQuery.isError;

  // 재검사가 끝나면 위반 이슈 수 · 이슈 목록 · 홈 · 원문 검토(충돌 표시)를 새로 받음
  // 끝난 작업마다 한 번만 (프로젝트를 바꿨다 돌아와도 다시 알리지 않게)
  const finishedJobId = useRef<number>(undefined);
  useEffect(() => {
    if (recheckStatus !== 'DONE' || finishedJobId.current === recheckJobId) {
      return;
    }
    finishedJobId.current = recheckJobId;
    void queryClient.invalidateQueries({
      queryKey: teamRuleKeys.list(team.teamId),
    });
    refreshRuleViolations(queryClient);
    showToast({ message: '기획서 검사를 마쳤어요' });
  }, [recheckStatus, recheckJobId, queryClient, team.teamId, showToast]);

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

  const rules = rulesQuery.data;
  // 다시 시도는 규칙이 아직 켜져 있을 때만 (꺼지거나 지워진 규칙은 서버가 막음)
  const isRecheckRuleActive = rules.some(
    (rule) => rule.ruleId === recheck?.ruleId && rule.active,
  );

  // 재검사가 돌면 고른 프로젝트의 작업을 따라가고, 안 돌면(끄기 · 삭제 · 분석한 기획서 없음) 결과만 알림
  const afterSave = (saved: TeamRuleSaveResponse, message: string) => {
    // 프로젝트를 아직 못 불러왔으면 첫 작업을 따라감
    const job = project
      ? saved.recheckJobs.find((item) => item.projectId === project.projectId)
      : saved.recheckJobs[0];
    if (job) {
      // 겹쳐서 요청하면 늦게 온 응답이 아니라 가장 새 작업을 따라감
      setRecheck((current) =>
        current && current.jobId > job.jobId
          ? current
          : { ...job, ruleId: saved.ruleId },
      );
      showToast({ message: `${message}. 기획서를 다시 검사해요` });
    } else {
      // 따라가던 작업의 규칙을 끄거나 지웠으면 그 작업 안내를 지움 (다른 규칙이면 실패 · 다시 시도를 남김)
      setRecheck((current) =>
        current?.ruleId === saved.ruleId ? undefined : current,
      );
      showToast({ message });
    }
  };

  // 동작마다 따로 결과를 받도록 mutateAsync (같은 mutate를 겹쳐 부르면 앞 요청의 처리가 빠짐)
  const submit = async (variables: TeamRuleSaveVariables, message: string) => {
    setIsSubmitting(true);
    try {
      afterSave(await saveRule.mutateAsync(variables), message);
      return true;
    } catch (error) {
      // 이미 지워진 규칙이면 확인 창을 닫음 (다시 눌러도 같은 오류라서)
      if (isApiError(error, 'RULE_404_NOT_FOUND')) {
        setDeleteTarget(null);
        setPendingEdit(null);
        setFormTarget(null);
      }
      showApiError(error);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdd = async (draft: TeamRuleDraft) => {
    if (
      await submit({ action: 'CREATE', body: draft }, '새 규칙을 추가했어요')
    ) {
      setFormTarget(null);
    }
  };

  const applyEdit = async () => {
    if (!pendingEdit) return;
    const { rule, draft } = pendingEdit;
    const isSaved = await submit(
      {
        action: 'UPDATE',
        ruleId: rule.ruleId,
        body: {
          content: draft.content !== rule.content ? draft.content : undefined,
          category:
            draft.category !== rule.category ? draft.category : undefined,
        },
      },
      '규칙을 바꿨어요',
    );
    setPendingEdit(null);
    if (isSaved) setFormTarget(null);
  };

  const applyDelete = async () => {
    if (!deleteTarget) return;
    // 실패하면 확인 창을 남겨 바로 다시 시도할 수 있게
    if (
      await submit(
        { action: 'DELETE', ruleId: deleteTarget.ruleId },
        '규칙을 삭제했어요',
      )
    ) {
      setDeleteTarget(null);
    }
  };

  const toggleRule = async (target: TeamRule) => {
    setTogglingRuleIds((ids) => [...ids, target.ruleId]);
    try {
      const saved = await saveRule.mutateAsync({
        action: 'UPDATE',
        ruleId: target.ruleId,
        body: { active: !target.active },
      });
      afterSave(saved, target.active ? '규칙을 껐어요' : '규칙을 켰어요');
    } catch (error) {
      showApiError(error);
    } finally {
      setTogglingRuleIds((ids) => ids.filter((id) => id !== target.ruleId));
    }
  };

  const handleRetry = () => {
    if (recheck === undefined || recheckJobId === undefined) return;
    const { projectId, ruleId } = recheck;
    retryRecheck.mutate(recheckJobId, {
      // 그사이 더 새 작업을 따라가기 시작했으면 그대로
      onSuccess: ({ jobId }) =>
        setRecheck((current) =>
          current && current.jobId > jobId
            ? current
            : { jobId, projectId, ruleId },
        ),
      onError: showApiError,
    });
  };

  const editingRule = formTarget?.mode === 'edit' ? formTarget.rule : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageTop>
        <div className="flex items-center justify-between">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            팀 규칙
          </h1>
          <div className="flex items-center gap-2">
            {canManage && rules.length > 0 && (
              <Button
                variant={isEditing ? 'dark' : 'secondary'}
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? '완료' : '관리'}
              </Button>
            )}
            {canManage && (
              <CreateButton onClick={() => setFormTarget({ mode: 'add' })}>
                규칙 추가
              </CreateButton>
            )}
          </div>
        </div>
      </PageTop>

      {isRechecking && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg bg-primary-soft px-4 py-3 text-[13px] leading-normal text-primary"
        >
          <span
            aria-hidden="true"
            className="size-3 animate-spin rounded-full border-2 border-primary border-t-transparent"
          />
          기획서를 새로 검사하고 있어요. 새로 걸리는 문장은 이슈로 올라와요
        </p>
      )}

      {recheckQuery.isError && !isRecheckUnavailable && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg bg-subtle px-4 py-3 text-[13px] leading-normal text-fg-sub"
        >
          기획서 검사 진행 상태를 불러오지 못했어요
          <Button
            variant="outline"
            size="sm"
            isLoading={recheckQuery.isRefetching}
            onClick={() => void recheckQuery.refetch()}
          >
            다시 불러오기
          </Button>
        </div>
      )}

      {recheckStatus === 'FAILED' && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg bg-danger-soft px-4 py-3 text-[13px] leading-normal text-danger"
        >
          기획서 검사에 실패했어요
          {canManage && isRecheckRuleActive && (
            <Button
              variant="outline"
              size="sm"
              isLoading={retryRecheck.isPending}
              onClick={handleRetry}
            >
              다시 시도
            </Button>
          )}
        </div>
      )}

      {rules.length === 0 ? (
        <p className="py-20 text-center text-sm leading-normal text-fg-sub">
          아직 등록한 규칙이 없어요. 규칙을 넣으면 기획서를 올릴 때 자동으로
          확인해요
        </p>
      ) : (
        <TeamRuleTable
          rules={rules}
          canManage={canManage}
          isEditing={canManage && isEditing}
          busyRuleIds={togglingRuleIds}
          onToggle={(rule) => void toggleRule(rule)}
          onEdit={(rule) => setFormTarget({ mode: 'edit', rule })}
          onDelete={setDeleteTarget}
        />
      )}

      {formTarget && (
        <TeamRuleFormModal
          rule={editingRule}
          rules={rules}
          isHidden={Boolean(pendingEdit)}
          isSubmitting={isSubmitting && !pendingEdit}
          // 보내는 동안에는 닫지 않음 (닫힌 뒤 결과가 와서 다른 창을 닫지 않게)
          onClose={() => {
            if (!isSubmitting) setFormTarget(null);
          }}
          onSubmit={(draft) =>
            editingRule
              ? setPendingEdit({ rule: editingRule, draft })
              : void handleAdd(draft)
          }
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingEdit)}
        title="규칙을 바꿀까요?"
        description={
          pendingEdit && pendingEdit.rule.violationCount > 0
            ? '바꾸면 기존 기획서 재검사를 통해 위반 여부가 다시 계산됩니다.'
            : undefined
        }
        target={pendingEdit && <RuleChanges {...pendingEdit} />}
        confirmLabel="바꾸기"
        isConfirmDisabled={isSubmitting}
        onConfirm={() => void applyEdit()}
        onCancel={() => {
          if (!isSubmitting) setPendingEdit(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        type="danger"
        title="규칙을 삭제할까요?"
        target={deleteTarget?.content}
        confirmLabel="삭제"
        isConfirmDisabled={isSubmitting}
        onConfirm={() => void applyDelete()}
        onCancel={() => {
          if (!isSubmitting) setDeleteTarget(null);
        }}
      />
    </div>
  );
};

export default TeamRulePage;
