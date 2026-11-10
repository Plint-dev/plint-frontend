import OptionTable from '@/components/issue/OptionTable';
import Button from '@/components/ui/Button';

import type {
  IssueOptions,
  IssueOptionsStatus,
  PerspectiveView,
} from '@/features/issue/types';

interface AiJudgeSectionProps {
  status: IssueOptionsStatus;
  perspectives: IssueOptions['perspectives'];
  options: IssueOptions['items'];
  isRetrying: boolean;
  onRetry: () => void;
}

const VIEW_NAME: Record<PerspectiveView, string> = {
  PLANNING: '기획',
  UX: '화면·UX',
  DEV: '개발',
  SECURITY: '보안',
};

const SECTION_TITLE = 'text-[15px] leading-normal font-semibold';

// 스크린 리더에 알릴 진행 상황. 실패는 role="alert"로 따로 알림
const STATUS_MESSAGE: Record<IssueOptionsStatus, string> = {
  GENERATING: 'AI가 판단 중이에요',
  READY: 'AI 판단이 나왔어요',
  FAILED: '',
};

// 09b AI 관점별 입장 · 참고 선택지. 이슈를 처음 열 때 만들기 시작해서 판단 중 · 실패 상태가 있음
// 상태가 바뀌어도 role="status" 영역은 그대로 두고 문구만 바꿔야 결과 도착을 읽어 줌
const AiJudgeSection = (props: AiJudgeSectionProps) => (
  <>
    <p role="status" className="sr-only">
      {STATUS_MESSAGE[props.status]}
    </p>
    <AiJudgeContent {...props} />
  </>
);

const AiJudgeContent = ({
  status,
  perspectives,
  options,
  isRetrying,
  onRetry,
}: AiJudgeSectionProps) => {
  if (status === 'GENERATING') {
    return (
      <section
        aria-labelledby="ai-judge-title"
        aria-busy="true"
        className="flex flex-col gap-3"
      >
        <h2 id="ai-judge-title" className={SECTION_TITLE}>
          AI 관점 · 참고 선택지
        </h2>
        <div className="flex flex-col items-center gap-2 rounded-xl bg-subtle px-4 py-10 text-center leading-normal">
          <span
            aria-hidden="true"
            className="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent"
          />
          <p className="text-sm font-semibold">AI가 판단 중이에요</p>
          <p className="text-xs text-fg-sub">
            이 이슈를 처음 열어서 관점별 입장과 참고 선택지를 만들고 있어요.
            보통 몇 초 걸려요
          </p>
        </div>
      </section>
    );
  }

  if (status === 'FAILED') {
    return (
      <section aria-labelledby="ai-judge-title" className="flex flex-col gap-3">
        <h2 id="ai-judge-title" className={SECTION_TITLE}>
          AI 관점 · 참고 선택지
        </h2>
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-xl bg-subtle px-4 py-8 text-center leading-normal"
        >
          <p className="text-sm font-semibold">AI 판단을 만들지 못했어요</p>
          <p className="text-xs text-fg-sub">
            잠시 후 다시 시도해 주세요. 선택지 없이도 아래에서 의견을 받고
            결정할 수 있어요
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-1"
            isLoading={isRetrying}
            onClick={onRetry}
          >
            다시 시도
          </Button>
        </div>
      </section>
    );
  }

  return (
    <>
      {perspectives.length > 0 && (
        <section
          aria-labelledby="ai-perspective-title"
          className="flex flex-col gap-3"
        >
          <h2 id="ai-perspective-title" className={SECTION_TITLE}>
            AI 관점별 입장
          </h2>
          <ul className="flex flex-col overflow-hidden rounded-xl border border-line">
            {perspectives.map((perspective) => (
              <li
                key={perspective.view}
                className="flex gap-4 border-b border-line px-4 py-3 text-[13px] leading-normal last:border-b-0"
              >
                <span className="w-[72px] shrink-0 text-xs text-fg-sub">
                  {VIEW_NAME[perspective.view] ?? perspective.view}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span>{perspective.position}</span>
                  {perspective.risk && (
                    <span className="text-xs text-fg-sub">
                      걱정되는 점 · {perspective.risk}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {options.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className={SECTION_TITLE}>AI 참고 선택지</h2>
          <OptionTable options={options} />
        </section>
      )}
    </>
  );
};

export default AiJudgeSection;
