import ChipToggleGroup from '@/components/member/ChipToggleGroup';
import {
  FIELD_OPTIONS,
  LAST_ADMIN_REASON,
  ROLE_LABEL,
  jobsLabel,
} from '@/components/member/memberLabels';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import { cn } from '@/lib/cn';

import type { MemberAction, TeamMember } from '@/features/team/types';

interface MemberTableProps {
  members: TeamMember[];
  myMemberId: number;
  // 서버가 준 actions가 있는 줄만 끝에 … 메뉴 (대표 관리자에게만 옴)
  canManage: boolean;
  onAction: (action: MemberAction, member: TeamMember) => void;
}

// 15a 멤버 목록 · 15d 멤버 메뉴 · 15e 보기 전용
const MemberTable = ({
  members,
  myMemberId,
  canManage,
  onAction,
}: MemberTableProps) => (
  <table className="w-full table-fixed text-[13px] leading-normal">
    <thead>
      <tr className="border-b border-line text-left text-xs text-fg-sub">
        <th scope="col" className="w-[122px] px-4 py-3 font-normal">
          이름
        </th>
        <th scope="col" className="w-[112px] py-3 font-normal">
          권한
        </th>
        <th scope="col" className="w-[182px] py-3 font-normal">
          직무
        </th>
        <th scope="col" className="py-3 font-normal">
          분야
        </th>
        {canManage && (
          <th scope="col" className="w-14 py-3">
            <span className="sr-only">메뉴</span>
          </th>
        )}
      </tr>
    </thead>
    <tbody>
      {members.map((member) => {
        const actions = member.actions ?? [];
        const can = (action: MemberAction) => actions.includes(action);
        const hasRoleAction =
          can('GRANT_ADMIN') || can('REVOKE_ADMIN') || can('TRANSFER_OWNER');
        // 내 줄에는 해제 · 내보내기가 원래 없어서 안내도 빼고 보여 줌
        const isLastAdmin =
          member.blocked === 'LAST_JOB_ADMIN' && member.memberId !== myMemberId;
        return (
          <tr key={member.memberId} className="border-b border-line">
            <td className="truncate px-4 py-3">{member.name}</td>
            <td
              className={cn('py-3', member.role === 'OWNER' && 'font-semibold')}
            >
              {ROLE_LABEL[member.role]}
            </td>
            <td className="truncate py-3">{jobsLabel(member.jobs)}</td>
            <td className="py-3">
              <ChipToggleGroup
                label={`${member.name} 분야`}
                options={FIELD_OPTIONS}
                values={member.fields}
              />
            </td>
            {canManage && (
              <td className="py-3 text-center">
                {(actions.length > 0 || isLastAdmin) && (
                  <Dropdown
                    align="right"
                    triggerLabel={`${member.name} 메뉴`}
                    triggerClassName="flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-subtle"
                    trigger={<span aria-hidden="true">···</span>}
                  >
                    {can('EDIT_JOBS') && (
                      <DropdownItem
                        onClick={() => onAction('EDIT_JOBS', member)}
                      >
                        직무 · 분야 수정
                      </DropdownItem>
                    )}
                    {can('REVOKE_ADMIN') && (
                      <DropdownItem
                        onClick={() => onAction('REVOKE_ADMIN', member)}
                      >
                        관리자 해제
                      </DropdownItem>
                    )}
                    {can('TRANSFER_OWNER') && (
                      <DropdownItem
                        onClick={() => onAction('TRANSFER_OWNER', member)}
                      >
                        대표 관리자 위임
                      </DropdownItem>
                    )}
                    {can('GRANT_ADMIN') && (
                      <DropdownItem
                        onClick={() => onAction('GRANT_ADMIN', member)}
                      >
                        관리자로 지정
                      </DropdownItem>
                    )}
                    {can('REMOVE') && (
                      <>
                        {(can('EDIT_JOBS') || hasRoleAction) && (
                          <DropdownDivider />
                        )}
                        <DropdownItem
                          tone="danger"
                          onClick={() => onAction('REMOVE', member)}
                        >
                          팀에서 내보내기
                        </DropdownItem>
                      </>
                    )}
                    {/* 마지막 관리자는 서버가 해제 · 내보내기를 빼고 줌 */}
                    {isLastAdmin && (
                      <p className="max-w-[220px] px-2.5 pt-1 pb-1.5 text-[11px] leading-normal text-fg-muted">
                        {LAST_ADMIN_REASON}
                      </p>
                    )}
                  </Dropdown>
                )}
              </td>
            )}
          </tr>
        );
      })}
    </tbody>
  </table>
);

export default MemberTable;
