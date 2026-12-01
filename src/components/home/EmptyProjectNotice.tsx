import { useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import { documentUploadPath } from '@/lib/documentUploadPath';

import type { ProjectSummary } from '@/features/team/types';

interface EmptyProjectNoticeProps {
  project: ProjectSummary;
  // 기획서를 올릴 수 있을 때만 버튼 (관리자 + 기획)
  canUpload: boolean;
}

// 기획서 없이 만든 프로젝트의 홈 위 안내
const EmptyProjectNotice = ({
  project,
  canUpload,
}: EmptyProjectNoticeProps) => {
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-3 rounded-xl bg-subtle px-5 py-3.5 leading-normal">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-semibold">아직 기획서가 없어요</p>
        <p className="text-[13px] text-fg-sub">
          {canUpload
            ? '기획서를 올리면 AI가 요구사항을 뽑고 서로 맞지 않는 문장을 찾아 드려요.'
            : '기획서가 올라오면 요구사항과 태스크를 볼 수 있어요.'}
        </p>
      </div>
      {canUpload && (
        <Button size="sm" onClick={() => navigate(documentUploadPath(project))}>
          기획서 올리기
        </Button>
      )}
    </div>
  );
};

export default EmptyProjectNotice;
