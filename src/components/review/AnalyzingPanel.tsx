// 오른쪽 패널: AI 분석 중 (돌아가는 표시 + 안내). 진행률은 위 분석 띠 · 제목 옆 상태에서 보여 줌
const AnalyzingPanel = () => (
  <div
    role="status"
    className="flex flex-col items-center gap-3 rounded-xl bg-subtle px-5 py-8 text-center leading-normal"
  >
    <span
      aria-hidden="true"
      className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent motion-reduce:animate-none"
    />
    <div className="flex flex-col gap-1">
      <p className="text-sm font-medium">AI가 분석하는 중이에요</p>
      <p className="text-xs text-fg-sub">
        끝나면 확인할 문제를 보여 드려요. 그동안 원문은 읽을 수 있어요.
      </p>
    </div>
  </div>
);

export default AnalyzingPanel;
