import type { NoticeKind } from '@/features/home/types';

// 백엔드 notice DTO와 같은 필드 이름. 시각은 오프셋 포함

// NOTICE-07 운영자 공지 목록 (최신순, 숨긴 공지 포함)
export interface AdminNoticeItem {
  noticeId: number;
  kind: NoticeKind;
  title: string;
  hidden: boolean;
  createdAt: string;
  // 고친 적 없으면 null
  updatedAt: string | null;
}

export interface AdminNoticeListResponse {
  items: AdminNoticeItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

// NOTICE-08 운영자 공지 상세 · NOTICE-04 수정 결과
export interface AdminNoticeDetail extends AdminNoticeItem {
  content: string;
}

// NOTICE-01 올리기 · NOTICE-04 수정 본문
export interface AdminNoticeForm {
  kind: NoticeKind;
  title: string;
  content: string;
}

// NOTICE-01
export interface AdminNoticeCreateResponse {
  noticeId: number;
}

// NOTICE-06
export interface AdminNoticeHiddenResponse {
  noticeId: number;
  hidden: boolean;
}

// 운영 콘솔 목록 검색 (검색어 일부 · 서울 날짜 기간, 둘 다 포함). 빈 값이면 조건 없음
export interface AdminListSearch {
  keyword: string;
  from: string;
  to: string;
}

// 운영 콘솔 공지 검색 (종류 · 숨김은 null이면 전체)
export interface AdminNoticeFilter extends AdminListSearch {
  kind: NoticeKind | null;
  hidden: boolean | null;
}

// 조건 없는 공지 목록 (미리 보기의 최근 공지)
export const NO_NOTICE_FILTER: AdminNoticeFilter = {
  keyword: '',
  from: '',
  to: '',
  kind: null,
  hidden: null,
};
