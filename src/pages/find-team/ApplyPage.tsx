import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';

import LoadingText from '@/components/recruit/LoadingText';
import FormCard from '@/components/recruit/FormCard';
import { WORK_TYPE_LABEL } from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import BackLink from '@/components/ui/BackLink';
import {
  useApplication,
  useApplicationMutations,
  useJobPost,
  useMyApplications,
  useProfile,
} from '@/features/matching/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { JOB_LABEL } from '@/types/code';

import type {
  ApplicationDetail,
  JobPostDetail,
  Profile,
} from '@/features/matching/types';

const CONSENT_SUMMARY =
  '수집: 이름, 이메일, 프로필, 답변 · 목적: 팀원 선발 · 보관: 불합격하거나 공고가 마감되면 30일 뒤 삭제';

interface ApplyFormProps {
  post: JobPostDetail;
  profile: Profile;
  // 임시 저장한 지원서 (있으면 그 답변 · 역할로 시작)
  draft?: ApplicationDetail;
}

// 18d 팀 찾기 · 지원서 작성 (내 프로필 + 공고가 요청한 것, MAT-11)
const ApplyForm = ({ post, profile, draft }: ApplyFormProps) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { apply } = useApplicationMutations();

  // 지원 역할: 임시 저장한 역할 → 내 역할 중 이 공고가 뽑는 첫 역할 → 첫 역할
  const [postRoleId, setPostRoleId] = useState(
    () =>
      post.roles.find((role) => role.role === draft?.role)?.postRoleId ??
      post.roles.find((role) => profile.roles.includes(role.role))
        ?.postRoleId ??
      post.roles[0]?.postRoleId,
  );
  const [answers, setAnswers] = useState<string[]>(() =>
    post.questions.map(
      (_, index) =>
        draft?.answers.find((item) => item.index === index + 1)?.answer ?? '',
    ),
  );
  const [isAgreed, setIsAgreed] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const role = post.roles.find((item) => item.postRoleId === postRoleId);

  const send = (submit: boolean) => {
    if (apply.isPending || postRoleId === undefined) return;
    apply.mutate(
      {
        postId: post.postId,
        body: {
          postRoleId,
          answers: answers.map((answer, index) => ({
            index: index + 1,
            answer: answer.trim(),
          })),
          consent: isAgreed,
          submit,
        },
      },
      {
        onSuccess: () => {
          if (!submit) {
            showToast({ message: '임시 저장했어요' });
            return;
          }
          showToast({
            message: `${post.teamName}에 지원했어요. 결과는 메일로 알려 드려요`,
          });
          navigate('/find-team/applications', { replace: true });
        },
        onError: (error) => {
          if (isApiError(error, 'MATCH_400_CONSENT_REQUIRED')) {
            setErrors({ consent: getErrorMessage(error) });
            return;
          }
          showApiError(error);
        },
      },
    );
  };

  const handleSubmit = () => {
    const next: Record<string, string> = {};
    answers.forEach((answer, index) => {
      if (!answer.trim()) next[`q${index}`] = '답변을 적어 주세요.';
    });
    if (!isAgreed)
      next.consent = '개인정보 수집·이용에 동의해야 지원할 수 있어요.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    send(true);
  };

  return (
    <div className="mx-auto flex w-[580px] max-w-full flex-col gap-5">
      <PageTop gap={5} bleed>
        <BackLink to={`/find-team/posts/${post.postId}`}>
          {post.teamName}
        </BackLink>
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            지원서 작성
          </h1>
          {post.roles.length > 1 ? (
            <div className="flex items-center gap-2 text-[13px] leading-normal text-fg-sub">
              지원 역할
              <Select
                aria-label="지원 역할"
                value={String(postRoleId)}
                options={post.roles.map((item) => ({
                  value: String(item.postRoleId),
                  label: JOB_LABEL[item.role],
                }))}
                onChange={(event) => setPostRoleId(Number(event.target.value))}
              />
            </div>
          ) : (
            <p className="text-[13px] leading-normal text-fg-sub">
              지원 역할 · {role ? JOB_LABEL[role.role] : '-'}
            </p>
          )}
        </div>
      </PageTop>

      <section className="flex flex-col gap-3 rounded-xl bg-subtle px-4 pt-4 pb-4 text-[13px] leading-normal">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">내 프로필</h2>
          <Button
            variant="outline"
            size="sm"
            className="border-transparent"
            onClick={() => navigate('/find-team/profile')}
          >
            프로필 수정
          </Button>
        </div>
        <dl className="grid grid-cols-[76px_1fr] gap-y-1.5">
          <dt className="text-fg-sub">이름</dt>
          <dd>{profile.name}</dd>
          <dt className="text-fg-sub">역할</dt>
          <dd>{profile.roles.map((item) => JOB_LABEL[item]).join(', ')}</dd>
          <dt className="text-fg-sub">기술</dt>
          <dd>{profile.skills.join(', ') || '-'}</dd>
          <dt className="text-fg-sub">가능한 시간</dt>
          <dd>{profile.availableHours ?? '-'}</dd>
          <dt className="text-fg-sub">근무 형태</dt>
          <dd>{profile.workType ? WORK_TYPE_LABEL[profile.workType] : '-'}</dd>
          {profile.portfolioUrl && (
            <>
              <dt className="text-fg-sub">포트폴리오</dt>
              <dd className="break-all">{profile.portfolioUrl}</dd>
            </>
          )}
          {profile.githubUrl && (
            <>
              <dt className="text-fg-sub">GitHub</dt>
              <dd className="break-all">{profile.githubUrl}</dd>
            </>
          )}
        </dl>
      </section>

      {post.questions.length > 0 && (
        <FormCard title="이 공고가 요청한 것">
          {post.questions.map((question, index) => (
            <Textarea
              key={index}
              variant="dialog"
              label={question}
              placeholder="답변을 적어 주세요"
              rows={3}
              value={answers[index]}
              error={errors[`q${index}`]}
              onChange={(event) =>
                setAnswers(
                  answers.map((item, i) =>
                    i === index ? event.target.value : item,
                  ),
                )
              }
            />
          ))}
        </FormCard>
      )}

      <section className="flex flex-col gap-1 rounded-xl bg-subtle px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm leading-normal font-medium">
            <input
              type="checkbox"
              checked={isAgreed}
              onChange={(event) => {
                setIsAgreed(event.target.checked);
                setErrors({ ...errors, consent: '' });
              }}
              className="size-4 cursor-pointer accent-primary"
            />
            개인정보 수집·이용에 동의해요 (필수)
          </label>
          <button
            type="button"
            onClick={() => setIsTermsOpen(true)}
            className="cursor-pointer text-[13px] leading-normal font-medium text-primary"
          >
            전문 보기
          </button>
        </div>
        <p className="pl-6 text-xs leading-normal text-fg-sub">
          {CONSENT_SUMMARY}
        </p>
        {errors.consent && (
          <p role="alert" className="pl-6 text-xs leading-normal text-danger">
            {errors.consent}
          </p>
        )}
      </section>

      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          size="lg"
          disabled={apply.isPending}
          onClick={() => send(false)}
        >
          임시 저장
        </Button>
        <Button size="lg" isLoading={apply.isPending} onClick={handleSubmit}>
          지원하기
        </Button>
      </div>

      <Modal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        labelledBy="consent-title"
        className="flex w-[480px] flex-col gap-4"
      >
        <h2 id="consent-title" className="text-lg leading-normal font-semibold">
          개인정보 수집·이용 동의
        </h2>
        {/* TODO: 법무 확인된 전문으로 교체 */}
        <dl className="grid grid-cols-[72px_1fr] gap-y-2 text-[13px] leading-normal">
          <dt className="text-fg-sub">수집 항목</dt>
          <dd>
            이름, 이메일, 프로필(역할 · 기술 · 가능한 시간 · 근무 형태), 링크,
            질문 답변
          </dd>
          <dt className="text-fg-sub">목적</dt>
          <dd>지원한 팀의 팀원 선발과 결과 안내</dd>
          <dt className="text-fg-sub">보관 기간</dt>
          <dd>불합격하거나 공고가 마감되면 30일 뒤 삭제</dd>
          <dt className="text-fg-sub">거부 권리</dt>
          <dd>동의하지 않을 수 있지만, 이 경우 지원할 수 없어요</dd>
        </dl>
        <Button
          size="md"
          className="self-end"
          onClick={() => {
            setIsAgreed(true);
            setErrors({ ...errors, consent: '' });
            setIsTermsOpen(false);
          }}
        >
          동의하고 닫기
        </Button>
      </Modal>
    </div>
  );
};

