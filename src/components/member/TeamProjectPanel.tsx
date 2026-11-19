import { useState } from 'react';
import { useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import CreateButton from '@/components/ui/CreateButton';
import Input from '@/components/ui/Input';
import useToast from '@/components/ui/useToast';
import { useManageProject, useProjectsWithHidden } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { cn } from '@/lib/cn';

import type { ProjectSummary } from '@/features/team/types';

interface TeamProjectPanelProps {
  teamId: number;
  // 프로젝트 추가 · 숨기기 · 삭제 (관리자 + 기획). 아니면 버튼 자리에 '-'
  canManage: boolean;
}

type Confirm = { action: 'HIDE' | 'DELETE'; project: ProjectSummary };

const TEXT_BUTTON_CLASS =
  'cursor-pointer text-[13px] leading-normal disabled:cursor-not-allowed disabled:opacity-50';

const ERROR_MESSAGES = {
  PROJECT_400_NAME_MISMATCH: '프로젝트 이름이 일치하지 않아요.',
  PROJECT_409_ALREADY_HIDDEN: '이미 숨긴 프로젝트예요.',
  PROJECT_409_NOT_HIDDEN: '이미 숨김을 해제한 프로젝트예요.',
  PROJECT_404_NOT_FOUND: '이미 삭제된 프로젝트예요.',
};

// 15 팀 설정 · 프로젝트 탭: 보이는 프로젝트 · 숨긴 프로젝트 목록, 추가 · 숨김 · 숨김 해제 · 삭제
const TeamProjectPanel = ({ teamId, canManage }: TeamProjectPanelProps) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const projectsQuery = useProjectsWithHidden(teamId);
  const manageProject = useManageProject(teamId);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [typedName, setTypedName] = useState('');
  const [busyId, setBusyId] = useState<number>();

  if (projectsQuery.isPending) return null;
  if (projectsQuery.isError) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm text-fg-sub">
          {getErrorMessage(projectsQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void projectsQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  const projects = projectsQuery.data;
  const visible = projects.filter((project) => !project.hidden);
  const hidden = projects.filter((project) => project.hidden);

  const run = (
    action: 'HIDE' | 'UNHIDE' | 'DELETE',
    project: ProjectSummary,
    name?: string,
  ) => {
    setBusyId(project.projectId);
    manageProject.mutate(
      { action, projectId: project.projectId, name },
      {
        onSuccess: () => {
          setConfirm(null);
          showToast({
            message:
              action === 'HIDE'
                ? `${project.name} 프로젝트를 숨겼어요`
                : action === 'UNHIDE'
                  ? `${project.name} 프로젝트의 숨김을 해제했어요`
                  : `${project.name} 프로젝트를 삭제했어요`,
          });
        },
        onError: (error) => {
          // 이름이 틀리면 창을 열어 둔 채 다시 입력
          if (!isApiError(error, 'PROJECT_400_NAME_MISMATCH')) setConfirm(null);
          showToast({
            type: 'error',
            message: getErrorMessage(error, ERROR_MESSAGES),
          });
        },
        onSettled: () => setBusyId(undefined),
      },
    );
  };

  const openConfirm = (next: Confirm) => {
    setTypedName('');
    setConfirm(next);
  };

  const renderTable = (items: ProjectSummary[], isHiddenList: boolean) => (
    <table className="w-full table-fixed text-[13px] leading-normal">
      <thead>
        <tr className="border-b border-line text-left text-xs text-fg-sub">
          <th scope="col" className="px-4 py-3 font-normal">
            이름
          </th>
          <th scope="col" className="w-[160px] py-3 font-normal">
            기획서 버전
          </th>
          <th scope="col" className="w-[200px] py-3 pr-4 text-right">
            <span className="sr-only">할 일</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((project) => {
          const isBusy = busyId === project.projectId;
          return (
            <tr key={project.projectId} className="border-b border-line">
              <td
                className={cn(
                  'truncate px-4 py-3',
                  isHiddenList && 'text-fg-sub',
                )}
              >
                {project.name}
              </td>
              <td className="py-3 text-fg-sub">
                {project.latestVersion ?? '—'}
              </td>
              <td className="py-3 pr-4">
                {canManage ? (
                  <span className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        isHiddenList
                          ? run('UNHIDE', project)
                          : openConfirm({ action: 'HIDE', project })
                      }
                      className={cn(
                        TEXT_BUTTON_CLASS,
                        'font-medium text-primary',
                      )}
                    >
                      {isHiddenList ? '숨김 해제' : '숨김'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openConfirm({ action: 'DELETE', project })}
                      className={cn(TEXT_BUTTON_CLASS, 'text-danger')}
                    >
                      삭제
                    </button>
                  </span>
                ) : (
                  <span className="block text-right text-fg-muted">-</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  const deletingName = confirm?.action === 'DELETE' ? confirm.project.name : '';
  const isNameTyped =
    deletingName !== '' && typedName.trim() === deletingName.trim();

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="project-title" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="project-title"
            className="text-[15px] leading-normal font-semibold"
          >
            프로젝트 <span className="text-fg-muted">{visible.length}</span>
          </h2>
          {canManage && (
            <CreateButton onClick={() => navigate('/documents/upload')}>
              프로젝트 추가
            </CreateButton>
          )}
        </div>
        {visible.length > 0 ? (
          renderTable(visible, false)
        ) : (
          <p className="rounded-xl bg-subtle px-6 py-10 text-center text-sm leading-normal text-fg-sub">
            {hidden.length > 0
              ? canManage
                ? '보이는 프로젝트가 없어요. 아래 숨긴 프로젝트를 숨김 해제할 수 있어요.'
                : '보이는 프로젝트가 없어요. 숨긴 프로젝트는 관리자 중 기획 직무가 숨김 해제할 수 있어요.'
              : canManage
                ? '아직 프로젝트가 없어요. 기획서를 올리면 프로젝트가 만들어져요.'
                : '아직 프로젝트가 없어요. 관리자가 기획서를 올리면 시작할 수 있어요.'}
          </p>
        )}
      </section>

      {hidden.length > 0 && (
        <section
          aria-labelledby="hidden-project-title"
          className="flex flex-col gap-2"
        >
          <h2
            id="hidden-project-title"
            className="text-[15px] leading-normal font-semibold"
          >
            숨긴 프로젝트 <span className="text-fg-muted">{hidden.length}</span>
          </h2>
          <p className="text-xs leading-normal text-fg-sub">
            상단 바에 안 보이고, 숨김 해제하면 다시 쓸 수 있어요.
          </p>
          {renderTable(hidden, true)}
        </section>
      )}

      <ConfirmDialog
        isOpen={confirm?.action === 'HIDE'}
        title="프로젝트를 숨길까요?"
        description="상단 바에 안 보이고, 숨김 해제하면 다시 쓸 수 있어요."
        target={confirm?.project.name}
        confirmLabel="숨김"
        isConfirmDisabled={manageProject.isPending}
        onConfirm={() => confirm && run('HIDE', confirm.project)}
        onCancel={() => {
          if (!manageProject.isPending) setConfirm(null);
        }}
      />

      <ConfirmDialog
        isOpen={confirm?.action === 'DELETE'}
        type="danger"
        title="프로젝트를 삭제할까요?"
        description="삭제하면 되돌릴 수 없어요. 이 프로젝트의 기획서 · 요구사항 · 이슈 · 태스크를 더 볼 수 없어요."
        confirmLabel="삭제"
        isConfirmDisabled={manageProject.isPending || !isNameTyped}
        onConfirm={() =>
          confirm && run('DELETE', confirm.project, typedName.trim())
        }
        onCancel={() => {
          if (!manageProject.isPending) setConfirm(null);
        }}
      >
        <Input
          variant="dialog"
          label="확인을 위해 프로젝트 이름을 똑같이 입력해 주세요"
          // 무엇을 써야 하는지 바로 보이게 프로젝트 이름을 연하게 미리 보여 줌
          placeholder={deletingName}
          value={typedName}
          autoComplete="off"
          onChange={(event) => setTypedName(event.target.value)}
        />
      </ConfirmDialog>
    </div>
  );
};

export default TeamProjectPanel;
