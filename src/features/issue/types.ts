// 백엔드 issue DTO와 같은 필드 이름

// ISS-08 나에게 온 의견 요청
export interface MyOpinionRequest {
  opinionId: number;
  issueId: number;
  label: string;
  title: string;
  // 요청한 관리자
  requester: string;
  // 요청할 때 쓴 질문
  content: string | null;
  deadline: string | null;
  answered: boolean;
}
