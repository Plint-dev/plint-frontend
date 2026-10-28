import { useNavigate } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import { AccountValue, AuthInfoList } from '@/components/auth/AuthInfoList';
import Button from '@/components/ui/Button';

// 01f 직접 가입 · 초대 대기
const InviteWaitingPage = () => {
  const navigate = useNavigate();

  return (
    <AuthCard title="초대를 기다리고 있어요">
      <AuthInfoList items={[{ label: '내 계정', value: <AccountValue /> }]} />
      {/* 팀 만들기는 가입 후 선택(16)에서 */}
      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        onClick={() => navigate('/onboarding')}
      >
        직접 팀 만들기
      </Button>
    </AuthCard>
  );
};

export default InviteWaitingPage;
