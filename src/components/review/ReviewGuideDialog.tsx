import { useId } from 'react';
import type { ReactNode } from 'react';

import IssueTypeIcon from '@/components/review/IssueTypeIcon';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';

interface ReviewGuideDialogProps {
  isOpen: boolean;
  title: string;
  // 관리자가 아니면 흐린 문장 안내를 한 줄 더 보여줌
  showsDimmedGuide: boolean;
  onClose: () => void;
  onHide: () => void;
}

const GuideRow = ({
  example,
  title,
  description,
}: {
  example: ReactNode;
  title: string;
  description: string;
}) => (
  <div className="flex items-start gap-3.5 py-1 leading-normal">
    <div className="flex h-10 w-30 shrink-0 items-center gap-1 rounded-lg bg-subtle px-3 text-[13px] whitespace-nowrap">
      {example}
    </div>
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <p className="text-sm font-medium">{title}</p>
      <p className="text-[13px] text-fg-sub">{description}</p>
    </div>
  </div>
);

// 04a 원문 검토 화면 보는 법. 처음 들어올 때 · (i) 버튼으로 다시 열기
const ReviewGuideDialog = ({
  isOpen,
  title,
  showsDimmedGuide,
  onClose,
  onHide,
}: ReviewGuideDialogProps) => {
  const titleId = useId();
  const number = <span className="text-xs font-semibold text-primary">①</span>;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy={titleId}
      className="flex max-h-[90vh] w-[500px] flex-col gap-4 overflow-y-auto"
    >
      <h2 id={titleId} className="text-lg leading-normal font-semibold">
        {title} 화면 보는 법
      </h2>
      <GuideRow
        example={
          <>
            {number}
            <span className="underline decoration-issue-line decoration-2 underline-offset-4">
              문제 문장
            </span>
          </>
        }
        title="주황 밑줄 + 번호"
        description="AI가 찾은 문제예요. 누르면 오른쪽에서 이유를 봐요."
      />
      <GuideRow
        example={
          <>
            {number}
            <span className="text-fg-muted"> ↔ </span>
            {number}
          </>
        }
        title="같은 번호"
        description="서로 부딪히는 두 문장이에요."
      />
      <GuideRow
        example={
          <span className="underline decoration-change-line decoration-dotted decoration-[1.5px] underline-offset-4">
            바뀐 문장
          </span>
        }
        title="점선 밑줄"
        description="최근 바뀌었거나 팀원이 제안한 문장이에요."
      />
      {showsDimmedGuide && (
        <GuideRow
          example={<span className="opacity-40">흐린 문장</span>}
          title="흐린 글자"
          description="흐린 문장은 다른 분야 영역이에요."
        />
      )}
      <h3 className="text-[15px] leading-normal font-semibold">
        확인할 문제 앞 표시
      </h3>
      <GuideRow
        example={<IssueTypeIcon type="CONTRADICTION" />}
        title="충돌"
        description="서로 맞지 않는 문장이 있어요"
      />
      <GuideRow
        example={<IssueTypeIcon type="LEGAL" />}
        title="기준 위반"
        description="법이나 팀 규칙에 어긋날 수 있어요"
      />
      <GuideRow
        example={<IssueTypeIcon type="AMBIGUOUS" />}
        title="품질"
        description="빠진 내용이 있거나 뜻이 모호해요"
      />
      <GuideRow
        example={<span className="font-medium text-danger">심각도 높음</span>}
        title="빨간 글자"
        description="개발을 시작할 수 없거나 가입·결제에 영향이 커요."
      />
      <div className="flex justify-end gap-1">
        <button
          type="button"
          onClick={onHide}
          className="h-9 cursor-pointer rounded-lg px-2.5 text-[13px] leading-normal font-medium text-fg-sub"
        >
          다시 보지 않기
        </button>
        <Button size="sm" className="h-9 px-3.5" onClick={onClose}>
          확인
        </Button>
      </div>
    </Modal>
  );
};

export default ReviewGuideDialog;
