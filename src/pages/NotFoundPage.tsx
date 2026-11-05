import { useNavigate } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import Button from '@/components/ui/Button';

// 없는 주소로 들어왔을 때. 시안이 없어 로그인 · 초대 화면과 같은 가운데 카드로
const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <AuthCard title="페이지를 찾을 수 없어요">
      <p className="text-sm leading-normal text-fg-sub">
        주소가 바뀌었거나 지워진 페이지예요. 주소를 다시 확인하거나 홈에서 다시
        찾아 주세요.
      </p>
      <div className="flex flex-col gap-2">
        <Button
          size="lg"
          className="w-full"
          onClick={() => navigate('/', { replace: true })}
        >
          홈으로
        </Button>
        <Button
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={() => navigate(-1)}
        >
          이전 화면으로
        </Button>
      </div>
    </AuthCard>
  );
};

export default NotFoundPage;
