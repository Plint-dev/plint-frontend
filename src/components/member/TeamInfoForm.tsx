import { useState } from 'react';
import type { FormEvent } from 'react';

import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import { useTeam, useUpdateTeam } from '@/features/team/hooks';
import { getErrorMessage } from '@/lib/apiError';

const MAX_NAME_LENGTH = 50;

interface TeamInfoFormProps {
  teamId: number;
}

// 15 팀 설정 · 팀 정보 (대표 관리자). 로고 파일 올리기는 서버 파일 저장소 준비 후
const TeamInfoForm = ({ teamId }: TeamInfoFormProps) => {
  const teamQuery = useTeam(teamId);
  const updateTeam = useUpdateTeam(teamId);
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  // 고치기 전에는 서버 값을 그대로 보여 줌
  const [draftName, setDraftName] = useState<string>();
  const [nameError, setNameError] = useState<string>();
  const [isRemoveLogoOpen, setIsRemoveLogoOpen] = useState(false);
  // 불러오지 못한 로고 주소 (첫 글자로 대신 보여 줌)
  const [brokenLogoUrl, setBrokenLogoUrl] = useState<string>();

  if (teamQuery.isPending) return null;
  if (teamQuery.isError) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {getErrorMessage(teamQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void teamQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  const team = teamQuery.data;
  const name = draftName ?? team.name;
  const trimmedName = name.trim();
  const isChanged = trimmedName !== team.name;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedName) {
      setNameError('팀 이름을 입력해 주세요.');
      return;
    }
    updateTeam.mutate(
      { name: trimmedName },
      {
        onSuccess: () => {
          // 저장하는 동안 더 고쳤으면 그 내용은 남김
          setDraftName((draft) =>
            draft?.trim() === trimmedName ? undefined : draft,
          );
          showToast({ message: '팀 이름을 바꿨어요' });
        },
        onError: showApiError,
      },
    );
  };

  const handleRemoveLogo = () => {
    setIsRemoveLogoOpen(false);
    updateTeam.mutate(
      { removeLogo: true },
      {
        onSuccess: () => showToast({ message: '로고를 지웠어요' }),
        onError: showApiError,
      },
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-labelledby="team-info-title"
      className="flex w-[680px] max-w-full flex-col gap-5 rounded-xl bg-subtle p-5"
    >
      <h2
        id="team-info-title"
        className="border-b border-line pb-3 text-[15px] leading-normal font-semibold"
      >
        팀 정보
      </h2>

      <div className="flex items-center gap-4">
        {team.logoUrl && team.logoUrl !== brokenLogoUrl ? (
          <img
            src={team.logoUrl}
            alt={`${team.name} 로고`}
            onError={() => setBrokenLogoUrl(team.logoUrl ?? undefined)}
            className="size-14 rounded-xl object-cover"
          />
        ) : (
          <Avatar
            name={team.name}
            // Avatar 기본 크기 · 모양을 덮어씀 (cn이 클래스를 합치지 않아 !로 우선)
            className="size-14! rounded-xl! text-lg! font-semibold"
          />
        )}
        <div className="flex flex-col gap-1 leading-normal">
          <span className="text-sm font-semibold">{team.name}</span>
          <span className="text-xs text-fg-sub">멤버 {team.memberCount}명</span>
        </div>
        {team.logoUrl && (
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            disabled={updateTeam.isPending}
            onClick={() => setIsRemoveLogoOpen(true)}
          >
            로고 지우기
          </Button>
        )}
      </div>

      <Input
        label="팀 이름"
        value={name}
        maxLength={MAX_NAME_LENGTH}
        error={nameError}
        hint={`${name.length}/${MAX_NAME_LENGTH}`}
        onChange={(event) => {
          setDraftName(event.target.value);
          setNameError(undefined);
        }}
      />

      <Button
        type="submit"
        className="self-start"
        disabled={!isChanged}
        isLoading={updateTeam.isPending}
      >
        저장
      </Button>

      <ConfirmDialog
        isOpen={isRemoveLogoOpen}
        type="danger"
        title="로고를 지울까요?"
        description="지금은 로고를 다시 올릴 수 없어요."
        confirmLabel="지우기"
        onConfirm={handleRemoveLogo}
        onCancel={() => setIsRemoveLogoOpen(false)}
      />
    </form>
  );
};

export default TeamInfoForm;
