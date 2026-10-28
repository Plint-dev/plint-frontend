import { useState } from 'react';
import { Navigate, useParams } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import { AccountValue, AuthInfoList } from '@/components/auth/AuthInfoList';
import Button from '@/components/ui/Button';
import { MOCK_AUTH, MOCK_INVITE } from '@/mocks/auth';
import { JOB_LABEL } from '@/types/code';

// 01d 초대 수락 · 기존 계정 → 01e 관리자 승인 대기
// 로그인 전이면 01c 초대 링크 가입으로 보냄
const InviteAcceptPage = () => {
  const { inviteCode = '' } = useParams();
  // TODO: 초대 코드로 초대 정보 조회
  const invite = MOCK_INVITE;
  const [isPending, setIsPending] = useState(false);

  if (!MOCK_AUTH.isLoggedIn) {
    return (
      <Navigate
        to={`/signup?invite=${encodeURIComponent(inviteCode)}`}
        replace
      />
    );
  }

  const inviter = `${invite.inviterName} · 관리자`;

  // TODO: 초대 수락 API 연결. 승인이 필요 없으면 합류 첫 화면(19)으로
  const handleAccept = () => {
    if (invite.needsApproval) setIsPending(true);
  };

  // TODO: 승인 요청 다시 보내기 API 연결
  const handleResend = () => {};

  if (isPending) {
    return (
      <AuthCard title="관리자 승인을 기다리고 있어요">
        <AuthInfoList
          items={[
            {
              label: '팀',
              value: `${invite.teamName} · ${invite.projectName}`,
            },
            { label: '승인하는 사람', value: inviter },
            { label: '내 계정', value: <AccountValue /> },
          ]}
        />
        <Button
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={handleResend}
        >
          승인 요청 다시 보내기
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={`${invite.teamName} 팀 초대`}>
      <AuthInfoList
        items={[
          { label: '초대한 사람', value: inviter },
          { label: '프로젝트', value: invite.projectName },
          { label: '내 계정', value: <AccountValue /> },
          {
            label: '이 팀 직무',
            value: invite.jobs.map((job) => JOB_LABEL[job]).join(' · '),
          },
        ]}
      />
      <Button size="lg" className="w-full" onClick={handleAccept}>
        초대 수락하기
      </Button>
    </AuthCard>
  );
};

export default InviteAcceptPage;
