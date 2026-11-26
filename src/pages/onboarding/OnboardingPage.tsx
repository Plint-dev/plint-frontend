import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import useToast from '@/components/ui/useToast';
import { useLogout, useMe } from '@/features/auth/hooks';
import { useCreateTeam } from '@/features/team/hooks';
import { TEAM_NAME_MAX_LENGTH } from '@/features/team/types';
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
  const { data: me } = useMe();
  const [selected, setSelected] = useState<StartPath>('REVIEW');
  // 팀을 만드는 ①·②만. 비우면 서버가 "[이름]의 팀"으로 만듦 (팀 설정에서 바꿀 수 있음)
  // 회사 메일 도메인은 팀 설정에서 정함 (가입 첫 화면에서는 뺌)
  const [teamName, setTeamName] = useState('');
  const [teamNameError, setTeamNameError] = useState<string>();
  const defaultTeamName = me ? `${me.name}의 팀` : '내 이름의 팀';
  const { showToast } = useToast();
  const createTeam = useCreateTeam();

  // ①·②는 팀을 만들고 이동 (프로젝트는 기획서를 올릴 때 생김)
  const handleContinue = () => {
    if (createTeam.isPending) return;
    const option = OPTIONS.find((item) => item.value === selected);
    if (!option) return;
    if (!option.teamNext) {
      navigate(option.path, { replace: true });
      return;
    }
    const name = teamName.trim();
    if (name.length > TEAM_NAME_MAX_LENGTH) {
      setTeamNameError(`팀 이름은 ${TEAM_NAME_MAX_LENGTH}자까지 쓸 수 있어요.`);
      return;
    }
    createTeam.mutate(
      { next: option.teamNext, name: name || undefined },
      {
        onSuccess: () => {
          showToast({
            message: '팀을 만들었어요. 팀 이름은 팀 설정에서 바꿀 수 있어요',
          });
          navigate(option.path, { replace: true });
        },
        onError: (error) => {
          // 이름 검사 실패는 칸 아래에
          if (isApiError(error, 'COMMON_400_VALIDATION')) {
            setTeamNameError(getErrorMessage(error));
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
              <div
                key={option.value}
                onClick={() => setSelected(option.value)}
                className={cn(
                  'flex cursor-pointer flex-col gap-4 rounded-xl border px-5 pt-5 pb-5 leading-normal',
                  isSelected
                    ? 'border-primary bg-primary-soft'
                    : 'border-line bg-surface hover:border-border-strong',
                )}
              >
                <label className="flex cursor-pointer flex-col gap-2.5">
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
                  <span className="text-base font-semibold">
                    {option.title}
                  </span>
                  <ul className="flex list-disc flex-col gap-1 pl-5 text-[13px] text-fg-strong">
                    {option.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </label>
              </div>
            );
          })}
        </div>

        {/* 카드 아래 한 줄: 왼쪽 팀 이름(팀을 만드는 카드만) · 오른쪽 끝 계속하기 */}
        <div className="flex items-start gap-3">
          {OPTIONS.find((option) => option.value === selected)?.teamNext && (
            <div className="w-[360px] max-w-full">
              <Input
                // 계속하기 버튼과 줄을 맞추려고 칸 위 이름 대신 칸 안 안내 · 화면 읽기용 이름
                aria-label="팀 이름"
                placeholder={`팀 이름 (예: ${defaultTeamName})`}
                value={teamName}
                maxLength={TEAM_NAME_MAX_LENGTH}
                error={teamNameError}
                hint={
                  teamName.trim()
                    ? `${teamName.length}/${TEAM_NAME_MAX_LENGTH}`
                    : `비워 두면 '${defaultTeamName}'으로 만들어요`
                }
                onChange={(event) => {
                  setTeamName(event.target.value);
                  setTeamNameError(undefined);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                    handleContinue();
                  }
                }}
              />
            </div>
          )}
          <Button
            size="lg"
            className="ml-auto"
            isLoading={createTeam.isPending}
            onClick={handleContinue}
          >
            계속하기
          </Button>
        </div>
      </div>
    </main>
  );
};

export default OnboardingPage;
