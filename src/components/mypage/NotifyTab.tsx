import { useState } from 'react';

import { InfoList, InfoRow, MySection } from '@/components/mypage/MySection';
import { useMember } from '@/features/auth/member';
import { JOB } from '@/types/code';

import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import Switch from '@/components/ui/Switch';
import useToast from '@/components/ui/useToast';
import {
  NOTIFY_GROUP_LABEL,
  NOTIFY_TYPE_LABEL,
} from '@/components/member/teamNotifyLabels';
import {
  useNotificationSettings,
  useSaveNotificationSettings,
} from '@/features/team/hooks';
import { MAX_DIGEST_TIMES } from '@/features/team/types';
import { getErrorMessage, isApiError } from '@/lib/apiError';

import type {
  NotificationSettingItem,
  NotificationSettings,
  NotifyGroup,
  NotifyMode,
} from '@/features/team/types';

// 30분 단위 시각 (00:00 ~ 23:30)
const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const value = `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`;
  return { value, label: value };
});

// 방해 금지가 꺼져 있을 때 켜면 처음 보여 줄 시간
const DEFAULT_DND = { start: '22:00', end: '08:00' };

// 메뉴에서 뺀 팀 앱 피드백 기능의 알림이라 보여 주지 않음 (값은 그대로 둠)
const HIDDEN_GROUPS: NotifyGroup[] = ['FEEDBACK'];

// 켜면 바로 보내는 알림 (급한 것). 나머지는 켜면 요약 메일로 모아 보냄 (서버 기본값과 같음)
const INSTANT_TYPES = [
  'ISSUE_ASSIGNED',
  'DEADLINE_SOON',
  'OPINION_REQUESTED',
  'DECISION_DONE',
  'TASK_ASSIGNED',
  'TASK_UNBLOCKED',
  'ADMIN_CHANGED',
  'OWNER_TRANSFERRED',
  'INTERVIEW_SELECTED',
];

const onModeOf = (type: string): NotifyMode =>
  INSTANT_TYPES.includes(type) ? 'INSTANT' : 'DIGEST';

// 두 칸씩 나란히 놓는 순서 (알림 수가 비슷한 묶음끼리)
const PAIR_ORDER: NotifyGroup[] = [
  'ISSUE',
  'TASK',
  'DOCUMENT',
  'TEAM',
  'RECRUIT',
  'FEEDBACK',
];

// 받을 일이 있는 사람에게만 보이는 알림 (여러 팀 중 한 곳이라도 해당하면 보임)
const OWNER_ONLY_TYPES = [
  'NEW_APPLICANT',
  'INTERVIEW_SELECTED',
  'INVITE_EXPIRED',
];
const PLANNER_ONLY_TYPES = ['VERSION_CHECK_NEEDED'];

type Dnd = { isOn: boolean; start: string; end: string };

// HH:mm이 방해 금지 [시작, 끝) 안인지. 자정을 넘기면(22:00 ~ 08:00) 시작 이후이거나 끝 이전
const isInDnd = (time: string, start: string, end: string) =>
  start < end ? time >= start && time < end : time >= start || time < end;

const parseSnapshot = (value: string) =>
  JSON.parse(value) as {
    modes: Record<string, NotifyMode>;
    digestTimes: string[];
    dnd: Dnd;
  };

// 바뀐 게 있는지 비교하려고 폼 값을 글자로
const snapshot = (
  items: NotificationSettingItem[],
  digestTimes: string[],
  dnd: Dnd,
) =>
  JSON.stringify({
    modes: Object.fromEntries(items.map((item) => [item.type, item.mode])),
    digestTimes,
    dnd,
  });

const SAVE_ERROR_MESSAGES = {
  COMMON_500_INTERNAL_ERROR:
    '알림 설정 저장 중 오류가 발생했습니다. 다시 시도해 주세요.',
};

