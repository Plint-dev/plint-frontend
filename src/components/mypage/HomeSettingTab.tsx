import { useState } from 'react';

import previewProject from '@/assets/icons/preview-project.svg';
import previewWeek from '@/assets/icons/preview-week.svg';
import swapIcon from '@/assets/icons/swap.svg';
import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { useHomeSettings, useSaveHomeSettings } from '@/features/account/hooks';
import { useMember } from '@/features/auth/member';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { isPlanner } from '@/lib/permission';
import { JOB } from '@/types/code';

import type { HomeWidget } from '@/features/account/types';
import type { Job } from '@/types/code';

interface HomeSettingTabProps {
  firstName: string;
}

type Preview = 'week' | 'project' | 'list';

interface WidgetMeta {
  title: string;
  // 홈 미리보기 칸 설명
  summary: string;
  // 고르는 목록 설명
  description: string;
  audience: string;
  preview: Preview;
}

// 홈 4칸 중 관리자 공지(4칸, 고정)를 뺀, 고를 수 있는 정보. 서버 HomeWidget enum 기준
const WIDGET_META: Record<HomeWidget, WidgetMeta> = {
  WEEK_ISSUES: {
    title: '이번 주 이슈',
    summary: '꺾은선 · 이슈 많은 날 강조',
    description: '날짜별 새 이슈 수 · 이슈 많은 날 강조',
    audience: '모두',
    preview: 'week',
  },
  PROJECT_ISSUES: {
    title: '프로젝트 이슈',
    summary: '새 이슈 · 해결 꺾은선',
    description: '지금 프로젝트의 새 이슈 · 해결 추이',
    audience: '모두',
    preview: 'project',
  },
  ISSUES_TO_DECIDE: {
    title: '결정할 이슈',
    summary: '결정 전 이슈 모음',
    description: '논의 · 의견 요청 · 보류 중인 이슈',
    audience: '관리자 · 기획',
    preview: 'list',
  },
  MY_TASKS: {
    title: '내 태스크',
    summary: '진행 중 태스크',
    description: '진행 중 태스크 · 갱신안',
    audience: '개발',
    preview: 'list',
  },
  MY_REQUESTS: {
    title: '요청 건',
    summary: '안 읽은 요청 목록',
    description: '안 읽은 의견 요청 · 담당 지정',
    audience: '모두',
    preview: 'list',
  },
  RECRUITING: {
    title: '모집 현황',
    summary: '팀 모집 공고 · 지원 현황',
    description: '팀 모집 공고와 지원자 현황',
    audience: '관리자',
    preview: 'list',
  },
};

// 고르는 목록에 보여 줄 순서
const WIDGET_ORDER: HomeWidget[] = [
  'WEEK_ISSUES',
  'PROJECT_ISSUES',
  'ISSUES_TO_DECIDE',
  'MY_TASKS',
  'MY_REQUESTS',
  'RECRUITING',
];

// 처음(저장한 적 없을 때) 칸. 서버 AccountService.DEFAULT_WIDGETS와 같음
const DEFAULT_WIDGETS: HomeWidget[] = [
  'WEEK_ISSUES',
  'PROJECT_ISSUES',
  'MY_REQUESTS',
];

// 지금 팀의 내 역할 · 직무로 쓸 수 있는 정보만 고르게 함 (대상 표시와 같은 기준). 서버는 모든 정보를 줌
const canUseWidget = (
  value: HomeWidget,
  team: { isAdmin: boolean; jobs: readonly Job[] },
) => {
  switch (value) {
    case 'ISSUES_TO_DECIDE':
      return team.isAdmin && isPlanner(team);
    case 'MY_TASKS':
      return team.jobs.some(
        (job) => job === JOB.FRONTEND || job === JOB.BACKEND,
      );
    case 'RECRUITING':
      return team.isAdmin;
    default:
      return true;
  }
};

const widgetTitle = (value: HomeWidget, firstName: string) =>
  value === 'MY_REQUESTS'
    ? `${firstName} 님 요청 건`
    : WIDGET_META[value].title;

