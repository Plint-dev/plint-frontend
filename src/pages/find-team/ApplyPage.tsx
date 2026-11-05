import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';

import FormCard from '@/components/recruit/FormCard';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Textarea from '@/components/ui/Textarea';
import useToast from '@/components/ui/useToast';
import { MOCK_SEEKER_PROFILE, MOCK_TEAM_POSTS } from '@/mocks/findTeam';
import { JOB_LABEL } from '@/types/code';

// github.com/계정 형태인지 (주소 앞 https:// 는 없어도 됨)
const isGithubProfileUrl = (value: string) => {
  try {
    const url = new URL(
      /^https?:\/\//i.test(value.trim())
        ? value.trim()
        : `https://${value.trim()}`,
    );
    const host = url.hostname.toLowerCase();
    return (
      (host === 'github.com' || host === 'www.github.com') &&
      url.pathname.split('/').filter(Boolean).length > 0
    );
  } catch {
    return false;
  }
};

const CONSENT_SUMMARY =
  '수집: 이름, 이메일, 프로필, 답변 · 목적: 팀원 선발 · 보관: 불합격하거나 공고가 마감되면 30일 뒤 삭제';

// 18d 팀 찾기 · 지원서 작성 (내 프로필 + 공고가 요청한 것)
const ApplyPage = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const profile = MOCK_SEEKER_PROFILE;
  // TODO: 공고 · 지원서 API 연결
  const post = MOCK_TEAM_POSTS.find((item) => String(item.id) === postId);

  const [portfolio, setPortfolio] = useState(profile.portfolio);
  const [github, setGithub] = useState('');
  const [answers, setAnswers] = useState<string[]>(
    () => post?.questions.map(() => '') ?? [],
  );
  const [isAgreed, setIsAgreed] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!post) return <Navigate to="/find-team" replace />;
  // 지원 역할: 내 역할 중 이 공고가 뽑는 첫 역할
  const job =
    post.roles.find((role) => profile.jobs.includes(role.job))?.job ??
    post.roles[0].job;

  const handleSubmit = () => {
    if (isSubmitting) return;
    const next: Record<string, string> = {};
    if (post.portfolio === 'REQUIRED' && !portfolio.trim())
      next.portfolio = '포트폴리오 링크는 꼭 필요해요.';
    if (post.github === 'REQUIRED' && !isGithubProfileUrl(github))
      next.github = 'GitHub 링크는 꼭 필요해요. 주소를 끝까지 적어 주세요.';
    answers.forEach((answer, index) => {
      if (!answer.trim()) next[`q${index}`] = '답변을 적어 주세요.';
    });
    if (!isAgreed)
      next.consent = '개인정보 수집·이용에 동의해야 지원할 수 있어요.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setIsSubmitting(true);
    showToast({
      message: `${post.teamName}에 지원했어요. 결과는 메일로 알려 드려요`,
    });
    navigate('/find-team/applications', { replace: true });
  };

  return (
    <div className="mx-auto flex w-[580px] max-w-full flex-col gap-5">
      <Link
        to={`/find-team/posts/${post.id}`}
        className="self-start text-[13px] leading-normal text-fg-sub hover:text-fg"
      >
        ← {post.teamName} · {post.projectName}
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          지원서 작성
        </h1>
        <p className="text-[13px] leading-normal text-fg-sub">
          지원 역할 · {JOB_LABEL[job]}
        </p>
      </div>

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
          <dd>{profile.jobs.map((item) => JOB_LABEL[item]).join(', ')}</dd>
          <dt className="text-fg-sub">기술</dt>
          <dd>{profile.skills.join(', ')}</dd>
          <dt className="text-fg-sub">가능한 시간</dt>
          <dd>{profile.availability}</dd>
        </dl>
      </section>

      <FormCard title="이 공고가 요청한 것">
        {post.portfolio !== 'NONE' && (
          <Input
            variant="dialog"
            label={`포트폴리오 링크 (${post.portfolio === 'REQUIRED' ? '필수' : '선택'})`}
            value={portfolio}
            error={errors.portfolio}
            onChange={(event) => setPortfolio(event.target.value)}
          />
        )}
        {post.github !== 'NONE' && (
          <Input
            variant="dialog"
            label={`GitHub 링크 (${post.github === 'REQUIRED' ? '필수' : '선택'})`}
            placeholder="github.com/"
            value={github}
            error={errors.github}
            onChange={(event) => setGithub(event.target.value)}
          />
        )}
        {post.questions.map((question, index) => (
          <Textarea
            key={question}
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

      <section className="flex flex-col gap-1 rounded-xl bg-subtle px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm leading-normal font-medium">
            <input
              type="checkbox"
              checked={isAgreed}
              onChange={(event) => setIsAgreed(event.target.checked)}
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
          onClick={() => showToast({ message: '임시 저장했어요' })}
        >
          임시 저장
        </Button>
        <Button size="lg" isLoading={isSubmitting} onClick={handleSubmit}>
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
            이름, 이메일, 프로필(역할 · 기술 · 가능한 시간 · 관심 분야), 링크,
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
            setIsTermsOpen(false);
          }}
        >
          동의하고 닫기
        </Button>
      </Modal>
    </div>
  );
};

export default ApplyPage;
