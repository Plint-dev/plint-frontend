import ChipToggleGroup from '@/components/member/ChipToggleGroup';
import {
  FIELD_OPTIONS,
  ROLE_LABEL,
  jobsLabel,
} from '@/components/member/memberLabels';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import { cn } from '@/lib/cn';

import type { TeamMember } from '@/mocks/member';

export type MemberAction =
  'EDIT' | 'GRANT_ADMIN' | 'REVOKE_ADMIN' | 'TRANSFER' | 'REMOVE';

interface MemberTableProps {
  members: TeamMember[];
  meId: number;
  // 대표 관리자만 줄 끝 … 메뉴
  canManage: boolean;
  // 기획 · 개발 직무의 마지막 관리자라 관리자 해제 · 내보내기를 막을 멤버
  isLastAdmin: (member: TeamMember) => boolean;
  onAction: (action: MemberAction, member: TeamMember) => void;
}

const LAST_ADMIN_REASON =
  '기획·개발 직무에는 최소 1명 이상의 관리자가 존재해야 합니다.';

// 15a 멤버 목록 · 15d 멤버 메뉴 · 15e 보기 전용
const MemberTable = ({
  members,
  meId,
  canManage,
  isLastAdmin,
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
        const isMe = member.id === meId;
        const isOwner = member.role === 'OWNER';
        const lastAdmin = isLastAdmin(member);
        return (
          <tr key={member.id} className="border-b border-line">
            <td className="truncate px-4 py-3">{member.name}</td>
            <td className={cn('py-3', isOwner && 'font-semibold')}>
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
                <Dropdown
                  align="right"
                  triggerLabel={`${member.name} 메뉴`}
                  triggerClassName="flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-subtle"
                  trigger={<span aria-hidden="true">···</span>}
                >
                  <DropdownItem onClick={() => onAction('EDIT', member)}>
                    직무 · 분야 수정
                  </DropdownItem>
                  {!isMe && member.role === 'ADMIN' && (
                    <>
                      <DropdownItem
                        disabled={lastAdmin}
                        title={lastAdmin ? LAST_ADMIN_REASON : undefined}
                        onClick={() => onAction('REVOKE_ADMIN', member)}
                      >
                        관리자 해제
                      </DropdownItem>
                      <DropdownItem
                        onClick={() => onAction('TRANSFER', member)}
                      >
                        대표 관리자 위임
                      </DropdownItem>
                    </>
                  )}
                  {!isMe && member.role === 'MEMBER' && (
                    <DropdownItem
                      onClick={() => onAction('GRANT_ADMIN', member)}
                    >
                      관리자로 지정
                    </DropdownItem>
                  )}
                  {!isMe && (
                    <>
                      <DropdownDivider />
                      <DropdownItem
                        tone="danger"
                        disabled={lastAdmin}
                        title={lastAdmin ? LAST_ADMIN_REASON : undefined}
                        onClick={() => onAction('REMOVE', member)}
                      >
                        팀에서 내보내기
                      </DropdownItem>
                    </>
                  )}
                  {lastAdmin && !isMe && (
                    <p className="max-w-[220px] px-2.5 pt-1 pb-1.5 text-[11px] leading-normal text-fg-muted">
                      {LAST_ADMIN_REASON}
                    </p>
                  )}
                </Dropdown>
              </td>
            )}
          </tr>
        );
      })}
    </tbody>
  </table>
);

export default MemberTable;
