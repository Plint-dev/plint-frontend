import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import AutoUpdateList from '@/components/task/AutoUpdateList';
import UpdateReviewCard from '@/components/task/UpdateReviewCard';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import {
  useApplyUpdate,
  useHandleUpdateItem,
  usePendingUpdates,
  useTaskUpdate,
} from '@/features/task/hooks';
import { taskApi } from '@/features/task/api';
import { useCurrentProject } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';

import type {
  TaskUpdateDetail,
  TaskUpdateItemRequest,
  TaskUpdateReview,
} from '@/features/task/types';
import type { TaskListLocationState } from '@/pages/task/TaskListPage';
import type { ReactNode } from 'react';

const UPDATE_ERROR_MESSAGES = {
  TASK_404_BATCH_NOT_FOUND: '갱신안을 찾을 수 없어요.',
  TASK_409_BATCH_APPLIED: '이미 적용한 갱신안이에요.',
};

const heading = (
  <PageTop gap={6}>
    <Link
      to="/tasks"
      className="w-fit text-[13px] leading-normal text-fg-sub hover:text-fg"
    >
      ← 태스크
    </Link>
    <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
      태스크 갱신안
    </h1>
  </PageTop>
);

const Message = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col gap-6">
    {heading}
    <div className="flex flex-col items-center gap-4 rounded-xl bg-subtle px-6 py-12 text-center text-sm leading-normal">
      {children}
    </div>
  </div>
);

// 적용 전 항목만 (앞서 적용한 항목은 숨김)
const isOpenItem = (item: { status: string }) => item.status !== 'APPLIED';

// 확인 항목 중 아직 처리를 고르지 않은 것
const isUnchecked = (item: TaskUpdateReview) =>
  item.status === 'PENDING' && item.action === null;

// 10j 태스크 갱신안 · 10k 확인한 뒤 · 10l 남은 항목 확인 창
// 목록 배너에서 batchId를 받음. 없으면 대기 중 갱신안(TSK-06)의 첫 갱신안
const TaskUpdatePage = () => {
  const [searchParams] = useSearchParams();
  const { projectsQuery, project } = useCurrentProject();
  const paramId = Number(searchParams.get('batchId'));
  const hasParam = Number.isInteger(paramId) && paramId > 0;
  const pendingQuery = usePendingUpdates(
    project?.projectId ?? 0,
    !hasParam && project !== null,
  );
  const batchId = hasParam
    ? paramId
    : (pendingQuery.data?.pending?.batchId ?? undefined);

  if (projectsQuery.isPending || (!hasParam && pendingQuery.isPending)) {
    return null;
  }
  if (!project) {
    return (
      <Message>
        <p className="font-semibold">적용할 갱신안이 없어요</p>
      </Message>
    );
  }
  if (batchId === undefined) {
    return (
      <Message>
        {pendingQuery.isError ? (
          <p className="text-fg-sub">{getErrorMessage(pendingQuery.error)}</p>
        ) : (
          <p className="font-semibold">적용할 갱신안이 없어요</p>
        )}
      </Message>
    );
  }
  return (
    <TaskUpdateContent
      key={batchId}
      projectId={project.projectId}
      batchId={batchId}
    />
  );
};

