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
import useToast from '@/components/ui/useToast';
import { useMember } from '@/features/auth/member';
import { useCurrentProject } from '@/features/team/hooks';
import { daysUntil } from '@/lib/date';
import { canManageFeedback } from '@/lib/permission';
import {
  MOCK_FEEDBACKS,
  MOCK_FEEDBACK_CLASSIFYING,
  MOCK_FEEDBACK_SETTINGS,
  MOCK_FEEDBACK_SPAM_COUNT,
  MOCK_FEEDBACK_TOPICS,
} from '@/mocks/feedback';
import { MOCK_ISSUES, MOCK_ME, addMockIssue } from '@/mocks/issue';

import type { IssueCreateRequest } from '@/features/issue/types';
import type {
  FeedbackCategory,
  FeedbackItem,
  FeedbackSource,
} from '@/mocks/feedback';
import type { IssueListItem } from '@/mocks/issue';

// 13a 사용자 피드백 · 주제별 목록 (대표 관리자: 수집 설정 · CSV 올리기) · 13e 그 외 멤버
const FeedbackPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { team } = useMember();
  const { project } = useCurrentProject();
  const canManage = canManageFeedback(team);
  const { isAdmin } = team;

  // TODO: 피드백 API 연결. 지금은 받은 목록을 화면에서 거름
  const feedbacks = MOCK_FEEDBACKS;
  const topics = MOCK_FEEDBACK_TOPICS;
  const [settings, setSettings] = useState(MOCK_FEEDBACK_SETTINGS);
  const [topicId, setTopicId] = useState<number | null>(
    topics.length > 0
      ? [...topics].sort((a, b) => b.count - a.count)[0].id
      : null,
  );
  const [categories, setCategories] =
    useState<FeedbackCategory[]>(FEEDBACK_CATEGORIES);
  const [sources, setSources] = useState<FeedbackSource[]>(FEEDBACK_SOURCES);
  const [openFilter, setOpenFilter] = useState<'category' | 'source' | null>(
    null,
  );
  const [issueTarget, setIssueTarget] = useState<FeedbackItem | null>(null);
  const closeFilter = useCallback(() => setOpenFilter(null), []);

  const topic = topics.find((item) => item.id === topicId);
  const inTopic = feedbacks.filter(
    (item) => topicId === null || item.topicId === topicId,
  );
  const visible = inTopic.filter(
    (item) =>
      categories.includes(item.category) && sources.includes(item.source),
  );

  const handleCreateIssue = (draft: IssueCreateRequest) => {
    // TODO: #58 피드백 API 연결 때 이슈 올리기(ISS-02)에 feedbackId를 함께 보냄. 피드백이 지워졌으면 404 → "해당 피드백 정보가 존재하지 않습니다." 후 목록 새로고침
    const nextNo = Math.max(...MOCK_ISSUES.map((issue) => issue.id)) + 1;
    const created: IssueListItem = {
      id: nextNo,
      label: `I-${String(nextNo).padStart(2, '0')}`,
      title: draft.title,
      description: draft.description,
      issueType: draft.issueType,
      severity: 'LOW',
      status: 'DISCUSSION',
      source: 'FEEDBACK',
      assignee: MOCK_ME.name,
      requester: MOCK_ME.name,
      dDay: draft.deadline ? daysUntil(draft.deadline) : undefined,
      requirementLabels: [],
      isRequestedToMe: false,
    };
    addMockIssue(created);
    setIssueTarget(null);
    showToast({
      message: '이슈를 올렸어요',
      action: { label: '보기', onClick: () => navigate(`/issues/${nextNo}`) },
    });
    return Promise.resolve();
  };

  const emptyMessage = canManage
    ? '아직 피드백이 없어요. 공개 폼 링크를 공유하거나 CSV를 올려 보세요.'
    : '아직 등록된 사용자 피드백이 없어요';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          사용자 피드백
        </h1>
        {canManage && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/feedback/upload')}
          >
            CSV 올리기
          </Button>
        )}
      </div>

      {canManage && (
        <FeedbackSettings
          formUrl={settings.formUrl}
          isFormOpen={settings.isFormOpen}
          isAutoCollect={settings.isAutoCollect}
          onFormOpenChange={(isFormOpen) => {
            // TODO: 공개 폼 수신 설정 API 연결
            setSettings({ ...settings, isFormOpen });
            showToast({
              message: isFormOpen
                ? '공개 폼으로 피드백을 다시 받아요'
                : '공개 폼 수신을 멈췄어요',
            });
          }}
          onAutoCollectChange={(isAutoCollect) => {
            // TODO: 자동 수집 설정 API 연결
            setSettings({ ...settings, isAutoCollect });
            showToast({
              message: isAutoCollect
                ? '스토어 리뷰를 하루 한 번 모아요'
                : '스토어 리뷰 자동 수집을 껐어요',
            });
          }}
        />
      )}

      {MOCK_FEEDBACK_CLASSIFYING && (
        <p
          role="status"
          className="rounded-lg bg-primary-soft px-4 py-3 text-[13px] leading-normal text-primary"
        >
          피드백을 주제별로 나누고 있어요
        </p>
      )}

      {feedbacks.length === 0 ? (
        <p className="py-24 text-center text-sm leading-normal text-fg-sub">
          {emptyMessage}
        </p>
      ) : (
        <div className="flex gap-4">
          <FeedbackTopicPanel
            topics={topics}
            selectedId={topicId}
            spamCount={MOCK_FEEDBACK_SPAM_COUNT}
            onSelect={setTopicId}
          />

          <section
            aria-label="피드백 목록"
            className="flex min-w-0 flex-1 flex-col"
          >
            <div className="flex items-center gap-2 pb-3">
              {topic && (
                <button
                  type="button"
                  onClick={() => setTopicId(null)}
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
                  count: inTopic.filter((item) => item.category === value)
                    .length,
                }))}
                isOpen={openFilter === 'category'}
                onToggle={() =>
                  setOpenFilter(openFilter === 'category' ? null : 'category')
                }
                onClose={closeFilter}
                onChange={setCategories}
              />
              <FeedbackFilterPopover
                label="출처"
                values={sources}
                options={FEEDBACK_SOURCES.map((value) => ({
                  value,
                  label: FEEDBACK_SOURCE_LABEL[value],
                  count: inTopic.filter((item) => item.source === value).length,
                }))}
                isOpen={openFilter === 'source'}
                onToggle={() =>
                  setOpenFilter(openFilter === 'source' ? null : 'source')
                }
                onClose={closeFilter}
                onChange={setSources}
              />
              <span className="ml-auto text-[13px] leading-normal text-fg-sub">
                {visible.length}건
              </span>
            </div>

            {visible.length === 0 ? (
              <p className="py-16 text-center text-sm leading-normal text-fg-sub">
                조건에 맞는 피드백이 없어요
              </p>
            ) : (
              <FeedbackTable
                items={visible}
                // 관리자는 기획서 변경 제안, 그 외는 이슈로 (둘 다 이슈 올리기 창)
                actionLabel={isAdmin ? '기획서에 제안 보내기' : '이슈로 올리기'}
                onAction={setIssueTarget}
              />
            )}
          </section>
        </div>
      )}

      {issueTarget && (
        <IssueCreateModal
          key={issueTarget.id}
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
