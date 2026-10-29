import { useNavigate } from 'react-router';
import type { ReactNode } from 'react';

import {
  PRIORITY_DESCRIPTION,
  PRIORITY_LABEL,
} from '@/components/requirement/requirementLabels';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import { REVIEW_FIELD_LABEL } from '@/mocks/review';

import type { Requirement, RequirementPriority } from '@/mocks/requirement';

interface RequirementDetailPanelProps {
  requirement: Requirement;
  // 관리자 + 기획만 우선순위를 고를 수 있음. 그 외는 읽기만
  canChangePriority: boolean;
  onPriorityChange: (priority: RequirementPriority) => void;
}

const PRIORITIES: RequirementPriority[] = ['MUST', 'SHOULD', 'COULD'];

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-start gap-3 text-[13px] leading-normal">
    <dt className="w-[88px] shrink-0 text-fg-sub">{label}</dt>
    <dd className="min-w-0 flex-1">{children}</dd>
  </div>
);

// 08a 오른쪽 상세 패널 · 08c 우선순위 고르기
const RequirementDetailPanel = ({
  requirement,
  canChangePriority,
  onPriorityChange,
}: RequirementDetailPanelProps) => {
  const navigate = useNavigate();
  const isDeleted = requirement.change === 'DELETED';
  const priorityText = `${PRIORITY_LABEL[requirement.priority]}${
    requirement.isPriorityConfirmed ? '' : ' · AI 추천'
  }`;

  const renderPriorityItem = (priority: RequirementPriority) => (
    <DropdownItem
      key={priority}
      isSelected={priority === requirement.priority}
      onClick={() => onPriorityChange(priority)}
      className="min-w-60 py-2.5"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">{PRIORITY_LABEL[priority]}</span>
        <span className="text-xs font-normal text-fg-muted">
          {PRIORITY_DESCRIPTION[priority]}
        </span>
      </span>
    </DropdownItem>
  );

  return (
    <div className="flex flex-col gap-3.5 leading-normal">
      {isDeleted && (
        <p className="text-[13px] font-medium text-danger">
          최신 버전에서 삭제된 요구사항입니다.
        </p>
      )}
      <h2 className="text-[15px] font-semibold">{requirement.label}</h2>
      <p
        className={isDeleted ? 'text-sm text-fg-muted line-through' : 'text-sm'}
      >
        {requirement.text}
      </p>

      {requirement.previous && (
        <>
          <p className="text-xs font-medium text-fg-sub">
            이전 문장 ({requirement.previous.version})
          </p>
          <p className="rounded-lg bg-fill px-3 py-2 text-[13px] text-fg-strong line-through">
            {requirement.previous.text}
          </p>
        </>
      )}

      <dl className="flex flex-col gap-3.5">
        {requirement.decision && (
          <>
            <Row label="결정">
              {requirement.decision.label} · {requirement.decision.date}
            </Row>
            <Row label="사유">{requirement.decision.reason}</Row>
          </>
        )}
        <Row label="출처">{requirement.source}</Row>
        <Row label="변경">{requirement.changeNote}</Row>
        <Row label="분야">
          {requirement.fields
            .map((field) => REVIEW_FIELD_LABEL[field])
            .join(', ')}
        </Row>
        <div className="flex items-center gap-3 text-[13px] leading-normal">
          <dt className="w-[88px] shrink-0 text-fg-sub">우선순위</dt>
          <dd>
            {canChangePriority && !isDeleted ? (
              <Dropdown
                align="right"
                triggerLabel={`우선순위, 현재 ${priorityText}`}
                triggerClassName="flex cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-surface py-[5px] pr-2 pl-2.5 aria-expanded:border-fg"
                trigger={
                  <>
                    <span
                      className={
                        requirement.isPriorityConfirmed ? '' : 'text-fg-faint'
                      }
                    >
                      {priorityText}
                    </span>
                    <ArrowDownIcon size={12} className="text-fg-muted" />
                  </>
                }
              >
                {PRIORITIES.map(renderPriorityItem)}
                <DropdownDivider />
                {renderPriorityItem('EXCLUDED')}
              </Dropdown>
            ) : (
              <span
                className={
                  requirement.isPriorityConfirmed ? '' : 'text-fg-faint'
                }
              >
                {priorityText}
              </span>
            )}
          </dd>
        </div>
      </dl>

      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        // TODO: 원문 검토에서 이 요구사항 위치로 스크롤 · 강조
        onClick={() =>
          navigate('/documents/review', {
            state: { requirement: requirement.label },
          })
        }
      >
        원문에서 보기
      </Button>
      <p className="text-xs text-fg-sub">문장 수정은 원문에서 할 수 있어요.</p>
    </div>
  );
};

export default RequirementDetailPanel;
