import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import LoadingText from '@/components/recruit/LoadingText';
import ChoiceChips from '@/components/recruit/ChoiceChips';
import { FIELD_LABEL_CLASS, RequiredMark } from '@/components/recruit/FormCard';
import PostingSummary from '@/components/recruit/PostingSummary';
import TagInput from '@/components/recruit/TagInput';
import {
  PHASE_LABEL,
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
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import BackLink from '@/components/ui/BackLink';
import { useMember } from '@/features/auth/member';
import { useJobPost, usePostMutations } from '@/features/matching/hooks';
import { MAX_QUESTIONS } from '@/features/matching/types';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type {
  JobPostDetail,
  JobPostRequest,
  PostStatus,
  ProjectStage,
  RoleCount,
  WorkType,
} from '@/features/matching/types';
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

interface FormSectionProps {
  title: string;
  isRequired?: boolean;
  children: ReactNode;
}

// 공고 작성 화면의 묶음: 회색 상자 없이 흰 바탕에 제목 + 칸, 묶음 사이는 얇은 선
const FormSection = ({
  title,
  isRequired = false,
  children,
}: FormSectionProps) => {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 border-t border-line pt-8"
    >
      <h2 id={titleId} className="text-base leading-normal font-semibold">
        {title}
        {isRequired && <RequiredMark />}
      </h2>
      {children}
    </section>
  );
};

// 공고 제목 최대 글자 수 (서버와 같음)
const TITLE_MAX = 60;

interface Errors {
  title?: string;
  roles?: string;
  intro?: string;
  period?: string;
  hours?: string;
  skills?: string;
  deadline?: string;
}

interface RecruitPostFormProps {
  // 수정 · 이어서 쓰기면 지금 공고 (새 공고면 없음)
  base?: JobPostDetail;
  initialStep: Step;
}

