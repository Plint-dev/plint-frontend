import type { NoticeKind } from '@/features/home/types';

// 백엔드 admin notice DTO와 같은 필드 이름 (PR #161). 시각은 오프셋 포함

// 운영자 공지 목록 GET /admin/notices (최신순, 숨긴 공지 포함)
export interface AdminNoticeItem {
  noticeId: number;
  kind: NoticeKind;
  title: string;
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNoticeListResponse {
  items: AdminNoticeItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

// 운영자 공지 상세 GET /admin/notices/{id}
export interface AdminNoticeDetail extends AdminNoticeItem {
  content: string;
}

// 공지 올리기 · 수정 입력
export interface AdminNoticeForm {
  kind: NoticeKind;
  title: string;
  content: string;
}