const SlotPreview = ({ kind }: { kind: Preview }) => {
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
  const { team } = useMember();
  const settingsQuery = useHomeSettings(); // AUTH-15
  const saveSettings = useSaveHomeSettings(); // AUTH-16

  const settings = settingsQuery.data;
  // 고치는 중인 칸. null이면 서버에서 받은 내 칸 그대로 (저장한 적 없으면 서버 기본값)
  const [draft, setDraft] = useState<HomeWidget[] | null>(null);
  const [selected, setSelected] = useState(0);

  if (settingsQuery.error) {
    return (
      <div className="flex flex-col items-start gap-2 leading-normal">
        <p className="text-[13px] text-fg-sub">
          {getErrorMessage(settingsQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void settingsQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }
  if (!settings) {
    return (
      <p className="text-[13px] leading-normal text-fg-sub">불러오는 중…</p>
    );
  }

  const slots = draft ?? settings.widgets;
  const available = WIDGET_ORDER.filter(
    (value) => settings.available.includes(value) && canUseWidget(value, team),
  );

  // 고른 값이 다른 칸에 이미 있으면 서로 자리를 바꿔 3칸이 겹치지 않게
  const pick = (value: HomeWidget) =>
    setDraft((current) => {
      const prev = current ?? settings.widgets;
      const taken = prev.indexOf(value);
      return prev.map((slot, index) => {
        if (index === selected) return value;
        if (index === taken) return prev[selected];
        return slot;
      });
    });

  // 기본 칸으로 채움 (저장을 눌러야 내 홈에 적용)
  const isDefault = slots.every(
    (slot, index) => slot === DEFAULT_WIDGETS[index],
  );
  const reset = () => {
    setDraft(DEFAULT_WIDGETS);
    setSelected(0);
  };

  const save = () =>
    saveSettings.mutate(slots, {
      onSuccess: () => {
        // 저장한 값이 서버 값이 되므로 고치던 칸은 비움
        setDraft(null);
        showToast({ message: '홈 설정을 저장했어요' });
      },
      onError: () =>
        showToast({
          type: 'error',
          message: '설정을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
        }),
    });

  return (
    <div className="flex flex-col gap-9">
      <div className="flex items-center justify-between gap-4 leading-normal">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold">홈에서 먼저 볼 정보 설정</h2>
          <p className="text-[13px] text-fg-sub">
            칸을 선택한 뒤 넣을 정보를 고르세요. 저장하면 내 홈에만 적용됩니다.
          </p>
        </div>
        <Button onClick={save} isLoading={saveSettings.isPending}>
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
              disabled={isDefault}
              onClick={reset}
              className="cursor-pointer underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
            >
              ↺ 초기화
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {slots.map((slot, index) => {
              const meta = WIDGET_META[slot];
              const isSelected = index === selected;
              return (
                <button
                  key={index}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${index + 1}번 칸, ${widgetTitle(slot, firstName)}`}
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
                          ? 'bg-primary-fill text-on-primary-fill'
                          : 'bg-secondary text-fg-sub',
                      )}
                    >
                      {index + 1}
                    </span>
                    {/* 지금 고른 칸에만 '변경' (오른쪽 목록에서 바꿀 칸) */}
                    {isSelected && (
                      <span className="flex items-center gap-1 text-xs font-medium text-primary">
                        <img
                          src={swapIcon}
                          alt=""
                          width={13}
                          height={13}
                          className="dark:brightness-200"
                        />
                        변경
                      </span>
                    )}
                  </span>
                  <span className="text-base font-semibold">
                    {widgetTitle(slot, firstName)}
                  </span>
                  <span className="text-xs text-fg-sub">{meta.summary}</span>
                  <span className="mt-auto">
                    <SlotPreview kind={meta.preview} />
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
          {available.map((value) => {
            const meta = WIDGET_META[value];
            const isChecked = slots[selected] === value;
            return (
              <label
                key={value}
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
                  onChange={() => pick(value)}
                  className="size-4 shrink-0 accent-primary"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-px">
                  <span className="text-sm font-semibold">
                    {widgetTitle(value, firstName)}
                  </span>
                  <span className="text-xs text-fg-sub">
                    {meta.description}
                  </span>
                </span>
                <span className="shrink-0 rounded bg-secondary px-1.5 py-px text-[11px] font-medium text-fg-sub">
                  {meta.audience}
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
