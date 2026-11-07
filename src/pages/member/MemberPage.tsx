import { useState } from 'react';

import InviteTable from '@/components/member/InviteTable';
import MemberFormModal from '@/components/member/MemberFormModal';
import MemberTable from '@/components/member/MemberTable';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useToast from '@/components/ui/useToast';
import { useMember } from '@/features/auth/member';
import { canManageMembers } from '@/lib/permission';
import {
  INVITE_VALID_DAYS,
  MOCK_INVITES,
  MOCK_MEMBERS,
  MOCK_MEMBER_ME_ID,
} from '@/mocks/member';
import { JOB } from '@/types/code';

import type { InviteAction } from '@/components/member/InviteTable';
import type { MemberFormValues } from '@/components/member/MemberFormModal';
import type { MemberAction } from '@/components/member/MemberTable';
import type { TeamInvite, TeamMember } from '@/mocks/member';

type ConfirmAction = Exclude<MemberAction, 'EDIT'>;

const CONFIRM_TEXT: Record<
  ConfirmAction,
  {
    title: string;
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
  TRANSFER: {
    title: '정말 대표 관리자 권한을 위임하시겠습니까?',
    description: '본인은 관리자 권한으로 변경됩니다.',
    confirmLabel: '위임',
  },
  REMOVE: {
    title: '팀에서 내보낼까요?',
    description: '이 멤버는 더 이상 팀의 기획서 · 이슈를 볼 수 없어요.',
    confirmLabel: '내보내기',
    danger: true,
  },
};

const PLAN_AND_DEV = [JOB.PLANNER, JOB.FRONTEND, JOB.BACKEND] as string[];

