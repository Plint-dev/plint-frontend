import { Link, useNavigate } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import Button from '@/components/ui/Button';

// 없는 주소로 들어왔을 때. 시안이 없어 로그인 · 초대 화면과 같은 가운데 카드로
const NotFoundPage = () => {
  const navigate = useNavigate();
  // 새 탭에서 바로 연 주소면 돌아갈 화면이 없음 (React Router가 history.state.idx에 앱 안 이동 순서를 둠)
  const historyState = window.history.state as { idx?: number } | null;
  const canGoBack = (historyState?.idx ?? 0) > 0;

  return (
    <AuthCard title="페이지를 찾을 수 없어요">
      <p className="text-sm leading-normal text-fg-sub">
        주소가 바뀌었거나 지워진 페이지예요. 주소를 다시 확인하거나 홈에서 다시
        찾아 주세요.
      </p>
      <div className="flex flex-col gap-2">
        {/* 고정 주소라 새 탭 열기가 되도록 링크로 (모양은 큰 파란 버튼과 같게) */}
        <Link
          to="/"
          replace
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary-fill px-4 text-sm leading-normal font-medium text-on-primary-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          홈으로
        </Link>
        {canGoBack && (
          <Button
            variant="secondary"
            size="lg"
            className="w-full"
            onClick={() => navigate(-1)}
          >
            이전 화면으로
          </Button>
        )}
      </div>
    </AuthCard>
  );
};

export default NotFoundPage;
