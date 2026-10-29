// TODO: 홈 API 연결 후 조회 값으로 교체
// 관리자 홈 단계: document가 null이면 02a, 시작하기가 남아 있으면 02b, 다 끝나면 02c

export interface HomeDocument {
  name: string;
  version: number;
  uploadedAt: string;
}

export interface HomeDecision {
  id: number;
  title: string;
  // 02b에 표시: 유형 · 심각도 · 기획서 위치
  type: string;
  severity: string;
  section: string;
  // 02c에 표시: 선택지 · 의견 · 막힌 태스크
  choiceCount: number;
  arrivedOpinionCount: number;
  // 의견을 기다리는 사람이 있으면 도착 개수 대신 표시
  waitingFor?: string;
  blockedTaskCount: number;
  // 마감까지 남은 날. 0이면 오늘 마감, 음수면 기한 초과
  dueInDays: number;
}

export type HomeTaskStatus = 'TODO' | 'IN_PROGRESS';

export interface HomeTask {
  id: number;
  code: string;
  title: string;
  status: HomeTaskStatus;
  // 기획 변경으로 내용이 바뀐 태스크
  isChanged: boolean;
  isBlocked: boolean;
  // 막힌 원인 결정 (예: I-05)
  decisionCode?: string;
  period: string;
}

export interface HomeOpinionRequest {
  id: number;
  issueId: number;
  question: string;
  requester: string;
  dueDate: string;
  isAnswered: boolean;
}

export const MOCK_HOME_SETUP = {
  document: {
    name: '쇼핑몰 리뉴얼 기획서',
    version: 1,
    uploadedAt: '10/14',
  } as HomeDocument | null,
  // 0이면 팀원 초대하기가 안 끝난 상태
  invitedCount: 0,
  teamName: '한서윤의 팀',
  isTeamNamed: false,
  inviteLink: 'https://plint.app/invite/abc123',
};

export const MOCK_HOME_ADMIN = {
  decisions: [
    {
      id: 5,
      title: '가입 30초 이내 ↔ 2단계 인증 필수',
      type: '상호 모순',
      severity: '심각도 높음',
      section: '2. 회원',
      choiceCount: 3,
      arrivedOpinionCount: 2,
      blockedTaskCount: 3,
      dueInDays: 0,
    },
    {
      id: 6,
      title: '결제 실패 처리가 빠졌어요',
      type: '누락',
      severity: '심각도 높음',
      section: '4. 결제',
      choiceCount: 2,
      arrivedOpinionCount: 0,
      waitingFor: '정민호',
      blockedTaskCount: 2,
      dueInDays: 2,
    },
    {
      id: 7,
      title: '"적절한 시점"이 언제인지 정해지지 않았어요',
      type: '모호함',
      severity: '심각도 보통',
      section: '3. 알림',
      choiceCount: 2,
      arrivedOpinionCount: 0,
      waitingFor: '박도현',
      blockedTaskCount: 0,
      dueInDays: 5,
    },
    {
      id: 8,
      title: '마케팅 동의를 필수 약관과 함께 받아요',
      type: '법·규제 리스크',
      severity: '심각도 높음',
      section: '4. 결제',
      choiceCount: 2,
      arrivedOpinionCount: 0,
      blockedTaskCount: 0,
      dueInDays: 7,
    },
    {
      id: 10,
      title: '비밀번호 재설정 메일 유효 시간이 없어요',
      type: '누락',
      severity: '심각도 보통',
      section: '2. 회원',
      choiceCount: 2,
      arrivedOpinionCount: 0,
      blockedTaskCount: 0,
      dueInDays: 9,
    },
  ] as HomeDecision[],
  blockedTaskCount: 5,
  newOpinionCount: 2,
  // 확인이 남은 새 버전. 없으면 null
  newVersion: { version: 3, remainingCount: 3 } as {
    version: number;
    remainingCount: number;
  } | null,
  progress: {
    resolvedIssueCount: 5,
    totalIssueCount: 12,
    doneTaskCount: 9,
    totalTaskCount: 24,
  },
  recruit: {
    openPostingCount: 2,
    newApplicantCount: 1,
    todayInterviewCount: 1,
    nextInterview: {
      time: '16:00',
      applicant: '강예린',
      job: 'QA',
      method: '화상',
      attendees: ['한서윤', '정민호'],
    },
  },
};

export const MOCK_HOME_MEMBER = {
  // 내 태스크와 연결된 기획 문장이 바뀌었으면 배너 표시
  hasPlanChange: true,
  tasks: [
    {
      id: 8,
      code: 'T-08',
      title: '가입 폼 UI',
      status: 'IN_PROGRESS',
      isChanged: true,
      isBlocked: false,
      period: '10/20 ~ 10/24',
    },
    {
      id: 12,
      code: 'T-12',
      title: '2단계 인증 화면',
      status: 'TODO',
      isChanged: true,
      isBlocked: true,
      decisionCode: 'I-05',
      period: '10/27 ~ 10/31',
    },
    {
      id: 15,
      code: 'T-15',
      title: '결제 화면',
      status: 'TODO',
      isChanged: false,
      isBlocked: false,
      period: '11/3 ~ 11/7',
    },
  ] as HomeTask[],
  opinionRequests: [
    {
      id: 1,
      issueId: 7,
      question: '"적절한 시점"에 이메일 알림도 꼭 보내야 할까요?',
      requester: '한서윤',
      dueDate: '10/21',
      isAnswered: false,
    },
    {
      id: 2,
      issueId: 5,
      question: '가입 때 SMS 인증 화면이 몇 초 걸려요?',
      requester: '한서윤',
      dueDate: '10/14',
      isAnswered: true,
    },
  ] as HomeOpinionRequest[],
};
