// TODO: 버전 비교 API(DOC-14) 연결 후 서버 값으로 교체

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

// 버전 하나가 올라갈 때 바뀐 묶음 (v1 → v1.1)
export interface VersionStep {
  fromId: string;
  toId: string;
  date: string;
  note: string;
  changes: RequirementChange[];
}

export type NewIssueSeverity = 'HIGH' | 'MEDIUM' | 'LOW';

export interface NewIssue {
  id: string;
  // 이 이슈가 생긴 버전
  versionId: string;
  typeLabel: string;
  severity: NewIssueSeverity;
  text: string;
}

export const MOCK_COMPARE_VERSIONS: CompareVersion[] = [
  { id: 'v1', label: 'v1', date: '10/8' },
  { id: 'v1.1', label: 'v1.1', date: '10/10' },
  { id: 'v2', label: 'v2', date: '10/14' },
  { id: 'v2.1', label: 'v2.1', date: '10/15' },
  { id: 'v3', label: 'v3', date: '10/29', isPendingCheck: true },
];

// 비교할 버전이 하나뿐인 프로젝트면 false (05d)
export const MOCK_HAS_COMPARE_TARGET = true;

const FILLER_SECTIONS = ['2. 회원', '3. 알림', '4. 결제', '5. 상품'];

// v1.1 → v2는 새 파일이라 바뀐 곳이 많음. '더 보기' 확인용으로 채움
const fillerChanges: RequirementChange[] = Array.from(
  { length: 32 },
  (_, index) => ({
    id: `v2-filler-${index}`,
    kind: 'ADDED',
    label: `R-${46 + index}`,
    section: FILLER_SECTIONS[index % FILLER_SECTIONS.length],
    after: `새 기획서에 추가된 요구사항 ${index + 1}번 문장이다.`,
  }),
);

