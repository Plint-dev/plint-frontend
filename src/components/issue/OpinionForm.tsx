import { useState } from 'react';

import Button from '@/components/ui/Button';
import Textarea from '@/components/ui/Textarea';

interface OpinionFormProps {
  request: { requester: string; deadline: string; content: string };
  onSubmit: (body: string) => void;
  // 보내는 중이면 버튼을 막음 (두 번 보내지 않게)
  isSubmitting?: boolean;
}

// 09h 의견 작성 (의견 요청을 받은 사람만)
const OpinionForm = ({
  request,
  onSubmit,
  isSubmitting = false,
}: OpinionFormProps) => {
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!body.trim()) {
      setError('의견 내용을 입력해 주세요.');
      return;
    }
    onSubmit(body.trim());
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[15px] leading-normal font-semibold">의견 작성</h2>
      <div className="flex flex-col gap-3 rounded-xl bg-subtle p-4 leading-normal">
        <div className="flex flex-col gap-1">
          <p className="text-[13px] text-fg-sub">
            {request.requester} 님 요청
            <span className="ml-2 font-medium text-conflict">
              {request.deadline}까지
            </span>
          </p>
          <p className="text-sm">{request.content}</p>
        </div>
        <Textarea
          variant="dialog"
          aria-label="의견"
          placeholder="의견을 써 주세요"
          value={body}
          error={error}
          onChange={(event) => {
            setBody(event.target.value);
            setError('');
          }}
        />
        <Button
          size="lg"
          className="self-end"
          isLoading={isSubmitting}
          onClick={handleSubmit}
        >
          보내기
        </Button>
      </div>
    </section>
  );
};

export default OpinionForm;
