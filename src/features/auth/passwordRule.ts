// 비밀번호 규칙 (백엔드 PasswordPolicy와 같음: 8~72자, 영문 · 숫자 함께, 공백 없음)
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d)\S{8,72}$/;

export const PASSWORD_RULE_MESSAGE =
  '8~72자로, 영문과 숫자를 함께 쓰고 공백은 넣을 수 없어요.';

// 서버 입력 검사 오류는 "newPassword: 문구" 모양이라 화면에는 문구만 보여 줌
export const stripFieldName = (message: string) =>
  message.replace(/^[A-Za-z]+: /, '');
