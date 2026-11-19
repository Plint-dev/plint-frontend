// 목록 쪽 · 개수 · 조건을 바꾸면 본문 맨 위로 (고정 영역 PageTop은 그대로). 이전 목록이 보이는 동안 바로 올림
export const scrollPageTop = () => window.scrollTo({ top: 0 });
