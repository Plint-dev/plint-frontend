import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useNavigate } from 'react-router';

import {
  InfoList,
  InfoRow,
  MySection,
  OutlineChip,
  RowButton,
} from '@/components/mypage/MySection';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import Modal from '@/components/ui/Modal';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import { useRename } from '@/features/account/hooks';
import { meQuery } from '@/features/auth/hooks';
import {
  useApplicantProfileActions,
  useApplicantProfiles,
} from '@/features/matching/hooks';
import { teamApi } from '@/features/team/api';
import { teamKeys } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { useTeamStore } from '@/store/teamStore';
import { JOB_LABEL } from '@/types/code';

import type { MeTeam } from '@/features/auth/types';
import type { ApplicantProfile } from '@/features/matching/types';

// 서버 MAT-22 상한
const PROFILE_LIMIT = 5;
const PROFILE_PATH = '/find-team/profile';

interface MyInfoTabProps {
  name: string;
  email: string;
  teams: MeTeam[];
  currentTeamId: number;
}

const roleChip = (team: MeTeam) => {
  if (team.isOwner)
    return { label: '대표 관리자', className: 'bg-dark text-white' };
  if (team.isAdmin) return { label: '관리자', className: 'bg-dark text-white' };
  return { label: '멤버', className: 'bg-secondary text-fg-sub' };
};

