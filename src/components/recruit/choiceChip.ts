import { cn } from '@/lib/cn';

// 여러 개 중 고르는 칩 한 개 모양 (ChoiceChips · SkillPicker 공통)
// 안 고름: 입력칸과 같은 테두리(input-border) + 흰 바탕 → 흰 바탕 · 회색 바탕 어디서나 칩으로 보임
// 고름: 검정 채움
export const choiceChipClass = (isOn: boolean) =>
  cn(
    'h-9 cursor-pointer rounded-lg border px-3 text-[13px] leading-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
    isOn
      ? 'border-dark bg-dark font-medium text-white'
      : 'border-input-border bg-surface text-fg hover:bg-subtle',
  );
