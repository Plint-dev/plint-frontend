import { JOB } from '@/types/code';

import type { Job } from '@/types/code';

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
