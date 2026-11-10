// TODO: 원문 검토 API 연결 후 서버 값으로 교체 (번호는 서버 label 그대로)

export type ReviewField = 'POLICY' | 'UX' | 'TECH';

export const REVIEW_FIELD_LABEL: Record<ReviewField, string> = {
  POLICY: '정책',
  UX: '화면·UX',
  TECH: '기술',
};

// 충돌 유형 8가지
export type ConflictType =
  | 'CONTRADICTION'
  | 'NUMBER_MISMATCH'
  | 'PRIORITY_CONFLICT'
  | 'AMBIGUOUS'
  | 'MISSING'
  | 'INFEASIBLE'
  | 'TEAM_RULE'
  | 'LEGAL';

export interface ReviewVersion {
  id: string;
  label: string;
  isLatest: boolean;
}

// 원문 한 문장. 문제 번호 · R-번호 · 최근 변경 · 제안 표시를 문장 단위로 붙임
export interface ReviewSentence {
  id: string;
  text: string;
  requirementLabel?: string;
  issueNo?: number;
  isChanged?: boolean;
  proposalCount?: number;
  fields: ReviewField[];
  // 서버가 정한 흐림 (분야 필터). 없으면 fields로 판단
  isDimmed?: boolean;
  // 서버 원문 글자 위치 (문장을 골라 이슈로 올릴 때 인용 위치)
  start?: number;
}

export type ReviewBlock =
  | { type: 'title'; text: string }
  | { type: 'heading'; text: string }
  // isContinuous: 한 문단을 밑줄 조각으로 나눈 것이라 조각 사이를 띄우지 않음 (서버 원문)
  | { type: 'paragraph'; sentences: ReviewSentence[]; isContinuous?: boolean }
  // 빠진 내용: 원문에 없는 문장을 문제 번호와 함께 상자로 표시
  | {
      type: 'missing';
      issueNo: number;
      text: string;
      fields: ReviewField[];
      isDimmed?: boolean;
    };

export interface ReviewOpinion {
  name: string;
  job: string;
  date: string;
  text: string;
}

export interface ReviewIssue {
  no: number;
  issueId: number;
  type: ConflictType;
  title: string;
  summary: string;
  section: string;
  isSevere: boolean;
  isResolved: boolean;
  fields: ReviewField[];
  // 부딪히는 · 관련 요구사항 (상세의 인용 상자)
  requirements: { label: string; text: string; sentenceId?: string }[];
  // 관리자가 의견을 요청한 이슈만
  opinionRequest?: {
    requestedCount: number;
    opinions: ReviewOpinion[];
    isRequestedToMe: boolean;
  };
  deadline?: { isToday: boolean; text: string };
  blockedTaskCount: number;
  perspectives: { name: string; risk: string; text: string }[];
  options: { key: string; title: string; pros: string; cons: string }[];
}

export const MOCK_REVIEW_VERSIONS: ReviewVersion[] = [
  { id: 'v2.1', label: 'v2.1', isLatest: true },
  { id: 'v1.1', label: 'v1.1', isLatest: false },
];

// 기획서가 아직 없는 프로젝트면 false (04k)
export const MOCK_HAS_DOCUMENT = true;

export const MOCK_REVIEW_DOCUMENT: ReviewBlock[] = [
  { type: 'title', text: '쇼핑몰 리뉴얼 기획서' },
  { type: 'heading', text: '2. 회원' },
  {
    type: 'paragraph',
    sentences: [
      {
        id: 's1',
        text: '회원가입은 30초 이내에 완료할 수 있어야 한다.',
        requirementLabel: 'R-03',
        issueNo: 1,
        fields: ['POLICY', 'UX'],
      },
      {
        id: 's2',
        text: '소셜 로그인(카카오, 네이버)을 지원한다.',
        requirementLabel: 'R-04',
        isChanged: true,
        fields: ['TECH'],
      },
      {
        id: 's3',
        text: '가입 시 2단계 인증을 필수로 한다.',
        requirementLabel: 'R-07',
        issueNo: 1,
        fields: ['POLICY', 'TECH'],
      },
    ],
  },
  { type: 'heading', text: '3. 알림' },
  {
    type: 'paragraph',
    sentences: [
      {
        id: 's4',
        text: '적절한 시점에 주문 알림을 보낸다.',
        requirementLabel: 'R-09',
        issueNo: 2,
        fields: ['POLICY'],
      },
      {
        id: 's5',
        text: '알림은 앱 푸시와 이메일로 보낸다.',
        requirementLabel: 'R-10',
        proposalCount: 2,
        fields: ['TECH'],
      },
      {
        id: 's6',
        text: '주문이 완료되면 확인 메일을 반드시 보낸다.',
        requirementLabel: 'R-11',
        fields: ['POLICY'],
      },
    ],
  },
  { type: 'heading', text: '4. 결제' },
  {
    type: 'paragraph',
    sentences: [
      {
        id: 's7',
        text: '결제는 계좌이체와 간편결제를 지원한다.',
        requirementLabel: 'R-14',
        fields: ['TECH'],
      },
      {
        id: 's8',
        text: '결제 화면은 1.5초 안에 뜬다.',
        fields: ['UX'],
      },
      {
        id: 's9',
        text: '마케팅 수신 동의는 필수 약관과 함께 받는다.',
        requirementLabel: 'R-15',
        issueNo: 4,
        fields: ['POLICY'],
      },
    ],
  },
  {
    type: 'missing',
    issueNo: 5,
    text: '결제에 실패했을 때 어떻게 할지 적혀 있지 않아요',
    fields: ['POLICY', 'TECH'],
  },
  { type: 'heading', text: '5. 상품' },
  {
    type: 'paragraph',
    sentences: [
      {
        id: 's10',
        text: '상품 상세 화면은 1초 안에 떠야 한다.',
        requirementLabel: 'R-21',
        issueNo: 3,
        fields: ['UX', 'TECH'],
      },
      {
        id: 's11',
        text: '상품 상세에는 고해상도 이미지를 최대 20장 보여 준다.',
        requirementLabel: 'R-22',
        issueNo: 3,
        fields: ['UX'],
      },
      {
        id: 's12',
        text: '리뷰는 최신순으로 보여 준다.',
        fields: ['UX'],
      },
    ],
  },
];

