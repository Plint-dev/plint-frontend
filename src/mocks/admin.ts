import type {
  AdminNoticeDetail,
  AdminNoticeListResponse,
} from '@/features/admin/types';

// TODO: 운영자 공지 API(GET /admin/notices) 연결 후 조회 값으로 교체

// 내 정보(/me)에 operator가 아직 없으면 이 값으로 (목 단계라 운영자로 봄)
export const MOCK_IS_OPERATOR = true;

export const ADMIN_NOTICE_PAGE_SIZE = 10;

const at = (date: string, time = '10:00') => `${date}T${time}:00+09:00`;

export const MOCK_ADMIN_NOTICES: AdminNoticeDetail[] = [
  {
    noticeId: 12,
    kind: 'MAINTENANCE',
    title: '11/20(목) 02:00 ~ 04:00 서버 점검',
    content:
      '더 안정적인 서비스를 위해 서버 점검을 진행해요. 점검 시간에는 Plint에 접속할 수 없고, 진행 중이던 AI 분석은 점검이 끝난 뒤 이어서 진행돼요.\n\n· 점검 시간: 11/20(목) 02:00 ~ 04:00 (2시간)\n· 문의: plint.team@gmail.com',
    hidden: false,
    createdAt: at('2026-11-16'),
    updatedAt: at('2026-11-16'),
  },
  {
    noticeId: 11,
    kind: 'UPDATE',
    title: '새 버전 확인에 "AI 추천 한 번에 적용"이 생겼어요',
    content:
      '새 버전을 올리면 AI가 추천한 연결을 한 번에 적용할 수 있어요.\n\n· 추천이 틀렸다면 하나씩 바꿀 수도 있어요.',
    hidden: false,
    createdAt: at('2026-11-14'),
    updatedAt: at('2026-11-15', '14:30'),
  },
  {
    noticeId: 10,
    kind: 'NOTICE',
    title: 'GitHub 저장소 연결이 태스크 상세로 옮겨졌어요',
    content:
      '이제 태스크 상세 화면에서 GitHub 저장소를 연결할 수 있어요.\n\n· 이미 연결한 저장소는 그대로 유지돼요.',
    hidden: false,
    createdAt: at('2026-11-12'),
    updatedAt: at('2026-11-12'),
  },
  {
    noticeId: 9,
    kind: 'NOTICE',
    title: '개인정보 처리방침이 바뀌어요 (11/30 시행)',
    content:
      '11/30부터 바뀐 개인정보 처리방침이 적용돼요.\n\n· 바뀐 내용은 설정 > 약관에서 볼 수 있어요.',
    hidden: true,
    createdAt: at('2026-11-08'),
    updatedAt: at('2026-11-09'),
  },
  {
    noticeId: 8,
    kind: 'UPDATE',
    title: '팀 합류가 이메일 도메인 확인으로 바뀌었어요',
    content:
      '팀 도메인 메일 계정이면 승인을 기다리지 않고 바로 합류할 수 있어요.',
    hidden: false,
    createdAt: at('2026-11-03'),
    updatedAt: at('2026-11-03'),
  },
  {
    noticeId: 7,
    kind: 'MAINTENANCE',
    title: '10/30(목) 01:00 ~ 02:00 DB 점검',
    content: 'DB 점검으로 01:00 ~ 02:00 동안 Plint에 접속할 수 없어요.',
    hidden: false,
    createdAt: at('2026-10-27'),
    updatedAt: at('2026-10-27'),
  },
  {
    noticeId: 6,
    kind: 'UPDATE',
    title: '태스크 갱신안을 5초 안에 되돌릴 수 있어요',
    content: '갱신안을 적용한 뒤 5초 안에 되돌리기를 누르면 이전으로 돌아가요.',
    hidden: false,
    createdAt: at('2026-10-22'),
    updatedAt: at('2026-10-22'),
  },
  {
    noticeId: 5,
    kind: 'NOTICE',
    title: '팀 매칭 베타를 시작해요',
    content: '팀 찾기에서 모집 중인 팀을 보고 바로 지원할 수 있어요.',
    hidden: false,
    createdAt: at('2026-10-18'),
    updatedAt: at('2026-10-18'),
  },
  {
    noticeId: 4,
    kind: 'UPDATE',
    title: '요구사항 목록에 필터가 생겼어요',
    content: '상태 · 우선순위로 요구사항을 걸러 볼 수 있어요.',
    hidden: false,
    createdAt: at('2026-10-14'),
    updatedAt: at('2026-10-14'),
  },
  {
    noticeId: 3,
    kind: 'NOTICE',
    title: 'Plint 서비스를 시작해요',
    content:
      '기획서 한 장으로 팀의 결정과 태스크를 이어 주는 Plint를 시작해요.',
    hidden: false,
    createdAt: at('2026-10-10'),
    updatedAt: at('2026-10-10'),
  },
  {
    noticeId: 2,
    kind: 'MAINTENANCE',
    title: '10/8(수) 03:00 ~ 03:30 베타 서버 점검',
    content: '베타 서버 점검으로 03:00 ~ 03:30 동안 접속할 수 없어요.',
    hidden: false,
    createdAt: at('2026-10-06'),
    updatedAt: at('2026-10-06'),
  },
  {
    noticeId: 1,
    kind: 'NOTICE',
    title: '베타 테스터를 모집해요',
    content: '베타 기간 동안 Plint를 먼저 써 보고 의견을 남겨 주세요.',
    hidden: true,
    createdAt: at('2026-10-01'),
    updatedAt: at('2026-10-01'),
  },
];

// GET /admin/notices?page=&size= 와 같은 모양 (page는 1부터)
export const getMockAdminNoticePage = (
  notices: AdminNoticeDetail[],
  page: number,
  size = ADMIN_NOTICE_PAGE_SIZE,
): AdminNoticeListResponse => {
  const totalElements = notices.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / size));
  const items = notices
    .slice((page - 1) * size, page * size)
    .map(({ noticeId, kind, title, hidden, createdAt, updatedAt }) => ({
      noticeId,
      kind,
      title,
      hidden,
      createdAt,
      updatedAt,
    }));
  return {
    items,
    page,
    size,
    totalElements,
    totalPages,
    hasNext: page < totalPages,
  };
};
