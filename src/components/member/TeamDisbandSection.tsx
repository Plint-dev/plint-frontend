import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import useToast from '@/components/ui/useToast';
import { meQuery } from '@/features/auth/hooks';
import { teamKeys, useDisbandTeam } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { useTeamStore } from '@/store/teamStore';

interface TeamDisbandSectionProps {
  teamId: number;
  teamName: string;
}

const ERROR_MESSAGES = {
  TEAM_400_NAME_MISMATCH: '팀 이름이 일치하지 않아요.',
};

// 15 팀 설정 · 팀 정보 탭 맨 아래 팀 해체 (대표 관리자만). 해체 뒤 남은 팀으로, 없으면 첫 화면(온보딩)으로
const TeamDisbandSection = ({ teamId, teamName }: TeamDisbandSectionProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const disbandTeam = useDisbandTeam(teamId);
  const [isOpen, setIsOpen] = useState(false);
  const [typedName, setTypedName] = useState('');

  const isNameTyped = typedName.trim() === teamName.trim();

  const handleDisband = () =>
    disbandTeam.mutate(typedName.trim(), {
      onSuccess: () => {
        setIsOpen(false);
        // 팀 이름이 보통 '팀'으로 끝나서 이름은 넣지 않음
        showToast({ message: '팀을 해체했어요' });
        void navigate('/', { replace: true });
        // 팀 나가기와 같은 순서: 이동한 뒤 고른 팀을 비우고 내 정보를 새로 받음
        useTeamStore.getState().clearCurrentTeam();
        for (const queryKey of [
          teamKeys.members(teamId),
          teamKeys.invites(teamId),
          teamKeys.detail(teamId),
          teamKeys.projects(teamId),
        ]) {
          queryClient.removeQueries({ queryKey });
        }
        void queryClient.resetQueries({ queryKey: meQuery.queryKey });
      },
      onError: (error) => {
        if (!isApiError(error, 'TEAM_400_NAME_MISMATCH')) setIsOpen(false);
        showToast({
          type: 'error',
          message: getErrorMessage(error, ERROR_MESSAGES),
        });
      },
    });

  return (
    <>
      {/* 화면 오른쪽 맨 아래에 고정한 작은 글자 버튼 (팀 정보 탭에서만 보임) (자주 쓰지 않아 눈에 띄지 않게). 확인 창에서 팀 이름을 입력해야 해체 */}
      <div className="fixed right-8 bottom-6">
        <button
          type="button"
          onClick={() => {
            setTypedName('');
            setIsOpen(true);
          }}
          className="cursor-pointer text-[13px] leading-normal text-fg-muted underline-offset-2 hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          팀 해체하기
        </button>
      </div>

      <ConfirmDialog
        isOpen={isOpen}
        type="danger"
        title={`'${teamName}' 팀을 해체할까요?`}
        description="모든 멤버가 이 팀의 자료를 더 볼 수 없고, 보낸 초대와 팀원 모집 공고도 닫혀요. 해체하면 되돌릴 수 없어요."
        confirmLabel="해체"
        isConfirmDisabled={disbandTeam.isPending || !isNameTyped}
        onConfirm={handleDisband}
        onCancel={() => {
          if (!disbandTeam.isPending) setIsOpen(false);
        }}
      >
        <Input
          variant="dialog"
          label="확인을 위해 팀 이름을 똑같이 입력해 주세요"
          // 무엇을 써야 하는지 바로 보이게 팀 이름을 연하게 미리 보여 줌
          placeholder={teamName}
          value={typedName}
          autoComplete="off"
          onChange={(event) => setTypedName(event.target.value)}
        />
      </ConfirmDialog>
    </>
  );
};

export default TeamDisbandSection;
