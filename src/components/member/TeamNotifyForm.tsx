import { useState } from 'react';

import Button from '@/components/ui/Button';
import SegmentedControl from '@/components/ui/SegmentedControl';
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

const MODE_OPTIONS: { value: NotifyMode; label: string }[] = [
  { value: 'INSTANT', label: '즉시' },
  { value: 'DIGEST', label: '요약' },
  { value: 'OFF', label: '끄기' },
];

// 30분 단위 시각 (00:00 ~ 23:30)
const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const value = `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`;
  return { value, label: value };
});

// 방해 금지가 꺼져 있을 때 켜면 처음 보여 줄 시간
const DEFAULT_DND = { start: '22:00', end: '08:00' };

const SAVE_ERROR_MESSAGES = {
  COMMON_500_INTERNAL_ERROR:
    '알림 설정 저장 중 오류가 발생했습니다. 다시 시도해 주세요.',
};

const LockIcon = () => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 14 14"
    fill="none"
    className="text-fg-muted"
  >
    <rect
      x="2.5"
      y="6"
      width="9"
      height="6"
      rx="1"
      stroke="currentColor"
      strokeWidth="1.1"
    />
    <path
      d="M4.5 6V4.5a2.5 2.5 0 015 0V6"
      stroke="currentColor"
      strokeWidth="1.1"
    />
  </svg>
);

interface TeamNotifyFormProps {
  teamId: number;
}

// 15c 팀 설정 · 알림 (관리자)
const TeamNotifyForm = ({ teamId }: TeamNotifyFormProps) => {
  const settingsQuery = useNotificationSettings(teamId);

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

  return <NotifyForm teamId={teamId} saved={settingsQuery.data} />;
};

interface NotifyFormProps {
  teamId: number;
  saved: NotificationSettings;
}

// 처음 받은 값으로 폼을 채우고, 저장 뒤 다시 받아도 고치던 값을 덮지 않음
const NotifyForm = ({ teamId, saved }: NotifyFormProps) => {
  const { showToast } = useToast();
  const saveSettings = useSaveNotificationSettings(teamId);
  const [items, setItems] = useState(saved.items);
  const [digestTimes, setDigestTimesState] = useState(saved.digestTimes);
  const [dnd, setDnd] = useState({
    isOn: saved.dnd.enabled,
    start: saved.dnd.start ?? DEFAULT_DND.start,
    end: saved.dnd.end ?? DEFAULT_DND.end,
  });
  const [timeError, setTimeError] = useState<string>();

  const usesDigest = items.some((item) => item.mode === 'DIGEST');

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

  const addDigestTime = () => {
    if (digestTimes.length >= MAX_DIGEST_TIMES) {
      setTimeError('요약 메일 시간은 최대 3개까지 설정할 수 있습니다.');
      return;
    }
    const next = TIME_OPTIONS.find(
      (option) =>
        option.value >= '12:00' && !digestTimes.includes(option.value),
    );
    if (next) setDigestTimes([...digestTimes, next.value].sort());
  };

  const handleSave = () => {
    if (usesDigest && digestTimes.length === 0) {
      setTimeError('요약 메일 받을 시간을 최소 1개 이상 설정해 주세요.');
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
        onSuccess: () => showToast({ message: '알림 설정을 저장했어요' }),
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

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="mail-notify-title"
        className="flex w-[680px] max-w-full flex-col rounded-xl bg-subtle px-5 pt-5 pb-5"
      >
        <h2
          id="mail-notify-title"
          className="border-b border-line pb-3 text-[15px] leading-normal font-semibold"
        >
          메일 알림
        </h2>

        {groups.map((group) => (
          <div key={group.group} className="flex flex-col gap-1 pt-4">
            <h3 className="pb-1 text-xs leading-normal text-fg-sub">
              {NOTIFY_GROUP_LABEL[group.group]}
            </h3>
            {group.items.map((item) => {
              const label = NOTIFY_TYPE_LABEL[item.type] ?? item.type;
              return (
                <div
                  key={item.type}
                  className="flex h-9 items-center justify-between gap-3"
                >
                  <span className="text-sm leading-normal">{label}</span>
                  <span className="flex items-center gap-2">
                    {item.locked && (
                      <span title="항상 바로 메일로 받아요">
                        <LockIcon />
                      </span>
                    )}
                    <SegmentedControl
                      label={`${label} 알림`}
                      options={MODE_OPTIONS}
                      value={item.mode}
                      onChange={(mode) => setMode(item.type, mode)}
                      size="sm"
                      disabled={item.locked}
                    />
                  </span>
                </div>
              );
            })}
          </div>
        ))}

        <div className="flex flex-col gap-2 pt-4">
          <div className="flex min-h-9 items-center justify-between gap-3">
            <span className="text-sm leading-normal">요약 메일 받을 시간</span>
            <span className="flex flex-wrap items-center justify-end gap-2">
              {digestTimes.map((time, index) => (
                <span
                  key={time}
                  className="flex items-center gap-1 rounded-lg bg-secondary pr-2"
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
              <Button
                variant="outline"
                size="sm"
                aria-label="요약 메일 시간 추가"
                disabled={digestTimes.length >= MAX_DIGEST_TIMES}
                onClick={addDigestTime}
              >
                +
              </Button>
            </span>
          </div>
          {timeError && (
            <p
              role="alert"
              className="text-right text-xs leading-normal text-danger"
            >
              {timeError}
            </p>
          )}

          <div className="flex h-9 items-center justify-between gap-3">
            <span className="text-sm leading-normal">방해 금지 시간</span>
            <span className="flex items-center gap-2">
              <Switch
                label="방해 금지 시간"
                checked={dnd.isOn}
                onChange={(isOn) => {
                  setDnd({ ...dnd, isOn });
                  setTimeError(undefined);
                }}
              />
              <Select
                aria-label="방해 금지 시작"
                value={dnd.start}
                options={TIME_OPTIONS}
                disabled={!dnd.isOn}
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
                disabled={!dnd.isOn}
                onChange={(event) => {
                  setDnd({ ...dnd, end: event.target.value });
                  setTimeError(undefined);
                }}
              />
            </span>
          </div>
          {dnd.isOn && (
            <p className="text-right text-xs leading-normal text-fg-muted">
              이 시간에 생긴 메일은 끝나는 시각에 한 번에 보내요
            </p>
          )}
        </div>
      </section>

      <Button
        size="lg"
        className="self-start"
        isLoading={saveSettings.isPending}
        onClick={handleSave}
      >
        저장
      </Button>
    </div>
  );
};

export default TeamNotifyForm;
