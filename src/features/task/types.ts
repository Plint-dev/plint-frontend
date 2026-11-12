import type { Job } from '@/types/code';

// 백엔드 task DTO와 같은 필드 이름. 날짜는 'YYYY-MM-DD'
// 태스크는 개발 직무 전용: 담당 직무는 프론트엔드 · 백엔드

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELED';

// 가장 최근에 적용한 갱신안으로 새로 생기거나 바뀐 태스크
export type TaskMark = 'NEW' | 'CHANGED';

export interface TaskPerson {
  userId: number;
  name: string;
}

// TSK-02 목록 조건. 비우면 전체, statuses에 BLOCKED를 넣으면 막힌 태스크
export interface TaskListParams {
  mine: boolean;
  roles?: Job[];
  statuses?: (TaskStatus | 'BLOCKED')[];
}

export interface TaskListChild {
  taskId: number;
  label: string;
  title: string;
  status: TaskStatus;
  assignee: TaskPerson | null;
}

export interface TaskListItem extends TaskListChild {
  // 연결 요구사항에 결정 대기 이슈가 있음 (할 일 · 진행 중일 때만)
  blocked: boolean;
  role: Job | null;
  startDate: string | null;
  endDate: string | null;
  // AI가 예상 일수로 정한 기간이면 false (고치거나 확인하면 true)
  periodConfirmed: boolean;
  mark: TaskMark | null;
  children: TaskListChild[];
}

export interface TaskRequirement {
  requirementId: number;
  label: string;
  text: string;
}

export interface TaskGroup {
  // 요구사항에 연결 안 된 태스크 묶음이면 null (맨 뒤)
  requirement: TaskRequirement | null;
  // 상위 태스크 기준. total은 취소를 뺀 수
  done: number;
  total: number;
  tasks: TaskListItem[];
}

// TSK-02 태스크 목록
export interface TaskListResponse {
  // AI 첫 태스크를 만들었는지
  generated: boolean;
  groups: TaskGroup[];
  // 어느 태스크에도 연결 안 된 열린 PR 수
  unlinkedPrCount: number;
}

// TSK-03 태스크 추가. parentId를 보내면 세부 태스크 (요구사항은 상위 태스크를 따름)
export interface TaskCreateRequest {
  title: string;
  requirementId?: number;
  parentId?: number;
  assigneeId?: number;
  // 담당자 직무가 여러 개면 필수
  role?: Job;
  startDate?: string;
  endDate?: string;
  description?: string;
}

export interface TaskCreateResponse {
  taskId: number;
  label: string;
  blocked: boolean;
}

export type TaskUpdateTrigger = 'DECISION' | 'NEW_VERSION' | 'REQ_ADDED';

export interface TaskUpdateCounts {
  add: number;
  modify: number;
  delete: number;
}

// TSK-06 대기 중 갱신안
export interface TaskUpdatePendingResponse {
  // 적용 전 갱신안 중 가장 먼저 생긴 것 (없으면 null)
  pending: {
    batchId: number;
    trigger: TaskUpdateTrigger;
    // 갱신안을 만든 버전 (예: v2.1)
    version: string;
    counts: TaskUpdateCounts;
  } | null;
  // AI가 아직 항목을 만들고 있는 갱신안이 있음
  generating: boolean;
  // 지난번 적용 때 빼 둔 항목 (없으면 count 0, batchId null)
  skipped: { count: number; batchId: number | null };
}
