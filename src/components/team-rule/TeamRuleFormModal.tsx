import { useId, useState } from 'react';

import {
  TEAM_RULE_CATEGORY_LABEL,
  TEAM_RULE_MAX_LENGTH,
} from '@/components/team-rule/teamRuleLabels';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { cn } from '@/lib/cn';

import type { ProjectSummary } from '@/features/team/types';
import type {
  TeamRule,
  TeamRuleCategory,
  TeamRuleProject,
} from '@/features/team-rule/types';

export interface TeamRuleDraft {
  content: string;
  category: TeamRuleCategory;
  allProjects: boolean;
  // allProjects면 빈 배열
  projects: TeamRuleProject[];
}

type ScopeMode = 'ALL' | 'PICK';

const sameIds = (a: TeamRuleProject[], b: TeamRuleProject[]) =>
  a.length === b.length &&
  a.every((project) => b.some((item) => item.projectId === project.projectId));

interface TeamRuleFormModalProps {
  // 없으면 추가, 있으면 수정
  rule?: TeamRule;
  // 같은 문장이 있는지 보려고 받음
  rules: TeamRule[];
  // 고를 수 있는 팀 프로젝트 (숨긴 프로젝트 포함)
  projects: ProjectSummary[];
  // 수정 확인 창(14d)이 떠 있는 동안 잠깐 숨김. 확인 창에서 취소하면 입력한 그대로 다시 보임
  isHidden?: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (draft: TeamRuleDraft) => void;
}

// 14c 규칙 추가 창 · 규칙 수정 창 (열 때마다 새로 그려서 입력이 남지 않음)
const TeamRuleFormModal = ({
  rule,
  rules,
  projects,
  isHidden = false,
  isSubmitting = false,
  onClose,
  onSubmit,
}: TeamRuleFormModalProps) => {
  const titleId = useId();
  const [text, setText] = useState(rule?.content ?? '');
  const [category, setCategory] = useState<TeamRuleCategory>(
    rule?.category ?? 'TEAM',
  );
  const [scope, setScope] = useState<ScopeMode>(
    rule && !rule.allProjects ? 'PICK' : 'ALL',
  );
  const [picked, setPicked] = useState<TeamRuleProject[]>(rule?.projects ?? []);
  const [error, setError] = useState<string>();
  const [scopeError, setScopeError] = useState<string>();

  const isEdit = Boolean(rule);
  const allProjects = scope === 'ALL';
  const isUnchanged =
    isEdit &&
    text.trim() === rule?.content &&
    category === rule?.category &&
    allProjects === rule?.allProjects &&
    (allProjects || sameIds(picked, rule?.projects ?? []));

  const togglePicked = (project: ProjectSummary) => {
    setScopeError(undefined);
    setPicked((current) =>
      current.some((item) => item.projectId === project.projectId)
        ? current.filter((item) => item.projectId !== project.projectId)
        : // 표에 보이는 순서와 같게 이름순
          [...current, { projectId: project.projectId, name: project.name }]
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name, 'ko')),
    );
  };

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError('규칙 문장을 입력해 주세요');
      return;
    }
    const isDuplicate = rules.some(
      (item) => item.ruleId !== rule?.ruleId && item.content === trimmed,
    );
    if (isDuplicate) {
      setError('이미 등록되어 있는 팀 규칙입니다');
      return;
    }
    if (!allProjects && picked.length === 0) {
      setScopeError('적용할 프로젝트를 1개 이상 골라 주세요');
      return;
    }
    onSubmit({
      content: trimmed,
      category,
      allProjects,
      projects: allProjects ? [] : picked,
    });
  };

  return (
    <Modal
      isOpen={!isHidden}
      onClose={onClose}
      labelledBy={titleId}
      className="w-[428px]"
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
        className="flex flex-col gap-5"
      >
        <h2 id={titleId} className="text-xl leading-normal font-semibold">
          {isEdit ? '규칙 수정' : '규칙 추가'}
        </h2>
        <Input
          variant="dialog"
          label="규칙 문장"
          placeholder="예: 만 14세 미만은 보호자 동의를 받는다"
          value={text}
          maxLength={TEAM_RULE_MAX_LENGTH}
          hint={
            text.length >= TEAM_RULE_MAX_LENGTH
              ? `최대 ${TEAM_RULE_MAX_LENGTH}자까지 쓸 수 있어요`
              : undefined
          }
          error={error}
          onChange={(event) => {
            setText(event.target.value);
            setError(undefined);
          }}
        />
        <div className="flex flex-col gap-1.5">
          <span
            aria-hidden="true"
            className="text-[13px] leading-normal font-medium"
          >
            분류
          </span>
          <SegmentedControl
            label="분류"
            options={(['TEAM', 'LEGAL'] as const).map((value) => ({
              value,
              label: TEAM_RULE_CATEGORY_LABEL[value],
            }))}
            value={category}
            onChange={setCategory}
            size="sm"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span
            aria-hidden="true"
            className="text-[13px] leading-normal font-medium"
          >
            적용 프로젝트
          </span>
          <SegmentedControl
            label="적용 프로젝트"
            options={[
              { value: 'ALL' as const, label: '전체 프로젝트' },
              { value: 'PICK' as const, label: '프로젝트 선택' },
            ]}
            value={scope}
            onChange={(value) => {
              setScope(value);
              setScopeError(undefined);
            }}
            size="sm"
          />
          {allProjects ? (
            <p className="text-xs leading-normal text-fg-sub">
              나중에 만드는 프로젝트에도 적용돼요
            </p>
          ) : (
            <>
              {projects.length === 0 ? (
                <p className="text-xs leading-normal text-fg-sub">
                  아직 팀에 프로젝트가 없어요
                </p>
              ) : (
                <ul
                  aria-label="적용할 프로젝트"
                  className="flex max-h-44 flex-col gap-0.5 overflow-y-auto rounded-lg border border-line p-1"
                >
                  {projects.map((project) => {
                    const isChecked = picked.some(
                      (item) => item.projectId === project.projectId,
                    );
                    return (
                      <li key={project.projectId}>
                        <label
                          className={cn(
                            'flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[13px] leading-normal hover:bg-primary-soft',
                            isChecked && 'bg-primary-soft',
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePicked(project)}
                            className="size-4 shrink-0 cursor-pointer accent-primary"
                          />
                          <span className="min-w-0 truncate">
                            {project.name}
                          </span>
                          {project.hidden && (
                            <span className="shrink-0 text-xs text-fg-faint">
                              숨김
                            </span>
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
              {scopeError && (
                <p
                  role="alert"
                  className="text-[13px] leading-normal text-danger"
                >
                  {scopeError}
                </p>
              )}
            </>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="md" onClick={onClose}>
            취소
          </Button>
          <Button
            type="submit"
            size="md"
            disabled={isUnchanged}
            isLoading={isSubmitting}
          >
            {isEdit ? '저장' : '추가'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TeamRuleFormModal;
