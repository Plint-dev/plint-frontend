import { useRef, useState } from 'react';

import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import { SECTION_HEAD } from '@/components/issue/issueLabels';

import type { DecisionResult } from '@/features/issue/types';

export interface DecisionDraft {
  result: DecisionResult;
  reason: string;
  // 승인 + 요구사항이 걸린 이슈일 때 바꾼 문장 (서버가 승인에 꼭 받음)
  change?: {
    requirementId: number;
    label: string;
    afterText: string;
    // 지금 문장에서 바꿨는지 (알림 문구용)
    isChanged: boolean;
  };
}

interface DecisionFormProps {
  requirements: { requirementId: number; label: string; text: string }[];
  // 결정을 보내는 중이면 버튼을 막음
  isDeciding: boolean;
  onDecide: (draft: DecisionDraft) => void;
}

// 09b 오른쪽 결정 칸: 수정안 · 결정 사유 · 승인 / 보류 · 반려 (결정할 수 있는 관리자만)
const DecisionForm = ({
  requirements,
  isDeciding,
  onDecide,
}: DecisionFormProps) => {
  const afterRef = useRef<HTMLInputElement>(null);
  const [targetLabel, setTargetLabel] = useState(requirements[0]?.label);
  const target = requirements.find(
    (requirement) => requirement.label === targetLabel,
  );
  // 지금 문장에서 고쳐 쓰도록 채워 둠
  const [afterText, setAfterText] = useState(target?.text ?? '');
  const [reason, setReason] = useState('');
  // 문장을 그대로 두고 승인하려 할 때 한 번 더 물음
  const [isKeepOpen, setIsKeepOpen] = useState(false);
  const isTextChanged = !!target && afterText.trim() !== target.text.trim();
  // 결정 사유는 모든 결정에 필수. 문장을 다 지운 채 승인하면 요구사항이 사라지므로 승인은 막음
  const hasReason = reason.trim().length > 0;
  const canApprove = hasReason && (!target || afterText.trim().length > 0);

  const selectTarget = (label: string) => {
    setTargetLabel(label);
    setAfterText(
      requirements.find((requirement) => requirement.label === label)?.text ??
        '',
    );
  };

  // 승인 + 수정안이면 서버가 원문 반영 · 작은 버전 · 태스크 갱신. 문장 그대로면 결정만 저장
  const submit = (result: DecisionResult) =>
    onDecide({
      result,
      reason: reason.trim(),
      change:
        result === 'APPROVED' && target
          ? {
              requirementId: target.requirementId,
              label: target.label,
              afterText: afterText.trim(),
              isChanged: isTextChanged,
            }
          : undefined,
    });

  const decide = (result: DecisionResult) => {
    if (result === 'APPROVED' && target && !isTextChanged) {
      setIsKeepOpen(true);
      return;
    }
    submit(result);
  };

  return (
    <div className="flex flex-col gap-4">
      {target && (
        <section className="flex flex-col gap-2.5">
          <h2 className={SECTION_HEAD}>수정안</h2>
          <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface px-3 py-2.5 leading-normal">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-fg-sub">지금 문장</p>
              {requirements.length > 1 && (
                <Dropdown
                  align="right"
                  triggerLabel={`고칠 문장, 현재 ${target.label}`}
                  triggerClassName="flex cursor-pointer items-center gap-1 text-xs font-medium text-primary"
                  trigger={
                    <>
                      다른 문장 고르기
                      <ArrowDownIcon size={10} />
                    </>
                  }
                >
                  {requirements.map((requirement) => (
                    <DropdownItem
                      key={requirement.label}
                      isSelected={requirement.label === target.label}
                      onClick={() => selectTarget(requirement.label)}
                      className="max-w-[360px]"
                    >
                      <span className="truncate">
                        {requirement.label} {requirement.text}
                      </span>
                    </DropdownItem>
                  ))}
                </Dropdown>
              )}
            </div>
            <p className="text-[13px]">
              <span className="mr-2 font-mono text-xs text-fg-sub">
                {target.label}
              </span>
              {target.text}
            </p>
          </div>
          <div className="mt-1">
            <Input
              ref={afterRef}
              label="바꾼 문장"
              isRequired
              value={afterText}
              onChange={(event) => setAfterText(event.target.value)}
            />
          </div>
        </section>
      )}

      <Textarea
        label="결정 사유"
        isRequired
        placeholder="결정한 이유를 적어 주세요"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />

      {/* 승인을 가장 크게, 보류 · 반려는 아래에 반씩 */}
      <div className="flex flex-col gap-2">
        <Button
          size="lg"
          className="w-full"
          isLoading={isDeciding}
          disabled={!canApprove}
          onClick={() => decide('APPROVED')}
        >
          승인
        </Button>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            disabled={isDeciding || !hasReason}
            onClick={() => decide('HELD')}
          >
            보류
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            disabled={isDeciding || !hasReason}
            onClick={() => decide('REJECTED')}
          >
            반려
          </Button>
        </div>
      </div>

      {target && (
        <ConfirmDialog
          isOpen={isKeepOpen}
          title="문장을 바꾸지 않고 승인할까요?"
          description={`${target.label} 문장은 그대로 두고 이슈만 승인해요. 기획서 버전은 바뀌지 않아요.`}
          target={
            <>
              <span className="mr-2 text-fg-sub">{target.label}</span>
              {target.text}
            </>
          }
          confirmLabel="그대로 승인"
          onConfirm={() => {
            setIsKeepOpen(false);
            submit('APPROVED');
          }}
          onCancel={() => {
            setIsKeepOpen(false);
            afterRef.current?.focus();
          }}
        />
      )}
    </div>
  );
};

export default DecisionForm;