const RESOLVED_ISSUE_TITLES = [
  '비밀번호 재설정 메일 유효 시간이 없어요',
  '장바구니 보관 기간이 두 곳에서 달라요',
  '쿠폰 중복 사용 여부가 정해지지 않았어요',
  '배송지 최대 개수가 적혀 있지 않아요',
  '탈퇴 후 재가입 제한이 팀 규칙과 달라요',
  '주문 취소 가능 시간이 애매해요',
  '리뷰 사진 개수 제한이 서로 달라요',
];

const RESOLVED_ISSUES: ReviewIssue[] = RESOLVED_ISSUE_TITLES.map(
  (title, index) => ({
    no: 6 + index,
    issueId: 20 + index,
    type: 'AMBIGUOUS',
    title,
    summary: '결정이 끝나 원문에 반영됐어요.',
    section: '6. 기타',
    isSevere: false,
    isResolved: true,
    fields: [index % 2 === 0 ? 'POLICY' : 'TECH'],
    requirements: [],
    blockedTaskCount: 0,
    perspectives: [],
    options: [],
  }),
);

export const MOCK_REVIEW_ISSUES: ReviewIssue[] = [
  {
    no: 1,
    issueId: 5,
    type: 'CONTRADICTION',
    title: '가입 30초 안에 끝내기 ↔ 가입 때 2단계 인증 필수',
    summary: '2단계 인증을 넣으면 가입을 30초 안에 끝내기 어려워요.',
    section: '2. 회원',
    isSevere: true,
    isResolved: false,
    fields: ['POLICY', 'UX', 'TECH'],
    requirements: [
      {
        label: 'R-03',
        text: '회원가입은 30초 이내에 완료할 수 있어야 한다.',
        sentenceId: 's1',
      },
      {
        label: 'R-07',
        text: '가입 시 2단계 인증을 필수로 한다.',
        sentenceId: 's3',
      },
    ],
    opinionRequest: {
      requestedCount: 2,
      isRequestedToMe: true,
      opinions: [
        {
          name: '오지수',
          job: '디자인',
          date: '10/13',
          text: 'SMS 입력 화면만으로 15초가 걸려요. 30초 안에 가입을 끝내기 어려워요.',
        },
        {
          name: '정민호',
          job: '백엔드',
          date: '10/13',
          text: 'SMS 업체 계약에 1주가 걸려요. 1차 오픈 일정이 빠듯해요.',
        },
      ],
    },
    deadline: { isToday: true, text: '결정 기한 오늘' },
    blockedTaskCount: 3,
    perspectives: [
      {
        name: '사용자 경험',
        risk: '가입 중 이탈',
        text: '인증 단계가 늘면 30초 안에 끝내기 어려워요.',
      },
      {
        name: '보안·법규',
        risk: '계정 도용',
        text: '결제 정보가 있는 계정은 추가 인증이 필요해요.',
      },
      {
        name: '개발',
        risk: '1차 오픈 일정 지연',
        text: 'SMS 인증은 외부 연동과 실패 처리가 필요해요.',
      },
    ],
    options: [
      {
        key: 'A',
        title: '가입 때 2단계 인증 유지, 30초 목표를 60초로',
        pros: '보안 수준 유지',
        cons: '가입 이탈이 늘 수 있어요',
      },
      {
        key: 'B',
        title: '2단계 인증은 결제할 때만',
        pros: '가입이 빨라져요',
        cons: '결제 흐름이 한 단계 늘어요',
      },
    ],
  },
  {
    no: 4,
    issueId: 8,
    type: 'LEGAL',
    title: '마케팅 동의를 필수 동의와 함께 받아요',
    summary: '마케팅 동의는 필수 동의와 따로 받아야 해요.',
    section: '4. 결제',
    isSevere: true,
    isResolved: false,
    fields: ['POLICY'],
    requirements: [
      {
        label: 'R-15',
        text: '마케팅 수신 동의는 필수 약관과 함께 받는다.',
        sentenceId: 's9',
      },
    ],
    deadline: { isToday: false, text: '결정 기한 10/24' },
    blockedTaskCount: 0,
    perspectives: [],
    options: [],
  },
  {
    no: 5,
    issueId: 6,
    type: 'MISSING',
    title: '결제 실패 처리가 빠졌어요',
    summary: '결제가 실패하면 무엇을 보여 줄지 정해야 해요.',
    section: '4. 결제',
    isSevere: true,
    isResolved: false,
    fields: ['POLICY', 'TECH'],
    requirements: [],
    deadline: { isToday: false, text: '결정 기한 10/23' },
    blockedTaskCount: 2,
    perspectives: [],
    options: [],
  },
  {
    no: 2,
    issueId: 7,
    type: 'AMBIGUOUS',
    title: '"적절한 시점"이 언제인지 정해지지 않았어요',
    summary:
      '언제 보낼지 정해져 있지 않아 만드는 사람마다 다르게 이해할 수 있어요.',
    section: '3. 알림',
    isSevere: false,
    isResolved: false,
    fields: ['POLICY'],
    requirements: [
      {
        label: 'R-09',
        text: '적절한 시점에 주문 알림을 보낸다.',
        sentenceId: 's4',
      },
    ],
    blockedTaskCount: 0,
    perspectives: [],
    options: [],
  },
  {
    no: 3,
    issueId: 9,
    type: 'NUMBER_MISMATCH',
    title: '상품 상세 1초 ↔ 고해상도 이미지 20장',
    summary: '고해상도 이미지 20장을 불러오면 1초 안에 화면이 뜨기 어려워요.',
    section: '5. 상품',
    isSevere: false,
    isResolved: false,
    fields: ['UX', 'TECH'],
    requirements: [
      {
        label: 'R-21',
        text: '상품 상세 화면은 1초 안에 떠야 한다.',
        sentenceId: 's10',
      },
      {
        label: 'R-22',
        text: '상품 상세에는 고해상도 이미지를 최대 20장 보여 준다.',
        sentenceId: 's11',
      },
    ],
    blockedTaskCount: 0,
    perspectives: [],
    options: [],
  },
  ...RESOLVED_ISSUES,
];