// 20a 마이페이지 · 내 정보
const MyInfoTab = ({ name, email, teams, currentTeamId }: MyInfoTabProps) => {
  const navigate = useNavigate();
  // 지금 팀의 관리자(대표 관리자 포함)에게는 모집 공고를 안 보여 줌 (사이드바와 같은 기준)
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const rename = useRename();
  const [draftName, setDraftName] = useState<string | null>(null);
  const isEditing = draftName !== null;
  const trimmed = draftName?.trim() ?? '';

  const profilesQuery = useApplicantProfiles();
  const { remove, makeDefault } = useApplicantProfileActions();
  const profiles = profilesQuery.data ?? [];
  const [deleting, setDeleting] = useState<ApplicantProfile | null>(null);
  const deleteTitleId = useId();

  // TEAM-09 팀 나가기. 대표 관리자는 대표를 넘긴 뒤에 나갈 수 있어 나가기 대신 해체
  const queryClient = useQueryClient();
  const [leaving, setLeaving] = useState<MeTeam | null>(null);
  const leaveTeam = useMutation({
    mutationFn: (teamId: number) => teamApi.leaveTeam(teamId),
  });
  // 팀 해체 (대표 관리자만). 팀 설정과 같이 팀 이름을 그대로 입력해야 해체
  const [disbanding, setDisbanding] = useState<MeTeam | null>(null);
  const [typedTeamName, setTypedTeamName] = useState('');
  const disbandTeam = useMutation({
    mutationFn: ({ teamId, name }: { teamId: number; name: string }) =>
      teamApi.disbandTeam(teamId, name),
  });
  const isTeamNameTyped =
    disbanding !== null && typedTeamName.trim() === disbanding.teamName.trim();
  const handleDisband = () => {
    if (!disbanding || !isTeamNameTyped) return;
    const { teamId } = disbanding;
    disbandTeam.mutate(
      { teamId, name: typedTeamName.trim() },
      {
        onSuccess: () => {
          setDisbanding(null);
          showToast({ message: '팀을 해체했어요' });
          // 지금 보는 팀을 해체하면 첫 화면으로 옮긴 뒤 고른 팀을 비움 (나가기와 같은 순서)
          if (teamId === currentTeamId) {
            void navigate('/', { replace: true });
            useTeamStore.getState().clearCurrentTeam();
          }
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
          // 이름이 틀리면 창을 열어 둔 채 다시 입력
          if (!isApiError(error, 'TEAM_400_NAME_MISMATCH')) setDisbanding(null);
          showToast({
            type: 'error',
            message: isApiError(error, 'TEAM_400_NAME_MISMATCH')
              ? '팀 이름이 일치하지 않아요.'
              : getErrorMessage(error),
          });
        },
      },
    );
  };

  const handleLeave = () => {
    if (!leaving) return;
    const { teamId } = leaving;
    leaveTeam.mutate(teamId, {
      onSuccess: () => {
        setLeaving(null);
        showToast({ message: '팀에서 나갔어요' });
        // 지금 보는 팀에서 나가면 첫 화면으로 옮긴 뒤 고른 팀을 비움 (멤버 화면의 팀 나가기와 같은 순서)
        if (teamId === currentTeamId) {
          void navigate('/', { replace: true });
          useTeamStore.getState().clearCurrentTeam();
        }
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
        setLeaving(null);
        showToast({
          type: 'error',
          message: isApiError(error, 'TEAM_409_OWNER_MUST_TRANSFER')
            ? '대표를 넘긴 뒤 나갈 수 있어요'
            : getErrorMessage(error),
        });
      },
    });
  };

  // AUTH-13. 성공하면 내 정보(Me)가 바뀌어 name으로 다시 내려옴
  const saveName = () => {
    if (!trimmed || rename.isPending) return;
    if (trimmed === name) {
      setDraftName(null);
      return;
    }
    rename.mutate(trimmed, {
      onSuccess: () => {
        setDraftName(null);
        showToast({ message: '이름을 바꿨어요' });
      },
      onError: showApiError,
    });
  };

  // MAT-25
  const handleMakeDefault = (profile: ApplicantProfile) =>
    makeDefault.mutate(profile.profileId, {
      onSuccess: () =>
        showToast({ message: `'${profile.title}'을 기본 프로필로 정했어요` }),
      onError: showApiError,
    });

  // MAT-24
  const confirmDelete = () => {
    if (!deleting) return;
    remove.mutate(deleting.profileId, {
      onSuccess: () => {
        setDeleting(null);
        showToast({ message: '프로필을 삭제했어요' });
      },
      onError: (error) => {
        setDeleting(null);
        showApiError(error);
      },
    });
  };

  return (
    <div className="flex flex-col gap-9">
      <MySection title="기본 정보">
        <InfoList>
          <InfoRow
            label="이름"
            action={
              isEditing ? (
                <div className="flex shrink-0 gap-2">
                  <RowButton onClick={() => setDraftName(null)}>취소</RowButton>
                  <RowButton
                    onClick={saveName}
                    disabled={!trimmed || rename.isPending}
                  >
                    저장
                  </RowButton>
                </div>
              ) : (
                <>
                  <p className="shrink-0 text-xs text-fg-sub">
                    팀원에게 해당 이름으로 보입니다.
                  </p>
                  <RowButton onClick={() => setDraftName(name)}>변경</RowButton>
                </>
              )
            }
          >
            {isEditing ? (
              <input
                aria-label="이름"
                value={draftName}
                maxLength={20}
                autoFocus
                onChange={(event) => setDraftName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') saveName();
                  if (event.key === 'Escape') setDraftName(null);
                }}
                className="h-9 w-full max-w-60 rounded-lg border border-input-border bg-surface px-3 text-sm focus:border-primary focus:outline-none"
              />
            ) : (
              <p className="truncate">{name}</p>
            )}
          </InfoRow>
          <InfoRow label="이메일">
            <p className="truncate">{email}</p>
          </InfoRow>
        </InfoList>
      </MySection>

      <MySection
        title={
          <>
            소속 팀{/* 제목 바로 옆 + : 팀 찾기 · 팀 만들기 */}
            <Dropdown
              triggerLabel="팀 추가"
              triggerClassName="flex size-6 cursor-pointer items-center justify-center self-center rounded-md text-lg leading-none font-normal text-fg-sub hover:bg-secondary hover:text-fg"
              trigger={<span aria-hidden="true">+</span>}
            >
              <DropdownItem onClick={() => navigate('/find-team')}>
                모집 공고 보기
              </DropdownItem>
              <DropdownItem onClick={() => navigate('/onboarding')}>
                팀 만들기
              </DropdownItem>
            </Dropdown>
          </>
        }
      >
        <InfoList>
          {teams.map((team) => {
            const role = roleChip(team);
            const isCurrent = team.teamId === currentTeamId;
            return (
              <div
                key={team.teamId}
                className="flex items-center gap-3 border-frame-line px-5 py-3.5 leading-normal [&:not(:first-child)]:border-t"
              >
                <span
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    isCurrent && 'bg-primary',
                  )}
                />
                <p
                  className={cn(
                    'min-w-0 flex-1 truncate text-[15px]',
                    isCurrent ? 'font-semibold' : 'font-medium',
                  )}
                >
                  {team.teamName}
                  {isCurrent && (
                    <span className="sr-only"> (지금 보는 팀)</span>
                  )}
                </p>
                <span
                  className={cn(
                    'shrink-0 rounded px-2 py-0.5 text-xs font-medium',
                    role.className,
                  )}
                >
                  {role.label}
                </span>
                {team.jobs.length > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-px shrink-0 bg-frame-line"
                    />
                    <div className="flex shrink-0 gap-1.5">
                      {team.jobs.map((job) => (
                        <OutlineChip key={job}>{JOB_LABEL[job]}</OutlineChip>
                      ))}
                    </div>
                  </>
                )}
                <span className="flex min-w-16 shrink-0 justify-end whitespace-nowrap">
                  {/* 대표 관리자는 나갈 수 없고(대표를 넘긴 뒤) 대신 팀을 해체할 수 있음 */}
                  {team.isOwner ? (
                    <RowButton
                      tone="danger"
                      onClick={() => {
                        setTypedTeamName('');
                        setDisbanding(team);
                      }}
                    >
                      해체
                    </RowButton>
                  ) : (
                    <RowButton tone="danger" onClick={() => setLeaving(team)}>
                      나가기
                    </RowButton>
                  )}
                </span>
              </div>
            );
          })}
        </InfoList>
      </MySection>

      <MySection
        title={
          <>
            지원용 프로필
            <span className="text-sm text-fg-sub">{profiles.length}</span>
          </>
        }
        aside={
          profiles.length < PROFILE_LIMIT && (
            <button
              type="button"
              onClick={() => navigate(`${PROFILE_PATH}?new=1`)}
              className="cursor-pointer text-[13px] leading-normal font-medium text-primary"
            >
              + 새 프로필
            </button>
          )
        }
      >
        {profilesQuery.isPending ? (
          <p className="py-6 text-center text-sm text-fg-sub">
            불러오는 중이에요
          </p>
        ) : profilesQuery.error ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <p className="text-sm text-fg-sub">
              {getErrorMessage(profilesQuery.error)}
            </p>
            <RowButton onClick={() => void profilesQuery.refetch()}>
              다시 시도
            </RowButton>
          </div>
        ) : profiles.length === 0 ? (
          <p className="rounded-lg bg-subtle px-5 py-6 text-center text-sm leading-normal text-fg-sub">
            아직 지원용 프로필이 없어요. 공고에 지원하려면 하나 만들어 주세요.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {profiles.map((profile) => (
              <li
                key={profile.profileId}
                className="flex items-center gap-4 rounded-lg bg-subtle px-5 py-4 leading-normal"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* 이름 앞 별: 기본은 채운 별, 나머지는 빈 별을 누르면 기본으로 */}
                    {profile.isDefault ? (
                      <span
                        role="img"
                        aria-label="기본 프로필"
                        className="text-[15px] leading-none text-primary"
                      >
                        ★
                      </span>
                    ) : (
                      <button
                        type="button"
                        aria-label={`${profile.title}을 기본 프로필로`}
                        title="기본 프로필로"
                        disabled={makeDefault.isPending}
                        onClick={() => handleMakeDefault(profile)}
                        className="cursor-pointer text-[15px] leading-none text-fg-faint hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        ☆
                      </button>
                    )}
                    <p className="text-[15px] font-semibold">{profile.title}</p>
                    {profile.isDefault && (
                      <span className="rounded bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                        기본
                      </span>
                    )}
                    <p className="text-xs text-fg-sub">
                      {profile.roles.map((role) => JOB_LABEL[role]).join(' · ')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {profile.skills.map((skill) => (
                      <OutlineChip key={skill} muted>
                        {skill}
                      </OutlineChip>
                    ))}
                    {profile.skills.length > 0 && (
                      <span
                        aria-hidden="true"
                        className="h-3 w-px bg-frame-line"
                      />
                    )}
                    <p className="text-xs text-fg-sub">
                      {profile.githubUrl
                        ? `GitHub ${profile.githubUrl.replace(/^https?:\/\/(www\.)?github\.com\//i, '')}`
                        : 'GitHub 연결 안 함'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <RowButton
                    onClick={() =>
                      navigate(`${PROFILE_PATH}?id=${profile.profileId}`)
                    }
                  >
                    수정
                  </RowButton>
                  <RowButton tone="danger" onClick={() => setDeleting(profile)}>
                    삭제
                  </RowButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </MySection>

      <ConfirmDialog
        isOpen={leaving !== null}
        type="danger"
        title="팀에서 나갈까요?"
        description="나가면 이 팀의 기획서 · 이슈를 볼 수 없어요. 다시 들어오려면 초대를 받아야 해요."
        target={leaving?.teamName}
        confirmLabel="나가기"
        isConfirmDisabled={leaveTeam.isPending}
        onConfirm={handleLeave}
        onCancel={() => {
          if (!leaveTeam.isPending) setLeaving(null);
        }}
      />

      <ConfirmDialog
        isOpen={disbanding !== null}
        type="danger"
        title={`'${disbanding?.teamName ?? ''}' 팀을 해체할까요?`}
        description="모든 멤버가 이 팀의 자료를 더 볼 수 없고, 보낸 초대와 팀원 모집 공고도 닫혀요. 해체하면 되돌릴 수 없어요."
        confirmLabel="해체"
        isConfirmDisabled={disbandTeam.isPending || !isTeamNameTyped}
        onConfirm={handleDisband}
        onCancel={() => {
          if (!disbandTeam.isPending) setDisbanding(null);
        }}
      >
        <Input
          variant="dialog"
          label="확인을 위해 팀 이름을 똑같이 입력해 주세요"
          placeholder={disbanding?.teamName}
          value={typedTeamName}
          autoComplete="off"
          onChange={(event) => setTypedTeamName(event.target.value)}
        />
      </ConfirmDialog>

      <Modal
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        closeOnBackdrop={false}
        labelledBy={deleteTitleId}
        className="flex w-[420px] flex-col gap-4 px-7 py-6"
      >
        <h2 id={deleteTitleId} className="text-lg leading-normal font-bold">
          &apos;{deleting?.title}&apos; 프로필을 삭제할까요?
        </h2>
        <p className="text-sm leading-normal">
          이미 보낸 지원서는 그대로 남아요.
          {deleting?.isDefault && profiles.length > 1
            ? ' 기본 프로필은 가장 최근에 고친 프로필로 바뀌어요.'
            : ''}
          {profiles.length === 1
            ? ' 마지막 프로필이라, 지원하려면 다시 만들어야 해요.'
            : ''}
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeleting(null)}
            className="cursor-pointer rounded-lg border border-frame-line bg-surface px-[18px] py-2.5 text-sm leading-normal font-medium"
          >
            취소
          </button>
          <button
            type="button"
            disabled={remove.isPending}
            onClick={confirmDelete}
            className="cursor-pointer rounded-lg bg-danger-soft px-[18px] py-2.5 text-sm leading-normal font-medium text-danger disabled:cursor-not-allowed disabled:opacity-50"
          >
            삭제
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default MyInfoTab;
