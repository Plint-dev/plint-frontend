import { useState } from 'react';
import { useLocation } from 'react-router';

import ChangeRow from '@/components/compare/ChangeRow';
import MoreList from '@/components/compare/MoreList';
import VersionSelect from '@/components/compare/VersionSelect';
import Button from '@/components/ui/Button';
import SegmentedControl from '@/components/ui/SegmentedControl';
import StatusDot from '@/components/ui/StatusDot';
import {
  MOCK_COMPARE_VERSIONS,
  MOCK_HAS_COMPARE_TARGET,
  MOCK_NEW_ISSUES,
  MOCK_VERSION_STEPS,
} from '@/mocks/compare';

import type { ChangeKind, NewIssueSeverity } from '@/mocks/compare';

type CompareFilter = 'ALL' | ChangeKind | 'NEW_ISSUE';

// 새 버전 확인(06e)을 마치고 '버전 비교 보기'로 들어온 경우
interface CompareLocationState {
  fromId?: string;
  toId?: string;
  isNewVersionChecked?: boolean;
}

const FILTER_OPTIONS: { value: CompareFilter; label: string }[] = [
  { value: 'ALL', label: '전체' },
  { value: 'CHANGED', label: '변경' },
  { value: 'ADDED', label: '추가' },
  { value: 'DELETED', label: '삭제' },
  { value: 'NEW_ISSUE', label: '새 이슈' },
];

// 05e 고른 종류가 없을 때 문구
const EMPTY_MESSAGE: Record<CompareFilter, string> = {
  ALL: '두 버전 사이에 바뀐 요구사항이 없어요',
  CHANGED: '이 두 버전 사이에 문장이 바뀐 요구사항이 없어요',
  ADDED: '이 두 버전 사이에 새로 생긴 요구사항이 없어요',
  DELETED: '이 두 버전 사이에 지워진 요구사항이 없어요',
  NEW_ISSUE: '이 두 버전 사이에 새로 생긴 이슈가 없어요',
};

const SEVERITY_BADGE: Record<
  NewIssueSeverity,
  {
    color: 'red' | 'yellow' | 'gray';
    typeColor: 'orange' | 'yellow' | 'gray';
    label: string;
  }
> = {
  HIGH: { color: 'red', typeColor: 'orange', label: '높음' },
  MEDIUM: { color: 'yellow', typeColor: 'yellow', label: '중간' },
  LOW: { color: 'gray', typeColor: 'gray', label: '낮음' },
};

const CHANGE_LIMIT = 5;
const ISSUE_LIMIT = 2;

const SECTION_TITLE_CLASS = 'text-[15px] leading-normal font-semibold';