// 요구사항 사전 충돌 검사 결과. 원래 문장 id 기준으로, 바꿀 문장에 keyword가 들어가면 충돌
export const MOCK_PRECHECK_CONFLICTS: Record<
  string,
  {
    keyword: string;
    with: { label: string; text: string; sentenceId: string };
    reason: string;
  }
> = {
  s5: {
    keyword: '켠 경우',
    with: {
      label: 'R-11',
      text: '주문이 완료되면 확인 메일을 반드시 보낸다.',
      sentenceId: 's6',
    },
    reason:
      '제안대로 바꾸면 이메일을 켜지 않은 사람은 주문 완료 메일을 못 받아요.',
  },
};

// 새로 만드는 요구사항 · 이슈 번호
export const MOCK_NEXT_REQUIREMENT_LABEL = 'R-44';
export const MOCK_PRECHECK_DELAY_MS = 600;

// 06 새 버전 확인: 새로 올린 버전과 그 앞 버전
export const MOCK_NEW_VERSION = { fromLabel: 'v2.1', toLabel: 'v3' };

export type NewVersionMatch = 'SAME' | 'NEW';

// AI가 고친 문장인지 새로 생긴 문장인지 확실하지 않은 곳
export interface NewVersionCheck {
  sentenceId: string;
  label: string;
  section: string;
  before: string;
  after: string;
  recommended: NewVersionMatch;
  proposalCount: number;
  taskCount: number;
  // 새로 생긴 문장으로 고르면 붙는 번호
  newLabel: string;
}

export const MOCK_NEW_VERSION_CHECKS: NewVersionCheck[] = [
  {
    sentenceId: 's5',
    label: 'R-10',
    section: '3. 알림',
    before: '알림은 앱 푸시와 이메일로 보낸다.',
    after: '주문 알림은 앱 푸시로 보내고, 이메일은 원하는 사람에게만 보낸다.',
    recommended: 'SAME',
    proposalCount: 2,
    taskCount: 2,
    newLabel: 'R-79',
  },
  {
    sentenceId: 's10',
    label: 'R-21',
    section: '5. 상품',
    before: '상품 상세 화면은 1초 안에 떠야 한다.',
    after: '상품 상세 화면은 주요 정보를 1.5초 안에 보여 준다.',
    recommended: 'SAME',
    proposalCount: 0,
    taskCount: 1,
    newLabel: 'R-80',
  },
  {
    sentenceId: 's7',
    label: 'R-14',
    section: '4. 결제',
    before: '결제는 계좌이체와 간편결제를 지원한다.',
    after: '결제 수단은 간편결제를 기본으로 하고 계좌이체는 선택으로 둔다.',
    recommended: 'NEW',
    proposalCount: 1,
    taskCount: 0,
    newLabel: 'R-78',
  },
];
