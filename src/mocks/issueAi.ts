// TODO: ISS-05 API 연결 후 조회 값으로 교체
// 관점별 입장 · 참고 선택지는 미리 만들지 않고, 이슈를 처음 열 때 만들기 시작함 (백엔드 #30)

export type AiJudgeStatus = 'GENERATING' | 'READY' | 'FAILED';

export type PerspectiveField = 'POLICY' | 'UX' | 'TECH';

export interface IssuePerspective {
  field: PerspectiveField;
  stance: string;
}

// 만드는 데 걸리는 시간 · 다시 조회하는 간격 (목업)
export const MOCK_AI_DELAY_MS = 4000;
export const AI_POLL_INTERVAL_MS = 2000;

// 처음 만들 때 실패하는 이슈 (실패 화면 확인용). 다시 시도하면 성공
export const MOCK_AI_FAIL_ONCE_IDS = new Set([7]);

// 만들다 실패한 이슈 (다시 시도하기 전까지는 다시 들어와도 FAILED)
export const mockAiFailed = new Set<number>();

// 이미 만들어 둔 이슈 (두 번째부터는 바로 READY)
export const mockAiGenerated = new Set([5]);

export const MOCK_PERSPECTIVES: Record<number, IssuePerspective[]> = {
  5: [
    {
      field: 'POLICY',
      stance:
        '가입 단계 2단계 인증은 법적 의무가 아니라서 결제 단계로 옮겨도 돼요',
    },
    {
      field: 'UX',
      stance: '가입 중 인증 단계가 늘면 30초 목표를 지키기 어려워요',
    },
    {
      field: 'TECH',
      stance: '결제 시점 인증은 기존 결제 모듈에 붙이면 돼서 공수가 작아요',
    },
  ],
};

// 상세 목업이 없는 이슈의 기본 입장
export const DEFAULT_PERSPECTIVES: IssuePerspective[] = [
  { field: 'POLICY', stance: '기획서의 다른 문장과 함께 기준을 정해야 해요' },
  {
    field: 'UX',
    stance: '사용자가 헷갈리지 않게 한 가지 방식으로 맞추는 게 좋아요',
  },
  { field: 'TECH', stance: '어느 쪽이든 구현 공수 차이는 크지 않아요' },
];