// 05 기획서 버전 비교: 비교 (05a) · 버전 고르기 (05b) · 긴 문장 (05c) · 비교 대상 없음 (05d) · 고른 종류 없음 (05e)
const DocumentComparePage = () => {
  const locationState = (useLocation().state ?? {}) as CompareLocationState;
  // 새 버전 확인을 마치기 전 버전은 고를 수 없음
  const versions = MOCK_HAS_COMPARE_TARGET
    ? MOCK_COMPARE_VERSIONS.filter(
        (version) =>
          !version.isPendingCheck || locationState.isNewVersionChecked,
      )
    : MOCK_COMPARE_VERSIONS.slice(0, 1);
  const hasTarget = versions.length > 1;
  const latest = versions[versions.length - 1];
  const indexOf = (id: string) =>
    versions.findIndex((version) => version.id === id);

  const [fromId, setFromId] = useState(locationState.fromId ?? versions[0].id);
  const [toId, setToId] = useState(locationState.toId ?? latest.id);
  const [filter, setFilter] = useState<CompareFilter>('ALL');

  const fromIndex = indexOf(fromId);
  const toIndex = indexOf(toId);
  const from = hasTarget ? versions[fromIndex] : null;
  const to = hasTarget ? versions[toIndex] : null;

  // TODO: 버전 비교 API(DOC-14) 연결. 지금은 두 버전 사이 단계를 이어 붙임
  const steps = MOCK_VERSION_STEPS.filter((step) => {
    const stepIndex = indexOf(step.toId);
    return hasTarget && stepIndex > fromIndex && stepIndex <= toIndex;
  });
  const newIssues = MOCK_NEW_ISSUES.filter((issue) =>
    steps.some((step) => step.toId === issue.versionId),
  );
  const visibleSteps =
    filter === 'NEW_ISSUE'
      ? []
      : steps
          .map((step) => ({
            ...step,
            changes:
              filter === 'ALL'
                ? step.changes
                : step.changes.filter((change) => change.kind === filter),
          }))
          .filter((step) => step.changes.length > 0);
  const showsIssues =
    (filter === 'ALL' || filter === 'NEW_ISSUE') && newIssues.length > 0;
  const isEmpty = visibleSteps.length === 0 && !showsIssues;
  // 목록 펼침은 비교 조건이 바뀌면 처음으로 되돌림
  const listKey = `${fromId}-${toId}-${filter}`;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
        버전 비교
      </h1>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-3 text-xs leading-normal text-fg-muted">
        <VersionSelect
          label="앞 버전"
          versions={versions}
          value={from}
          latestId={latest.id}
          getDisabledReason={(version) => {
            const index = indexOf(version.id);
            if (index === toIndex) return '뒤에서 고른 버전';
            return index > toIndex ? '뒤 버전보다 이후' : null;
          }}
          onChange={setFromId}
        />
        {from && <span>{from.date}</span>}
        <span aria-hidden="true" className="mx-1 text-sm text-fg-sub">
          →
        </span>
        <VersionSelect
          label="뒤 버전"
          versions={versions}
          value={to}
          latestId={latest.id}
          getDisabledReason={(version) => {
            const index = indexOf(version.id);
            if (index === fromIndex) return '앞에서 고른 버전';
            return index < fromIndex ? '앞 버전보다 이전' : null;
          }}
          onChange={setToId}
        />
        {to && <span>{to.date}</span>}
        {to?.id === latest.id && (
          <StatusDot color="green" label="최신 버전" className="ml-1" />
        )}
        {hasTarget && (
          <SegmentedControl
            label="바뀐 종류"
            size="sm"
            value={filter}
            onChange={setFilter}
            options={FILTER_OPTIONS}
            className="ml-8"
          />
        )}
      </div>

      {!hasTarget ? (
        <p className="rounded-xl bg-subtle px-6 py-14 text-center text-sm leading-normal text-fg-sub">
          아직 비교할 대상이 없습니다.
        </p>
      ) : isEmpty ? (
        <div className="flex flex-col items-center gap-1.5 rounded-xl bg-subtle px-6 py-14 text-center leading-normal">
          <p className="text-sm font-medium">{EMPTY_MESSAGE[filter]}</p>
          {filter !== 'ALL' && (
            <>
              <p className="text-[13px] text-fg-sub">
                다른 종류를 고르거나 비교할 버전을 바꿔 보세요.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2.5"
                onClick={() => setFilter('ALL')}
              >
                전체 보기
              </Button>
            </>
          )}
        </div>
      ) : (
        <>
          {visibleSteps.map((step) => {
            const stepFrom = versions[indexOf(step.fromId)];
            const stepTo = versions[indexOf(step.toId)];
            return (
              <section key={step.toId} className="flex flex-col gap-3">
                <h2 className={SECTION_TITLE_CLASS}>
                  {stepFrom.label} → {stepTo.label}{' '}
                  <span className="ml-1.5 text-[13px] font-normal text-fg-sub">
                    {step.date} · {step.note} · {step.changes.length}개
                  </span>
                </h2>
                <MoreList
                  key={listKey}
                  items={step.changes}
                  limit={CHANGE_LIMIT}
                  renderItem={(change) => (
                    <ChangeRow
                      key={change.id}
                      change={change}
                      sourceVersionId={
                        change.kind === 'DELETED' ? step.fromId : step.toId
                      }
                    />
                  )}
                />
              </section>
            );
          })}

          {showsIssues && (
            <section className="flex flex-col gap-3">
              <h2 className={SECTION_TITLE_CLASS}>
                새로 생긴 이슈 · {newIssues.length}개
              </h2>
              <MoreList
                key={listKey}
                items={newIssues}
                limit={ISSUE_LIMIT}
                renderItem={(issue) => {
                  const badge = SEVERITY_BADGE[issue.severity];
                  return (
                    <li
                      key={issue.id}
                      className="flex items-center gap-2.5 border-t border-line px-4 py-3.5 first:border-t-0"
                    >
                      <StatusDot
                        color={badge.typeColor}
                        label={issue.typeLabel}
                      />
                      <StatusDot color={badge.color} label={badge.label} />
                      <span className="text-sm leading-normal">
                        {issue.text}
                      </span>
                    </li>
                  );
                }}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default DocumentComparePage;
