import { useState } from 'react';
import { useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';

type StartPath = 'REVIEW' | 'RECRUIT' | 'JOIN';

interface StartOption {
  value: StartPath;
  eyebrow: string;
  title: string;
  points: string[];
  // 계속하기를 누르면 갈 곳
  path: string;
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
  const { showToast } = useToast();
  const [selected, setSelected] = useState<StartPath>('REVIEW');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleContinue = () => {
    if (isSubmitting) return;
    const option = OPTIONS.find((item) => item.value === selected);
    if (!option) return;
    // TODO: 온보딩 API 연결. ①·②는 "[이름]의 팀" 팀 · 프로젝트를 자동으로 만들고 이동
    // 실패(500)면 "팀 생성 중 오류가 발생했습니다. 다시 시도해 주세요." 토스트 후 버튼을 다시 켬
    setIsSubmitting(true);
    if (selected !== 'JOIN') {
      showToast({
        message: '팀을 만들었어요. 팀 이름은 팀 설정에서 바꿀 수 있어요',
      });
    }
    navigate(option.path, { replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-subtle px-4 py-10">
      <div className="flex w-full max-w-[960px] flex-col gap-6 rounded-2xl bg-surface p-8">
        <div className="flex flex-col gap-4">
          <p className="text-[15px] leading-normal font-semibold text-fg-sub">
            Plint
          </p>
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

        <Button
          size="lg"
          className="self-start"
          isLoading={isSubmitting}
          onClick={handleContinue}
        >
          계속하기
        </Button>
      </div>
    </main>
  );
};

export default OnboardingPage;
