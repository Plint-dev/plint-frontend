import type { ExtractCheck } from '@/components/document/ExtractReview';

// TODO: #49 새 버전 올리기 API 연결 후 서버 결과로 교체 (새 버전 화면만 씀)

// AI 분석 요청에 걸리는 시간
export const MOCK_ANALYZE_DELAY_MS = 1200;

// 03e 원본과 옮긴 내용에서 확인이 필요한 곳 (표 · 2단)
export const MOCK_EXTRACT_CHECKS: ExtractCheck[] = [
  {
    id: 1,
    kind: 'TABLE',
    page: 3,
    before:
      '결제는 계좌이체와 간편결제를 지원한다. 결제 화면은 1.5초 안에 뜬다.',
    after: '마케팅 수신 동의는 필수 약관과 함께 받는다.',
    extractedText: '결제 수단 계좌이체 간편결제 수수료 1.0% 3.2%',
  },
  {
    id: 2,
    kind: 'TWO_COLUMN',
    page: 5,
    before: '회원가입은 30초 이내에 완료할 수 있어야 한다.',
    after: '가입 시 2단계 인증을 필수로 한다.',
    extractedText:
      '소셜 로그인은 카카오와 휴면 회원은 1년 뒤 네이버를 지원한다. 자동으로 정리한다.',
  },
];
