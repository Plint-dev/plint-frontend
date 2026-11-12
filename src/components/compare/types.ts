// 버전 비교(05) 화면에서 쓰는 모양. 서버 응답(DOC-14)은 페이지에서 이 모양으로 바꿈

export interface CompareVersion {
  id: string;
  label: string;
  date: string;
  // 새 버전 확인(06)을 마쳐야 고를 수 있는 버전
  isPendingCheck?: boolean;
}

export type ChangeKind = 'CHANGED' | 'ADDED' | 'DELETED';

export interface RequirementChange {
  id: string;
  kind: ChangeKind;
  label: string;
  section: string;
  before?: string;
  after?: string;
  // 결정으로 바뀐 경우 그 이슈
  issueLabel?: string;
}
