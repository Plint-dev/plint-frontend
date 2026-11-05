import type {
  ApplicantStage,
  FormRequirement,
  ProjectPhase,
  WorkType,
} from '@/mocks/recruit';

export const PHASE_LABEL: Record<ProjectPhase, string> = {
  PLANNING: '기획 중',
  DEVELOPING: '개발 중',
  LAUNCHING: '출시 직전',
};

export const WORK_TYPE_LABEL: Record<WorkType, string> = {
  ONLINE: '온라인',
  OFFLINE: '오프라인',
  HYBRID: '온라인 + 오프라인',
};

export const REQUIREMENT_LABEL: Record<FormRequirement, string> = {
  REQUIRED: '필수',
  OPTIONAL: '선택',
  NONE: '없음',
};

export const STAGE_LABEL: Record<ApplicantStage, string> = {
  APPLIED: '지원',
  SCREENED: '서류 통과',
  INTERVIEW: '면접',
  ACCEPTED: '합격',
  REJECTED: '불합격',
};

export const STAGES = Object.keys(STAGE_LABEL) as ApplicantStage[];

// 다음 단계 (한 번에 한 단계씩만)
export const NEXT_STAGE: Partial<Record<ApplicantStage, ApplicantStage>> = {
  APPLIED: 'SCREENED',
  SCREENED: 'INTERVIEW',
  INTERVIEW: 'ACCEPTED',
};

export const STAGE_DOT: Record<ApplicantStage, string> = {
  APPLIED: 'bg-dot-gray',
  SCREENED: 'bg-primary',
  INTERVIEW: 'bg-conflict',
  ACCEPTED: 'bg-success',
  REJECTED: 'bg-danger',
};

export const MAX_QUESTIONS = 3;
