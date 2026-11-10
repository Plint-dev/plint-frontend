import { useState } from 'react';

import TeamInfoForm from '@/components/member/TeamInfoForm';
import Button from '@/components/ui/Button';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Select from '@/components/ui/Select';
import Switch from '@/components/ui/Switch';
import Tabs from '@/components/ui/Tabs';
import useToast from '@/components/ui/useToast';
import { useMember } from '@/features/auth/member';
import { MAX_DIGEST_TIMES, MOCK_TEAM_NOTIFY } from '@/mocks/teamSetting';

import type { NotifyMode, TeamNotifySettings } from '@/mocks/teamSetting';

type SettingTab = 'INFO' | 'NOTIFY';

const TABS: { value: SettingTab; label: string }[] = [
  { value: 'INFO', label: '팀 정보' },
  { value: 'NOTIFY', label: '알림' },
];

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

// 15c 팀 설정 · 팀 정보 · 알림 (대표 관리자)
const TeamSettingPage = () => {
  const { team } = useMember();
  const { showToast } = useToast();
  const [tab, setTab] = useState<SettingTab>('INFO');
  // TODO: #40 팀 알림 설정 API 연결 (백엔드 #48 머지 후)
  const [settings, setSettings] = useState<TeamNotifySettings>(() =>
    structuredClone(MOCK_TEAM_NOTIFY),
  );
  const [timeError, setTimeError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  const usesDigest = settings.groups.some((group) =>
    group.items.some((item) => item.mode === 'DIGEST'),
  );

  const setMode = (key: string, mode: NotifyMode) => {
    setSettings({
      ...settings,
      groups: settings.groups.map((group) => ({
        ...group,
        items: group.items.map((item) =>
          // 고정 항목(내가 담당자인 이슈)은 바꾸지 않음
          item.key === key && !item.isLocked ? { ...item, mode } : item,
        ),
      })),
    });
    setTimeError(undefined);
  };

  const setDigestTimes = (digestTimes: string[]) => {
    setSettings({ ...settings, digestTimes });
    setTimeError(undefined);
  };

  const changeDigestTime = (index: number, value: string) => {
    if (settings.digestTimes.some((time, i) => i !== index && time === value)) {
      setTimeError('이미 설정된 시간입니다.');
      return;
    }
    setDigestTimes(
      settings.digestTimes.map((time, i) => (i === index ? value : time)),
    );
  };

  const addDigestTime = () => {
    if (settings.digestTimes.length >= MAX_DIGEST_TIMES) {
      setTimeError('요약 메일 시간은 최대 3개까지 설정할 수 있습니다.');
      return;
    }
    const next = TIME_OPTIONS.find(
      (option) =>
        option.value >= '12:00' && !settings.digestTimes.includes(option.value),
    );
    if (next) setDigestTimes([...settings.digestTimes, next.value].sort());
  };

  const handleSave = () => {
    if (usesDigest && settings.digestTimes.length === 0) {
      setTimeError('요약 메일 받을 시간을 최소 1개 이상 설정해 주세요.');
      return;
    }
    // TODO: 저장 API 연결. 실패(500)면 "알림 설정 저장 중 오류가 발생했습니다. 다시 시도해 주세요." 토스트, 화면 값 유지
    setIsSaving(true);
    showToast({ message: '알림 설정을 저장했어요' });
    setIsSaving(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
        팀 설정
      </h1>

      <Tabs
        label="팀 설정"
        items={TABS}
        value={tab}
        onChange={(value) => setTab(value as SettingTab)}
      />

      {/* 팀을 바꾸면 쓰던 이름이 다른 팀에 저장되지 않게 새로 그림 */}
      {tab === 'INFO' && (
        <div role="tabpanel" aria-label="팀 정보">
          <TeamInfoForm key={team.teamId} teamId={team.teamId} />
        </div>
      )}

      {tab === 'NOTIFY' && (
        <div role="tabpanel" aria-label="알림" className="flex flex-col gap-6">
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

            {settings.groups.map((group) => (
              <div key={group.label} className="flex flex-col gap-1 pt-4">
                <h3 className="pb-1 text-xs leading-normal text-fg-sub">
                  {group.label}
                </h3>
                {group.items.map((item) => (
                  <div
                    key={item.key}
                    className="flex h-9 items-center justify-between gap-3"
                  >
                    <span className="text-sm leading-normal">{item.label}</span>
                    <span className="flex items-center gap-2">
                      {item.isLocked && (
                        <span title="항상 바로 메일로 받아요">
                          <LockIcon />
                        </span>
                      )}
                      <SegmentedControl
                        label={`${item.label} 알림`}
                        options={MODE_OPTIONS}
                        value={item.mode}
                        onChange={(mode) => setMode(item.key, mode)}
                        size="sm"
                        disabled={item.isLocked}
                      />
                    </span>
                  </div>
                ))}
              </div>
            ))}

            <div className="flex flex-col gap-2 pt-4">
              <div className="flex min-h-9 items-center justify-between gap-3">
                <span className="text-sm leading-normal">
                  요약 메일 받을 시간
                </span>
                <span className="flex flex-wrap items-center justify-end gap-2">
                  {settings.digestTimes.map((time, index) => (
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
                          setDigestTimes(
                            settings.digestTimes.filter((_, i) => i !== index),
                          )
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
                    disabled={settings.digestTimes.length >= MAX_DIGEST_TIMES}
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
                    checked={settings.quietHours.isOn}
                    onChange={(isOn) =>
                      setSettings({
                        ...settings,
                        quietHours: { ...settings.quietHours, isOn },
                      })
                    }
                  />
                  <Select
                    aria-label="방해 금지 시작"
                    value={settings.quietHours.start}
                    options={TIME_OPTIONS}
                    disabled={!settings.quietHours.isOn}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        quietHours: {
                          ...settings.quietHours,
                          start: event.target.value,
                        },
                      })
                    }
                  />
                  <span aria-hidden="true" className="text-fg-muted">
                    ~
                  </span>
                  <Select
                    aria-label="방해 금지 끝"
                    value={settings.quietHours.end}
                    options={TIME_OPTIONS}
                    disabled={!settings.quietHours.isOn}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        quietHours: {
                          ...settings.quietHours,
                          end: event.target.value,
                        },
                      })
                    }
                  />
                </span>
              </div>
              {settings.quietHours.isOn && (
                <p className="text-right text-xs leading-normal text-fg-muted">
                  이 시간에 생긴 메일은 끝나는 시각에 한 번에 보내요
                </p>
              )}
            </div>
          </section>

          <Button
            size="lg"
            className="self-start"
            isLoading={isSaving}
            onClick={handleSave}
          >
            저장
          </Button>
        </div>
      )}
    </div>
  );
};

export default TeamSettingPage;
