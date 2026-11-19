import { useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import { useProjectsWithHidden } from '@/features/team/hooks';

interface HiddenProjectNoticeProps {
  teamId: number;
  // 팀 설정(관리자)에서 숨김 해제할 수 있을 때만 바로가기
  canOpenSettings: boolean;
}

// 보이는 프로젝트는 없는데 숨긴 프로젝트만 있을 때 홈 맨 위 안내
const HiddenProjectNotice = ({
  teamId,
  canOpenSettings,
}: HiddenProjectNoticeProps) => {
  const navigate = useNavigate();
  const hiddenCount = (useProjectsWithHidden(teamId).data ?? []).filter(
    (project) => project.hidden,
  ).length;

  if (hiddenCount === 0) return null;
  return (
    <div className="flex items-center gap-4 rounded-xl bg-subtle py-2.5 pr-2.5 pl-4 text-[13px] leading-normal">
      <p className="flex-1">
        보이는 프로젝트는 없고, 숨긴 프로젝트가 {hiddenCount}개 있어요
      </p>
      {canOpenSettings && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate('/settings?tab=projects')}
        >
          팀 설정에서 보기
        </Button>
      )}
    </div>
  );
};

export default HiddenProjectNotice;
