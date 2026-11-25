// 팀원 모집 · 팀 찾기 화면을 받는 동안 빈 화면 대신 보여 줌
const LoadingText = ({ children }: { children: string }) => (
  <p role="status" className="py-20 text-center text-sm text-fg-sub">
    {children}
  </p>
);

export default LoadingText;
