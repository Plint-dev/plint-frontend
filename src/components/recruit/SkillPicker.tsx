import { useId, useState } from 'react';

import { choiceChipClass } from '@/components/recruit/choiceChip';
import useToast from '@/components/ui/useToast';
import {
  findPresetSkill,
  isSameSkill,
  SKILL_GROUPS,
} from '@/features/matching/skills';
import { cn } from '@/lib/cn';

interface SkillPickerProps {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  // 필수 검증 오류가 나면 목록을 펼친다
  invalid?: boolean;
}

// 분야별 칩으로 기술 고르기 + '기타'로 직접 입력 (공고 필요한 기술 · 프로필 기술)
const SkillPicker = ({
  label,
  value,
  onChange,
  invalid = false,
}: SkillPickerProps) => {
  const { showToast } = useToast();
  const listId = useId();
  const customSkills = value.filter((skill) => !findPresetSkill(skill));
  // 분야별 목록은 기본 닫힘. 고른 기술은 위 줄에 늘 보임
  const [isListOpen, setIsListOpen] = useState(false);
  const [isOtherOpen, setIsOtherOpen] = useState(customSkills.length > 0);
  const [prevInvalid, setPrevInvalid] = useState(invalid);
  if (invalid !== prevInvalid) {
    setPrevInvalid(invalid);
    if (invalid) setIsListOpen(true);
  }
  const [draft, setDraft] = useState('');

  const has = (skill: string) => value.some((item) => isSameSkill(item, skill));

  const togglePreset = (skill: string) =>
    onChange(
      has(skill)
        ? value.filter((item) => !isSameSkill(item, skill))
        : [...value, skill],
    );

  const addDraft = () => {
    const typed = draft.trim();
    if (!typed) return;
    const skill = findPresetSkill(typed) ?? typed;
    setDraft('');
    if (has(skill)) {
      showToast({ type: 'error', message: '이미 추가된 기술 스택입니다.' });
      return;
    }
    onChange([...value, skill]);
  };

  return (
    <div className="flex flex-col gap-3">
      {value.length > 0 ? (
        <ul aria-label={`고른 ${label}`} className="flex flex-wrap gap-1.5">
          {value.map((skill) => (
            <li
              key={skill}
              className="flex h-9 items-center gap-1 rounded-lg border border-dark bg-dark pr-2 pl-3 text-[13px] leading-normal font-medium text-white"
            >
              {skill}
              <button
                type="button"
                aria-label={`${skill} 빼기`}
                onClick={() => onChange(value.filter((item) => item !== skill))}
                className="cursor-pointer px-0.5 text-xs opacity-70 hover:opacity-100"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] leading-normal text-fg-sub">
          아직 고른 기술이 없어요
        </p>
      )}
      <div className="flex flex-col">
        <button
          type="button"
          aria-expanded={isListOpen}
          aria-controls={listId}
          onClick={() => setIsListOpen(!isListOpen)}
          className="flex w-fit cursor-pointer items-center gap-1 text-[13px] leading-normal font-medium text-primary"
        >
          {isListOpen ? '접기' : '기술 고르기'}
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            fill="none"
            className={cn(
              'size-3 transition-transform duration-200 motion-reduce:transition-none',
              isListOpen && 'rotate-180',
            )}
          >
            <path
              d="M3 4.5L6 7.5L9 4.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div
          id={listId}
          inert={!isListOpen}
          className={cn(
            'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
            isListOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              role="group"
              aria-label={label}
              className="flex flex-col gap-2.5 pt-3"
            >
              {SKILL_GROUPS.map((group) => (
                <div key={group.label} className="flex flex-col gap-1.5">
                  <span className="text-xs leading-normal text-fg-sub">
                    {group.label}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {group.skills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        aria-pressed={has(skill)}
                        onClick={() => togglePreset(skill)}
                        className={choiceChipClass(has(skill))}
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={isOtherOpen}
                    aria-expanded={isOtherOpen}
                    onClick={() => setIsOtherOpen(!isOtherOpen)}
                    className={choiceChipClass(isOtherOpen)}
                  >
                    기타
                  </button>
                </div>
                {isOtherOpen && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      autoFocus={customSkills.length === 0}
                      aria-label={`${label} 직접 입력`}
                      placeholder="목록에 없는 기술"
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={(event) => {
                        // 한글 조합 중 Enter는 글자 확정이라 추가하지 않음
                        if (
                          event.key === 'Enter' &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          addDraft();
                        }
                      }}
                      className="h-9 w-48 min-w-0 rounded-lg border border-input-border bg-surface px-3 text-[13px] outline-none placeholder:text-fg-muted focus:border-primary focus:ring-[0.5px] focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={addDraft}
                      disabled={!draft.trim()}
                      className="cursor-pointer px-1 text-[13px] leading-normal font-medium text-primary disabled:cursor-default disabled:opacity-40"
                    >
                      + 추가
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SkillPicker;
