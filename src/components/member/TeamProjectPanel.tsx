import { useEffect, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import CreateButton from '@/components/ui/CreateButton';
import Input from '@/components/ui/Input';
import SaveBar from '@/components/ui/SaveBar';
import useToast from '@/components/ui/useToast';
import { useManageProject, useProjectsWithHidden } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { cn } from '@/lib/cn';

import type { ProjectSummary } from '@/features/team/types';

interface TeamProjectPanelProps {
  teamId: number;
  // 프로젝트 추가 · 이름 변경 · 숨기기 · 삭제 (관리자 + 기획). 아니면 버튼 자리에 '-'
  canManage: boolean;
}

type Confirm = { action: 'HIDE' | 'DELETE'; project: ProjectSummary };

const NAME_MAX_LENGTH = 100;

// 밑줄 있는 연필: 글자(이름) 수정
const PencilIcon = () => (
  <svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
  >
    <path
      d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// 같은 팀 이름 비교: 앞뒤 공백 · 대소문자 무시 (서버와 같은 기준)
const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

const TEXT_BUTTON_CLASS =
  'cursor-pointer text-[13px] leading-normal disabled:cursor-not-allowed disabled:opacity-50';

const ERROR_MESSAGES = {
  PROJECT_400_NAME_MISMATCH: '프로젝트 이름이 일치하지 않아요.',
  PROJECT_409_NAME_DUPLICATED: '이미 있는 프로젝트 이름이에요.',
  PROJECT_409_ALREADY_HIDDEN: '이미 숨긴 프로젝트예요.',
  PROJECT_409_NOT_HIDDEN: '이미 숨김을 해제한 프로젝트예요.',
  PROJECT_404_NOT_FOUND: '이미 삭제된 프로젝트예요.',
};

// 15 프로젝트 관리: 보이는 프로젝트 · 숨긴 프로젝트 목록, 추가 · 이름 변경 · 숨김 · 숨김 해제 · 삭제
// 이름 변경은 '관리'를 누르면 이름 옆 연필이 나오고, 바꾼 이름을 모아 두었다가 아래 저장 바에서 한 번에 저장
const TeamProjectPanel = ({ teamId, canManage }: TeamProjectPanelProps) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const projectsQuery = useProjectsWithHidden(teamId);
  const manageProject = useManageProject(teamId);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [typedName, setTypedName] = useState('');
  const [busyId, setBusyId] = useState<number>();
  const [isEditing, setIsEditing] = useState(false);
  // 고치는 중인 이름 (연필을 누른 프로젝트만)
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  // 서버가 같은 이름이라고 막은 이름 (목록이 늦게 와도 칸에 바로 표시)
  const [takenNames, setTakenNames] = useState<Record<number, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const projectList = projectsQuery.data ?? [];
  const changedIds = projectList
    .filter(
      (project) =>
        drafts[project.projectId] !== undefined &&
        drafts[project.projectId].trim() !== project.name,
    )
    .map((project) => project.projectId);
  const hasChanges = changedIds.length > 0;

  // 저장하지 않고 다른 화면으로 가면 확인
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasChanges]);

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

  // 저장 전 모습의 이름 (고치는 중이면 그 이름)
  const draftName = (project: ProjectSummary) =>
    drafts[project.projectId]?.trim() ?? project.name;

  const nameError = (project: ProjectSummary) => {
    const name = drafts[project.projectId]?.trim();
    if (name === undefined) return undefined;
    if (name === '') return '프로젝트 이름을 써 주세요.';
    if (name.length > NAME_MAX_LENGTH)
      return `${NAME_MAX_LENGTH}자까지 쓸 수 있어요.`;
    const taken = takenNames[project.projectId];
    if (
      (taken !== undefined && sameName(taken, name)) ||
      projects.some(
        (other) =>
          other.projectId !== project.projectId &&
          sameName(draftName(other), name),
      )
    ) {
      return '이미 있는 프로젝트 이름이에요.';
    }
    return undefined;
  };
  const hasNameError = projects.some(
    (project) => nameError(project) !== undefined,
  );

  const setDraft = (projectId: number, name: string | undefined) =>
    setDrafts((current) => {
      const next = { ...current };
      if (name === undefined) delete next[projectId];
      else next[projectId] = name;
      return next;
    });

  const resetNames = () => {
    setDrafts({});
    setTakenNames({});
    setIsEditing(false);
  };

  // 하나씩 저장. 같은 이름으로 막히면 그 칸에 표시하고 나머지는 계속
  const saveNames = async () => {
    setIsSaving(true);
    let savedCount = 0;
    let isAllSaved = true;
    for (const projectId of changedIds) {
      const name = drafts[projectId].trim();
      try {
        await manageProject.mutateAsync({ action: 'RENAME', projectId, name });
        setDraft(projectId, undefined);
        savedCount += 1;
      } catch (error) {
        isAllSaved = false;
        if (isApiError(error, 'PROJECT_409_NAME_DUPLICATED')) {
          setTakenNames((current) => ({ ...current, [projectId]: name }));
        } else {
          showToast({
            type: 'error',
            message: getErrorMessage(error, ERROR_MESSAGES),
          });
        }
      }
    }
    setIsSaving(false);
    // 다 저장했으면 연필을 숨겨 보통 목록으로 (막힌 게 있으면 그대로 두고 고치게)
    if (isAllSaved) setIsEditing(false);
    if (savedCount > 0) {
      showToast({ message: `프로젝트 이름 ${savedCount}개를 저장했어요` });
    }
  };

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
              <td className={cn('px-4 py-3', isHiddenList && 'text-fg-sub')}>
                {drafts[project.projectId] !== undefined ? (
                  <Input
                    variant="dialog"
                    className="max-w-[400px]"
                    aria-label={`${project.name} 새 이름`}
                    value={drafts[project.projectId]}
                    autoComplete="off"
                    autoFocus
                    disabled={isSaving}
                    error={nameError(project)}
                    onChange={(event) =>
                      setDraft(project.projectId, event.target.value)
                    }
                    onKeyDown={(event) => {
                      // Esc: 이 프로젝트만 원래 이름으로
                      if (event.key === 'Escape') {
                        setDraft(project.projectId, undefined);
                      }
                    }}
                  />
                ) : (
                  <span className="flex min-h-6 items-center gap-1">
                    <span className="truncate">{project.name}</span>
                    {canManage && isEditing && (
                      <button
                        type="button"
                        disabled={isBusy}
                        aria-label={`${project.name} 이름 변경`}
                        title="이름 변경"
                        onClick={() =>
                          setDraft(project.projectId, project.name)
                        }
                        className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-subtle hover:text-fg disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <PencilIcon />
                      </button>
                    )}
                  </span>
                )}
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
            <div className="flex items-center gap-2">
              {projects.length > 0 && (
                // 모양은 그대로, 다시 누르면 연필을 숨김 (저장 · 되돌리기를 해도 숨김)
                <Button
                  variant="secondary"
                  size="sm"
                  aria-pressed={isEditing}
                  onClick={() => setIsEditing(!isEditing)}
                >
                  관리
                </Button>
              )}
              <CreateButton onClick={() => navigate('/documents/upload')}>
                프로젝트 추가
              </CreateButton>
            </div>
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

      {canManage && (
        <SaveBar
          count={changedIds.length}
          isSaving={isSaving}
          isSaveDisabled={hasNameError}
          onReset={resetNames}
          onSave={() => void saveNames()}
        />
      )}

      <ConfirmDialog
        isOpen={blocker.state === 'blocked'}
        title="저장하지 않은 변경이 있어요"
        description="나가면 바꾼 프로젝트 이름이 사라져요."
        confirmLabel="나가기"
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      />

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
