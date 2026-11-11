import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import { AccountValue, AuthInfoList } from '@/components/auth/AuthInfoList';
import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { useInvite, useRemindInvite } from '@/features/auth/hooks';
import { inviteTokenStorage } from '@/features/auth/session';
import { getErrorMessage } from '@/lib/apiError';
import { useAuthStore } from '@/store/authStore';

const REMIND_ERROR_MESSAGES = {
  INVITE_429_TOO_MANY_REQUESTS: '승인 요청은 1시간에 한 번 보낼 수 있어요.',
};

// 잠금이 풀릴 때까지 남은 시간 안내 (1분 미만은 '곧')
const getRemindWaitHint = (remainingMs: number) => {
  const minutes = Math.ceil(remainingMs / (60 * 1000));
  return remainingMs < 60 * 1000
    ? '곧 다시 보낼 수 있어요'
    : `${minutes}분 뒤 다시 보낼 수 있어요`;
};

// 01e 초대 수락 · 관리자 승인 대기 (초대 수락 뒤, 또는 로그인 결과가 PENDING_APPROVAL일 때)
// 초대 토큰이 없으면(다른 기기 등) 승인 요청 다시 보내기만 숨김
const InvitePendingPage = () => {
  const { showToast } = useToast();
  const isLoggedIn = useAuthStore((state) => Boolean(state.accessToken));
  const [inviteToken] = useState(() => inviteTokenStorage.get());
  const { data: invite } = useInvite(inviteToken ?? '');
  const remindInvite = useRemindInvite();
  // 다시 보낼 수 있는 시각 (보낸 뒤 1시간)
  const [nextAvailableAt, setNextAvailableAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (nextAvailableAt === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => window.clearInterval(timer);
  }, [nextAvailableAt]);

  if (!isLoggedIn) return <Navigate to="/login" replace />;

  const isRemindLocked = nextAvailableAt !== null && now < nextAvailableAt;

  const handleRemind = () => {
    if (!inviteToken) return;
    remindInvite.mutate(inviteToken, {
      onSuccess: ({ nextAvailableAt: availableAt }) => {
        setNextAvailableAt(new Date(availableAt).getTime());
        setNow(Date.now());
        showToast({ message: '승인 요청을 다시 보냈어요.' });
      },
      // TODO: 429 응답에 nextAvailableAt이 오면 그 시각까지 잠금 (plint-backend#92)
      onError: (remindError) =>
        showToast({
          type: 'error',
          message: getErrorMessage(remindError, REMIND_ERROR_MESSAGES),
        }),
    });
  };

  return (
    <AuthCard title="관리자 승인을 기다리고 있어요">
      <AuthInfoList
        items={[
          ...(invite
            ? [
                { label: '팀', value: invite.teamName },
                {
                  label: '승인하는 사람',
                  value: `${invite.invitedBy} · 대표 관리자`,
                },
              ]
            : []),
          { label: '내 계정', value: <AccountValue /> },
        ]}
      />
      {inviteToken && (
        <div className="flex flex-col items-center gap-1.5">
          <Button
            variant="secondary"
            size="lg"
            className="w-full"
            isLoading={remindInvite.isPending}
            disabled={isRemindLocked}
            onClick={handleRemind}
          >
            승인 요청 다시 보내기
          </Button>
          {isRemindLocked && (
            <p className="text-xs leading-normal text-fg-sub">
              {getRemindWaitHint(nextAvailableAt - now)}
            </p>
          )}
        </div>
      )}
    </AuthCard>
  );
};

export default InvitePendingPage;
