import { useState } from 'react';

import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import { filterChipClass } from '@/components/ui/filterChip';
import Popover from '@/components/ui/Popover';
import {
  findPresetSkill,
  isSameSkill,
  SKILL_GROUPS,
} from '@/features/matching/skills';

interface SkillFilterChipProps {
  // 고른 기술 (비면 거르지 않음)
  values: string[];
  onChange: (values: string[]) => void;
  // 기본 목록에 없는 기술 (내 프로필 · 공고에 직접 쓴 기술). '기타' 묶음으로 보임
  extraSkills?: string[];
}

// 모집 공고 목록의 기술 필터: 분야별 묶음 + 3칸 체크박스 표. 여러 개 고르면 하나라도 맞는 공고가 보임
const SkillFilterChip = ({
  values,
  onChange,
  extraSkills = [],
}: SkillFilterChipProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const others = [
    ...new Set(
      [...extraSkills, ...values].filter((skill) => !findPresetSkill(skill)),
    ),
  ];
  const groups = [
    ...SKILL_GROUPS,
    ...(others.length > 0 ? [{ label: '기타', skills: others }] : []),
  ];
  const has = (skill: string) =>
    values.some((item) => isSameSkill(item, skill));
  const toggle = (skill: string) =>
    onChange(
      has(skill)
        ? values.filter((item) => !isSameSkill(item, skill))
        : [...values, skill],
    );

  return (
    <Popover
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      panelClassName="left-0 w-[520px] max-h-[min(480px,70vh)] overflow-y-auto p-3"
      trigger={
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={`기술, 현재 ${values.length > 0 ? values.join(', ') : '전체'}`}
          onClick={() => setIsOpen(!isOpen)}
          className={filterChipClass(values.length > 0)}
        >
          <span className="max-w-60 truncate">
            {values.length === 0
              ? '기술'
              : values.length <= 2
                ? `기술: ${values.join(' · ')}`
                : `기술: ${values[0]} 외 ${values.length - 1}개`}
          </span>
          <ArrowDownIcon size={12} />
        </button>
      }
    >
      {/* 위 줄: 여러 개 고를 수 있다는 안내 · 고른 수 · 모두 해제 */}
      <div className="flex items-center justify-between gap-3 px-1 pb-2 text-xs leading-normal text-fg-sub">
        <span>
          여러 개 고를 수 있어요
          {values.length > 0 && (
            <span className="font-medium text-primary">
              {' '}
              · {values.length}개 고름
            </span>
          )}
        </span>
        <button
          type="button"
          disabled={values.length === 0}
          onClick={() => onChange([])}
          className="cursor-pointer font-medium text-fg hover:underline disabled:cursor-default disabled:text-fg-disabled disabled:no-underline"
        >
          모두 해제
        </button>
      </div>
      {groups.map((group) => (
        <fieldset
          key={group.label}
          className="flex flex-col border-t border-line pt-2 pb-1.5"
        >
          <legend className="sr-only">{group.label}</legend>
          <p
            aria-hidden="true"
            className="px-1 pb-1 text-xs leading-normal text-fg-sub"
          >
            {group.label}
          </p>
          <div className="grid grid-cols-3 gap-x-1">
            {group.skills.map((skill) => (
              <label
                key={skill}
                className="flex h-9 min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 text-[13px] leading-normal hover:bg-subtle"
              >
                <input
                  type="checkbox"
                  checked={has(skill)}
                  onChange={() => toggle(skill)}
                  className="size-4 shrink-0 cursor-pointer accent-dark"
                />
                <span className="truncate">{skill}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </Popover>
  );
};

export default SkillFilterChip;
