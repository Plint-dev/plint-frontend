// Plint 서비스 피드백 (마이페이지에서 보냄). 팀이 만드는 앱의 사용자 피드백(features/feedback)과 다름
export type ServiceFeedbackKind = 'INCONVENIENT' | 'BUG' | 'SUGGESTION' | 'ETC';

export interface ServiceFeedbackForm {
  kind: ServiceFeedbackKind;
  content: string;
}

export interface MyServiceFeedback {
  serviceFeedbackId: number;
  kind: ServiceFeedbackKind;
  content: string;
  createdAt: string;
}

export interface AdminServiceFeedbackItem extends MyServiceFeedback {
  userEmail: string;
}

// 운영 콘솔 정렬 (기본 최신순)
export type ServiceFeedbackSort = 'LATEST' | 'OLDEST';

export interface AdminServiceFeedbackListResponse {
  items: AdminServiceFeedbackItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}
