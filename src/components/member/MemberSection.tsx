import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import InviteTable from '@/components/member/InviteTable';
import MemberFormModal from '@/components/member/MemberFormModal';
import MemberTable from '@/components/member/MemberTable';
import {
  FIELD_OPTIONS,
  INVITE_EMAIL_ERROR,
  JOB_OPTIONS,
  LAST_ADMIN_REASON,
  ROLE_FILTER_OPTIONS,
} from '@/components/member/memberLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import CreateButton from '@/components/ui/CreateButton';
import MultiFilterChip from '@/components/ui/MultiFilterChip';
import Pagination from '@/components/ui/Pagination';
import { meQuery } from '@/features/auth/hooks';
import { useMember } from '@/features/auth/member';
import { issueKeys } from '@/features/issue/hooks';
import {
  teamKeys,
  useCreateInvite,
  useLeaveTeam,
  useManageInvite,
  useManageMember,
  useTeam,
  useTeamInvites,
  useTeamMembers,
  useUpdateMember,
} from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { daysLeftUntil } from '@/lib/date';
import { canManageMembers } from '@/lib/permission';
import { scrollPageTop } from '@/lib/scrollPageTop';
import { useTeamStore } from '@/store/teamStore';

import type { InviteAction } from '@/components/member/InviteTable';
import type { MemberFormValues } from '@/components/member/MemberFormModal';
import type {
  MemberAction,
  TeamInvite,
  TeamMember,
} from '@/features/team/types';

// 멤버 표 한 쪽 인원 (고르지 않고 고정)
const MEMBER_PAGE_SIZE = 10;

type ConfirmAction = Exclude<MemberAction, 'EDIT_JOBS'>;

const CONFIRM_TEXT: Record<
  ConfirmAction,
  {
    // 이름이 제목에 들어가면 함수 (아래 이름 상자는 뺌)
    title: string | ((name: string) => string);
    description?: string;
    confirmLabel: string;
    danger?: boolean;
  }
> = {
  GRANT_ADMIN: {
    title: '관리자로 지정할까요?',
    description: '이슈 결정 · 기획서 올리기 같은 관리자 권한이 생겨요.',
    confirmLabel: '지정',
  },
  REVOKE_ADMIN: { title: '관리자 권한을 해제할까요?', confirmLabel: '해제' },
  TRANSFER_OWNER: {
    title: (name) => `${name} 님에게 대표 관리자를 위임할까요?`,
    description: '위임하면 내 권한은 관리자로 바뀌어요.',
    confirmLabel: '위임',
  },
  REMOVE: {
    title: (name) => `${name} 님을 팀에서 내보낼까요?`,
    description: '이 멤버는 더 이상 팀의 기획서를 볼 수 없어요.',
    confirmLabel: '내보내기',
    danger: true,
  },
};

// 서버 문구보다 화면 문구를 먼저 씀
const MEMBER_ERROR_MESSAGES = {
  TEAM_409_LAST_JOB_ADMIN: LAST_ADMIN_REASON,
  TEAM_404_MEMBER_NOT_FOUND: '이미 팀을 나간 멤버예요.',
};

// 초대 창 이메일 칸에 보여 줄 서버 오류
const INVITE_EMAIL_ERROR_BY_CODE: Partial<Record<string, string>> = {
  TEAM_409_ALREADY_MEMBER: INVITE_EMAIL_ERROR.ALREADY_MEMBER,
  INVITE_409_PENDING: INVITE_EMAIL_ERROR.PENDING,
  INVITE_400_EMAIL_REQUIRED: INVITE_EMAIL_ERROR.REQUIRED,
};

const INVITE_ERROR_MESSAGES = {
  INVITE_404_NOT_FOUND: '이미 처리된 초대예요.',
  INVITE_409_ALREADY_ACCEPTED: '이미 수락해서 팀에 들어온 초대예요.',
  INVITE_503_MAIL_SEND_FAILED:
    '초대 메일 발송 중 오류가 발생했습니다. 링크 복사를 이용하거나 잠시 후 다시 시도해 주세요.',
};

const INVITE_DONE_MESSAGE: Record<InviteAction, string> = {
  RESEND: '초대를 다시 보냈어요',
  CANCEL: '초대를 취소했어요',
};

