// 백엔드 feedback DTO와 같은 필드 이름

// AI 분류 (분류 전이면 null)
export type FeedbackCategory =
  'BUG' | 'INCONVENIENCE' | 'SUGGESTION' | 'POSITIVE';

export type FeedbackSource = 'FORM' | 'APP_STORE' | 'PLAY_STORE';

// FDB-01 피드백 (스팸 제외, 최근 순)
export interface FeedbackItem {
  feedbackId: number;
  content: string;
  category: FeedbackCategory | null;
  source: FeedbackSource;
  // AI가 묶은 주제 이름 (분류 전이면 null)
  topic: string | null;
  // 오프셋 포함 시각
  writtenAt: string;
  // 이 피드백으로 올린 이슈 (없으면 null)
  issueLabel: string | null;
}

export interface FeedbackListParams {
  topicId?: number;
  categories?: FeedbackCategory[];
  sources?: FeedbackSource[];
  // 1부터
  page: number;
  size: number;
}

export interface FeedbackListResponse {
  items: FeedbackItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// FDB-02 주제 (건수 많은 순)
export interface FeedbackTopic {
  topicId: number;
  name: string;
  // 스팸을 뺀 건수
  count: number;
  // 최근 24시간이 지난 7일 하루 평균의 2배 이상 + 10건 이상
  surge: boolean;
}

export interface FeedbackTopicsResponse {
  topics: FeedbackTopic[];
  // 빠진 스팸 수
  spamExcluded: number;
  // AI 분류가 진행 중인지
  classifying: boolean;
}

// FDB-03 수집 설정 (대표 관리자만)
export interface FeedbackSettings {
  formUrl: string;
  formReceiving: boolean;
  // 스토어 리뷰 자동 수집 (매일 03:00, 지금은 앱스토어만)
  autoCollect: boolean;
  appStoreId: string | null;
  playStoreId: string | null;
  lastCollectedAt: string | null;
}

// FDB-04 보낸 칸만 바뀜 (스토어 ID를 지우려면 빈 문자열)
export interface FeedbackSettingsRequest {
  formReceiving?: boolean;
  autoCollect?: boolean;
  appStoreId?: string;
  playStoreId?: string;
}

export interface FeedbackSettingsUpdateResponse {
  formReceiving: boolean;
  autoCollect: boolean;
}

// FDB-05 공개 폼 (5 ~ 2000자)
export const FEEDBACK_CONTENT_MIN = 5;
export const FEEDBACK_CONTENT_MAX = 2000;
