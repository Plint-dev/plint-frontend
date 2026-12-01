import { cn } from '@/lib/cn';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  // 스크린 리더가 읽는 이름 (옆 글자와 같게)
  label: string;
  disabled?: boolean;
}

// 켜고 끄는 스위치 (Figma '토글')
const Switch = ({ checked, onChange, label, disabled }: SwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={cn(
      'relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50',
      checked ? 'bg-switch-on' : 'bg-border-strong',
    )}
  >
    <span
      aria-hidden="true"
      className={cn(
        'absolute top-0.5 left-0.5 size-4 rounded-full bg-white transition-transform',
        checked && 'translate-x-4',
      )}
    />
  </button>
);

export default Switch;
