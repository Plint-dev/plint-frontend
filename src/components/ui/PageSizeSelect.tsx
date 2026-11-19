import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import { FILTER_CHIP_CLASS } from '@/components/ui/filterChip';
import { PAGE_SIZE_OPTIONS } from '@/lib/usePageSize';

import type { PageSize } from '@/lib/usePageSize';

interface PageSizeSelectProps {
  value: PageSize;
  onChange: (size: PageSize) => void;
}

// 고정 영역 필터 줄 오른쪽 끝 '20개씩 ▼' (필터 칩과 같은 모양)
const PageSizeSelect = ({ value, onChange }: PageSizeSelectProps) => (
  <Dropdown
    align="right"
    triggerLabel={`한 쪽에 보일 개수, 현재 ${value}개`}
    triggerClassName={FILTER_CHIP_CLASS}
    trigger={
      <>
        {value}개씩
        <ArrowDownIcon size={12} />
      </>
    }
  >
    {PAGE_SIZE_OPTIONS.map((size) => (
      <DropdownItem
        key={size}
        isSelected={size === value}
        onClick={() => {
          if (size !== value) onChange(size);
        }}
      >
        {size}개씩
      </DropdownItem>
    ))}
  </Dropdown>
);

export default PageSizeSelect;