// 수락 전 초대만 보여 줌 (수락하면 바로 멤버. 모르는 상태는 할 수 있는 일을 알 수 없음)
const INVITE_STATUSES: readonly string[] = ['SENT', 'EXPIRED'];

// 다시 보내기 메일 실패에는 링크 복사 안내를 빼고 씀 (표에 링크 복사가 없음)
const RESEND_ERROR_MESSAGES = {
  ...INVITE_ERROR_MESSAGES,
  INVITE_503_MAIL_SEND_FAILED:
    '초대 메일 발송 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
};

// 링크 복사는 누른 순간에 시작해야 브라우저가 막지 않음 (Safari). 링크는 요청이 끝나면 채움
// async라서 복사가 바로 예외를 던져도(지원하지 않는 브라우저) 실패로 돌아옴
// 이 방식이 안 되는 브라우저는 링크를 받은 뒤 writeText로 한 번 더 시도
const copyLater = async (text: Promise<string>) => {
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    const blob = text.then(
      (value) => new Blob([value], { type: 'text/plain' }),
    );
    // 복사가 링크를 읽기 전에 실패하면 이 약속의 실패를 아무도 받지 않아 콘솔 오류가 남
    blob.catch(() => {});
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': blob,
        }),
      ]);
      return;
    } catch {
      // 아래에서 다시 시도
    }
  }
  await navigator.clipboard.writeText(await text);
};