// 15a 멤버·역할 · 15b 멤버 초대 · 15d 멤버 메뉴 (대표 관리자) · 15e 보기 전용
const MemberPage = () => {
  const { team } = useMember();
  const { showToast } = useToast();
  const meId = MOCK_MEMBER_ME_ID;

  // TODO: 멤버 · 초대 API 연결 (#37)
  const [members, setMembers] = useState(() => [...MOCK_MEMBERS]);
  // TODO: authStore 연결 후 로그인 사용자 값으로 교체
  // 그 전에는 화면의 멤버 목록에서 내 권한을 읽음 (대표 위임 직후 관리 버튼이 사라지게)
  const canManage = canManageMembers({
    isOwner:
      team.isOwner &&
      members.find((member) => member.id === meId)?.role === 'OWNER',
  });
  const [invites, setInvites] = useState(() => [...MOCK_INVITES]);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TeamMember | null>(null);
  const [confirm, setConfirm] = useState<{
    action: ConfirmAction;
    member: TeamMember;
  } | null>(null);

  // 기획 · 개발 직무에 관리자가 이 사람 한 명뿐이면 해제 · 내보내기를 막음
  const isLastAdmin = (target: TeamMember) => {
    if (target.role === 'MEMBER') return false;
    if (!target.jobs.some((job) => PLAN_AND_DEV.includes(job))) return false;
    return !members.some(
      (member) =>
        member.id !== target.id &&
        member.role !== 'MEMBER' &&
        member.jobs.some((job) => PLAN_AND_DEV.includes(job)),
    );
  };

  const handleMemberAction = (action: MemberAction, member: TeamMember) => {
    if (action === 'EDIT') setEditTarget(member);
    else setConfirm({ action, member });
  };

  const applyConfirm = () => {
    if (!confirm) return;
    const { action, member } = confirm;
    if (action === 'REMOVE') {
      setMembers(members.filter((item) => item.id !== member.id));
      showToast({ message: `${member.name} 님을 팀에서 내보냈어요` });
    } else {
      setMembers(
        members.map((item) => {
          if (action === 'TRANSFER') {
            if (item.id === member.id) return { ...item, role: 'OWNER' };
            if (item.role === 'OWNER') return { ...item, role: 'ADMIN' };
            return item;
          }
          if (item.id !== member.id) return item;
          return {
            ...item,
            role: action === 'GRANT_ADMIN' ? 'ADMIN' : 'MEMBER',
          };
        }),
      );
      showToast({
        message:
          action === 'TRANSFER'
            ? `${member.name} 님에게 대표 관리자를 위임했어요`
            : action === 'GRANT_ADMIN'
              ? `${member.name} 님을 관리자로 지정했어요`
              : `${member.name} 님의 관리자 권한을 해제했어요`,
      });
    }
    setConfirm(null);
  };

  const handleInvite = async (
    values: MemberFormValues,
    via: 'LINK' | 'MAIL' | 'SAVE',
  ) => {
    // TODO: 초대 API 연결. 메일 발송 실패(500)면 "초대 메일 발송 중 오류가 발생했습니다. 링크 복사를 이용하거나 잠시 후 다시 시도해 주세요."
    if (via === 'LINK') {
      try {
        await navigator.clipboard.writeText(
          `https://plint.site/invite/mock-${Date.now()}`,
        );
      } catch {
        showToast({
          type: 'error',
          message: '링크를 복사하지 못했어요. 메일 보내기를 이용해 주세요.',
        });
        return;
      }
    }
    setInvites([
      ...invites,
      {
        id: Math.max(0, ...invites.map((invite) => invite.id)) + 1,
        email: values.email,
        jobs: values.jobs,
        fields: values.fields,
        status: 'SENT',
        daysLeft: INVITE_VALID_DAYS,
      },
    ]);
    setIsInviteOpen(false);
    showToast({
      message:
        via === 'LINK'
          ? `초대 링크가 복사되었습니다. (${INVITE_VALID_DAYS}일 뒤 만료)`
          : '초대 메일을 보냈습니다.',
    });
  };

  const handleInviteAction = (action: InviteAction, invite: TeamInvite) => {
    // TODO: 초대 다시 보내기 · 취소 · 승인 · 거절 API 연결. 승인 실패(500)면 "멤버 승인에 실패했습니다. 다시 시도해 주세요."
    const others = invites.filter((item) => item.id !== invite.id);
    if (action === 'RESEND') {
      setInvites(
        invites.map((item) =>
          item.id === invite.id
            ? { ...item, status: 'SENT', daysLeft: INVITE_VALID_DAYS }
            : item,
        ),
      );
      showToast({ message: '초대를 다시 보냈어요' });
      return;
    }
    setInvites(others);
    if (action === 'APPROVE') {
      setMembers([
        ...members,
        {
          id: Math.max(0, ...members.map((member) => member.id)) + 1,
          name: invite.email.split('@')[0],
          email: invite.email,
          role: 'MEMBER',
          jobs: invite.jobs,
          fields: invite.fields,
        },
      ]);
      showToast({ message: '멤버로 승인했어요' });
    } else {
      showToast({
        message:
          action === 'REJECT'
            ? '승인 요청을 거절했어요'
            : action === 'CANCEL'
              ? '초대를 취소했어요'
              : '초대를 삭제했어요',
      });
    }
  };

  const confirmText = confirm && CONFIRM_TEXT[confirm.action];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          멤버·역할
        </h1>
        {canManage && (
          <Button size="lg" onClick={() => setIsInviteOpen(true)}>
            + 멤버 초대
          </Button>
        )}
      </div>

      <MemberTable
        members={members}
        meId={meId}
        canManage={canManage}
        isLastAdmin={isLastAdmin}
        onAction={handleMemberAction}
      />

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
          <InviteTable invites={invites} onAction={handleInviteAction} />
        </section>
      )}

      {isInviteOpen && (
        <MemberFormModal
          mode="invite"
          title="멤버 초대"
          blockedEmails={{
            members: members.map((member) => member.email),
            invites: invites.map((invite) => invite.email),
          }}
          onClose={() => setIsInviteOpen(false)}
          onSubmit={(values, via) => void handleInvite(values, via)}
        />
      )}

      {editTarget && (
        <MemberFormModal
          mode="edit"
          title={`${editTarget.name} · 직무 · 분야 수정`}
          initialValues={editTarget}
          onClose={() => setEditTarget(null)}
          onSubmit={(values) => {
            // 마지막 기획 · 개발 관리자의 직무를 그 밖의 직무로만 바꾸면 관리자가 0명이 됨
            if (
              isLastAdmin(editTarget) &&
              !values.jobs.some((job) => PLAN_AND_DEV.includes(job))
            ) {
              showToast({
                type: 'error',
                message:
                  '기획·개발 직무에는 최소 1명 이상의 관리자가 존재해야 합니다.',
              });
              return;
            }
            setMembers(
              members.map((member) =>
                member.id === editTarget.id
                  ? { ...member, jobs: values.jobs, fields: values.fields }
                  : member,
              ),
            );
            setEditTarget(null);
            showToast({ message: '직무 · 분야를 바꿨어요' });
          }}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(confirm)}
        type={confirmText?.danger ? 'danger' : 'default'}
        title={confirmText?.title ?? ''}
        description={confirmText?.description}
        target={confirm?.member.name}
        confirmLabel={confirmText?.confirmLabel}
        onConfirm={applyConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
};

export default MemberPage;
