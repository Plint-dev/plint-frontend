import type { FigmaKind } from '@/types/code';

// FIG-01 링크 확인 (저장하지 않음, 링크 추가 창 자동 채움)
export interface FigmaPreviewResponse {
  kind: FigmaKind;
  fileName: string | null;
  thumbnailUrl: string | null;
  // false면 "링크가 있는 누구나 보기"로 공유하지 않은 파일
  previewable: boolean;
}

// FIG-02 목록 카드 · FIG-03 보기
export interface FigmaLink {
  figmaLinkId: number;
  name: string;
  url: string;
  // 보기 화면 iframe 주소 (embed.figma.com)
  embedUrl: string;
  kind: FigmaKind;
  fileName: string | null;
  thumbnailUrl: string | null;
  previewable: boolean;
  createdById: number;
  createdByName: string;
  createdAt: string;
  // 피그마 파일을 마지막으로 편집한 시각 (못 읽었으면 null)
  figmaEditedAt: string | null;
  // 이름 바꾸기 · 삭제 가능 (추가한 사람 또는 팀 관리자)
  editable: boolean;
}

export interface FigmaLinkListParams {
  kind?: FigmaKind;
  keyword?: string;
}

// counts는 검색어만 반영 (종류 필터는 반영 안 함)
export interface FigmaLinkListResponse {
  counts: { all: number; design: number; prototype: number; figjam: number };
  links: FigmaLink[];
}

// FIG-04 추가 · FIG-05 이름 바꾸기 (name만)
export interface FigmaLinkRequest {
  url?: string;
  name?: string;
}

export interface FigmaLinkIdResponse {
  figmaLinkId: number;
}
