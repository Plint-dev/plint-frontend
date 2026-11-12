import { useEffect } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import { AccountValue, AuthInfoList } from '@/components/auth/AuthInfoList';
import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { useAcceptInvite, useInvite } from '@/features/auth/hooks';
import { inviteTokenStorage } from '@/features/auth/session';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { useAuthStore } from '@/store/authStore';
import { JOB_LABEL } from '@/types/code';

const INVITE_ERROR_MESSAGES = {
  INVITE_410_EXPIRED:
    '만료된 초대 링크예요. 팀 대표에게 다시 보내 달라고 해 주세요.',
  INVITE_404_NOT_FOUND: '잘못된 초대 링크예요. 받은 링크를 다시 확인해 주세요.',
};

// 01e 초대 수락 · 합류 불가: 팀 도메인이 있으면 내 메일 도메인, 없으면 초대 메일과 비교해서 서버가 막음
// 메일을 정한 초대는 도메인이 있어도 그 메일 계정만
const getJoinBlocked = (
  error: unknown,
  invitedEmail: string | null,
  teamDomain: string | null,
) => {
  if (isApiError(error, 'INVITE_403_DOMAIN_MISMATCH')) {
    return {
      title: '이 메일로는 팀에 들어갈 수 없어요',
      description: teamDomain
        ? `이 팀은 @${teamDomain} 메일을 쓰는 사람만 들어올 수 있어요. 회사 메일 계정으로 로그인해 주세요.`
        : '내 메일 도메인이 이 팀의 회사 메일 도메인과 달라요. 회사 메일 계정으로 로그인해 주세요.',
    };
  }
  if (isApiError(error, 'INVITE_403_EMAIL_MISMATCH')) {
    return {
      title: '초대받은 메일과 계정이 달라요',
      description: invitedEmail
        ? `이 초대는 ${invitedEmail}로 보낸 초대예요. 이 메일 계정으로 로그인해 주세요.`
        : '초대받은 메일 계정으로 로그인해 주세요.',
    };
  }
  return null;
};

// 01d 초대 수락 · 기존 계정 → 수락하면 바로 합류해서 19a 합류 첫 화면(/welcome)
// 로그인 전이면 계정이 있으면 로그인, 없으면 01c 초대 링크 가입으로 (토큰은 sessionStorage에 두고 돌아와서 수락)
const InviteAcceptPage = () => {
  const { inviteCode = '' } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isLoggedIn = useAuthStore((state) => Boolean(state.accessToken));
  const { data: invite, error, isPending } = useInvite(inviteCode);
  const acceptInvite = useAcceptInvite();

  // 초대 토큰을 먼저 남겨 두고(로그인 · 가입 뒤 돌아와 수락), 잘못된 · 만료된 초대일 때만 지움
  // 네트워크 · 서버 오류는 링크 문제가 아니라서 토큰을 남김
  useEffect(() => {
    if (inviteCode) inviteTokenStorage.set(inviteCode);
  }, [inviteCode]);
  useEffect(() => {
    if (
      isApiError(error, 'INVITE_404_NOT_FOUND') ||
      isApiError(error, 'INVITE_410_EXPIRED')
    ) {
      inviteTokenStorage.clear();
    }
  }, [error]);

  if (isPending) return null;

  if (error || !invite) {
    return (
      <AuthCard title="초대 링크를 열 수 없어요">
        <p className="text-sm leading-normal text-fg-sub">
          {getErrorMessage(error, INVITE_ERROR_MESSAGES)}
        </p>
        <Button
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={() => navigate('/login')}
        >
          로그인으로
        </Button>
      </AuthCard>
    );
  }

  if (!isLoggedIn) {
    return invite.accountExists ? (
      <Navigate to="/login" replace />
    ) : (
      <Navigate
        to={`/signup?invite=${encodeURIComponent(inviteCode)}`}
        replace
      />
    );
  }

  const leaveInvite = (path: string) => {
    inviteTokenStorage.clear();
    navigate(path, { replace: true });
  };

  const handleAccept = () => {
    acceptInvite.mutate(inviteCode, {
      onSuccess: () => leaveInvite('/welcome'),
      onError: (acceptError) => {
        // 이미 멤버면 초대는 끝난 것 → 홈으로
        if (isApiError(acceptError, 'TEAM_409_ALREADY_MEMBER')) {
          showToast({ message: getErrorMessage(acceptError) });
          leaveInvite('/');
          return;
        }
        // 합류할 수 없는 계정은 화면으로 알림 (계정을 바꿔서 다시 들어옴)
        if (getJoinBlocked(acceptError, null, null)) return;
        showToast({
          type: 'error',
          message: getErrorMessage(acceptError, INVITE_ERROR_MESSAGES),
        });
      },
    });
  };

  const teamDomain = invite.teamEmailDomain;
  const blocked = getJoinBlocked(acceptInvite.error, invite.email, teamDomain);
  if (blocked) {
    return (
      <AuthCard title={blocked.title}>
        <p className="text-sm leading-normal text-fg-sub">
          {blocked.description}
        </p>
        <AuthInfoList
          items={[
            { label: '팀', value: invite.teamName },
            { label: '내 계정', value: <AccountValue /> },
          ]}
        />
      </AuthCard>
    );
  }

  return (
    <AuthCard title={`${invite.teamName} 팀 초대`}>
      <AuthInfoList
        items={[
          { label: '초대한 사람', value: `${invite.invitedBy} · 대표 관리자` },
          { label: '내 계정', value: <AccountValue /> },
          {
            label: '이 팀 직무',
            value: invite.jobs.map((job) => JOB_LABEL[job]).join(' · '),
          },
          ...(invite.email || teamDomain
            ? [
                {
                  label: '합류 조건',
                  value: invite.email ?? `@${teamDomain} 메일`,
                },
              ]
            : []),
        ]}
      />
      <Button
        size="lg"
        className="w-full"
        isLoading={acceptInvite.isPending}
        onClick={handleAccept}
      >
        초대 수락하기
      </Button>
    </AuthCard>
  );
};

export default InviteAcceptPage;
