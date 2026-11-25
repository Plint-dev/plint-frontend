import { useNavigate } from 'react-router';

import HomeHeading from '@/components/home/HomeHeading';
import Button from '@/components/ui/Button';

interface HiddenProjectsHomeProps {
  firstName: string;
  // 프로젝트 관리(관리자)에서 숨김 해제 · 새 기획서 올리기를 할 수 있을 때만 버튼
  isAdmin: boolean;
}

// 눈 감은 아이콘 (숨김)
const HiddenIcon = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-6"
  >
    <path d="M3 3l18 18" />
    <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
    <path d="M9.4 5.3A9.8 9.8 0 0 1 12 5c5 0 8.5 4.2 9.5 7-.4 1.1-1.2 2.5-2.4 3.7M6.6 6.6C4.6 7.9 3.1 9.9 2.5 12c1 2.8 4.5 7 9.5 7 1.6 0 3-.4 4.3-1.1" />
  </svg>
);

// 보이는 프로젝트는 없고 숨긴 프로젝트만 있을 때 홈 (TC-24). 이미 쓰던 팀이라 시작하기는 보여 주지 않음
const HiddenProjectsHome = ({
  firstName,
  isAdmin,
}: HiddenProjectsHomeProps) => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-6">
      <HomeHeading title={`${firstName} 님, 안녕하세요`} />
      <div className="flex flex-col items-center gap-5 rounded-2xl border border-line bg-surface px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-subtle text-fg-sub">
          <HiddenIcon />
        </span>
        <div className="flex flex-col gap-1.5 leading-normal">
          <p className="text-[17px] font-semibold">
            {isAdmin
              ? '모든 프로젝트를 숨겼어요'
              : '모든 프로젝트가 숨겨져 있어요'}
          </p>
          <p className="text-sm break-keep text-fg-sub">
            {isAdmin
              ? '숨긴 프로젝트는 프로젝트 관리에서 다시 보이게 할 수 있어요.'
              : '관리자가 프로젝트를 다시 보이게 하면 홈에서 볼 수 있어요.'}
          </p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/documents/upload')}
            >
              새 기획서 올리기
            </Button>
            <Button size="lg" onClick={() => navigate('/projects')}>
              프로젝트 관리
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default HiddenProjectsHome;
