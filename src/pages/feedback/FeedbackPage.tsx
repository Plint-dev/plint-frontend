import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';

import FeedbackFilterPopover from '@/components/feedback/FeedbackFilterPopover';
import FeedbackSettings from '@/components/feedback/FeedbackSettings';
import FeedbackTable from '@/components/feedback/FeedbackTable';
import FeedbackTopicPanel from '@/components/feedback/FeedbackTopicPanel';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CATEGORY,
  FEEDBACK_SOURCES,
  FEEDBACK_SOURCE_LABEL,
} from '@/components/feedback/feedbackLabels';
import IssueCreateModal from '@/components/issue/IssueCreateModal';
import Button from '@/components/ui/Button';
import Pagination from '@/components/ui/Pagination';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import CreateButton from '@/components/ui/CreateButton';
import { useMember } from '@/features/auth/member';
import {
  feedbackKeys,
  useFeedbackSettings,
  useFeedbackTopics,
  useFeedbacks,
  useUpdateFeedbackSettings,
} from '@/features/feedback/hooks';
import { useCreateIssue } from '@/features/issue/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { canManageFeedback } from '@/lib/permission';

import type {
  FeedbackCategory,
  FeedbackItem,
  FeedbackSettingsRequest,
  FeedbackSource,
} from '@/features/feedback/types';
import type { IssueCreateRequest } from '@/features/issue/types';

const PAGE_SIZE = 20;

const SETTINGS_TOAST = {
  formOn: '공개 폼으로 피드백을 다시 받아요',
  formOff: '공개 폼 수신을 멈췄어요',
  autoOn: '스토어 리뷰를 하루 한 번 모아요',
  autoOff: '스토어 리뷰 자동 수집을 껐어요',
};

