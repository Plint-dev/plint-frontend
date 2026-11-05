import { useId, useState } from 'react';

import {
  TEAM_RULE_CATEGORY_LABEL,
  TEAM_RULE_MAX_LENGTH,
} from '@/components/team-rule/teamRuleLabels';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Textarea from '@/components/ui/Textarea';

import type { TeamRule, TeamRuleCategory } from '@/mocks/teamRule';

export interface TeamRuleDraft {
  text: string;
  category: TeamRuleCategory;
  description: string;
}

interface TeamRuleFormModalProps {
  // 없으면 추가, 있으면 수정
  rule?: TeamRule;
  // 같은 문장이 있는지 보려고 받음
  rules: TeamRule[];
  // 수정 확인 창(14d)이 떠 있는 동안 잠깐 숨김. 확인 창에서 취소하면 입력한 그대로 다시 보임
  isHidden?: boolean;
  onClose: () => void;
  onSubmit: (draft: TeamRuleDraft) => void;
}

// 14c 규칙 추가 창 · 규칙 수정 창 (열 때마다 새로 그려서 입력이 남지 않음)
const TeamRuleFormModal = ({
  rule,
  rules,
  isHidden = false,
  onClose,
  onSubmit,
}: TeamRuleFormModalProps) => {
  const titleId = useId();
  const [text, setText] = useState(rule?.text ?? '');
  const [category, setCategory] = useState<TeamRuleCategory>(
    rule?.category ?? 'TEAM',
  );
  const [description, setDescription] = useState(rule?.description ?? '');
  const [error, setError] = useState<string>();

  const isEdit = Boolean(rule);
  const isUnchanged =
    isEdit &&
    text.trim() === rule?.text &&
    category === rule?.category &&
    description.trim() === (rule?.description ?? '');

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError('규칙 문장을 입력해 주세요');
      return;
    }
    const isDuplicate = rules.some(
      (item) => item.id !== rule?.id && item.text === trimmed,
    );
    if (isDuplicate) {
      setError('이미 등록되어 있는 팀 규칙입니다');
      return;
    }
    onSubmit({ text: trimmed, category, description: description.trim() });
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
        <Textarea
          variant="dialog"
          label="설명 (선택)"
          placeholder="왜 필요한 규칙인지 적어 두면 이슈 설명에 함께 보여요"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="md" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" size="md" disabled={isUnchanged}>
            {isEdit ? '저장' : '추가'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TeamRuleFormModal;