// 17b 공고 작성 · 모집 내용 → 17c 지원 양식 · 마감 (대표 관리자)
const RecruitPostForm = ({ base, initialStep }: RecruitPostFormProps) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { team } = useMember();
  const { createPost, updatePost } = usePostMutations(team.teamId);

  // 임시 저장으로 만든 공고 (다음 저장 · 올리기는 이 공고를 고침)
  const [postId, setPostId] = useState(base?.postId ?? null);
  const [status, setStatus] = useState<PostStatus>(base?.status ?? 'DRAFT');
  const [step, setStep] = useState<Step>(initialStep);
  const [title, setTitle] = useState(base?.title ?? '');
  const [roles, setRoles] = useState<RoleCount[]>(
    base?.roles.map(({ role, headcount }) => ({ role, headcount })) ?? [
      { role: 'FRONTEND', headcount: 1 },
    ],
  );
  const [intro, setIntro] = useState(base?.intro ?? '');
  const [phase, setPhase] = useState<ProjectStage>(base?.stage ?? 'PLANNING');
  const [periodStart, setPeriodStart] = useState(base?.period?.start ?? '');
  const [periodEnd, setPeriodEnd] = useState(base?.period?.end ?? '');
  const [hoursPerWeek, setHoursPerWeek] = useState(
    base?.hoursPerWeek != null ? String(base.hoursPerWeek) : '',
  );
  const [workType, setWorkType] = useState<WorkType>(
    base?.workType ?? 'ONLINE',
  );
  const [skills, setSkills] = useState<string[]>(base?.skills ?? []);
  const [hasInterview, setHasInterview] = useState(base?.hasInterview ?? true);
  const [questions, setQuestions] = useState<string[]>(base?.questions ?? []);
  const [deadline, setDeadline] = useState(base?.deadline ?? '');
  const [isOpen, setIsOpen] = useState(status !== 'CLOSED');
  const [errors, setErrors] = useState<Errors>({});
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const isSubmitting = createPost.isPending || updatePost.isPending;
  const isPublished = status !== 'DRAFT';

  // 비워 둔 칸은 보내지 않음 (임시 저장은 빈 칸 허용, 올릴 때는 서버가 필수 칸 검사)
  const toRequest = (): JobPostRequest => ({
    title: title.trim() || undefined,
    roles,
    intro: intro.trim() || undefined,
    stage: phase,
    periodStart: periodStart || undefined,
    periodEnd: periodEnd || undefined,
    hoursPerWeek: hoursPerWeek ? Number(hoursPerWeek) : undefined,
    workType,
    skills,
    questions: questions.map((item) => item.trim()).filter(Boolean),
    hasInterview,
    deadline: deadline || undefined,
  });

  const save = (publish: boolean, onSaved: (savedId: number) => void) => {
    const body = toRequest();
    if (postId === null) {
      createPost.mutate(
        { ...body, publish },
        {
          onSuccess: (result) => {
            setPostId(result.postId);
            setStatus(result.status);
            onSaved(result.postId);
          },
          onError: showApiError,
        },
      );
      return;
    }
    // 임시 저장한 공고를 올리면 OPEN, 올린 공고의 공고 열기를 끄면 마감
    const nextStatus =
      publish && status === 'DRAFT'
        ? 'OPEN'
        : !publish && status === 'OPEN'
          ? 'CLOSED'
          : undefined;
    updatePost.mutate(
      { postId, body: { ...body, status: nextStatus } },
      {
        onSuccess: (result) => {
          setStatus(result.status);
          onSaved(result.postId);
        },
        onError: showApiError,
      },
    );
  };

  const handleDraftSave = () => {
    if (isSubmitting) return;
    save(false, () => showToast({ message: '임시 저장했어요' }));
  };

  const validateStep1 = () => {
    const next: Errors = {};
    if (!title.trim()) next.title = '공고 제목을 입력해 주세요.';
    if (roles.length === 0) next.roles = '모집 역할을 1개 이상 넣어 주세요';
    else if (new Set(roles.map((role) => role.role)).size !== roles.length)
      next.roles = '같은 역할이 두 번 들어 있어요. 인원을 합쳐 주세요';
    if (!intro.trim()) next.intro = '프로젝트 소개를 입력해 주세요.';
    if (!periodStart || !periodEnd) next.period = '기간을 정해 주세요.';
    else if (periodStart > periodEnd)
      next.period = '끝나는 날이 시작하는 날보다 앞이에요.';
    if (!hoursPerWeek || Number(hoursPerWeek) <= 0)
      next.hours = '주당 시간을 숫자로 넣어 주세요.';
    if (skills.length === 0)
      next.skills = '필요한 기술 스택을 최소 1개 이상 추가해 주세요.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = () => {
    if (isSubmitting) return;
    // 수정에서 2단계로 바로 들어와도 올릴 때는 1단계 조건(기술 스택 1개 이상 등)을 지킴
    if (isOpen && !validateStep1()) {
      setStep(1);
      return;
    }
    if (!deadline) {
      setErrors({ deadline: '모집 마감일을 정해 주세요.' });
      return;
    }
    save(isOpen, (savedId) => {
      showToast({
        message: !isOpen
          ? status === 'DRAFT'
            ? '공고를 저장했어요. 공고 열기를 켜면 팀 찾기에 보여요'
            : '공고를 저장하고 모집을 마감했어요'
          : isPublished
            ? '공고를 저장했어요'
            : '공고를 올렸어요. 팀 찾기에 바로 보여요',
      });
      // 올렸거나 마감한 공고는 그 공고 상세로, 아직 임시 저장이면 목록의 임시 저장 탭으로
      navigate(
        !isOpen && status === 'DRAFT'
          ? '/recruit?status=DRAFT'
          : `/recruit/posts/${savedId}`,
        { replace: true },
      );
    });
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

  return (
    <div className="flex flex-col gap-5">
      <PageTop gap={5}>
        <BackLink onClick={() => setIsLeaveOpen(true)}>팀원 모집</BackLink>
        <div className="flex flex-col gap-5">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            {isPublished ? '모집 공고 수정' : '모집 공고 작성'}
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
      </PageTop>
      {/* 고정 영역은 화면 끝까지, 작성 칸은 한 열 640px */}
      <div className="flex w-[640px] max-w-full flex-col gap-8 pb-4">
        {step === 1 ? (
          <>
            {/* 공고 제목은 묶음 없이 폼 맨 위 */}
            <Input
              variant="dialog"
              label="공고 제목"
              isRequired
              placeholder="예: 디자이너 모집"
              maxLength={TITLE_MAX}
              value={title}
              error={errors.title}
              onChange={(event) => {
                setTitle(event.target.value);
                setErrors({ ...errors, title: undefined });
              }}
            />

            <FormSection title="모집 역할과 인원" isRequired>
              <ul className="flex flex-col gap-2">
                {roles.map((role, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <div className="flex-1">
                      <Select
                        variant="dialog"
                        aria-label={`모집 역할 ${index + 1}`}
                        value={role.role}
                        options={JOB_OPTIONS}
                        onChange={(event) => {
                          setRoles(
                            roles.map((item, i) =>
                              i === index
                                ? { ...item, role: event.target.value as Job }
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
                        value={String(role.headcount)}
                        options={COUNT_OPTIONS}
                        onChange={(event) =>
                          setRoles(
                            roles.map((item, i) =>
                              i === index
                                ? {
                                    ...item,
                                    headcount: Number(event.target.value),
                                  }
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
                    (option) =>
                      !roles.some((role) => role.role === option.value),
                  );
                  setRoles([
                    ...roles,
                    { role: unused?.value ?? 'FRONTEND', headcount: 1 },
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
            </FormSection>

            <FormSection title="프로젝트">
              <Textarea
                variant="dialog"
                label="프로젝트 소개"
                isRequired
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
                  <RequiredMark />
                </span>
                <ChoiceChips
                  label="진행 단계 (필수)"
                  options={toOptions(PHASE_LABEL)}
                  value={phase}
                  onChange={setPhase}
                />
              </div>
              <div className="grid grid-cols-[1fr_1fr_120px] items-start gap-2.5">
                <Input
                  variant="dialog"
                  type="date"
                  label="시작하는 날"
                  isRequired
                  value={periodStart}
                  error={errors.period}
                  onChange={(event) => {
                    setPeriodStart(event.target.value);
                    setErrors({ ...errors, period: undefined });
                  }}
                />
                <Input
                  variant="dialog"
                  type="date"
                  label="끝나는 날"
                  isRequired
                  value={periodEnd}
                  min={periodStart || undefined}
                  onChange={(event) => {
                    setPeriodEnd(event.target.value);
                    setErrors({ ...errors, period: undefined });
                  }}
                />
                <Input
                  variant="dialog"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  label="주당 시간"
                  isRequired
                  placeholder="10"
                  value={hoursPerWeek}
                  error={errors.hours}
                  onChange={(event) => {
                    setHoursPerWeek(event.target.value);
                    setErrors({ ...errors, hours: undefined });
                  }}
                />
              </div>
              <div className="flex flex-col gap-2">
                <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
                  근무 형태
                  <RequiredMark />
                </span>
                <ChoiceChips
                  label="근무 형태 (필수)"
                  options={toOptions(WORK_TYPE_LABEL)}
                  value={workType}
                  onChange={setWorkType}
                />
              </div>
              <div className="flex flex-col gap-2">
                <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
                  필요한 기술
                  <RequiredMark />
                </span>
                <TagInput
                  label="필요한 기술 (필수)"
                  tags={skills}
                  onChange={(next) => {
                    setSkills(next);
                    setErrors({ ...errors, skills: undefined });
                  }}
                />
                {errors.skills && (
                  <p
                    role="alert"
                    className="text-xs leading-normal text-danger"
                  >
                    {errors.skills}
                  </p>
                )}
              </div>
            </FormSection>

            <div className="flex justify-end gap-2 border-t border-line pt-6">
              {!isPublished && (
                <Button
                  variant="secondary"
                  size="lg"
                  isLoading={isSubmitting}
                  onClick={handleDraftSave}
                >
                  임시 저장
                </Button>
              )}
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
            <FormSection title="지원 양식">
              <div className="flex items-center justify-between">
                <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
                  면접
                  <RequiredMark />
                </span>
                <SegmentedControl
                  label="면접 (필수)"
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
            </FormSection>

            <FormSection title="마감과 공개">
              <div className="w-[240px]">
                <Input
                  variant="dialog"
                  type="date"
                  label="모집 마감일"
                  isRequired
                  value={deadline}
                  error={errors.deadline}
                  onChange={(event) => {
                    setDeadline(event.target.value);
                    setErrors({});
                  }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className={FIELD_LABEL_CLASS}>공고 열기</span>
                <Switch
                  label="공고 열기"
                  checked={isOpen}
                  disabled={status === 'CLOSED'}
                  onChange={setIsOpen}
                />
              </div>
            </FormSection>

            <div className="flex gap-2 border-t border-line pt-6">
              <Button variant="secondary" size="lg" onClick={() => setStep(1)}>
                이전
              </Button>
              <span className="flex-1" />
              <Button
                variant="secondary"
                size="lg"
                onClick={() => setIsPreviewOpen(true)}
              >
                미리 보기
              </Button>
              <Button size="lg" isLoading={isSubmitting} onClick={handleSubmit}>
                {isPublished ? '저장' : '공고 올리기'}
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
              {team.teamName}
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
              stage: phase,
              period:
                periodStart && periodEnd
                  ? { start: periodStart, end: periodEnd }
                  : null,
              workType,
              hoursPerWeek: hoursPerWeek ? Number(hoursPerWeek) : null,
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
          description={
            isPublished
              ? '저장하지 않은 내용은 사라져요.'
              : '임시 저장하지 않은 내용은 사라져요.'
          }
          confirmLabel="나가기"
          cancelLabel="계속 쓰기"
          onConfirm={() => navigate('/recruit')}
          onCancel={() => setIsLeaveOpen(false)}
        />
      </div>
    </div>
  );
};

// ?postId= 로 들어오면 그 공고를 고침 (step=2면 마감 · 공개부터)
const RecruitPostPage = () => {
  const [searchParams] = useSearchParams();
  const postIdParam = searchParams.get('postId');
  const postId = postIdParam ? Number(postIdParam) : undefined;
  const initialStep: Step = searchParams.get('step') === '2' ? 2 : 1;
  const postQuery = useJobPost(postId);

  if (postId === undefined) return <RecruitPostForm initialStep={1} />;
  if (postQuery.isPending) {
    return <LoadingText>공고를 불러오는 중이에요…</LoadingText>;
  }
  if (postQuery.isError) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-sm text-fg-sub">
          {getErrorMessage(postQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void postQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }
  return (
    <RecruitPostForm
      key={postQuery.data.postId}
      base={postQuery.data}
      initialStep={initialStep}
    />
  );
};

export default RecruitPostPage;