// 13a 사용자 피드백 · 주제별 목록 (대표 관리자: 수집 설정 · CSV 올리기) · 13e 그 외 멤버
const FeedbackPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { team } = useMember();
  const { projectsQuery, project } = useCurrentProject();
  const projectId = project?.projectId;
  const createIssue = useCreateIssue(projectId);
  const canManage = canManageFeedback(team);
  const { isAdmin } = team;

  const topicsQuery = useFeedbackTopics(projectId);
  const settingsQuery = useFeedbackSettings(projectId, canManage);
  const updateSettings = useUpdateFeedbackSettings(projectId);
  const topics = topicsQuery.data?.topics ?? [];
  const isClassifying = Boolean(topicsQuery.data?.classifying);
  // 처음에는 건수가 가장 많은 주제로 시작 (undefined: 아직 안 고름)
  const [pickedTopicId, setPickedTopicId] = useState<number | null>();
  const topicId =
    pickedTopicId === undefined ? (topics[0]?.topicId ?? null) : pickedTopicId;
  const [categories, setCategories] =
    useState<FeedbackCategory[]>(FEEDBACK_CATEGORIES);
  const [sources, setSources] = useState<FeedbackSource[]>(FEEDBACK_SOURCES);
  const [page, setPage] = useState(1);
  const [openFilter, setOpenFilter] = useState<'category' | 'source' | null>(
    null,
  );
  const [issueTarget, setIssueTarget] = useState<FeedbackItem | null>(null);
  const closeFilter = useCallback(() => setOpenFilter(null), []);

  // 다 고른 조건은 보내지 않음. 하나도 안 고르면 받지 않고 빈 목록
  const hasNoFilter = categories.length === 0 || sources.length === 0;
  const feedbacksQuery = useFeedbacks(
    projectId,
    {
      topicId: topicId ?? undefined,
      categories:
        categories.length < FEEDBACK_CATEGORIES.length ? categories : undefined,
      sources: sources.length < FEEDBACK_SOURCES.length ? sources : undefined,
      page,
      size: PAGE_SIZE,
    },
    { isEnabled: topicsQuery.isSuccess && !hasNoFilter, isClassifying },
  );
  const list = hasNoFilter ? undefined : feedbacksQuery.data;
  const visible = list?.items ?? [];
  const totalCount = hasNoFilter ? 0 : (list?.totalElements ?? 0);

  const topic = topics.find((item) => item.topicId === topicId);
  // 주제가 없고 조건 없이 받은 목록도 비었으면 피드백이 하나도 없음
  const hasNoFeedback =
    topicsQuery.isSuccess &&
    topics.length === 0 &&
    feedbacksQuery.isSuccess &&
    topicId === null &&
    categories.length === FEEDBACK_CATEGORIES.length &&
    sources.length === FEEDBACK_SOURCES.length &&
    totalCount === 0;

  const changeTopic = (id: number | null) => {
    setPickedTopicId(id);
    setPage(1);
  };

  const saveSettings = (body: FeedbackSettingsRequest, message: string) => {
    updateSettings.mutate(body, {
      onSuccess: () => showToast({ message }),
      onError: showApiError,
    });
  };

  // 피드백으로 이슈 올리기 (ISS-02). 실패하면 피드백이 지워졌을 수 있어 목록을 다시 받음
  const handleCreateIssue = async (request: IssueCreateRequest) => {
    if (!issueTarget) return;
    let created;
    try {
      created = await createIssue.mutateAsync({
        ...request,
        feedbackId: issueTarget.feedbackId,
      });
    } catch (error) {
      void queryClient.invalidateQueries({
        queryKey: feedbackKeys.lists(projectId ?? 0),
      });
      throw error;
    }
    void queryClient.invalidateQueries({
      queryKey: feedbackKeys.lists(projectId ?? 0),
    });
    setIssueTarget(null);
    showToast({
      message: `${created.label} 이슈를 올렸어요`,
      action: {
        label: '보기',
        onClick: () => navigate(`/issues/${created.issueId}`),
      },
    });
  };

  const emptyMessage = canManage
    ? '아직 피드백이 없어요. 공개 폼 링크를 공유하거나 CSV를 올려 보세요.'
    : '아직 등록된 사용자 피드백이 없어요';

  const loadError =
    (projectsQuery.isError && !project && projectsQuery.error) ||
    (topicsQuery.isError && !topicsQuery.data && topicsQuery.error) ||
    (feedbacksQuery.isError && !feedbacksQuery.data && feedbacksQuery.error);
  const retry = () => {
    if (projectsQuery.isError) void projectsQuery.refetch();
    if (topicsQuery.isError) void topicsQuery.refetch();
    if (feedbacksQuery.isError) void feedbacksQuery.refetch();
  };

  return (
    <div className="flex flex-col gap-6">
      <PageTop>
        <div className="flex items-center justify-between">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            사용자 피드백
          </h1>
          {canManage && (
            // 파일 올리기라 + 없이 동사 그대로
            <CreateButton
              hasPlus={false}
              onClick={() => navigate('/feedback/upload')}
            >
              CSV 올리기
            </CreateButton>
          )}
        </div>
      </PageTop>

      {canManage && settingsQuery.data && (
        <FeedbackSettings
          formUrl={settingsQuery.data.formUrl}
          isFormOpen={settingsQuery.data.formReceiving}
          isAutoCollect={settingsQuery.data.autoCollect}
          isSaving={updateSettings.isPending}
          onFormOpenChange={(formReceiving) =>
            saveSettings(
              { formReceiving },
              formReceiving ? SETTINGS_TOAST.formOn : SETTINGS_TOAST.formOff,
            )
          }
          // TODO: 앱스토어 앱 고르기(앱 검색) 화면이 생기면 연결. 지금은 앱을 고르기 전이면 서버가 켜기를 막음
          onAutoCollectChange={(autoCollect) =>
            saveSettings(
              { autoCollect },
              autoCollect ? SETTINGS_TOAST.autoOn : SETTINGS_TOAST.autoOff,
            )
          }
        />
      )}

      {isClassifying && (
        <p
          role="status"
          className="rounded-lg bg-primary-soft px-4 py-3 text-[13px] leading-normal text-primary"
        >
          피드백을 주제별로 나누고 있어요
        </p>
      )}

      {loadError ? (
        <div className="flex flex-col items-center gap-3 py-24 leading-normal">
          <p className="text-sm font-semibold">{getErrorMessage(loadError)}</p>
          <Button variant="outline" onClick={retry}>
            다시 시도
          </Button>
        </div>
      ) : !topicsQuery.isSuccess ? null : hasNoFeedback ? (
        <p className="py-24 text-center text-sm leading-normal text-fg-sub">
          {emptyMessage}
        </p>
      ) : (
        <div className="flex gap-4">
          <FeedbackTopicPanel
            topics={topics}
            selectedId={topicId}
            spamCount={topicsQuery.data.spamExcluded}
            onSelect={changeTopic}
          />

          <section
            aria-label="피드백 목록"
            className="flex min-w-0 flex-1 flex-col"
          >
            <div className="flex items-center gap-2 pb-3">
              {topic && (
                <button
                  type="button"
                  onClick={() => changeTopic(null)}
                  aria-label={`주제 ${topic.name} 필터 해제`}
                  className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-dark px-3 text-[13px] leading-normal font-medium text-white"
                >
                  주제: {topic.name}
                  <span aria-hidden="true" className="text-xs opacity-70">
                    ✕
                  </span>
                </button>
              )}
              <FeedbackFilterPopover
                label="분류"
                values={categories}
                options={FEEDBACK_CATEGORIES.map((value) => ({
                  value,
                  label: FEEDBACK_CATEGORY[value].label,
                }))}
                isOpen={openFilter === 'category'}
                onToggle={() =>
                  setOpenFilter(openFilter === 'category' ? null : 'category')
                }
                onClose={closeFilter}
                onChange={(values) => {
                  setCategories(values);
                  setPage(1);
                }}
              />
              <FeedbackFilterPopover
                label="출처"
                values={sources}
                options={FEEDBACK_SOURCES.map((value) => ({
                  value,
                  label: FEEDBACK_SOURCE_LABEL[value],
                }))}
                isOpen={openFilter === 'source'}
                onToggle={() =>
                  setOpenFilter(openFilter === 'source' ? null : 'source')
                }
                onClose={closeFilter}
                onChange={(values) => {
                  setSources(values);
                  setPage(1);
                }}
              />
              <span className="ml-auto text-[13px] leading-normal text-fg-sub">
                {totalCount}건
              </span>
            </div>

            {!list && !hasNoFilter ? null : visible.length === 0 ? (
              <p className="py-16 text-center text-sm leading-normal text-fg-sub">
                조건에 맞는 피드백이 없어요
              </p>
            ) : (
              <>
                <FeedbackTable
                  items={visible}
                  // 관리자는 기획서 변경 제안, 그 외는 이슈로 (둘 다 이슈 올리기 창)
                  actionLabel={
                    isAdmin ? '기획서에 제안 보내기' : '이슈로 올리기'
                  }
                  onAction={setIssueTarget}
                />
                {list && list.totalPages > 1 && (
                  <Pagination
                    page={page}
                    totalPages={list.totalPages}
                    onChange={setPage}
                    className="pt-4"
                  />
                )}
              </>
            )}
          </section>
        </div>
      )}

      {issueTarget && (
        <IssueCreateModal
          key={issueTarget.feedbackId}
          isOpen
          projectId={project?.projectId}
          teamId={team.teamId}
          initialDescription={issueTarget.content}
          onClose={() => setIssueTarget(null)}
          onSubmit={handleCreateIssue}
        />
      )}
    </div>
  );
};

export default FeedbackPage;
