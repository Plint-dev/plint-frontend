import { JOB } from '@/types/code';

import type { Job } from '@/types/code';

// TODO: 로그인 · 팀 API 연결 후 authStore 값으로 교체
// 직무별 메뉴는 jobs · isOwner, 홈(02c 관리자 · 02d 관리자 아닌 멤버)은 isAdmin을 바꿔서 확인
export const MOCK_LAYOUT = {
  userName: '한서윤',
  jobs: [JOB.PLANNER] as Job[],
  isOwner: true,
  isAdmin: true,
  notificationCount: 3,
  teams: [
    { id: 1, name: '그로서리랩' },
    { id: 2, name: '모먼트 스튜디오' },
    { id: 3, name: '오픈캠퍼스' },
  ],
  // 오픈캠퍼스는 프로젝트가 없는 팀
  projects: [
    { id: 11, teamId: 1, name: '쇼핑몰 리뉴얼' },
    { id: 12, teamId: 1, name: '멤버십 개편' },
    { id: 13, teamId: 1, name: '배송 추적 앱' },
    { id: 21, teamId: 2, name: '포트폴리오 사이트' },
    { id: 22, teamId: 2, name: '예약 관리 앱' },
  ],
};
