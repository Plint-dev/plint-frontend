import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import useToast from '@/components/ui/useToast';
import {
  normalizeDomain,
  validateTeamDomain,
} from '@/features/team/emailDomain';
import { useLogout } from '@/features/auth/hooks';
import { useCreateTeam } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { cn } from '@/lib/cn';

import type { TeamCreateNext } from '@/features/team/types';

type StartPath = 'REVIEW' | 'RECRUIT' | 'JOIN';

interface StartOption {
  value: StartPath;
  eyebrow: string;
  title: string;
  points: string[];
  // 계속하기를 누르면 갈 곳
  path: string;
  // 팀을 만들고 갈 곳 (TEAM-01 next). 없으면 팀 없이 이동
  teamNext?: TeamCreateNext;
}

const OPTIONS: StartOption[] = [
  {
    value: 'REVIEW',
    eyebrow: '팀이 있다면',
    title: '기획서를 바로 검토하고 싶어요',
    points: [
      '팀 이름만 정하면 바로 시작할 수 있어요',
      '기획서를 올리면 AI가 바로 검토해 줘요',
      '팀원은 나중에 초대해도 돼요',
    ],
    path: '/documents/upload',
    teamNext: 'UPLOAD_DOCUMENT',
  },
  {
    value: 'RECRUIT',
    eyebrow: '팀원이 더 필요하다면',
    title: '함께할 팀원을 모집하고 싶어요',
    points: [
      '팀과 프로젝트를 먼저 만들어요',
      '모집 공고를 올려서 팀원을 뽑아요',
      '기획서는 나중에 올려도 돼요',
    ],
    path: '/recruit',
    teamNext: 'WRITE_JOB_POST',
  },
  {
    value: 'JOIN',
    eyebrow: '아직 팀이 없다면',
    title: '팀에 들어가고 싶어요',
    points: [
      '프로필을 만들고 공고를 둘러볼 수 있어요',
      '마음에 드는 공고에 지원해요',
      '합격하면 바로 합류할 수 있어요',
    ],
    path: '/find-team',
  },
];

// 16a 가입 후 선택 (3갈래). 초대 링크로 가입한 사람은 이 화면 없이 19a로
const OnboardingPage = () => {
  const navigate = useNavigate();
  const logout = useLogout();
  const [selected, setSelected] = useState<StartPath>('REVIEW');
  // 팀을 만드는 ①·②만. 비워도 됨 (나중에 팀 설정에서)
  const [domain, setDomain] = useState('');
  const [domainError, setDomainError] = useState<string>();
  const { showToast } = useToast();
  const createTeam = useCreateTeam();

  // ①·②는 "[이름]의 팀"을 만들고 이동 (프로젝트는 기획서를 올릴 때 생김)
  const handleContinue = () => {
    if (createTeam.isPending) return;
    const option = OPTIONS.find((item) => item.value === selected);
    if (!option) return;
    if (!option.teamNext) {
      navigate(option.path, { replace: true });
      return;
    }
    const error = validateTeamDomain(domain);
    if (error) {
      setDomainError(error);
      return;
    }
    createTeam.mutate(
      {
        next: option.teamNext,
        emailDomain: normalizeDomain(domain) || undefined,
      },
      {
        onSuccess: () => {
          showToast({
            message: '팀을 만들었어요. 팀 이름은 팀 설정에서 바꿀 수 있어요',
          });
          navigate(option.path, { replace: true });
        },
        onError: (error) => {
          // 도메인 검사 실패는 칸 아래에
          if (
            isApiError(error, 'TEAM_400_PUBLIC_EMAIL_DOMAIN') ||
            isApiError(error, 'COMMON_400_VALIDATION')
          ) {
            setDomainError(
              validateTeamDomain(domain) ?? getErrorMessage(error),
            );
            return;
          }
          showToast({
            type: 'error',
            message: '팀 생성 중 오류가 발생했습니다. 다시 시도해 주세요.',
          });
        },
      },
    );
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-subtle px-4 py-10">
      <div className="flex w-full max-w-[960px] flex-col gap-6 rounded-2xl bg-surface p-8">
        <div className="flex flex-col gap-4">
          {/* 팀이 없을 때도 계정 관리 · 로그아웃은 할 수 있게 (TC-23) */}
          <div className="flex items-center justify-between">
            <p className="text-[15px] leading-normal font-semibold text-fg-sub">
              Plint
            </p>
            <div className="flex items-center gap-4 text-[13px] leading-normal text-fg-sub">
              <Link to="/account" className="hover:text-fg">
                계정 관리
              </Link>
              <button
                type="button"
                onClick={() => logout.mutate()}
                className="cursor-pointer hover:text-fg"
              >
                로그아웃
              </button>
            </div>
          </div>
          <h1
            id="onboarding-title"
            className="text-[22px] leading-normal font-semibold tracking-[-0.02em]"
          >
            어떻게 시작하시겠어요?
          </h1>
        </div>

        <div
          role="radiogroup"
          aria-labelledby="onboarding-title"
          className="grid grid-cols-3 gap-3"
        >
          {OPTIONS.map((option) => {
            const isSelected = option.value === selected;
            return (
              <label
                key={option.value}
                className={cn(
                  'flex cursor-pointer flex-col gap-2.5 rounded-xl border px-5 pt-5 pb-5 leading-normal',
                  isSelected
                    ? 'border-primary bg-primary-soft'
                    : 'border-line bg-surface hover:border-border-strong',
                )}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="start-path"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => setSelected(option.value)}
                    className="size-[18px] cursor-pointer accent-primary"
                  />
                  <span
                    className={cn(
                      'text-xs',
                      isSelected ? 'font-medium text-primary' : 'text-fg-sub',
                    )}
                  >
                    {option.eyebrow}
                  </span>
                </span>
                <span className="text-base font-semibold">{option.title}</span>
                <ul className="flex list-disc flex-col gap-1 pl-5 text-[13px] text-fg-strong">
                  {option.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </label>
            );
          })}
        </div>

        {OPTIONS.find((option) => option.value === selected)?.teamNext && (
          <div className="w-[420px] max-w-full">
            <Input
              label="회사 메일 도메인 (선택)"
              placeholder="groserylab.kr"
              value={domain}
              error={domainError}
              hint={
                normalizeDomain(domain)
                  ? `@${normalizeDomain(domain)} 메일로 초대를 수락한 사람은 바로 팀에 들어와요`
                  : '비워 두면 초대할 사람의 메일을 지정해서 초대해요. 팀 설정에서 나중에 정할 수 있어요'
              }
              onChange={(event) => {
                setDomain(event.target.value);
                setDomainError(undefined);
              }}
            />
          </div>
        )}

        <Button
          size="lg"
          className="self-start"
          isLoading={createTeam.isPending}
          onClick={handleContinue}
        >
          계속하기
        </Button>
      </div>
    </main>
  );
};

export default OnboardingPage;
