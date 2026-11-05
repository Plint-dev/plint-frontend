import { Link } from 'react-router';

import { TEAM_RULE_CATEGORY_LABEL } from '@/components/team-rule/teamRuleLabels';
import Switch from '@/components/ui/Switch';
import { cn } from '@/lib/cn';

import type { TeamRule } from '@/mocks/teamRule';

interface TeamRuleTableProps {
  rules: TeamRule[];
  canManage: boolean;
  isEditing: boolean;
  onToggle: (rule: TeamRule) => void;
  onEdit: (rule: TeamRule) => void;
  onDelete: (rule: TeamRule) => void;
}

const ICON_BUTTON_CLASS =
  'flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-subtle hover:text-fg';

const PencilIcon = () => (
  <svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
  >
    <path
      d="M10.5 2.5l3 3L5 14H2v-3l8.5-8.5z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

const MinusCircleIcon = () => (
  <svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
  >
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
    <path
      d="M5.5 8h5"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

// 14a 팀 규칙 표 · 14b 관리 열림 (수정 · 삭제) · 14f 보기 전용
const TeamRuleTable = ({
  rules,
  canManage,
  isEditing,
  onToggle,
  onEdit,
  onDelete,
}: TeamRuleTableProps) => (
  <table className="w-full table-fixed text-[13px] leading-normal">
    <thead>
      <tr className="border-b border-line text-xs text-fg-sub">
        <th scope="col" className="px-4 py-3 text-left font-normal">
          규칙
        </th>
        <th scope="col" className="w-[100px] py-3 font-normal">
          분류
        </th>
        <th scope="col" className="w-[100px] py-3 font-normal">
          위반 이슈
        </th>
        <th scope="col" className="w-[84px] py-3 font-normal">
          사용
        </th>
        {isEditing && (
          <th scope="col" className="w-[92px] py-3 font-normal">
            수정/삭제
          </th>
        )}
      </tr>
    </thead>
    <tbody>
      {rules.map((rule) => (
        <tr
          key={rule.id}
          className={cn(
            'border-b border-line',
            !rule.isEnabled && 'text-fg-faint',
          )}
        >
          <td className="px-4 py-3.5">
            <span className="block truncate" title={rule.text}>
              {rule.text}
            </span>
          </td>
          <td className="py-3.5 text-center">
            {TEAM_RULE_CATEGORY_LABEL[rule.category]}
          </td>
          <td className="py-3.5 text-center">
            {rule.violationCount > 0 ? (
              // TODO: 위반 이슈 API 연결 후 그 규칙의 이슈만 거른 목록으로
              <Link
                to="/issues"
                className="font-semibold text-danger hover:underline"
              >
                {rule.violationCount}건 ›
              </Link>
            ) : (
              <>
                <span aria-hidden="true">–</span>
                <span className="sr-only">없음</span>
              </>
            )}
          </td>
          <td className="py-3.5">
            <span className="flex justify-center">
              {canManage ? (
                <Switch
                  label={`${rule.text} 사용`}
                  checked={rule.isEnabled}
                  onChange={() => onToggle(rule)}
                />
              ) : (
                <span className={rule.isEnabled ? 'text-fg' : undefined}>
                  {rule.isEnabled ? '사용 중' : '꺼짐'}
                </span>
              )}
            </span>
          </td>
          {isEditing && (
            <td className="py-3.5">
              <span className="flex justify-center gap-1">
                <button
                  type="button"
                  aria-label={`${rule.text} 수정`}
                  onClick={() => onEdit(rule)}
                  className={ICON_BUTTON_CLASS}
                >
                  <PencilIcon />
                </button>
                <button
                  type="button"
                  aria-label={`${rule.text} 삭제`}
                  onClick={() => onDelete(rule)}
                  className={ICON_BUTTON_CLASS}
                >
                  <MinusCircleIcon />
                </button>
              </span>
            </td>
          )}
        </tr>
      ))}
    </tbody>
  </table>
);

export default TeamRuleTable;
