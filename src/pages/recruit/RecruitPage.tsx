import { useState } from 'react';
import { useNavigate } from 'react-router';

import LoadingText from '@/components/recruit/LoadingText';
import ApplicantPanel from '@/components/recruit/ApplicantPanel';
import {
  formatDay,
  formatSlot,
  nextStage,
  STAGES,
  STAGE_LABEL,
} from '@/components/recruit/recruitLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import MultiFilterChip from '@/components/ui/MultiFilterChip';
import Select from '@/components/ui/Select';
import Tabs from '@/components/ui/Tabs';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import CreateButton from '@/components/ui/CreateButton';
import { useMember } from '@/features/auth/member';
import {
  useApplicantMutations,
  useApplicants,
  useJobPost,
  usePostMutations,
  useTeamPosts,
} from '@/features/matching/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type {
  ApplicantStage,
  PostStatus,
  TeamJobPost,
} from '@/features/matching/types';
import type { Job } from '@/types/code';

type PostingAction = 'CLOSE' | 'DELETE';

const POST_STATUS_LABEL: Record<PostStatus, string> = {
  DRAFT: '임시 저장',
  OPEN: '게시 중',
  CLOSED: '마감',
};

// 그 단계에만 지원자가 없을 때
const EMPTY_STAGE_TEXT: Record<ApplicantStage, string> = {
  APPLIED: '검토할 새 지원자가 없어요',
  DOC_PASSED: '서류를 통과한 지원자가 없어요',
  INTERVIEW: '면접 중인 지원자가 없어요',
  ACCEPTED: '합격한 지원자가 없어요',
  REJECTED: '불합격한 지원자가 없어요',
};

const MAIL_FAILED_MESSAGE =
  '단계는 변경되었으나 지원자 이메일 알림 발송에 실패했습니다.';

const postLabel = (post: TeamJobPost) =>
  `${post.roles.map((role) => JOB_LABEL[role.role]).join(' · ') || '역할 미정'} · ${POST_STATUS_LABEL[post.status]}`;

