import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import AutoUpdateList from '@/components/task/AutoUpdateList';
import UpdateReviewCard from '@/components/task/UpdateReviewCard';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import {
  MOCK_TASK_STATE,
  MOCK_UPDATE_AUTO,
  MOCK_UPDATE_REVIEW,
  applyMockTaskUpdate,
} from '@/mocks/task';

import type { ReviewResolution } from '@/components/task/UpdateReviewCard';
import type { TaskListLocationState } from '@/pages/task/TaskListPage';

const AUTO_ITEMS = MOCK_UPDATE_AUTO.flatMap((group) =>
  group.items.map((item) => ({ ...item, requirement: group.requirement })),
);

// 10j 태스크 갱신안 · 10k 확인한 뒤 · 10l 남은 항목 확인 창
const TaskUpdatePage = () => {
  const navigate = useNavigate();
  // TODO: 갱신안 상세 API(TSK-07) 연결
  const [resolutions, setResolutions] = useState<
    Record<number, ReviewResolution>
  >({});
  const [enabledIds, setEnabledIds] = useState(
    AUTO_ITEMS.map((item) => item.id),
  );
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const hasUpdate = MOCK_TASK_STATE.pendingUpdate !== null;
  // 확인한 항목은 위로 올려 한 줄로 접음 (10k)
  const reviewItems = [...MOCK_UPDATE_REVIEW].sort(
    (a, b) => Number(!resolutions[a.id]) - Number(!resolutions[b.id]),
  );
  const remaining = MOCK_UPDATE_REVIEW.filter((item) => !resolutions[item.id]);
  const resolvedChanges = Object.values(resolutions).filter(
    (resolution) => resolution.isChange,
  );
  const enabledAuto = AUTO_ITEMS.filter((item) => enabledIds.includes(item.id));
  const applyCount = enabledAuto.length + resolvedChanges.length;

  const resolve = (id: number, resolution: ReviewResolution | undefined) => {
    setResolutions((prev) => {
      const next = { ...prev };
      if (resolution) next[id] = resolution;
      else delete next[id];
      return next;
    });
  };

  // TODO: 갱신안 적용 API(TSK-10) 연결. 남은 확인이 있으면 force로 보냄
  const apply = () => {
    const notified = new Set([
      ...enabledAuto.map((item) => item.assignee),
      ...Object.values(resolutions)
        .filter((resolution) => !resolution.isExcluded)
        .flatMap((resolution) => resolution.assignee ?? []),
    ]);
    // 체크를 풀었거나 뺐거나 확인하지 않은 항목은 '뺀 갱신안'으로 남음
    const skippedAuto = AUTO_ITEMS.filter(
      (item) => !enabledIds.includes(item.id),
    );
    const excluded = MOCK_UPDATE_REVIEW.filter(
      (item) => !resolutions[item.id] || resolutions[item.id].isExcluded,
    );
    const skippedCount = skippedAuto.length + excluded.length;
    const first = skippedAuto[0];
    applyMockTaskUpdate(
      skippedCount > 0
        ? {
            count: skippedCount,
            text: first
              ? `${first.requirement}의 ${first.change === 'ADD' ? '새 ' : ''}태스크예요.`
              : `${excluded[0].taskLabel} ${excluded[0].title} 항목이에요.`,
          }
        : null,
    );
    const state: TaskListLocationState = {
      applied: { count: applyCount, notifiedCount: notified.size },
    };
    navigate('/tasks', { state });
  };

  const requestApply = () => {
    if (remaining.length > 0) setIsConfirmOpen(true);
    else apply();
  };

  // 남은 첫 카드로 이동
  const showRemaining = () => {
    setIsConfirmOpen(false);
    const first = remaining[0];
    document
      .getElementById(`update-${first.id}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/tasks"
        className="w-fit text-[13px] leading-normal text-fg-sub hover:text-fg"
      >
        ← 태스크
      </Link>
      <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
        태스크 갱신안
      </h1>

      {!hasUpdate ? (
        <p className="rounded-xl bg-subtle px-6 py-12 text-center text-sm leading-normal font-semibold">
          적용할 갱신안이 없어요
        </p>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-[15px] leading-normal font-semibold">
              확인이 필요해요 · {MOCK_UPDATE_REVIEW.length}개
            </h2>
            {reviewItems.map((item) => (
              <div key={item.id} id={`update-${item.id}`}>
                <UpdateReviewCard
                  item={item}
                  resolution={resolutions[item.id]}
                  onResolve={(resolution) => resolve(item.id, resolution)}
                />
              </div>
            ))}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-[15px] leading-normal font-semibold">
              ✓ 바로 적용해도 괜찮아요
            </h2>
            <AutoUpdateList
              groups={MOCK_UPDATE_AUTO}
              enabledIds={enabledIds}
              onToggle={(id) =>
                setEnabledIds(
                  enabledIds.includes(id)
                    ? enabledIds.filter((item) => item !== id)
                    : [...enabledIds, id],
                )
              }
            />
          </section>

          <div className="sticky bottom-4 flex items-center gap-4 rounded-xl border border-line bg-subtle py-3 pr-3 pl-4 leading-normal">
            <p className="flex-1 text-[13px] text-fg-sub">
              {remaining.length > 0
                ? `확인할 것 ${remaining.length}개 남음`
                : '모두 확인했어요'}
            </p>
            <Button
              size="lg"
              disabled={applyCount === 0}
              onClick={requestApply}
            >
              적용하기
            </Button>
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={`확인할 것이 ${remaining.length}개 남았어요`}
        description={`확인 안 한 ${remaining.length}개는 나중에 적용할 수 있어요. ${applyCount}개만 먼저 적용할까요?`}
        confirmLabel="적용"
        cancelLabel="남은 항목 보기"
        onConfirm={() => {
          setIsConfirmOpen(false);
          apply();
        }}
        onCancel={showRemaining}
      />
    </div>
  );
};

export default TaskUpdatePage;
