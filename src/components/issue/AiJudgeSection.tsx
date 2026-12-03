import { SECTION_HEAD } from '@/components/issue/issueLabels';
import OptionTable from '@/components/issue/OptionTable';
import Button from '@/components/ui/Button';
import { cn } from '@/lib/cn';

import type {
  IssueOptions,
  IssueOptionsStatus,
  PerspectiveView,
} from '@/features/issue/types';
import type { Job } from '@/types/code';
import RefText from '@/components/common/RefText';

interface AiJudgeSectionProps {
  status: IssueOptionsStatus;
  perspectives: IssueOptions['perspectives'];
  // 보는 사람의 직무 (그 직무가 주로 보는 관점 줄을 강조)
  myJobs: readonly Job[];
  options: IssueOptions['items'];
  isRetrying: boolean;
  onRetry: () => void;
}

const VIEW_NAME: Record<PerspectiveView, string> = {
  PLANNING: '일정·범위',
  UX: '화면·UX',
  DEV: '개발',
  SECURITY: '보안',
};

// 관점은 항상 이 순서로 4줄
const VIEW_ORDER: PerspectiveView[] = ['UX', 'DEV', 'SECURITY', 'PLANNING'];

// 직무마다 주로 보는 관점. 보안 직무는 없어서 백엔드가 맡음, QA는 따로 없음
const JOB_VIEWS: Record<Job, PerspectiveView[]> = {
  PLANNER: ['PLANNING'],
  DESIGN: ['UX'],
  FRONTEND: ['UX', 'DEV'],
  BACKEND: ['DEV', 'SECURITY'],
  QA: [],
};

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
  myJobs,
  options,
  isRetrying,
  onRetry,
}: AiJudgeSectionProps) => {
  const myViews = new Set(myJobs.flatMap((job) => JOB_VIEWS[job] ?? []));

  if (status !== 'READY') {
    return (
      <section
        aria-labelledby="ai-judge-title"
        aria-busy={status === 'GENERATING'}
        className="flex flex-col gap-2.5"
      >
        <h2 id="ai-judge-title" className={SECTION_HEAD}>
          AI 관점과 참고 선택지
        </h2>
        {status === 'GENERATING' ? (
          <p className="flex items-center gap-2 border-t border-line py-4 text-[13px] leading-normal text-fg-sub">
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent"
            />
            AI가 관점별 입장과 참고 선택지를 만들고 있어요. 보통 몇 초 걸려요
          </p>
        ) : (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 border-t border-line py-4 text-[13px] leading-normal"
          >
            <p className="text-fg-sub">
              AI 판단을 만들지 못했어요. 선택지 없이도 의견을 받고 결정할 수
              있어요
            </p>
            <Button
              variant="outline"
              size="sm"
              isLoading={isRetrying}
              onClick={onRetry}
            >
              다시 시도
            </Button>
          </div>
        )}
      </section>
    );
  }

  return (
    <>
      {perspectives.length > 0 && (
        <section
          aria-labelledby="ai-perspective-title"
          className="flex flex-col gap-2.5"
        >
          <h2 id="ai-perspective-title" className={SECTION_HEAD}>
            AI 관점별 입장
          </h2>
          <ul className="flex flex-col border-t border-line">
            {VIEW_ORDER.map((view) => {
              const perspective = perspectives.find(
                (item) => item.view === view,
              );
              const isMine = myViews.has(view);
              // AI가 고르지 않은 관점도 줄은 남김 (4개 항상 같은 자리)
              if (!perspective) {
                return (
                  <li
                    key={view}
                    className="flex gap-4 border-b border-l-2 border-line border-l-transparent px-3 py-3 leading-normal"
                  >
                    <span className="w-[72px] shrink-0 pt-px text-xs font-semibold text-fg-muted">
                      {VIEW_NAME[view]}
                    </span>
                    <span className="text-[13px] text-fg-muted">
                      이 쟁점과는 관련이 적어요
                    </span>
                  </li>
                );
              }
              return (
                <li
                  key={perspective.view}
                  className={cn(
                    'flex gap-4 border-b border-l-2 border-line border-l-transparent px-3 py-3 leading-normal',
                    // 보는 사람 직무의 관점: 옅은 바탕 + 왼쪽 선 (내용은 모두에게 같게)
                    isMine && 'border-l-primary bg-primary-soft',
                  )}
                >
                  <span
                    className={cn(
                      'w-[72px] shrink-0 pt-px text-xs font-semibold',
                      isMine ? 'text-fg' : 'text-fg-sub',
                    )}
                  >
                    {VIEW_NAME[perspective.view] ?? perspective.view}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-sm">
                      <RefText text={perspective.position} />
                    </span>
                    {perspective.risk && (
                      <span className="text-[13px] text-fg-sub">
                        <span className="mr-2 text-xs font-medium">위험</span>
                        <RefText text={perspective.risk} />
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {options.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className={SECTION_HEAD}>AI 참고 선택지</h2>
          <OptionTable options={options} />
        </section>
      )}
    </>
  );
};

export default AiJudgeSection;