// 17a 빈 상태 · 17d 지원자 목록 · 17e 지원자 상세 · 17g 공고 관리 (대표 관리자)
const RecruitPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { team } = useMember();
  const postsQuery = useTeamPosts(team.teamId);
  const posts = postsQuery.data ?? [];
  // 공고가 여러 개면 고른 공고 (기본은 모집 중인 공고, 없으면 최근 공고)
  // 면접 시간 열기 등에서 돌아와도 지원자가 있는 공고가 보이게
  const [postId, setPostId] = useState<number | null>(null);
  const summary =
    posts.find((post) => post.postId === postId) ??
    posts.find((post) => post.status === 'OPEN') ??
    posts[0];
  const postQuery = useJobPost(summary?.postId);
  const post = postQuery.data;
  // 역할 필터 (비면 전체)
  const [roleJobs, setRoleJobs] = useState<Job[]>([]);
  const [stage, setStage] = useState<ApplicantStage>('APPLIED');
  const applicantsQuery = useApplicants(summary?.postId, stage);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [postingAction, setPostingAction] = useState<PostingAction | null>(
    null,
  );
  const { updatePost, deletePost } = usePostMutations(team.teamId);
  const { changeStage, addNote } = useApplicantMutations(
    team.teamId,
    summary?.postId ?? 0,
  );

  const title = (
    <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
      팀원 모집
    </h1>
  );

  if (postsQuery.isPending) {
    return <LoadingText>공고를 불러오는 중이에요…</LoadingText>;
  }
  if (postsQuery.isError) {
    return (
      <div className="flex flex-col gap-6">
        <PageTop>{title}</PageTop>
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <p className="text-sm text-fg-sub">
            {getErrorMessage(postsQuery.error)}
          </p>
          <Button variant="outline" onClick={() => void postsQuery.refetch()}>
            다시 시도
          </Button>
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="flex flex-col gap-6">
        <PageTop>{title}</PageTop>
        <div className="flex flex-col items-center gap-4 rounded-xl bg-subtle py-20">
          <p className="text-[15px] leading-normal font-semibold">
            아직 모집 공고가 없어요
          </p>
          <Button size="lg" onClick={() => navigate('/recruit/new')}>
            공고 작성
          </Button>
        </div>
      </div>
    );
  }

  const applicants = applicantsQuery.data;
  const counts = applicants?.counts ?? summary.applicationCounts;
  const visible = (applicants?.items ?? []).filter(
    (applicant) => roleJobs.length === 0 || roleJobs.includes(applicant.role),
  );
  const selected = visible.find(
    (applicant) => applicant.applicationId === selectedId,
  );
  const totalApplicants = STAGES.reduce(
    (sum, value) => sum + (counts[value] ?? 0),
    0,
  );
  // 이 단계에 지원자는 있는데 역할 필터로 모두 가려짐
  const isHiddenByRole =
    roleJobs.length > 0 && (applicants?.items.length ?? 0) > 0;
  const hasInterview = post?.hasInterview ?? true;
  const isOpen = summary.status === 'OPEN';

  const moveTo = (applicationId: number, name: string, next: ApplicantStage) =>
    changeStage.mutate(
      { applicationId, status: next },
      {
        onSuccess: ({ mailSent }) => {
          setSelectedId(null);
          if (!mailSent) {
            showToast({ type: 'error', message: MAIL_FAILED_MESSAGE });
            return;
          }
          showToast({
            message:
              next === 'ACCEPTED'
                ? `${name} 님을 합격 처리했어요. 팀 초대가 자동으로 가요`
                : `${name} 님을 ${STAGE_LABEL[next]}(으)로 옮겼어요`,
          });
        },
        onError: showApiError,
      },
    );

  const handleAdvance = (
    applicationId: number,
    name: string,
    current: ApplicantStage,
  ) => {
    // 면접 있는 공고는 서류 통과 다음에 면접 시간을 먼저 열어야 면접 단계로
    if (current === 'DOC_PASSED' && hasInterview) {
      navigate(`/recruit/interview/${applicationId}`);
      return;
    }
    const next = nextStage(current, hasInterview);
    if (next) moveTo(applicationId, name, next);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/find-team/posts/${summary.postId}`,
      );
      showToast({ message: '공고 링크를 복사했어요' });
    } catch {
      showToast({ type: 'error', message: '링크를 복사하지 못했어요' });
    }
  };

  const applyPostingAction = () => {
    const onError = (error: unknown) => {
      setPostingAction(null);
      showApiError(error);
    };
    if (postingAction === 'DELETE') {
      deletePost.mutate(summary.postId, {
        onSuccess: () => {
          setPostingAction(null);
          setPostId(null);
          setSelectedId(null);
          showToast({ message: '공고를 삭제했어요' });
        },
        onError,
      });
      return;
    }
    updatePost.mutate(
      { postId: summary.postId, body: { status: 'CLOSED' } },
      {
        onSuccess: () => {
          setPostingAction(null);
          showToast({ message: '모집을 마감했어요' });
        },
        onError,
      },
    );
  };

  return (
    <div className="flex gap-4">
      {/* 지원자를 고르면 오른쪽에 상세 패널이 붙어 고정 영역은 왼쪽 칸까지만 */}
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col gap-5',
          selected && '[--page-x-end:0px]',
        )}
      >
        <PageTop endsWithTabs gap={5}>
          <div className="flex items-center justify-between">
            {title}
            <CreateButton onClick={() => navigate('/recruit/new')}>
              공고 추가
            </CreateButton>
          </div>

          <div className="flex items-center gap-3">
            {posts.length > 1 && (
              <Select
                aria-label="모집 공고"
                value={String(summary.postId)}
                options={posts.map((item) => ({
                  value: String(item.postId),
                  label: postLabel(item),
                }))}
                onChange={(event) => {
                  setPostId(Number(event.target.value));
                  setRoleJobs([]);
                  setSelectedId(null);
                }}
              />
            )}
            <MultiFilterChip
              label="역할"
              options={summary.roles.map((role) => ({
                value: role.role,
                label: JOB_LABEL[role.role],
              }))}
              values={roleJobs}
              onChange={(values) => {
                setRoleJobs(values as Job[]);
                setSelectedId(null);
              }}
            />
            <span
              className={cn(
                'flex items-center gap-1.5 text-xs leading-normal font-medium',
                isOpen ? 'text-success' : 'text-fg-sub',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'size-1.5 rounded-full',
                  isOpen ? 'bg-success' : 'bg-dot-gray',
                )}
              />
              {POST_STATUS_LABEL[summary.status]}
              {summary.deadline && ` · ${formatDay(summary.deadline)} 마감`}
              {summary.roles.length > 0 && (
                <span className="font-normal text-fg-sub">
                  {'· '}
                  {summary.roles
                    .map(
                      (role) => `${JOB_LABEL[role.role]} ${role.headcount}명`,
                    )
                    .join(' · ')}{' '}
                  모집
                </span>
              )}
            </span>
            <div className="ml-auto">
              <Dropdown
                align="right"
                triggerClassName="flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-outline bg-surface px-3 text-[13px] leading-normal aria-expanded:border-fg"
                trigger={<span>공고 관리 ▾</span>}
              >
                <DropdownItem
                  disabled={summary.status === 'CLOSED'}
                  onClick={() =>
                    navigate(`/recruit/new?postId=${summary.postId}`)
                  }
                >
                  {summary.status === 'DRAFT' ? '이어서 쓰기' : '공고 수정'}
                </DropdownItem>
                <DropdownItem
                  disabled={summary.status === 'CLOSED'}
                  onClick={() =>
                    navigate(`/recruit/new?postId=${summary.postId}&step=2`)
                  }
                >
                  마감일 바꾸기
                </DropdownItem>
                <DropdownItem
                  disabled={!isOpen}
                  onClick={() => void copyLink()}
                >
                  공고 링크 복사
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem
                  disabled={!isOpen}
                  onClick={() => setPostingAction('CLOSE')}
                >
                  모집 마감
                </DropdownItem>
                <DropdownItem
                  tone="danger"
                  onClick={() => setPostingAction('DELETE')}
                >
                  공고 삭제
                </DropdownItem>
              </Dropdown>
            </div>
          </div>

          <Tabs
            hasLine={false}
            items={STAGES.map((value) => ({
              value,
              label: `${STAGE_LABEL[value]} ${counts[value] ?? 0}`,
            }))}
            value={stage}
            onChange={(value) => {
              setStage(value as ApplicantStage);
              setSelectedId(null);
            }}
          />
        </PageTop>

        {applicantsQuery.isError ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-fg-sub">
              {getErrorMessage(applicantsQuery.error)}
            </p>
            <Button
              variant="outline"
              onClick={() => void applicantsQuery.refetch()}
            >
              다시 시도
            </Button>
          </div>
        ) : applicantsQuery.isPending ? (
          <p role="status" className="py-16 text-center text-sm text-fg-sub">
            지원자를 불러오는 중이에요…
          </p>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm leading-normal text-fg-sub">
              {totalApplicants === 0
                ? '아직 이 공고에 지원한 사람이 없어요'
                : isHiddenByRole
                  ? roleJobs.length === 1
                    ? `${JOB_LABEL[roleJobs[0]]} 지원자가 없어요`
                    : '고른 역할의 지원자가 없어요'
                  : EMPTY_STAGE_TEXT[stage]}
            </p>
            {totalApplicants === 0 && isOpen && (
              <Button variant="outline" onClick={() => void copyLink()}>
                공고 링크 복사
              </Button>
            )}
            {totalApplicants > 0 && isHiddenByRole && (
              <Button variant="outline" onClick={() => setRoleJobs([])}>
                필터 초기화
              </Button>
            )}
          </div>
        ) : (
          <table className="w-full table-fixed text-[13px] leading-normal">
            <thead>
              <tr className="border-b border-line text-left text-xs text-fg-sub">
                <th scope="col" className="w-[160px] px-2 py-2.5 font-normal">
                  지원자
                </th>
                <th scope="col" className="py-2.5 font-normal">
                  기술
                </th>
                <th scope="col" className="w-[90px] py-2.5 font-normal">
                  지원일
                </th>
                <th scope="col" className="w-[150px] py-2.5 font-normal">
                  면접
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((applicant) => (
                <tr
                  key={applicant.applicationId}
                  aria-selected={applicant.applicationId === selectedId}
                  className="cursor-pointer border-b border-line hover:bg-subtle aria-selected:bg-primary-soft"
                  onClick={() => setSelectedId(applicant.applicationId)}
                >
                  <td className="px-2 py-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedId(applicant.applicationId)}
                      className="flex cursor-pointer items-center gap-2 font-medium"
                    >
                      <Avatar name={applicant.name} className="size-6" />
                      {applicant.name}
                    </button>
                  </td>
                  <td className="truncate py-2.5 text-fg-sub">
                    {applicant.skills.join(', ')}
                  </td>
                  <td className="py-2.5">{formatDay(applicant.appliedAt)}</td>
                  <td className="py-2.5">
                    {applicant.interview
                      ? formatSlot(
                          applicant.interview.startAt,
                          applicant.interview.durationMin,
                        )
                      : '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <ApplicantPanel
          key={selected.applicationId}
          applicationId={selected.applicationId}
          hasInterview={hasInterview}
          // 공고 상세(면접 여부)를 받기 전에는 다음 단계를 잘못 고를 수 있어 막음
          isMoving={changeStage.isPending || !post}
          isAddingNote={addNote.isPending}
          onClose={() => setSelectedId(null)}
          onAddNote={(body, onDone) =>
            addNote.mutate(
              { applicationId: selected.applicationId, body },
              { onSuccess: onDone, onError: showApiError },
            )
          }
          onReject={() =>
            moveTo(selected.applicationId, selected.name, 'REJECTED')
          }
          onAdvance={(current) =>
            handleAdvance(selected.applicationId, selected.name, current)
          }
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(postingAction)}
        type={postingAction === 'DELETE' ? 'danger' : 'default'}
        title={
          postingAction === 'DELETE'
            ? '공고를 삭제할까요?'
            : '모집을 마감할까요?'
        }
        description={
          postingAction === 'DELETE'
            ? '지원서 · 메모 · 면접 시간도 함께 사라지고 되돌릴 수 없어요.'
            : '팀 찾기에서 더 이상 지원할 수 없어요. 지원자 목록은 그대로 남아요.'
        }
        confirmLabel={postingAction === 'DELETE' ? '삭제' : '마감'}
        isConfirmDisabled={updatePost.isPending || deletePost.isPending}
        onConfirm={applyPostingAction}
        onCancel={() => setPostingAction(null)}
      />
    </div>
  );
};

export default RecruitPage;
