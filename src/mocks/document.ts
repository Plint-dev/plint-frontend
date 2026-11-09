// TODO: #42 AI 분석(DOC-07) · 추출 확인(DOC-04 · 05) API 연결 후 서버 결과로 교체

// AI 분석 요청에 걸리는 시간
export const MOCK_ANALYZE_DELAY_MS = 1200;

export type ExtractCheckKind = 'TABLE' | 'TWO_COLUMN';

// 03e 원본과 옮긴 내용에서 확인이 필요한 곳 (표 · 2단)
export interface ExtractCheck {
  id: number;
  kind: ExtractCheckKind;
  page: number;
  heading: string;
  before: string;
  after: string;
  // 원본 모양: 표면 칸, 2단이면 왼쪽 · 오른쪽 글
  table?: string[][];
  columns?: [string, string];
  extractedText: string;
}

export const MOCK_EXTRACT_CHECKS: ExtractCheck[] = [
  {
    id: 1,
    kind: 'TABLE',
    page: 3,
    heading: '4. 결제',
    before:
      '결제는 계좌이체와 간편결제를 지원한다. 결제 화면은 1.5초 안에 뜬다.',
    after: '마케팅 수신 동의는 필수 약관과 함께 받는다.',
    table: [
      ['결제 수단', '계좌이체', '간편결제'],
      ['수수료', '1.0%', '3.2%'],
    ],
    extractedText: '결제 수단 계좌이체 간편결제 수수료 1.0% 3.2%',
  },
  {
    id: 2,
    kind: 'TWO_COLUMN',
    page: 5,
    heading: '2. 회원',
    before: '회원가입은 30초 이내에 완료할 수 있어야 한다.',
    after: '가입 시 2단계 인증을 필수로 한다.',
    columns: [
      '소셜 로그인은 카카오와 네이버를 지원한다.',
      '휴면 회원은 1년 뒤 자동으로 정리한다.',
    ],
    extractedText:
      '소셜 로그인은 카카오와 휴면 회원은 1년 뒤 네이버를 지원한다. 자동으로 정리한다.',
  },
];
