import { TEAM_RULE_CATEGORY_LABEL } from '@/components/team-rule/teamRuleLabels';
import Switch from '@/components/ui/Switch';
import { cn } from '@/lib/cn';

import type { TeamRule } from '@/features/team-rule/types';

// 저장 전 바뀐 상태 (null이면 저장된 그대로)
export type TeamRuleChange = 'NEW' | 'EDITED' | 'DELETED' | null;

export interface TeamRuleRow {
  // 저장된 규칙은 ruleId, 새 규칙은 임시 키
  key: string;
  rule: TeamRule;
  change: TeamRuleChange;
}

interface TeamRuleTableProps {
  rows: TeamRuleRow[];
  canManage: boolean;
  isEditing: boolean;
  onToggle: (row: TeamRuleRow) => void;
  onEdit: (row: TeamRuleRow) => void;
  onDelete: (row: TeamRuleRow) => void;
  // 삭제 예정을 되돌림
  onRestore: (row: TeamRuleRow) => void;
}

const CHANGE_LABEL: Record<Exclude<TeamRuleChange, null>, string> = {
  NEW: '새 규칙',
  EDITED: '바뀜',
  DELETED: '삭제 예정',
};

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

// 전체 · 한 개면 이름 · 여러 개면 '첫 이름 외 N개' (마우스를 올리면 전부)
const ProjectScope = ({ rule }: { rule: TeamRule }) => {
  if (rule.allProjects) return <>전체</>;
  const [first, ...rest] = rule.projects;
  // 고른 프로젝트를 모두 지웠으면 적용되는 곳이 없음
  if (!first) return <span className="text-fg-faint">없음</span>;
  const names = rule.projects.map((project) => project.name).join(', ');
  return (
    <span className="flex min-w-0 justify-center" title={names}>
      <span className="truncate">{first.name}</span>
      {rest.length > 0 && (
        <span className="shrink-0 text-fg-sub">&nbsp;외 {rest.length}개</span>
      )}
      <span className="sr-only">{`: ${names}`}</span>
    </span>
  );
};

// 14a 팀 규칙 표 · 14b 관리 열림 (수정 · 삭제) · 14f 보기 전용
// 바꾼 줄은 저장 전까지 표시만 하고, 아래 저장 바에서 한 번에 저장
const TeamRuleTable = ({
  rows,
  canManage,
  isEditing,
  onToggle,
  onEdit,
  onDelete,
  onRestore,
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
        <th scope="col" className="w-[160px] px-2 py-3 font-normal">
          적용 프로젝트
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
      {rows.map((row) => {
        const { rule, change } = row;
        const isDeleted = change === 'DELETED';
        return (
          <tr
            key={row.key}
            className={cn(
              'border-b border-line',
              (!rule.active || isDeleted) && 'text-fg-faint',
              change && change !== 'DELETED' && 'bg-primary-soft/40',
            )}
          >
            <td className="px-4 py-3.5">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={cn('truncate', isDeleted && 'line-through')}
                  title={rule.content}
                >
                  {rule.content}
                </span>
                {change && (
                  <span
                    className={cn(
                      'shrink-0 text-xs font-medium',
                      isDeleted ? 'text-danger' : 'text-primary',
                    )}
                  >
                    {CHANGE_LABEL[change]}
                  </span>
                )}
              </span>
            </td>
            <td className="py-3.5 text-center">
              {TEAM_RULE_CATEGORY_LABEL[rule.category]}
            </td>
            <td className="px-2 py-3.5 text-center">
              <ProjectScope rule={rule} />
            </td>
            <td className="py-3.5 text-center">
              {rule.violationCount > 0 ? (
                // 위반 이슈는 팀의 모든 프로젝트에 걸쳐 있어서, 헤더의 프로젝트 기준인 이슈 화면으로 연결하지 않음
                <span className="font-semibold text-danger">
                  {rule.violationCount}건
                </span>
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
                    label={`${rule.content} 사용`}
                    checked={rule.active}
                    disabled={isDeleted}
                    onChange={() => onToggle(row)}
                  />
                ) : (
                  <span className={rule.active ? 'text-fg' : undefined}>
                    {rule.active ? '사용 중' : '꺼짐'}
                  </span>
                )}
              </span>
            </td>
            {isEditing && (
              <td className="py-3.5">
                {isDeleted ? (
                  <span className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => onRestore(row)}
                      className="cursor-pointer text-xs font-medium text-primary hover:underline"
                    >
                      되돌리기
                    </button>
                  </span>
                ) : (
                  <span className="flex justify-center gap-1">
                    <button
                      type="button"
                      aria-label={`${rule.content} 수정`}
                      onClick={() => onEdit(row)}
                      className={ICON_BUTTON_CLASS}
                    >
                      <PencilIcon />
                    </button>
                    <button
                      type="button"
                      aria-label={`${rule.content} 삭제`}
                      onClick={() => onDelete(row)}
                      className={ICON_BUTTON_CLASS}
                    >
                      <MinusCircleIcon />
                    </button>
                  </span>
                )}
              </td>
            )}
          </tr>
        );
      })}
    </tbody>
  </table>
);

export default TeamRuleTable;
