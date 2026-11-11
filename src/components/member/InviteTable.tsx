import ChipToggleGroup from '@/components/member/ChipToggleGroup';
import { FIELD_OPTIONS, jobsLabel } from '@/components/member/memberLabels';
import Button from '@/components/ui/Button';
import { cn } from '@/lib/cn';

import type { TeamInvite, TeamInviteStatus } from '@/features/team/types';

// 만료된 초대 취소는 화면에서 '삭제'로 보여 줌 (같은 API)
export type InviteAction = 'RESEND' | 'CANCEL' | 'APPROVE' | 'REJECT';

interface InviteTableProps {
  invites: TeamInvite[];
  // 처리 중인 초대들 (버튼을 막음)
  busyInviteIds: number[];
  onAction: (action: InviteAction, invite: TeamInvite) => void;
}

const STATUS_STYLE: Record<TeamInviteStatus, { dot: string; text: string }> = {
  SENT: { dot: 'bg-dot-gray', text: 'text-fg-sub' },
  EXPIRED: { dot: 'bg-danger', text: 'text-danger' },
  ACCEPTED: { dot: 'bg-conflict', text: 'font-medium text-conflict' },
};

const statusLabel = (invite: TeamInvite) => {
  if (invite.status === 'SENT') return '초대 보냄';
  if (invite.status === 'EXPIRED') return '만료됨';
  return '승인 대기';
};

const TEXT_BUTTON_CLASS =
  'cursor-pointer text-[13px] leading-normal disabled:cursor-not-allowed disabled:opacity-50';

// 링크만 만든 초대는 수락 전까지 이메일이 없음
const LINK_INVITE_LABEL = '링크 초대';

// 15a 초대 중: 초대 보냄 · 만료됨 · 승인 대기 (대표 관리자만)
const InviteTable = ({
  invites,
  busyInviteIds,
  onAction,
}: InviteTableProps) => (
  <table className="w-full table-fixed text-[13px] leading-normal">
    <thead>
      <tr className="border-b border-line text-left text-xs text-fg-sub">
        <th scope="col" className="w-[234px] px-4 py-3 font-normal">
          이메일
        </th>
        <th scope="col" className="w-[182px] py-3 font-normal">
          직무
        </th>
        <th scope="col" className="py-3 font-normal">
          분야
        </th>
        <th scope="col" className="w-[200px] py-3 font-normal">
          상태
        </th>
        <th scope="col" className="w-[150px] py-3">
          <span className="sr-only">할 일</span>
        </th>
      </tr>
    </thead>
    <tbody>
      {invites.map((invite) => {
        const style = STATUS_STYLE[invite.status] ?? STATUS_STYLE.SENT;
        const label = invite.email ?? LINK_INVITE_LABEL;
        const isBusy = busyInviteIds.includes(invite.inviteId);
        return (
          <tr key={invite.inviteId} className="border-b border-line">
            <td
              className={cn(
                'truncate px-4 py-3',
                !invite.email && 'text-fg-muted',
              )}
            >
              {label}
            </td>
            <td className="truncate py-3">{jobsLabel(invite.jobs)}</td>
            <td className="py-3">
              <ChipToggleGroup
                label={`${label} 분야`}
                options={FIELD_OPTIONS}
                values={invite.fields}
              />
            </td>
            <td className="py-3">
              <span className={cn('flex items-center gap-1.5', style.text)}>
                <span
                  aria-hidden="true"
                  className={cn('size-1.5 rounded-full', style.dot)}
                />
                {statusLabel(invite)}
                {invite.status === 'SENT' && invite.daysLeft != null && (
                  <span className="text-xs text-fg-muted">
                    {invite.daysLeft}일 남음
                  </span>
                )}
              </span>
            </td>
            <td className="py-3 pr-4">
              <span className="flex items-center justify-end gap-3">
                {invite.status === 'ACCEPTED' ? (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onAction('REJECT', invite)}
                      className={cn(TEXT_BUTTON_CLASS, 'text-fg-sub')}
                    >
                      거절
                    </button>
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() => onAction('APPROVE', invite)}
                    >
                      승인
                    </Button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onAction('RESEND', invite)}
                      className={cn(
                        TEXT_BUTTON_CLASS,
                        'font-medium text-primary',
                      )}
                    >
                      {invite.email ? '다시 보내기' : '기한 연장'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onAction('CANCEL', invite)}
                      className={cn(TEXT_BUTTON_CLASS, 'text-fg-sub')}
                    >
                      {invite.status === 'EXPIRED' ? '삭제' : '취소'}
                    </button>
                  </>
                )}
              </span>
            </td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

export default InviteTable;
