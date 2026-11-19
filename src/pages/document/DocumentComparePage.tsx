import { useState } from 'react';
import { Link, useLocation } from 'react-router';

import ChangeRow from '@/components/compare/ChangeRow';
import MoreList from '@/components/compare/MoreList';
import VersionSelect from '@/components/compare/VersionSelect';
import {
  DETECT_TYPE,
  SEVERITY,
  toConflictType,
} from '@/components/issue/issueLabels';
import Button from '@/components/ui/Button';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import { filterChipClass } from '@/components/ui/filterChip';
import StatusDot from '@/components/ui/StatusDot';
import PageTop from '@/components/layout/PageTop';
import { useVersionCompare, useVersions } from '@/features/document/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import { ApiError } from '@/lib/apiError';

import type {
  ChangeKind,
  CompareVersion,
  RequirementChange,
} from '@/components/compare/types';
import type {
  CompareRow,
  CompareStep,
  DocumentSource,
} from '@/features/document/types';

type CompareFilter = 'ALL' | ChangeKind | 'NEW_ISSUE';

// 새 버전 확인(06e)을 마치고 '버전 비교 보기'로 들어온 경우 (versionId 또는 버전 이름 v2)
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

// 버전이 생긴 이유 (결정이면 반영한 이슈 번호를 붙임)
const SOURCE_NOTE: Record<DocumentSource, string> = {
  UPLOAD: '새 파일 업로드',
  PASTE: '붙여넣어 올림',
  DECISION: '결정 반영',
  MANUAL_ADD: '요구사항 직접 추가',
};

// 서버 날짜(2026-10-08 또는 ISO 시각) → 10/8
const toShortDate = (value: string) => {
  const [, month, day] = value.slice(0, 10).split('-');
  return `${Number(month)}/${Number(day)}`;
};

const toChange = (row: CompareRow, stepId: number): RequirementChange => ({
  id: `${stepId}-${row.requirementId}`,
  kind: row.type === 'MODIFIED' ? 'CHANGED' : row.type,
  label: row.label,
  section: row.section ?? '',
  before: row.oldText ?? undefined,
  after: row.newText ?? undefined,
  issueLabel: row.decisionLabel ?? undefined,
});

const stepNote = (step: CompareStep) => {
  if (step.reason !== 'DECISION') return SOURCE_NOTE[step.reason];
  const labels = [
    ...new Set(step.rows.flatMap((row) => row.decisionLabel ?? [])),
  ];
  return labels.length > 0
    ? `결정 ${labels.join(' · ')} 반영`
    : SOURCE_NOTE.DECISION;
};

// 검색: R-번호 · 섹션 · 바뀌기 전 · 후 문장 · 결정 이슈 번호 (대소문자 무시)
const matchesChange = (change: RequirementChange, keyword: string) =>
  [
    change.label,
    change.section,
    change.before,
    change.after,
    change.issueLabel,
  ].some((text) => text?.toLowerCase().includes(keyword));

const CHANGE_LIMIT = 5;
const ISSUE_LIMIT = 2;

const SECTION_TITLE_CLASS = 'text-[15px] leading-normal font-semibold';

