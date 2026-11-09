// PDF만, 50MB 이하 (서버 FILE_413_TOO_LARGE와 같은 기준)
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

// 백엔드 document DTO와 같은 필드 이름

export type DocumentVersionStatus =
  'EXTRACTED' | 'CHECKING' | 'ANALYZING' | 'MATCHING' | 'READY' | 'FAILED';

// 올린 뒤 갈 화면: 표 · 2단 추출 확인 또는 바로 AI 분석
export type ProjectCreateNext = 'EXTRACTION_CHECK' | 'ANALYZE';

// DOC-01 프로젝트 만들기 · 첫 기획서 올리기. file(PDF) 또는 text 중 하나
export interface ProjectCreateRequest {
  teamId: number;
  // 1~100자
  name: string;
  file?: File;
  text?: string;
}

export interface ProjectCreateResponse {
  projectId: number;
  versionId: number;
  version: string;
  status: DocumentVersionStatus;
  // 확인할 표 · 2단 위치 수
  extractionChecks: number;
  next: ProjectCreateNext;
}
