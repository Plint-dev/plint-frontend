import { useId, useState } from 'react';

import ChipToggleGroup from '@/components/member/ChipToggleGroup';
import { FIELD_OPTIONS, JOB_OPTIONS } from '@/components/member/memberLabels';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';

import type { Field, Job } from '@/types/code';

export interface MemberFormValues {
  email: string;
  jobs: Job[];
  fields: Field[];
}

interface MemberFormModalProps {
  // invite: 15b 멤버 초대 (이메일 + 링크 복사 · 메일 보내기) · edit: 직무 · 분야 수정
  mode: 'invite' | 'edit';
  title: string;
  initialValues?: Partial<MemberFormValues>;
  // 이미 멤버 · 초대 중인 이메일
  blockedEmails?: { members: string[]; invites: string[] };
  onClose: () => void;
  onSubmit: (values: MemberFormValues, via: 'LINK' | 'MAIL' | 'SAVE') => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LABEL_CLASS = 'text-[13px] leading-normal font-medium';

// 15b 멤버 초대 창 · 15d 직무 · 분야 수정 창 (열 때마다 새로 그려서 입력이 남지 않음)
const MemberFormModal = ({
  mode,
  title,
  initialValues,
  blockedEmails,
  onClose,
  onSubmit,
}: MemberFormModalProps) => {
  const titleId = useId();
  const [email, setEmail] = useState(initialValues?.email ?? '');
  const [jobs, setJobs] = useState<Job[]>(initialValues?.jobs ?? []);
  const [fields, setFields] = useState<Field[]>(initialValues?.fields ?? []);
  const [emailError, setEmailError] = useState<string>();
  const [choiceError, setChoiceError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = (via: 'LINK' | 'MAIL' | 'SAVE') => {
    if (isSubmitting) return;
    const trimmed = email.trim().toLowerCase();
    let isValid = true;
    if (mode === 'invite') {
      if (!EMAIL_PATTERN.test(trimmed)) {
        setEmailError('올바른 이메일 주소를 입력해 주세요.');
        isValid = false;
      } else if (blockedEmails?.members.includes(trimmed)) {
        setEmailError('이미 팀 멤버로 등록되어 있는 이메일입니다.');
        isValid = false;
      } else if (blockedEmails?.invites.includes(trimmed)) {
        setEmailError(
          '이미 초대가 진행 중인 이메일입니다. 초대 중 표에서 재발송을 이용하세요.',
        );
        isValid = false;
      }
    }
    if (jobs.length === 0 || fields.length === 0) {
      setChoiceError('직무와 분야를 1개 이상 선택해 주세요.');
      isValid = false;
    }
    if (!isValid) return;
    // 메일 보내기는 보내는 동안 다시 못 누르게 (링크 복사는 바로 끝남)
    if (via === 'MAIL') setIsSubmitting(true);
    onSubmit({ email: trimmed, jobs, fields }, via);
  };

  return (
    <Modal isOpen onClose={onClose} labelledBy={titleId} className="w-[428px]">
      <div className="flex flex-col gap-5">
        <div className="flex items-start justify-between">
          <h2 id={titleId} className="text-xl leading-normal font-semibold">
            {title}
          </h2>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-subtle"
          >
            ✕
          </button>
        </div>

        {mode === 'invite' && (
          <Input
            variant="dialog"
            type="email"
            label="이메일"
            placeholder="jiwoo@groserylab.kr"
            value={email}
            error={emailError}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError(undefined);
            }}
          />
        )}

        <div className="flex flex-col gap-2">
          <span aria-hidden="true" className={LABEL_CLASS}>
            직무
          </span>
          <ChipToggleGroup
            label="직무"
            size="sm"
            options={JOB_OPTIONS}
            values={jobs}
            onChange={(next) => {
              setJobs(next);
              setChoiceError(undefined);
            }}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span aria-hidden="true" className={LABEL_CLASS}>
            분야
          </span>
          <ChipToggleGroup
            label="분야"
            size="sm"
            options={FIELD_OPTIONS}
            values={fields}
            onChange={(next) => {
              setFields(next);
              setChoiceError(undefined);
            }}
          />
          {choiceError && (
            <p role="alert" className="text-xs leading-normal text-danger">
              {choiceError}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2">
          {mode === 'invite' ? (
            <>
              <Button
                variant="secondary"
                size="md"
                onClick={() => submit('LINK')}
              >
                링크 복사
              </Button>
              <Button
                size="md"
                isLoading={isSubmitting}
                onClick={() => submit('MAIL')}
              >
                메일 보내기
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="md" onClick={onClose}>
                취소
              </Button>
              <Button size="md" onClick={() => submit('SAVE')}>
                저장
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default MemberFormModal;
