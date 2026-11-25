import { fieldsLabel, jobsLabel } from '@/components/member/memberLabels';
import { cn } from '@/lib/cn';

import type { TeamInvite } from '@/features/team/types';

// 만료된 초대 취소는 화면에서 '삭제'로 보여 줌 (같은 API)
export type InviteAction = 'RESEND' | 'CANCEL';

// 수락하면 바로 멤버가 되므로 초대 중 표에는 수락 전 초대만 있음
export type ListedInviteStatus = 'SENT' | 'EXPIRED';

interface InviteTableProps {
  invites: TeamInvite[];
  // 처리 중인 초대들 (버튼을 막음)
  busyInviteIds: number[];
  onAction: (action: InviteAction, invite: TeamInvite) => void;
}

const STATUS_STYLE: Record<
  ListedInviteStatus,
  { dot: string; text: string; label: string }
> = {
  SENT: { dot: 'bg-dot-gray', text: 'text-fg-sub', label: '초대 보냄' },
  EXPIRED: { dot: 'bg-danger', text: 'text-danger', label: '만료됨' },
};

const TEXT_BUTTON_CLASS =
  'cursor-pointer text-[13px] leading-normal disabled:cursor-not-allowed disabled:opacity-50';

// 링크만 만든 초대는 수락 전까지 이메일이 없음
const LINK_INVITE_LABEL = '링크 초대';

// 15a 초대 중: 초대 보냄 · 만료됨 (대표 관리자만)
const InviteTable = ({
  invites,
  busyInviteIds,
  onAction,
}: InviteTableProps) => (
  <table className="w-full table-fixed text-[13px] leading-normal [&_:is(th,td):not(:first-child,:last-child)]:px-3 [&_:is(th,td):not(:first-child,:last-child)]:text-center">
    <thead>
      <tr className="border-b border-line text-left text-xs text-fg-sub">
        <th scope="col" className="w-[234px] px-4 py-3 font-semibold">
          이메일
        </th>
        <th scope="col" className="py-3 font-semibold">
          직무
        </th>
        <th scope="col" className="py-3 font-semibold">
          분야
        </th>
        <th scope="col" className="w-[200px] py-3 font-semibold">
          상태
        </th>
        <th scope="col" className="w-[150px] py-3">
          <span className="sr-only">할 일</span>
        </th>
      </tr>
    </thead>
    <tbody>
      {invites.map((invite) => {
        const style = STATUS_STYLE[invite.status as ListedInviteStatus];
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
            <td
              className={cn(
                'truncate py-3',
                invite.fields.length === 0 && 'text-fg-muted',
              )}
            >
              {fieldsLabel(invite.fields) || '-'}
            </td>
            <td className="py-3">
              <span
                className={cn(
                  'flex items-center justify-center gap-1.5',
                  style.text,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn('size-1.5 rounded-full', style.dot)}
                />
                {style.label}
                {invite.status === 'SENT' && invite.daysLeft != null && (
                  <span className="text-xs text-fg-muted">
                    {invite.daysLeft}일 남음
                  </span>
                )}
              </span>
            </td>
            <td className="py-3 pr-4">
              <span className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onAction('RESEND', invite)}
                  className={cn(TEXT_BUTTON_CLASS, 'font-medium text-primary')}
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
              </span>
            </td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

export default InviteTable;
