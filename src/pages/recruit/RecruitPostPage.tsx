import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';

import ChoiceChips from '@/components/recruit/ChoiceChips';
import FormCard, { FIELD_LABEL_CLASS } from '@/components/recruit/FormCard';
import PostingSummary from '@/components/recruit/PostingSummary';
import TagInput from '@/components/recruit/TagInput';
import {
  MAX_QUESTIONS,
  PHASE_LABEL,
  REQUIREMENT_LABEL,
  WORK_TYPE_LABEL,
} from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Select from '@/components/ui/Select';
import Switch from '@/components/ui/Switch';
import Textarea from '@/components/ui/Textarea';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';
import { MOCK_LAYOUT } from '@/mocks/layout';
import { MOCK_RECRUIT_POSTING, MOCK_RECRUIT_TEAM } from '@/mocks/recruit';
import { JOB_LABEL } from '@/types/code';

import type {
  FormRequirement,
  ProjectPhase,
  RecruitRole,
  WorkType,
} from '@/mocks/recruit';
import type { Job } from '@/types/code';

const JOB_OPTIONS = (Object.keys(JOB_LABEL) as Job[]).map((value) => ({
  value,
  label: JOB_LABEL[value],
}));
const COUNT_OPTIONS = Array.from({ length: 10 }, (_, index) => ({
  value: String(index + 1),
  label: `${index + 1}명`,
}));
const toOptions = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));

type Step = 1 | 2;

interface Errors {
  roles?: string;
  intro?: string;
  skills?: string;
  deadline?: string;
}