const TaskUpdateContent = ({
  projectId,
  batchId,
}: {
  projectId: number;
  batchId: number;
}) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const updateQuery = useTaskUpdate(batchId);
  const handleItem = useHandleUpdateItem(projectId, batchId);
  const applyUpdate = useApplyUpdate(projectId);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isExcluding, setIsExcluding] = useState(false);

  if (updateQuery.isPending) return null;
  if (updateQuery.isError) {
    return (
      <Message>
        <p className="text-fg-sub">
          {getErrorMessage(updateQuery.error, UPDATE_ERROR_MESSAGES)}
        </p>
        <Button variant="outline" onClick={() => void updateQuery.refetch()}>
          다시 시도
        </Button>
      </Message>
    );
  }

  const detail: TaskUpdateDetail = updateQuery.data;
  const reviewItems = detail.needsReview.filter(isOpenItem);
  const autoGroups = detail.auto
    .map((group) => ({ ...group, items: group.items.filter(isOpenItem) }))
    .filter((group) => group.items.length > 0);
  const autoItems = autoGroups.flatMap((group) => group.items);

  if (reviewItems.length === 0 && autoItems.length === 0) {
    return (
      <Message>
        <p className="font-semibold">적용할 갱신안이 없어요</p>
      </Message>
    );
  }

  // 확인한 항목은 위로 올려 한 줄로 접음 (10k)
  const sortedReview = [...reviewItems].sort(
    (a, b) => Number(isUnchecked(a)) - Number(isUnchecked(b)),
  );
  const remaining = reviewItems.filter(isUnchecked);
  // 이번에 적용하는 항목: 체크한 바로 적용 항목 + 처리를 고른 확인 항목
  const applyCount =
    autoItems.filter((item) => item.status === 'PENDING').length +
    reviewItems.filter(
      (item) => item.status === 'PENDING' && item.action !== null,
    ).length;
  const isSaving = handleItem.isPending || applyUpdate.isPending || isExcluding;

  // 뺀 항목을 다시 처리하면 먼저 다시 넣음
  const handle = async (
    item: { itemId: number; status: string },
    request: TaskUpdateItemRequest,
  ) => {
    try {
      if (
        item.status === 'SKIPPED' &&
        request.action !== 'EXCLUDE' &&
        request.action !== 'INCLUDE'
      ) {
        await taskApi.handleItem(item.itemId, { action: 'INCLUDE' });
      }
      await handleItem.mutateAsync({ itemId: item.itemId, request });
    } catch (error) {
      showApiError(error);
      void updateQuery.refetch();
    }
  };

  const apply = async () => {
    setIsConfirmOpen(false);
    try {
      // 확인하지 않은 항목은 이번에 빼서 '뺀 갱신안'으로 남김 (나중에 적용)
      if (remaining.length > 0) {
        setIsExcluding(true);
        for (const item of remaining) {
          await taskApi.handleItem(item.itemId, { action: 'EXCLUDE' });
        }
      }
      const result = await applyUpdate.mutateAsync({ batchId });
      const count =
        result.applied.add + result.applied.modify + result.applied.delete;
      const state: TaskListLocationState = {
        applied: { batchId, count, undoUntil: result.undoUntil },
      };
      navigate('/tasks', { state });
    } catch (error) {
      if (isApiError(error, 'TASK_409_BATCH_APPLIED')) {
        showToast({
          type: 'error',
          message: UPDATE_ERROR_MESSAGES.TASK_409_BATCH_APPLIED,
        });
      } else {
        showApiError(error);
      }
      void updateQuery.refetch();
    } finally {
      setIsExcluding(false);
    }
  };

  const requestApply = () => {
    if (remaining.length > 0) setIsConfirmOpen(true);
    else void apply();
  };

  // 남은 첫 카드로 이동
  const showRemaining = () => {
    setIsConfirmOpen(false);
    document
      .getElementById(`update-${remaining[0]?.itemId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="flex flex-col gap-6">
      {heading}

      {sortedReview.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] leading-normal font-semibold">
            확인이 필요해요 · {sortedReview.length}개
          </h2>
          {sortedReview.map((item) => (
            <div key={item.itemId} id={`update-${item.itemId}`}>
              <UpdateReviewCard
                item={item}
                isSaving={isSaving}
                onHandle={(request) => void handle(item, request)}
              />
            </div>
          ))}
        </section>
      )}

      {autoGroups.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] leading-normal font-semibold">
            ✓ 바로 적용해도 괜찮아요
          </h2>
          <AutoUpdateList
            groups={autoGroups}
            isSaving={isSaving}
            onToggle={(item) =>
              void handle(item, {
                action: item.status === 'PENDING' ? 'EXCLUDE' : 'INCLUDE',
              })
            }
          />
        </section>
      )}

      <div className="sticky bottom-4 flex items-center gap-4 rounded-xl border border-line bg-subtle py-3 pr-3 pl-4 leading-normal">
        <p className="flex-1 text-[13px] text-fg-sub">
          {remaining.length > 0
            ? `확인할 것 ${remaining.length}개 남음`
            : '모두 확인했어요'}
        </p>
        <Button
          size="lg"
          disabled={applyCount === 0}
          isLoading={applyUpdate.isPending || isExcluding}
          onClick={requestApply}
        >
          적용하기
        </Button>
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={`확인할 것이 ${remaining.length}개 남았어요`}
        description={`확인 안 한 ${remaining.length}개는 나중에 적용할 수 있어요. ${applyCount}개만 먼저 적용할까요?`}
        confirmLabel="적용"
        cancelLabel="남은 항목 보기"
        onConfirm={() => void apply()}
        onCancel={showRemaining}
      />
    </div>
  );
};

export default TaskUpdatePage;