export const MOCK_VERSION_STEPS: VersionStep[] = [
  {
    fromId: 'v1',
    toId: 'v1.1',
    date: '10/10',
    note: '결정 I-01 · I-02 · I-03 반영',
    changes: [
      {
        id: 'v1.1-1',
        kind: 'CHANGED',
        label: 'R-06',
        section: '2. 회원',
        before:
          '가입 인증은 휴대폰 문자로 한다. 문자 인증 번호는 6자리 숫자로 보내고, 3분 안에 입력하지 않으면 다시 받아야 한다. 다시 받기는 하루에 5번까지만 할 수 있고, 해외 번호로는 받을 수 없다. 번호를 5번 틀리면 10분 동안 가입을 막는다. 인증을 마치지 않은 계정은 7일 뒤에 자동으로 지워지고, 같은 번호나 주소로 다시 가입하면 처음부터 인증을 받아야 한다.',
        after:
          '가입 인증은 이메일로 한다. 인증 메일의 링크는 24시간 동안 쓸 수 있고, 링크를 누르면 바로 가입이 끝난다. 메일이 오지 않으면 가입 화면에서 다시 보낼 수 있으며 하루에 5번까지 가능하다. 회사 메일 주소만 받는다. 인증을 마치지 않은 계정은 7일 뒤에 자동으로 지워지고, 같은 번호나 주소로 다시 가입하면 처음부터 인증을 받아야 한다.',
        issueLabel: 'I-01',
      },
      {
        id: 'v1.1-2',
        kind: 'CHANGED',
        label: 'R-21',
        section: '5. 상품',
        before: '상품 이미지는 최대 20장 보여 준다.',
        after: '최대 10장을 보여 주고 나머지는 더 보기로 연다.',
        issueLabel: 'I-02',
      },
      {
        id: 'v1.1-3',
        kind: 'CHANGED',
        label: 'R-12',
        section: '6. 찜 목록',
        before: '찜 목록을 친구와 공유할 수 있다.',
        after: '찜 목록은 링크로만 공유한다.',
        issueLabel: 'I-03',
      },
    ],
  },
  {
    fromId: 'v1.1',
    toId: 'v2',
    date: '10/14',
    note: '새 파일 업로드',
    changes: [
      {
        id: 'v2-1',
        kind: 'CHANGED',
        label: 'R-21',
        section: '5. 상품',
        before: '최대 10장을 보여 주고 나머지는 더 보기로 연다.',
        after: '상품 상세에는 고해상도 이미지를 최대 20장 보여 준다.',
      },
      {
        id: 'v2-2',
        kind: 'DELETED',
        label: 'R-12',
        section: '6. 찜 목록',
        before: '찜 목록은 링크로만 공유한다.',
      },
      {
        id: 'v2-3',
        kind: 'ADDED',
        label: 'R-43',
        section: '4. 결제',
        after: '결제 실패 시 사유를 보여 주고 다시 시도할 수 있게 한다.',
      },
      {
        id: 'v2-4',
        kind: 'ADDED',
        label: 'R-44',
        section: '3. 알림',
        after: '주문 상태가 바뀔 때 앱 푸시를 보낸다.',
      },
      {
        id: 'v2-5',
        kind: 'ADDED',
        label: 'R-45',
        section: '7. 장바구니',
        after: '비회원도 장바구니를 쓸 수 있다.',
      },
      ...fillerChanges,
    ],
  },
  {
    fromId: 'v2',
    toId: 'v2.1',
    date: '10/15',
    note: '결정 I-04 반영',
    changes: [
      {
        id: 'v2.1-1',
        kind: 'CHANGED',
        label: 'R-07',
        section: '2. 회원',
        before: '가입 시 2단계 인증을 필수로 한다.',
        after: '2단계 인증은 결제할 때만 요구한다.',
        issueLabel: 'I-04',
      },
    ],
  },
  {
    fromId: 'v2.1',
    toId: 'v3',
    date: '10/29',
    note: '새 파일 업로드',
    changes: [
      {
        id: 'v3-1',
        kind: 'CHANGED',
        label: 'R-10',
        section: '3. 알림',
        before: '알림은 앱 푸시와 이메일로 보낸다.',
        after:
          '주문 알림은 앱 푸시로 보내고, 이메일은 원하는 사람에게만 보낸다.',
      },
      {
        id: 'v3-2',
        kind: 'CHANGED',
        label: 'R-21',
        section: '5. 상품',
        before: '상품 상세 화면은 1초 안에 떠야 한다.',
        after: '상품 상세 화면은 주요 정보를 1.5초 안에 보여 준다.',
      },
      {
        id: 'v3-3',
        kind: 'DELETED',
        label: 'R-14',
        section: '4. 결제',
        before: '결제는 계좌이체와 간편결제를 지원한다.',
      },
      {
        id: 'v3-4',
        kind: 'ADDED',
        label: 'R-78',
        section: '4. 결제',
        after: '결제 수단은 간편결제를 기본으로 하고 계좌이체는 선택으로 둔다.',
      },
    ],
  },
];

const FILLER_ISSUES: NewIssue[] = Array.from({ length: 6 }, (_, index) => ({
  id: `issue-filler-${index}`,
  versionId: 'v2',
  typeLabel: '모호함',
  severity: 'LOW',
  text: `R-${46 + index} 기준이 정해지지 않았어요`,
}));

export const MOCK_NEW_ISSUES: NewIssue[] = [
  {
    id: 'issue-1',
    versionId: 'v2',
    typeLabel: '상호 모순',
    severity: 'HIGH',
    text: 'R-45 비회원 장바구니 ↔ R-09 장바구니는 로그인 후 사용',
  },
  {
    id: 'issue-2',
    versionId: 'v2',
    typeLabel: '누락',
    severity: 'MEDIUM',
    text: 'R-43 다시 시도 횟수 제한이 없어요',
  },
  ...FILLER_ISSUES,
  {
    id: 'issue-3',
    versionId: 'v3',
    typeLabel: '수치 불일치',
    severity: 'MEDIUM',
    text: 'R-21 상세 화면 1.5초 ↔ R-30 모든 화면 1초 안에 표시',
  },
];