// 15a 멤버 · 역할 · 15b 멤버 초대 · 15d 멤버 메뉴 (대표 관리자) · 15e 보기 전용 (팀 설정의 탭)
const MemberSection = () => {
  const { team } = useMember();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  // 화면 문구를 먼저 쓰는 오류 알림 (권한 없음은 전체 처리가 알림)
  const showErrorWith = (
    error: unknown,
    messages: Partial<Record<string, string>>,
  ) => {
    if (isApiError(error, 'COMMON_403_FORBIDDEN')) return;
    showToast({ type: 'error', message: getErrorMessage(error, messages) });
  };
  const canManage = canManageMembers({ isOwner: team.isOwner });
  // 못 받았으면 도메인 없음(메일 지정 초대만)으로 봄. 서버도 같은 규칙으로 막음
  const teamDomain = useTeam(team.teamId).data?.emailDomain ?? null;

  const membersQuery = useTeamMembers(team.teamId);
  const invitesQuery = useTeamInvites(team.teamId, canManage);
  const updateMember = useUpdateMember(team.teamId, team.memberId);
  const manageMember = useManageMember(team.teamId);
  const createInvite = useCreateInvite(team.teamId);
  const manageInvite = useManageInvite(team.teamId);
  const leaveTeam = useLeaveTeam(team.teamId);

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TeamMember | null>(null);
  // 처리 중인 초대 (줄마다 따로 막음)
  const [busyInviteIds, setBusyInviteIds] = useState<number[]>([]);
  // 링크를 복사하지 못했을 때 직접 전할 수 있게 보여 줄 링크
  const [uncopiedUrl, setUncopiedUrl] = useState<string>();
  const [confirm, setConfirm] = useState<{
    action: ConfirmAction;
    member: TeamMember;
  } | null>(null);
  // 표 위 검색 · 필터 (비면 거르지 않음. 여러 개 고르면 그중 하나라도 맞으면)
  const [query, setQuery] = useState('');
  const [roles, setRoles] = useState<string[]>([]);
  const [jobs, setJobs] = useState<string[]>([]);
  const [fields, setFields] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  if (membersQuery.isPending) return null;
  if (membersQuery.isError && !membersQuery.data) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {getErrorMessage(membersQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void membersQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  const members = membersQuery.data;
  const keyword = query.trim().toLowerCase();
  const isFiltering =
    keyword !== '' || roles.length + jobs.length + fields.length > 0;
  const shownMembers = members.filter(
    (member) =>
      (keyword === '' || member.name.toLowerCase().includes(keyword)) &&
      (roles.length === 0 || roles.includes(member.role)) &&
      (jobs.length === 0 || member.jobs.some((job) => jobs.includes(job))) &&
      (fields.length === 0 ||
        member.fields.some((field) => fields.includes(field))),
  );
  const resetFilters = () => {
    setQuery('');
    setRoles([]);
    setJobs([]);
    setFields([]);
    setPage(1);
  };
  // 거르는 조건이 바뀌면 첫 쪽부터
  const changeFilter =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };
  const totalPages = Math.max(
    1,
    Math.ceil(shownMembers.length / MEMBER_PAGE_SIZE),
  );
  // 내보내기 등으로 줄어 마지막 쪽이 사라지면 남은 마지막 쪽
  const shownPage = Math.min(page, totalPages);
  const pageMembers = shownMembers.slice(
    (shownPage - 1) * MEMBER_PAGE_SIZE,
    shownPage * MEMBER_PAGE_SIZE,
  );
  const invites = canManage
    ? (invitesQuery.data ?? []).filter((invite) =>
        INVITE_STATUSES.includes(invite.status),
      )
    : [];

  const showMemberError = (error: unknown) =>
    showErrorWith(error, MEMBER_ERROR_MESSAGES);

  const handleMemberAction = (action: MemberAction, member: TeamMember) => {
    if (action === 'EDIT_JOBS') setEditTarget(member);
    else setConfirm({ action, member });
  };

  const applyConfirm = () => {
    if (!confirm) return;
    const { action, member } = confirm;
    manageMember.mutate(
      { action, memberId: member.memberId },
      {
        onSuccess: (removed) => {
          // 내보낸 멤버가 맡던 이슈의 담당자가 비워짐
          if (action === 'REMOVE') {
            void queryClient.invalidateQueries({ queryKey: issueKeys.all });
          }
          setConfirm(null);
          if (action === 'REMOVE') {
            const unassigned = [
              removed?.unassignedIssues && `이슈 ${removed.unassignedIssues}개`,
              removed?.unassignedTasks && `태스크 ${removed.unassignedTasks}개`,
            ].filter(Boolean);
            showToast({
              message:
                unassigned.length > 0
                  ? `${member.name} 님을 팀에서 내보냈어요. 담당자가 비워진 ${unassigned.join(' · ')}가 있어요`
                  : `${member.name} 님을 팀에서 내보냈어요`,
            });
            return;
          }
          showToast({
            message:
              action === 'TRANSFER_OWNER'
                ? `${member.name} 님에게 대표 관리자를 위임했어요`
                : action === 'GRANT_ADMIN'
                  ? `${member.name} 님을 관리자로 지정했어요`
                  : `${member.name} 님의 관리자 권한을 해제했어요`,
          });
        },
        onError: (error) => {
          setConfirm(null);
          showMemberError(error);
        },
      },
    );
  };

  const handleInvite = async (
    values: MemberFormValues,
    via: 'LINK' | 'MAIL' | 'SAVE',
  ) => {
    let created: { inviteUrl: string; expiresAt: string } | undefined;
    const request = createInvite.mutateAsync({
      email: values.email || undefined,
      jobs: values.jobs,
      fields: values.fields,
      sendMail: via === 'MAIL',
    });
    const copied =
      via === 'LINK' &&
      copyLater(
        request.then((response) => {
          created = response;
          return response.inviteUrl;
        }),
      ).then(
        () => true,
        () => false,
      );

    try {
      await request;
    } catch (error) {
      // 화면이 알던 팀 도메인이 바뀐 것이라 서버 문구로 (바뀐 도메인은 훅이 다시 받아 안내 문구에 나옴)
      if (isApiError(error, 'INVITE_400_EMAIL_DOMAIN_MISMATCH')) {
        return getErrorMessage(error);
      }
      const emailError =
        isApiError(error) && INVITE_EMAIL_ERROR_BY_CODE[error.code];
      if (emailError) return emailError;
      showErrorWith(error, INVITE_ERROR_MESSAGES);
      return undefined;
    }

    setIsInviteOpen(false);
    if (!copied) {
      showToast({ message: '초대 메일을 보냈습니다.' });
    } else if (await copied) {
      const days = created && daysLeftUntil(created.expiresAt);
      showToast({
        message: days
          ? `초대 링크가 복사되었습니다. (${days}일 뒤 만료)`
          : '초대 링크가 복사되었습니다.',
      });
    } else {
      setUncopiedUrl(created?.inviteUrl);
    }
    return undefined;
  };

  const handleEdit = async (values: MemberFormValues) => {
    if (!editTarget) return undefined;
    try {
      await updateMember.mutateAsync({
        memberId: editTarget.memberId,
        jobs: values.jobs,
        fields: values.fields,
      });
      setEditTarget(null);
      showToast({ message: '직무 · 분야를 바꿨어요' });
    } catch (error) {
      // 이미 나간 멤버면 더 고칠 수 없어서 창을 닫음
      if (isApiError(error, 'TEAM_404_MEMBER_NOT_FOUND')) setEditTarget(null);
      showMemberError(error);
    }
    return undefined;
  };

  // 줄마다 따로 결과를 알리도록 mutateAsync (같은 mutate를 겹쳐 부르면 앞 요청의 알림이 빠짐)
  const handleInviteAction = async (
    action: InviteAction,
    invite: TeamInvite,
  ) => {
    setBusyInviteIds((ids) => [...ids, invite.inviteId]);
    try {
      await manageInvite.mutateAsync({ action, inviteId: invite.inviteId });
      showToast({
        message:
          action === 'CANCEL' && invite.status === 'EXPIRED'
            ? '초대를 삭제했어요'
            : action === 'RESEND' && !invite.email
              ? '초대 기한을 늘렸어요'
              : INVITE_DONE_MESSAGE[action],
      });
    } catch (error) {
      showErrorWith(
        error,
        action === 'RESEND' ? RESEND_ERROR_MESSAGES : INVITE_ERROR_MESSAGES,
      );
    } finally {
      setBusyInviteIds((ids) => ids.filter((id) => id !== invite.inviteId));
    }
  };

  const handleLeave = () => {
    leaveTeam.mutate(undefined, {
      onSuccess: () => {
        setIsLeaveOpen(false);
        showToast({ message: '팀에서 나갔어요' });
        void navigate('/', { replace: true });
        // 이동한 뒤에 고른 팀을 비우고 내 정보를 새로 받음 (남은 팀이 없으면 첫 화면으로)
        // 나간 팀의 멤버 · 초대 · 팀 정보 · 프로젝트 캐시도 지움 (다시 들어올 때 옛 값이 보이지 않게)
        useTeamStore.getState().clearCurrentTeam();
        for (const queryKey of [
          teamKeys.members(team.teamId),
          teamKeys.invites(team.teamId),
          teamKeys.detail(team.teamId),
          teamKeys.projects(team.teamId),
        ]) {
          queryClient.removeQueries({ queryKey });
        }
        void queryClient.resetQueries({ queryKey: meQuery.queryKey });
      },
      onError: (error) => {
        setIsLeaveOpen(false);
        if (isApiError(error, 'TEAM_409_OWNER_MUST_TRANSFER')) {
          showToast({
            type: 'error',
            message: '대표를 넘긴 뒤 나갈 수 있어요',
          });
          return;
        }
        if (isApiError(error, 'TEAM_409_LAST_JOB_ADMIN')) {
          showToast({ type: 'error', message: LAST_ADMIN_REASON });
          return;
        }
        showApiError(error);
      },
    });
  };

  const confirmText = confirm && CONFIRM_TEXT[confirm.action];

  return (
    <div className="flex flex-col gap-4">
      {/* 필터는 왼쪽, 검색 · 멤버 초대는 오른쪽 */}
      <div className="flex flex-wrap items-center gap-2">
        <MultiFilterChip
          label="권한"
          options={ROLE_FILTER_OPTIONS}
          values={roles}
          onChange={changeFilter(setRoles)}
        />
        <MultiFilterChip
          label="직무"
          options={JOB_OPTIONS}
          values={jobs}
          onChange={changeFilter(setJobs)}
        />
        <MultiFilterChip
          label="분야"
          options={FIELD_OPTIONS}
          values={fields}
          onChange={changeFilter(setFields)}
        />
        <input
          type="search"
          aria-label="멤버 검색"
          placeholder="이름 검색"
          value={query}
          onChange={(event) => changeFilter(setQuery)(event.target.value)}
          className="ml-auto h-10 w-[220px] rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-sub focus:border-primary"
        />
        {canManage && (
          // 초대는 '추가'가 아니라 문구는 동사 그대로 (초대 중 목록에 한 줄 더함)
          <CreateButton onClick={() => setIsInviteOpen(true)}>
            멤버 초대
          </CreateButton>
        )}
      </div>

      <MemberTable
        members={pageMembers}
        canManage={canManage}
        onAction={handleMemberAction}
      />

      <Pagination
        page={shownPage}
        totalPages={totalPages}
        onChange={(nextPage) => {
          setPage(nextPage);
          scrollPageTop();
        }}
        className="justify-center"
      />

      {isFiltering && shownMembers.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-12 text-[13px] leading-normal">
          <p className="text-fg-sub">조건에 맞는 멤버가 없어요.</p>
          <Button variant="outline" size="sm" onClick={resetFilters}>
            필터 초기화
          </Button>
        </div>
      )}

      {canManage && invitesQuery.isError && !invitesQuery.data && (
        <div className="flex items-center gap-3 pt-6 text-[13px] leading-normal">
          <p className="text-fg-sub">
            초대 중 목록을 불러오지 못했어요.{' '}
            {getErrorMessage(invitesQuery.error)}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void invitesQuery.refetch()}
          >
            다시 시도
          </Button>
        </div>
      )}

      {canManage && invites.length > 0 && (
        <section
          aria-labelledby="invite-title"
          className="flex flex-col gap-2 pt-6"
        >
          <h2
            id="invite-title"
            className="text-[15px] leading-normal font-semibold"
          >
            초대 중 <span className="text-fg-muted">{invites.length}</span>
          </h2>
          <InviteTable
            invites={invites}
            busyInviteIds={busyInviteIds}
            onAction={(action, invite) =>
              void handleInviteAction(action, invite)
            }
          />
        </section>
      )}

      {/* 대표는 위임한 뒤에 나갈 수 있음 */}
      {!team.isOwner && (
        <button
          type="button"
          onClick={() => setIsLeaveOpen(true)}
          className="cursor-pointer self-start pt-6 text-[13px] leading-normal text-fg-sub hover:text-danger"
        >
          팀 나가기
        </button>
      )}

      {isInviteOpen && (
        <MemberFormModal
          mode="invite"
          title="멤버 초대"
          teamDomain={teamDomain}
          invitedEmails={invites.flatMap((invite) =>
            invite.email && invite.status !== 'EXPIRED'
              ? [invite.email.toLowerCase()]
              : [],
          )}
          onClose={() => setIsInviteOpen(false)}
          onSubmit={handleInvite}
        />
      )}

      {editTarget && (
        <MemberFormModal
          mode="edit"
          title={`${editTarget.name} 님의 직무 · 분야 수정`}
          initialValues={editTarget}
          onClose={() => setEditTarget(null)}
          onSubmit={handleEdit}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(confirm)}
        type={confirmText?.danger ? 'danger' : 'default'}
        title={
          typeof confirmText?.title === 'function'
            ? confirmText.title(confirm?.member.name ?? '')
            : (confirmText?.title ?? '')
        }
        description={confirmText?.description}
        target={
          typeof confirmText?.title === 'function'
            ? undefined
            : confirm?.member.name
        }
        confirmLabel={confirmText?.confirmLabel}
        isConfirmDisabled={manageMember.isPending}
        onConfirm={applyConfirm}
        onCancel={() => {
          if (!manageMember.isPending) setConfirm(null);
        }}
      />

      <ConfirmDialog
        isOpen={isLeaveOpen}
        type="danger"
        title="팀에서 나갈까요?"
        description="나가면 이 팀의 기획서 · 이슈를 볼 수 없어요. 다시 들어오려면 초대를 받아야 해요."
        target={team.teamName}
        confirmLabel="나가기"
        isConfirmDisabled={leaveTeam.isPending}
        onConfirm={handleLeave}
        onCancel={() => {
          if (!leaveTeam.isPending) setIsLeaveOpen(false);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(uncopiedUrl)}
        type="info"
        title="링크를 복사하지 못했어요"
        description="초대는 만들었어요. 아래 링크를 직접 복사해서 전해 주세요."
        target={<span className="break-all select-all">{uncopiedUrl}</span>}
        confirmLabel="닫기"
        onConfirm={() => setUncopiedUrl(undefined)}
        onCancel={() => setUncopiedUrl(undefined)}
      />
    </div>
  );
};

export default MemberSection;
