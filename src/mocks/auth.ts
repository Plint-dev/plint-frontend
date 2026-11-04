import { JOB, NEXT_STEP } from '@/types/code';

import type { Job, NextStep } from '@/types/code';

// TODO: 로그인 · 초대 API 연결 후 authStore · 초대 조회 값으로 교체
export const MOCK_AUTH = {
  isLoggedIn: true,
  email: 'dohyun@grocerylab.kr',
};

// 초대 링크로 조회한 초대 정보
export const MOCK_INVITE = {
  teamName: '그로서리랩',
  projectName: '쇼핑몰 리뉴얼',
  inviterName: '최준혁',
  jobs: [JOB.FRONTEND] as Job[],
  // 관리자 승인이 필요한 초대면 수락 후 승인 대기 화면으로
  needsApproval: true,
};

// TODO: #34 메일 인증 API 연결 (AUTH-01 코드 보내기 · AUTH-02 코드 확인)
// 맞는 코드는 validCode, 그 밖의 값은 코드 틀림. mailSendFails를 true로 바꾸면 발송 실패 상태
export const MOCK_EMAIL_VERIFY = {
  expiresInSec: 600,
  resendCooldownSec: 60,
  maxAttempts: 5,
  validCode: '123456',
  mailSendFails: false,
  next: NEXT_STEP.ONBOARDING as NextStep,
};

// 인증 코드를 보낸 결과 (AUTH-01 응답 expiresInSec 기준). 발송 실패면 expiresAt은 null
export const mockSendEmailCode = () => {
  const sentAt = Date.now();
  return {
    expiresAt: MOCK_EMAIL_VERIFY.mailSendFails
      ? null
      : sentAt + MOCK_EMAIL_VERIFY.expiresInSec * 1000,
    resendAt: MOCK_EMAIL_VERIFY.mailSendFails
      ? 0
      : sentAt + MOCK_EMAIL_VERIFY.resendCooldownSec * 1000,
  };
};
