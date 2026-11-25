import {
  ROLE_LABEL,
  fieldsLabel,
  jobsLabel,
} from '@/components/member/memberLabels';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import { cn } from '@/lib/cn';

import type { MemberAction, TeamMember } from '@/features/team/types';

interface MemberTableProps {
  members: TeamMember[];
  // 서버가 준 actions가 있는 줄만 끝에 … 메뉴 (대표 관리자에게만 옴)
  canManage: boolean;
  onAction: (action: MemberAction, member: TeamMember) => void;
}

// 초대 표와 칸을 맞춤: 이름 + 권한 = 이메일(234), 메뉴 칸 = 상태 + 동작(350) → 직무 · 분야가 같은 위치 · 같은 너비
// 이름 말고는 가운데 정렬
// (초대 표는 관리할 수 있을 때만 보여서 메뉴 칸이 늘 있음)
// 15a 멤버 목록 · 15d 멤버 메뉴 · 15e 보기 전용
const MemberTable = ({ members, canManage, onAction }: MemberTableProps) => (
  <table className="w-full table-fixed text-[13px] leading-normal [&_:is(th,td):not(:first-child,:last-child)]:px-3 [&_:is(th,td):not(:first-child,:last-child)]:text-center">
    <thead>
      <tr className="border-b border-line text-left text-xs text-fg-sub">
        <th scope="col" className="w-[122px] px-4 py-3 font-semibold">
          이름
        </th>
        <th scope="col" className="w-[112px] py-3 font-semibold">
          권한
        </th>
        <th scope="col" className="py-3 font-semibold">
          직무
        </th>
        <th scope="col" className="py-3 font-semibold">
          분야
        </th>
        {canManage && (
          <th scope="col" className="w-[350px] py-3">
            <span className="sr-only">메뉴</span>
          </th>
        )}
      </tr>
    </thead>
    <tbody>
      {members.map((member) => {
        const actions = member.actions ?? [];
        const can = (action: MemberAction) => actions.includes(action);
        return (
          <tr key={member.memberId} className="border-b border-line">
            <td className="truncate px-4 py-3">{member.name}</td>
            <td
              className={cn(
                'truncate py-3',
                member.role === 'OWNER' && 'font-semibold',
              )}
            >
              {ROLE_LABEL[member.role]}
            </td>
            <td className="truncate py-3">{jobsLabel(member.jobs)}</td>
            <td
              className={cn(
                'truncate py-3',
                member.fields.length === 0 && 'text-fg-muted',
              )}
            >
              {fieldsLabel(member.fields) || '-'}
            </td>
            {canManage && (
              <td className="py-3 pr-3.5">
                {actions.length > 0 && (
                  <Dropdown
                    align="right"
                    // 짧은 항목뿐이라 기본보다 좁게 (가장 긴 항목에 맞춰 늘어남)
                    widthClassName="min-w-32"
                    triggerLabel={`${member.name} 메뉴`}
                    triggerClassName="ml-auto flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-subtle"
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
                        {actions.some((action) => action !== 'REMOVE') && (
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
