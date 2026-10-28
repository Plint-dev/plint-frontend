// 이메일 입력 폼과 Google 버튼 사이 '또는' 구분선
const AuthDivider = () => {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-line" />
      <span className="text-xs leading-normal text-fg-muted">또는</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
};

export default AuthDivider;