const ApplyPage = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const id = Number(postId);
  const postQuery = useJobPost(Number.isNaN(id) ? undefined : id);
  const profileQuery = useProfile();
  const myApplicationsQuery = useMyApplications();
  // 이 공고에 임시 저장한 지원서
  const draftId = myApplicationsQuery.data?.find(
    (item) => item.postId === id && item.status === 'DRAFT',
  )?.applicationId;
  const draftQuery = useApplication(draftId);

  if (Number.isNaN(id)) return <Navigate to="/find-team" replace />;
  const error = postQuery.error ?? profileQuery.error;
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-sm text-fg-sub">{getErrorMessage(error)}</p>
        <Button variant="outline" onClick={() => navigate('/find-team')}>
          공고 목록으로
        </Button>
      </div>
    );
  }
  const post = postQuery.data;
  const profile = profileQuery.data;
  if (
    !post ||
    !profile ||
    myApplicationsQuery.isPending ||
    (draftId !== undefined && draftQuery.isPending)
  ) {
    return <LoadingText>지원서를 불러오는 중이에요…</LoadingText>;
  }
  // 지원했거나 · 모집 중이 아니거나 · 우리 팀 공고면 지원할 수 없어 상세로
  if (post.applied || post.status !== 'OPEN' || post.isMyTeamPost) {
    return <Navigate to={`/find-team/posts/${id}`} replace />;
  }
  // 프로필이 지원서에 그대로 붙어서 먼저 만들어야 함 (MATCH_400_PROFILE_REQUIRED)
  if (!profile.exists) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-sm text-fg-sub">
          팀 찾기 프로필을 먼저 저장해 주세요. 지원서에 프로필이 그대로 붙어요.
        </p>
        <Button onClick={() => navigate('/find-team/profile')}>
          프로필 만들기
        </Button>
      </div>
    );
  }

  return <ApplyForm post={post} profile={profile} draft={draftQuery.data} />;
};

export default ApplyPage;
