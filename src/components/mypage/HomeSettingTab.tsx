import { useState } from 'react';

import previewProject from '@/assets/icons/preview-project.svg';
import previewWeek from '@/assets/icons/preview-week.svg';
import swapIcon from '@/assets/icons/swap.svg';
import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';
import { DEFAULT_HOME_SLOTS, HOME_WIDGETS } from '@/mocks/mypage';

import type { HomeWidget, HomeWidgetOption } from '@/mocks/mypage';

interface HomeSettingTabProps {
  firstName: string;
}

const widgetTitle = (option: HomeWidgetOption, firstName: string) =>
  option.value === 'MY_REQUEST' ? `${firstName} 님 요청 건` : option.title;

const SlotPreview = ({ kind }: { kind: HomeWidgetOption['preview'] }) => {
  if (kind === 'list') {
    return (
      <div aria-hidden="true" className="flex flex-col gap-1.5">
        <span className="h-1.5 w-[150px] max-w-full rounded-[3px] bg-secondary" />
        <span className="h-1.5 w-[120px] max-w-full rounded-[3px] bg-secondary" />
        <span className="h-1.5 w-[135px] max-w-full rounded-[3px] bg-secondary" />
      </div>
    );
  }
  return (
    <img
      src={kind === 'week' ? previewWeek : previewProject}
      alt=""
      width={180}
      height={38}
    />
  );
};

// 20b 마이페이지 · 홈 화면 설정. 4칸 중 1~3칸을 고르고 4칸(관리자 공지)은 고정
const HomeSettingTab = ({ firstName }: HomeSettingTabProps) => {
  const { showToast } = useToast();
  // TODO: 홈 화면 설정 API 연결 전까지 화면에서만 저장
  const [slots, setSlots] = useState<HomeWidget[]>(DEFAULT_HOME_SLOTS);
  const [selected, setSelected] = useState(0);
  const optionOf = (value: HomeWidget) =>
    HOME_WIDGETS.find((option) => option.value === value) ?? HOME_WIDGETS[0];

  const pick = (value: HomeWidget) =>
    setSlots((prev) =>
      prev.map((slot, index) => (index === selected ? value : slot)),
    );

  return (
    <div className="flex flex-col gap-9">
      <div className="flex items-center justify-between gap-4 leading-normal">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold">홈에서 먼저 볼 정보 설정</h2>
          <p className="text-[13px] text-fg-sub">
            칸을 선택한 뒤 넣을 정보를 고르세요. 저장하면 내 홈에만 적용됩니다.
          </p>
        </div>
        <Button
          onClick={() => showToast({ message: '홈 화면 설정을 저장했어요' })}
        >
          저장
        </Button>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <section
          aria-label="내 홈 미리보기"
          className="flex min-w-0 flex-1 flex-col gap-3 rounded-xl bg-subtle p-5"
        >
          <div className="flex items-center justify-between text-[13px] leading-normal font-medium text-fg-sub">
            <p>내 홈 미리보기</p>
            <button
              type="button"
              onClick={() => {
                setSlots(DEFAULT_HOME_SLOTS);
                setSelected(0);
              }}
              className="cursor-pointer underline"
            >
              ↺ 기본으로 되돌리기
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {slots.map((slot, index) => {
              const option = optionOf(slot);
              const isSelected = index === selected;
              return (
                <button
                  key={index}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${index + 1}번 칸, ${widgetTitle(option, firstName)}`}
                  onClick={() => setSelected(index)}
                  className={cn(
                    'flex h-[150px] cursor-pointer flex-col gap-1.5 overflow-hidden rounded-[10px] bg-surface px-4 py-3.5 text-left leading-normal',
                    isSelected
                      ? 'border-2 border-primary'
                      : 'border border-frame-line',
                  )}
                >
                  <span className="flex w-full items-center justify-between">
                    <span
                      className={cn(
                        'flex size-[22px] items-center justify-center rounded-full text-xs font-bold',
                        isSelected
                          ? 'bg-primary text-white'
                          : 'bg-secondary text-fg-sub',
                      )}
                    >
                      {index + 1}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-medium text-primary">
                      <img src={swapIcon} alt="" width={13} height={13} />
                      변경
                    </span>
                  </span>
                  <span className="text-base font-semibold">
                    {widgetTitle(option, firstName)}
                  </span>
                  <span className="text-xs text-fg-sub">{option.summary}</span>
                  <span className="mt-auto">
                    <SlotPreview kind={option.preview} />
                  </span>
                </button>
              );
            })}
            <div className="flex h-[150px] flex-col gap-1.5 overflow-hidden rounded-[10px] border border-frame-line bg-surface px-4 py-3.5 leading-normal">
              <span className="flex items-center justify-between">
                <span className="flex size-[22px] items-center justify-center rounded-full bg-secondary text-xs font-bold text-fg-sub">
                  4
                </span>
                <span className="rounded bg-warning-soft px-1.5 py-px text-[11px] font-semibold text-warning">
                  고정
                </span>
              </span>
              <span className="text-base font-semibold">관리자 공지</span>
              <span className="text-xs text-fg-sub">Plint 운영팀 공지</span>
              <span className="mt-auto">
                <SlotPreview kind="list" />
              </span>
            </div>
          </div>
        </section>

        <fieldset className="flex w-full shrink-0 flex-col gap-2.5 lg:w-[400px]">
          <legend className="mb-2.5 text-[15px] leading-normal font-semibold">
            {selected + 1}번 칸에 넣을 정보
          </legend>
          {HOME_WIDGETS.map((option) => {
            const isChecked = slots[selected] === option.value;
            return (
              <label
                key={option.value}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 leading-normal has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                  isChecked
                    ? 'border-primary bg-primary-soft'
                    : 'border-frame-line bg-surface',
                )}
              >
                <input
                  type="radio"
                  name="home-slot"
                  checked={isChecked}
                  onChange={() => pick(option.value)}
                  className="size-4 shrink-0 accent-primary"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-px">
                  <span className="text-sm font-semibold">
                    {widgetTitle(option, firstName)}
                  </span>
                  <span className="text-xs text-fg-sub">
                    {option.description}
                  </span>
                </span>
                <span className="shrink-0 rounded bg-secondary px-1.5 py-px text-[11px] font-medium text-fg-sub">
                  {option.audience}
                </span>
              </label>
            );
          })}
          <p className="text-xs leading-normal text-fg-sub">
            관리자 공지 칸은 고정되어 있어 변경할 수 없습니다.
          </p>
        </fieldset>
      </div>
    </div>
  );
};

export default HomeSettingTab;
