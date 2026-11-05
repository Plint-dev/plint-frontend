import { useState } from 'react';

import {
  NEXT_STAGE,
  STAGE_DOT,
  STAGE_LABEL,
} from '@/components/recruit/recruitLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type { Applicant } from '@/mocks/recruit';

interface ApplicantPanelProps {
  applicant: Applicant;
  onClose: () => void;
  onAddMemo: (text: string) => void;
  onReject: () => void;
  onAdvance: () => void;
}

const SECTION_CLASS =
  'flex flex-col gap-2 border-b border-line py-4 text-[13px] leading-normal';

const ROW_CLASS = 'grid grid-cols-[76px_1fr] gap-x-3';

// 다음 단계 버튼 문구. 서류 통과 뒤에는 면접 시간 열기 화면으로
const ADVANCE_LABEL: Record<string, string> = {
  APPLIED: '서류 통과',
  SCREENED: '면접 시간 열기',
  INTERVIEW: '합격',
};

// 17e 지원자 상세 (오른쪽 패널)
const ApplicantPanel = ({
  applicant,
  onClose,
  onAddMemo,
  onReject,
  onAdvance,
}: ApplicantPanelProps) => {
  const [memo, setMemo] = useState('');
  const canMove = Boolean(NEXT_STAGE[applicant.stage]);

  return (
    <aside
      aria-label={`${applicant.name} 지원서`}
      className="flex w-[300px] shrink-0 flex-col self-start border-l border-line pl-4"
    >
      <div className="flex items-start gap-2.5 border-b border-line pb-4">
        <Avatar name={applicant.name} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm leading-normal font-semibold">
            {applicant.name}
          </span>
          <span className="text-xs leading-normal text-fg-sub">
            {JOB_LABEL[applicant.job]} 지원 · {applicant.appliedAt}
          </span>
        </div>
        <span className="flex items-center gap-1.5 text-xs leading-normal text-fg-sub">
          <span
            aria-hidden="true"
            className={cn('size-1.5 rounded-full', STAGE_DOT[applicant.stage])}
          />
          {STAGE_LABEL[applicant.stage]}
        </span>
        <button
          type="button"
          aria-label="지원서 닫기"
          onClick={onClose}
          className="cursor-pointer px-1 text-xs text-fg-muted hover:text-fg"
        >
          ✕
        </button>
      </div>

      <div className={SECTION_CLASS}>
        <div className={ROW_CLASS}>
          <span className="text-fg-sub">이메일</span>
          <span className="break-all">{applicant.email}</span>
        </div>
      </div>

      <section className={SECTION_CLASS}>
        <h3 className="text-sm font-semibold">프로필</h3>
        <dl className="flex flex-col gap-1.5">
          <div className={ROW_CLASS}>
            <dt className="text-fg-sub">역할</dt>
            <dd>{JOB_LABEL[applicant.job]}</dd>
          </div>
          <div className={ROW_CLASS}>
            <dt className="text-fg-sub">기술</dt>
            <dd>{applicant.skills.join(', ')}</dd>
          </div>
          <div className={ROW_CLASS}>
            <dt className="text-fg-sub">가능한 시간</dt>
            <dd>{applicant.availability}</dd>
          </div>
          <div className={ROW_CLASS}>
            <dt className="text-fg-sub">관심 분야</dt>
            <dd>{applicant.interests}</dd>
          </div>
          {applicant.portfolio && (
            <div className={ROW_CLASS}>
              <dt className="text-fg-sub">포트폴리오</dt>
              <dd>
                <a
                  href={`https://${applicant.portfolio}`}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all text-primary hover:underline"
                >
                  {applicant.portfolio}
                </a>
              </dd>
            </div>
          )}
          {applicant.github && (
            <div className={ROW_CLASS}>
              <dt className="text-fg-sub">GitHub</dt>
              <dd className="flex flex-wrap items-center gap-x-2">
                <a
                  href={`https://${applicant.github}`}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all text-primary hover:underline"
                >
                  {applicant.github}
                </a>
                {applicant.isGithubVerified && (
                  <span className="flex items-center gap-1 text-xs text-success">
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-success"
                    />
                    연결 확인됨
                  </span>
                )}
              </dd>
            </div>
          )}
        </dl>
      </section>

      {applicant.answers.length > 0 && (
        <section className={SECTION_CLASS}>
          <h3 className="text-sm font-semibold">질문 답변</h3>
          {applicant.answers.map((item) => (
            <div key={item.question} className="flex flex-col gap-1.5">
              <p className="text-xs text-fg-sub">{item.question}</p>
              <p className="rounded-lg bg-subtle px-3 py-2.5">{item.answer}</p>
            </div>
          ))}
        </section>
      )}

      <section className={SECTION_CLASS}>
        <h3 className="text-sm font-semibold">
          팀원 메모 · {applicant.memos.length}
        </h3>
        {applicant.memos.map((item, index) => (
          <div key={index} className="flex flex-col gap-0.5">
            <p className="text-xs">
              <span className="font-semibold">{item.author}</span>{' '}
              <span className="text-fg-sub">{item.date}</span>
            </p>
            <p className="whitespace-pre-wrap">{item.text}</p>
          </div>
        ))}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!memo.trim()) return;
            onAddMemo(memo.trim());
            setMemo('');
          }}
        >
          <input
            aria-label="메모 남기기"
            placeholder="메모 남기기 (Enter로 저장)"
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            className="h-10 w-full rounded-lg bg-subtle px-3 text-[13px] outline-none focus:ring-1 focus:ring-primary"
          />
        </form>
      </section>

      {canMove && (
        <div className="grid grid-cols-2 gap-2 pt-4">
          <Button variant="secondary" size="lg" onClick={onReject}>
            불합격
          </Button>
          <Button size="lg" onClick={onAdvance}>
            {ADVANCE_LABEL[applicant.stage]}
          </Button>
        </div>
      )}
      {applicant.interviewAt && (
        <p className="pt-3 text-xs leading-normal text-fg-sub">
          면접 {applicant.interviewAt} 확정
        </p>
      )}
    </aside>
  );
};

export default ApplicantPanel;
