// TODO: 피드백 API 연결 후 조회 값으로 교체

export type FeedbackCategory = 'BUG' | 'COMPLAINT' | 'SUGGESTION' | 'PRAISE';

export type FeedbackSource = 'FORM' | 'APP_STORE' | 'PLAY_STORE' | 'CSV';

export interface FeedbackTopic {
  id: number;
  name: string;
  count: number;
  // 최근 24시간이 지난 7일 하루 평균의 2배 이상 + 10건 이상
  isSurging: boolean;
}

export interface FeedbackItem {
  id: number;
  topicId: number;
  content: string;
  category: FeedbackCategory;
  source: FeedbackSource;
  // 'YYYY-MM-DD'
  receivedAt: string;
}

export const MOCK_FEEDBACK_SETTINGS = {
  formUrl: 'https://app.example.com/f/shop-renewal-8k2x',
  isFormOpen: true,
  isAutoCollect: true,
};

// AI가 스팸으로 걸러 목록에서 뺀 건수
export const MOCK_FEEDBACK_SPAM_COUNT = 12;

// AI가 주제로 나누는 중이면 true (목록 위에 안내)
export const MOCK_FEEDBACK_CLASSIFYING = false;

export const MOCK_FEEDBACK_TOPICS: FeedbackTopic[] = [
  { id: 1, name: '결제 오류', count: 34, isSurging: true },
  { id: 2, name: '가입이 번거로움', count: 21, isSurging: false },
  { id: 3, name: '상품 이미지가 느림', count: 15, isSurging: false },
  { id: 4, name: '알림이 너무 많음', count: 9, isSurging: false },
];

const BASE: Omit<FeedbackItem, 'id'>[] = [
  {
    topicId: 1,
    content: '간편결제하다가 오류가 났는데 왜 실패했는지 안 알려줘요',
    category: 'BUG',
    source: 'FORM',
    receivedAt: '2026-10-13',
  },
  {
    topicId: 1,
    content: '결제 실패하면 처음부터 다시 해야 해서 불편해요',
    category: 'COMPLAINT',
    source: 'APP_STORE',
    receivedAt: '2026-10-13',
  },
  {
    topicId: 1,
    content: '간편결제 다시 시도 버튼이 있으면 좋겠어요',
    category: 'SUGGESTION',
    source: 'CSV',
    receivedAt: '2026-10-12',
  },
  {
    topicId: 1,
    content: '결제 버튼을 눌러도 반응이 없어요',
    category: 'BUG',
    source: 'FORM',
    receivedAt: '2026-10-12',
  },
  {
    topicId: 1,
    content: '카드 결제는 빨라져서 좋아요',
    category: 'PRAISE',
    source: 'PLAY_STORE',
    receivedAt: '2026-10-11',
  },
  {
    topicId: 2,
    content: '가입할 때 인증이 너무 많아요',
    category: 'COMPLAINT',
    source: 'CSV',
    receivedAt: '2026-10-11',
  },
  {
    topicId: 2,
    content: '소셜 로그인으로 바로 가입하고 싶어요',
    category: 'SUGGESTION',
    source: 'FORM',
    receivedAt: '2026-10-10',
  },
  {
    topicId: 2,
    content: '인증 메일이 안 와서 가입을 못 했어요',
    category: 'BUG',
    source: 'APP_STORE',
    receivedAt: '2026-10-09',
  },
  {
    topicId: 3,
    content: '상품 상세에서 사진이 늦게 떠요',
    category: 'COMPLAINT',
    source: 'PLAY_STORE',
    receivedAt: '2026-10-12',
  },
  {
    topicId: 3,
    content: '목록 이미지가 깨져서 보여요',
    category: 'BUG',
    source: 'FORM',
    receivedAt: '2026-10-08',
  },
  {
    topicId: 4,
    content: '할인 알림이 하루에 다섯 번씩 와요',
    category: 'COMPLAINT',
    source: 'APP_STORE',
    receivedAt: '2026-10-10',
  },
  {
    topicId: 4,
    content: '알림 종류별로 끌 수 있으면 좋겠어요',
    category: 'SUGGESTION',
    source: 'CSV',
    receivedAt: '2026-10-07',
  },
];

export const MOCK_FEEDBACKS: FeedbackItem[] = BASE.map((item, index) => ({
  ...item,
  id: index + 1,
}));