// 17b 공고 작성 · 모집 내용 → 17c 지원 양식 · 마감 (대표 관리자)
const RecruitPostPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  // 수정으로 들어오면 지금 공고 값으로 채움
  // TODO: 공고 작성 · 수정 API 연결 (대표 관리자만, 403이면 "공고 작성 권한이 없습니다. (대표 관리자 전용)")
  const base = MOCK_RECRUIT_POSTING;

  const [step, setStep] = useState<Step>(1);
  const [teamName, setTeamName] = useState(MOCK_RECRUIT_TEAM.teamName);
  const [projectName, setProjectName] = useState(MOCK_RECRUIT_TEAM.projectName);
  const [roles, setRoles] = useState<RecruitRole[]>(
    base?.roles ?? [{ job: 'FRONTEND', count: 1 }],
  );
  const [intro, setIntro] = useState(base?.intro ?? '');
  const [phase, setPhase] = useState<ProjectPhase>(base?.phase ?? 'PLANNING');
  const [period, setPeriod] = useState(base?.period ?? '');
  const [weeklyHours, setWeeklyHours] = useState(base?.weeklyHours ?? '');
  const [workType, setWorkType] = useState<WorkType>(
    base?.workType ?? 'ONLINE',
  );
  const [skills, setSkills] = useState<string[]>(base?.skills ?? []);
  const [portfolio, setPortfolio] = useState<FormRequirement>(
    base?.portfolio ?? 'OPTIONAL',
  );
  const [github, setGithub] = useState<FormRequirement>(
    base?.github ?? 'OPTIONAL',
  );
  const [hasInterview, setHasInterview] = useState(base?.hasInterview ?? true);
  const [questions, setQuestions] = useState<string[]>(base?.questions ?? []);
  const [deadline, setDeadline] = useState(base?.deadline ?? '');
  const [isOpen, setIsOpen] = useState(base?.isOpen ?? true);
  const [errors, setErrors] = useState<Errors>({});
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateStep1 = () => {
    const next: Errors = {};
    if (roles.length === 0) next.roles = '모집 역할을 1개 이상 넣어 주세요';
    else if (new Set(roles.map((role) => role.job)).size !== roles.length)
      next.roles = '같은 역할이 두 번 들어 있어요. 인원을 합쳐 주세요';
    if (!intro.trim()) next.intro = '프로젝트 소개를 입력해 주세요.';
    if (skills.length === 0)
      next.skills = '필요한 기술 스택을 최소 1개 이상 추가해 주세요.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = () => {
    if (isSubmitting) return;
    if (!deadline) {
      setErrors({ deadline: '모집 마감일을 정해 주세요.' });
      return;
    }
    // 비워 둔 질문은 빼고 올림
    // TODO: 공고 작성 API에 questions.filter(...) 값으로 보냄
    setQuestions(questions.filter((question) => question.trim()));
    setIsSubmitting(true);
    showToast({
      message: isOpen
        ? '공고를 올렸어요. 팀 찾기에 바로 보여요'
        : '공고를 저장했어요. 공고 열기를 켜면 팀 찾기에 보여요',
    });
    navigate('/recruit', { replace: true });
  };

  const stepClass = (target: Step) =>
    cn(
      'flex items-center gap-1.5 text-xs leading-normal',
      step === target ? 'font-semibold text-fg' : 'text-fg-muted',
    );
  const stepNumberClass = (target: Step) =>
    cn(
      'flex size-4 items-center justify-center rounded-full text-[10px]',
      step === target ? 'bg-dark text-white' : 'bg-secondary text-fg-muted',
    );

  // TODO: authStore 연결 후 로그인 사용자 값으로 교체. 대표 관리자만
  if (!MOCK_LAYOUT.isOwner) return <Navigate to="/" replace />;

  return (
    <div className="flex w-[640px] max-w-full flex-col gap-5">
      <button
        type="button"
        onClick={() => setIsLeaveOpen(true)}
        className="cursor-pointer self-start text-[13px] leading-normal text-fg-sub hover:text-fg"
      >
        ← 팀원 모집
      </button>
      <div className="flex flex-col gap-3">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          모집 공고 작성
        </h1>
        <ol aria-label="작성 단계" className="flex items-center gap-2">
          <li
            className={stepClass(1)}
            aria-current={step === 1 ? 'step' : undefined}
          >
            <span className={stepNumberClass(1)}>1</span>
            모집 내용
          </li>
          <li aria-hidden="true" className="h-px w-5 bg-line" />
          <li
            className={stepClass(2)}
            aria-current={step === 2 ? 'step' : undefined}
          >
            <span className={stepNumberClass(2)}>2</span>
            지원 양식 · 마감
          </li>
        </ol>
      </div>

      {step === 1 ? (
        <>
          <FormCard title="팀과 프로젝트">
            <div className="grid grid-cols-2 gap-2.5">
              <Input
                variant="dialog"
                label="팀 이름"
                value={teamName}
                onChange={(event) => setTeamName(event.target.value)}
              />
              <Input
                variant="dialog"
                label="프로젝트 이름"
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
              />
            </div>
          </FormCard>

          <FormCard title="모집 역할과 인원">
            <ul className="flex flex-col gap-2">
              {roles.map((role, index) => (
                <li key={index} className="flex items-center gap-2">
                  <div className="flex-1">
                    <Select
                      variant="dialog"
                      aria-label={`모집 역할 ${index + 1}`}
                      value={role.job}
                      options={JOB_OPTIONS}
                      onChange={(event) => {
                        setRoles(
                          roles.map((item, i) =>
                            i === index
                              ? { ...item, job: event.target.value as Job }
                              : item,
                          ),
                        );
                        setErrors({ ...errors, roles: undefined });
                      }}
                    />
                  </div>
                  <div className="w-[92px]">
                    <Select
                      variant="dialog"
                      aria-label={`모집 인원 ${index + 1}`}
                      value={String(role.count)}
                      options={COUNT_OPTIONS}
                      onChange={(event) =>
                        setRoles(
                          roles.map((item, i) =>
                            i === index
                              ? { ...item, count: Number(event.target.value) }
                              : item,
                          ),
                        )
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setRoles(roles.filter((_, i) => i !== index))
                    }
                    className="w-12 cursor-pointer text-[13px] text-fg-sub hover:text-fg"
                  >
                    삭제
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                const unused = JOB_OPTIONS.find(
                  (option) => !roles.some((role) => role.job === option.value),
                );
                setRoles([
                  ...roles,
                  { job: unused?.value ?? 'FRONTEND', count: 1 },
                ]);
                setErrors({ ...errors, roles: undefined });
              }}
              className="cursor-pointer self-start text-[13px] leading-normal font-medium text-primary"
            >
              + 역할 추가
            </button>
            {errors.roles && (
              <p role="alert" className="text-xs leading-normal text-danger">
                {errors.roles}
              </p>
            )}
          </FormCard>

          <FormCard title="프로젝트">
            <Textarea
              variant="dialog"
              label="프로젝트 소개"
              rows={3}
              value={intro}
              error={errors.intro}
              onChange={(event) => {
                setIntro(event.target.value);
                setErrors({ ...errors, intro: undefined });
              }}
            />
            <div className="flex flex-col gap-2">
              <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
                진행 단계
              </span>
              <ChoiceChips
                label="진행 단계"
                options={toOptions(PHASE_LABEL)}
                value={phase}
                onChange={setPhase}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Input
                variant="dialog"
                label="기간"
                placeholder="2026-10-20 ~ 2026-12-09"
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
              />
              <Input
                variant="dialog"
                label="주당 시간"
                placeholder="주 10시간"
                value={weeklyHours}
                onChange={(event) => setWeeklyHours(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
                근무 형태
              </span>
              <ChoiceChips
                label="근무 형태"
                options={toOptions(WORK_TYPE_LABEL)}
                value={workType}
                onChange={setWorkType}
              />
            </div>
            <div className="flex flex-col gap-2">
              <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
                필요한 기술
              </span>
              <TagInput
                label="필요한 기술"
                tags={skills}
                onChange={(next) => {
                  setSkills(next);
                  setErrors({ ...errors, skills: undefined });
                }}
              />
              {errors.skills && (
                <p role="alert" className="text-xs leading-normal text-danger">
                  {errors.skills}
                </p>
              )}
            </div>
          </FormCard>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => showToast({ message: '임시 저장했어요' })}
            >
              임시 저장
            </Button>
            <Button
              size="lg"
              onClick={() => {
                if (validateStep1()) setStep(2);
              }}
            >
              다음
            </Button>
          </div>
        </>
      ) : (
        <>
          <FormCard title="지원 양식">
            {(
              [
                ['포트폴리오', portfolio, setPortfolio],
                ['GitHub 링크', github, setGithub],
              ] as const
            ).map(([label, value, setValue]) => (
              <div
                key={label}
                className="flex items-center justify-between border-b border-line pb-3"
              >
                <span className="text-sm leading-normal">{label}</span>
                <SegmentedControl
                  label={label}
                  options={toOptions(REQUIREMENT_LABEL)}
                  value={value}
                  onChange={setValue}
                  size="sm"
                />
              </div>
            ))}
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-sm leading-normal">면접</span>
              <SegmentedControl
                label="면접"
                options={[
                  { value: 'YES', label: '있음' },
                  { value: 'NO', label: '없음' },
                ]}
                value={hasInterview ? 'YES' : 'NO'}
                onChange={(value) => setHasInterview(value === 'YES')}
                size="sm"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className={FIELD_LABEL_CLASS}>
                팀이 직접 넣는 질문 (최대 {MAX_QUESTIONS}개)
              </span>
              {questions.map((question, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="flex-1">
                    <Input
                      variant="dialog"
                      aria-label={`질문 ${index + 1}`}
                      value={question}
                      onChange={(event) =>
                        setQuestions(
                          questions.map((item, i) =>
                            i === index ? event.target.value : item,
                          ),
                        )
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setQuestions(questions.filter((_, i) => i !== index))
                    }
                    className="w-12 cursor-pointer text-[13px] text-fg-sub hover:text-fg"
                  >
                    삭제
                  </button>
                </div>
              ))}
              {questions.length < MAX_QUESTIONS && (
                <button
                  type="button"
                  onClick={() => setQuestions([...questions, ''])}
                  className="cursor-pointer self-start text-[13px] leading-normal font-medium text-primary"
                >
                  + 질문 추가
                </button>
              )}
            </div>
          </FormCard>

          <FormCard title="마감과 공개">
            <div className="w-[240px]">
              <Input
                variant="dialog"
                type="date"
                label="모집 마감일"
                value={deadline}
                error={errors.deadline}
                onChange={(event) => {
                  setDeadline(event.target.value);
                  setErrors({});
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm leading-normal">공고 열기</span>
              <Switch label="공고 열기" checked={isOpen} onChange={setIsOpen} />
            </div>
          </FormCard>

          <div className="flex gap-2">
            <Button variant="secondary" size="lg" onClick={() => setStep(1)}>
              이전
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setIsPreviewOpen(true)}
            >
              미리 보기
            </Button>
            <Button size="lg" isLoading={isSubmitting} onClick={handleSubmit}>
              공고 올리기
            </Button>
          </div>
        </>
      )}

      <Modal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        labelledBy="posting-preview-title"
        className="flex w-[560px] flex-col gap-4"
      >
        <div className="flex flex-col gap-0.5">
          <h2
            id="posting-preview-title"
            className="text-lg leading-normal font-semibold"
          >
            {teamName} · {projectName}
          </h2>
          <p className="text-xs leading-normal text-fg-sub">
            팀 찾기에서 지원자가 보는 내용이에요
            {deadline && ` · ${deadline.slice(5).replace('-', '/')} 마감`}
          </p>
        </div>
        <PostingSummary
          posting={{
            intro,
            roles,
            phase,
            period,
            workType,
            weeklyHours,
            skills,
          }}
        />
        <Button
          variant="secondary"
          size="md"
          className="self-end"
          onClick={() => setIsPreviewOpen(false)}
        >
          닫기
        </Button>
      </Modal>

      <ConfirmDialog
        isOpen={isLeaveOpen}
        title="작성 중인 공고를 두고 나갈까요?"
        description="임시 저장하지 않은 내용은 사라져요."
        confirmLabel="나가기"
        cancelLabel="계속 쓰기"
        onConfirm={() => navigate('/recruit')}
        onCancel={() => setIsLeaveOpen(false)}
      />
    </div>
  );
};

export default RecruitPostPage;
