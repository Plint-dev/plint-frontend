import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import { cn } from '@/lib/cn';

import type { CompareVersion } from '@/components/compare/types';

interface VersionSelectProps {
  label: string;
  versions: CompareVersion[];
  value: CompareVersion | null;
  latestId: string | null;
  // 고를 수 없는 버전이면 이유 (예: '앞에서 고른 버전')
  getDisabledReason?: (version: CompareVersion) => string | null;
  onChange: (id: string) => void;
}

const CHIP_CLASS =
  'flex h-8 items-center gap-1 rounded-lg bg-secondary px-3 text-[13px] leading-normal font-medium';

// 05b 버전 고르기. 고를 수 없는 버전은 흐리게 하고 이유를 같이 보여 줌
const VersionSelect = ({
  label,
  versions,
  value,
  latestId,
  getDisabledReason,
  onChange,
}: VersionSelectProps) => {
  // 05d 비교할 버전이 없으면 고를 수 없음
  if (!value) {
    return (
      <span className={cn(CHIP_CLASS, 'text-fg-disabled')} aria-disabled="true">
        버전 없음
        <ArrowDownIcon size={12} />
      </span>
    );
  }

  return (
    <Dropdown
      triggerLabel={`${label}, 현재 ${value.label}`}
      triggerClassName={cn(
        CHIP_CLASS,
        'cursor-pointer text-fg aria-expanded:outline-[1.5px] aria-expanded:outline-fg',
      )}
      trigger={
        <>
          {value.label}
          <ArrowDownIcon size={12} />
        </>
      }
    >
      {[...versions].reverse().map((version) => {
        const disabledReason = getDisabledReason?.(version) ?? null;
        return (
          <DropdownItem
            key={version.id}
            isSelected={version.id === value.id}
            disabled={Boolean(disabledReason)}
            onClick={() => onChange(version.id)}
            className="min-w-[200px] gap-2.5 py-2.5"
          >
            <span className="font-medium">{version.label}</span>
            <span
              className={cn(
                'text-xs',
                disabledReason ? 'text-fg-disabled' : 'text-fg-muted',
              )}
            >
              {version.date}
              {disabledReason
                ? ` · ${disabledReason}`
                : version.id === latestId && ' · 최신 버전'}
            </span>
          </DropdownItem>
        );
      })}
    </Dropdown>
  );
};

export default VersionSelect;
