import { useRef, useState } from 'react';

import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';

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

const SECTION_TITLE = 'text-[15px] leading-normal font-semibold';

// 09b 수정안 · 결정 사유 · 보류 / 반려 / 승인 (결정할 수 있는 관리자만)
const DecisionForm = ({
  requirements,
  isDeciding,
  onDecide,
}: DecisionFormProps) => {
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const afterRef = useRef<HTMLInputElement>(null);
  const [targetLabel, setTargetLabel] = useState(requirements[0]?.label);
  const target = requirements.find(
    (requirement) => requirement.label === targetLabel,
  );
  // 지금 문장에서 고쳐 쓰도록 채워 둠
  const [afterText, setAfterText] = useState(target?.text ?? '');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ after?: string; reason?: string }>({});

  const selectTarget = (label: string) => {
    setTargetLabel(label);
    setAfterText(
      requirements.find((requirement) => requirement.label === label)?.text ??
        '',
    );
    setErrors((prev) => ({ ...prev, after: undefined }));
  };

  // 승인 + 수정안이면 서버가 원문 반영 · 작은 버전 · 태스크 갱신 (백엔드 준비 중)
  const decide = (result: DecisionResult) => {
    const nextErrors = {
      // 문장을 다 지운 채 승인하면 요구사항이 사라지므로 막음
      after:
        result === 'APPROVED' && target && !afterText.trim()
          ? '바꾼 문장을 입력해 주세요.'
          : undefined,
      reason: reason.trim() ? undefined : '결정 사유를 입력해 주세요.',
    };
    setErrors(nextErrors);
    if (nextErrors.after) {
      afterRef.current?.focus();
      return;
    }
    if (nextErrors.reason) {
      reasonRef.current?.focus();
      return;
    }
    onDecide({
      result,
      reason: reason.trim(),
      change:
        result === 'APPROVED' && target
          ? {
              requirementId: target.requirementId,
              label: target.label,
              afterText: afterText.trim(),
              isChanged: afterText.trim() !== target.text,
            }
          : undefined,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {target && (
        <section className="flex flex-col gap-3">
          <h2 className={SECTION_TITLE}>수정안</h2>
          <div className="flex flex-col gap-2 rounded-xl bg-subtle p-4 leading-normal">
            <div className="flex items-center justify-between">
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
            <p className="text-sm">
              <span className="mr-2">{target.label}</span>
              {target.text}
            </p>
            <div className="mt-3">
              <Input
                ref={afterRef}
                label="바꾼 문장"
                value={afterText}
                error={errors.after}
                onChange={(event) => {
                  setAfterText(event.target.value);
                  setErrors((prev) => ({ ...prev, after: undefined }));
                }}
              />
            </div>
          </div>
        </section>
      )}

      <Textarea
        ref={reasonRef}
        label="결정 사유 (필수)"
        placeholder="왜 이렇게 정했는지 써 주세요"
        value={reason}
        error={errors.reason}
        onChange={(event) => {
          setReason(event.target.value);
          setErrors((prev) => ({ ...prev, reason: undefined }));
        }}
      />

      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          size="lg"
          disabled={isDeciding}
          onClick={() => decide('HELD')}
        >
          보류
        </Button>
        <Button
          variant="secondary"
          size="lg"
          disabled={isDeciding}
          onClick={() => decide('REJECTED')}
        >
          반려
        </Button>
        <Button
          size="lg"
          isLoading={isDeciding}
          onClick={() => decide('APPROVED')}
        >
          승인
        </Button>
      </div>
    </div>
  );
};

export default DecisionForm;
