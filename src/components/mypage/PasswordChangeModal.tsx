import { useId, useState } from 'react';
import type { FormEvent } from 'react';

import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import PasswordInput from '@/components/ui/PasswordInput';
import useToast from '@/components/ui/useToast';
import { useChangePassword } from '@/features/account/hooks';
import {
  PASSWORD_PATTERN,
  PASSWORD_RULE_MESSAGE,
  stripFieldName,
} from '@/features/auth/passwordRule';
import { getErrorMessage, isApiError } from '@/lib/apiError';

const LOCKED_MESSAGE =
  '비밀번호를 여러 번 틀렸습니다. 10분 뒤 다시 시도해 주세요.';

interface FormErrors {
  current?: string;
  next?: string;
  confirm?: string;
}

interface PasswordChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// 20e 마이페이지 · 비밀번호 변경 창 (20c 계정 탭에서 열림)
// 바꾸면 지금 기기만 남기고 다른 기기는 로그아웃 (AUTH-22)
const PasswordChangeModal = ({ isOpen, onClose }: PasswordChangeModalProps) => {
  const titleId = useId();
  const { showToast } = useToast();
  const changePassword = useChangePassword();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  const close = () => {
    setCurrent('');
    setNext('');
    setConfirm('');
    setErrors({});
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (!current) nextErrors.current = '현재 비밀번호를 입력해 주세요.';
    if (!PASSWORD_PATTERN.test(next)) nextErrors.next = PASSWORD_RULE_MESSAGE;
    else if (next === current)
      nextErrors.next = '현재 비밀번호와 다른 비밀번호를 써 주세요.';
    if (!confirm) nextErrors.confirm = '새 비밀번호를 한 번 더 입력해 주세요.';
    else if (confirm !== next)
      nextErrors.confirm = '비밀번호가 일치하지 않습니다.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    changePassword.mutate(
      { currentPassword: current, newPassword: next },
      {
        onSuccess: ({ loggedOut }) => {
          showToast({
            message:
              loggedOut > 0
                ? '비밀번호를 바꿨어요. 다른 기기는 모두 로그아웃했어요.'
                : '비밀번호를 바꿨어요.',
          });
          close();
        },
        onError: (error) => {
          if (isApiError(error, 'AUTH_400_CURRENT_PASSWORD_WRONG')) {
            setErrors({ current: getErrorMessage(error) });
          } else if (isApiError(error, 'AUTH_429_LOGIN_LOCKED')) {
            setErrors({ current: LOCKED_MESSAGE });
          } else if (
            isApiError(error, 'COMMON_400_VALIDATION') ||
            isApiError(error, 'AUTH_400_PASSWORD_TOO_LONG')
          ) {
            setErrors({ next: stripFieldName(getErrorMessage(error)) });
          } else {
            showToast({
              type: 'error',
              message:
                '비밀번호를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.',
            });
          }
        },
      },
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      closeOnBackdrop={false}
      labelledBy={titleId}
      className="flex w-[460px] flex-col gap-4 px-7 py-6"
    >
      <div className="flex items-center justify-between leading-normal">
        <h2 id={titleId} className="text-lg font-bold">
          비밀번호 변경
        </h2>
        <button
          type="button"
          aria-label="닫기"
          onClick={close}
          className="-m-2 flex size-9 cursor-pointer items-center justify-center rounded-md text-base text-fg-sub hover:bg-secondary"
        >
          ✕
        </button>
      </div>
      <p className="text-[13px] leading-normal text-fg-sub">
        바꾸면 이 기기를 뺀 다른 기기는 모두 로그아웃돼요.
      </p>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <PasswordInput
          label="현재 비밀번호"
          autoComplete="current-password"
          value={current}
          onChange={(event) => {
            setCurrent(event.target.value);
            setErrors((prev) => ({ ...prev, current: undefined }));
          }}
          error={errors.current}
        />
        <PasswordInput
          label="새 비밀번호"
          placeholder="8자 이상, 영문과 숫자"
          autoComplete="new-password"
          value={next}
          onChange={(event) => {
            setNext(event.target.value);
            setErrors((prev) => ({ ...prev, next: undefined }));
          }}
          error={errors.next}
        />
        <PasswordInput
          label="새 비밀번호 확인"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => {
            setConfirm(event.target.value);
            setErrors((prev) => ({ ...prev, confirm: undefined }));
          }}
          error={errors.confirm}
        />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={close}>
            취소
          </Button>
          <Button type="submit" isLoading={changePassword.isPending}>
            비밀번호 바꾸기
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default PasswordChangeModal;