// 마이페이지 · 알림. 내 설정이 모든 팀에 적용 (예전 팀 설정 · 알림)
const NotifyTab = () => {
  const settingsQuery = useNotificationSettings();

  if (settingsQuery.isPending) return null;
  // 받아 둔 값이 있으면 다시 받기에 실패해도 폼을 그대로 둠
  if (settingsQuery.isError && !settingsQuery.data) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {getErrorMessage(settingsQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void settingsQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  return <NotifyForm saved={settingsQuery.data} />;
};

interface NotifyFormProps {
  saved: NotificationSettings;
}

// 처음 받은 값으로 폼을 채우고, 저장 뒤 다시 받아도 고치던 값을 덮지 않음
const NotifyForm = ({ saved }: NotifyFormProps) => {
  const { showToast } = useToast();
  const saveSettings = useSaveNotificationSettings();
  const [items, setItems] = useState(saved.items);
  const [digestTimes, setDigestTimesState] = useState(saved.digestTimes);
  const [dnd, setDnd] = useState({
    isOn: saved.dnd.enabled,
    start: saved.dnd.start ?? DEFAULT_DND.start,
    end: saved.dnd.end ?? DEFAULT_DND.end,
  });
  const [timeError, setTimeError] = useState<string>();
  const { me } = useMember();
  // 마지막으로 저장한 값 (바뀐 게 있는지 · 취소할 때 씀)
  const [baseline, setBaseline] = useState(() =>
    snapshot(saved.items, saved.digestTimes, {
      isOn: saved.dnd.enabled,
      start: saved.dnd.start ?? DEFAULT_DND.start,
      end: saved.dnd.end ?? DEFAULT_DND.end,
    }),
  );
  const current = snapshot(items, digestTimes, dnd);
  const isDirty = current !== baseline;

  const reset = () => {
    const before = parseSnapshot(baseline);
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        mode: before.modes[item.type] ?? item.mode,
      })),
    );
    setDigestTimesState(before.digestTimes);
    setDnd(before.dnd);
    setTimeError(undefined);
  };

  const usesDigest = items.some((item) => item.mode === 'DIGEST');
  // 요약 메일 시간이 방해 금지 시간 안이면 저장 못 함 (서버도 같은 검사)
  const hasDndConflict =
    dnd.isOn && digestTimes.some((time) => isInDnd(time, dnd.start, dnd.end));
  const DND_CONFLICT_MESSAGE = '방해 금지 시간에 요약 메일 시간이 있어요.';

  // 서버 순서 그대로 묶음별로 나눔
  const groups = items.reduce<
    { group: NotifyGroup; items: NotificationSettingItem[] }[]
  >((acc, item) => {
    const last = acc.at(-1);
    if (last?.group === item.group) last.items.push(item);
    else acc.push({ group: item.group, items: [item] });
    return acc;
  }, []);

  const setMode = (type: string, mode: NotifyMode) => {
    setItems((prev) =>
      prev.map((item) =>
        // 고정 항목(내가 담당자인 이슈)은 바꾸지 않음
        item.type === type && !item.locked ? { ...item, mode } : item,
      ),
    );
    setTimeError(undefined);
  };

  const setDigestTimes = (next: string[]) => {
    setDigestTimesState(next);
    setTimeError(undefined);
  };

  const changeDigestTime = (index: number, value: string) => {
    if (digestTimes.some((time, i) => i !== index && time === value)) {
      setTimeError('이미 설정된 시간입니다.');
      return;
    }
    setDigestTimes(digestTimes.map((time, i) => (i === index ? value : time)));
  };

  // 고른 시간을 넣고 시간 순으로
  const addDigestTime = (value: string) => {
    if (digestTimes.length >= MAX_DIGEST_TIMES) {
      setTimeError('요약 메일 시간은 최대 3개까지 설정할 수 있습니다.');
      return;
    }
    if (digestTimes.includes(value)) {
      setTimeError('이미 설정된 시간입니다.');
      return;
    }
    setDigestTimes([...digestTimes, value].sort());
  };

  const handleSave = () => {
    if (usesDigest && digestTimes.length === 0) {
      setTimeError('요약 메일 받을 시간을 최소 1개 이상 설정해 주세요.');
      return;
    }
    if (hasDndConflict) {
      setTimeError(DND_CONFLICT_MESSAGE);
      return;
    }
    if (dnd.isOn && dnd.start === dnd.end) {
      setTimeError('방해 금지 시작 · 끝 시간이 같습니다.');
      return;
    }
    saveSettings.mutate(
      {
        items: items
          .filter((item) => !item.locked)
          .map(({ type, mode }) => ({ type, mode })),
        // 요약을 안 쓰면서 시간을 다 지웠으면 서버 값을 그대로 둠 (서버는 1개 이상만 받음)
        digestTimes: digestTimes.length > 0 ? digestTimes : undefined,
        dnd: dnd.isOn
          ? { enabled: true, start: dnd.start, end: dnd.end }
          : { enabled: false },
      },
      {
        onSuccess: () => {
          setBaseline(current);
          showToast({ message: '알림 설정을 저장했어요' });
        },
        onError: (error) => {
          // 시간 검사 실패는 시간 칸 아래에
          if (isApiError(error, 'COMMON_400_VALIDATION')) {
            setTimeError(getErrorMessage(error));
            return;
          }
          if (isApiError(error, 'COMMON_403_FORBIDDEN')) return;
          showToast({
            type: 'error',
            message: getErrorMessage(error, SAVE_ERROR_MESSAGES),
          });
        },
      },
    );
  };

  const activeTeams = me.teams.filter((team) => team.status === 'ACTIVE');
  const isOwnerSomewhere = activeTeams.some((team) => team.isOwner);
  const isPlannerSomewhere = activeTeams.some((team) =>
    team.jobs.includes(JOB.PLANNER),
  );
  const canSee = (type: string) =>
    (!OWNER_ONLY_TYPES.includes(type) || isOwnerSomewhere) &&
    (!PLANNER_ONLY_TYPES.includes(type) || isPlannerSomewhere);
  const visibleGroups = [...groups]
    // 나란히 놓일 때 높이가 비슷하게 짝지음 (이슈 · 태스크 / 기획서 · 팀 / 팀원 모집)
    .sort((a, b) => PAIR_ORDER.indexOf(a.group) - PAIR_ORDER.indexOf(b.group))
    .filter((group) => !HIDDEN_GROUPS.includes(group.group))
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canSee(item.type)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="flex flex-col gap-9 pb-4">
      {/* 넓은 화면에서는 두 칸씩 나란히 (줄마다 위를 맞추고 상자는 늘리지 않음) */}
      <div className="grid items-start gap-x-6 gap-y-9 lg:grid-cols-2">
        {visibleGroups.map((group) => (
          <div key={group.group}>
            <MySection title={NOTIFY_GROUP_LABEL[group.group]}>
              <InfoList>
                {group.items.map((item) => {
                  const label = NOTIFY_TYPE_LABEL[item.type] ?? item.type;
                  const isOn = item.mode !== 'OFF';
                  return (
                    <div
                      key={item.type}
                      className="flex min-h-[52px] items-center gap-4 border-frame-line px-5 py-2.5 text-sm leading-normal [&:not(:first-child)]:border-t"
                    >
                      <span className="min-w-0 flex-1">{label}</span>
                      {item.locked ? (
                        <span className="text-[13px] text-fg-sub">
                          항상 받음
                        </span>
                      ) : (
                        <>
                          {isOn && item.mode === 'INSTANT' && (
                            <span className="text-xs text-fg-sub">즉시</span>
                          )}
                          <Switch
                            label={`${label} 알림`}
                            checked={isOn}
                            onChange={(next) =>
                              setMode(
                                item.type,
                                next ? onModeOf(item.type) : 'OFF',
                              )
                            }
                          />
                        </>
                      )}
                    </div>
                  );
                })}
              </InfoList>
            </MySection>
          </div>
        ))}
      </div>

      <MySection title="받는 시간">
        <InfoList>
          <InfoRow label="요약 메일">
            <div className="flex flex-wrap items-center gap-2">
              {digestTimes.map((time, index) => (
                <span
                  key={time}
                  className="flex items-center gap-1 rounded-lg border border-frame-line bg-surface pr-2"
                >
                  <Select
                    aria-label={`요약 메일 시간 ${index + 1}`}
                    value={time}
                    options={TIME_OPTIONS}
                    onChange={(event) =>
                      changeDigestTime(index, event.target.value)
                    }
                  />
                  <button
                    type="button"
                    aria-label={`${time} 지우기`}
                    onClick={() =>
                      setDigestTimes(digestTimes.filter((_, i) => i !== index))
                    }
                    className="cursor-pointer text-xs text-fg-muted hover:text-fg"
                  >
                    ✕
                  </button>
                </span>
              ))}
              {digestTimes.length < MAX_DIGEST_TIMES && (
                // 넣을 시간을 직접 고름 (기기 기본 선택 목록, 고르면 바로 추가)
                <select
                  aria-label="요약 메일 시간 추가"
                  value=""
                  onChange={(event) => addDigestTime(event.target.value)}
                  className="shrink-0 cursor-pointer appearance-none rounded-lg border border-frame-line bg-surface px-3.5 py-2 text-[13px] leading-normal font-medium text-fg hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <option value="" disabled hidden>
                    + 시간 추가
                  </option>
                  {TIME_OPTIONS.filter(
                    (option) => !digestTimes.includes(option.value),
                  ).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </InfoRow>
          <InfoRow label="방해 금지">
            <div className="flex items-center gap-2">
              <Switch
                label="방해 금지 시간"
                checked={dnd.isOn}
                onChange={(isOn) => {
                  setDnd({ ...dnd, isOn });
                  setTimeError(undefined);
                }}
              />
              {dnd.isOn && (
                <>
                  <Select
                    aria-label="방해 금지 시작"
                    value={dnd.start}
                    options={TIME_OPTIONS}
                    onChange={(event) => {
                      setDnd({ ...dnd, start: event.target.value });
                      setTimeError(undefined);
                    }}
                  />
                  <span aria-hidden="true" className="text-fg-muted">
                    ~
                  </span>
                  <Select
                    aria-label="방해 금지 끝"
                    value={dnd.end}
                    options={TIME_OPTIONS}
                    onChange={(event) => {
                      setDnd({ ...dnd, end: event.target.value });
                      setTimeError(undefined);
                    }}
                  />
                </>
              )}
            </div>
          </InfoRow>
        </InfoList>
        {(timeError ?? (hasDndConflict ? DND_CONFLICT_MESSAGE : undefined)) && (
          <p role="alert" className="text-xs leading-normal text-danger">
            {timeError ?? DND_CONFLICT_MESSAGE}
          </p>
        )}
      </MySection>

      {/* 바꾼 게 있으면 화면 아래에 붙어 따라옴 */}
      {isDirty && (
        <div className="sticky bottom-6 flex items-center justify-between gap-4 rounded-xl border border-frame-line bg-surface px-5 py-3 shadow-menu">
          <span className="text-sm leading-normal">바뀐 내용이 있어요</span>
          <span className="flex gap-2">
            <Button variant="secondary" onClick={reset}>
              취소
            </Button>
            <Button
              isLoading={saveSettings.isPending}
              disabled={hasDndConflict}
              onClick={handleSave}
            >
              저장
            </Button>
          </span>
        </div>
      )}
    </div>
  );
};

export default NotifyTab;
