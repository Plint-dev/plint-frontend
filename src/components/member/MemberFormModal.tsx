import { useId, useState } from 'react';
import { Link } from 'react-router';

import { teamSettingPath } from '@/components/layout/menu';
import ChipToggleGroup from '@/components/member/ChipToggleGroup';
import {
  FIELD_OPTIONS,
  INVITE_EMAIL_ERROR,
  JOB_OPTIONS,
} from '@/components/member/memberLabels';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { getEmailDomain } from '@/features/team/emailDomain';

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
  // 이미 초대 중(초대 보냄)인 이메일. 이미 멤버인지는 서버가 알려 줌
  invitedEmails?: string[];
  // 팀 도메인 (없으면 null). 있으면 그 도메인 메일만, 없으면 메일 지정 초대만
  teamDomain?: string | null;
  onClose: () => void;
  // 끝날 때까지 버튼을 막음. 이메일 칸에 보여 줄 오류가 있으면 돌려줌
  onSubmit: (
    values: MemberFormValues,
    via: 'LINK' | 'MAIL' | 'SAVE',
  ) => Promise<string | undefined>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LABEL_CLASS = 'text-[13px] leading-normal font-medium';

// 15b 멤버 초대 창 · 15d 직무 · 분야 수정 창 (열 때마다 새로 그려서 입력이 남지 않음)
const MemberFormModal = ({
  mode,
  title,
  initialValues,
  invitedEmails,
  teamDomain = null,
  onClose,
  onSubmit,
}: MemberFormModalProps) => {
  const titleId = useId();
  const emailGuideId = useId();
  const [email, setEmail] = useState(initialValues?.email ?? '');
  const [jobs, setJobs] = useState<Job[]>(initialValues?.jobs ?? []);
  const [fields, setFields] = useState<Field[]>(initialValues?.fields ?? []);
  const [emailError, setEmailError] = useState<string>();
  const [choiceError, setChoiceError] = useState<string>();
  const [submittingVia, setSubmittingVia] = useState<
    'LINK' | 'MAIL' | 'SAVE'
  >();

  const submit = async (via: 'LINK' | 'MAIL' | 'SAVE') => {
    if (submittingVia) return;
    const trimmed = email.trim().toLowerCase();
    let isValid = true;
    // 도메인 있는 팀만 링크 복사에 이메일을 비워도 됨 (그 도메인 메일로 링크를 연 첫 한 사람이 수락)
    const isEmailOptional =
      via === 'LINK' && trimmed === '' && teamDomain !== null;
    if (mode === 'invite' && !isEmailOptional) {
      if (trimmed === '' && teamDomain === null) {
        setEmailError(INVITE_EMAIL_ERROR.REQUIRED);
        isValid = false;
      } else if (!EMAIL_PATTERN.test(trimmed)) {
        setEmailError(INVITE_EMAIL_ERROR.INVALID);
        isValid = false;
      } else if (teamDomain && getEmailDomain(trimmed) !== teamDomain) {
        setEmailError(INVITE_EMAIL_ERROR.domainMismatch(teamDomain));
        isValid = false;
      } else if (invitedEmails?.includes(trimmed)) {
        setEmailError(INVITE_EMAIL_ERROR.PENDING);
        isValid = false;
      }
    }
    if (jobs.length === 0 || fields.length === 0) {
      setChoiceError('직무와 분야를 1개 이상 선택해 주세요.');
      isValid = false;
    }
    if (!isValid) return;
    setSubmittingVia(via);
    try {
      const error = await onSubmit({ email: trimmed, jobs, fields }, via);
      if (error) setEmailError(error);
    } finally {
      setSubmittingVia(undefined);
    }
  };

  // 보내는 동안에는 닫지 않음 (닫힌 뒤 결과가 와서 실패 · 저장을 놓치지 않게)
  const close = () => {
    if (!submittingVia) onClose();
  };

  return (
    <Modal isOpen onClose={close} labelledBy={titleId} className="w-[428px]">
      <div className="flex flex-col gap-5">
        <div className="flex items-start justify-between">
          <h2 id={titleId} className="text-xl leading-normal font-semibold">
            {title}
          </h2>
          <button
            type="button"
            aria-label="닫기"
            onClick={close}
            className="flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-subtle"
          >
            ✕
          </button>
        </div>

        {mode === 'invite' && (
          <div className="flex flex-col gap-1.5">
            <Input
              variant="dialog"
              type="email"
              label="이메일"
              placeholder={`jiwoo@${teamDomain ?? 'groserylab.kr'}`}
              hint={
                teamDomain
                  ? `@${teamDomain} 메일만 가능해요. 비우면 링크로 1명만 합류해요`
                  : undefined
              }
              aria-describedby={teamDomain ? undefined : emailGuideId}
              value={email}
              error={emailError}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError(undefined);
              }}
            />
            {!teamDomain && (
              <p
                id={emailGuideId}
                className="text-xs leading-normal text-fg-sub"
              >
                초대한 메일로만 합류할 수 있어요 ·{' '}
                {/* 팀 정보 탭으로 옮기면 이 창도 닫힘. 보내는 동안에는 결과를 놓치지 않게 막음 */}
                <Link
                  to={teamSettingPath('INFO')}
                  aria-disabled={Boolean(submittingVia)}
                  onClick={(event) => {
                    if (submittingVia) event.preventDefault();
                  }}
                  className="font-medium text-primary hover:underline"
                >
                  회사 도메인 설정
                </Link>
              </p>
            )}
          </div>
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
                isLoading={submittingVia === 'LINK'}
                disabled={Boolean(submittingVia) && submittingVia !== 'LINK'}
                onClick={() => void submit('LINK')}
              >
                링크 복사
              </Button>
              <Button
                size="md"
                isLoading={submittingVia === 'MAIL'}
                disabled={Boolean(submittingVia) && submittingVia !== 'MAIL'}
                onClick={() => void submit('MAIL')}
              >
                메일 보내기
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="secondary"
                size="md"
                disabled={Boolean(submittingVia)}
                onClick={close}
              >
                취소
              </Button>
              <Button
                size="md"
                isLoading={submittingVia === 'SAVE'}
                disabled={Boolean(submittingVia) && submittingVia !== 'SAVE'}
                onClick={() => void submit('SAVE')}
              >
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
