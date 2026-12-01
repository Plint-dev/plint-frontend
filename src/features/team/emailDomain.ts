// 팀 도메인: 이메일 @ 뒤 도메인. 같은 도메인 메일로 가입한 사람은 초대를 수락하면 바로 합류
// 이메일 가입 · Google 가입 모두 같은 규칙

// 누구나 만들 수 있는 공용 메일이라 팀 도메인으로 등록할 수 없음 (서버 TeamEmailDomain.PUBLIC_DOMAINS와 같게)
export const PUBLIC_EMAIL_DOMAINS: readonly string[] = [
  'gmail.com',
  'googlemail.com',
  'naver.com',
  'daum.net',
  'hanmail.net',
  'kakao.com',
  'nate.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'yahoo.com',
  'yahoo.co.kr',
  'proton.me',
  'protonmail.com',
];

// 서버 형식 검사와 같음 (라벨은 영문 소문자 · 숫자 · 하이픈, 끝은 영문 2~63자)
const DOMAIN_MAX_LENGTH = 253;
const DOMAIN_PATTERN =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export const TEAM_DOMAIN_ERROR = {
  INVALID: '올바른 도메인을 입력해 주세요. (예: company.co.kr)',
  PUBLIC: (domain: string) =>
    `${domain}은 누구나 만들 수 있는 공용 메일이라 팀 도메인으로 쓸 수 없어요. 회사 메일 도메인을 입력해 주세요.`,
};

// 앞의 @ · 공백을 빼고 소문자로 ("@Groserylab.kr " → "groserylab.kr")
export const normalizeDomain = (value: string) =>
  value.trim().replace(/^@+/, '').toLowerCase();

export const getEmailDomain = (email: string) =>
  normalizeDomain(email.slice(email.lastIndexOf('@') + 1));

export const isPublicDomain = (domain: string) =>
  PUBLIC_EMAIL_DOMAINS.includes(normalizeDomain(domain));

// 비운 값은 도메인 없음(통과). 잘못된 값이면 칸 아래 오류 문구
export const validateTeamDomain = (value: string) => {
  const domain = normalizeDomain(value);
  if (!domain) return undefined;
  if (domain.length > DOMAIN_MAX_LENGTH || !DOMAIN_PATTERN.test(domain)) {
    return TEAM_DOMAIN_ERROR.INVALID;
  }
  if (isPublicDomain(domain)) return TEAM_DOMAIN_ERROR.PUBLIC(domain);
  return undefined;
};
