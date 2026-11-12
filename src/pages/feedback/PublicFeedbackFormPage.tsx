import { useState } from 'react';
import type { FormEvent } from 'react';
import { useParams } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import Button from '@/components/ui/Button';
import Textarea from '@/components/ui/Textarea';
import { useSubmitFeedbackForm } from '@/features/feedback/hooks';
import {
  FEEDBACK_CONTENT_MAX,
  FEEDBACK_CONTENT_MIN,
} from '@/features/feedback/types';
import { getErrorMessage, isApiError } from '@/lib/apiError';

// 폼이 없거나 닫혔으면 다시 보내도 소용없어 입력 칸 대신 안내만
const CLOSED_CODES = [
  'FEEDBACK_404_FORM_NOT_FOUND',
  'FEEDBACK_403_FORM_CLOSED',
];

// 공개 피드백 폼 (로그인 없이). 대표 관리자가 공유한 링크로 들어옴
const PublicFeedbackFormPage = () => {
  const { slug = '' } = useParams();
  const submit = useSubmitFeedbackForm(slug);
  const [content, setContent] = useState('');
  const [error, setError] = useState<string>();
  const [closedMessage, setClosedMessage] = useState<string>();
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = content.trim();
    if (trimmed.length < FEEDBACK_CONTENT_MIN) {
      setError(`${FEEDBACK_CONTENT_MIN}자 이상 입력해 주세요.`);
      return;
    }
    submit.mutate(trimmed, {
      onSuccess: () => setIsSent(true),
      onError: (submitError) => {
        if (CLOSED_CODES.some((code) => isApiError(submitError, code))) {
          setClosedMessage(getErrorMessage(submitError));
          return;
        }
        setError(getErrorMessage(submitError));
      },
    });
  };

  if (closedMessage) {
    return (
      <AuthCard title="피드백 보내기">
        <p className="text-sm leading-normal text-fg-sub">{closedMessage}</p>
      </AuthCard>
    );
  }

  if (isSent) {
    return (
      <AuthCard title="의견을 보냈어요">
        <p className="text-sm leading-normal text-fg-sub">
          보내 주신 의견은 서비스를 고치는 데 쓸게요. 고마워요.
        </p>
        <Button
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={() => {
            setContent('');
            setIsSent(false);
          }}
        >
          하나 더 보내기
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="피드백 보내기">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Textarea
          label="불편했던 점이나 바라는 점을 알려 주세요"
          placeholder="예: 결제 버튼을 눌러도 반응이 없어요"
          rows={6}
          value={content}
          maxLength={FEEDBACK_CONTENT_MAX}
          error={error}
          onChange={(event) => {
            setContent(event.target.value);
            setError(undefined);
          }}
        />
        <p className="-mt-2 text-right text-xs leading-normal text-fg-sub">
          {content.length.toLocaleString()} /{' '}
          {FEEDBACK_CONTENT_MAX.toLocaleString()}자
        </p>
        <Button
          type="submit"
          size="lg"
          className="w-full"
          isLoading={submit.isPending}
        >
          보내기
        </Button>
      </form>
    </AuthCard>
  );
};

export default PublicFeedbackFormPage;
