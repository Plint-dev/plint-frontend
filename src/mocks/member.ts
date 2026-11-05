import { FIELD, JOB } from '@/types/code';

import type { Field, Job } from '@/types/code';

// TODO: 멤버 · 초대 API 연결 후 조회 값으로 교체

// 화면에 보이는 권한은 대표 관리자 · 관리자만. 일반 멤버는 비워 둠
export type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface TeamMember {
  id: number;
  name: string;
  email: string;
  role: MemberRole;
  jobs: Job[];
  fields: Field[];
}

// SENT: 초대 보냄(3일 유효) · EXPIRED: 만료됨 · PENDING_APPROVAL: 링크로 들어와 승인 대기
export type InviteStatus = 'SENT' | 'EXPIRED' | 'PENDING_APPROVAL';

export interface TeamInvite {
  id: number;
  email: string;
  jobs: Job[];
  fields: Field[];
  status: InviteStatus;
  // 초대 보냄일 때 남은 날
  daysLeft?: number;
}

export const MOCK_MEMBER_ME_ID = 1;

export const MOCK_MEMBERS: TeamMember[] = [
  {
    id: 1,
    name: '한서윤',
    email: 'seoyun@groserylab.kr',
    role: 'OWNER',
    jobs: [JOB.PLANNER],
    fields: [FIELD.POLICY, FIELD.UX, FIELD.TECH],
  },
  {
    id: 2,
    name: '박도현',
    email: 'dohyun@groserylab.kr',
    role: 'MEMBER',
    jobs: [JOB.FRONTEND],
    fields: [FIELD.TECH],
  },
  {
    id: 3,
    name: '정민호',
    email: 'minho@groserylab.kr',
    role: 'ADMIN',
    jobs: [JOB.BACKEND],
    fields: [FIELD.TECH],
  },
  {
    id: 4,
    name: '오지수',
    email: 'jisu@groserylab.kr',
    role: 'MEMBER',
    jobs: [JOB.DESIGN],
    fields: [FIELD.UX],
  },
  {
    id: 5,
    name: '김태오',
    email: 'taeo@groserylab.kr',
    role: 'MEMBER',
    jobs: [JOB.FRONTEND, JOB.BACKEND],
    fields: [FIELD.TECH],
  },
];

export const MOCK_INVITES: TeamInvite[] = [
  {
    id: 1,
    email: 'jiwoo@groserylab.kr',
    jobs: [JOB.QA],
    fields: [FIELD.UX],
    status: 'SENT',
    daysLeft: 2,
  },
  {
    id: 2,
    email: 'minsu@groserylab.kr',
    jobs: [JOB.BACKEND],
    fields: [FIELD.TECH],
    status: 'PENDING_APPROVAL',
  },
];

export const INVITE_VALID_DAYS = 3;
