import { useEffect, useRef, useState } from 'react';

import TeamRuleFormModal from '@/components/team-rule/TeamRuleFormModal';
import TeamRuleTable from '@/components/team-rule/TeamRuleTable';
import { TEAM_RULE_CATEGORY_LABEL } from '@/components/team-rule/teamRuleLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useToast from '@/components/ui/useToast';
import { canManageTeamRules } from '@/lib/permission';
import { MOCK_LAYOUT } from '@/mocks/layout';
import { MOCK_RECHECK_MS, MOCK_TEAM_RULES } from '@/mocks/teamRule';

import type { TeamRuleDraft } from '@/components/team-rule/TeamRuleFormModal';
import type { TeamRule } from '@/mocks/teamRule';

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
          {from || '(없음)'}
        </dd>
      </div>
      <div className="flex gap-3">
        <dt className="shrink-0 text-xs text-fg-muted">후</dt>
        <dd className="whitespace-pre-wrap">{to || '(없음)'}</dd>
      </div>
    </dl>
  </div>
);

// 14d 수정 확인: 바뀐 항목(문장 · 분류 · 설명)만 전 / 후로 보여 줌
const RuleChanges = ({ rule, draft }: PendingEdit) => (
  <div className="flex flex-col gap-3 text-[13px]">
    {rule.text !== draft.text && (
      <ChangeRow label="규칙 문장" from={rule.text} to={draft.text} />
    )}
    {rule.category !== draft.category && (
      <ChangeRow
        label="분류"
        from={TEAM_RULE_CATEGORY_LABEL[rule.category]}
        to={TEAM_RULE_CATEGORY_LABEL[draft.category]}
      />
    )}
    {(rule.description ?? '') !== draft.description && (
      <ChangeRow
        label="설명"
        from={rule.description ?? ''}
        to={draft.description}
      />
    )}
  </div>
);

// 14a 팀 규칙 · 14b 관리 열림 · 14c 추가 · 14d 수정 확인 · 14e 삭제 확인 · 14f 보기 전용
const TeamRulePage = () => {
  const { showToast } = useToast();
  // TODO: authStore 연결 후 로그인 사용자 값으로 교체
  const canManage = canManageTeamRules(MOCK_LAYOUT);

  // TODO: 팀 규칙 API 연결 (추가 · 수정 · 삭제 · 사용 켜고 끄기)
  const [rules, setRules] = useState(() => [...MOCK_TEAM_RULES]);
  const [isEditing, setIsEditing] = useState(false);
  const [formTarget, setFormTarget] = useState<FormTarget | null>(null);
  const [pendingEdit, setPendingEdit] = useState<PendingEdit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeamRule | null>(null);
  const [isRechecking, setIsRechecking] = useState(false);
  const recheckTimer = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(recheckTimer.current), []);

  // 규칙이 바뀌면 기획서를 다시 검사함. 끝날 때까지 목록 위에 진행 상태
  const startRecheck = (message: string) => {
    showToast({ message });
    setIsRechecking(true);
    window.clearTimeout(recheckTimer.current);
    recheckTimer.current = window.setTimeout(() => {
      setIsRechecking(false);
      showToast({ message: '기획서 검사를 마쳤어요' });
    }, MOCK_RECHECK_MS);
  };

  const handleAdd = (draft: TeamRuleDraft) => {
    const created: TeamRule = {
      id: Math.max(0, ...rules.map((rule) => rule.id)) + 1,
      text: draft.text,
      category: draft.category,
      description: draft.description || undefined,
      isEnabled: true,
      violationCount: 0,
    };
    setRules([...rules, created]);
    setFormTarget(null);
    startRecheck('새 규칙을 추가했어요. 기획서를 다시 검사해요');
  };

  const applyEdit = () => {
    if (!pendingEdit) return;
    const { rule, draft } = pendingEdit;
    setRules(
      rules.map((item) =>
        item.id === rule.id
          ? { ...item, ...draft, description: draft.description || undefined }
          : item,
      ),
    );
    setPendingEdit(null);
    setFormTarget(null);
    startRecheck('규칙을 바꿨어요. 기획서를 다시 검사해요');
  };

  const applyDelete = () => {
    if (!deleteTarget) return;
    setRules(rules.filter((rule) => rule.id !== deleteTarget.id));
    setDeleteTarget(null);
    startRecheck('규칙을 삭제했어요. 기획서를 다시 검사해요');
  };

  const toggleRule = (target: TeamRule) => {
    setRules(
      rules.map((rule) =>
        rule.id === target.id ? { ...rule, isEnabled: !rule.isEnabled } : rule,
      ),
    );
    startRecheck(
      target.isEnabled
        ? '규칙을 껐어요. 기획서를 다시 검사해요'
        : '규칙을 켰어요. 기획서를 다시 검사해요',
    );
  };

  const editingRule = formTarget?.mode === 'edit' ? formTarget.rule : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          팀 규칙
        </h1>
        {canManage && rules.length > 0 && (
          <Button
            variant={isEditing ? 'dark' : 'secondary'}
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? '완료' : '관리'}
          </Button>
        )}
      </div>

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
          onToggle={toggleRule}
          onEdit={(rule) => setFormTarget({ mode: 'edit', rule })}
          onDelete={setDeleteTarget}
        />
      )}

      {canManage && (
        <Button
          size="lg"
          className="self-start"
          onClick={() => setFormTarget({ mode: 'add' })}
        >
          + 규칙 추가
        </Button>
      )}

      {formTarget && (
        <TeamRuleFormModal
          rule={editingRule}
          rules={rules}
          isHidden={Boolean(pendingEdit)}
          onClose={() => setFormTarget(null)}
          onSubmit={(draft) =>
            editingRule
              ? setPendingEdit({ rule: editingRule, draft })
              : handleAdd(draft)
          }
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingEdit)}
        title="규칙을 바꿀까요?"
        description={
          pendingEdit &&
          pendingEdit.rule.violationCount > 0 &&
          pendingEdit.rule.text !== pendingEdit.draft.text
            ? '문장 변경 시 기존 기획서 재검사를 통해 위반 여부가 다시 계산됩니다.'
            : undefined
        }
        target={pendingEdit && <RuleChanges {...pendingEdit} />}
        confirmLabel="바꾸기"
        onConfirm={applyEdit}
        onCancel={() => setPendingEdit(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        type="danger"
        title="규칙을 삭제할까요?"
        target={deleteTarget?.text}
        confirmLabel="삭제"
        onConfirm={applyDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default TeamRulePage;
