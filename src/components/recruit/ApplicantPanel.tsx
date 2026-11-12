import { useState } from 'react';

import {
  formatDay,
  formatSlot,
  nextStage,
  STAGE_DOT,
  STAGE_LABEL,
  WORK_TYPE_LABEL,
} from '@/components/recruit/recruitLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { useApplication } from '@/features/matching/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type { ApplicantStage } from '@/features/matching/types';

interface ApplicantPanelProps {
  applicationId: number;
  // 면접 없는 공고면 서류 통과 다음이 합격
  hasInterview: boolean;
  isMoving: boolean;
  isAddingNote: boolean;
  onClose: () => void;
  // 저장되면 onDone (입력칸 비우기)
  onAddNote: (body: string, onDone: () => void) => void;
  onReject: () => void;
  onAdvance: (current: ApplicantStage) => void;
}

const SECTION_CLASS =
  'flex flex-col gap-2 border-b border-line py-4 text-[13px] leading-normal';

const ROW_CLASS = 'grid grid-cols-[76px_1fr] gap-x-3';

// 다음 단계 버튼 문구. 면접 있는 공고는 서류 통과 뒤에 면접 시간 열기 화면으로
const advanceLabel = (stage: ApplicantStage, hasInterview: boolean) => {
  if (stage === 'APPLIED') return '서류 통과';
  if (stage === 'DOC_PASSED') return hasInterview ? '면접 시간 열기' : '합격';
  return '합격';
};

const toHref = (url: string) =>
  /^https?:\/\//i.test(url) ? url : `https://${url}`;

const LinkValue = ({ url }: { url: string }) => (
  <a
    href={toHref(url)}
    target="_blank"
    rel="noreferrer"
    className="break-all text-primary hover:underline"
  >
    {url}
  </a>
);

