import { useNavigate } from 'react-router';
import type { ReactNode } from 'react';

import { getPriorityText } from '@/components/requirement/requirementLabels';
import {
  PriorityLabel,
  UnconfirmedText,
} from '@/components/requirement/PriorityText';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import { formatMonthDay } from '@/lib/date';
import { FIELD_LABEL } from '@/types/code';
import RefCode from '@/components/common/RefCode';

import type {
  RequirementDetail,
  RequirementListItem,
  RequirementPriority,
} from '@/features/requirement/types';

interface RequirementDetailPanelProps {
  // 목록 값으로 먼저 그리고, 상세(REQ-02)가 오면 이전 문장 · 결정 · 섹션을 더함
  requirement: RequirementListItem;
  detail: RequirementDetail | undefined;
  isDetailError: boolean;
  onDetailRetry: () => void;
  // 저장하는 동안 다시 고르지 않게 막음 (드롭다운은 그대로 둬 포커스 유지)
  isPriorityUpdating: boolean;
  // 관리자 + 기획만 우선순위를 고를 수 있음. 그 외는 읽기만
  canChangePriority: boolean;
  onPriorityChange: (priority: RequirementPriority) => void;
  // 패널 닫기 (선택 해제)
  onClose: () => void;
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
  detail,
  isDetailError,
  onDetailRetry,
  isPriorityUpdating,
  canChangePriority,
  onPriorityChange,
  onClose,
}: RequirementDetailPanelProps) => {
  const navigate = useNavigate();
  const isDeleted = requirement.deleted;
  const isConfirmed = requirement.priorityConfirmed;
  const priorityText = getPriorityText(requirement.priority, isConfirmed);

  const renderPriorityItem = (priority: RequirementPriority) => (
    <DropdownItem
      key={priority}
      isSelected={priority === requirement.priority}
      onClick={() => {
        if (!isPriorityUpdating) onPriorityChange(priority);
      }}
    >
      <PriorityLabel priority={priority} />
    </DropdownItem>
  );

  return (
    <div className="flex flex-col gap-3.5 leading-normal">
      {isDeleted && (
        <p className="text-[13px] font-medium text-danger">
          최신 버전에서 삭제된 요구사항입니다.
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold">{requirement.label}</h2>
        {/* 태스크 추가 패널과 같은 닫기 */}
        <button
          type="button"
          aria-label="상세 닫기"
          onClick={onClose}
          className="cursor-pointer px-1 text-fg-muted hover:text-fg"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
      <p
        className={isDeleted ? 'text-sm text-fg-muted line-through' : 'text-sm'}
      >
        {requirement.text}
      </p>

      {detail?.previous && (
        <>
          <p className="text-xs font-medium text-fg-sub">
            이전 문장 ({detail.previous.version})
          </p>
          <p className="rounded-lg bg-fill px-3 py-2 text-[13px] text-fg-strong line-through">
            {detail.previous.text}
          </p>
        </>
      )}

      {isDetailError && (
        <p role="alert" className="text-xs text-fg-sub">
          이전 문장 · 결정 · 출처를 불러오지 못했어요.{' '}
          <button
            type="button"
            onClick={onDetailRetry}
            className="cursor-pointer font-medium text-primary"
          >
            다시 시도
          </button>
        </p>
      )}

      <dl className="flex flex-col gap-3.5">
        {detail?.decision && (
          <>
            <Row label="결정">
              <RefCode label={detail.decision.label} />
              <span className="ml-2">
                {formatMonthDay(detail.decision.decidedAt)}
              </span>
            </Row>
            <Row label="사유">{detail.decision.reason}</Row>
          </>
        )}
        {/* TODO: 문단 위치 · 변경 내용(v2에서 수정)은 REQ-02에 없어 섹션만 (백엔드 이슈 요청) */}
        {detail?.section && <Row label="출처">{detail.section}</Row>}
        <Row label="분야">
          {requirement.fields.map((field) => FIELD_LABEL[field]).join(', ')}
        </Row>
        <div className="flex items-center gap-3 text-[13px] leading-normal">
          <dt className="w-[88px] shrink-0 text-fg-sub">우선순위</dt>
          {/* 확인 전은 고르기 버튼 밖 오른쪽에 작은 회색 글씨로 */}
          <dd className="flex items-center gap-2">
            {canChangePriority && !isDeleted ? (
              <Dropdown
                align="right"
                widthClassName="min-w-32"
                // 상세 패널이 스크롤되는 영역이라 목록이 패널 밖(왼쪽)으로 나가면 잘림
                isFixed
                triggerLabel={`우선순위, 현재 ${priorityText}`}
                triggerClassName="flex cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-surface py-[5px] pr-2 pl-2.5 aria-expanded:border-fg"
                trigger={
                  <>
                    <PriorityLabel priority={requirement.priority} />
                    <ArrowDownIcon size={12} className="text-fg-muted" />
                  </>
                }
              >
                {PRIORITIES.map(renderPriorityItem)}
                <DropdownDivider />
                {renderPriorityItem('EXCLUDED')}
              </Dropdown>
            ) : (
              <PriorityLabel priority={requirement.priority} />
            )}
            {!isConfirmed && <UnconfirmedText />}
          </dd>
        </div>
      </dl>

      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        onClick={() =>
          navigate('/documents/review', {
            // 이슈가 없는 요구사항은 원문에 밑줄(R-번호)이 없어 위치(source)로 찾음.
            // 삭제된 요구사항의 위치는 앞 버전 기준이라 넘기지 않음
            state: {
              requirement: requirement.label,
              source:
                !requirement.deleted && detail?.start != null
                  ? {
                      start: detail.start,
                      end: detail.end ?? null,
                      text: detail.text,
                    }
                  : undefined,
            },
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
