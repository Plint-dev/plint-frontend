// 목록 화면 필터 · 정렬 · 개수 드롭다운 버튼 (모든 화면 공통). Dropdown triggerClassName · Popover 버튼에 씀
// 기본: 흰 바탕 + 연한 테두리 + 진한 글자(17.8:1), 마우스 올리면 연회색
// 값이 걸린 필터: 연한 파랑 바탕 + 파란 글자 · 테두리(5.4:1). 정렬 · 개수처럼 늘 값이 있는 칩은 기본 모양
// 열림: 진한 테두리. ▼(ArrowDownIcon)는 currentColor라 글자색을 따라감
const BASE =
  'flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-3 text-[13px] leading-normal font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-expanded:outline-[1.5px] aria-expanded:outline-fg';

export const FILTER_CHIP_CLASS = `${BASE} border-line bg-surface text-fg hover:bg-secondary`;

export const FILTER_CHIP_ACTIVE_CLASS = `${BASE} border-primary bg-primary-soft text-primary`;

// isActive: 전체가 아닌 값을 골라 목록이 걸러지고 있음
export const filterChipClass = (isActive = false) =>
  isActive ? FILTER_CHIP_ACTIVE_CLASS : FILTER_CHIP_CLASS;