// 17e 지원자 상세 (오른쪽 패널, MAT-15)
const ApplicantPanel = ({
  applicationId,
  hasInterview,
  isMoving,
  isAddingNote,
  onClose,
  onAddNote,
  onReject,
  onAdvance,
}: ApplicantPanelProps) => {
  const [memo, setMemo] = useState('');
  const {
    data: detail,
    error,
    isPending,
    refetch,
  } = useApplication(applicationId);

  const closeButton = (
    <button
      type="button"
      aria-label="지원서 닫기"
      onClick={onClose}
      className="cursor-pointer px-1 text-xs text-fg-muted hover:text-fg"
    >
      ✕
    </button>
  );

  if (isPending || error) {
    return (
      <aside
        aria-label="지원서"
        className="flex w-[300px] shrink-0 flex-col gap-3 self-start border-l border-line pl-4"
      >
        <div className="flex justify-end">{closeButton}</div>
        {error ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-sm text-fg-sub">{getErrorMessage(error)}</p>
            <Button variant="outline" onClick={() => void refetch()}>
              다시 시도
            </Button>
          </div>
        ) : (
          <p role="status" className="py-10 text-center text-sm text-fg-sub">
            지원서를 불러오는 중이에요…
          </p>
        )}
      </aside>
    );
  }

  const stage = detail.status === 'DRAFT' ? 'APPLIED' : detail.status;
  const { profile } = detail;
  const canMove = nextStage(stage, hasInterview) !== null;
  const confirmedSlot = detail.interviewSlots.find(
    (slot) => slot.status === 'SELECTED',
  );

  return (
    <aside
      aria-label={`${profile.name} 지원서`}
      className="flex w-[300px] shrink-0 flex-col self-start border-l border-line pl-4"
    >
      <div className="flex items-start gap-2.5 border-b border-line pb-4">
        <Avatar name={profile.name} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm leading-normal font-semibold">
            {profile.name}
          </span>
          <span className="text-xs leading-normal text-fg-sub">
            {JOB_LABEL[detail.role]} 지원
            {detail.appliedAt && ` · ${formatDay(detail.appliedAt)}`}
          </span>
        </div>
        <span className="flex items-center gap-1.5 text-xs leading-normal text-fg-sub">
          <span
            aria-hidden="true"
            className={cn('size-1.5 rounded-full', STAGE_DOT[stage])}
          />
          {STAGE_LABEL[stage]}
        </span>
        {closeButton}
      </div>

      {profile.email && (
        <div className={SECTION_CLASS}>
          <div className={ROW_CLASS}>
            <span className="text-fg-sub">이메일</span>
            <span className="break-all">{profile.email}</span>
          </div>
        </div>
      )}

      <section className={SECTION_CLASS}>
        <h3 className="text-sm font-semibold">프로필</h3>
        <dl className="flex flex-col gap-1.5">
          <div className={ROW_CLASS}>
            <dt className="text-fg-sub">역할</dt>
            <dd>{profile.roles.map((role) => JOB_LABEL[role]).join(', ')}</dd>
          </div>
          <div className={ROW_CLASS}>
            <dt className="text-fg-sub">기술</dt>
            <dd>{profile.skills.join(', ') || '-'}</dd>
          </div>
          <div className={ROW_CLASS}>
            <dt className="text-fg-sub">가능한 시간</dt>
            <dd>{profile.availableHours ?? '-'}</dd>
          </div>
          <div className={ROW_CLASS}>
            <dt className="text-fg-sub">근무 형태</dt>
            <dd>
              {profile.workType ? WORK_TYPE_LABEL[profile.workType] : '-'}
            </dd>
          </div>
          {profile.portfolioUrl && (
            <div className={ROW_CLASS}>
              <dt className="text-fg-sub">포트폴리오</dt>
              <dd>
                <LinkValue url={profile.portfolioUrl} />
              </dd>
            </div>
          )}
          {profile.githubUrl && (
            <div className={ROW_CLASS}>
              <dt className="text-fg-sub">GitHub</dt>
              <dd>
                <LinkValue url={profile.githubUrl} />
              </dd>
            </div>
          )}
        </dl>
      </section>

      {detail.answers.length > 0 && (
        <section className={SECTION_CLASS}>
          <h3 className="text-sm font-semibold">질문 답변</h3>
          {detail.answers.map((item) => (
            <div key={item.index} className="flex flex-col gap-1.5">
              <p className="text-xs text-fg-sub">{item.question}</p>
              <p className="rounded-lg bg-subtle px-3 py-2.5 whitespace-pre-wrap">
                {item.answer}
              </p>
            </div>
          ))}
        </section>
      )}

      <section className={SECTION_CLASS}>
        <h3 className="text-sm font-semibold">
          팀원 메모 · {detail.notes.length}
        </h3>
        {detail.notes.map((item) => (
          <div key={item.noteId} className="flex flex-col gap-0.5">
            <p className="text-xs">
              <span className="font-semibold">{item.author}</span>{' '}
              <span className="text-fg-sub">
                {formatDay(item.createdAt.slice(0, 10))}
              </span>
            </p>
            <p className="whitespace-pre-wrap">{item.body}</p>
          </div>
        ))}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!memo.trim() || isAddingNote) return;
            onAddNote(memo.trim(), () => setMemo(''));
          }}
        >
          <input
            aria-label="메모 남기기"
            placeholder="메모 남기기 (Enter로 저장)"
            value={memo}
            disabled={isAddingNote}
            onChange={(event) => setMemo(event.target.value)}
            className="h-10 w-full rounded-lg bg-subtle px-3 text-[13px] outline-none focus:ring-1 focus:ring-primary"
          />
        </form>
      </section>

      {canMove && (
        <div className="grid grid-cols-2 gap-2 pt-4">
          <Button
            variant="secondary"
            size="lg"
            disabled={isMoving}
            onClick={onReject}
          >
            불합격
          </Button>
          <Button
            size="lg"
            isLoading={isMoving}
            onClick={() => onAdvance(stage)}
          >
            {advanceLabel(stage, hasInterview)}
          </Button>
        </div>
      )}
      {confirmedSlot && (
        <p className="pt-3 text-xs leading-normal text-fg-sub">
          면접 {formatSlot(confirmedSlot.startAt, confirmedSlot.durationMin)}{' '}
          확정
        </p>
      )}
    </aside>
  );
};

export default ApplicantPanel;