// 05 기획서 버전 비교: 비교 (05a) · 버전 고르기 (05b) · 긴 문장 (05c) · 비교 대상 없음 (05d) · 고른 종류 없음 (05e)
const DocumentComparePage = () => {
  const locationState = (useLocation().state ?? {}) as CompareLocationState;
  const { projectsQuery, project } = useCurrentProject();
  const versionsQuery = useVersions(project?.projectId);
  // 새 버전 확인을 마치기 전 버전은 고를 수 없음 (방금 확인을 마치고 들어왔으면 고를 수 있음)
  const versions: CompareVersion[] = [...(versionsQuery.data ?? [])]
    .filter((item) => item.selectable || locationState.isNewVersionChecked)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((item) => ({
      id: String(item.versionId),
      label: item.version,
      date: toShortDate(item.createdAt),
    }));
  const hasTarget = versions.length > 1;
  const latest = versions.at(-1) ?? null;
  const indexOf = (id: string | null) =>
    versions.findIndex((version) => version.id === id);
  const idOf = (key: string | undefined) =>
    versions.find((version) => version.id === key || version.label === key)
      ?.id ?? null;

  // 항상 이웃한 두 버전만 비교 → 뒤 버전만 고르고 앞 버전은 바로 앞 버전
  const [pickedToId, setToId] = useState<string | null>(null);
  const [filter, setFilter] = useState<CompareFilter>('ALL');
  // 비교 결과(DOC-14)는 한 번에 다 받으니 화면에서 거름
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLowerCase();
  const filterLabel =
    FILTER_OPTIONS.find((option) => option.value === filter)?.label ?? '전체';

  // 고르기 전에는 들어올 때 받은 뒤 버전(없으면 받은 앞 버전의 바로 다음), 그것도 없으면 최신
  // 받은 두 버전이 이웃이 아니면 뒤 버전 기준으로 앞 버전을 맞춤
  const initialToIndex = () => {
    const toIndexFromState = indexOf(idOf(locationState.toId));
    if (toIndexFromState >= 0) return toIndexFromState;
    const fromIndexFromState = indexOf(idOf(locationState.fromId));
    if (fromIndexFromState >= 0) return fromIndexFromState + 1;
    return versions.length - 1;
  };
  const toIndex = Math.max(
    1,
    Math.min(
      versions.length - 1,
      pickedToId !== null ? indexOf(pickedToId) : initialToIndex(),
    ),
  );
  const fromIndex = toIndex - 1;
  const from = hasTarget ? versions[fromIndex] : null;
  const to = hasTarget ? versions[toIndex] : null;
  const fromId = from?.id ?? null;
  const toId = to?.id ?? null;
  // 앞 버전 목록은 최신 빼고, 뒤 버전 목록은 처음 버전 빼고
  const fromOptions = versions.slice(0, -1);
  const toOptions = versions.slice(1);

  const compareQuery = useVersionCompare(
    project?.projectId,
    from && to && fromIndex < toIndex
      ? { from: Number(from.id), to: Number(to.id) }
      : null,
  );
  const compare = compareQuery.data;

  // 단계마다 바로 앞 버전 (첫 단계는 앞 버전)
  const steps = (compare?.steps ?? []).map((step, index, all) => ({
    fromId: String(
      index === 0 ? compare?.from.versionId : all[index - 1].versionId,
    ),
    fromLabel:
      index === 0 ? (compare?.from.version ?? '') : all[index - 1].version,
    toId: String(step.versionId),
    toLabel: step.version,
    date: toShortDate(step.date),
    note: stepNote(step),
    changes: step.rows.map((row) => toChange(row, step.versionId)),
  }));
  const allNewIssues = compare?.newIssues ?? [];
  // 바뀐 종류로 먼저 거르고, 검색어가 있으면 그 안에서 한 번 더
  const kindSteps =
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
  const kindIssues =
    filter === 'ALL' || filter === 'NEW_ISSUE' ? allNewIssues : [];
  const visibleSteps = keyword
    ? kindSteps
        .map((step) => ({
          ...step,
          changes: step.changes.filter((change) =>
            matchesChange(change, keyword),
          ),
        }))
        .filter((step) => step.changes.length > 0)
    : kindSteps;
  const newIssues = keyword
    ? kindIssues.filter((issue) => issue.title.toLowerCase().includes(keyword))
    : kindIssues;
  const showsIssues = newIssues.length > 0;
  const isEmpty = visibleSteps.length === 0 && !showsIssues;
  // 바뀐 종류로는 남았는데 검색어 때문에 비면 검색 결과 없음
  const isSearchEmpty =
    isEmpty &&
    keyword !== '' &&
    (kindSteps.length > 0 || kindIssues.length > 0);
  // 목록 펼침은 비교 조건 · 검색어가 바뀌면 처음으로 되돌림
  const listKey = `${fromId}-${toId}-${filter}-${keyword}`;

  const failedQuery = [projectsQuery, versionsQuery, compareQuery].find(
    (query) => query.isError,
  );
  const isNotAnalyzed =
    compareQuery.error instanceof ApiError &&
    compareQuery.error.code === 'DOC_409_NOT_ANALYZED';
  const isLoading =
    projectsQuery.isPending ||
    (project !== null && versionsQuery.isPending) ||
    (hasTarget && compareQuery.isPending);

  const body = () => {
    if (isNotAnalyzed) {
      return (
        <p className="rounded-xl bg-subtle px-6 py-14 text-center text-sm leading-normal text-fg-sub">
          AI 분석이 끝나지 않은 버전이 있어요. 분석이 끝난 뒤 다시 비교해
          주세요.
        </p>
      );
    }
    if (failedQuery) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-xl bg-subtle px-6 py-14 text-center leading-normal">
          <p className="text-sm font-medium">버전 비교를 불러오지 못했어요</p>
          <Button
            variant="outline"
            size="sm"
            isLoading={failedQuery.isRefetching}
            onClick={() => void failedQuery.refetch()}
          >
            다시 시도
          </Button>
        </div>
      );
    }
    if (isLoading) return null;
    if (!hasTarget) {
      return (
        <p className="rounded-xl bg-subtle px-6 py-14 text-center text-sm leading-normal text-fg-sub">
          아직 비교할 대상이 없습니다.
        </p>
      );
    }
    if (isSearchEmpty) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-xl bg-subtle px-6 py-14 text-center leading-normal">
          <p className="text-sm font-medium">
            &apos;{query.trim()}&apos;에 맞는 변경 사항이 없어요
          </p>
          <Button variant="outline" size="sm" onClick={() => setQuery('')}>
            검색 지우기
          </Button>
        </div>
      );
    }
    if (isEmpty) {
      return (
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
      );
    }
    return (
      <>
        {visibleSteps.map((step) => (
          <section key={step.toId} className="flex flex-col gap-3">
            <h2 className={SECTION_TITLE_CLASS}>
              {step.fromLabel} → {step.toLabel}{' '}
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
        ))}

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
                const type = toConflictType(issue.detectType);
                const severity = SEVERITY[issue.severity];
                return (
                  <li
                    key={issue.issueId}
                    className="flex items-center gap-2.5 border-t border-line px-4 py-3.5 first:border-t-0"
                  >
                    {type && (
                      <StatusDot
                        color={DETECT_TYPE[type].color}
                        label={DETECT_TYPE[type].label}
                      />
                    )}
                    <StatusDot color={severity.color} label={severity.label} />
                    <Link
                      to={`/issues/${issue.issueId}`}
                      className="text-sm leading-normal hover:text-primary hover:underline"
                    >
                      {issue.title}
                    </Link>
                  </li>
                );
              }}
            />
          </section>
        )}
      </>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageTop gap={6}>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          버전 비교
        </h1>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-3 text-xs leading-normal text-fg-muted">
          <VersionSelect
            label="앞 버전"
            versions={fromOptions}
            value={from}
            latestId={latest?.id ?? null}
            // 앞 버전을 고르면 뒤 버전은 바로 다음 버전
            onChange={(id) => setToId(versions[indexOf(id) + 1]?.id ?? null)}
          />
          {from && <span>{from.date}</span>}
          <span aria-hidden="true" className="mx-1 text-sm text-fg-sub">
            →
          </span>
          <VersionSelect
            label="뒤 버전"
            versions={toOptions}
            value={to}
            latestId={latest?.id ?? null}
            onChange={setToId}
          />
          {to && <span>{to.date}</span>}
          {to && to.id === latest?.id && (
            <StatusDot color="green" label="최신 버전" className="ml-1" />
          )}
          {/* 바뀐 종류: 다른 목록 화면 필터와 같은 회색 칩 드롭다운. 항상 보이고, 비교할 버전이 없으면 꺼 둠 (버전 고르기 빈 칩과 같은 모양) */}
          <div className="ml-8">
            {!hasTarget ? (
              <span
                aria-disabled="true"
                className="flex h-8 cursor-not-allowed items-center gap-1 rounded-lg border border-line bg-subtle px-3 text-[13px] leading-normal font-medium text-fg-disabled"
              >
                바뀐 종류: {filterLabel}
                <ArrowDownIcon size={12} />
              </span>
            ) : (
              <Dropdown
                triggerLabel={`바뀐 종류, 현재 ${filterLabel}`}
                triggerClassName={filterChipClass(filter !== 'ALL')}
                trigger={
                  <>
                    바뀐 종류: {filterLabel}
                    <ArrowDownIcon size={12} />
                  </>
                }
              >
                {FILTER_OPTIONS.map((option) => (
                  <DropdownItem
                    key={option.value}
                    isSelected={filter === option.value}
                    onClick={() => setFilter(option.value)}
                  >
                    {option.label}
                  </DropdownItem>
                ))}
              </Dropdown>
            )}
          </div>
          {/* 필터 다음 검색 (남는 폭을 채움, 좁으면 줄바꿈). 요구사항 · 이슈 목록과 같은 모양 */}
          {/* 항상 보이고, 비교할 버전이 없으면(2개 미만) 꺼 둠 */}
          <input
            type="search"
            aria-label="변경 사항 검색"
            placeholder="문장, R-번호 검색"
            value={query}
            disabled={!hasTarget}
            onChange={(event) => setQuery(event.target.value)}
            className="h-10 min-w-[240px] flex-1 rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal text-fg outline-none placeholder:text-fg-sub focus:border-primary disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-60"
          />
        </div>
      </PageTop>

      {body()}
    </div>
  );
};

export default DocumentComparePage;
